/**
 * Graphviz DOT Importer (clean-room implementation from public DOT syntax specification).
 *
 * Converts Graphviz DOT syntax to Graph-IR 3.
 * Supports:
 * - [strict] digraph / graph (case-insensitive keywords)
 * - // line comments, /* block comments *​/, and # preprocessor line comments
 * - Named subgraphs/clusters and anonymous { ... } subgraphs
 * - Chained edges (A -> B -> C [attrs]) and subgraph edge endpoints (A -> { B C })
 * - Scoped default graph/node/edge attribute statements and chained [...] lists
 * - Quoted strings, escape sequences, and "+" string concatenation
 */

import type {
  GraphIR,
  GraphNode,
  GraphEdge,
  Port,
  PortSide,
  ParseResult,
  LayoutOptions,
  EdgeStyle,
} from '../types.js';
import {
  finishParse,
  parseDiagnostic,
  type ParseDiagnostic,
  type SourcePosition,
} from '../diagnostics.js';

export interface DotParseOptions {
  graphId?: string;
  graphName?: string;
}

interface ScopeDefaults {
  node: Record<string, string>;
  edge: Record<string, string>;
}

interface ParseContext {
  nodeMap: Map<string, GraphNode>;
  edges: GraphEdge[];
  strictEdgeKeys: Map<string, GraphEdge>;
  edgeCounter: number;
  diagnostics: ParseDiagnostic[];
  graphId: string;
  graphLabel?: string;
  isDirected: boolean;
  isStrict: boolean;
  layoutOptions: LayoutOptions;
}

interface TokenizeResult {
  tokens: string[];
  positions: SourcePosition[];
}

interface TokenStream {
  tokens: string[];
  positions: SourcePosition[];
  pos: number;
}

const REPRESENTED_GRAPH_ATTRS = new Set(['rankdir', 'label']);
const REPRESENTED_NODE_ATTRS = new Set(['label', 'shape']);
const REPRESENTED_EDGE_ATTRS = new Set(['label', 'style', 'tailport', 'headport']);

const COMPASS_POINTS = new Set(['n', 'ne', 'e', 'se', 's', 'sw', 'w', 'nw', 'c', '_']);
const CARDINAL_COMPASS_TO_SIDE: Readonly<Record<string, PortSide>> = {
  n: 'NORTH',
  s: 'SOUTH',
  e: 'EAST',
  w: 'WEST',
};
const DIAGONAL_COMPASS_TO_SIDE: Readonly<Record<string, PortSide>> = {
  ne: 'NORTH',
  nw: 'NORTH',
  se: 'SOUTH',
  sw: 'SOUTH',
};

interface NodeRef {
  id: string;
  port?: string;
  compass?: string;
  position: SourcePosition;
}

/** Where the token the stream is looking at begins. */
function positionAt(stream: TokenStream): SourcePosition {
  return (
    stream.positions[Math.min(stream.pos, stream.positions.length - 1)] ?? {
      line: 1,
      column: 0,
      offset: 0,
    }
  );
}

/**
 * Parse Graphviz DOT syntax into Graph-IR 3.
 */
