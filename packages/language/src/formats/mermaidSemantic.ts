/**
 * Clean-room semantic GraphIR 3 parsers for Mermaid diagrams that have
 * direct native Coral notations:
 * - `stateDiagram` / `stateDiagram-v2` -> `uml-state`
 * - `erDiagram` -> `erd` (Crow's Foot `sourceEnd` / `targetEnd`)
 * - `architecture-beta` -> `architecture`
 * - `block` / `block-beta` -> `block`
 */

import type {
  EndpointMarker,
  GraphEdge,
  GraphIR,
  GraphNode,
  LayoutOptions,
  ParseResult,
  PortSide,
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

export interface MermaidSemanticOptions {
  graphId?: string;
  graphName?: string;
  headerIndex: number;
}

function mapMermaidDirection(dir: string | undefined): LayoutOptions['direction'] | undefined {
  switch (dir?.toUpperCase()) {
    case 'TB':
    case 'TD': return 'DOWN';
    case 'BT': return 'UP';
    case 'LR': return 'RIGHT';
    case 'RL': return 'LEFT';
    default: return undefined;
  }
}

function buildLineOffsets(lines: string[]): number[] {
  const offsets: number[] = [];
  let next = 0;
  for (const line of lines) {
    offsets.push(next);
    next += line.length + 1;
  }
  return offsets;
}

function parseMermaidStateBehavior(raw: string): { kind: 'entry' | 'do' | 'exit'; text: string } | undefined {
  const m = raw.trim().match(/^(entry|do|exit)\s*[:/]\s*(.+)$/i);
  if (!m) return undefined;
  const text = m[2]!.trim();
  return text ? { kind: m[1]!.toLowerCase() as 'entry' | 'do' | 'exit', text } : undefined;
}

function appendMermaidStateBehavior(node: GraphNode, raw: string) {
  const text = raw.trim();
  const prev = Array.isArray(node.properties?.behaviors) ? (node.properties.behaviors as string[]) : [];
  const typed = parseMermaidStateBehavior(text);
  const prevTyped = Array.isArray(node.properties?.stateBehaviors0221)
    ? (node.properties.stateBehaviors0221 as Array<{ kind: 'entry' | 'do' | 'exit'; text: string }>)
    : [];
  node.properties = {
    ...(node.properties ?? {}),
    behaviors: [...prev, text],
    ...(typed ? { stateBehaviors0221: [...prevTyped, typed] } : {}),
  };
  node.description = node.description ? `${node.description}\n${text}` : text;
}

// ============================================================================
// Mermaid State Diagram -> Coral `uml-state` (GraphIR 3)
// ============================================================================

export function parseMermaidStateSemantic(
  sourceLines: string[],
  options: MermaidSemanticOptions,
): ParseResult {
  const nodes: GraphNode[] = [];
  const edges: GraphEdge[] = [];
  const nodeMap = new Map<string, GraphNode>();
  const diagnostics: ParseDiagnostic[] = [];
  const nodeIds = new IdAllocator();
  const edgeIds = new IdAllocator();
  const layoutOptions: LayoutOptions = {};

  // Stack of open composite state nodes (or null for an unrecognized `{` block)
  const blocks: (GraphNode | null)[] = [];
  let noteStart: number | undefined;
  let inAccDescr = false;

  const lineOffsets = buildLineOffsets(sourceLines);
  const warn = (line: number, code: string, message: string, source: string, column?: number) => {
    const raw = sourceLines[line - 1] ?? '';
    const found = raw.indexOf(source);
    const at = column ?? (found >= 0 ? found : Math.max(0, raw.search(/\S/)));
    diagnostics.push(
      parseDiagnostic({
        severity: 'warning',
        code,
        message,
        source,
        position: { line, column: at, offset: (lineOffsets[line - 1] ?? 0) + at },
      }),
    );
  };

  const currentComposite = (): GraphNode | undefined => {
    for (let k = blocks.length - 1; k >= 0; k--) {
      if (blocks[k] !== null) return blocks[k]!;
    }
    return undefined;
  };

  const attach = (node: GraphNode) => {
    const parent = currentComposite();
    if (parent) {
      node.parent = parent.id;
      (parent.children ??= []).push(node);
    } else {
      nodes.push(node);
    }
  };

  const ensureState = (
    id: string,
    opts?: { type?: string; label?: string; composite?: boolean },
  ): GraphNode => {
    const existing = nodeMap.get(id);
    if (existing) {
      if (opts?.composite && existing.type !== 'composite') {
        existing.type = 'composite';
        existing.children ??= [];
      }
      if (opts?.type && opts.type !== 'state' && existing.type === 'state') {
        existing.type = opts.type;
      }
      if (opts?.label) {
        existing.label = opts.label;
      }
      return existing;
    }

    const allocated = nodeIds.reserve(id) ? id : nodeIds.allocateFromLabel(id);
    const node: GraphNode = {
      id: allocated,
      type: opts?.composite ? 'composite' : (opts?.type ?? 'state'),
      label: opts?.label ?? id,
      ...(opts?.composite ? { children: [] } : {}),
    };
    nodeMap.set(id, node);
    nodeMap.set(allocated, node);
    attach(node);
    return node;
  };

  const ensureEndpoint = (token: string, role: 'source' | 'target'): GraphNode => {
    if (token === '[*]') {
      const parent = currentComposite();
      const scopeKey = parent ? `${parent.id}::` : 'root::';
      const key = role === 'source' ? `${scopeKey}__initial__` : `${scopeKey}__final__`;
      const existing = nodeMap.get(key);
      if (existing) return existing;
      const baseId = role === 'source'
        ? (parent ? `${parent.id}_start` : 'start')
        : (parent ? `${parent.id}_end` : 'end');
      const allocated = nodeIds.reserve(baseId) ? baseId : nodeIds.allocateFromLabel(baseId);
      const node: GraphNode = {
        id: allocated,
        type: role === 'source' ? 'initial' : 'final',
        label: role === 'source' ? 'Initial' : 'Final',
      };
      nodeMap.set(key, node);
      nodeMap.set(allocated, node);
      attach(node);
      return node;
    }
    return ensureState(token);
  };

  const reportStyle = (line: number, text: string, column?: number) =>
    warn(line, 'mermaid.state.style.unsupported', `Mermaid state styling "${text}" is not preserved`, text, column);

  for (let index = options.headerIndex + 1; index <= sourceLines.length; index++) {
    if (index === sourceLines.length) {
      if (noteStart === undefined) break;
      index = noteStart;
      noteStart = undefined;
      continue;
    }

    const lineNumber = index + 1;
    const raw = sourceLines[index];
    const line = raw.trim();
    const indent = raw.length - raw.trimStart().length;

    if (noteStart !== undefined) {
      if (/^end\s+note$/i.test(line)) noteStart = undefined;
      continue;
    }
    if (inAccDescr) {
      if (line === '}') inAccDescr = false;
      continue;
    }
    if (!line || line.startsWith('%%')) continue;

    // Accessibility metadata
    const acc = line.match(/^(accTitle|accDescr)\s*(:|\{)/);
    if (acc) {
      warn(lineNumber, 'mermaid.state.statement.unsupported', `Mermaid accessibility statement "${line}" is not preserved`, line);
      if (acc[2] === '{' && !line.endsWith('}')) inAccDescr = true;
      continue;
    }

    const dirMatch = line.match(/^direction\s+(TB|TD|BT|LR|RL)$/i);
    if (dirMatch) {
      const dir = mapMermaidDirection(dirMatch[1]);
      if (dir && blocks.length === 0) layoutOptions.direction = dir;
      continue;
    }

    if (line === '}') {
      blocks.pop();
      continue;
    }

    if (line === '--') {
      warn(
        lineNumber,
        'mermaid.state.concurrency.unsupported',
        'Mermaid concurrent region separator "--" is not preserved; inner states remain inside the composite',
        line,
      );
      continue;
    }

    if (/^(?:classDef|class|style)\s/i.test(line)) {
      reportStyle(lineNumber, line);
      continue;
    }

    const note = line.match(/^note\s+(?:left|right)\s+of\s+([\w-]+)\s*(:.*)?$/i);
    if (note) {
      warn(lineNumber, 'mermaid.state.note.unsupported', `Mermaid state note on "${note[1]}" is not preserved`, line);
      if (!note[2]) noteStart = index;
      continue;
    }

    // Composite state: `state "Label" as id {` or `state id {`
    const composite = line.match(/^state\s+(?:"([^"]*)"\s+as\s+)?([\w-]+)(:::[\w-]+)?\s*\{$/i);
    if (composite) {
      const [, label, id, cls] = composite;
      if (cls) reportStyle(lineNumber, cls);
      const compNode = ensureState(id, { label: label ?? id, composite: true });
      blocks.push(compNode);
      continue;
    }

    // Pseudostate: `state id <<choice|fork|join>>` (also `[[choice]]`)
    const pseudo = line.match(/^state\s+([\w-]+)\s*(?:<<|\[\[)(choice|fork|join)(?:>>|\]\])$/i);
    if (pseudo) {
      const [, id, kind] = pseudo;
      ensureState(id, { type: kind.toLowerCase(), label: id });
      continue;
    }

    // Aliased state: `state "Label" as id`
    const alias = line.match(/^state\s+"([^"]*)"\s+as\s+([\w-]+)(:::[\w-]+)?$/i);
    if (alias) {
      const [, label, id, cls] = alias;
      if (cls) reportStyle(lineNumber, cls);
      ensureState(id, { label });
      continue;
    }

    // Plain state declaration: `state id [: desc]`
    const stateDecl = line.match(/^state\s+"?([\w-]+)"?(:::[\w-]+)?(?:\s*:\s*(.+))?$/i);
    if (stateDecl) {
      const [, id, cls, desc] = stateDecl;
      if (cls) reportStyle(lineNumber, cls);
      const node = ensureState(id);
      if (desc) {
        appendMermaidStateBehavior(node, desc);
      }
      continue;
    }

    // Transition: `A --> B [: label]`
    const trans = line.match(/^(\[\*\]|[\w-]+)(:::[\w-]+)?\s*(-->|->)\s*(\[\*\]|[\w-]+)(:::[\w-]+)?(?:\s*:\s*(.+))?$/);
    if (trans) {
      const [, rawSrc, srcCls, arrowTok, rawDst, dstCls, label] = trans;
      const arrowIdx = line.indexOf(arrowTok);
      const arrowEnd = arrowIdx + arrowTok.length;
      const targetCol = indent + arrowEnd + (line.length - arrowEnd - line.slice(arrowEnd).trimStart().length);
      if (srcCls) reportStyle(lineNumber, srcCls, indent + rawSrc.length);
      if (dstCls) reportStyle(lineNumber, dstCls, targetCol + rawDst.length);

      const srcNode = ensureEndpoint(rawSrc, 'source');
      const dstNode = ensureEndpoint(rawDst, 'target');
      edges.push({
        id: allocateEdgeId(srcNode.id, dstNode.id, edgeIds),
        source: srcNode.id,
        target: dstNode.id,
        type: 'transition',
        ...(label?.trim() ? { label: label.trim() } : {}),
      });
      continue;
    }

    // State internal behavior/description: `State : entry / init()`
    const behavior = line.match(/^([\w-]+)(:::[\w-]+)?\s*:\s*(.+)$/);
    if (behavior) {
      const [, id, cls, desc] = behavior;
      if (cls) reportStyle(lineNumber, cls);
      const node = ensureState(id);
      appendMermaidStateBehavior(node, desc);
      continue;
    }

    warn(
      lineNumber,
      'mermaid.state.statement.unsupported',
      `Mermaid state statement "${line}" is not recognised and is not preserved`,
      line,
    );
    if (line.endsWith('{')) blocks.push(null);
  }

  const graph: GraphIR = {
    version: '3.0.0',
    id: options.graphId ?? 'mermaid-state',
    ...(options.graphName ? { name: options.graphName } : {}),
    nodes,
    edges,
    ...(Object.keys(layoutOptions).length > 0 ? { layoutOptions } : {}),
    metadata: {
      notation: 'uml-state',
      custom: { diagramType: 'state' },
    },
  };
  return finishParse(diagnostics, graph);
}

// ============================================================================
// Mermaid ER Diagram -> Coral `erd` (GraphIR 3 Crow's Foot)
// ============================================================================

const MERMAID_ER_LEFT_CARD: Readonly<Record<string, EndpointMarker['kind']>> = {
  '||': 'one',
  '1': 'one',
  '|o': 'zero-or-one',
  'o|': 'zero-or-one',
  'zero or one': 'zero-or-one',
  'one or zero': 'zero-or-one',
  'only one': 'one',
  'one': 'one',
  '}|': 'one-or-many',
  '|{': 'one-or-many',
  '1+': 'one-or-many',
  'one or more': 'one-or-many',
  'one or many': 'one-or-many',
  'many(1)': 'one-or-many',
  '}o': 'zero-or-many',
  'o{': 'zero-or-many',
  '0+': 'zero-or-many',
  'zero or more': 'zero-or-many',
  'zero or many': 'zero-or-many',
  'many(0)': 'zero-or-many',
  'many(0+)': 'zero-or-many',
  'many': 'zero-or-many',
};

const MERMAID_ER_RIGHT_CARD = MERMAID_ER_LEFT_CARD;

interface MermaidErAttribute {
  type: string;
  name: string;
  primaryKey?: boolean;
  foreignKey?: boolean;
  uniqueKey?: boolean;
  comment?: string;
}

function parseMermaidErAttribute(line: string): MermaidErAttribute | undefined {
  const trimmed = line.trim();
  if (!trimmed) return undefined;
  let comment: string | undefined;
  const withoutComment = trimmed.replace(/\s+"([^"]*)"\s*$/, (_, c: string) => {
    comment = c;
    return '';
  }).trim();

  const parts = withoutComment.split(/\s+/);
  if (parts.length < 2) return undefined;
  const type = parts[0];
  const name = parts[1];
  const keyTokens = parts
    .slice(2)
    .join(',')
    .split(',')
    .map((k) => k.trim().toUpperCase())
    .filter(Boolean);

  return {
    type,
    name,
    ...(keyTokens.includes('PK') ? { primaryKey: true } : {}),
    ...(keyTokens.includes('FK') ? { foreignKey: true } : {}),
    ...(keyTokens.includes('UK') ? { uniqueKey: true } : {}),
    ...(comment ? { comment } : {}),
  };
}

