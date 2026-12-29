import {
  editionAdmits0224,
  type CandidateEdgeSyntax,
  type CandidateNodeSyntax,
  type CandidateRouteSyntax,
  type CandidateSequenceItemSyntax,
} from '@coral-viz/language';
import { parseInstalledDocument028 } from '@coral-viz/render';
import type { SequenceSelectionKind } from '@coral-viz/viz';
import { analyzeEditorSource } from './editorAnalysis';
import type { GraphEdge, GraphNode } from './parsers';

type ParsedSyntaxStatement = ReturnType<typeof parseInstalledDocument028>['syntax']['statements'][number];
type CandidateCompartmentSyntax = Extract<ParsedSyntaxStatement, { kind: 'compartment' }>;
type CandidateToken = CandidateNodeSyntax['id'];

export type SourceNavigableTarget =
  | { kind: 'node'; id: string }
  | { kind: 'edge'; id: string }
  | { kind: 'sequence'; sequenceKind: SequenceSelectionKind; id: string };

export interface SourceNavigationRange {
  start: number;
  end: number;
  /** One-based line number of `start`. */
  line: number;
  /** One-based column number of `start`. */
  column: number;
  target: SourceNavigableTarget;
  label?: string;
}

interface LineIndex {
  starts: number[];
  ends: number[];
}

function buildLineIndex(source: string): LineIndex {
  const starts: number[] = [0];
  const ends: number[] = [];
  for (let i = 0; i < source.length; i++) {
    if (source.charCodeAt(i) === 10) {
      ends.push(i > 0 && source.charCodeAt(i - 1) === 13 ? i - 1 : i);
      starts.push(i + 1);
    }
  }
  ends.push(source.length);
  return { starts, ends };
}

function lineNumberAtOffset(index: LineIndex, offset: number): number {
  const clamped = Math.max(0, offset);
  let low = 0;
  let high = index.starts.length - 1;
  while (low <= high) {
    const mid = (low + high) >> 1;
    if (index.starts[mid]! <= clamped) low = mid + 1;
    else high = mid - 1;
  }
  return Math.max(1, high + 1);
}

function columnAtOffset(index: LineIndex, line: number, offset: number): number {
  const lineStart = index.starts[Math.max(0, line - 1)] ?? 0;
  return Math.max(1, offset - lineStart + 1);
}

function toRange(
  index: LineIndex,
  sourceLength: number,
  start: number,
  end: number,
  target: SourceNavigableTarget,
  label?: string,
): SourceNavigationRange {
  const safeStart = Math.max(0, Math.min(start, sourceLength));
  const safeEnd = Math.max(safeStart, Math.min(end, sourceLength));
  const line = lineNumberAtOffset(index, safeStart);
  const column = columnAtOffset(index, line, safeStart);
  return { start: safeStart, end: safeEnd, line, column, target, ...(label ? { label } : {}) };
}

function isTokenOnLine(token: CandidateToken | undefined, line: number): token is CandidateToken {
  return Boolean(token && token.range.start.line === line);
}

function headerSpanForNode(source: string, stmt: CandidateNodeSyntax, lineIndex: LineIndex, sourceLength: number): { start: number; end: number } {
  const anchorLine = stmt.id.range.start.line;
  const lineEnd = lineIndex.ends[anchorLine - 1] ?? sourceLength;
  const startCandidates = [
    stmt.id.range.start.offset,
    stmt.nodeKind.range.start.offset,
  ].filter((value) => Number.isFinite(value) && value >= 0);
  const start = startCandidates.length ? Math.min(...startCandidates) : 0;

  const endCandidates: CandidateToken[] = [
    stmt.id,
    stmt.nodeKind,
    stmt.label,
    stmt.labelPlacement?.side,
    stmt.labelPlacement?.at,
    stmt.labelPlacement?.offset,
    stmt.symbol,
    stmt.variant,
    stmt.technology,
    stmt.description,
    stmt.provider,
    stmt.style,
    stmt.bracketClose,
    stmt.position?.y,
    stmt.pinned,
    stmt.blockOpen,
    stmt.blockClose,
  ].filter((token): token is CandidateToken => isTokenOnLine(token, anchorLine));

  let end = start;
  for (const token of endCandidates) {
    end = Math.max(end, token.range.end.offset);
  }
  if (isTokenOnLine(stmt.position?.y, anchorLine) && stmt.position!.y.range.end.offset === end) {
    const closeParen = source.indexOf(')', end);
    if (closeParen >= end && closeParen <= lineEnd && /^\s*\)/.test(source.slice(end, closeParen + 1))) {
      end = closeParen + 1;
    }
  }
  return { start, end: Math.min(Math.max(end, start), lineEnd) };
}

