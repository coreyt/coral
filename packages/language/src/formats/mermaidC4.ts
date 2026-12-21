/**
 * Clean-room Mermaid C4 input macro importer & Coral architecture lowerer (IMP-11).
 *
 * Covers `C4Context`, `C4Container`, `C4Component`, `C4Dynamic`, and `C4Deployment`:
 * - `Person`, `System`, `Container`, `Component` + `Db`, `Queue`, and `_Ext` variants
 * - `Enterprise_Boundary`, `System_Boundary`, `Container_Boundary`, `Boundary`,
 *   `Deployment_Node`, `Node`, `Node_L`, `Node_R`
 * - `Rel`, `Rel_U`/`Up`/`D`/`Down`/`L`/`Left`/`R`/`Right`, `Rel_Back`, `BiRel*`,
 *   `RelIndex`
 * - Named `$key="value"` arguments, multi-line calls, HTML line break stripping
 * - Styling / layout directives (`UpdateElementStyle`, `UpdateRelStyle`,
 *   `UpdateLayoutConfig`) reported honestly via diagnostics
 *
 * Lowers to Coral `architecture` GraphIR 3 (`parseMermaidC4`) and editable
 * Coral `@diagram architecture` source IR (`lowerMermaidC4ToCoralIr`).
 */

import type {
  GraphEdge,
  GraphIR,
  GraphNode,
  ParseResult,
} from '../types.js';
import { finishParse, parseDiagnostic, type ParseDiagnostic } from '../diagnostics.js';
import { IdAllocator, allocateEdgeId } from '../ids.js';
import { allocateSanitizedId, createNullMap } from '../transpile/mermaid/lower/ids.js';
import type {
  CoralEdgeIr,
  CoralNodeIr,
  CoralSourceIr,
  CoralTargetEdition,
  TranspileDiagnostic,
} from '../transpile/mermaid/types.js';

export interface MermaidC4ParseOptions {
  graphId?: string;
  graphName?: string;
  headerIndex: number;
  viewKind: string;
}

interface MacroCall {
  name: string;
  positional: string[];
  named: Record<string, string>;
  opensBrace: boolean;
}

interface C4ElementAst {
  kind: 'element';
  macro: string;
  alias: string;
  label: string;
  technology?: string;
  description?: string;
  graphType: string;
  coralKind: string;
  external: boolean;
  line: number;
}

interface C4BoundaryAst {
  kind: 'boundary';
  macro: string;
  alias: string;
  label: string;
  technology?: string;
  description?: string;
  coralKind: 'boundary' | 'systemBoundary' | 'containerBoundary' | 'group';
  children: Array<C4ElementAst | C4BoundaryAst>;
  line: number;
}

interface C4RelAst {
  from: string;
  to: string;
  label?: string;
  technology?: string;
  description?: string;
  bidirectional: boolean;
  stepIndex?: string;
  directionHint?: string;
  line: number;
}

interface C4Ast {
  viewKind: string;
  title?: string;
  roots: Array<C4ElementAst | C4BoundaryAst>;
  rels: C4RelAst[];
  dropped: Array<{ code: string; message: string; line: number; source: string }>;
}

const ELEMENT_SPECS: Readonly<
  Record<string, { graphType: string; coralKind: string; external: boolean; hasTech: boolean }>
> = {
  person: { graphType: 'actor', coralKind: 'actor', external: false, hasTech: false },
  person_ext: { graphType: 'actor', coralKind: 'actor', external: true, hasTech: false },
  system: { graphType: 'service', coralKind: 'system', external: false, hasTech: false },
  system_ext: { graphType: 'external_api', coralKind: 'externalSystem', external: true, hasTech: false },
  systemdb: { graphType: 'database', coralKind: 'database', external: false, hasTech: false },
  systemdb_ext: { graphType: 'database', coralKind: 'database', external: true, hasTech: false },
  systemqueue: { graphType: 'queue', coralKind: 'queue', external: false, hasTech: false },
  systemqueue_ext: { graphType: 'queue', coralKind: 'queue', external: true, hasTech: false },
  container: { graphType: 'service', coralKind: 'service', external: false, hasTech: true },
  container_ext: { graphType: 'external_api', coralKind: 'externalApi', external: true, hasTech: true },
  containerdb: { graphType: 'database', coralKind: 'database', external: false, hasTech: true },
  containerdb_ext: { graphType: 'database', coralKind: 'database', external: true, hasTech: true },
  containerqueue: { graphType: 'queue', coralKind: 'queue', external: false, hasTech: true },
  containerqueue_ext: { graphType: 'queue', coralKind: 'queue', external: true, hasTech: true },
  component: { graphType: 'module', coralKind: 'component', external: false, hasTech: true },
  component_ext: { graphType: 'external_api', coralKind: 'externalApi', external: true, hasTech: true },
  componentdb: { graphType: 'database', coralKind: 'database', external: false, hasTech: true },
  componentdb_ext: { graphType: 'database', coralKind: 'database', external: true, hasTech: true },
  componentqueue: { graphType: 'queue', coralKind: 'queue', external: false, hasTech: true },
  componentqueue_ext: { graphType: 'queue', coralKind: 'queue', external: true, hasTech: true },
};

