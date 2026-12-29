/**
 * Pure byte-preserving source-edit splices parameterized by `PlanKernelEnv`.
 *
 * Every splice follows the same 4-step proof loop:
 * validate precondition -> compute minimal byte offsets -> splice without
 * reprinting -> reparse and assert `canonicalJson(after) === canonicalJson(expected)`.
 */
import {
  CAMEL_RELATION_MAP_0214,
  isContainerKind028,
  setCandidateLabel,
  type CandidateEdgeSyntax,
  type CandidateNodeSyntax,
  type CandidatePortSyntax,
} from '../parser/candidate028.js';
import {
  editionAdmits0214,
  editionAdmits0217,
  editionAdmits0221,
  editionAdmitsUserSymbols029,
} from '../parser/header028.js';
import { cloneData } from './clone.js';
import type {
  PlanKernelEnv,
  PlanNodePortResolution,
  PlanSourceGraph,
  PlanSourceNode,
  PlanUserSymbol,
} from './env.js';

/** Map an authored relation token to its projected GraphIR edge `type`. */
export function toProjectedRelationType(
  notationId: string | undefined,
  token: string,
  admits0214: boolean,
): string {
  const mapped = admits0214 && notationId
    ? CAMEL_RELATION_MAP_0214[notationId]?.[token]
    : undefined;
  if (mapped) return mapped;
  if (notationId === 'data-engineering' && token === 'batchFlow') return 'batch-flow';
  return token;
}

/** Map a projected GraphIR edge `type` back to its authored camelCase token when defined. */
export function toAuthoredRelationType(
  notationId: string | undefined,
  projectedType: string,
): string {
  const map = notationId ? CAMEL_RELATION_MAP_0214[notationId] : undefined;
  if (!map) return projectedType;
  for (const [authored, projected] of Object.entries(map)) {
    if (projected === projectedType) return authored;
  }
  return projectedType;
}

/** Match edge statements that produce graph edges (excluding sequence `*` lost/found entries). */
export function isGraphEdgeStatement(item: { readonly kind: string }): item is CandidateEdgeSyntax {
  if (item.kind !== 'edge') return false;
  const edge = item as CandidateEdgeSyntax;
  return edge.source.raw !== '*' && edge.target.raw !== '*';
}

/** Key-sorted JSON with undefined fields dropped: the projection equality every edit checks. */
export function canonicalJson(value: unknown): string {
  const sorted = (item: unknown): unknown => {
    if (Array.isArray(item)) return item.map(sorted);
    if (item && typeof item === 'object') {
      return Object.fromEntries(
        Object.entries(item)
          .filter(([, field]) => field !== undefined)
          .sort(([left], [right]) => (left < right ? -1 : left > right ? 1 : 0))
          .map(([key, field]) => [key, sorted(field)]),
      );
    }
    return item;
  };
  return JSON.stringify(sorted(value));
}

/** Detect uniform CRLF vs LF line endings in a source string. */
export function newlineOf(source: string): string {
  return source.includes('\r\n') && !source.split('\r\n').join('').includes('\n') ? '\r\n' : '\n';
}

export function hasLineCommentOutsideQuotes(source: string): boolean {
  let quote: '"' | "'" | undefined;
  for (let index = 0; index < source.length; index += 1) {
    const char = source[index];
    if (quote) {
      if (char === '\\') index += 1;
      else if (char === quote) quote = undefined;
    } else if (char === '"' || char === "'") quote = char;
    else if (char === '/' && source[index + 1] === '/') return true;
  }
  return false;
}

function findNode(nodes: readonly PlanSourceNode[], id: string): PlanSourceNode | undefined {
  for (const node of nodes) {
    if (node.id === id) return node;
    const child = findNode(node.children ?? [], id);
    if (child) return child;
  }
  return undefined;
}

function subtreeNodeIds(node: PlanSourceNode): Set<string> {
  const ids = new Set<string>();
  const visit = (item: PlanSourceNode): void => {
    ids.add(item.id);
    for (const child of item.children ?? []) visit(child);
  };
  visit(node);
  return ids;
}

function withoutNode(nodes: readonly PlanSourceNode[], id: string): PlanSourceNode[] {
  return nodes
    .filter((node) => node.id !== id)
    .map((node) => {
      if (!node.children) return node;
      const retained = { ...node };
      delete retained.children;
      const children = withoutNode(node.children, id);
      return children.length ? { ...retained, children } : retained;
    });
}

function validPortMeaning(env: PlanKernelEnv, source: string, graph: PlanSourceGraph): boolean {
  const finding = env.validator.checkPorts(source, graph);
  if (!finding) return true;
  // Connection-limit findings (0.2.9) do not block label/position repairs that don't add edges.
  return finding.code === 'coral.port.connections.exceeded';
}

/** Port meaning plus, in edition 0.2.9+, connection limits. */
export function portFinding(env: PlanKernelEnv, source: string, graph: PlanSourceGraph): string | undefined {
  const finding = env.validator.checkPorts(source, graph);
  return finding && `${finding.code}: ${finding.message}`;
}

/** Export gate: verify exact accepted revision matches source and passes validator export gate. */
export function sourceOwnedGraphForExport(
  env: PlanKernelEnv,
  source: string,
  acceptedSource: string | undefined,
  acceptedGraph: PlanSourceGraph | undefined,
): PlanSourceGraph {
  if (source !== acceptedSource || !acceptedGraph) {
    throw new Error('coral.editor.source-export.stale: the current source has no accepted semantic projection');
  }
  const projected = env.runtime.projectSource(source);
  if (!projected.graph || projected.diagnostics.length ||
      canonicalJson(projected.graph) !== canonicalJson(acceptedGraph)) {
    throw new Error('coral.editor.source-export.invalid: the accepted graph no longer matches the current source');
  }
  const refusal = env.validator.checkExportGate(source, projected.graph);
  if (refusal) throw new Error(`${refusal.code}: ${refusal.message}`);
  return projected.graph;
}

/** The existing source writer places coordinates after the label and label placement. */
function nodePositionInsertionOffset(declaration: CandidateNodeSyntax): number {
  const placement = declaration.labelPlacement;
  return [declaration.nodeKind, declaration.label, declaration.bracketClose, placement?.side, placement?.offset]
    .filter((token) => token !== undefined)
    .reduce((end, token) => Math.max(end, token.range.end.offset), 0);
}

/** Move selected roots; displayed local coordinates admit a first authored position. */
export function editSourceOwnedNodePositions(
  env: PlanKernelEnv,
  source: string,
  nodeIds: readonly string[],
  delta: { x: number; y: number },
  displayedPositions?: ReadonlyMap<string, { x: number; y: number }>,
): string {
  const before = env.runtime.projectSource(source);
  if (!before.graph || before.diagnostics.length || !validPortMeaning(env, source, before.graph)) {
    throw new Error('coral.editor.source-position.invalid: the current Coral source has no complete semantic projection');
  }
  if (!Number.isFinite(delta.x) || !Number.isFinite(delta.y)) {
    throw new Error('coral.editor.source-position.invalid: movement must use finite coordinates');
  }
  const selected = new Set(nodeIds);
  const roots = [...selected].filter((id) => {
    const parts = id.split('.');
    return !parts.some((_, index) => index > 0 && selected.has(parts.slice(0, index).join('.')));
  });
  if (!roots.length || (delta.x === 0 && delta.y === 0)) return source;
  const declarations = env.runtime.parseDocument(source).syntax.statements
    .filter((item): item is CandidateNodeSyntax => item.kind === 'node');
  const expected = cloneData(before.graph);
  const replacements: Array<{ start: number; end: number; text: string }> = [];
  for (const id of roots) {
    const declaration = declarations.find((item) => item.qualifiedId === id);
    const node = findNode(expected.nodes, id);
    const origin = node?.position ?? displayedPositions?.get(id);
    if (!declaration || !node || !origin) {
      throw new Error(`coral.editor.source-position.missing: node ${id} needs an authored @ (x, y) position`);
    }
    const position = { x: origin.x + delta.x, y: origin.y + delta.y };
    if (!Number.isFinite(position.x) || !Number.isFinite(position.y)) {
      throw new Error('coral.editor.source-position.invalid: movement exceeds finite coordinates');
    }
    node.position = position;
    if (declaration.position) {
      for (const axis of ['x', 'y'] as const) {
        if (delta[axis] === 0) continue;
        const token = declaration.position[axis];
        replacements.push({ start: token.range.start.offset, end: token.range.end.offset, text: String(position[axis]) });
      }
    } else {
      const at = nodePositionInsertionOffset(declaration);
      replacements.push({ start: at, end: at, text: ` @ (${position.x}, ${position.y})` });
    }
  }
  let edited = source;
  for (const replacement of replacements.sort((left, right) => right.start - left.start)) {
    edited = edited.slice(0, replacement.start) + replacement.text + edited.slice(replacement.end);
  }
  const after = env.runtime.projectSource(edited);
  if (!after.graph || after.diagnostics.length || canonicalJson(after.graph) !== canonicalJson(expected)) {
    throw new Error('coral.editor.source-position.loss: the move changed meaning beyond the selected positions');
  }
  return edited;
}