function headerSpanForEdge(stmt: CandidateEdgeSyntax, lineIndex: LineIndex, sourceLength: number): { start: number; end: number } {
  const anchorToken = stmt.id ?? stmt.source;
  const anchorLine = anchorToken.range.start.line;
  const lineEnd = lineIndex.ends[anchorLine - 1] ?? sourceLength;
  const start = anchorToken.range.start.offset;
  const endCandidates: CandidateToken[] = [
    stmt.id,
    stmt.source,
    stmt.sourcePort,
    stmt.operator,
    stmt.target,
    stmt.targetPort,
    stmt.edgeType,
    stmt.firstEnd,
    stmt.secondEnd,
    stmt.firstLabel,
    stmt.secondLabel,
    stmt.label,
    stmt.labelPlacement?.side,
    stmt.labelPlacement?.at,
    stmt.labelPlacement?.offset,
    stmt.technology,
    stmt.description,
    stmt.style,
    stmt.bracketClose,
  ].filter((token): token is CandidateToken => isTokenOnLine(token, anchorLine));
  let end = start;
  for (const token of endCandidates) {
    end = Math.max(end, token.range.end.offset);
  }
  return { start, end: Math.min(Math.max(end, start), lineEnd) };
}

function lineHeaderSpan(
  source: string,
  lineIndex: LineIndex,
  firstToken: CandidateToken,
  lastCandidates: ReadonlyArray<CandidateToken | undefined>,
): { start: number; end: number } {
  const anchorLine = firstToken.range.start.line;
  const lineEnd = lineIndex.ends[anchorLine - 1] ?? source.length;
  const start = firstToken.range.start.offset;
  let end = firstToken.range.end.offset;
  for (const token of lastCandidates) {
    if (isTokenOnLine(token, anchorLine)) {
      end = Math.max(end, token.range.end.offset);
    }
  }
  return { start, end: Math.min(Math.max(end, start), lineEnd) };
}

function matchesTarget(a: SourceNavigableTarget, b: SourceNavigableTarget): boolean {
  if (a.kind !== b.kind) return false;
  if (a.kind === 'sequence' && b.kind === 'sequence') {
    return a.sequenceKind === b.sequenceKind && a.id === b.id;
  }
  return a.id === b.id;
}

interface IndexedEntry {
  range: SourceNavigationRange;
  headerLine: number;
  container?: boolean;
  blockStart?: number;
  blockEnd?: number;
}

function resolveCompartmentOwner(
  compartment: CandidateCompartmentSyntax,
  nodeIdSet: ReadonlySet<string>,
  nodeIdByDeclToken: ReadonlyMap<CandidateToken, string>,
  nodeIdByLocal: ReadonlyMap<string, string>,
): string | undefined {
  const byToken = nodeIdByDeclToken.get(compartment.owner);
  if (byToken) return byToken;
  const raw = compartment.owner.value;
  if (nodeIdSet.has(raw)) return raw;
  return nodeIdByLocal.get(raw);
}

function resolveEdgeEndpoint(
  token: CandidateToken,
  scope: readonly CandidateToken[] | undefined,
  nodeIdSet: ReadonlySet<string>,
): string | undefined {
  const value = token.value;
  if (value.includes('.')) return nodeIdSet.has(value) ? value : undefined;
  const scopeParts = scope?.map((part) => part.value) ?? [];
  for (let len = scopeParts.length; len >= 0; len--) {
    const candidate = len > 0 ? `${scopeParts.slice(0, len).join('.')}.${value}` : value;
    if (nodeIdSet.has(candidate)) return candidate;
  }
  return undefined;
}

function resolveEdgeTargetId(
  stmt: CandidateRouteSyntax,
  edgeIds: ReadonlySet<string>,
): string | undefined {
  const scope = stmt.scope?.map((token) => token.value) ?? [];
  const candidates = stmt.edge.value.includes('.')
    ? [stmt.edge.value]
    : Array.from({ length: scope.length + 1 }, (_, index) =>
      [...scope.slice(0, scope.length - index), stmt.edge.value].join('.'));
  return candidates.find((candidate) => edgeIds.has(candidate));
}

function sequenceItemStartOffset(item: CandidateSequenceItemSyntax): number {
  if (item.kind === 'edge') return (item.id ?? item.source).range.start.offset;
  if (item.kind === 'note') return (item.id ?? item.noteKeyword).range.start.offset;
  if (item.kind === 'activation') return (item.id ?? item.activationKeyword).range.start.offset;
  if (item.kind === 'region') return (item.id ?? item.regionKeyword).range.start.offset;
  return (item.id ?? item.fragmentKind).range.start.offset;
}

