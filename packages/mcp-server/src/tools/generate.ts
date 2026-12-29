/**
 * coral_generate tool
 *
 * Generate Coral DSL or Graph-IR deterministically from a structured spec,
 * or heuristically from natural-language descriptions.
 */

import { z } from "zod";
import { validateGraphIRSuccessorWithCatalog } from '@graph-ir/core';
import { type GraphIR } from "@coral-viz/language";
import {
  printInstalledSource028,
  successorCoreValidationInput029,
  verifyPortableSuccessorSource028,
} from '@coral-viz/render';

const GENERATE_NOTATIONS = [
  "architecture",
  "flowchart",
  "block",
  "infrastructure",
  "erd",
  "uml-state",
  "uml-class",
  "uml-sequence",
] as const;

const GENERATE_EDITIONS = ["0.2.8", "0.2.14", "0.2.17", "0.2.21", "0.2.24"] as const;
const DIRECTIONS = ["RIGHT", "DOWN", "LEFT", "UP"] as const;
const EDGE_STYLES = ["solid", "dashed", "dotted"] as const;

type GenerateNotation = (typeof GENERATE_NOTATIONS)[number];
type GenerateEdition = (typeof GENERATE_EDITIONS)[number];

const SpecNodeSchema = z.object({
  id: z.string(),
  label: z.string().optional(),
  type: z.string().optional(),
  symbol: z.string().optional(),
  variant: z.string().optional(),
  group: z.string().optional(),
  technology: z.string().optional(),
  description: z.string().optional(),
});

const SpecEdgeSchema = z.object({
  from: z.string(),
  to: z.string(),
  label: z.string().optional(),
  relation: z.string().optional(),
  style: z.enum(EDGE_STYLES).optional(),
});

const SpecGroupSchema = z.object({
  id: z.string(),
  label: z.string().optional(),
  type: z.string().optional(),
  parent: z.string().optional(),
});

const GenerateSpecSchema = z.object({
  title: z.string().optional(),
  direction: z.enum(DIRECTIONS).optional(),
  nodes: z.array(SpecNodeSchema),
  edges: z.array(SpecEdgeSchema).optional(),
  groups: z.array(SpecGroupSchema).optional(),
});

type GenerateSpec = z.infer<typeof GenerateSpecSchema>;
type SpecNode = z.infer<typeof SpecNodeSchema>;
type SpecGroup = z.infer<typeof SpecGroupSchema>;

export const generateTool = {
  name: "coral_generate",
  description:
    "Generate a verified Coral diagram deterministically from a structured spec, or heuristically extract a basic diagram from a natural-language description.",
  inputSchema: {
    type: "object" as const,
    properties: {
      spec: {
        type: "object",
        description:
          "Structured diagram specification ({ title?, direction?, nodes, edges?, groups? }) compiled deterministically without heuristics",
        properties: {
          title: { type: "string" },
          direction: { type: "string", enum: [...DIRECTIONS] },
          nodes: {
            type: "array",
            items: {
              type: "object",
              properties: {
                id: { type: "string" },
                label: { type: "string" },
                type: { type: "string" },
                symbol: { type: "string" },
                variant: { type: "string" },
                group: { type: "string" },
                technology: { type: "string" },
                description: { type: "string" },
              },
              required: ["id"],
            },
          },
          edges: {
            type: "array",
            items: {
              type: "object",
              properties: {
                from: { type: "string" },
                to: { type: "string" },
                label: { type: "string" },
                relation: { type: "string" },
                style: { type: "string", enum: [...EDGE_STYLES] },
              },
              required: ["from", "to"],
            },
          },
          groups: {
            type: "array",
            items: {
              type: "object",
              properties: {
                id: { type: "string" },
                label: { type: "string" },
                type: { type: "string" },
                parent: { type: "string" },
              },
              required: ["id"],
            },
          },
        },
        required: ["nodes"],
      },
      description: {
        type: "string",
        description:
          "Natural language description of the system architecture to diagram (used heuristically when spec is omitted)",
      },
      format: {
        type: "string",
        enum: ["dsl", "json"],
        description: "Output format: 'dsl' for Coral DSL (default), 'json' for Graph-IR JSON",
        default: "dsl",
      },
      style: {
        type: "string",
        enum: ["minimal", "detailed"],
        description:
          "Output style: 'minimal' for basic diagram, 'detailed' for descriptions and metadata",
        default: "minimal",
      },
      notation: {
        type: "string",
        enum: [...GENERATE_NOTATIONS],
        description: "Target Coral diagram notation (default: 'architecture')",
        default: "architecture",
      },
      edition: {
        type: "string",
        enum: [...GENERATE_EDITIONS],
        description: "Optional Coral edition (defaults to '0.2.24'; pass '0.2.8', '0.2.14', '0.2.17', or '0.2.21' to target an earlier edition)",
      },
    },
    anyOf: [
      { required: ["spec"] },
      { required: ["description"] },
    ],
  },
};

const GenerateArgsSchema = z.object({
  spec: GenerateSpecSchema.optional(),
  description: z.string().optional(),
  format: z.enum(["dsl", "json"]).default("dsl"),
  style: z.enum(["minimal", "detailed"]).default("minimal"),
  notation: z.enum(GENERATE_NOTATIONS).default("architecture"),
  edition: z.enum(GENERATE_EDITIONS).optional(),
}).refine(
  (value) => value.spec !== undefined || value.description !== undefined,
  { message: "Either 'spec' or 'description' is required." },
);