/**
 * Set one node's authored local position. Existing `@ (x, y)` coordinates are
 * replaced; otherwise the canonical ` @ (x, y)` is inserted after the label
 * and label placement.
 */
export function setSourceOwnedNodePosition(
  env: PlanKernelEnv,
  source: string,
  nodeId: string,
  position: { x: number; y: number },
  options?: { pinned?: boolean },
): string {
  const before = env.runtime.projectSource(source);
  if (!before.graph || before.diagnostics.length || !validPortMeaning(env, source, before.graph)) {
    throw new Error('coral.editor.source-position.invalid: the current Coral source has no complete semantic projection');
  }
  if (!Number.isFinite(position.x) || !Number.isFinite(position.y)) {
    throw new Error('coral.editor.source-position.invalid: a position needs finite coordinates');
  }
  const node = findNode(before.graph.nodes, nodeId);
  const declaration = env.runtime.parseDocument(source).syntax.statements.find(
    (item): item is CandidateNodeSyntax => item.kind === 'node' && (item as CandidateNodeSyntax).qualifiedId === nodeId,
  );
  if (!node || !declaration || declaration.kind !== 'node') {
    throw new Error(`coral.editor.source-position.missing: node ${nodeId} is not declared`);
  }
  const authored = declaration.position;
  const at = nodePositionInsertionOffset(declaration);
  let edited: string;
  if (authored) {
    let closeParen = authored.y.range.end.offset;
    while (closeParen < source.length && (source[closeParen] === ' ' || source[closeParen] === '\t')) {
      closeParen += 1;
    }
    if (source[closeParen] !== ')') {
      throw new Error('coral.editor.source-position.invalid: authored position is missing closing parenthesis');
    }
    const tail = source.slice(closeParen + 1);
    const pinMatch = /^[ \t]+pinned\b/.exec(tail);
    let nextTail = tail;
    if (options?.pinned === true && !pinMatch) {
      nextTail = ` pinned${tail}`;
    } else if (options?.pinned === false && pinMatch) {
      nextTail = tail.slice(pinMatch[0].length);
    }
    edited = source.slice(0, authored.x.range.start.offset) + String(position.x) +
      source.slice(authored.x.range.end.offset, authored.y.range.start.offset) + String(position.y) +
      source.slice(authored.y.range.end.offset, closeParen + 1) + nextTail;
  } else {
    const pinSuffix = options?.pinned === true ? ' pinned' : '';
    edited = `${source.slice(0, at)} @ (${position.x}, ${position.y})${pinSuffix}${source.slice(at)}`;
  }
  const after = env.runtime.projectSource(edited);
  const expected = cloneData(before.graph);
  const expectedNode = findNode(expected.nodes, nodeId)!;
  expectedNode.position = { x: position.x, y: position.y };
  if (options?.pinned === true) expectedNode.pinned = true;
  else if (options?.pinned === false) delete expectedNode.pinned;
  if (!after.graph || after.diagnostics.length || canonicalJson(after.graph) !== canonicalJson(expected)) {
    throw new Error('coral.editor.source-position.loss: the position changed meaning beyond this node');
  }
  return edited;
}

export interface SourceOwnedNodeLabelPlacement {
  side: string;
  offset: number;
}

/** Change only the approved placement fields of one explicit authored label. */
export function editSourceOwnedNodeLabelPlacement(
  env: PlanKernelEnv,
  source: string,
  nodeId: string,
  placement: SourceOwnedNodeLabelPlacement,
): string {
  const fail = (reason: string): never => { throw new Error(`coral.editor.source-label-placement.${reason}`); };
  if (!['above', 'below', 'left', 'right', 'center'].includes(placement.side) ||
    !Number.isFinite(placement.offset) || placement.offset < 0 ||
    (placement.side === 'center' && placement.offset !== 0)) fail('invalid');
  const before = env.runtime.projectSource(source);
  if (!before.graph || before.diagnostics.length || !validPortMeaning(env, source, before.graph)) fail('invalid');
  const graph = before.graph!;
  const declaration = env.runtime.parseDocument(source).syntax.statements.find(
    (item): item is CandidateNodeSyntax => item.kind === 'node' && (item as CandidateNodeSyntax).qualifiedId === nodeId,
  );
  const node = findNode(graph.nodes, nodeId);
  if (!declaration || declaration.kind !== 'node' || !node) return fail('missing');
  if (!declaration.label?.value || node.classifier || graph.interaction) fail('unsupported');
  const prior = declaration.labelPlacement;
  if (prior?.side.value === placement.side && Number(prior.offset?.value ?? 0) === placement.offset) return source;
  const replacements: Array<{ start: number; end: number; text: string }> = [];
  const tokenEdit = (token: { range: { start: { offset: number }; end: { offset: number } } }, text: string) =>
    replacements.push({ start: token.range.start.offset, end: token.range.end.offset, text });
  if (prior) {
    if (prior.side.value !== placement.side) tokenEdit(prior.side, placement.side);
    if (prior.offset) {
      if (Number(prior.offset.value) !== placement.offset) tokenEdit(prior.offset, String(placement.offset));
    } else if (placement.offset !== 0) {
      replacements.push({ start: prior.side.range.end.offset, end: prior.side.range.end.offset, text: ` offset ${placement.offset}` });
    }
  } else {
    const end = declaration.label!.range.end.offset;
    replacements.push({ start: end, end, text: ` label ${placement.side} offset ${placement.offset}` });
  }
  let edited = source;
  for (const change of replacements.sort((left, right) => right.start - left.start)) {
    edited = edited.slice(0, change.start) + change.text + edited.slice(change.end);
  }
  const expected = cloneData(graph);
  findNode(expected.nodes, nodeId)!.labelPlacement = {
    side: placement.side as 'above' | 'below' | 'left' | 'right' | 'center',
    ...(prior?.offset || !prior || placement.offset !== 0 ? { offset: placement.offset } : {}),
  };
  const after = env.runtime.projectSource(edited);
  if (!after.graph || after.diagnostics.length || canonicalJson(after.graph) !== canonicalJson(expected)) fail('loss');
  return edited;
}

/** Apply an inspector/inline label edit to authored source, never its GraphIR 3 display. */
export function editSourceOwnedNodeLabel(env: PlanKernelEnv, source: string, nodeId: string, label: string): string {
  const before = env.runtime.projectSource(source);
  if (!before.graph || before.diagnostics.length) {
    throw new Error('coral.editor.source-label.invalid: the current Coral source has no complete semantic projection');
  }
  if (!validPortMeaning(env, source, before.graph)) {
    throw new Error('coral.editor.source-label.invalid: the current Coral source has unresolved symbol or port meaning');
  }
  const document = env.runtime.parseDocument(source);
  const declaration = document.syntax.statements.find(
    (item): item is CandidateNodeSyntax => item.kind === 'node' && (item as CandidateNodeSyntax).qualifiedId === nodeId,
  );
  const authored = findNode(before.graph.nodes, nodeId);
  if (!declaration || declaration.kind !== 'node' || !authored) {
    throw new Error(`coral.editor.source-label.missing: node ${nodeId} is not declared`);
  }
  if (authored.label === label) return source;
  const edited = setCandidateLabel(source, declaration, label);
  const after = env.runtime.projectSource(edited);
  if (!after.graph || after.diagnostics.length) {
    throw new Error('coral.editor.source-label.invalid: the edited Coral source did not parse');
  }
  const expected = cloneData(before.graph);
  const expectedNode = findNode(expected.nodes, nodeId)!;
  expectedNode.label = label;
  if ((expectedNode.type === 'class' || expectedNode.type === 'interface' || expectedNode.type === 'enum') &&
      expectedNode.classifier?.kind === expectedNode.type &&
      expectedNode.classifier.name === (declaration.label?.value ?? declaration.id.value)) {
    expectedNode.classifier.name = label;
  }
  if (canonicalJson(after.graph) !== canonicalJson(expected)) {
    throw new Error('coral.editor.source-label.loss: the edit changed meaning beyond this node label');
  }
  return edited;
}