function findOperandHeaderSpan(
  source: string,
  lineIndex: LineIndex,
  fragmentStartOffset: number,
  fragmentHeaderEnd: number,
  operandIndex: number,
  guard: CandidateToken | undefined,
  prevBlockEnd: number,
  nextBoundaryOffset: number,
): { start: number; end: number; line: number; bodyStart: number } {
  if (operandIndex === 0) {
    const start = guard ? guard.range.start.offset : fragmentStartOffset;
    const line = lineNumberAtOffset(lineIndex, start);
    const lineEnd = lineIndex.ends[line - 1] ?? source.length;
    const end = guard ? Math.min(guard.range.end.offset, lineEnd) : Math.min(fragmentHeaderEnd, lineEnd);
    return { start, end, line, bodyStart: fragmentStartOffset };
  }
  const searchStart = Math.max(0, prevBlockEnd);
  const searchEnd = guard ? guard.range.start.offset : Math.max(searchStart, nextBoundaryOffset);
  const startLine = lineNumberAtOffset(lineIndex, searchStart);
  const endLine = lineNumberAtOffset(lineIndex, searchEnd);
  for (let lineNum = startLine; lineNum <= endLine; lineNum++) {
    const lineStart = lineIndex.starts[lineNum - 1] ?? 0;
    const rawLineEnd = lineIndex.ends[lineNum - 1] ?? source.length;
    const sliceFrom = Math.max(lineStart, searchStart);
    const sliceTo = Math.min(rawLineEnd, searchEnd);
    if (sliceTo < sliceFrom) continue;
    const fullLine = source.slice(lineStart, rawLineEnd);
    // Match `else` / `and` strictly at line header position (never inside comments/strings).
    const headerMatch = /^(\s*(?:\}\s*)?)(else|and)\b/.exec(fullLine);
    if (!headerMatch) continue;
    const kwWord = headerMatch[2]!;
    const kwStart = lineStart + headerMatch[1]!.length;
    if (kwStart < searchStart || kwStart > searchEnd) continue;
    const openBrace = source.indexOf('{', guard && guard.range.start.line === lineNum ? guard.range.end.offset : kwStart);
    const end = openBrace >= 0 && lineNumberAtOffset(lineIndex, openBrace) === lineNum
      ? openBrace + 1
      : guard && guard.range.start.line === lineNum
        ? Math.min(guard.range.end.offset, rawLineEnd)
        : kwStart + kwWord.length;
    return { start: kwStart, end: Math.min(end, rawLineEnd), line: lineNum, bodyStart: kwStart };
  }
  const fallbackStart = guard ? guard.range.start.offset : searchStart;
  const line = lineNumberAtOffset(lineIndex, fallbackStart);
  const lineEnd = lineIndex.ends[line - 1] ?? source.length;
  return {
    start: fallbackStart,
    end: guard ? Math.min(guard.range.end.offset, lineEnd) : Math.min(fallbackStart + 1, lineEnd),
    line,
    bodyStart: fallbackStart,
  };
}