interface Node {
  id: string;
  type: string;
  label: string;
  description?: string;
}

interface Edge {
  source: string;
  target: string;
  relation?: string;
  label?: string;
}

interface DiagramData {
  nodes: Node[];
  edges: Edge[];
}

const IDENTIFIER_RE = /^[A-Za-z_][A-Za-z0-9_]*$/;

const STOP_WORDS = new Set([
  'a', 'an', 'the', 'to', 'from', 'with', 'and', 'or', 'of', 'in', 'on', 'for', 'by',
  'is', 'are', 'it', 'that', 'this', 'which', 'into', 'over', 'through', 'using', 'via',
  'as', 'at', 'be', 'was', 'were', 'has', 'have', 'had', 'but', 'not', 'so', 'than', 'then',
  'there', 'their', 'they', 'them', 'its', 'our', 'your', 'my', 'we', 'you',
]);

const TRAILING_PREP_RE = /\s+(?:over|via|using|through|for|into|that|which|where|when|while)\b.*$/i;

function cleanPhrase(raw: string, stripTrailingPrep = true): string {
  let text = raw.trim();
  if (!text) return '';
  if (stripTrailingPrep) {
    const stripped = text.replace(TRAILING_PREP_RE, '').trim();
    if (stripped.length > 0) text = stripped;
  }
  const tokens = text.split(/[ \t]+/).filter(Boolean);
  let start = 0;
  while (start < tokens.length && STOP_WORDS.has(tokens[start]!.toLowerCase())) {
    start += 1;
  }
  let end = tokens.length;
  while (end > start && STOP_WORDS.has(tokens[end - 1]!.toLowerCase())) {
    end -= 1;
  }
  const kept = tokens.slice(start, end);
  if (kept.length === 0) return '';
  if (kept.every((token) => STOP_WORDS.has(token.toLowerCase()))) return '';
  return kept.join(' ');
}

/**
 * Parse natural language to extract diagram components.
 * This intentionally uses deterministic keyword heuristics; it does not claim
 * semantic natural-language understanding.
 */