export function parseMermaidErSemantic(
  sourceLines: string[],
  options: MermaidSemanticOptions,
): ParseResult {
  const nodes: GraphNode[] = [];
  const edges: GraphEdge[] = [];
  const nodeMap = new Map<string, GraphNode>();
  const diagnostics: ParseDiagnostic[] = [];
  const nodeIds = new IdAllocator();
  const edgeIds = new IdAllocator();
  const layoutOptions: LayoutOptions = {};
  const lineOffsets = buildLineOffsets(sourceLines);

  let currentEntity: GraphNode | null = null;

  const warn = (line: number, code: string, message: string, source: string) => {
    const raw = sourceLines[line - 1] ?? '';
    const col = Math.max(0, raw.search(/\S/));
    diagnostics.push(
      parseDiagnostic({
        severity: 'warning',
        code,
        message,
        source,
        position: { line, column: col, offset: (lineOffsets[line - 1] ?? 0) + col },
      }),
    );
  };

  const ensureEntity = (rawName: string, aliasLabel?: string): GraphNode => {
    const cleanName = rawName.replace(/^"|"$/g, '').trim();
    const existing = nodeMap.get(cleanName);
    if (existing) {
      if (aliasLabel) existing.label = aliasLabel;
      return existing;
    }
    const id = nodeIds.reserve(cleanName) ? cleanName : nodeIds.allocateFromLabel(cleanName);
    const node: GraphNode = {
      id,
      type: 'entity',
      label: aliasLabel ?? cleanName,
    };
    nodeMap.set(cleanName, node);
    nodeMap.set(id, node);
    nodes.push(node);
    return node;
  };

  const CARD_ALT =
    '(?:\\|\\||\\|o|o\\||\\}\\||\\|\\{|\\}o|o\\{|zero or more|zero or many|zero or one|one or zero|one or more|one or many|only one|many\\(0\\+\\)|many\\(0\\)|many\\(1\\)|many|one|0\\+|1\\+|1)';
  const REL_RE = new RegExp(
    `^("[^"]+"|[A-Za-z_][\\w-]*)\\s*(${CARD_ALT})\\s*(--|\\.\\.|to|optionally to)\\s*(${CARD_ALT})\\s*("[^"]+"|[A-Za-z_][\\w-]*)\\s*:\\s*(.*)$`,
    'i',
  );

  for (let index = options.headerIndex + 1; index < sourceLines.length; index++) {
    const lineNumber = index + 1;
    let line = sourceLines[index].trim();
    if (!line || line.startsWith('%%')) continue;

    if (currentEntity) {
      if (line === '}') {
        currentEntity = null;
        continue;
      }
      const attr = parseMermaidErAttribute(line);
      if (attr) {
        const list = Array.isArray(currentEntity.properties?.attributes)
          ? (currentEntity.properties.attributes as MermaidErAttribute[])
          : [];
        currentEntity.properties = { ...(currentEntity.properties ?? {}), attributes: [...list, attr] };
      }
      continue;
    }

    const dirMatch = line.match(/^direction\s+(TB|TD|BT|LR|RL)$/i);
    if (dirMatch) {
      const dir = mapMermaidDirection(dirMatch[1]);
      if (dir) layoutOptions.direction = dir;
      continue;
    }

    if (/^(?:classDef|class|style)\s/i.test(line)) {
      warn(lineNumber, 'mermaid.er.style.unsupported', `Mermaid ER styling "${line}" is not preserved`, line);
      continue;
    }

    if (/^(?:accTitle|accDescr)\b/i.test(line)) continue;

    // Strip `:::class` shorthand with warning
    const clsMatch = line.match(/:::[\w-]+/);
    if (clsMatch) {
      warn(lineNumber, 'mermaid.er.style.unsupported', `Mermaid ER class "${clsMatch[0]}" is not preserved`, clsMatch[0]);
      line = line.replace(/:::[\w-]+/g, '').trim();
    }

    // Entity block start: `ENTITY ["Label"] {` or `ENTITY {`
    const blockMatch = line.match(/^("[^"]+"|[A-Za-z_][\w-]*)(?:\["([^"]+)"\])?\s*\{\s*(\})?$/);
    if (blockMatch) {
      const entity = ensureEntity(blockMatch[1], blockMatch[2]);
      entity.properties = { ...(entity.properties ?? {}), attributes: entity.properties?.attributes ?? [] };
      if (!blockMatch[3]) currentEntity = entity;
      continue;
    }

    // Relationship: `A ||--o{ B : label` or word cardinalities
    const relMatch = line.match(REL_RE);
    if (relMatch) {
      const [, leftRaw, leftCardRaw, linkTok, rightCardRaw, rightRaw, labelRaw] = relMatch;
      const left = ensureEntity(leftRaw);
      const right = ensureEntity(rightRaw);
      const leftKind = MERMAID_ER_LEFT_CARD[leftCardRaw.toLowerCase()];
      const rightKind = MERMAID_ER_RIGHT_CARD[rightCardRaw.toLowerCase()];
      const nonIdentifying = linkTok === '..' || linkTok.toLowerCase() === 'optionally to';
      const label = labelRaw.trim().replace(/^"|"$/g, '');

      edges.push({
        id: allocateEdgeId(left.id, right.id, edgeIds),
        source: left.id,
        target: right.id,
        type: nonIdentifying ? 'nonIdentifying' : 'identifying',
        ...(label ? { label } : {}),
        ...(nonIdentifying ? { style: { lineStyle: 'dashed' } } : {}),
        ...(leftKind ? { sourceEnd: { marker: { kind: leftKind, fill: 'unspecified' } } } : {}),
        ...(rightKind ? { targetEnd: { marker: { kind: rightKind, fill: 'unspecified' } } } : {}),
      });
      continue;
    }

    // Standalone entity declaration: `ENTITY["Label"]` or `ENTITY`
    const bareEntity = line.match(/^("[^"]+"|[A-Za-z_][\w-]*)(?:\["([^"]+)"\])?$/);
    if (bareEntity) {
      ensureEntity(bareEntity[1], bareEntity[2]);
      continue;
    }
  }

  const graph: GraphIR = {
    version: '3.0.0',
    id: options.graphId ?? 'mermaid-er',
    ...(options.graphName ? { name: options.graphName } : {}),
    nodes,
    edges,
    ...(Object.keys(layoutOptions).length > 0 ? { layoutOptions } : {}),
    metadata: {
      notation: 'erd',
      custom: { diagramType: 'er' },
    },
  };
  return finishParse(diagnostics, graph);
}