export function parseDot(
  source: string,
  options: DotParseOptions = {}
): ParseResult {
  const trimmed = source.trim();

  if (!trimmed) {
    return finishParse([
      parseDiagnostic({
        severity: 'error',
        code: 'dot.input.unparsed',
        message: 'Empty input',
        position: { line: 1, column: 0, offset: 0 },
      }),
    ]);
  }

  const ctx: ParseContext = {
    nodeMap: new Map(),
    edges: [],
    strictEdgeKeys: new Map(),
    edgeCounter: 0,
    diagnostics: [],
    graphId: options.graphId || 'dot-graph',
    isDirected: true,
    isStrict: false,
    layoutOptions: {},
  };

  let stream: TokenStream | undefined;
  try {
    const { tokens, positions } = tokenize(source);
    stream = { tokens, positions, pos: 0 };
    if (tokens.length === 0) {
      return finishParse([
        parseDiagnostic({
          severity: 'error',
          code: 'dot.input.unparsed',
          message: 'Empty input',
          position: { line: 1, column: 0, offset: 0 },
        }),
      ]);
    }
    parseRootGraph(stream, ctx);
  } catch (e) {
    // A tokenizer/parser that runs off the end surfaces as a TypeError; report it as a
    // positioned diagnostic rather than leaking the internal message (R-009 AC-8).
    const raw = e instanceof Error ? e.message : 'Parse error';
    const message = /Cannot read properties of undefined/.test(raw)
      ? 'Unexpected end of input'
      : raw;
    ctx.diagnostics.push(
      parseDiagnostic({
        severity: 'error',
        code: 'dot.input.unparsed',
        message,
        position: stream ? positionAt(stream) : { line: 1, column: 0, offset: 0 },
      })
    );
  }

  // Build final node list (top-level nodes only)
  const nodes: GraphNode[] = [];
  for (const node of ctx.nodeMap.values()) {
    if (!node.parent) {
      nodes.push(node);
    }
  }

  const graph: GraphIR = {
    version: '3.0.0',
    id: ctx.graphId,
    nodes,
    edges: ctx.edges,
  };

  if (options.graphName) {
    graph.name = options.graphName;
  } else if (ctx.graphLabel) {
    graph.name = ctx.graphLabel;
  }

  if (Object.keys(ctx.layoutOptions).length > 0) {
    graph.layoutOptions = ctx.layoutOptions;
  }

  return finishParse(ctx.diagnostics, graph);
}

/**
 * Strip comments from DOT source before tokenization.
 * Handles // line comments, /* block comments *​/, and # line comments
 * (when # is the first non-whitespace character on a line), blanking in place
 * so offsets and line numbers remain identical to the original source.
 */
function stripComments(source: string): string {
  const chars: string[] = new Array(source.length);
  let i = 0;
  let inString = false;
  let stringChar = '';
  let atLineStart = true;

  while (i < source.length) {
    const ch = source[i];

    if (inString) {
      chars[i] = ch;
      if (ch === '\\' && i + 1 < source.length) {
        chars[i + 1] = source[i + 1];
        i += 2;
        continue;
      }
      if (ch === stringChar) {
        inString = false;
      }
      if (ch === '\n') {
        atLineStart = true;
      }
      i++;
      continue;
    }

    if (ch === '"' || ch === "'") {
      inString = true;
      stringChar = ch;
      atLineStart = false;
      chars[i] = ch;
      i++;
      continue;
    }

    // Hash preprocessor/line comment when '#' starts the line (after optional spaces/tabs)
    if (atLineStart && ch === '#') {
      while (i < source.length && source[i] !== '\n') {
        chars[i] = ' ';
        i++;
      }
      continue;
    }

    // Line comment: //
    if (ch === '/' && source[i + 1] === '/') {
      while (i < source.length && source[i] !== '\n') {
        chars[i] = ' ';
        i++;
      }
      continue;
    }

    // Block comment: /* ... */
    if (ch === '/' && source[i + 1] === '*') {
      chars[i] = ' ';
      chars[i + 1] = ' ';
      i += 2;
      while (i < source.length && !(source[i] === '*' && source[i + 1] === '/')) {
        chars[i] = source[i] === '\n' ? '\n' : ' ';
        if (source[i] === '\n') atLineStart = true;
        i++;
      }
      if (i < source.length) {
        chars[i] = ' ';
        if (i + 1 < source.length) chars[i + 1] = ' ';
        i += 2;
      }
      continue;
    }

    chars[i] = ch;
    if (ch === '\n') {
      atLineStart = true;
    } else if (ch !== ' ' && ch !== '\t' && ch !== '\r') {
      atLineStart = false;
    }
    i++;
  }

  return chars.join('');
}

/**
 * Linear-time O(N) DOT tokenizer preserving exact source positions.
 */