function indexCoral028(source: string): IndexedEntry[] | null {
  let parsed: ReturnType<typeof parseInstalledDocument028>;
  try {
    parsed = parseInstalledDocument028(source);
  } catch {
    return null;
  }
  const lineIndex = buildLineIndex(source);
  const statements: readonly ParsedSyntaxStatement[] = parsed.syntax.statements;
  const sequence = parsed.header.header?.diagramType === 'uml-sequence';
  const admits0224 = editionAdmits0224(
    parsed.header.header?.effectiveCoralVersion ?? parsed.header.effectiveCoralVersion ?? '0.2.8',
  );
  const graph = parsed.graph ?? parsed.syntax.graph;

  const entries: IndexedEntry[] = [];
  const nodeIdSet = new Set<string>();
  const nodeIdByLocal = new Map<string, string>();
  const nodeIdByDeclToken = new Map<CandidateToken, string>();
  const nodeLabels = new Map<string, string>();

  for (const stmt of statements) {
    if (stmt.kind !== 'node') continue;
    const id = stmt.qualifiedId ?? stmt.id.value;
    nodeIdSet.add(id);
    nodeIdByDeclToken.set(stmt.id, id);
    if (!nodeIdByLocal.has(stmt.id.value)) nodeIdByLocal.set(stmt.id.value, id);
    if (stmt.label?.value) nodeLabels.set(id, stmt.label.value);
  }

  // Assign edge IDs mirroring candidate028.ts / successorSourceProjection028.ts exactly.
  const allEdgeStmts = statements.filter((item): item is CandidateEdgeSyntax => item.kind === 'edge');
  const nonWildcardEdges = allEdgeStmts.filter((item) => item.source.raw !== '*' && item.target.raw !== '*');
  const edgeIdByStmt = new Map<CandidateEdgeSyntax, string>();
  const edgeIds = new Set<string>();

  if (!sequence && graph && nonWildcardEdges.length === graph.edges.length) {
    nonWildcardEdges.forEach((stmt, index) => {
      const id = graph.edges[index]!.id;
      edgeIdByStmt.set(stmt, id);
      edgeIds.add(id);
    });
  } else {
    const reservedEdgeIds = new Set<string>();
    if (admits0224) {
      for (const stmt of statements) {
        if (stmt.kind === 'edge' && stmt.id) {
          reservedEdgeIds.add(stmt.qualifiedId ?? stmt.id.value);
        } else if (
          sequence
          && (stmt.kind === 'note' || stmt.kind === 'activation' || stmt.kind === 'region'
            || stmt.kind === 'fragment' || stmt.kind === 'participant-group')
          && stmt.id
        ) {
          reservedEdgeIds.add(stmt.id.value);
        }
      }
      if (sequence) {
        for (const nodeId of nodeIdSet) {
          reservedEdgeIds.add(nodeId);
        }
      }
    }
    let ordinal = 0;
    const targetEdges = sequence ? allEdgeStmts : nonWildcardEdges;
    for (const stmt of targetEdges) {
      const sourceWild = sequence && stmt.source.raw === '*';
      const targetWild = sequence && stmt.target.raw === '*';
      if (sourceWild && targetWild) continue;
      const sourceId = sourceWild
        ? undefined
        : stmt.resolvedSource ?? resolveEdgeEndpoint(stmt.source, stmt.scope, nodeIdSet);
      const targetId = targetWild
        ? undefined
        : stmt.resolvedTarget ?? resolveEdgeEndpoint(stmt.target, stmt.scope, nodeIdSet);
      // Mirror candidate028.ts: unresolved endpoints and duplicate IDs never consume an ordinal.
      if ((!sourceWild && !sourceId) || (!targetWild && !targetId)) continue;
      let id = stmt.qualifiedId ?? stmt.id?.value;
      if (!id) {
        if (admits0224) {
          do { id = `edge-${++ordinal}`; } while (reservedEdgeIds.has(id) || edgeIds.has(id));
        } else {
          id = `edge-${++ordinal}`;
        }
      }
      if (edgeIds.has(id)) continue;
      edgeIdByStmt.set(stmt, id);
      edgeIds.add(id);
    }
  }

  if (sequence) {
    const reservedSeqIds = new Set<string>([...nodeIdSet, ...edgeIds]);
    if (admits0224) {
      for (const stmt of statements) {
        if (
          (stmt.kind === 'note' || stmt.kind === 'activation' || stmt.kind === 'region'
            || stmt.kind === 'fragment' || stmt.kind === 'participant-group')
          && stmt.id
        ) {
          reservedSeqIds.add(stmt.id.value);
        }
      }
    }
    const assigned = new Set<string>([...nodeIdSet, ...edgeIds]);
    const ordinals = { note: 0, activation: 0, region: 0, fragment: 0, group: 0 };
    const nextSeqId = (prefix: keyof typeof ordinals, explicitId?: string): string => {
      if (explicitId) {
        assigned.add(explicitId);
        return explicitId;
      }
      if (!admits0224) {
        const candidate = `${prefix}-${++ordinals[prefix]}`;
        assigned.add(candidate);
        return candidate;
      }
      let candidate: string;
      do { candidate = `${prefix}-${++ordinals[prefix]}`; }
      while (reservedSeqIds.has(candidate) || assigned.has(candidate));
      assigned.add(candidate);
      return candidate;
    };

    for (const stmt of statements) {
      if (stmt.kind === 'node') {
        const id = stmt.qualifiedId ?? stmt.id.value;
        const { start, end } = headerSpanForNode(source, stmt, lineIndex, source.length);
        const range = toRange(lineIndex, source.length, start, end, { kind: 'sequence', sequenceKind: 'participant', id }, stmt.label?.value ?? id);
        entries.push({ range, headerLine: range.line });
      } else if (stmt.kind === 'participant-group') {
        const id = nextSeqId('group', stmt.id?.value);
        const firstToken = stmt.id ?? stmt.participantsKeyword;
        const { start, end } = lineHeaderSpan(source, lineIndex, firstToken, [stmt.participantsKeyword, ...stmt.members, stmt.label]);
        const range = toRange(lineIndex, source.length, start, end, { kind: 'sequence', sequenceKind: 'group', id }, stmt.label?.value ?? id);
        entries.push({ range, headerLine: range.line });
      }
    }

    const walkSequenceItems = (items: readonly CandidateSequenceItemSyntax[]): void => {
      for (const item of items) {
        if (item.kind === 'edge') {
          const id = edgeIdByStmt.get(item);
          if (!id) continue;
          const { start, end } = headerSpanForEdge(item, lineIndex, source.length);
          const range = toRange(lineIndex, source.length, start, end, { kind: 'sequence', sequenceKind: 'message', id }, item.label?.value ?? id);
          entries.push({ range, headerLine: range.line });
        } else if (item.kind === 'note') {
          const id = nextSeqId('note', item.id?.value);
          const firstToken = item.id ?? item.noteKeyword;
          const { start, end } = lineHeaderSpan(source, lineIndex, firstToken, [item.noteKeyword, item.text, item.onKeyword, ...item.targets]);
          const range = toRange(lineIndex, source.length, start, end, { kind: 'sequence', sequenceKind: 'note', id }, item.text.value);
          entries.push({ range, headerLine: range.line });
        } else if (item.kind === 'activation') {
          const id = nextSeqId('activation', item.id?.value);
          const firstToken = item.id ?? item.activationKeyword;
          const { start, end } = lineHeaderSpan(source, lineIndex, firstToken, [item.activationKeyword, item.participant, item.blockOpen]);
          const blockEnd = item.blockClose?.range.end.offset ?? source.length;
          const range = toRange(lineIndex, source.length, start, end, { kind: 'sequence', sequenceKind: 'activation', id }, id);
          entries.push({ range, headerLine: range.line, container: true, blockStart: start, blockEnd });
          walkSequenceItems(item.items);
        } else if (item.kind === 'region') {
          const id = nextSeqId('region', item.id?.value);
          const firstToken = item.id ?? item.regionKeyword;
          const { start, end } = lineHeaderSpan(source, lineIndex, firstToken, [item.regionKeyword, item.label, item.blockOpen]);
          const blockEnd = item.blockClose?.range.end.offset ?? source.length;
          const range = toRange(lineIndex, source.length, start, end, { kind: 'sequence', sequenceKind: 'region', id }, item.label?.value ?? id);
          entries.push({ range, headerLine: range.line, container: true, blockStart: start, blockEnd });
          walkSequenceItems(item.items);
        } else if (item.kind === 'fragment') {
          const id = nextSeqId('fragment', item.id?.value);
          const firstToken = item.id ?? item.fragmentKind;
          const { start, end } = lineHeaderSpan(source, lineIndex, firstToken, [item.fragmentKind, item.operands[0]?.guard, item.blockOpen]);
          const blockEnd = item.blockClose?.range.end.offset ?? source.length;
          const range = toRange(lineIndex, source.length, start, end, { kind: 'sequence', sequenceKind: 'fragment', id }, id);
          entries.push({ range, headerLine: range.line, container: true, blockStart: start, blockEnd });

          let prevEnd = end;
          item.operands.forEach((operand, index) => {
            const firstChild = operand.items[0];
            const firstChildOffset = firstChild ? sequenceItemStartOffset(firstChild) : blockEnd;
            const opHeader = findOperandHeaderSpan(
              source,
              lineIndex,
              start,
              end,
              index,
              operand.guard,
              prevEnd,
              firstChildOffset,
            );
            const nextOperand = item.operands[index + 1];
            const nextOpStart = nextOperand?.guard?.range.start.offset
              ?? (nextOperand?.items[0] ? sequenceItemStartOffset(nextOperand.items[0]) : blockEnd);
            const opRange = toRange(
              lineIndex,
              source.length,
              opHeader.start,
              opHeader.end,
              { kind: 'sequence', sequenceKind: 'operand', id: `${id}-operand-${index + 1}` },
              operand.guard?.value,
            );
            if (index > 0 || operand.guard) {
              entries.push({
                range: opRange,
                // Operand 0 shares the fragment header line (`alt "guard" {`), so keep
                // headerLine off-line (-1) to ensure clicking the fragment header resolves
                // to the fragment itself while `else`/`and` lines resolve to their operand.
                headerLine: index > 0 ? opHeader.line : -1,
                container: true,
                blockStart: index > 0 ? opHeader.bodyStart : end,
                blockEnd: index < item.operands.length - 1 ? Math.max(opHeader.end, nextOpStart - 1) : blockEnd,
              });
            }
            walkSequenceItems(operand.items);
            const lastChild = operand.items[operand.items.length - 1];
            if (lastChild) {
              prevEnd = 'blockClose' in lastChild && lastChild.blockClose
                ? lastChild.blockClose.range.end.offset
                : lastChild.kind === 'edge'
                  ? Math.max(
                    lastChild.target.range.end.offset,
                    lastChild.targetPort?.range.end.offset ?? 0,
                    lastChild.label?.range.end.offset ?? 0,
                    lastChild.bracketClose?.range.end.offset ?? 0,
                    lastChild.labelPlacement?.side.range.end.offset ?? 0,
                    lastChild.labelPlacement?.at?.range.end.offset ?? 0,
                    lastChild.labelPlacement?.offset?.range.end.offset ?? 0,
                  )
                  : lastChild.kind === 'note'
                    ? (lastChild.targets[lastChild.targets.length - 1] ?? lastChild.text).range.end.offset
                    : opHeader.end;
            } else {
              prevEnd = opHeader.end;
            }
          });
        }
      }
    };

    walkSequenceItems(parsed.syntax.sequenceItems);
    return entries;
  }

  for (const stmt of statements) {
    if (stmt.kind === 'node') {
      const id = stmt.qualifiedId ?? stmt.id.value;
      const { start, end } = headerSpanForNode(source, stmt, lineIndex, source.length);
      const isContainer = Boolean(stmt.blockOpen);
      const range = toRange(lineIndex, source.length, start, end, { kind: 'node', id }, stmt.label?.value ?? id);
      entries.push({
        range,
        headerLine: range.line,
        ...(isContainer ? {
          container: true,
          blockStart: start,
          blockEnd: stmt.blockClose?.range.end.offset ?? source.length,
        } : {}),
      });
    } else if (stmt.kind === 'edge') {
      const id = edgeIdByStmt.get(stmt);
      if (!id) continue;
      const { start, end } = headerSpanForEdge(stmt, lineIndex, source.length);
      const range = toRange(lineIndex, source.length, start, end, { kind: 'edge', id }, stmt.label?.value ?? id);
      entries.push({ range, headerLine: range.line });
    } else if (stmt.kind === 'port') {
      const ownerId = stmt.ownerQualifiedId
        ?? nodeIdByDeclToken.get(stmt.owner)
        ?? nodeIdByLocal.get(stmt.owner.value)
        ?? stmt.owner.value;
      if (!nodeIdSet.has(ownerId)) continue;
      // Anchor on the port line's own token (`stmt.portKeyword` / `stmt.id`), never
      // `stmt.owner` (which points to the enclosing node's earlier declaration line).
      const firstToken = stmt.portKeyword.range.start.offset <= stmt.id.range.start.offset
        ? stmt.portKeyword
        : stmt.id;
      const { start, end: rawEnd } = lineHeaderSpan(source, lineIndex, firstToken, [
        stmt.portKeyword, stmt.id, stmt.direction, stmt.anchor, stmt.label, stmt.maxConnections,
      ]);
      const lineEnd = lineIndex.ends[lineNumberAtOffset(lineIndex, start) - 1] ?? source.length;
      const closeBracket = source.indexOf(']', rawEnd);
      const end = closeBracket >= rawEnd && closeBracket < lineEnd && /^[^[\]]*\]/.test(source.slice(rawEnd, closeBracket + 1))
        ? closeBracket + 1
        : rawEnd;
      const range = toRange(lineIndex, source.length, start, end, { kind: 'node', id: ownerId }, nodeLabels.get(ownerId) ?? ownerId);
      entries.push({ range, headerLine: range.line });
    } else if (stmt.kind === 'route') {
      const targetEdgeId = resolveEdgeTargetId(stmt, edgeIds);
      if (!targetEdgeId) continue;
      const { start, end } = lineHeaderSpan(source, lineIndex, stmt.routeKeyword, [stmt.edgeKeyword, stmt.edge, stmt.blockOpen]);
      const blockEnd = stmt.blockClose?.range.end.offset ?? source.length;
      const range = toRange(lineIndex, source.length, start, end, { kind: 'edge', id: targetEdgeId }, targetEdgeId);
      entries.push({ range, headerLine: range.line, container: true, blockStart: start, blockEnd });
    } else if (stmt.kind === 'compartment') {
      const ownerId = resolveCompartmentOwner(stmt, nodeIdSet, nodeIdByDeclToken, nodeIdByLocal);
      if (!ownerId) continue;
      // Anchor on the compartment line (`stmt.id ?? stmt.compartmentKind`), not `stmt.owner`.
      const firstToken = stmt.id ?? stmt.compartmentKind;
      const { start, end } = lineHeaderSpan(source, lineIndex, firstToken, [
        stmt.compartmentKind, stmt.blockOpen, stmt.blockClose,
      ]);
      const blockEnd = stmt.blockClose?.range.end.offset ?? source.length;
      const range = toRange(lineIndex, source.length, start, end, { kind: 'node', id: ownerId }, nodeLabels.get(ownerId) ?? ownerId);
      entries.push({ range, headerLine: range.line, container: true, blockStart: start, blockEnd });
    } else if (
      stmt.kind === 'attribute'
      || stmt.kind === 'operation'
      || stmt.kind === 'literal'
      || stmt.kind === 'state-behavior'
      || stmt.kind === 'erd-column'
    ) {
      const ownerId = resolveCompartmentOwner(stmt.owner, nodeIdSet, nodeIdByDeclToken, nodeIdByLocal);
      if (!ownerId) continue;
      const firstToken = stmt.kind === 'attribute'
        ? (stmt.id ?? stmt.visibility)
        : stmt.kind === 'operation'
          ? (stmt.id ?? stmt.visibility)
          : stmt.kind === 'literal'
            ? stmt.name
            : stmt.kind === 'state-behavior'
              ? stmt.behaviorKind
              : stmt.name;
      const lastCandidates = stmt.kind === 'attribute'
        ? [stmt.name, stmt.valueType, ...(stmt.modifiers ?? [])]
        : stmt.kind === 'operation'
          ? [
            stmt.name,
            ...stmt.parameters.flatMap((param) => [param.name, param.type]),
            stmt.returnType,
            ...(stmt.modifiers ?? []),
          ]
          : stmt.kind === 'literal'
            ? [stmt.value]
            : stmt.kind === 'state-behavior'
              ? [stmt.text]
              : [stmt.columnType, ...stmt.flags, stmt.comment];
      const { start, end: rawEnd } = lineHeaderSpan(source, lineIndex, firstToken, lastCandidates);
      let end = rawEnd;
      if (stmt.kind === 'operation' && !stmt.returnType && !stmt.modifiers?.length) {
        const lineEnd = lineIndex.ends[lineNumberAtOffset(lineIndex, start) - 1] ?? source.length;
        const closeParen = source.indexOf(')', rawEnd);
        if (closeParen >= rawEnd && closeParen < lineEnd && /^(?:\s*\(\s*\)|[^()]*\))$/.test(source.slice(rawEnd, closeParen + 1))) {
          end = closeParen + 1;
        }
      } else if (
        (stmt.kind === 'attribute' && stmt.modifiers?.length)
        || (stmt.kind === 'operation' && stmt.modifiers?.length)
        || (stmt.kind === 'erd-column' && stmt.flags.length)
      ) {
        const lineEnd = lineIndex.ends[lineNumberAtOffset(lineIndex, start) - 1] ?? source.length;
        const closeBracket = source.indexOf(']', rawEnd);
        if (closeBracket >= rawEnd && closeBracket < lineEnd && /^[^[\]]*\]/.test(source.slice(rawEnd, closeBracket + 1))) {
          end = closeBracket + 1;
        }
      }
      const range = toRange(lineIndex, source.length, start, end, { kind: 'node', id: ownerId }, nodeLabels.get(ownerId) ?? ownerId);
      entries.push({ range, headerLine: range.line });
    }
  }

  return entries;
}

