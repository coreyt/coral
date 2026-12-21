/**
 * coral_generate tool
 *
 * Generate Coral DSL or Graph-IR from natural language descriptions.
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

const GENERATE_EDITIONS = ["0.2.8", "0.2.14", "0.2.17", "0.2.21"] as const;

type GenerateNotation = (typeof GENERATE_NOTATIONS)[number];
type GenerateEdition = (typeof GENERATE_EDITIONS)[number];

export const generateTool = {
  name: "coral_generate",
  description:
    "Heuristically extract a basic Coral diagram from a natural-language description. Review the result before use.",
  inputSchema: {
    type: "object" as const,
    properties: {
      description: {
        type: "string",
        description:
          "Natural language description of the system architecture to diagram",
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
        description: "Optional Coral edition ('0.2.8' default for architecture; modern notations default to their minimum visual edition)",
      },
    },
    required: ["description"],
  },
};

const GenerateArgsSchema = z.object({
  description: z.string(),
  format: z.enum(["dsl", "json"]).default("dsl"),
  style: z.enum(["minimal", "detailed"]).default("minimal"),
  notation: z.enum(GENERATE_NOTATIONS).default("architecture"),
  edition: z.enum(GENERATE_EDITIONS).optional(),
});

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

const STOP_WORDS = new Set([
  'a', 'an', 'the', 'to', 'from', 'with', 'and', 'or', 'of', 'in', 'on', 'for', 'by', 'is', 'are',
]);

/**
 * Parse natural language to extract diagram components.
 * This intentionally uses deterministic keyword heuristics; it does not claim
 * semantic natural-language understanding.
 */
function parseDescription(description: string): DiagramData {
  const nodes: Node[] = [];
  const edges: Edge[] = [];
  const nodeMap = new Map<string, string>();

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
      return index === 0 ? lower : lower[0].toUpperCase() + lower.slice(1);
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
    return "service"; // Default
  }

  function ensureNode(rawLabel: string): Node | undefined {
    const trimmed = rawLabel.trim();
    if (!trimmed || trimmed.length <= 1) return undefined;
    const id = toId(trimmed);
    if (!id) return undefined;
    const existing = nodes.find((n) => n.id === id);
    if (existing) return existing;
    nodeMap.set(id, trimmed);
    const node: Node = {
      id,
      type: inferType(trimmed),
      label: trimmed.charAt(0).toUpperCase() + trimmed.slice(1),
    };
    nodes.push(node);
    return node;
  }

  function addUniqueEdge(source: string, target: string, relation?: string) {
    if (source === target) return;
    if (edges.some((e) => e.source === source && e.target === target && e.relation === relation)) return;
    edges.push({ source, target, ...(relation ? { relation } : {}) });
  }

  // Extract explicit relations first (e.g. "Gateway -> Auth", "Auth queries Users")
  const explicitRelationPatterns: Array<{ pattern: RegExp; relation: string }> = [
    { pattern: /\b([A-Za-z][A-Za-z0-9_-]*)\s*->\s*([A-Za-z][A-Za-z0-9_-]*)\b/g, relation: "dependency" },
    { pattern: /\b([A-Za-z][A-Za-z0-9_-]*)\s+(?:connects?|calls?|sends?)\s+(?:to\s+)?([A-Za-z][A-Za-z0-9_-]*)\b/gi, relation: "http_request" },
    { pattern: /\b([A-Za-z][A-Za-z0-9_-]*)\s+(?:stores?|writes?|reads?|queries?|persists?)\s+(?:from\s+|to\s+|in\s+)?([A-Za-z][A-Za-z0-9_-]*)\b/gi, relation: "data_flow" },
    { pattern: /\b([A-Za-z][A-Za-z0-9_-]*)\s+(?:publishes?|emits?|triggers?)\s+(?:to\s+)?([A-Za-z][A-Za-z0-9_-]*)\b/gi, relation: "event" },
  ];

  // Extract from "with" clauses: "system with A, B, and C"
  const withMatch = description.match(/with\s+(.+?)(?:\.|$)/i);
  if (withMatch) {
    const components = withMatch[1].split(/,\s*|\s+and\s+/);
    for (const comp of components) {
      ensureNode(comp);
    }
  }

  // Parse explicit relations (preserving "with" clause order when already extracted)
  for (const { pattern, relation } of explicitRelationPatterns) {
    for (const match of description.matchAll(pattern)) {
      const fromRaw = match[1]?.trim();
      const toRaw = match[2]?.trim();
      if (!fromRaw || !toRaw) continue;
      if (STOP_WORDS.has(fromRaw.toLowerCase()) || STOP_WORDS.has(toRaw.toLowerCase())) continue;
      const source = ensureNode(fromRaw);
      const target = ensureNode(toRaw);
      if (source && target) {
        addUniqueEdge(source.id, target.id, relation);
      }
    }
  }

  // If we haven't extracted anything, create a basic structure from known nouns
  if (nodes.length === 0) {
    const mentioned = description.match(/\b(api|database|web|app|server|service|client|cache|frontend|backend)\b/gi);
    if (mentioned) {
      const unique = [...new Set(mentioned.map((m) => m.toLowerCase()))];
      for (const comp of unique) {
        ensureNode(comp);
      }
    }
  }

  // Create fallback edges based on typical flow patterns only when no explicit edges were matched
  if (edges.length === 0 && nodes.length >= 2) {
    const services = nodes.filter((n) => n.type === "service");
    const databases = nodes.filter((n) => n.type === "database");

    for (const service of services) {
      for (const db of databases) {
        addUniqueEdge(service.id, db.id, "data_flow");
      }
    }

    // Connect services in a chain if no other pattern detected
    if (edges.length === 0 && services.length >= 2) {
      for (let i = 0; i < services.length - 1; i++) {
        addUniqueEdge(services[i].id, services[i + 1].id, "http_request");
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

function defaultEditionForNotation(notation: GenerateNotation): GenerateEdition {
  if (notation === 'infrastructure' || notation === 'erd') return '0.2.14';
  if (notation === 'uml-state') return '0.2.17';
  return '0.2.21';
}

function quoteCoral(value: string): string {
  return JSON.stringify(value);
}

function mapModernNodeKind(notation: GenerateNotation, node: Node): string {
  switch (notation) {
    case 'architecture':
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
          : edge.relation === 'http_request' ? 'http'
            : edge.relation === 'event' ? 'event' : undefined;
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

export async function handleGenerate(args: unknown) {
  const parsed = GenerateArgsSchema.parse(args);
  const { description, format, style, notation, edition } = parsed;

  // Parse the description to extract diagram components
  const diagramData = parseDescription(description);
  const detailed = style === "detailed";

  if (notation === 'architecture' && (edition === undefined || edition === '0.2.8')) {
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

  const effectiveEdition = edition ?? defaultEditionForNotation(notation);
  const coral = emitModernCoral(diagramData, notation, effectiveEdition, detailed);
  const verified = verifyPortableSuccessorSource028(coral);
  if (!verified.graph || verified.diagnostics.length > 0) {
    return {
      content: [{
        type: 'text' as const,
        text: verified.diagnostics.map((d) => `${d.code}: ${d.message}`).join('\n') || 'Failed to verify generated Coral source.',
      }],
      structuredContent: {
        format,
        notation,
        edition: effectiveEdition,
        nodeCount: diagramData.nodes.length,
        edgeCount: diagramData.edges.length,
        diagnostics: verified.diagnostics,
      },
      isError: true as const,
    };
  }
  const nodeCount = verified.graph.nodes.length;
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