function tokenize(source: string): TokenizeResult {
  const cleaned = stripComments(source);

  const tokens: string[] = [];
  const positions: SourcePosition[] = [];

  let line = 1;
  let lineStart = 0;

  let current = '';
  let tokenStartOffset = 0;
  let tokenStartLine = 1;
  let tokenStartColumn = 0;
  let inString = false;
  let stringChar = '';
  let escaped = false;

  const flushCurrent = () => {
    if (current) {
      tokens.push(current);
      positions.push({
        line: tokenStartLine,
        column: tokenStartColumn,
        offset: tokenStartOffset,
      });
      current = '';
    }
  };

  const pushSingle = (tok: string, offset: number, tokLine: number, tokCol: number) => {
    tokens.push(tok);
    positions.push({ line: tokLine, column: tokCol, offset });
  };

  for (let i = 0; i < cleaned.length; i++) {
    const char = cleaned[i];
    const col = i - lineStart;

    if (inString) {
      if (escaped) {
        current += char;
        escaped = false;
      } else if (char === '\\') {
        current += char;
        escaped = true;
      } else {
        current += char;
        if (char === stringChar) {
          flushCurrent();
          inString = false;
        }
      }
      if (char === '\n') {
        line++;
        lineStart = i + 1;
      }
      continue;
    }

    if (char === '"' || char === "'") {
      flushCurrent();
      inString = true;
      stringChar = char;
      tokenStartOffset = i;
      tokenStartLine = line;
      tokenStartColumn = col;
      current = char;
      continue;
    }

    if (char === ' ' || char === '\t' || char === '\r' || char === '\n' || char === '\f' || char === '\v') {
      flushCurrent();
      if (char === '\n') {
        line++;
        lineStart = i + 1;
      }
      continue;
    }

    // Multi-character edge operators
    if (char === '-' && cleaned[i + 1] === '>') {
      flushCurrent();
      pushSingle('->', i, line, col);
      i++;
      continue;
    }

    if (char === '-' && cleaned[i + 1] === '-') {
      flushCurrent();
      pushSingle('--', i, line, col);
      i++;
      continue;
    }

    // String concatenation '+' immediately following a quoted string token
    if (char === '+' && !current) {
      const prev = tokens[tokens.length - 1];
      if (prev && (prev.startsWith('"') || prev.startsWith("'"))) {
        pushSingle('+', i, line, col);
        continue;
      }
    }

    // Single-character delimiters (including ':' for DOT node:port:compass syntax)
    if ('{};[],=:'.includes(char)) {
      flushCurrent();
      pushSingle(char, i, line, col);
      continue;
    }

    if (!current) {
      tokenStartOffset = i;
      tokenStartLine = line;
      tokenStartColumn = col;
    }
    current += char;
  }

  if (inString) {
    throw new Error('Unterminated string literal');
  }

  flushCurrent();
  return { tokens, positions };
}

function peek(stream: TokenStream): string | undefined {
  return stream.tokens[stream.pos];
}

function peekLower(stream: TokenStream): string | undefined {
  const tok = stream.tokens[stream.pos];
  return tok ? tok.toLowerCase() : undefined;
}

function consume(stream: TokenStream): string {
  return stream.tokens[stream.pos++];
}

function expect(stream: TokenStream, expected: string): void {
  const token = consume(stream);
  if (token !== expected) {
    throw new Error(`Expected '${expected}', got '${token}'`);
  }
}

function isQuotedToken(token: string | undefined): boolean {
  return Boolean(
    token &&
      token.length >= 2 &&
      ((token.startsWith('"') && token.endsWith('"')) ||
        (token.startsWith("'") && token.endsWith("'")))
  );
}

function cloneDefaults(defaults: ScopeDefaults): ScopeDefaults {
  return {
    node: { ...defaults.node },
    edge: { ...defaults.edge },
  };
}

function parseRootGraph(stream: TokenStream, ctx: ParseContext): void {
  if (peekLower(stream) === 'strict') {
    consume(stream);
    ctx.isStrict = true;
  }

  const keywordRaw = consume(stream);
  const keyword = keywordRaw?.toLowerCase();

  if (keyword === 'digraph') {
    ctx.isDirected = true;
  } else if (keyword === 'graph') {
    ctx.isDirected = false;
  } else {
    throw new Error(`Expected 'digraph', 'graph', or 'subgraph', got '${keywordRaw}'`);
  }

  // Optional graph ID
  if (peek(stream) !== '{') {
    ctx.graphId = parseId(stream);
  }

  expect(stream, '{');

  const rootDefaults: ScopeDefaults = { node: {}, edge: {} };
  while (peek(stream) && peek(stream) !== '}') {
    parseStatement(stream, ctx, rootDefaults);
  }

  expect(stream, '}');
}

/**
 * Parse a named (`subgraph id { ... }`) or anonymous (`subgraph { ... }` / `{ ... }`)
 * subgraph block, returning the list of node IDs referenced inside it (in order, deduplicated).
 */