function parseDescription(description: string): DiagramData {
  const nodes: Node[] = [];
  const edges: Edge[] = [];
  const nodesById = new Map<string, Node>();
  const edgeKeys = new Set<string>();

  // Keywords that indicate node types
  const typeKeywords: Record<string, string[]> = {
    service: ["service", "microservice", "api", "server", "backend", "frontend", "app", "application"],
    database: ["database", "db", "postgres", "mysql", "mongo", "store", "storage"],
    external_api: ["external", "third-party", "stripe", "aws", "cloud"],
    actor: ["user", "client", "customer", "admin"],
    group: ["group", "cluster", "tier", "layer"],
  };

  // Keep generated references easy to scan beside connector punctuation.
  function toId(label: string): string {
    const words = label.match(/[A-Za-z0-9]+/g) ?? [];
    const id = words.map((word, index) => {
      const lower = word.toLowerCase();
      return index === 0 ? lower : lower[0]!.toUpperCase() + lower.slice(1);
    }).join('');
    return (/^[A-Za-z_]/.test(id) ? id : `node${id}`).substring(0, 50);
  }

  // Infer node type from label
  function inferType(label: string): string {
    const lowerLabel = label.toLowerCase();
    for (const [type, keywords] of Object.entries(typeKeywords)) {
      if (keywords.some((kw) => lowerLabel.includes(kw))) {
        return type;
      }
    }
    return "service";
  }

  function ensureNode(rawLabel: string, stripTrailingPrep = true): Node | undefined {
    const cleaned = cleanPhrase(rawLabel, stripTrailingPrep);
    if (!cleaned || cleaned.length <= 1) return undefined;
    const id = toId(cleaned);
    if (!id) return undefined;
    const existing = nodesById.get(id);
    if (existing) return existing;
    const node: Node = {
      id,
      type: inferType(cleaned),
      label: cleaned.charAt(0).toUpperCase() + cleaned.slice(1),
    };
    nodesById.set(id, node);
    nodes.push(node);
    return node;
  }

  function addUniqueEdge(source: string, target: string, relation?: string) {
    if (source === target) return;
    const key = `${source}\0${target}\0${relation ?? ''}`;
    if (edgeKeys.has(key)) return;
    edgeKeys.add(key);
    edges.push({ source, target, ...(relation ? { relation } : {}) });
  }

  // Extract from every "with" clause: "system with A, B, and C. Storage with D, E."
  for (const withMatch of description.matchAll(/\bwith\s+([^.;]+)/gi)) {
    const clause = withMatch[1];
    if (!clause) continue;
    const components = clause.split(/,\s*(?:and\s+)?|\s+and\s+/i);
    for (const comp of components) {
      ensureNode(comp, true);
    }
  }

  // Multi-word noun phrase patterns around explicit relation operators and verbs.
  const phrase = '([A-Za-z][A-Za-z0-9_-]*(?:[ \\t]+[A-Za-z][A-Za-z0-9_-]*){0,3})';
  const explicitRelationPatterns: Array<{ pattern: RegExp; relation: string }> = [
    {
      pattern: new RegExp(`${phrase}\\s*->\\s*${phrase}`, 'g'),
      relation: 'dependency',
    },
    {
      pattern: new RegExp(
        `${phrase}\\s+(?:connects?\\s+to|talks?\\s+to|forwards?\\s+to|routes?\\s+to|calls?|sends?(?:\\s+to)?)\\s+${phrase}`,
        'gi',
      ),
      relation: 'http_request',
    },
    {
      pattern: new RegExp(
        `${phrase}\\s+(?:stores?\\s+(?:in|to)|writes?\\s+to|reads?\\s+from|persists?\\s+(?:to|in)|stores?|writes?|reads?|queries?|persists?)\\s+${phrase}`,
        'gi',
      ),
      relation: 'data_flow',
    },
    {
      pattern: new RegExp(
        `${phrase}\\s+(?:publishes?\\s+to|publishes?|emits?|triggers?)\\s+${phrase}`,
        'gi',
      ),
      relation: 'event',
    },
  ];

  // Parse explicit relations clause by clause so sentences don't bleed across boundaries.
  const sentences = description.split(/[.;]+/);
  for (const sentence of sentences) {
    const trimmed = sentence.trim();
    if (!trimmed) continue;
    for (const { pattern, relation } of explicitRelationPatterns) {
      pattern.lastIndex = 0;
      for (const match of trimmed.matchAll(pattern)) {
        const fromRaw = cleanPhrase(match[1] ?? '', true);
        const toRaw = cleanPhrase(match[2] ?? '', true);
        if (!fromRaw || !toRaw) continue;
        const source = ensureNode(fromRaw, false);
        const target = ensureNode(toRaw, false);
        if (source && target) {
          addUniqueEdge(source.id, target.id, relation);
        }
      }
    }
  }

  // Fallback: extract known nouns when no components were captured yet.
  if (nodes.length === 0) {
    const mentioned = description.match(/\b(api|database|web|app|server|service|client|cache|frontend|backend)\b/gi);
    if (mentioned) {
      const unique = [...new Set(mentioned.map((m) => m.toLowerCase()))];
      for (const comp of unique) {
        ensureNode(comp, false);
      }
    }
  }

  // Bounded linear/hub fallback edges (O(V), never Cartesian O(V^2)) when no explicit edges matched.
  if (edges.length === 0 && nodes.length >= 2) {
    const actors = nodes.filter((n) => n.type === "actor");
    const services = nodes.filter((n) => n.type === "service");
    const databases = nodes.filter((n) => n.type === "database");
    const externals = nodes.filter((n) => n.type === "external_api");

    if (services.length > 0) {
      const entryService = services[0]!;
      const terminalService = services[services.length - 1]!;
      for (const actor of actors) {
        addUniqueEdge(actor.id, entryService.id, "http_request");
      }
      for (let i = 0; i < services.length - 1; i++) {
        addUniqueEdge(services[i]!.id, services[i + 1]!.id, "http_request");
      }
      for (const db of databases) {
        addUniqueEdge(terminalService.id, db.id, "data_flow");
      }
      for (const ext of externals) {
        addUniqueEdge(terminalService.id, ext.id, "http_request");
      }
    } else if (actors.length > 0) {
      const rest = nodes.filter((n) => n.type !== "actor" && n.type !== "group");
      if (rest.length > 0) {
        for (const actor of actors) {
          addUniqueEdge(actor.id, rest[0]!.id, "http_request");
        }
      }
    }
  }

  return { nodes, edges };
}

function toGraphIR(data: DiagramData, detailed: boolean): GraphIR {
  return {
    version: "3.0.0",
    id: "generated-graph",
    metadata: { notation: 'architecture' },
    nodes: data.nodes.map((n) => ({
      id: n.id,
      type: n.type,
      label: n.label,
      ...(detailed && n.description ? { description: n.description } : {}),
    })),
    edges: data.edges.map((e, i) => ({
      id: `edge${i}`,
      source: e.source,
      target: e.target,
      ...(e.relation && e.relation !== "dependency" ? { type: e.relation } : {}),
      ...(e.label && { label: e.label }),
      sourceEnd: { marker: { kind: 'none', fill: 'unspecified' } },
      targetEnd: { marker: { kind: 'arrow', fill: 'open' } },
    })),
  };
}

function defaultEditionForNotation(_notation: GenerateNotation): GenerateEdition {
  return '0.2.24';
}

const MAX_GROUP_NESTING_DEPTH = 32;

function replaceIsolatedSurrogates(value: string): string {
  let out = '';
  for (let i = 0; i < value.length; i++) {
    const code = value.charCodeAt(i);
    if (code >= 0xd800 && code <= 0xdbff) {
      const next = i + 1 < value.length ? value.charCodeAt(i + 1) : 0;
      if (next >= 0xdc00 && next <= 0xdfff) {
        out += value.slice(i, i + 2);
        i += 1;
      } else {
        out += '\ufffd';
      }
    } else if (code >= 0xdc00 && code <= 0xdfff) {
      out += '\ufffd';
    } else {
      out += value[i]!;
    }
  }
  return out;
}