const BOUNDARY_SPECS: Readonly<
  Record<string, { coralKind: 'boundary' | 'systemBoundary' | 'containerBoundary' | 'group'; hasType: boolean }>
> = {
  enterprise_boundary: { coralKind: 'boundary', hasType: false },
  system_boundary: { coralKind: 'systemBoundary', hasType: false },
  container_boundary: { coralKind: 'containerBoundary', hasType: false },
  boundary: { coralKind: 'boundary', hasType: true },
  deployment_node: { coralKind: 'boundary', hasType: true },
  deployment_node_l: { coralKind: 'boundary', hasType: true },
  deployment_node_r: { coralKind: 'boundary', hasType: true },
  node: { coralKind: 'boundary', hasType: true },
  node_l: { coralKind: 'boundary', hasType: true },
  node_r: { coralKind: 'boundary', hasType: true },
};

function cleanHtml(raw: string | undefined): string | undefined {
  if (raw === undefined) return undefined;
  const cleaned = raw
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/<\/?(?:b|i|u|em|strong|small|span|code)>/gi, '')
    .replace(/\s+/g, ' ')
    .trim();
  return cleaned || undefined;
}

function parenBalance(line: string): number {
  let depth = 0;
  let inQuote = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"' && line[i - 1] !== '\\') {
      inQuote = !inQuote;
    } else if (!inQuote) {
      if (ch === '(') depth++;
      else if (ch === ')') depth--;
    }
  }
  return depth;
}