function parseSubgraphBlock(
  stream: TokenStream,
  ctx: ParseContext,
  parentDefaults: ScopeDefaults,
  parentId?: string,
  parentNode?: GraphNode
): string[] {
  let hasSubgraphKeyword = false;
  let graphName: string | undefined;

  if (peekLower(stream) === 'subgraph') {
    consume(stream);
    hasSubgraphKeyword = true;
    if (peek(stream) !== '{') {
      graphName = parseId(stream);
    }
  }

  expect(stream, '{');

  const scopedDefaults = cloneDefaults(parentDefaults);
  let activeParentId = parentId;
  let activeParentNode = parentNode;

  if (hasSubgraphKeyword && graphName) {
    let subgraphNode = ctx.nodeMap.get(graphName);
    if (!subgraphNode) {
      subgraphNode = {
        id: graphName,
        type: 'group',
        label: graphName,
        children: [],
      };
      if (parentId) {
        subgraphNode.parent = parentId;
        const outer = ctx.nodeMap.get(parentId);
        if (outer?.children) {
          outer.children.push(subgraphNode);
        }
      }
      ctx.nodeMap.set(graphName, subgraphNode);
    }
    activeParentId = subgraphNode.id;
    activeParentNode = subgraphNode;
  }

  const memberIds: string[] = [];
  const memberSet = new Set<string>();

  while (peek(stream) && peek(stream) !== '}') {
    const touched = parseStatement(stream, ctx, scopedDefaults, activeParentId, activeParentNode);
    for (const id of touched) {
      if (!memberSet.has(id)) {
        memberSet.add(id);
        memberIds.push(id);
      }
    }
  }

  expect(stream, '}');
  return memberIds;
}

function parseStatement(
  stream: TokenStream,
  ctx: ParseContext,
  defaults: ScopeDefaults,
  parentId?: string,
  parentNode?: GraphNode
): string[] {
  const token = peek(stream);
  if (!token) return [];

  const lower = token.toLowerCase();

  // Named or anonymous subgraph statement (may also lead an edge chain: `{ A B } -> C`)
  if (lower === 'subgraph' || token === '{') {
    const members = parseSubgraphBlock(stream, ctx, defaults, parentId, parentNode);
    if (peek(stream) === '->' || peek(stream) === '--') {
      const refs: NodeRef[] = members.map((id) => ({ id, position: positionAt(stream) }));
      const chainMembers = parseEdgeChain(stream, ctx, refs, defaults, parentId, parentNode);
      if (peek(stream) === ';') consume(stream);
      return chainMembers;
    }
    if (peek(stream) === ';') consume(stream);
    return members;
  }

  // Scoped default attribute statements: graph [...], node [...], edge [...]
  if ((lower === 'graph' || lower === 'node' || lower === 'edge') && stream.tokens[stream.pos + 1] === '[') {
    const attrPos = positionAt(stream);
    consume(stream); // keyword
    const attrs = parseAttributeLists(stream);
    if (lower === 'graph') {
      applyGraphAttributes(attrs, ctx, parentNode, attrPos);
    } else if (lower === 'node') {
      Object.assign(defaults.node, attrs);
      reportUnrepresentedAttributes(ctx, 'node', attrs, REPRESENTED_NODE_ATTRS, attrPos);
    } else {
      Object.assign(defaults.edge, attrs);
      reportUnrepresentedAttributes(ctx, 'edge', attrs, REPRESENTED_EDGE_ATTRS, attrPos);
    }
    if (peek(stream) === ';') consume(stream);
    return [];
  }

  // Stray punctuation is not a statement (R-009 AC-8)
  if (';,]}=:'.includes(token) && token.length === 1) {
    ctx.diagnostics.push(
      parseDiagnostic({
        severity: token === ';' ? 'info' : 'error',
        code: 'dot.token.unparsed',
        message: `Unexpected '${token}'`,
        position: positionAt(stream),
        source: token,
      })
    );
    consume(stream);
    return [];
  }

  // Parse node ID (optionally with :port[:compass]) or graph-level key=value statement
  const stmtPos = positionAt(stream);
  const id = parseId(stream);

  // Graph attribute assignment: key = value
  if (peek(stream) === '=') {
    consume(stream); // =
    const value = parseId(stream);
    applyGraphAttributes({ [id]: value }, ctx, parentNode, stmtPos);
    if (peek(stream) === ';') consume(stream);
    return [];
  }

  const firstRef = parseNodeRefTail(stream, id, stmtPos);

  // Edge chain starting from a single node (optionally with port/compass)
  if (peek(stream) === '->' || peek(stream) === '--') {
    const touched = parseEdgeChain(stream, ctx, [firstRef], defaults, parentId, parentNode);
    if (peek(stream) === ';') consume(stream);
    return touched;
  }

  // Node declaration
  let attrs: Record<string, string> = {};
  if (peek(stream) === '[') {
    const attrPos = positionAt(stream);
    attrs = parseAttributeLists(stream);
    reportUnrepresentedAttributes(ctx, 'node', attrs, REPRESENTED_NODE_ATTRS, attrPos);
  }

  ensureNode(ctx, firstRef.id, attrs, defaults.node, parentId);
  if (peek(stream) === ';') consume(stream);
  return [firstRef.id];
}