function sanitizeSingleLineComment(value: string): string {
  const wellFormed = replaceIsolatedSurrogates(value);
  let out = '';
  for (let i = 0; i < wellFormed.length; i++) {
    const code = wellFormed.charCodeAt(i);
    if (code === 0x0d || code === 0x0a || code === 0x09 || code === 0x85 || code === 0x2028 || code === 0x2029) {
      out += ' ';
      continue;
    }
    if (code < 0x20 || (code >= 0x7f && code <= 0x9f)) {
      continue;
    }
    out += wellFormed[i]!;
  }
  return out.replace(/ {2,}/g, ' ').trim();
}

/**
 * Quote a string using only escapes admitted by Coral's saved-source lexer
 * (`\"`, `\\`, `\n`) while normalizing `\r\n`/`\r`, turning `\t` into space,
 * and stripping disallowed C0/C1/U+2028/U+2029 control characters.
 */
function quoteCoral(value: string): string {
  const normalized = replaceIsolatedSurrogates(value).replace(/\r\n?/g, '\n');
  let out = '"';
  for (let i = 0; i < normalized.length; i++) {
    const ch = normalized[i]!;
    const code = normalized.charCodeAt(i);
    if (ch === '\\') {
      out += '\\\\';
    } else if (ch === '"') {
      out += '\\"';
    } else if (code === 0x0a) {
      out += '\\n';
    } else if (code === 0x09) {
      out += ' ';
    } else if (code < 0x20 || (code >= 0x7f && code <= 0x9f) || code === 0x2028 || code === 0x2029) {
      // Strip control characters rejected by Coral's saved-source lexer.
    } else {
      out += ch;
    }
  }
  return `${out}"`;
}

function defaultNodeKindForNotation(notation: GenerateNotation): string {
  switch (notation) {
    case 'architecture': return 'service';
    case 'infrastructure': return 'container';
    case 'erd': return 'entity';
    case 'uml-state': return 'state';
    case 'uml-class': return 'class';
    case 'uml-sequence': return 'participant';
    case 'flowchart': return 'process';
    case 'block': return 'block';
  }
}

function defaultGroupKindForNotation(notation: GenerateNotation): string {
  switch (notation) {
    case 'infrastructure': return 'vpc';
    case 'uml-state': return 'composite';
    default: return 'group';
  }
}

function mapModernNodeKind(notation: GenerateNotation, node: Node): string {
  switch (notation) {
    case 'architecture':
      if (node.type === 'external_api') return 'externalSystem';
      if (node.type === 'database' || node.type === 'actor' || node.type === 'group') return node.type;
      return 'service';
    case 'infrastructure':
      if (node.type === 'database') return 'database';
      if (node.type === 'group') return 'vpc';
      if (node.type === 'actor') return 'users';
      if (node.label.toLowerCase().includes('load')) return 'loadBalancer';
      return 'container';
    case 'erd':
      return 'entity';
    case 'uml-state':
      if (node.type === 'group') return 'composite';
      return 'state';
    case 'uml-class':
      return 'class';
    case 'uml-sequence':
      return node.type === 'actor' ? 'actor' : 'participant';
    case 'flowchart':
      if (node.label.toLowerCase().includes('decision') || node.label.includes('?')) return 'decision';
      return 'process';
    case 'block':
      return node.type === 'database' ? 'cylinder' : 'block';
  }
}

interface SpecCompileDiagnostic {
  severity: 'error';
  code: string;
  message: string;
}