function findLegacyRange(
  source: string,
  dslType: 'coral' | 'mermaid' | 'dot' | 'plantuml',
  target: SourceNavigableTarget,
  nodes: readonly GraphNode[],
  edges: readonly GraphEdge[],
): SourceNavigationRange | null {
  if (dslType === 'dot' || dslType === 'plantuml') return null;
  const lineIndex = buildLineIndex(source);
  if (target.kind === 'node' || (target.kind === 'sequence' && target.sequenceKind === 'participant')) {
    const node = nodes.find((item) => item.id === target.id);
    if (node?.sourceInfo?.range) {
      return toRange(lineIndex, source.length, node.sourceInfo.range.start, node.sourceInfo.range.end, target, node.label ?? node.id);
    }
    const occurrences = analyzeEditorSource(source, dslType, [...nodes], [...edges]);
    const match = occurrences.find((item) => item.entityId === target.id);
    if (match) return toRange(lineIndex, source.length, match.start, match.end, target, node?.label ?? target.id);
    return null;
  }
  if (target.kind === 'edge' || (target.kind === 'sequence' && target.sequenceKind === 'message')) {
    const edge = edges.find((item) => item.id === target.id);
    if (edge?.sourceInfo?.range) {
      return toRange(lineIndex, source.length, edge.sourceInfo.range.start, edge.sourceInfo.range.end, target, edge.label ?? edge.id);
    }
    if (edge && dslType === 'mermaid') {
      const escapedSource = edge.source.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const escapedTarget = edge.target.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const pattern = new RegExp(`^\\s*${escapedSource}(?:\\[[^\\]]+\\]|\\{[^}]+\\}|\\([^)]+\\))?\\s*(?:---->|-->|---|-\\.->|\\.\\-\\.->)\\s*(?:\\|[^|]+\\|)?\\s*${escapedTarget}\\b`, 'm');
      const match = pattern.exec(source);
      if (match) {
        const leading = match[0].search(/\S|$/);
        const start = match.index + leading;
        const end = match.index + match[0].length;
        return toRange(lineIndex, source.length, start, end, target, edge.label ?? edge.id);
      }
    }
  }
  return null;
}