function parseId(stream: TokenStream): string {
  const token = consume(stream);

  if (isQuotedToken(token)) {
    let combined = unescapeString(token.slice(1, -1));
    // DOT string concatenation: "part1" + "part2"
    while (peek(stream) === '+' && isQuotedToken(stream.tokens[stream.pos + 1])) {
      consume(stream); // '+'
      const next = consume(stream);
      combined += unescapeString(next.slice(1, -1));
    }
    return combined;
  }

  return token;
}

function unescapeString(str: string): string {
  let result = '';
  for (let i = 0; i < str.length; i++) {
    if (str[i] === '\\' && i + 1 < str.length) {
      const next = str[i + 1];
      if (next === '"') { result += '"'; i++; }
      else if (next === "'") { result += "'"; i++; }
      else if (next === 'n') { result += '\n'; i++; }
      else if (next === 't') { result += '\t'; i++; }
      else if (next === '\\') { result += '\\'; i++; }
      else { result += str[i]; }
    } else {
      result += str[i];
    }
  }
  return result;
}

/**
 * Parse one or more consecutive DOT attribute lists: `[a=1, b=2][c=3; d=4]`.
 * Attribute keys are normalized to lowercase for lookup.
 */
function parseAttributeLists(stream: TokenStream): Record<string, string> {
  const attrs: Record<string, string> = {};

  while (peek(stream) === '[') {
    expect(stream, '[');
    while (peek(stream) && peek(stream) !== ']') {
      const next = peek(stream);
      if (next === ',' || next === ';') {
        consume(stream);
        continue;
      }
      const key = parseId(stream).toLowerCase();
      if (peek(stream) === '=') {
        consume(stream); // =
        const value = parseId(stream);
        attrs[key] = value;
      }
      if (peek(stream) === ',' || peek(stream) === ';') {
        consume(stream);
      }
    }
    expect(stream, ']');
  }

  return attrs;
}

function parseNodeRefTail(stream: TokenStream, id: string, position: SourcePosition): NodeRef {
  const ref: NodeRef = { id, position };
  if (peek(stream) !== ':') return ref;

  consume(stream); // ':'
  const first = parseId(stream);
  if (peek(stream) === ':') {
    consume(stream); // second ':'
    const second = parseId(stream);
    ref.port = first;
    ref.compass = second.toLowerCase();
  } else if (COMPASS_POINTS.has(first.toLowerCase())) {
    ref.compass = first.toLowerCase();
  } else {
    ref.port = first;
  }
  return ref;
}

function parsePortAttrValue(value: string): { port?: string; compass?: string } {
  const trimmed = value.trim();
  if (!trimmed) return {};
  const colonIdx = trimmed.indexOf(':');
  if (colonIdx !== -1) {
    const first = trimmed.slice(0, colonIdx);
    const second = trimmed.slice(colonIdx + 1).toLowerCase();
    return { port: first || undefined, compass: second || undefined };
  }
  const lower = trimmed.toLowerCase();
  if (COMPASS_POINTS.has(lower)) {
    return { compass: lower };
  }
  return { port: trimmed };
}