function compileSpecToCoral(
  spec: GenerateSpec,
  notation: GenerateNotation,
  edition: GenerateEdition,
  detailed: boolean,
): { ok: true; coral: string } | { ok: false; diagnostics: SpecCompileDiagnostic[] } {
  const diagnostics: SpecCompileDiagnostic[] = [];
  const groups = spec.groups ?? [];
  const nodes = spec.nodes;
  const edges = spec.edges ?? [];

  if (nodes.length === 0) {
    diagnostics.push({
      severity: 'error',
      code: 'mcp.generate.spec.empty',
      message: 'Structured spec must contain at least one node.',
    });
    return { ok: false, diagnostics };
  }

  const groupMap = new Map<string, SpecGroup>();
  for (const group of groups) {
    if (!IDENTIFIER_RE.test(group.id)) {
      diagnostics.push({
        severity: 'error',
        code: 'mcp.generate.spec.invalid-id',
        message: `Group id "${group.id}" must match /^[A-Za-z_][A-Za-z0-9_]*$/.`,
      });
      continue;
    }
    if (group.type !== undefined && !IDENTIFIER_RE.test(group.type)) {
      diagnostics.push({
        severity: 'error',
        code: 'mcp.generate.spec.invalid-type',
        message: `Group "${group.id}" type "${group.type}" must be a valid identifier.`,
      });
    }
    if (groupMap.has(group.id)) {
      diagnostics.push({
        severity: 'error',
        code: 'mcp.generate.spec.duplicate-id',
        message: `Duplicate group id "${group.id}".`,
      });
      continue;
    }
    groupMap.set(group.id, group);
  }

  // Validate group parent references and detect cycles.
  for (const group of groups) {
    if (group.parent !== undefined && !groupMap.has(group.parent)) {
      diagnostics.push({
        severity: 'error',
        code: 'mcp.generate.spec.unknown-group',
        message: `Group "${group.id}" references unknown parent group "${group.parent}".`,
      });
    }
  }
  // Iteratively detect group cycles and enforce bounded nesting depth (<= 32).
  for (const id of groupMap.keys()) {
    const seen = new Set<string>();
    let cursor: string | undefined = id;
    let depth = 0;
    while (cursor !== undefined && groupMap.has(cursor)) {
      if (seen.has(cursor)) {
        diagnostics.push({
          severity: 'error',
          code: 'mcp.generate.spec.cyclic-group',
          message: `Group hierarchy contains a cycle involving "${cursor}".`,
        });
        break;
      }
      seen.add(cursor);
      depth += 1;
      if (depth > MAX_GROUP_NESTING_DEPTH) {
        diagnostics.push({
          severity: 'error',
          code: 'mcp.generate.spec.group-depth',
          message: `Group "${id}" exceeds maximum nesting depth of ${MAX_GROUP_NESTING_DEPTH}.`,
        });
        break;
      }
      cursor = groupMap.get(cursor)?.parent;
    }
  }

  const nodeMap = new Map<string, SpecNode>();
  for (const node of nodes) {
    if (!IDENTIFIER_RE.test(node.id)) {
      diagnostics.push({
        severity: 'error',
        code: 'mcp.generate.spec.invalid-id',
        message: `Node id "${node.id}" must match /^[A-Za-z_][A-Za-z0-9_]*$/.`,
      });
      continue;
    }
    if (node.type !== undefined && !IDENTIFIER_RE.test(node.type)) {
      diagnostics.push({
        severity: 'error',
        code: 'mcp.generate.spec.invalid-type',
        message: `Node "${node.id}" type "${node.type}" must be a valid identifier.`,
      });
    }
    if (nodeMap.has(node.id) || groupMap.has(node.id)) {
      diagnostics.push({
        severity: 'error',
        code: 'mcp.generate.spec.duplicate-id',
        message: `Duplicate id "${node.id}" across nodes/groups.`,
      });
      continue;
    }
    if (node.group !== undefined && !groupMap.has(node.group)) {
      diagnostics.push({
        severity: 'error',
        code: 'mcp.generate.spec.unknown-group',
        message: `Node "${node.id}" references unknown group "${node.group}".`,
      });
    }
    nodeMap.set(node.id, node);
  }

  for (const [index, edge] of edges.entries()) {
    if (!nodeMap.has(edge.from) && !groupMap.has(edge.from)) {
      diagnostics.push({
        severity: 'error',
        code: 'mcp.generate.spec.unknown-endpoint',
        message: `Edge ${index} references unknown source "${edge.from}".`,
      });
    }
    if (!nodeMap.has(edge.to) && !groupMap.has(edge.to)) {
      diagnostics.push({
        severity: 'error',
        code: 'mcp.generate.spec.unknown-endpoint',
        message: `Edge ${index} references unknown target "${edge.to}".`,
      });
    }
    if (edge.relation !== undefined && !IDENTIFIER_RE.test(edge.relation)) {
      diagnostics.push({
        severity: 'error',
        code: 'mcp.generate.spec.invalid-relation',
        message: `Edge ${index} relation "${edge.relation}" must be a valid identifier.`,
      });
    }
  }

  if (notation === 'uml-sequence' && groups.length > 0) {
    const memberCounts = new Map<string, number>();
    for (const node of nodes) {
      if (node.group !== undefined) {
        memberCounts.set(node.group, (memberCounts.get(node.group) ?? 0) + 1);
      }
    }
    for (const group of groups) {
      if (group.parent !== undefined) {
        diagnostics.push({
          severity: 'error',
          code: 'mcp.generate.spec.unsupported-groups',
          message: `UML sequence participant groups cannot be nested ("${group.id}" has parent "${group.parent}").`,
        });
      }
      if (group.type !== undefined) {
        diagnostics.push({
          severity: 'error',
          code: 'mcp.generate.spec.unsupported-groups',
          message: `UML sequence participant group "${group.id}" does not support custom group type "${group.type}".`,
        });
      }
      if (groupMap.has(group.id) && (memberCounts.get(group.id) ?? 0) === 0) {
        diagnostics.push({
          severity: 'error',
          code: 'mcp.generate.spec.unsupported-groups',
          message: `UML sequence participant group "${group.id}" must contain at least one participant.`,
        });
      }
    }
    for (const [index, edge] of edges.entries()) {
      if (groupMap.has(edge.from) || groupMap.has(edge.to)) {
        diagnostics.push({
          severity: 'error',
          code: 'mcp.generate.spec.unsupported-groups',
          message: `Edge ${index} cannot target a UML sequence participant group ("${edge.from}" -> "${edge.to}").`,
        });
      }
    }
  }

  if (diagnostics.length > 0) {
    return { ok: false, diagnostics };
  }

  // Compute qualified IDs iteratively for nested groups and nodes.
  const qualifiedId = new Map<string, string>();
  if (notation === 'uml-sequence') {
    for (const id of groupMap.keys()) {
      qualifiedId.set(id, id);
    }
    for (const node of nodes) {
      qualifiedId.set(node.id, node.id);
    }
  } else {
    for (const id of groupMap.keys()) {
      const chain: string[] = [];
      let cursor: string | undefined = id;
      while (cursor !== undefined) {
        chain.push(cursor);
        cursor = groupMap.get(cursor)?.parent;
      }
      chain.reverse();
      qualifiedId.set(id, chain.join('.'));
    }
    for (const node of nodes) {
      qualifiedId.set(node.id, node.group ? `${qualifiedId.get(node.group)!}.${node.id}` : node.id);
    }
  }

  const lines: string[] = [`@diagram ${notation}`];
  if (edition !== '0.2.8') {
    lines.push(`@coralVersion ${quoteCoral(edition)}`);
  }
  if (spec.title) {
    const safeTitle = sanitizeSingleLineComment(spec.title);
    if (safeTitle) lines.push(`// ${safeTitle}`);
  }
  if (spec.direction && notation !== 'uml-sequence') {
    lines.push(`layout [direction: ${spec.direction}]`);
  }

  const formatNodeLine = (node: SpecNode, indent: string): string[] => {
    const kind = node.type ?? defaultNodeKindForNotation(notation);
    const attrs: string[] = [];
    if (node.symbol) attrs.push(`symbol: ${quoteCoral(node.symbol)}`);
    if (node.variant) attrs.push(`variant: ${quoteCoral(node.variant)}`);
    if (node.technology) attrs.push(`technology: ${quoteCoral(node.technology)}`);
    if (node.description) attrs.push(`description: ${quoteCoral(node.description)}`);
    if (detailed && notation === 'infrastructure' && !node.technology) {
      attrs.push('provider: "generic"');
    }
    const bracket = attrs.length > 0 ? ` [${attrs.join(', ')}]` : '';
    const asLabel = node.label !== undefined ? ` as ${quoteCoral(node.label)}` : '';
    if (notation === 'erd') {
      return [
        `${indent}${node.id} ${kind}${bracket}${asLabel} {`,
        `${indent}  columns {`,
        `${indent}    id uuid [pk]`,
        `${indent}  }`,
        `${indent}}`,
      ];
    }
    return [`${indent}${node.id} ${kind}${bracket}${asLabel}`];
  };

  const childGroupsByParent = new Map<string | undefined, SpecGroup[]>();
  for (const group of groups) {
    const list = childGroupsByParent.get(group.parent) ?? [];
    list.push(group);
    childGroupsByParent.set(group.parent, list);
  }
  const nodesByGroup = new Map<string | undefined, SpecNode[]>();
  for (const node of nodes) {
    const list = nodesByGroup.get(node.group) ?? [];
    list.push(node);
    nodesByGroup.set(node.group, list);
  }

  const emitGroup = (group: SpecGroup, indent: string) => {
    const kind = group.type ?? defaultGroupKindForNotation(notation);
    const asLabel = group.label !== undefined ? ` as ${quoteCoral(group.label)}` : '';
    lines.push(`${indent}${group.id} ${kind}${asLabel} {`);
    for (const node of nodesByGroup.get(group.id) ?? []) {
      lines.push(...formatNodeLine(node, `${indent}  `));
    }
    for (const child of childGroupsByParent.get(group.id) ?? []) {
      emitGroup(child, `${indent}  `);
    }
    lines.push(`${indent}}`);
  };

  if (notation === 'uml-sequence') {
    for (const node of nodes) {
      lines.push(...formatNodeLine(node, ''));
    }
    for (const group of groups) {
      const members = (nodesByGroup.get(group.id) ?? []).map((n) => n.id).join(', ');
      const labelBracket = group.label !== undefined ? ` [label: ${quoteCoral(group.label)}]` : '';
      lines.push(`${group.id} = participants ${members}${labelBracket}`);
    }
  } else {
    for (const node of nodesByGroup.get(undefined) ?? []) {
      lines.push(...formatNodeLine(node, ''));
    }
    for (const group of childGroupsByParent.get(undefined) ?? []) {
      emitGroup(group, '');
    }
  }

  if (edges.length > 0) {
    lines.push('');
    for (let i = 0; i < edges.length; i++) {
      const edge = edges[i]!;
      const fromRef = qualifiedId.get(edge.from)!;
      const toRef = qualifiedId.get(edge.to)!;
      const asLabel = edge.label !== undefined ? ` as ${quoteCoral(edge.label)}` : '';
      if (notation === 'erd') {
        lines.push(`edge${i} = ${fromRef} ||--o{ ${toRef}${asLabel}`);
        continue;
      }
      if (notation === 'uml-sequence') {
        let op: string;
        let relBracket = '';
        if (edge.relation === 'return') {
          op = '-.->';
        } else if (edge.relation === 'async') {
          op = '->';
        } else if (edge.relation === 'sync') {
          op = '-#>';
        } else if (edge.relation === 'create') {
          op = '-.->';
          relBracket = ' [create]';
        } else if (edge.relation === 'destroy') {
          op = edge.style === 'dashed' ? '-.->' : '-#>';
          relBracket = ' [destroy]';
        } else {
          op = edge.style === 'dashed' ? '-.->' : '-#>';
          if (edge.relation) relBracket = ` [${edge.relation}]`;
        }
        lines.push(`msg${i} = ${fromRef} ${op} ${toRef}${relBracket}${asLabel}`);
        continue;
      }
      const op = edge.style === 'dashed' ? '-.->' : '->';
      const attrs: string[] = [];
      if (edge.relation) attrs.push(edge.relation);
      if (edge.style === 'dotted') attrs.push('style: "dotted"');
      const bracket = attrs.length > 0 ? ` [${attrs.join(', ')}]` : '';
      lines.push(`edge${i} = ${fromRef} ${op} ${toRef}${bracket}${asLabel}`);
    }
  }

  return { ok: true, coral: `${lines.join('\n')}\n` };
}