// ============================================================================
// Mermaid `architecture-beta` -> Coral `architecture` (GraphIR 3)
// ============================================================================

function architectureTypeFromIcon(icon: string | undefined): string {
  if (!icon) return 'service';
  const i = icon.toLowerCase();
  if (/(?:database|disk|storage|aurora|rds|postgres|mysql|mongo|redis|dynamo|s3|glacier|bucket)/.test(i)) {
    return 'database';
  }
  if (/(?:queue|kafka|sqs|sns|rabbit|amqp|broker|pubsub|eventbridge)/.test(i)) {
    return 'queue';
  }
  if (/(?:cloud|internet|globe|cdn|cloudfront|gateway|external)/.test(i)) {
    return 'external_api';
  }
  if (/(?:user|person|actor|client)/.test(i)) {
    return 'actor';
  }
  return 'service';
}

const ARCH_SIDE_TO_PORT: Readonly<Record<string, { id: string; side: PortSide }>> = {
  T: { id: 'north', side: 'NORTH' },
  B: { id: 'south', side: 'SOUTH' },
  L: { id: 'west', side: 'WEST' },
  R: { id: 'east', side: 'EAST' },
};

export function parseMermaidArchitectureSemantic(
  sourceLines: string[],
  options: MermaidSemanticOptions,
): ParseResult {
  const nodes: GraphNode[] = [];
  const edges: GraphEdge[] = [];
  const nodeMap = new Map<string, GraphNode>();
  const diagnostics: ParseDiagnostic[] = [];
  const edgeIds = new IdAllocator();
  const lineOffsets = buildLineOffsets(sourceLines);

  const info = (line: number, code: string, message: string, source: string) => {
    const raw = sourceLines[line - 1] ?? '';
    const col = Math.max(0, raw.search(/\S/));
    diagnostics.push(
      parseDiagnostic({
        severity: 'info',
        code,
        message,
        source,
        position: { line, column: col, offset: (lineOffsets[line - 1] ?? 0) + col },
      }),
    );
  };

  const attach = (node: GraphNode, parentId: string | undefined) => {
    if (parentId) {
      node.parent = parentId;
      const parent = nodeMap.get(parentId);
      if (parent) {
        (parent.children ??= []).push(node);
        return;
      }
    }
    nodes.push(node);
  };

  const ensurePort = (node: GraphNode | undefined, sideCode: string): string | undefined => {
    const spec = ARCH_SIDE_TO_PORT[sideCode.toUpperCase()];
    if (!node || !spec) return undefined;
    const ports = (node.ports ??= []);
    if (!ports.some((p) => p.id === spec.id)) {
      ports.push({ id: spec.id, side: spec.side });
    }
    return spec.id;
  };

  for (let index = options.headerIndex + 1; index < sourceLines.length; index++) {
    const lineNumber = index + 1;
    const line = sourceLines[index].trim();
    if (!line || line.startsWith('%%')) continue;

    if (/^(?:align|title|accTitle|accDescr)\b/i.test(line)) {
      if (/^align\b/i.test(line)) {
        info(lineNumber, 'mermaid.architecture.layout-hint.dropped', `Alignment hint "${line}" is not represented in GraphIR`, line);
      }
      continue;
    }

    // `group id[(icon)|"text"][[label]] [in parent]`
    const groupMatch = line.match(
      /^group\s+([\w-]+)(?:\(([^)]*)\)|\s*"((?:\\.|[^"])*)"|\s*'((?:\\.|[^'])*)')?(?:\[([^\]]*)\])?(?:\s+in\s+([\w-]+))?$/i,
    );
    if (groupMatch) {
      const id = groupMatch[1];
      const icon = groupMatch[2] ?? groupMatch[3] ?? groupMatch[4];
      const label = groupMatch[5];
      const parentId = groupMatch[6];
      const node: GraphNode = {
        id,
        type: 'group',
        label: label || id,
        children: [],
        ...(icon ? { properties: { icon } } : {}),
      };
      nodeMap.set(id, node);
      attach(node, parentId);
      continue;
    }

    // `service id[(icon)|"text"][[label]] [in parent]`
    const svcMatch = line.match(
      /^service\s+([\w-]+)(?:\(([^)]*)\)|\s*"((?:\\.|[^"])*)"|\s*'((?:\\.|[^'])*)')?(?:\[([^\]]*)\])?(?:\s+in\s+([\w-]+))?$/i,
    );
    if (svcMatch) {
      const id = svcMatch[1];
      const icon = svcMatch[2] ?? svcMatch[3] ?? svcMatch[4];
      const label = svcMatch[5];
      const parentId = svcMatch[6];
      const node: GraphNode = {
        id,
        type: architectureTypeFromIcon(icon),
        label: label || id,
        ...(icon ? { properties: { icon } } : {}),
      };
      nodeMap.set(id, node);
      attach(node, parentId);
      continue;
    }

    // `junction id [in parent]`
    const juncMatch = line.match(/^junction\s+([\w-]+)(?:\s+in\s+([\w-]+))?$/i);
    if (juncMatch) {
      const [, id, parentId] = juncMatch;
      const node: GraphNode = {
        id,
        type: 'module',
        label: id,
        properties: { junction: true },
      };
      nodeMap.set(id, node);
      attach(node, parentId);
      continue;
    }

    // Edge: `src[{group}]:L <--|-->|<-->|-- R:dst[{group}]`
    const edgeMatch = line.match(
      /^([\w-]+)(?:\{(\w+)\})?:([TBLR])\s*(<)?--?(>)?\s*([TBLR]):([\w-]+)(?:\{(\w+)\})?$/i,
    );
    if (edgeMatch) {
      const [, rawSrc, srcGroup, rawSrcSide, leftArr, rightArr, rawDstSide, rawDst, dstGroup] = edgeMatch;
      const reversed = Boolean(leftArr && !rightArr);
      const bidirectional = Boolean(leftArr && rightArr);
      const undirected = !leftArr && !rightArr;

      const srcId = reversed ? rawDst : rawSrc;
      const dstId = reversed ? rawSrc : rawDst;
      const srcSide = (reversed ? rawDstSide : rawSrcSide).toUpperCase();
      const dstSide = (reversed ? rawSrcSide : rawDstSide).toUpperCase();

      const srcNode = nodeMap.get(srcId);
      const dstNode = nodeMap.get(dstId);
      const sourcePort = ensurePort(srcNode, srcSide);
      const targetPort = ensurePort(dstNode, dstSide);

      const props: Record<string, unknown> = {
        sourceSide: srcSide,
        targetSide: dstSide,
        bidirectional,
      };
      if (srcGroup) props.sourceGroup = srcGroup;
      if (dstGroup) props.targetGroup = dstGroup;

      const edge: GraphEdge = {
        id: allocateEdgeId(srcId, dstId, edgeIds),
        source: srcId,
        target: dstId,
        type: bidirectional ? 'bidirectional' : 'sync',
        ...(sourcePort ? { sourcePort } : {}),
        ...(targetPort ? { targetPort } : {}),
        ...(bidirectional
          ? {
              sourceEnd: { navigability: 'navigable', marker: { kind: 'arrow', fill: 'filled' } },
              targetEnd: { navigability: 'navigable', marker: { kind: 'arrow', fill: 'filled' } },
            }
          : undirected
            ? { targetEnd: { marker: { kind: 'none', fill: 'unspecified' } } }
            : {}),
        properties: props,
      };
      edges.push(edge);
      continue;
    }
  }

  const graph: GraphIR = {
    version: '3.0.0',
    id: options.graphId ?? 'mermaid-architecture',
    ...(options.graphName ? { name: options.graphName } : {}),
    nodes,
    edges,
    metadata: {
      notation: 'architecture',
      custom: { diagramType: 'architecture' },
    },
  };
  return finishParse(diagnostics, graph);
}