function parseMacroCall(line: string): MacroCall | null {
  const m = line.match(/^([A-Za-z][A-Za-z0-9_]*)\s*\(([\s\S]*)\)\s*(\{)?\s*$/);
  if (!m) return null;
  const name = m[1];
  const argStr = m[2];
  const opensBrace = Boolean(m[3]);

  const rawArgs: string[] = [];
  let current = '';
  let inQuote = false;
  for (let i = 0; i < argStr.length; i++) {
    const ch = argStr[i];
    if (ch === '"' && argStr[i - 1] !== '\\') {
      inQuote = !inQuote;
      current += ch;
    } else if (ch === ',' && !inQuote) {
      rawArgs.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  if (current.trim().length > 0 || rawArgs.length > 0) {
    rawArgs.push(current.trim());
  }

  const positional: string[] = [];
  const named: Record<string, string> = Object.create(null);

  for (const arg of rawArgs) {
    if (!arg) {
      positional.push('');
      continue;
    }
    const namedMatch = arg.match(/^\$([A-Za-z_]\w*)\s*=\s*([\s\S]+)$/);
    if (namedMatch) {
      const val = namedMatch[2].trim().replace(/^"|"$/g, '').replace(/\\"/g, '"');
      named[namedMatch[1].toLowerCase()] = val;
    } else {
      positional.push(arg.replace(/^"|"$/g, '').replace(/\\"/g, '"'));
    }
  }

  return { name, positional, named, opensBrace };
}

function pick(call: MacroCall, keys: string[], posIndex: number): string | undefined {
  for (const k of keys) {
    if (call.named[k] !== undefined && call.named[k] !== '') return call.named[k];
  }
  const v = call.positional[posIndex];
  return v !== undefined && v !== '' ? v : undefined;
}

function parseMermaidC4Ast(sourceLines: string[], headerIndex: number, viewKind: string): C4Ast {
  const roots: Array<C4ElementAst | C4BoundaryAst> = [];
  const rels: C4RelAst[] = [];
  const dropped: C4Ast['dropped'] = [];
  const stack: C4BoundaryAst[] = [];
  let title: string | undefined;

  const pushItem = (item: C4ElementAst | C4BoundaryAst) => {
    if (stack.length > 0) stack[stack.length - 1]!.children.push(item);
    else roots.push(item);
  };

  for (let i = headerIndex + 1; i < sourceLines.length; i++) {
    const lineNumber = i + 1;
    let trimmed = sourceLines[i]!.trim();
    if (!trimmed || trimmed.startsWith('%%')) continue;

    if (trimmed === '}') {
      if (stack.length > 0) stack.pop();
      continue;
    }

    const titleMatch = trimmed.match(/^title\s+(.+)$/i);
    if (titleMatch) {
      title = cleanHtml(titleMatch[1]);
      continue;
    }

    // Join multi-line macro calls
    if (/^[A-Za-z][A-Za-z0-9_]*\s*\(/.test(trimmed) && parenBalance(trimmed) > 0) {
      let combined = trimmed;
      while (i + 1 < sourceLines.length && parenBalance(combined) > 0) {
        i++;
        const next = sourceLines[i]!.trim();
        if (!next || next.startsWith('%%')) continue;
        combined += ' ' + next;
      }
      trimmed = combined;
    }

    const call = parseMacroCall(trimmed);
    if (!call) {
      dropped.push({
        code: 'mermaid.c4.statement.unsupported',
        message: `Unrecognized Mermaid C4 statement: ${trimmed}`,
        line: lineNumber,
        source: trimmed,
      });
      continue;
    }

    const lower = call.name.toLowerCase();

    // Styling / layout config macros
    if (lower === 'updateelementstyle' || lower === 'updaterelstyle') {
      dropped.push({
        code: 'mermaid.c4.style.dropped',
        message: `Mermaid C4 styling macro "${call.name}" is not represented in Coral architecture.`,
        line: lineNumber,
        source: trimmed,
      });
      continue;
    }
    if (lower === 'updatelayoutconfig') {
      dropped.push({
        code: 'mermaid.c4.layout.dropped',
        message: `Mermaid C4 layout macro "${call.name}" is not represented in Coral architecture.`,
        line: lineNumber,
        source: trimmed,
      });
      continue;
    }

    // Element macros
    const elSpec = ELEMENT_SPECS[lower];
    if (elSpec) {
      const alias = pick(call, ['alias'], 0) ?? `el_${lineNumber}`;
      const label = cleanHtml(pick(call, ['label'], 1)) ?? alias;
      const technology = elSpec.hasTech ? cleanHtml(pick(call, ['techn', 'technology'], 2)) : undefined;
      const description = cleanHtml(
        elSpec.hasTech
          ? pick(call, ['descr', 'description'], 3)
          : pick(call, ['descr', 'description'], 2),
      );
      pushItem({
        kind: 'element',
        macro: call.name,
        alias,
        label,
        ...(technology ? { technology } : {}),
        ...(description ? { description } : {}),
        graphType: elSpec.graphType,
        coralKind: elSpec.coralKind,
        external: elSpec.external,
        line: lineNumber,
      });
      continue;
    }

    // Boundary / Deployment_Node macros
    const bSpec = BOUNDARY_SPECS[lower];
    if (bSpec) {
      const alias = pick(call, ['alias'], 0) ?? `boundary_${lineNumber}`;
      const label = cleanHtml(pick(call, ['label'], 1)) ?? alias;
      const technology = bSpec.hasType ? cleanHtml(pick(call, ['type', 'techn', 'technology'], 2)) : undefined;
      const description = cleanHtml(
        bSpec.hasType
          ? pick(call, ['descr', 'description'], 3)
          : pick(call, ['descr', 'description'], 2),
      );
      const nextIsBrace =
        !call.opensBrace &&
        i + 1 < sourceLines.length &&
        sourceLines[i + 1]!.trim() === '{';
      if (nextIsBrace) i++;

      const node: C4BoundaryAst = {
        kind: 'boundary',
        macro: call.name,
        alias,
        label,
        ...(technology ? { technology } : {}),
        ...(description ? { description } : {}),
        coralKind: bSpec.coralKind,
        children: [],
        line: lineNumber,
      };
      pushItem(node);
      if (call.opensBrace || nextIsBrace) {
        stack.push(node);
      }
      continue;
    }

    // Relationships: Rel*, BiRel*, RelIndex*
    const relMatch = lower.match(/^(bi)?rel(index)?(?:_(u|up|d|down|l|left|r|right|back))?$/);
    if (relMatch) {
      const bidirectional = Boolean(relMatch[1]);
      const indexed = Boolean(relMatch[2]);
      const suffix = relMatch[3];
      const reversed = suffix === 'back';
      const directionHint = suffix && suffix !== 'back' ? suffix : undefined;

      const stepIndex = indexed ? pick(call, ['index'], 0) : undefined;
      const rawFrom = pick(call, ['from'], indexed ? 1 : 0);
      const rawTo = pick(call, ['to'], indexed ? 2 : 1);
      const label = cleanHtml(pick(call, ['label'], indexed ? 3 : 2));
      const technology = cleanHtml(pick(call, ['techn', 'technology'], indexed ? 4 : 3));
      const description = cleanHtml(pick(call, ['descr', 'description'], indexed ? 5 : 4));

      if (rawFrom && rawTo) {
        rels.push({
          from: reversed ? rawTo : rawFrom,
          to: reversed ? rawFrom : rawTo,
          ...(label ? { label } : {}),
          ...(technology ? { technology } : {}),
          ...(description ? { description } : {}),
          bidirectional,
          ...(stepIndex ? { stepIndex } : {}),
          ...(directionHint ? { directionHint } : {}),
          line: lineNumber,
        });
      }
      continue;
    }

    dropped.push({
      code: 'mermaid.c4.statement.unsupported',
      message: `Unrecognized Mermaid C4 macro "${call.name}".`,
      line: lineNumber,
      source: trimmed,
    });
  }

  return { viewKind, title, roots, rels, dropped };
}

/**
 * Parse Mermaid C4 macro source into Coral `architecture` GraphIR 3.
 */
export function parseMermaidC4(
  sourceLines: string[],
  options: MermaidC4ParseOptions,
): ParseResult {
  const ast = parseMermaidC4Ast(sourceLines, options.headerIndex, options.viewKind);
  const diagnostics: ParseDiagnostic[] = [];
  const nodeIds = new IdAllocator();
  const edgeIds = new IdAllocator();
  const aliasToId = new Map<string, string>();
  const nodes: GraphNode[] = [];
  const edges: GraphEdge[] = [];

  for (const d of ast.dropped) {
    diagnostics.push(
      parseDiagnostic({
        severity: d.code.endsWith('.unsupported') ? 'warning' : 'info',
        code: d.code,
        message: d.message,
        position: { line: d.line, column: 0, offset: 0 },
        source: d.source,
      }),
    );
  }

  const lowerNode = (item: C4ElementAst | C4BoundaryAst, parentId?: string): GraphNode => {
    const id = nodeIds.reserve(item.alias) ? item.alias : nodeIds.allocateFromLabel(item.alias);
    aliasToId.set(item.alias, id);
    if (item.kind === 'boundary') {
      const props: Record<string, unknown> = { c4Kind: item.macro.toLowerCase() };
      if (item.technology) props.technology = item.technology;
      const groupNode: GraphNode = {
        id,
        type: 'group',
        label: item.label,
        ...(item.description ? { description: item.description } : {}),
        ...(parentId ? { parent: parentId } : {}),
        children: [],
        properties: props,
      };
      groupNode.children = item.children.map((ch) => lowerNode(ch, id));
      return groupNode;
    }
    const props: Record<string, unknown> = {
      c4Kind: item.macro.toLowerCase(),
      ...(item.external ? { external: true } : {}),
      ...(item.technology ? { technology: item.technology } : {}),
    };
    return {
      id,
      type: item.graphType,
      label: item.label,
      ...(item.description ? { description: item.description } : {}),
      ...(parentId ? { parent: parentId } : {}),
      properties: props,
    };
  };

  for (const root of ast.roots) {
    nodes.push(lowerNode(root));
  }

  for (const rel of ast.rels) {
    const ensureRef = (alias: string): string => {
      const hit = aliasToId.get(alias);
      if (hit) return hit;
      const id = nodeIds.reserve(alias) ? alias : nodeIds.allocateFromLabel(alias);
      aliasToId.set(alias, id);
      nodes.push({ id, type: 'service', label: alias });
      return id;
    };
    const src = ensureRef(rel.from);
    const dst = ensureRef(rel.to);
    const label = rel.stepIndex
      ? (rel.label ? `${rel.stepIndex}. ${rel.label}` : `${rel.stepIndex}.`)
      : rel.label;
    const props: Record<string, unknown> = {};
    if (rel.technology) props.technology = rel.technology;
    if (rel.description) props.description = rel.description;
    if (rel.stepIndex) props.stepIndex = rel.stepIndex;

    edges.push({
      id: allocateEdgeId(src, dst, edgeIds),
      source: src,
      target: dst,
      type: rel.bidirectional ? 'bidirectional' : 'sync',
      ...(label ? { label } : {}),
      ...(rel.bidirectional
        ? {
            sourceEnd: { navigability: 'navigable', marker: { kind: 'arrow', fill: 'filled' } },
            targetEnd: { navigability: 'navigable', marker: { kind: 'arrow', fill: 'filled' } },
          }
        : {}),
      ...(Object.keys(props).length > 0 ? { properties: props } : {}),
    });
  }

  const graph: GraphIR = {
    version: '3.0.0',
    id: options.graphId ?? 'mermaid-c4',
    ...(ast.title ?? options.graphName ? { name: ast.title ?? options.graphName } : {}),
    nodes,
    edges,
    metadata: {
      notation: 'architecture',
      custom: {
        diagramType: 'c4',
        sourceDialect: 'mermaid-c4',
        c4ViewKind: ast.viewKind,
      },
    },
  };

  return finishParse(diagnostics, graph);
}

/**
 * Lower Mermaid C4 macros directly into verified editable Coral `@diagram architecture` IR.
 */
export function lowerMermaidC4ToCoralIr(
  sourceLines: string[],
  headerIndex: number,
  viewKind: string,
  options: { targetEdition?: CoralTargetEdition; comments: string[] },
  diagnostics: TranspileDiagnostic[],
): { ir: CoralSourceIr; idMap: Record<string, string> } {
  const ast = parseMermaidC4Ast(sourceLines, headerIndex, viewKind);
  const idMap = createNullMap<string>();
  const aliasToQualified = createNullMap<string>();
  const rootTaken = new Set<string>();
  const edition: CoralTargetEdition = options.targetEdition ?? '0.2.21';

  for (const d of ast.dropped) {
    diagnostics.push({
      severity: d.code.endsWith('.unsupported') ? 'warning' : 'info',
      code: d.code,
      message: d.message,
      source: d.source,
    });
  }

  const lowerItem = (
    item: C4ElementAst | C4BoundaryAst,
    scopeTaken: Set<string>,
    prefix: string,
  ): CoralNodeIr => {
    const localId = allocateSanitizedId(item.alias, scopeTaken, diagnostics).coralId;
    const qualifiedId = prefix ? `${prefix}.${localId}` : localId;
    idMap[qualifiedId] = item.alias;
    aliasToQualified[item.alias] = qualifiedId;

    if (item.kind === 'boundary') {
      const childTaken = new Set<string>();
      const children = item.children.map((ch) => lowerItem(ch, childTaken, qualifiedId));
      return {
        id: localId,
        kind: item.coralKind,
        label: item.label,
        ...(item.technology ? { technology: item.technology } : {}),
        ...(item.description ? { description: item.description } : {}),
        children,
      };
    }

    return {
      id: localId,
      kind: item.coralKind,
      label: item.label,
      ...(item.technology ? { technology: item.technology } : {}),
      ...(item.description ? { description: item.description } : {}),
    };
  };

  const coralNodes: CoralNodeIr[] = ast.roots.map((r) => lowerItem(r, rootTaken, ''));
  const coralEdges: CoralEdgeIr[] = [];

  for (const rel of ast.rels) {
    const resolveTarget = (alias: string): string => {
      if (aliasToQualified[alias]) return aliasToQualified[alias]!;
      const localId = allocateSanitizedId(alias, rootTaken, diagnostics).coralId;
      idMap[localId] = alias;
      aliasToQualified[alias] = localId;
      coralNodes.push({ id: localId, kind: 'service', label: alias });
      return localId;
    };

    const source = resolveTarget(rel.from);
    const target = resolveTarget(rel.to);
    const label = rel.stepIndex
      ? (rel.label ? `${rel.stepIndex}. ${rel.label}` : `${rel.stepIndex}.`)
      : rel.label;

    coralEdges.push({
      source,
      target,
      operator: rel.bidirectional ? '<->' : '->',
      ...(rel.bidirectional ? { relation: 'bidirectional' } : {}),
      ...(rel.technology ? { technology: rel.technology } : {}),
      ...(rel.description ? { description: rel.description } : {}),
      ...(label ? { label } : {}),
    });
  }

  return {
    ir: {
      notation: 'architecture',
      edition,
      ...(options.comments.length > 0 ? { comments: options.comments } : {}),
      nodes: coralNodes,
      edges: coralEdges,
    },
    idMap,
  };
}