/** Change one connector label in its authored source, without printing the display graph. */
export function editSourceOwnedEdgeLabel(env: PlanKernelEnv, source: string, edgeId: string, label: string): string {
  const before = env.runtime.projectSource(source);
  if (!before.graph || before.diagnostics.length) {
    throw new Error('coral.editor.source-edge-label.invalid: the current Coral source has no complete semantic projection');
  }
  if (!validPortMeaning(env, source, before.graph)) {
    throw new Error('coral.editor.source-edge-label.invalid: the current Coral source has unresolved symbol or port meaning');
  }
  const index = before.graph.edges.findIndex((edge) => edge.id === edgeId);
  const declaration = env.runtime.parseDocument(source).syntax.statements
    .filter(isGraphEdgeStatement)[index];
  if (index < 0 || !declaration || declaration.kind !== 'edge' ||
    (declaration.id && (declaration.qualifiedId ?? declaration.id.value) !== edgeId)) {
    throw new Error(`coral.editor.source-edge-label.missing: connector ${edgeId} is not declared`);
  }
  const authored = before.graph.edges[index]!;
  if (authored.label === label || (authored.label === undefined && label === '')) return source;
  const edited = setCandidateLabel(source, declaration, label);
  const after = env.runtime.projectSource(edited);
  if (!after.graph || after.diagnostics.length) {
    throw new Error('coral.editor.source-edge-label.invalid: the edited Coral source did not parse');
  }
  const expected = cloneData(before.graph);
  expected.edges[index]!.label = label;
  if (canonicalJson(after.graph) !== canonicalJson(expected)) {
    throw new Error('coral.editor.source-edge-label.loss: the edit changed meaning beyond this connector label');
  }
  return edited;
}

/** Remove the authored clause, distinct from deliberately setting an empty label. */
export function removeSourceOwnedEdgeLabel(env: PlanKernelEnv, source: string, edgeId: string): string {
  const before = env.runtime.projectSource(source);
  if (!before.graph || before.diagnostics.length) {
    throw new Error('coral.editor.source-edge-label.invalid: the current Coral source has no complete semantic projection');
  }
  if (!validPortMeaning(env, source, before.graph)) {
    throw new Error('coral.editor.source-edge-label.invalid: the current Coral source has unresolved symbol or port meaning');
  }
  const index = before.graph.edges.findIndex((edge) => edge.id === edgeId);
  const declaration = env.runtime.parseDocument(source).syntax.statements
    .filter(isGraphEdgeStatement)[index];
  if (index < 0 || !declaration || declaration.kind !== 'edge' ||
    (declaration.id && (declaration.qualifiedId ?? declaration.id.value) !== edgeId)) {
    throw new Error(`coral.editor.source-edge-label.missing: connector ${edgeId} is not declared`);
  }
  const label = declaration.label;
  if (!label) return source;
  let start: number;
  let end = label.range.end.offset;
  if (declaration.labelOrigin === 'as') {
    const lineStart = source.lastIndexOf('\n', label.range.start.offset - 1) + 1;
    const prefix = source.slice(lineStart, label.range.start.offset);
    const clause = /[ \t]+as[ \t]+$/.exec(prefix);
    if (!clause) throw new Error('coral.editor.source-edge-label.invalid: malformed `as` clause');
    start = lineStart + clause.index;
  } else if (declaration.labelOrigin === 'keyed' && declaration.bracketClose) {
    const endpointEnd = (declaration.targetPort ?? declaration.target).range.end.offset;
    const open = source.indexOf('[', endpointEnd);
    const close = declaration.bracketClose.range;
    if (open < 0 || open >= close.start.offset) {
      throw new Error('coral.editor.source-edge-label.invalid: missing edge bracket');
    }
    const prefix = source.slice(open + 1, label.range.start.offset);
    const field = /(?:^|,)[ \t]*label[ \t]*:[ \t]*$/.exec(prefix);
    if (!field) throw new Error('coral.editor.source-edge-label.invalid: malformed keyed label');
    start = open + 1 + field.index;
    const following = /^[ \t]*,[ \t]*/.exec(source.slice(end, close.start.offset));
    if (!field[0].startsWith(',') && following) {
      end += following[0].length;
    } else if (!field[0].startsWith(',')) {
      start = endpointEnd;
      end = close.end.offset;
    }
  } else {
    throw new Error('coral.editor.source-edge-label.invalid: unknown label origin');
  }
  const edited = source.slice(0, start) + source.slice(end);
  const after = env.runtime.projectSource(edited);
  if (!after.graph || after.diagnostics.length) {
    throw new Error('coral.editor.source-edge-label.invalid: the edited Coral source did not parse');
  }
  const expected = cloneData(before.graph);
  delete expected.edges[index]!.label;
  if (canonicalJson(after.graph) !== canonicalJson(expected)) {
    throw new Error('coral.editor.source-edge-label.loss: the edit changed meaning beyond this connector label');
  }
  return edited;
}

/** Remove one node's authored `as` label clause; its ID-derived display returns. */
export function removeSourceOwnedNodeLabel(env: PlanKernelEnv, source: string, nodeId: string): string {
  const before = env.runtime.projectSource(source);
  if (!before.graph || before.diagnostics.length || !validPortMeaning(env, source, before.graph)) {
    throw new Error('coral.editor.source-label.invalid: the current Coral source has no complete semantic projection');
  }
  const declaration = env.runtime.parseDocument(source).syntax.statements.find(
    (item): item is CandidateNodeSyntax => item.kind === 'node' && (item as CandidateNodeSyntax).qualifiedId === nodeId,
  );
  const node = findNode(before.graph.nodes, nodeId);
  if (!declaration || declaration.kind !== 'node' || !node) {
    throw new Error(`coral.editor.source-label.missing: node ${nodeId} is not declared`);
  }
  if (!declaration.label) return source;
  if (node.classifier) throw new Error('coral.editor.source-label.unsupported: a classifier name follows its label');
  const lineStart = source.lastIndexOf('\n', declaration.label.range.start.offset - 1) + 1;
  const clause = /[ \t]+as[ \t]+$/.exec(source.slice(lineStart, declaration.label.range.start.offset));
  if (!clause) throw new Error('coral.editor.source-label.invalid: malformed `as` clause');
  const edited = source.slice(0, lineStart + clause.index) + source.slice(declaration.label.range.end.offset);
  const after = env.runtime.projectSource(edited);
  const expected = cloneData(before.graph);
  delete findNode(expected.nodes, nodeId)!.label;
  if (!after.graph || after.diagnostics.length || canonicalJson(after.graph) !== canonicalJson(expected)) {
    throw new Error('coral.editor.source-label.loss: removing the label changed meaning beyond this node label');
  }
  return edited;
}

/**
 * Delete complete connector lines only when all surviving source meaning is identical.
 * `renumberUnnamed` admits shifting later unnamed `edge-N` IDs.
 */
export function deleteSourceOwnedEdges(
  env: PlanKernelEnv,
  source: string,
  edgeIds: readonly string[],
  options: { renumberUnnamed?: boolean } = {},
): string {
  if (!edgeIds.length) return source;
  const before = env.runtime.projectSource(source);
  if (!before.graph || before.diagnostics.length) {
    throw new Error('coral.editor.source-delete.invalid: the current source has no supported graph projection');
  }
  const declarations = env.runtime.parseDocument(source).syntax.statements
    .filter(isGraphEdgeStatement);
  if (declarations.length !== before.graph.edges.length) {
    throw new Error('coral.editor.source-delete.invalid: connector declarations do not match their semantic projection');
  }
  const removed = new Set(edgeIds);
  const ranges: Array<{ start: number; end: number }> = [];
  for (const edgeId of removed) {
    const index = before.graph.edges.findIndex((edge) => edge.id === edgeId);
    const declaration = declarations[index];
    if (index < 0 || !declaration || declaration.kind !== 'edge' ||
      (declaration.id && (declaration.qualifiedId ?? declaration.id.value) !== edgeId)) {
      throw new Error(`coral.editor.source-delete.missing: connector ${edgeId} is not declared`);
    }
    const first = (declaration.id ?? declaration.source).range.start.offset;
    const lineStart = source.lastIndexOf('\n', first - 1) + 1;
    const lineEnd = source.indexOf('\n', first);
    const lineContentEnd = lineEnd < 0 ? source.length : lineEnd;
    const finalToken = [declaration.target, declaration.targetPort, declaration.bracketClose,
      declaration.firstEnd, declaration.secondEnd, declaration.edgeType, declaration.label]
      .filter((token) => token !== undefined)
      .reduce((end, token) => Math.max(end, token.range.end.offset), first);
    if (source.slice(lineStart, first).trim() || source.slice(finalToken, lineContentEnd).trim()) {
      throw new Error('coral.editor.source-delete.comment: edit this connector in source to retain attached commentary');
    }
    ranges.push({ start: lineStart, end: lineEnd < 0 ? source.length : lineEnd + 1 });
  }
  let edited = source;
  for (const range of ranges.sort((left, right) => right.start - left.start)) {
    edited = edited.slice(0, range.start) + edited.slice(range.end);
  }
  const after = env.runtime.projectSource(edited);
  if (!after.graph || after.diagnostics.length) {
    throw new Error('coral.editor.source-delete.invalid: the edited source did not parse');
  }
  const { edges: priorEdges, interaction: priorInteraction, ...priorRest } = before.graph;
  const { edges: nextEdges, interaction: nextInteraction, ...nextRest } = after.graph;
  const expectedInteraction = priorInteraction ? cloneData(priorInteraction) : undefined;
  if (expectedInteraction) {
    const keep = (item: typeof expectedInteraction.items[number]): boolean =>
      item.kind !== 'message' || !removed.has(item.id);
    expectedInteraction.messages = expectedInteraction.messages.filter((message) => !removed.has(message.id));
    expectedInteraction.items = expectedInteraction.items.filter(keep);
    for (const fragment of expectedInteraction.fragments ?? []) {
      for (const operand of fragment.operands) operand.items = operand.items.filter(keep);
    }
  }
  let unnamed = 0;
  const survivingDecls = declarations.filter((_, index) => !removed.has(before.graph!.edges[index]!.id));
  const survivingEdgeList = priorEdges.filter((edge) => !removed.has(edge.id));
  const useAst = survivingDecls.length === survivingEdgeList.length;
  const survivingExplicitIds = new Set(
    survivingEdgeList
      .filter((edge, index) => (useAst ? survivingDecls[index]!.id !== undefined : !/^edge-\d+$/.test(edge.id)))
      .map((edge) => edge.id),
  );
  const survivingEdges = survivingEdgeList.map((edge, index) => {
    const isUnnamed = useAst
      ? survivingDecls[index]!.id === undefined
      : /^edge-\d+$/.test(edge.id);
    if (!options.renumberUnnamed || expectedInteraction || !isUnnamed) return edge;
    let nextId: string;
    do { nextId = `edge-${++unnamed}`; } while (survivingExplicitIds.has(nextId));
    return { ...edge, id: nextId };
  });
  if (canonicalJson(nextRest) !== canonicalJson(priorRest) ||
    canonicalJson(nextEdges) !== canonicalJson(survivingEdges) ||
    canonicalJson(nextInteraction) !== canonicalJson(expectedInteraction)) {
    throw new Error('coral.editor.source-delete.loss: deletion would change a surviving connector identity or meaning');
  }
  return edited;
}

