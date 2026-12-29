/**
 * Pure structural diffing and connector alignment for `@coral-viz/language/plan`.
 */
import type { PlanSourceEdge, PlanSourceGraph, PlanSourceNode } from './env.js';
import { preorder, type PlanCapture } from './snapshot.js';
import { canonicalJson } from './sourceOwnedEdits.js';

/** One difference between the base and candidate documents. */
export interface PlanChange {
  readonly change: 'added' | 'removed' | 'changed';
  readonly kind: 'node' | 'relation' | 'document';
  /** Source identity; empty for the document. */
  readonly id: string;
  readonly type?: string;
  /** The label after the change, or before a removal. */
  readonly label?: string;
  readonly parent?: string;
  readonly first?: string;
  readonly second?: string;
  /** For `changed`: each differing field, with its value before and after (absent when unset). */
  readonly fields?: readonly {
    readonly field: string;
    readonly before?: unknown;
    readonly after?: unknown;
  }[];
}

const nodeFields = (node: PlanSourceNode) => {
  const { children: _children, ...fields } = node;
  void _children;
  return fields as Record<string, unknown>;
};

function fieldDiff(before: Record<string, unknown>, after: Record<string, unknown>) {
  return [...new Set([...Object.keys(before), ...Object.keys(after)])].sort()
    .filter(field => canonicalJson(before[field] ?? null) !== canonicalJson(after[field] ?? null))
    .map(field => ({ field, ...(field in before ? { before: before[field] } : {}), ...(field in after ? { after: after[field] } : {}) }));
}

/**
 * Every difference between two documents: removed and changed entities in
 * base order, then added ones in candidate order; nodes, relations, then any
 * document-level field.
 */
export function diffPlanDocuments(base: PlanSourceGraph, candidate: PlanSourceGraph): PlanChange[] {
  const describeNode = (node: PlanSourceNode) => ({
    kind: 'node' as const,
    id: node.id,
    type: node.type,
    ...(node.label !== undefined ? { label: node.label } : {}),
    ...(node.parent ? { parent: node.parent } : {}),
  });
  const describeEdge = (edge: PlanSourceEdge) => ({
    kind: 'relation' as const,
    id: edge.id,
    ...(edge.type !== undefined ? { type: edge.type } : {}),
    ...(edge.label !== undefined ? { label: edge.label } : {}),
    first: edge.first.node,
    second: edge.second.node,
  });
  const changes: PlanChange[] = [];
  const compare = <T extends { id: string }>(
    before: T[],
    after: T[],
    describe: (item: T) => Omit<PlanChange, 'change'>,
    fields: (item: T) => Record<string, unknown>,
  ) => {
    const next = new Map(after.map(item => [item.id, item]));
    const prior = new Set(before.map(item => item.id));
    for (const item of before) {
      const successor = next.get(item.id);
      if (!successor) { changes.push({ change: 'removed', ...describe(item) }); continue; }
      const differences = fieldDiff(fields(item), fields(successor));
      if (differences.length) changes.push({ change: 'changed', ...describe(successor), fields: differences });
    }
    for (const item of after) if (!prior.has(item.id)) changes.push({ change: 'added', ...describe(item) });
  };
  compare(preorder<PlanSourceNode>(base.nodes), preorder<PlanSourceNode>(candidate.nodes), describeNode, nodeFields);
  compare(base.edges, candidate.edges, describeEdge, edge => ({ ...edge }));
  const { nodes: _bn, edges: _be, ...baseDocument } = base;
  const { nodes: _cn, edges: _ce, ...candidateDocument } = candidate;
  void [_bn, _be, _cn, _ce];
  const document = fieldDiff(baseDocument, candidateDocument);
  if (document.length) changes.push({ change: 'changed', kind: 'document', id: '', fields: document });
  return changes;
}

/**
 * The candidate with each surviving connector under its base ID, so the diff
 * compares the same connectors.
 */
export function alignConnectors(
  capture: PlanCapture,
  candidate: PlanSourceGraph,
  renumbered: Readonly<Record<string, string>>,
  removedEdges: readonly string[],
): PlanSourceGraph {
  const back = new Map(Object.entries(renumbered).map(([from, to]) => [to, from]));
  const removed = new Set(removedEdges);
  const base = new Set(capture.graph.edges.map(edge => edge.id));
  const vacated = (id: string) => removed.has(id) || id in renumbered;
  return {
    ...candidate,
    edges: candidate.edges.map(edge => {
      const id = back.get(edge.id) ?? (base.has(edge.id) && vacated(edge.id) ? `${edge.id} (new)` : edge.id);
      return id === edge.id ? edge : { ...edge, id };
    }),
  };
}