function parseEdgeEndpoint(
  stream: TokenStream,
  ctx: ParseContext,
  defaults: ScopeDefaults,
  parentId?: string,
  parentNode?: GraphNode
): NodeRef[] {
  const next = peek(stream);
  if (next === '{' || next?.toLowerCase() === 'subgraph') {
    const members = parseSubgraphBlock(stream, ctx, defaults, parentId, parentNode);
    const pos = positionAt(stream);
    return members.map((id) => ({ id, position: pos }));
  }
  const pos = positionAt(stream);
  const id = parseId(stream);
  const ref = parseNodeRefTail(stream, id, pos);
  ensureNode(ctx, ref.id, {}, defaults.node, parentId);
  return [ref];
}

function parseEdgeChain(
  stream: TokenStream,
  ctx: ParseContext,
  firstGroup: NodeRef[],
  defaults: ScopeDefaults,
  parentId?: string,
  parentNode?: GraphNode
): string[] {
  const touched: string[] = [];
  const touchedSet = new Set<string>();
  const addTouched = (refs: NodeRef[]) => {
    for (const ref of refs) {
      if (!touchedSet.has(ref.id)) {
        touchedSet.add(ref.id);
        touched.push(ref.id);
      }
    }
  };

  for (const ref of firstGroup) {
    ensureNode(ctx, ref.id, {}, defaults.node, parentId);
  }
  addTouched(firstGroup);

  interface EdgeHop {
    sources: NodeRef[];
    targets: NodeRef[];
    position: SourcePosition;
    inlineAttrs?: Record<string, string>;
  }

  const hops: EdgeHop[] = [];
  let currentGroup = firstGroup;

  while (peek(stream) === '->' || peek(stream) === '--') {
    const opPos = positionAt(stream);
    consume(stream); // arrow

    const nextGroup = parseEdgeEndpoint(stream, ctx, defaults, parentId, parentNode);
    addTouched(nextGroup);

    const hop: EdgeHop = {
      sources: currentGroup,
      targets: nextGroup,
      position: opPos,
    };

    // If an attribute list appears mid-chain (followed by another edge operator),
    // treat it as hop-specific; if it ends the chain, capture it as chain-wide below.
    if (peek(stream) === '[') {
      const attrPos = positionAt(stream);
      const parsed = parseAttributeLists(stream);
      reportUnrepresentedAttributes(ctx, 'edge', parsed, REPRESENTED_EDGE_ATTRS, attrPos);
      if (peek(stream) === '->' || peek(stream) === '--') {
        hop.inlineAttrs = parsed;
      } else {
        hops.push(hop);
        emitEdgeHops(ctx, hops, defaults.edge, parsed);
        return touched;
      }
    }

    hops.push(hop);
    currentGroup = nextGroup;
  }

  let trailingAttrs: Record<string, string> = {};
  if (peek(stream) === '[') {
    const attrPos = positionAt(stream);
    trailingAttrs = parseAttributeLists(stream);
    reportUnrepresentedAttributes(ctx, 'edge', trailingAttrs, REPRESENTED_EDGE_ATTRS, attrPos);
  }

  emitEdgeHops(ctx, hops, defaults.edge, trailingAttrs);
  return touched;
}

function registerNodePort(
  ctx: ParseContext,
  nodeId: string,
  portId: string,
  side: PortSide,
  hasExplicitCompass: boolean,
  compass?: string
): void {
  const node = ctx.nodeMap.get(nodeId);
  if (!node) return;
  if (!node.ports) node.ports = [];
  const existing = node.ports.find((p) => p.id === portId);
  if (existing) {
    if (hasExplicitCompass) {
      existing.side = side;
      if (compass) {
        existing.properties = { ...(existing.properties ?? {}), dotCompass: compass };
      }
    }
    return;
  }
  const port: Port = { id: portId, side };
  if (compass) {
    port.properties = { dotCompass: compass };
  }
  node.ports.push(port);
}