/** Remove one leaf declaration and its owned body without changing surviving source. */
export function deleteSourceOwnedLeafNode(env: PlanKernelEnv, source: string, nodeId: string): string {
  const before = env.runtime.projectSource(source);
  if (!before.graph || before.diagnostics.length) {
    throw new Error('coral.editor.source-node-delete.invalid: the current source has no supported graph projection');
  }
  const node = findNode(before.graph.nodes, nodeId);
  const declaration = env.runtime.parseDocument(source).syntax.statements.find(
    (item): item is CandidateNodeSyntax => item.kind === 'node' && (item as CandidateNodeSyntax).qualifiedId === nodeId,
  );
  if (!node || !declaration || declaration.kind !== 'node') {
    throw new Error(`coral.editor.source-node-delete.missing: node ${nodeId} is not declared`);
  }
  if (Boolean(declaration.blockOpen) !== Boolean(declaration.blockClose) || node.children?.length) {
    throw new Error('coral.editor.source-node-delete.nested: edit this node body or group in Coral source');
  }
  if (before.graph.edges.some((edge) => edge.first.node === nodeId || edge.second.node === nodeId)) {
    throw new Error('coral.editor.source-node-delete.connected: remove this node’s connections in Coral source first');
  }
  const first = declaration.id.range.start.offset;
  const lineStart = source.lastIndexOf('\n', first - 1) + 1;
  const last = declaration.blockClose?.range.end.offset ?? first;
  const lineEnd = source.indexOf('\n', last);
  const lineContentEnd = lineEnd < 0 ? source.length : lineEnd;
  const finalToken = [declaration.nodeKind, declaration.label, declaration.bracketClose,
    declaration.conformanceException, declaration.symbol, declaration.variant,
    declaration.labelPlacement?.side, declaration.labelPlacement?.at, declaration.labelPlacement?.offset,
    declaration.position?.y, declaration.pinned]
    .filter((token) => token !== undefined)
    .reduce((end, token) => Math.max(end, token.range.end.offset), first);
  const positionEnd = declaration.position && !declaration.pinned
    ? source.indexOf(')', declaration.position.y.range.end.offset) + 1 : finalToken;
  const bodyOpen = declaration.blockOpen?.range.end.offset;
  const bodyClose = declaration.blockClose?.range.start.offset;
  const headerLineEnd = source.indexOf('\n', first);
  const multilineBody = bodyOpen !== undefined && bodyClose !== undefined &&
    (headerLineEnd < 0 || bodyClose > headerLineEnd);
  const attachedComment = multilineBody && (
    source.slice(bodyOpen!, headerLineEnd < 0 ? source.length : headerLineEnd).trim() !== '' ||
    source.slice(bodyOpen!, bodyClose!).includes('//'));
  if (source.slice(lineStart, first).trim() || attachedComment ||
    source.slice(declaration.blockClose ? last : Math.max(finalToken, positionEnd), lineContentEnd).trim()) {
    throw new Error('coral.editor.source-node-delete.comment: edit this node in source to retain attached commentary');
  }
  const edited = source.slice(0, lineStart) + source.slice(lineEnd < 0 ? source.length : lineEnd + 1);
  const after = env.runtime.projectSource(edited);
  if (!after.graph || after.diagnostics.length) {
    throw new Error('coral.editor.source-node-delete.invalid: the edited source did not parse');
  }
  const { nodes: priorNodes, interaction: priorInteraction, ...priorRest } = before.graph;
  const { nodes: nextNodes, interaction: nextInteraction, ...nextRest } = after.graph;
  const expectedInteraction = priorInteraction ? {
    ...priorInteraction,
    participants: priorInteraction.participants.filter((item) => item.nodeId !== nodeId),
    participantOrder: priorInteraction.participantOrder.filter((id) => id !== nodeId),
  } : undefined;
  if (canonicalJson(nextRest) !== canonicalJson(priorRest) ||
    canonicalJson(nextNodes) !== canonicalJson(withoutNode(priorNodes, nodeId)) ||
    canonicalJson(nextInteraction) !== canonicalJson(expectedInteraction)) {
    throw new Error('coral.editor.source-node-delete.loss: deletion would change surviving graph meaning');
  }
  return edited;
}

/** Cascade a top-level node's incident connectors without publishing an intermediate graph. */
export function deleteSourceOwnedNodeWithConnections(env: PlanKernelEnv, source: string, nodeId: string): string {
  const projected = env.runtime.projectSource(source);
  if (!projected.graph || projected.diagnostics.length) {
    throw new Error('coral.editor.source-node-delete.invalid: the current source has no supported graph projection');
  }
  const incident = projected.graph.edges
    .filter((edge) => edge.first.node === nodeId || edge.second.node === nodeId)
    .map((edge) => edge.id);
  const withoutConnections = deleteSourceOwnedEdges(env, source, incident);
  return deleteSourceOwnedLeafNode(env, withoutConnections, nodeId);
}

/** Remove one disconnected group block without attached comments. */
export function deleteSourceOwnedGroup(env: PlanKernelEnv, source: string, nodeId: string): string {
  const before = env.runtime.projectSource(source);
  if (!before.graph || before.diagnostics.length) {
    throw new Error('coral.editor.source-node-delete.invalid: the current source has no supported graph projection');
  }
  const declaration = env.runtime.parseDocument(source).syntax.statements.find(
    (item): item is CandidateNodeSyntax => item.kind === 'node' && (item as CandidateNodeSyntax).qualifiedId === nodeId,
  );
  const group = findNode(before.graph.nodes, nodeId);
  if (!declaration || declaration.kind !== 'node' || declaration.nodeKind.value !== 'group' ||
    !declaration.blockOpen || !declaration.blockClose || !group) {
    throw new Error('coral.editor.source-node-delete.nested: edit this node body or group in Coral source');
  }
  const members = subtreeNodeIds(group);
  if (before.graph.edges.some((edge) => members.has(edge.first.node) || members.has(edge.second.node))) {
    throw new Error('coral.editor.source-node-delete.connected: remove this group’s connections first');
  }
  const first = declaration.id.range.start.offset;
  const lineStart = source.lastIndexOf('\n', first - 1) + 1;
  const open = declaration.blockOpen.range.end.offset;
  const close = declaration.blockClose.range.start.offset;
  const headerLineEnd = source.indexOf('\n', open);
  const last = declaration.blockClose.range.end.offset;
  const lineEnd = source.indexOf('\n', last);
  const lineContentEnd = lineEnd < 0 ? source.length : lineEnd;
  const headerComment = headerLineEnd >= 0 && close > headerLineEnd && source.slice(open, headerLineEnd).trim();
  if (source.slice(lineStart, first).trim() || headerComment ||
    hasLineCommentOutsideQuotes(source.slice(open, close)) ||
    source.slice(last, lineContentEnd).trim()) {
    throw new Error('coral.editor.source-node-delete.comment: edit this group in source to retain attached commentary');
  }
  const edited = source.slice(0, lineStart) + source.slice(lineEnd < 0 ? source.length : lineEnd + 1);
  const after = env.runtime.projectSource(edited);
  if (!after.graph || after.diagnostics.length) {
    throw new Error('coral.editor.source-node-delete.invalid: the edited source did not parse');
  }
  const expected = cloneData(before.graph);
  expected.nodes = withoutNode(expected.nodes, nodeId);
  if (canonicalJson(after.graph) !== canonicalJson(expected)) {
    throw new Error('coral.editor.source-node-delete.loss: deletion would change surviving graph meaning');
  }
  return edited;
}