function emitModernCoral(
  data: DiagramData,
  notation: GenerateNotation,
  edition: GenerateEdition,
  detailed: boolean,
): string {
  const lines: string[] = [`@diagram ${notation}`];
  if (edition !== '0.2.8') {
    lines.push(`@coralVersion ${quoteCoral(edition)}`);
  }
  const nodes = data.nodes;
  if (notation === 'uml-state') {
    lines.push('start initial');
    for (const node of nodes) {
      const kind = mapModernNodeKind(notation, node);
      lines.push(`${node.id} ${kind} as ${quoteCoral(node.label)}`);
    }
    lines.push('done final');
    if (nodes.length > 0) {
      lines.push(`start -> ${nodes[0]!.id}`);
      for (let i = 0; i < data.edges.length; i++) {
        const edge = data.edges[i]!;
        lines.push(`edge${i} = ${edge.source} -> ${edge.target}` + (edge.label ? ` as ${quoteCoral(edge.label)}` : ''));
      }
      lines.push(`${nodes.at(-1)!.id} -> done`);
    }
    return `${lines.join('\n')}\n`;
  }

  for (const node of nodes) {
    const kind = mapModernNodeKind(notation, node);
    const meta = detailed && notation === 'infrastructure' ? ' [provider: "generic"]' : '';
    if (notation === 'erd') {
      lines.push(`${node.id} ${kind}${meta} as ${quoteCoral(node.label)} {`);
      lines.push('  columns {');
      lines.push('    id uuid [pk]');
      lines.push('  }');
      lines.push('}');
    } else if (notation === 'uml-class' && detailed) {
      lines.push(`${node.id} ${kind} as ${quoteCoral(node.label)} {`);
      lines.push('  attributes {');
      lines.push('    + id: String');
      lines.push('  }');
      lines.push('}');
    } else {
      lines.push(`${node.id} ${kind}${meta} as ${quoteCoral(node.label)}`);
    }
  }
  if (data.edges.length > 0) {
    lines.push('');
    for (let i = 0; i < data.edges.length; i++) {
      const edge = data.edges[i]!;
      const label = edge.label ? ` as ${quoteCoral(edge.label)}` : '';
      if (notation === 'erd') {
        lines.push(`edge${i} = ${edge.source} ||--o{ ${edge.target}${label}`);
      } else if (notation === 'uml-sequence') {
        lines.push(`msg${i} = ${edge.source} -#> ${edge.target}${label}`);
      } else if (notation === 'uml-class') {
        lines.push(`edge${i} = ${edge.source} -> ${edge.target}${label}`);
      } else if (notation === 'flowchart') {
        lines.push(`edge${i} = ${edge.source} -> ${edge.target} [flow]${label}`);
      } else if (notation === 'infrastructure') {
        const infraRel = edge.relation === 'data_flow' ? 'data'
          : edge.relation === 'http_request' ? 'sync'
            : edge.relation === 'event' ? 'async' : undefined;
        lines.push(`edge${i} = ${edge.source} -> ${edge.target}${infraRel ? ` [${infraRel}]` : ''}${label}`);
      } else if (notation === 'block') {
        lines.push(`edge${i} = ${edge.source} -> ${edge.target} [flow]${label}`);
      } else if (notation === 'architecture') {
        const archRel = edge.relation === 'data_flow' ? 'data'
          : edge.relation === 'http_request' ? 'sync'
            : edge.relation === 'event' ? 'async' : undefined;
        lines.push(`edge${i} = ${edge.source} -> ${edge.target}${archRel ? ` [${archRel}]` : ''}${label}`);
      } else {
        const rel = edge.relation && edge.relation !== 'dependency' ? ` [${edge.relation}]` : '';
        lines.push(`edge${i} = ${edge.source} -> ${edge.target}${rel}${label}`);
      }
    }
  }
  return `${lines.join('\n')}\n`;
}