function resolvePortRef(
  ctx: ParseContext,
  nodeId: string,
  portName: string | undefined,
  compass: string | undefined,
  role: 'source' | 'target',
  position: SourcePosition
): { portId?: string; compass?: string } {
  if (!portName && !compass) return {};

  let side: PortSide = role === 'source' ? 'EAST' : 'WEST';
  let hasExplicitCompass = false;

  if (compass) {
    if (compass in CARDINAL_COMPASS_TO_SIDE) {
      side = CARDINAL_COMPASS_TO_SIDE[compass];
      hasExplicitCompass = true;
    } else if (compass in DIAGONAL_COMPASS_TO_SIDE) {
      side = DIAGONAL_COMPASS_TO_SIDE[compass];
      hasExplicitCompass = true;
      ctx.diagnostics.push(
        parseDiagnostic({
          severity: 'info',
          code: 'dot.port.compass-approximated',
          message: `Diagonal DOT compass point ':${compass}' on '${nodeId}' approximated to ${side} port side`,
          position,
        })
      );
    } else if (compass === 'c' || compass === '_') {
      if (compass === 'c') {
        ctx.diagnostics.push(
          parseDiagnostic({
            severity: 'info',
            code: 'dot.port.compass-center',
            message: `Center DOT compass point ':c' on '${nodeId}' has no fixed side; leaving port unconstrained`,
            position,
          })
        );
      }
      if (!portName) {
        return { compass };
      }
    }
  }

  const portId = portName ?? (compass && compass !== 'c' && compass !== '_' ? compass : undefined);
  if (portId) {
    registerNodePort(ctx, nodeId, portId, side, hasExplicitCompass, compass);
  }
  return { portId, compass };
}

function emitEdgeHops(
  ctx: ParseContext,
  hops: Array<{
    sources: NodeRef[];
    targets: NodeRef[];
    position: SourcePosition;
    inlineAttrs?: Record<string, string>;
  }>,
  defaultEdgeAttrs: Record<string, string>,
  chainAttrs: Record<string, string>
): void {
  for (const hop of hops) {
    const effectiveAttrs: Record<string, string> = {
      ...defaultEdgeAttrs,
      ...chainAttrs,
      ...(hop.inlineAttrs ?? {}),
    };

    const parsedStyle = effectiveAttrs.style ? parseEdgeStyle(effectiveAttrs.style) : undefined;
    const hasLineStyle = Boolean(parsedStyle?.lineStyle);
    const tailAttrPort = effectiveAttrs.tailport ? parsePortAttrValue(effectiveAttrs.tailport) : undefined;
    const headAttrPort = effectiveAttrs.headport ? parsePortAttrValue(effectiveAttrs.headport) : undefined;

    for (const sourceRef of hop.sources) {
      for (const targetRef of hop.targets) {
        const srcResolved = resolvePortRef(
          ctx,
          sourceRef.id,
          sourceRef.port ?? tailAttrPort?.port,
          sourceRef.compass ?? tailAttrPort?.compass,
          'source',
          sourceRef.position
        );
        const tgtResolved = resolvePortRef(
          ctx,
          targetRef.id,
          targetRef.port ?? headAttrPort?.port,
          targetRef.compass ?? headAttrPort?.compass,
          'target',
          targetRef.position
        );

        if (ctx.isStrict) {
          const key = ctx.isDirected
            ? `${sourceRef.id}\0${targetRef.id}`
            : sourceRef.id <= targetRef.id
              ? `${sourceRef.id}\0${targetRef.id}`
              : `${targetRef.id}\0${sourceRef.id}`;
          const existing = ctx.strictEdgeKeys.get(key);
          if (existing) {
            if (!existing.label && effectiveAttrs.label) {
              existing.label = effectiveAttrs.label;
            }
            if (!existing.style && hasLineStyle && parsedStyle) {
              existing.style = { ...parsedStyle };
            }
            ctx.diagnostics.push(
              parseDiagnostic({
                severity: 'info',
                code: 'dot.strict.duplicate-edge',
                message: `Collapsed parallel edge '${sourceRef.id}' ${ctx.isDirected ? '->' : '--'} '${targetRef.id}' in strict graph`,
                position: hop.position,
              })
            );
            continue;
          }

          const edge = buildEdge(
            ctx,
            sourceRef.id,
            targetRef.id,
            effectiveAttrs,
            hasLineStyle ? parsedStyle : undefined,
            srcResolved,
            tgtResolved
          );
          ctx.edges.push(edge);
          ctx.strictEdgeKeys.set(key, edge);
          continue;
        }

        ctx.edges.push(
          buildEdge(
            ctx,
            sourceRef.id,
            targetRef.id,
            effectiveAttrs,
            hasLineStyle ? parsedStyle : undefined,
            srcResolved,
            tgtResolved
          )
        );
      }
    }
  }
}