/** Apply a mixed canvas selection as one source edit, with no intermediate publication. */
export function deleteSourceOwnedSelection(
  env: PlanKernelEnv,
  source: string,
  nodeIds: readonly string[],
  edgeIds: readonly string[],
): string {
  if (!nodeIds.length && !edgeIds.length) return source;
  const projected = env.runtime.projectSource(source);
  if (!projected.graph || projected.diagnostics.length) {
    throw new Error('coral.editor.source-delete.invalid: the current source has no supported graph projection');
  }
  const removedNodes = new Set(nodeIds);
  const subtreeIds = new Map<string, Set<string>>();
  for (const nodeId of removedNodes) {
    const node = findNode(projected.graph.nodes, nodeId);
    if (!node) throw new Error(`coral.editor.source-node-delete.missing: node ${nodeId} is not declared`);
    subtreeIds.set(nodeId, subtreeNodeIds(node));
  }
  for (const [nodeId, members] of subtreeIds) {
    for (const childId of members) if (childId !== nodeId) removedNodes.delete(childId);
  }
  const allRemovedNodes = new Set([...removedNodes].flatMap((id) => [...subtreeIds.get(id)!]));
  const removedEdges = new Set(edgeIds);
  for (const edge of projected.graph.edges) {
    if (allRemovedNodes.has(edge.first.node) || allRemovedNodes.has(edge.second.node)) {
      removedEdges.add(edge.id);
    }
  }
  let edited = deleteSourceOwnedEdges(env, source, [...removedEdges]);
  for (const nodeId of removedNodes) {
    const declaration = env.runtime.parseDocument(edited).syntax.statements.find(
      (item): item is CandidateNodeSyntax => item.kind === 'node' && (item as CandidateNodeSyntax).qualifiedId === nodeId,
    );
    edited = declaration?.kind === 'node' && declaration.nodeKind.value === 'group' && declaration.blockOpen
      ? deleteSourceOwnedGroup(env, edited, nodeId)
      : deleteSourceOwnedLeafNode(env, edited, nodeId);
  }
  return edited;
}

export interface SourceOwnedNodeDraft {
  /** Local name in the selected group; the projected ID is parentId.id. */
  id: string;
  type: string;
  /** Omission keeps the ID-derived label; explicit empty writes `as ""`. */
  label?: string;
  /** Canonical, group-qualified ID of the parent. */
  parentId?: string;
  /** Exact bundled symbol ID, or `local.<id>` for a document-local symbol. */
  symbol?: string;
  /** Definition added in the same edit when the document lacks `symbol`. */
  definition?: PlanUserSymbol;
}

const BARE_NODE_WORD = /^[A-Za-z_][A-Za-z0-9_]*$/;
const SYMBOL_ID = /^[A-Za-z0-9_][A-Za-z0-9_.-]*$/;

/** Undoable header edit: pin edition 0.2.9, or leave an existing 0.2.9 pin unchanged. */
export function pinSourceOwnedEdition(env: PlanKernelEnv, source: string): string {
  if (!env.runtime.pinEdition029) {
    throw new Error('coral.editor.source-pin.invalid: runtime does not support edition 0.2.9 pinning');
  }
  try {
    return env.runtime.pinEdition029(source).source;
  } catch (error) {
    const refusal: Error & { cause?: unknown } =
      new Error(`coral.editor.source-pin.invalid: ${(error as Error).message}`);
    refusal.cause = error;
    throw refusal;
  }
}

function prepareLocalSymbol(env: PlanKernelEnv, source: string, input: SourceOwnedNodeDraft): string {
  const symbol = input.symbol;
  if (symbol === undefined || !symbol.startsWith('local.')) {
    if (input.definition) {
      throw new Error('coral.editor.source-node.symbol: a definition needs a matching local. symbol');
    }
    return source;
  }
  if (input.definition && input.definition.symbolId !== symbol) {
    throw new Error(`coral.editor.source-node.symbol: the definition does not define ${symbol}`);
  }
  const before = env.runtime.projectSource(source);
  if (!before.graph || before.diagnostics.length) {
    throw new Error('coral.editor.source-node.invalid: the current Coral source has no complete semantic projection');
  }
  const existing = before.graph.userSymbols029?.find((item) => item.symbolId === symbol);
  if (existing) {
    if (input.definition && canonicalJson(existing) !== canonicalJson(input.definition)) {
      throw new Error(`coral.editor.source-node.symbol: the document already defines ${symbol} differently`);
    }
    return source;
  }
  if (!input.definition) {
    throw new Error(`coral.editor.source-node.symbol: the document does not define ${symbol}`);
  }
  if (!env.runtime.printUserSymbolDefinition) {
    throw new Error('coral.editor.source-node.symbol: runtime does not support printing user symbol definitions');
  }
  const effectiveVersion = env.runtime.parseDocument(source).header?.effectiveCoralVersion ?? '';
  let draft = editionAdmitsUserSymbols029(effectiveVersion) ? source : pinSourceOwnedEdition(env, source);
  const newline = newlineOf(draft);
  const body = env.runtime.parseDocument(draft).header.body;
  const trivia = /^[ \t]*(?:\/\/.*)?$/;
  const lines: Array<{ text: string; start: number; end: number; newline: boolean }> = [];
  for (let start = 0; start <= draft.length;) {
    const at = draft.indexOf('\n', start);
    const end = at < 0 ? draft.length : at + 1;
    lines.push({ text: draft.slice(start, at < 0 ? end : at).replace(/\r$/, ''), start, end, newline: at >= 0 });
    if (at < 0) break;
    start = end;
  }
  let owner = lines[0]!;
  let next: (typeof lines)[number] | undefined;
  for (const [index, line] of lines.entries()) {
    if (!trivia.test(body.slice(line.start, line.start + line.text.length))) break;
    if (!trivia.test(line.text)) { owner = line; next = lines[index + 1]; }
  }
  const text = (owner.newline ? '' : newline) + newline +
    env.runtime.printUserSymbolDefinition(input.definition, newline) + (next?.text.trim() ? newline : '');
  draft = draft.slice(0, owner.end) + text + draft.slice(owner.end);
  const after = env.runtime.projectSource(draft);
  const expected = cloneData(before.graph);
  expected.userSymbols029 = [...expected.userSymbols029 ?? [], cloneData(input.definition)];
  if (!after.graph || after.diagnostics.length || canonicalJson(after.graph) !== canonicalJson(expected)) {
    throw new Error('coral.editor.source-node.symbol: the definition did not parse with its intended meaning');
  }
  return draft;
}