function verifyAndEmit(
  coral: string,
  format: 'dsl' | 'json',
  notation: GenerateNotation,
  effectiveEdition: GenerateEdition,
  fallbackNodeCount: number,
  fallbackEdgeCount: number,
) {
  const verified = verifyPortableSuccessorSource028(coral);
  if (!verified.graph || verified.diagnostics.length > 0) {
    return {
      content: [{
        type: 'text' as const,
        text: verified.diagnostics
          .map((d) => `${d.code}: ${d.message}${d.hint ? `\n  Hint: ${d.hint}` : ''}`)
          .join('\n') || 'Failed to verify generated Coral source.',
      }],
      structuredContent: {
        format,
        notation,
        edition: effectiveEdition,
        nodeCount: fallbackNodeCount,
        edgeCount: fallbackEdgeCount,
        diagnostics: verified.diagnostics,
      },
      isError: true as const,
    };
  }
  const countNodes = (items: readonly { children?: readonly unknown[] }[]): number => {
    let total = 0;
    for (const item of items) {
      total += 1;
      if (Array.isArray(item.children) && item.children.length > 0) {
        total += countNodes(item.children as readonly { children?: readonly unknown[] }[]);
      }
    }
    return total;
  };
  const nodeCount = countNodes(verified.graph.nodes);
  const edgeCount = verified.graph.edges.length;
  const summary = `Generated ${notation} diagram (${effectiveEdition}) with ${nodeCount} nodes and ${edgeCount} edges.`;

  if (format === 'dsl') {
    return {
      content: [{ type: 'text' as const, text: `${summary}\n\n${coral}` }],
      structuredContent: {
        format,
        notation,
        edition: effectiveEdition,
        nodeCount,
        edgeCount,
        diagnostics: [],
      },
    };
  }

  const core = successorCoreValidationInput029(verified.graph, { limits: true });
  const checked = validateGraphIRSuccessorWithCatalog(core.graph, core.snapshot, core.options);
  if (!checked.valid || checked.errors.length > 0) {
    return {
      content: [{
        type: 'text' as const,
        text: checked.errors.map((e) => `${e.code}: ${e.message} at ${e.path}`).join('\n') || 'Generated GraphIR 4 failed catalog verification.',
      }],
      structuredContent: {
        format,
        notation,
        edition: effectiveEdition,
        nodeCount: 0,
        edgeCount: 0,
        diagnostics: checked.errors,
      },
      isError: true as const,
    };
  }
  return {
    content: [{ type: 'text' as const, text: `${summary}\n\n${JSON.stringify(core.graph, null, 2)}` }],
    structuredContent: {
      format,
      notation,
      edition: effectiveEdition,
      candidateVersion: '4.0.0' as const,
      nodeCount,
      edgeCount,
      diagnostics: [],
    },
  };
}