function inferProviderFromIcon(icon: string | undefined): string | undefined {
  if (!icon) return undefined;
  const i = icon.toLowerCase();
  if (/(?:^|[:_-])aws(?:$|[:_-])/.test(i)) return 'aws';
  if (/(?:^|[:_-])(?:gcp|google-cloud)(?:$|[:_-])/.test(i)) return 'gcp';
  if (/(?:^|[:_-])azure(?:$|[:_-])/.test(i)) return 'azure';
  if (/(?:^|[:_-])(?:k8s|kubernetes)(?:$|[:_-])/.test(i)) return 'k8s';
  if (/(?:^|[:_-])docker(?:$|[:_-])/.test(i)) return 'docker';
  if (/(?:^|[:_-])cloudflare(?:$|[:_-])/.test(i)) return 'cloudflare';
  return undefined;
}

function architectureCoralKindFromIcon(icon: string | undefined): string {
  const graphType = architectureTypeFromIcon(icon);
  if (graphType === 'external_api') return 'externalApi';
  return graphType;
}

/**
 * Lower Mermaid `architecture-beta` directly into Stage 4A self-verified
 * editable Coral `@diagram architecture` (`@coralVersion "0.2.21"`).
 */
export function lowerMermaidArchitectureToCoralIr(
  sourceLines: string[],
  headerIndex: number,
  options: { targetEdition?: CoralTargetEdition; comments: string[] },
  diagnostics: TranspileDiagnostic[],
): { ir: CoralSourceIr; idMap: Record<string, string> } {
  const edition: CoralTargetEdition = options.targetEdition ?? '0.2.21';
  const idMap = createNullMap<string>();
  const rawToQualified = createNullMap<string>();
  const rootTaken = new Set<string>();
  const scopeTakenByRaw = new Map<string, Set<string>>();

  interface ArchNodeRec {
    rawId: string;
    localId: string;
    qualifiedId: string;
    kind: string;
    label: string;
    provider?: string;
    parentRawId?: string;
    children: ArchNodeRec[];
  }

  const allNodes = new Map<string, ArchNodeRec>();
  const roots: ArchNodeRec[] = [];
  const rawEdges: Array<{
    src: string;
    dst: string;
    bidirectional: boolean;
    undirected: boolean;
  }> = [];

  const registerNode = (
    rawId: string,
    kind: string,
    label: string,
    parentRawId: string | undefined,
    icon?: string,
  ) => {
    const parentRec = parentRawId ? allNodes.get(parentRawId) : undefined;
    let scopeTaken = rootTaken;
    if (parentRec) {
      let existing = scopeTakenByRaw.get(parentRec.rawId);
      if (!existing) {
        existing = new Set<string>();
        scopeTakenByRaw.set(parentRec.rawId, existing);
      }
      scopeTaken = existing;
    }
    const localId = allocateSanitizedId(rawId, scopeTaken, diagnostics).coralId;
    const qualifiedId = parentRec ? `${parentRec.qualifiedId}.${localId}` : localId;
    const provider = inferProviderFromIcon(icon);
    const rec: ArchNodeRec = {
      rawId,
      localId,
      qualifiedId,
      kind,
      label,
      ...(provider ? { provider } : {}),
      ...(parentRec ? { parentRawId: parentRec.rawId } : {}),
      children: [],
    };
    allNodes.set(rawId, rec);
    rawToQualified[rawId] = qualifiedId;
    idMap[qualifiedId] = rawId;
    if (parentRec) parentRec.children.push(rec);
    else roots.push(rec);
  };

  for (let index = headerIndex + 1; index < sourceLines.length; index++) {
    const line = sourceLines[index]!.trim();
    if (!line || line.startsWith('%%')) continue;

    if (/^align\b/i.test(line)) {
      diagnostics.push({
        severity: 'info',
        code: 'mermaid.architecture.layout-hint.dropped',
        message: `Alignment hint "${line}" is not represented in Coral architecture.`,
        source: line,
      });
      continue;
    }
    if (/^(?:title|accTitle|accDescr)\b/i.test(line)) continue;

    const groupMatch = line.match(
      /^group\s+([\w-]+)(?:\(([^)]*)\)|\s*"((?:\\.|[^"])*)"|\s*'((?:\\.|[^'])*)')?(?:\[([^\]]*)\])?(?:\s+in\s+([\w-]+))?$/i,
    );
    if (groupMatch) {
      const id = groupMatch[1]!;
      const icon = groupMatch[2] ?? groupMatch[3] ?? groupMatch[4];
      const label = groupMatch[5] || id;
      registerNode(id, 'group', label, groupMatch[6], icon);
      continue;
    }

    const svcMatch = line.match(
      /^service\s+([\w-]+)(?:\(([^)]*)\)|\s*"((?:\\.|[^"])*)"|\s*'((?:\\.|[^'])*)')?(?:\[([^\]]*)\])?(?:\s+in\s+([\w-]+))?$/i,
    );
    if (svcMatch) {
      const id = svcMatch[1]!;
      const icon = svcMatch[2] ?? svcMatch[3] ?? svcMatch[4];
      const label = svcMatch[5] || id;
      registerNode(id, architectureCoralKindFromIcon(icon), label, svcMatch[6], icon);
      continue;
    }

    const juncMatch = line.match(/^junction\s+([\w-]+)(?:\s+in\s+([\w-]+))?$/i);
    if (juncMatch) {
      const id = juncMatch[1]!;
      registerNode(id, 'component', id, juncMatch[2]);
      continue;
    }

    const edgeMatch = line.match(
      /^([\w-]+)(?:\{(\w+)\})?:([TBLR])\s*(<)?--?(>)?\s*([TBLR]):([\w-]+)(?:\{(\w+)\})?$/i,
    );
    if (edgeMatch) {
      const [, rawSrc, , , leftArr, rightArr, , rawDst] = edgeMatch;
      const reversed = Boolean(leftArr && !rightArr);
      const bidirectional = Boolean(leftArr && rightArr);
      const undirected = !leftArr && !rightArr;
      rawEdges.push({
        src: reversed ? rawDst! : rawSrc!,
        dst: reversed ? rawSrc! : rawDst!,
        bidirectional,
        undirected,
      });
    }
  }

  const toCoralNode = (rec: ArchNodeRec): CoralNodeIr => ({
    id: rec.localId,
    kind: rec.kind,
    label: rec.label,
    ...(rec.provider ? { provider: rec.provider } : {}),
    ...(rec.kind === 'group' ? { children: rec.children.map(toCoralNode) } : {}),
  });

  const coralNodes: CoralNodeIr[] = roots.map(toCoralNode);
  const coralEdges: CoralEdgeIr[] = [];

  for (const e of rawEdges) {
    const resolve = (rawId: string): string => {
      if (rawToQualified[rawId]) return rawToQualified[rawId]!;
      const localId = allocateSanitizedId(rawId, rootTaken, diagnostics).coralId;
      rawToQualified[rawId] = localId;
      idMap[localId] = rawId;
      coralNodes.push({ id: localId, kind: 'service', label: rawId });
      return localId;
    };
    const source = resolve(e.src);
    const target = resolve(e.dst);
    coralEdges.push({
      source,
      target,
      operator: e.bidirectional ? '<->' : e.undirected ? '--' : '->',
      ...(e.bidirectional ? { relation: 'bidirectional' } : {}),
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

// ============================================================================
// Mermaid `block` / `block-beta` -> Coral `block` (GraphIR 3)
// ============================================================================

function blockSymbolForShape(shape: string): string {
  switch (shape) {
    case 'rounded': return 'block-rounded';
    case 'pill': return 'block-pill';
    case 'cylinder': return 'block-cylinder';
    case 'circle': return 'block-circle';
    case 'diamond': return 'block-diamond';
    default: return 'block-unit';
  }
}

export function parseMermaidBlockSemantic(
  sourceLines: string[],
  options: MermaidSemanticOptions,
): ParseResult {
  const nodes: GraphNode[] = [];
  const edges: GraphEdge[] = [];
  const nodeMap = new Map<string, GraphNode>();
  const diagnostics: ParseDiagnostic[] = [];
  const nodeIds = new IdAllocator();
  const edgeIds = new IdAllocator();
  const groupStack: GraphNode[] = [];
  const lineOffsets = buildLineOffsets(sourceLines);

  let gridColumns: number | undefined;
  let reportedGrid = false;

  const emitDiag = (
    severity: 'warning' | 'info',
    line: number,
    code: string,
    message: string,
    source: string,
  ) => {
    const raw = sourceLines[line - 1] ?? '';
    const col = Math.max(0, raw.search(/\S/));
    diagnostics.push(
      parseDiagnostic({
        severity,
        code,
        message,
        source,
        position: { line, column: col, offset: (lineOffsets[line - 1] ?? 0) + col },
      }),
    );
  };

  const attach = (node: GraphNode) => {
    const parent = groupStack.length > 0 ? groupStack[groupStack.length - 1] : undefined;
    if (parent) {
      node.parent = parent.id;
      (parent.children ??= []).push(node);
    } else {
      nodes.push(node);
    }
  };

  const ensureBlock = (
    rawId: string,
    opts?: { label?: string; shape?: string; span?: number },
  ): GraphNode => {
    const existing = nodeMap.get(rawId);
    if (existing) {
      if (opts?.label && existing.label === existing.id) existing.label = opts.label;
      if (opts?.shape && !existing.symbol) existing.symbol = blockSymbolForShape(opts.shape);
      return existing;
    }
    const id = nodeIds.reserve(rawId) ? rawId : nodeIds.allocateFromLabel(rawId);
    const node: GraphNode = {
      id,
      type: 'block',
      symbol: blockSymbolForShape(opts?.shape ?? 'box'),
      label: opts?.label ?? rawId,
      ...(opts?.span ? { properties: { columnSpan: opts.span } } : {}),
    };
    nodeMap.set(rawId, node);
    nodeMap.set(id, node);
    attach(node);
    return node;
  };

  // Match individual block tokens on a multi-block row:
  // `id[("label")]:span`, `id(["label"])`, `id(("label"))`, `id["label"]`, `id("label")`, `id{"label"}`,
  // block arrow `id<["label"]>(dir)`, `space[:n]`, or bare `id[:n]`
  const TOKEN_RE =
    /([\w-]+)<\["([^"]*)"\]>\(([^)]+)\)(?::(\d+))?|([\w-]+)\[\("([^"]*)"\)\](?::(\d+))?|([\w-]+)\(\["([^"]*)"\]\)(?::(\d+))?|([\w-]+)\(\("([^"]*)"\)\)(?::(\d+))?|([\w-]+)\["([^"]*)"\](?::(\d+))?|([\w-]+)\("([^"]*)"\)(?::(\d+))?|([\w-]+)\{"([^"]*)"\}(?::(\d+))?|([\w-]+)(?::(\d+))?/g;

  for (let index = options.headerIndex + 1; index < sourceLines.length; index++) {
    const lineNumber = index + 1;
    const line = sourceLines[index].trim();
    if (!line || line.startsWith('%%')) continue;

    if (/^(?:classDef|class|style)\s/i.test(line)) {
      emitDiag('warning', lineNumber, 'mermaid.block.style.unsupported', `Mermaid block styling "${line}" is not preserved`, line);
      continue;
    }

    const colMatch = line.match(/^columns\s+(\d+|auto)$/i);
    if (colMatch) {
      if (colMatch[1].toLowerCase() !== 'auto') gridColumns = parseInt(colMatch[1], 10);
      if (!reportedGrid) {
        emitDiag(
          'info',
          lineNumber,
          'mermaid.block.grid.degraded',
          'Mermaid block fixed-grid columns/space layout is not preserved as explicit grid coordinates in GraphIR',
          line,
        );
        reportedGrid = true;
      }
      continue;
    }

    // Compound block start: `block[:id] ["label"] [:span]`
    const compoundMatch = line.match(/^block(?::([\w-]+))?(?:\["([^"]*)"\])?(?::(\d+))?$/i);
    if (compoundMatch) {
      const rawId = compoundMatch[1] ?? `block_group_${nodes.length + 1}`;
      const id = nodeIds.reserve(rawId) ? rawId : nodeIds.allocateFromLabel(rawId);
      const groupNode: GraphNode = {
        id,
        type: 'group',
        symbol: 'block-group',
        label: compoundMatch[2] ?? rawId,
        children: [],
        ...(compoundMatch[3] ? { properties: { columnSpan: parseInt(compoundMatch[3], 10) } } : {}),
      };
      nodeMap.set(rawId, groupNode);
      nodeMap.set(id, groupNode);
      attach(groupNode);
      groupStack.push(groupNode);
      continue;
    }

    if (/^end$/i.test(line)) {
      groupStack.pop();
      continue;
    }

    // Edge: `A["Label"] --> B`, `A --- B`, `A -.-> B`, `A -- "label" --> B`, `A -->|label| B`
    const edgeMatch = line.match(
      /^([\w-]+)(?:\["([^"]*)"\])?\s*(?:--\s*"([^"]*)"\s*(-->|---)|(-->|---|-\.->)\s*(?:\|"?([^"|]*)"?\|)?)\s*([\w-]+)(?:\["([^"]*)"\])?$/,
    );
    if (edgeMatch) {
      const [, id1, label1, midLabel, midArrow, directArrow, pipeLabel, id2, label2] = edgeMatch;
      const arrow = midArrow ?? directArrow;
      const edgeLabel = midLabel ?? pipeLabel;
      const n1 = ensureBlock(id1, label1 ? { label: label1 } : undefined);
      const n2 = ensureBlock(id2, label2 ? { label: label2 } : undefined);
      edges.push({
        id: allocateEdgeId(n1.id, n2.id, edgeIds),
        source: n1.id,
        target: n2.id,
        type: 'flow',
        ...(edgeLabel?.trim() ? { label: edgeLabel.trim() } : {}),
        ...(arrow === '-.->' ? { style: { lineStyle: 'dashed' } } : {}),
        ...(arrow === '---' ? { targetEnd: { marker: { kind: 'none', fill: 'unspecified' } } } : {}),
      });
      continue;
    }

    // Row of one or more blocks / spaces / block-arrows
    TOKEN_RE.lastIndex = 0;
    let match: RegExpExecArray | null;
    while ((match = TOKEN_RE.exec(line)) !== null) {
      if (match[1]) {
        // Block arrow: `id<["label"]>(dir)`
        const label = match[2].trim() || match[3];
        ensureBlock(match[1], {
          label,
          shape: 'box',
          ...(match[4] ? { span: parseInt(match[4], 10) } : {}),
        });
      } else if (match[5]) {
        ensureBlock(match[5], { label: match[6], shape: 'cylinder', ...(match[7] ? { span: parseInt(match[7], 10) } : {}) });
      } else if (match[8]) {
        ensureBlock(match[8], { label: match[9], shape: 'pill', ...(match[10] ? { span: parseInt(match[10], 10) } : {}) });
      } else if (match[11]) {
        ensureBlock(match[11], { label: match[12], shape: 'circle', ...(match[13] ? { span: parseInt(match[13], 10) } : {}) });
      } else if (match[14]) {
        ensureBlock(match[14], { label: match[15], shape: 'box', ...(match[16] ? { span: parseInt(match[16], 10) } : {}) });
      } else if (match[17]) {
        ensureBlock(match[17], { label: match[18], shape: 'rounded', ...(match[19] ? { span: parseInt(match[19], 10) } : {}) });
      } else if (match[20]) {
        ensureBlock(match[20], { label: match[21], shape: 'diamond', ...(match[22] ? { span: parseInt(match[22], 10) } : {}) });
      } else if (match[23]) {
        if (match[23].toLowerCase() === 'space') {
          if (!reportedGrid) {
            emitDiag(
              'info',
              lineNumber,
              'mermaid.block.grid.degraded',
              'Mermaid block fixed-grid columns/space layout is not preserved as explicit grid coordinates in GraphIR',
              line,
            );
            reportedGrid = true;
          }
          continue;
        }
        ensureBlock(match[23], { ...(match[24] ? { span: parseInt(match[24], 10) } : {}) });
      }
    }
  }

  const graph: GraphIR = {
    version: '3.0.0',
    id: options.graphId ?? 'mermaid-block',
    ...(options.graphName ? { name: options.graphName } : {}),
    nodes,
    edges,
    metadata: {
      notation: 'block',
      custom: {
        diagramType: 'block',
        ...(gridColumns !== undefined ? { columns: gridColumns } : {}),
      },
    },
  };
  return finishParse(diagnostics, graph);
}