/** Add one approved ID-first declaration without printing the existing graph. */
export function appendSourceOwnedNode(env: PlanKernelEnv, original: string, input: SourceOwnedNodeDraft): string {
  if (!BARE_NODE_WORD.test(input.id) || !BARE_NODE_WORD.test(input.type)) {
    throw new Error('coral.editor.source-node.word: node ID and type must be bare Coral words');
  }
  if (input.symbol !== undefined && !SYMBOL_ID.test(input.symbol)) {
    throw new Error('coral.editor.source-node.symbol: a symbol ID must be a plain catalog or local. ID');
  }
  const source = prepareLocalSymbol(env, original, input);
  const parsedBefore = env.runtime.parseDocument(source);
  const before = env.runtime.projectSource(parsedBefore);
  if (!before.graph || before.diagnostics.length) {
    throw new Error('coral.editor.source-node.invalid: the current Coral source has no complete semantic projection');
  }
  const effectiveVersion = parsedBefore.header.header?.effectiveCoralVersion ?? parsedBefore.header.effectiveCoralVersion;
  const admits0214 = effectiveVersion !== undefined && editionAdmits0214(effectiveVersion);
  const admits0217 = effectiveVersion !== undefined && editionAdmits0217(effectiveVersion);
  const admits0221 = effectiveVersion !== undefined && editionAdmits0221(effectiveVersion);
  const notationId = before.graph.catalog.id || before.graph.profile.id;
  const qualifiedId = input.parentId ? `${input.parentId}.${input.id}` : input.id;
  if (findNode(before.graph.nodes, qualifiedId)) {
    throw new Error(`coral.editor.source-node.duplicate: node ${qualifiedId} already exists`);
  }
  if (before.graph.interaction && (input.parentId || !['participant', 'actor'].includes(input.type))) {
    throw new Error('coral.editor.source-node.sequence: a flat sequence diagram accepts only top-level participants or actors');
  }
  const parent = input.parentId ? findNode(before.graph.nodes, input.parentId) : undefined;
  const canParent = Boolean(parent) && !parent!.classifier && (
    env.validator.isContainer(parent!, before.graph, effectiveVersion)
    || isContainerKind028(notationId, parent!.type, admits0214, admits0217, admits0221)
  );
  if (input.parentId && !canParent) {
    throw new Error(`coral.editor.source-node.parent: ${input.parentId} is not a declared container`);
  }
  const newline = newlineOf(source);
  const declaration = `${input.id} ${input.type}${input.symbol !== undefined
    ? ` [symbol: ${JSON.stringify(input.symbol)}]` : ''}${isContainerKind028(notationId, input.type, admits0214, admits0217, admits0221) ? ' {}' : ''}`;
  let draft: string;
  if (input.parentId) {
    const syntax = parsedBefore.syntax.statements.find(
      (item): item is CandidateNodeSyntax => item.kind === 'node' && (item as CandidateNodeSyntax).qualifiedId === input.parentId,
    );
    if (!syntax || syntax.kind !== 'node' || !syntax.blockClose) {
      throw new Error(`coral.editor.source-node.parent: container ${input.parentId} has no addressable closing brace`);
    }
    const closeAt = syntax.blockClose.range.start.offset;
    const closeLineStart = source.lastIndexOf('\n', closeAt - 1) + 1;
    const closePrefix = source.slice(closeLineStart, closeAt);
    if (/^[ \t]*$/.test(closePrefix)) {
      draft = source.slice(0, closeLineStart) + `${closePrefix}  ${declaration}${newline}` +
        source.slice(closeLineStart);
    } else {
      const parentLineStart = source.lastIndexOf('\n', syntax.id.range.start.offset - 1) + 1;
      const parentIndent = source.slice(parentLineStart, syntax.id.range.start.offset);
      if (!/^[ \t]*$/.test(parentIndent)) {
        throw new Error(`coral.editor.source-node.parent: group ${input.parentId} has an unsupported inline scope`);
      }
      draft = source.slice(0, closeAt) + `${newline}${parentIndent}  ${declaration}${newline}${parentIndent}` +
        source.slice(closeAt);
    }
  } else {
    draft = source + (source.endsWith('\n') ? '' : newline) + declaration + newline;
  }
  if (input.label !== undefined) {
    const syntax = env.runtime.parseDocument(draft).syntax.statements.find(
      (item): item is CandidateNodeSyntax => item.kind === 'node' && (item as CandidateNodeSyntax).qualifiedId === qualifiedId,
    );
    if (!syntax) throw new Error('coral.editor.source-node.label: the new node did not parse');
    draft = setCandidateLabel(draft, syntax, input.label);
  }
  const after = env.runtime.projectSource(draft);
  const added = after.graph && findNode(after.graph.nodes, qualifiedId);
  if (!after.graph || after.diagnostics.length || !added || added.type !== input.type ||
    added.label !== input.label || added.parent !== input.parentId || added.symbol !== input.symbol) {
    throw new Error('coral.editor.source-node.invalid: the new node did not parse with its intended meaning');
  }
  const expected = cloneData(before.graph);
  if (input.parentId) findNode(expected.nodes, input.parentId)!.children ??= [];
  (input.parentId ? findNode(expected.nodes, input.parentId)!.children! : expected.nodes)
    .push(cloneData(added));
  if (expected.interaction) {
    expected.interaction.participants.push({ id: input.id, nodeId: input.id });
    expected.interaction.participantOrder.push(input.id);
  }
  if (canonicalJson(after.graph) !== canonicalJson(expected)) {
    throw new Error('coral.editor.source-node.loss: the edit changed existing graph meaning');
  }
  return draft;
}

/**
 * Append a node and optionally set its authored `@ (x, y)` position in one
 * pure source edit so callers commit a single Undo/Redo step.
 */
export function appendSourceOwnedNodeAtPosition(
  env: PlanKernelEnv,
  original: string,
  input: SourceOwnedNodeDraft,
  position?: { x: number; y: number },
  options?: { pinned?: boolean; parentOffset?: { x: number; y: number } },
): string {
  let effectiveInput: SourceOwnedNodeDraft = input;
  let nested = false;
  if (input.parentId !== undefined) {
    const parsedBefore = env.runtime.parseDocument(original);
    const before = env.runtime.projectSource(parsedBefore);
    const effectiveVersion = parsedBefore.header.header?.effectiveCoralVersion ?? parsedBefore.header.effectiveCoralVersion;
    const admits0214 = effectiveVersion !== undefined && editionAdmits0214(effectiveVersion);
    const admits0217 = effectiveVersion !== undefined && editionAdmits0217(effectiveVersion);
    const admits0221 = effectiveVersion !== undefined && editionAdmits0221(effectiveVersion);
    const notationId = before.graph?.catalog.id || before.graph?.profile.id;
    const parent = before.graph ? findNode(before.graph.nodes, input.parentId) : undefined;
    const syntax = parsedBefore.syntax.statements.find(
      (item): item is CandidateNodeSyntax => item.kind === 'node' && (item as CandidateNodeSyntax).qualifiedId === input.parentId,
    );
    const nonInline = syntax?.kind === 'node' && (() => {
      const parentLineStart = original.lastIndexOf('\n', syntax.id.range.start.offset - 1) + 1;
      const parentIndent = original.slice(parentLineStart, syntax.id.range.start.offset);
      return /^[ \t]*$/.test(parentIndent);
    })();
    const canParent = Boolean(parent) && Boolean(before.graph) && !parent!.classifier && (
      env.validator.isContainer(parent!, before.graph!, effectiveVersion)
      || isContainerKind028(notationId, parent!.type, admits0214, admits0217, admits0221)
    );
    if (canParent && syntax?.kind === 'node' && Boolean(syntax.blockClose) && nonInline) {
      nested = true;
    } else {
      const { parentId: _omitted, ...topLevel } = input;
      void _omitted;
      effectiveInput = topLevel;
    }
  }
  const draft = appendSourceOwnedNode(env, original, effectiveInput);
  if (position === undefined) return draft;
  const after = env.runtime.projectSource(draft);
  if (after.graph?.interaction) return draft;
  const qualifiedId = effectiveInput.parentId ? `${effectiveInput.parentId}.${effectiveInput.id}` : effectiveInput.id;
  const effectivePosition = nested && options?.parentOffset !== undefined
    ? {
      x: Math.max(20, position.x - options.parentOffset.x),
      y: Math.max(40, position.y - options.parentOffset.y),
    }
    : position;
  const pinOptions = options?.pinned !== undefined ? { pinned: options.pinned } : undefined;
  return setSourceOwnedNodePosition(env, draft, qualifiedId, effectivePosition, pinOptions);
}

export interface SourceOwnedConnection {
  /** Optional referenceable identity; omission keeps the generated edge ID. */
  id?: string;
  /** Optional semantic relation/message type, written as the leading bracket item. */
  type?: string;
  sourceId: string;
  targetId: string;
  sourceHandle?: string | null;
  targetHandle?: string | null;
  label?: string;
  /** Insert a named sequence message in the same operand as this message. */
  afterMessageId?: string;
}

function insertSequenceItemAfter(
  interaction: NonNullable<PlanSourceGraph['interaction']>,
  afterMessageId: string,
  insertedId: string,
): boolean {
  const visit = (items: typeof interaction.items): boolean => {
    for (let index = 0; index < items.length; index++) {
      const item = items[index]!;
      if (item.kind === 'message' && item.id === afterMessageId) {
        items.splice(index + 1, 0, { kind: 'message', id: insertedId });
        return true;
      }
      if (item.kind === 'fragment') {
        const fragment = interaction.fragments?.find((candidate) => candidate.id === item.id);
        if (fragment?.operands.some((operand) => visit(operand.items))) return true;
      }
    }
    return false;
  };
  return visit(interaction.items);
}

/** True when every recursive sequence item has one addressable owner. */
export function canAppendSourceOwnedEdge(graph: PlanSourceGraph): boolean {
  const sequence = graph.interaction;
  if (!sequence) return true;
  const messages = new Set(sequence.messages.map((message) => message.id));
  const fragments = new Map((sequence.fragments ?? []).map((fragment) => [fragment.id, fragment]));
  if (messages.size !== sequence.messages.length || fragments.size !== (sequence.fragments?.length ?? 0)) return false;
  const seenMessages = new Set<string>();
  const seenFragments = new Set<string>();
  const visit = (items: typeof sequence.items): boolean => items.every((item) => {
    if (item.kind === 'message') {
      if (!messages.has(item.id) || seenMessages.has(item.id)) return false;
      seenMessages.add(item.id);
      return true;
    }
    const fragment = fragments.get(item.id);
    if (!fragment || seenFragments.has(item.id) ||
      fragment.operands.length < (fragment.kind === 'alt' || fragment.kind === 'par' ? 2 : 1)) return false;
    seenFragments.add(item.id);
    return fragment.operands.every((operand) => visit(operand.items));
  });
  return visit(sequence.items) && seenMessages.size === messages.size && seenFragments.size === fragments.size;
}