function buildEdge(
  ctx: ParseContext,
  source: string,
  target: string,
  attrs: Record<string, string>,
  style?: EdgeStyle,
  srcPort?: { portId?: string; compass?: string },
  tgtPort?: { portId?: string; compass?: string }
): GraphEdge {
  const edge: GraphEdge = {
    id: `edge_${++ctx.edgeCounter}`,
    source,
    target,
  };

  if (srcPort?.portId) {
    edge.sourcePort = srcPort.portId;
  }
  if (tgtPort?.portId) {
    edge.targetPort = tgtPort.portId;
  }

  if (attrs.label) {
    edge.label = attrs.label;
  }

  if (style && Object.keys(style).length > 0) {
    edge.style = { ...style };
  }

  const edgeProps: Record<string, unknown> = {};
  if (srcPort?.compass) edgeProps.dotSourceCompass = srcPort.compass;
  if (tgtPort?.compass) edgeProps.dotTargetCompass = tgtPort.compass;
  if (Object.keys(edgeProps).length > 0) {
    edge.properties = edgeProps;
  }

  return edge;
}

function ensureNode(
  ctx: ParseContext,
  id: string,
  attrs: Record<string, string>,
  defaultNodeAttrs: Record<string, string>,
  parentId?: string
): void {
  if (ctx.nodeMap.has(id)) {
    const node = ctx.nodeMap.get(id)!;
    if (attrs.label && attrs.label !== '\\N') node.label = attrs.label;
    if (attrs.shape) node.type = shapeToType(attrs.shape);
    return;
  }

  const effectiveShape = attrs.shape ?? defaultNodeAttrs.shape;
  const rawLabel = attrs.label ?? defaultNodeAttrs.label;
  const effectiveLabel = rawLabel && rawLabel !== '\\N' ? rawLabel : id;

  const node: GraphNode = {
    id,
    type: shapeToType(effectiveShape),
    label: effectiveLabel,
  };

  if (parentId) {
    node.parent = parentId;
    const parent = ctx.nodeMap.get(parentId);
    if (parent && parent.children) {
      parent.children.push(node);
    }
  }

  ctx.nodeMap.set(id, node);
}

function shapeToType(shape?: string): string {
  switch (shape?.toLowerCase()) {
    case 'cylinder':
    case 'mcylinder':
      return 'database';
    case 'ellipse':
    case 'circle':
    case 'doublecircle':
      return 'actor';
    case 'diamond':
      return 'module';
    case 'box':
    case 'rect':
    case 'rectangle':
    case 'square':
    default:
      return 'service';
  }
}

function parseEdgeStyle(style: string): EdgeStyle {
  const result: EdgeStyle = {};
  const lower = style.toLowerCase();

  if (lower.includes('dashed')) {
    result.lineStyle = 'dashed';
  } else if (lower.includes('dotted')) {
    result.lineStyle = 'dotted';
  }

  return result;
}

function applyGraphAttributes(
  attrs: Record<string, string>,
  ctx: ParseContext,
  parentNode?: GraphNode,
  position?: SourcePosition
): void {
  const normalized: Record<string, string> = {};
  for (const [k, v] of Object.entries(attrs)) {
    normalized[k.toLowerCase()] = v;
  }

  if (normalized.rankdir) {
    const dirMap: Record<string, LayoutOptions['direction']> = {
      TB: 'DOWN',
      BT: 'UP',
      LR: 'RIGHT',
      RL: 'LEFT',
    };
    ctx.layoutOptions.direction = dirMap[normalized.rankdir.toUpperCase()] || 'DOWN';
  }

  if (normalized.label) {
    if (parentNode) {
      parentNode.label = normalized.label;
    } else {
      ctx.graphLabel = normalized.label;
    }
  }

  if (position) {
    reportUnrepresentedAttributes(ctx, 'graph', normalized, REPRESENTED_GRAPH_ATTRS, position);
  }
}

function reportUnrepresentedAttributes(
  ctx: ParseContext,
  target: 'graph' | 'node' | 'edge',
  attrs: Record<string, string>,
  represented: ReadonlySet<string>,
  position: SourcePosition
): void {
  const unrepresented = Object.keys(attrs).filter((key) => !represented.has(key));
  if (unrepresented.length === 0) return;
  ctx.diagnostics.push(
    parseDiagnostic({
      severity: 'info',
      code: 'dot.attribute.unrepresented',
      message: `Unrepresented DOT ${target} attribute(s): ${unrepresented.join(', ')}`,
      position,
    })
  );
}