function findLegacyAtOffset(
  source: string,
  dslType: 'coral' | 'mermaid' | 'dot' | 'plantuml',
  offset: number,
  nodes: readonly GraphNode[],
  edges: readonly GraphEdge[],
): SourceNavigationRange | null {
  if (dslType === 'dot' || dslType === 'plantuml') return null;
  const lineIndex = buildLineIndex(source);
  const clamped = Math.max(0, Math.min(offset, source.length));
  const targetLine = lineNumberAtOffset(lineIndex, clamped);

  const candidates: Array<{ range: SourceNavigationRange; span: number }> = [];
  for (const node of nodes) {
    if (!node.sourceInfo?.range) continue;
    const { start, end } = node.sourceInfo.range;
    if (lineNumberAtOffset(lineIndex, start) <= targetLine && lineNumberAtOffset(lineIndex, Math.max(start, end - 1)) >= targetLine) {
      candidates.push({
        range: toRange(lineIndex, source.length, start, end, { kind: 'node', id: node.id }, node.label ?? node.id),
        span: Math.max(0, end - start),
      });
    }
  }
  for (const edge of edges) {
    if (!edge.sourceInfo?.range) continue;
    const { start, end } = edge.sourceInfo.range;
    if (lineNumberAtOffset(lineIndex, start) <= targetLine && lineNumberAtOffset(lineIndex, Math.max(start, end - 1)) >= targetLine) {
      candidates.push({
        range: toRange(lineIndex, source.length, start, end, { kind: 'edge', id: edge.id }, edge.label ?? edge.id),
        span: Math.max(0, end - start),
      });
    }
  }
  if (candidates.length > 0) {
    const exact = candidates.filter((item) => clamped >= item.range.start && clamped <= item.range.end);
    const pool = exact.length > 0 ? exact : candidates;
    pool.sort((a, b) => a.span - b.span || a.range.start - b.range.start);
    return pool[0]!.range;
  }

  const occurrences = analyzeEditorSource(source, dslType, [...nodes], [...edges]);
  const lineHits = occurrences.filter((item) => lineNumberAtOffset(lineIndex, item.start) === targetLine);
  if (lineHits.length > 0) {
    const exact = lineHits.find((item) => clamped >= item.start && clamped <= item.end) ?? lineHits[0]!;
    const node = nodes.find((item) => item.id === exact.entityId);
    return toRange(lineIndex, source.length, exact.start, exact.end, { kind: 'node', id: exact.entityId }, node?.label ?? exact.entityId);
  }
  return null;
}