function sourcePort(
  ports: readonly { id: string; direction: 'in' | 'out' | 'inout' }[],
  raw: string | null | undefined,
  endpoint: 'source' | 'target',
): string | undefined {
  if (!raw) return undefined;
  const direct = ports.find((port) => port.id === raw);
  const suffix = endpoint === 'source' ? '-out' : '-in';
  const fromView = !direct && raw.endsWith(suffix)
    ? ports.find((port) => port.id === raw.slice(0, -suffix.length) && port.direction === 'inout')
    : undefined;
  const selected = direct ?? fromView;
  if (!selected || (endpoint === 'source' && selected.direction === 'in') ||
    (endpoint === 'target' && selected.direction === 'out')) {
    throw new Error(`coral.editor.source-edge.port: ${raw} is not a valid ${endpoint} port`);
  }
  return selected.id;
}

export function resolveSourceOwnedHandle(
  interpretation: PlanNodePortResolution,
  raw: string | null | undefined,
  endpoint: 'source' | 'target',
): string | undefined {
  return sourcePort(interpretation.semanticPorts, raw, endpoint);
}

/** Resolve canvas handle IDs against the current source-owned port union. */
export function resolveSourceOwnedEdgePorts(
  graph: PlanSourceGraph,
  interpretations: ReadonlyMap<string, PlanNodePortResolution>,
  input: SourceOwnedConnection,
): { sourcePort?: string; targetPort?: string } {
  if (!canAppendSourceOwnedEdge(graph)) {
    throw new Error('coral.editor.source-edge.invalid: the sequence timeline has unresolved source positions');
  }
  const first = interpretations.get(input.sourceId);
  const second = interpretations.get(input.targetId);
  if (!first || !second) throw new Error('coral.editor.source-edge.node: both endpoints must be declared');
  if ([first, second].some((node) => node.diagnostics.some((diagnostic) =>
    diagnostic.code.startsWith('coral.port.') || diagnostic.code === 'coral.symbol.unknown' ||
    diagnostic.code === 'coral.variant.unknown'))) {
    throw new Error('coral.editor.source-edge.invalid: an endpoint has unresolved symbol or port meaning');
  }
  const sourcePortId = sourcePort(first.semanticPorts, input.sourceHandle, 'source');
  const targetPortId = sourcePort(second.semanticPorts, input.targetHandle, 'target');
  return { ...(sourcePortId ? { sourcePort: sourcePortId } : {}), ...(targetPortId ? { targetPort: targetPortId } : {}) };
}

/** Connect through the saved semantic graph, then reparse before publishing any text. */
export function appendSourceOwnedEdge(env: PlanKernelEnv, source: string, input: SourceOwnedConnection): string {
  const before = env.runtime.projectSource(source);
  if (!before.graph || before.diagnostics.length) {
    throw new Error('coral.editor.source-edge.invalid: the current source has no supported graph projection');
  }
  const sequence = before.graph.interaction;
  const { edges: priorEdges, interaction: priorInteraction, ...priorRest } = before.graph;
  if (!canAppendSourceOwnedEdge(before.graph)) {
    throw new Error('coral.editor.source-edge.invalid: the sequence timeline has unresolved source positions');
  }
  if (input.afterMessageId !== undefined && (!sequence || !input.id)) {
    throw new Error('coral.editor.source-edge.id-required: positioned sequence insertion needs a named message');
  }
  const interpretations = env.validator.resolveNodePorts(before.graph);
  if (!validPortMeaning(env, source, before.graph)) {
    throw new Error('coral.editor.source-edge.invalid: existing symbol or semantic-port references need repair');
  }
  if ((input.id !== undefined && !BARE_NODE_WORD.test(input.id)) ||
    (input.type !== undefined && !BARE_NODE_WORD.test(input.type))) {
    throw new Error('coral.editor.source-edge.word: edge ID and type must be bare Coral words');
  }
  if (input.id && (findNode(before.graph.nodes, input.id) ||
    before.graph.edges.some((edge) => edge.id === input.id) ||
    sequence?.items.some((item) => item.id === input.id) ||
    sequence?.fragments?.some((fragment) => fragment.id === input.id))) {
    throw new Error(`coral.editor.source-edge.duplicate: ${input.id} already exists`);
  }
  if (sequence && input.type !== undefined && !['sync', 'async', 'return'].includes(input.type)) {
    throw new Error('coral.editor.source-edge.invalid: unsupported sequence message type');
  }
  const { sourcePort: sourcePortId, targetPort: targetPortId } = resolveSourceOwnedEdgePorts(before.graph, interpretations, input);
  const newline = newlineOf(source);
  const operator = sequence && input.type === 'sync' ? '-#>'
    : sequence && input.type === 'return' ? '-.->' : '->';
  const edgeText = `${input.id ? `${input.id} = ` : ''}` +
    `${input.sourceId}${sourcePortId ? `:${sourcePortId}` : ''} ${operator} ` +
    `${input.targetId}${targetPortId ? `:${targetPortId}` : ''}` +
    `${input.type ? ` [${input.type}]` : ''}`;
  const insertAtIndex = input.afterMessageId === undefined ? priorEdges.length
    : priorEdges.findIndex((edge) => edge.id === input.afterMessageId) + 1;
  if (input.afterMessageId !== undefined && insertAtIndex === 0) {
    throw new Error(`coral.editor.source-edge.position: message ${input.afterMessageId} is not declared`);
  }
  let edited: string;
  if (input.afterMessageId === undefined) {
    edited = source + (source.endsWith('\n') ? '' : newline) + edgeText + newline;
  } else {
    const declarations = env.runtime.parseDocument(source).syntax.statements
      .filter(isGraphEdgeStatement);
    const anchor = declarations[insertAtIndex - 1];
    if (declarations.length !== priorEdges.length || !anchor || anchor.kind !== 'edge' ||
      (anchor.id && anchor.id.value !== input.afterMessageId)) {
      throw new Error('coral.editor.source-edge.position: message source position is unavailable');
    }
    const first = (anchor.id ?? anchor.source).range.start.offset;
    const lineStart = source.lastIndexOf('\n', first - 1) + 1;
    const indent = source.slice(lineStart, first);
    if (!/^[ \t]*$/.test(indent)) {
      throw new Error('coral.editor.source-edge.position: message source indentation is unavailable');
    }
    const lineEnd = source.indexOf('\n', first);
    const insertAt = lineEnd < 0 ? source.length : lineEnd + 1;
    edited = source.slice(0, insertAt) + (lineEnd < 0 ? newline : '') +
      indent + edgeText + newline + source.slice(insertAt);
  }
  const after = env.runtime.projectSource(edited);
  if (!after.graph || after.diagnostics.length || after.graph.edges.length !== before.graph.edges.length + 1) {
    throw new Error('coral.editor.source-edge.invalid: the new connector did not parse');
  }
  const inserted = after.graph.edges[insertAtIndex];
  if (sequence) {
    const next = after.graph.interaction;
    const message = next?.messages[insertAtIndex];
    const expectedKind = input.type === 'sync' ? 'synchronous'
      : input.type === 'return' ? 'return' : 'asynchronous';
    if (!next || !message || !inserted || message.id !== inserted.id ||
      message.kind === 'lost' || message.kind === 'found' ||
      message.edgeId !== message.id ||
      message.senderParticipantId !== input.sourceId ||
      message.receiverParticipantId !== input.targetId || message.kind !== expectedKind) {
      throw new Error('coral.editor.source-edge.loss: the new message changed meaning');
    }
    const expectedInteraction = cloneData(sequence);
    expectedInteraction.messages.splice(insertAtIndex, 0, message);
    if (input.afterMessageId === undefined) expectedInteraction.items.push({ kind: 'message', id: message.id });
    else if (!insertSequenceItemAfter(expectedInteraction, input.afterMessageId, message.id)) {
      throw new Error('coral.editor.source-edge.position: anchor is absent from the recursive timeline');
    }
    if (canonicalJson(next) !== canonicalJson(expectedInteraction)) {
      throw new Error('coral.editor.source-edge.loss: the edit changed existing sequence meaning');
    }
  }
  const portCheck = env.validator.checkPorts(edited, after.graph);
  if (portCheck && portCheck.code !== 'coral.port.connections.exceeded') {
    throw new Error(`coral.editor.source-edge.invalid: the new connector has an invalid semantic-port reference (${portCheck.code}: ${portCheck.message})`);
  }
  const parsedBefore = env.runtime.parseDocument(source);
  const effectiveVersion = parsedBefore.header.header?.effectiveCoralVersion ?? parsedBefore.header.effectiveCoralVersion;
  const admits0214 = effectiveVersion !== undefined && editionAdmits0214(effectiveVersion);
  const notationId = before.graph.catalog.id
    || (before.graph.profile.kind ? `${before.graph.profile.id}-${before.graph.profile.kind}` : before.graph.profile.id);
  const { edges: nextEdges, interaction: nextInteraction, ...nextRest } = after.graph;
  if (canonicalJson(nextRest) !== canonicalJson(priorRest) ||
    canonicalJson(nextEdges.filter((_, index) => index !== insertAtIndex)) !== canonicalJson(priorEdges) ||
    (input.id !== undefined && inserted?.id !== input.id) ||
    (input.type !== undefined
      ? inserted?.type !== toProjectedRelationType(notationId, input.type, admits0214)
      : (notationId === 'uml-state' && inserted?.type !== 'transition')) ||
    inserted?.first.node !== input.sourceId ||
    inserted?.first.port !== sourcePortId ||
    inserted?.second.node !== input.targetId ||
    inserted?.second.port !== targetPortId ||
    (sequence && (inserted.direction !== 'first-to-second' ||
      nextInteraction?.messages[insertAtIndex]?.id !== inserted.id)) ||
    (!sequence && canonicalJson(nextInteraction) !== canonicalJson(priorInteraction))) {
    throw new Error('coral.editor.source-edge.loss: the edit changed existing graph meaning');
  }
  if (input.label === undefined) return edited;
  const declarations = env.runtime.parseDocument(edited).syntax.statements
    .filter(isGraphEdgeStatement);
  const declaration = declarations[insertAtIndex];
  if (!declaration) throw new Error('coral.editor.source-edge.label: the new connector has no declaration');
  const labeled = setCandidateLabel(edited, declaration, input.label);
  const labeledProjection = env.runtime.projectSource(labeled);
  const expected = cloneData(after.graph);
  expected.edges[insertAtIndex]!.label = input.label;
  if (!labeledProjection.graph || labeledProjection.diagnostics.length ||
    canonicalJson(labeledProjection.graph) !== canonicalJson(expected)) {
    throw new Error('coral.editor.source-edge.label: the label did not parse without changing other graph meaning');
  }
  return labeled;
}

