/** Derived rectangular container geometry. Source positions and dimensions stay authoritative. */
import type { GraphNode } from '@graph-ir/core';
import type { CatalogSnapshot028 } from './interpretation028.js';
import type { ShapeDefinition } from './types.js';

/**
 * True structural block-body containers whose frames are elastic even when childless.
 * Intentionally distinct from parser `isContainerKind028` (block/constraint admission):
 * - `'cloud'` and `'namespace'` are gated on `notationId === 'infrastructure'` so `sketch`
 *   clouds and childless `code-namespace` nodes remain non-elastic leaf symbols.
 * - Childless `data-catalog`, `data-pipeline`, `bpmn-subprocess`, `bpmn-pool`, and
 *   `bpmn-lane` remain non-elastic unless they actually contain children.
 */
const CONTAINER_TYPES_0214 = new Set([
  'group', 'composite', 'boundary', 'systemBoundary', 'containerBoundary',
  'account', 'subscription', 'project', 'region', 'az', 'availabilityZone',
  'vpc', 'vnet', 'subnet', 'cluster', 'securityGroup', 'resourceGroup',
]);

const STRUCTURAL_CONTAINER_SYMBOLS_0221 = new Set([
  'infra-boundary',
  'uml-state-composite',
  'arch-system-boundary',
  'arch-container-boundary',
]);

export function isContainerNode028(
  node: Pick<GraphNode, 'type' | 'children' | 'classifier' | 'symbol'>,
  notationId?: string,
  catalog?: CatalogSnapshot028,
): boolean {
  void catalog;
  if (node.classifier) return false;
  if (node.children?.length) return true;
  if (CONTAINER_TYPES_0214.has(node.type)) return true;
  if (node.symbol && STRUCTURAL_CONTAINER_SYMBOLS_0221.has(node.symbol)) return true;
  if (notationId === 'infrastructure' && (node.type === 'cloud' || node.type === 'namespace')) return true;
  return false;
}

/** Containers are elastic frames; ordinary symbols retain their native aspect ratio. */
export function containerStencilShape028(shape: ShapeDefinition, width: number, height: number,
  container = false): ShapeDefinition {
  if (!container || shape.id !== 'rectangle') return shape;
  return { ...shape, viewBox: `0 0 ${width} ${height}`,
    path: `M0 0 L${width} 0 L${width} ${height} L0 ${height} Z` };
}

/** Includes flattened adapter inputs whose child ownership lives in parent IDs. */
export function containerNodeIds028(
  nodes: readonly GraphNode[],
  notationId?: string,
  catalog?: CatalogSnapshot028,
): Set<string> {
  const ids = new Set<string>();
  const visit = (items: readonly GraphNode[]) => { for (const node of items) {
    if (isContainerNode028(node, notationId, catalog)) ids.add(node.id);
    if (node.parent) ids.add(node.parent);
    visit(node.children ?? []);
  } };
  visit(nodes); return ids;
}

/** Ancestry survives adapters that flatten nested source nodes. */
export function containerParentIds028(nodes: readonly GraphNode[]): Map<string, string> {
  const parents = new Map<string, string>();
  const visit = (items: readonly GraphNode[], owner?: string) => { for (const node of items) {
    const parent = node.parent ?? owner;
    if (parent) parents.set(node.id, parent);
    visit(node.children ?? [], node.id);
  } };
  visit(nodes); return parents;
}