function isCoral028Source(source: string, dslType: 'coral' | 'mermaid' | 'dot' | 'plantuml'): boolean {
  return dslType === 'coral' && /^[ \t]*@diagram\b/m.test(source);
}

/**
 * Find the crisp declaration header span for a node, edge, or sequence element.
 * Returns null if the target cannot be resolved cleanly for the current source.
 */
export function findSourceRangeForEntity(
  source: string,
  dslType: 'coral' | 'mermaid' | 'dot' | 'plantuml',
  target: SourceNavigableTarget,
  nodes: readonly GraphNode[],
  edges: readonly GraphEdge[],
): SourceNavigationRange | null {
  if (isCoral028Source(source, dslType)) {
    const entries = indexCoral028(source);
    if (!entries) return null;
    const exact = entries.find((entry) => matchesTarget(entry.range.target, target));
    return exact?.range ?? null;
  }
  return findLegacyRange(source, dslType, target, nodes, edges);
}

/**
 * Resolve the semantic entity at a source offset:
 * 1) Exact non-container statement on the cursor's line.
 * 2) Container header on the cursor's line.
 * 3) Innermost enclosing container/compartment/route/sequence block.
 */
export function findEntityAtSourceOffset(
  source: string,
  dslType: 'coral' | 'mermaid' | 'dot' | 'plantuml',
  offset: number,
  nodes: readonly GraphNode[],
  edges: readonly GraphEdge[],
): SourceNavigationRange | null {
  if (isCoral028Source(source, dslType)) {
    const entries = indexCoral028(source);
    if (!entries) return null;
    const lineIndex = buildLineIndex(source);
    const clamped = Math.max(0, Math.min(offset, source.length));
    const cursorLine = lineNumberAtOffset(lineIndex, clamped);

    const sameLineLeaves = entries.filter((entry) => !entry.container && entry.headerLine === cursorLine);
    if (sameLineLeaves.length > 0) {
      const exactHit = sameLineLeaves.find((entry) => clamped >= entry.range.start && clamped <= entry.range.end);
      return (exactHit ?? sameLineLeaves[0]!).range;
    }

    const sameLineHeaders = entries.filter((entry) => entry.container && entry.headerLine === cursorLine);
    if (sameLineHeaders.length > 0) {
      const exactHit = sameLineHeaders.find((entry) => clamped >= entry.range.start && clamped <= entry.range.end);
      return (exactHit ?? sameLineHeaders[0]!).range;
    }

    const enclosing = entries
      .filter((entry) => entry.container && entry.blockStart !== undefined && entry.blockEnd !== undefined
        && clamped >= entry.blockStart && clamped <= entry.blockEnd)
      .sort((a, b) => (a.blockEnd! - a.blockStart!) - (b.blockEnd! - b.blockStart!));
    if (enclosing.length > 0) {
      return enclosing[0]!.range;
    }
    return null;
  }
  return findLegacyAtOffset(source, dslType, offset, nodes, edges);
}