function walkSourceNodes(nodes: readonly PlanSourceNode[], visit: (node: PlanSourceNode) => void): void {
  for (const node of nodes) { visit(node); walkSourceNodes(node.children ?? [], visit); }
}

/** Connectors that name `portId` on a node selecting `symbolId`, as `node:port -> node`. */
export function connectorsNamingPort(graph: PlanSourceGraph, symbolId: string, portId: string): string[] {
  const nodes = new Set<string>();
  walkSourceNodes(graph.nodes, (node) => { if (node.symbol === symbolId) nodes.add(node.id); });
  const end = ({ node, port }: { node: string; port?: string }) => (port === undefined ? node : `${node}:${port}`);
  return graph.edges
    .filter((edge) => [edge.first, edge.second].some((item) => nodes.has(item.node) && item.port === portId))
    .map((edge) => `${end(edge.first)} -> ${end(edge.second)}`);
}

/** Replace one `@symbol` block with its canonical print; artwork bytes and bytes outside the block are kept. */
export function editSourceOwnedSymbolDefinition(
  env: PlanKernelEnv,
  source: string,
  symbolId: string,
  next: PlanUserSymbol,
): string {
  const fail = (reason: string, detail: string): never => {
    throw new Error(`coral.editor.source-symbol.${reason}: ${detail}`);
  };
  if (!env.runtime.printUserSymbolDefinition) {
    return fail('invalid', 'runtime does not support printing user symbol definitions');
  }
  const before = env.runtime.projectSource(source);
  if (!before.graph || before.diagnostics.length) {
    return fail('invalid', 'the current Coral source has no complete semantic projection');
  }
  const unresolved = portFinding(env, source, before.graph);
  if (unresolved) fail('invalid', `the current Coral source has unresolved port meaning (${unresolved})`);
  const graph = before.graph!;
  const index = graph.userSymbols029?.findIndex((item) => item.symbolId === symbolId) ?? -1;
  if (index < 0) fail('missing', `the document does not define ${symbolId}`);
  const current = graph.userSymbols029![index]!;
  if (next.id !== current.id || next.symbolId !== symbolId) fail('invalid', 'a definition keeps its ID');
  for (const port of current.ports) {
    if (next.ports.some((item) => item.id === port.id)) continue;
    const used = connectorsNamingPort(graph, symbolId, port.id);
    if (used.length) fail('port-used', `Port ${port.id} is used by ${used.join(', ')}. Remove those connectors first.`);
  }
  const region = env.runtime.parseDocument(source).header.definitionRegions?.find((item) => item.id === current.id);
  if (!region) return fail('missing', `the definition of ${symbolId} has no source region`);
  const { start, end } = { start: region!.range.start.offset, end: region!.range.end.offset };
  let structural = '';
  let at = start;
  for (const raw of region!.rawBlocks) { structural += source.slice(at, raw.content.start); at = raw.content.end; }
  structural += source.slice(at, end);
  if (structural.split('\n').some((line) => hasLineCommentOutsideQuotes(line))) {
    fail('comment', 'Edit this definition in source to keep its comments.');
  }
  const newline = newlineOf(source);
  const printed = env.runtime.printUserSymbolDefinition(next, newline);
  const edited = source.slice(0, start) + printed.slice(0, -newline.length) + source.slice(end);
  const after = env.runtime.projectSource(edited);
  const first = after.diagnostics[0];
  if (first) fail('invalid', `${first.code}: ${first.message}`);
  const expected = cloneData(graph);
  expected.userSymbols029![index] = cloneData(next);
  if (!after.graph || canonicalJson(after.graph) !== canonicalJson(expected)) {
    fail('invalid', 'the definition did not parse with its intended meaning');
  }
  const finding = portFinding(env, edited, after.graph!);
  if (finding) fail('invalid', finding);
  return edited;
}

/** Set the complete label and limit of one port authored on a node; pins edition 0.2.9 when needed. */
export function editSourceOwnedPortFields(
  env: PlanKernelEnv,
  source: string,
  nodeId: string,
  portId: string,
  fields: { label?: string; maxConnections?: number },
): string {
  const fail = (reason: string, detail: string): never => {
    throw new Error(`coral.editor.source-port.${reason}: ${detail}`);
  };
  if (!env.runtime.printSourcePortLine) {
    return fail('invalid', 'runtime does not support printing source port lines');
  }
  if (fields.maxConnections !== undefined && !(Number.isInteger(fields.maxConnections) && fields.maxConnections > 0)) {
    fail('invalid', 'a connection limit is a positive whole number');
  }
  const before = env.runtime.projectSource(source);
  if (!before.graph || before.diagnostics.length) {
    return fail('invalid', 'the current Coral source has no complete semantic projection');
  }
  const unresolved = portFinding(env, source, before.graph);
  if (unresolved) fail('invalid', `the current Coral source has unresolved port meaning (${unresolved})`);
  const syntax = env.runtime.parseDocument(source).syntax.statements.find(
    (item): item is CandidatePortSyntax =>
      item.kind === 'port' && 'ownerQualifiedId' in item && item.ownerQualifiedId === nodeId && item.id.value === portId,
  );
  const authored = findNode(before.graph!.nodes, nodeId)?.semanticPorts?.find((port) => port.id === portId);
  if (!syntax || !authored) return fail('not-authored', `port ${portId} is not authored on ${nodeId}`);
  if (authored!.label === fields.label && authored!.maxConnections === fields.maxConnections) return source;
  const last = Math.max(...[syntax.direction, syntax.anchor, syntax.label, syntax.maxConnections]
    .flatMap((token) => (token ? [token.range.end.offset] : [])));
  const close = source.indexOf(']', last);
  if (close < 0) fail('invalid', `port ${portId} has no closing bracket`);
  let edited = source.slice(0, syntax.id.range.start.offset) + env.runtime.printSourcePortLine({
    id: portId,
    direction: syntax.direction.value,
    ...(syntax.anchor ? { anchor: syntax.anchor.value } : {}),
    ...(fields.label !== undefined ? { label: fields.label } : {}),
    ...(fields.maxConnections !== undefined ? { maxConnections: fields.maxConnections } : {}),
  }) + source.slice(close + 1);
  if (fields.label !== undefined || fields.maxConnections !== undefined) {
    const effectiveVersion = env.runtime.parseDocument(edited).header?.effectiveCoralVersion ?? '';
    if (!editionAdmitsUserSymbols029(effectiveVersion)) edited = pinSourceOwnedEdition(env, edited);
  }
  const after = env.runtime.projectSource(edited);
  const first = after.diagnostics[0];
  if (first) fail('invalid', `${first.code}: ${first.message}`);
  const expected = cloneData(before.graph!);
  const target = findNode(expected.nodes, nodeId)!.semanticPorts!.find((item) => item.id === portId)! as
    { label?: string; maxConnections?: number };
  delete target.label;
  delete target.maxConnections;
  Object.assign(
    target,
    fields.label !== undefined ? { label: fields.label } : {},
    fields.maxConnections !== undefined ? { maxConnections: fields.maxConnections } : {},
  );
  if (!after.graph || canonicalJson(after.graph) !== canonicalJson(expected)) {
    fail('invalid', 'the port did not parse with its intended meaning');
  }
  const finding = portFinding(env, edited, after.graph!);
  if (finding) fail('invalid', finding);
  return edited;
}