export async function handleGenerate(args: unknown) {
  const parsed = GenerateArgsSchema.parse(args);
  const { spec, description, format, style, notation, edition } = parsed;
  const detailed = style === "detailed";
  const effectiveEdition = edition ?? defaultEditionForNotation(notation);

  if (spec !== undefined) {
    const compiled = compileSpecToCoral(spec, notation, effectiveEdition, detailed);
    if (!compiled.ok) {
      return {
        content: [{
          type: 'text' as const,
          text: compiled.diagnostics.map((d) => `${d.code}: ${d.message}`).join('\n'),
        }],
        structuredContent: {
          format,
          notation,
          edition: effectiveEdition,
          nodeCount: 0,
          edgeCount: 0,
          diagnostics: compiled.diagnostics,
        },
        isError: true as const,
      };
    }
    return verifyAndEmit(
      compiled.coral,
      format,
      notation,
      effectiveEdition,
      spec.nodes.length + (spec.groups?.length ?? 0),
      spec.edges?.length ?? 0,
    );
  }

  const desc = description ?? '';
  if (desc.trim().length === 0) {
    const diagnostic = {
      severity: 'error' as const,
      code: 'mcp.generate.input.empty',
      message: 'Provide either a structured spec or a non-empty description.',
    };
    return {
      content: [{ type: 'text' as const, text: diagnostic.message }],
      structuredContent: {
        format,
        notation,
        edition: effectiveEdition,
        nodeCount: 0,
        edgeCount: 0,
        diagnostics: [diagnostic],
      },
      isError: true as const,
    };
  }

  // Parse the description to extract diagram components
  const diagramData = parseDescription(desc);

  if (notation === 'architecture' && edition === '0.2.8') {
    const graph = toGraphIR(diagramData, detailed);
    if (format === "dsl") {
      const printed = printInstalledSource028(graph, 'architecture');
      if (!printed.text) return {
        content: [{ type: 'text' as const, text: printed.diagnostics.map((item) => item.message).join('\n') }],
        structuredContent: { format, nodeCount: graph.nodes.length,
          edgeCount: graph.edges.length, diagnostics: printed.diagnostics },
        isError: true as const,
      };
      const summary = `Generated diagram with ${diagramData.nodes.length} nodes and ${diagramData.edges.length} edges.`;
      return {
        content: [{ type: 'text' as const, text: `${summary}\n\n${printed.text}` }],
        structuredContent: { format, nodeCount: graph.nodes.length,
          edgeCount: graph.edges.length, diagnostics: [] },
      };
    }
    const output = JSON.stringify(graph, null, 2);
    const summary = `Generated diagram with ${diagramData.nodes.length} nodes and ${diagramData.edges.length} edges.`;
    return {
      content: [{ type: "text" as const, text: `${summary}\n\n${output}` }],
      structuredContent: {
        format,
        nodeCount: graph.nodes.length,
        edgeCount: graph.edges.length,
        diagnostics: [],
      },
    };
  }

  const coral = emitModernCoral(diagramData, notation, effectiveEdition, detailed);
  return verifyAndEmit(
    coral,
    format,
    notation,
    effectiveEdition,
    diagramData.nodes.length,
    diagramData.edges.length,
  );
}
