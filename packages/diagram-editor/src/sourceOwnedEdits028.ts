/**
 * Thin backward-compatible editor wrapper over `@coral-viz/language/plan`
 * byte-preserving source splices bound to `editorPlanEnv`.
 */
import {
  appendSourceOwnedEdge,
  appendSourceOwnedNode,
  appendSourceOwnedNodeAtPosition,
  canAppendSourceOwnedEdge,
  canonicalJson,
  connectorsNamingPort,
  deleteSourceOwnedEdges,
  deleteSourceOwnedGroup,
  deleteSourceOwnedLeafNode,
  deleteSourceOwnedNodeWithConnections,
  deleteSourceOwnedSelection,
  editSourceOwnedEdgeLabel,
  editSourceOwnedNodeLabel,
  editSourceOwnedNodeLabelPlacement,
  editSourceOwnedNodePositions,
  editSourceOwnedPortFields,
  editSourceOwnedSymbolDefinition,
  pinSourceOwnedEdition,
  portFinding,
  removeSourceOwnedEdgeLabel,
  removeSourceOwnedNodeLabel,
  resolveSourceOwnedEdgePorts,
  resolveSourceOwnedHandle,
  setSourceOwnedNodePosition,
  type PlanNodePortResolution,
  type SourceOwnedConnection,
  type SourceOwnedNodeDraft,
  type SourceOwnedNodeLabelPlacement,
} from '@coral-viz/language/plan';
import type { SuccessorGraphIr029, SuccessorSourceGraph028, SuccessorUserSymbol029 } from '@coral-viz/render';
import { verifyExportGraph } from '@coral-viz/render/plan-runtime';
import { editorPlanEnv } from './llm/plan/runtime';

export type SourceOwnedNodeLabelPlacement028 = SourceOwnedNodeLabelPlacement;
export type SourceOwnedNodeDraft028 = SourceOwnedNodeDraft;
export type SourceOwnedConnection028 = SourceOwnedConnection;

export { canonicalJson };

export function portFinding029(source: string, graph: SuccessorSourceGraph028): string | undefined {
  return portFinding(editorPlanEnv, source, graph);
}

/** Export only the exact source revision whose successor meaning was published. */
export function sourceOwnedGraphForExport028(
  source: string,
  acceptedSource: string | undefined,
  acceptedGraph: SuccessorSourceGraph028 | undefined,
): SuccessorGraphIr029 {
  if (source !== acceptedSource || !acceptedGraph) {
    throw new Error('coral.editor.source-export.stale: the current source has no accepted semantic projection');
  }
  const projected = editorPlanEnv.runtime.projectSource(source);
  if (!projected.graph || projected.diagnostics.length ||
      canonicalJson(projected.graph) !== canonicalJson(acceptedGraph)) {
    throw new Error('coral.editor.source-export.invalid: the accepted graph no longer matches the current source');
  }
  const verified = verifyExportGraph(source);
  if (!verified.ok) throw new Error(`${verified.refusal.code}: ${verified.refusal.message}`);
  return verified.graph;
}

export function editSourceOwnedNodePositions028(
  source: string,
  nodeIds: readonly string[],
  delta: { x: number; y: number },
  displayedPositions?: ReadonlyMap<string, { x: number; y: number }>,
): string {
  return editSourceOwnedNodePositions(editorPlanEnv, source, nodeIds, delta, displayedPositions);
}

export function setSourceOwnedNodePosition028(
  source: string,
  nodeId: string,
  position: { x: number; y: number },
  options?: { pinned?: boolean },
): string {
  return setSourceOwnedNodePosition(editorPlanEnv, source, nodeId, position, options);
}

export function editSourceOwnedNodeLabelPlacement028(
  source: string,
  nodeId: string,
  placement: SourceOwnedNodeLabelPlacement028,
): string {
  return editSourceOwnedNodeLabelPlacement(editorPlanEnv, source, nodeId, placement);
}

export function editSourceOwnedNodeLabel028(source: string, nodeId: string, label: string): string {
  return editSourceOwnedNodeLabel(editorPlanEnv, source, nodeId, label);
}

export function editSourceOwnedEdgeLabel028(source: string, edgeId: string, label: string): string {
  return editSourceOwnedEdgeLabel(editorPlanEnv, source, edgeId, label);
}

export function removeSourceOwnedEdgeLabel028(source: string, edgeId: string): string {
  return removeSourceOwnedEdgeLabel(editorPlanEnv, source, edgeId);
}

export function removeSourceOwnedNodeLabel028(source: string, nodeId: string): string {
  return removeSourceOwnedNodeLabel(editorPlanEnv, source, nodeId);
}

export function deleteSourceOwnedEdges028(
  source: string,
  edgeIds: readonly string[],
  options?: { renumberUnnamed?: boolean },
): string {
  return deleteSourceOwnedEdges(editorPlanEnv, source, edgeIds, options);
}

export function deleteSourceOwnedLeafNode028(source: string, nodeId: string): string {
  return deleteSourceOwnedLeafNode(editorPlanEnv, source, nodeId);
}

export function deleteSourceOwnedNodeWithConnections028(source: string, nodeId: string): string {
  return deleteSourceOwnedNodeWithConnections(editorPlanEnv, source, nodeId);
}

export function deleteSourceOwnedGroup028(source: string, nodeId: string): string {
  return deleteSourceOwnedGroup(editorPlanEnv, source, nodeId);
}

export function deleteSourceOwnedSelection028(
  source: string,
  nodeIds: readonly string[],
  edgeIds: readonly string[],
): string {
  return deleteSourceOwnedSelection(editorPlanEnv, source, nodeIds, edgeIds);
}

export function pinSourceOwnedEdition029(source: string): string {
  return pinSourceOwnedEdition(editorPlanEnv, source);
}

export function appendSourceOwnedNode028(original: string, input: SourceOwnedNodeDraft028): string {
  return appendSourceOwnedNode(editorPlanEnv, original, input);
}

export function appendSourceOwnedNodeAtPosition0220(
  original: string,
  input: SourceOwnedNodeDraft028,
  position?: { x: number; y: number },
  options?: { pinned?: boolean; parentOffset?: { x: number; y: number } },
): string {
  return appendSourceOwnedNodeAtPosition(editorPlanEnv, original, input, position, options);
}

export function canAppendSourceOwnedEdge028(graph: SuccessorSourceGraph028): boolean {
  return canAppendSourceOwnedEdge(graph);
}

export function resolveSourceOwnedHandle028(
  interpretation: PlanNodePortResolution,
  raw: string | null | undefined,
  endpoint: 'source' | 'target',
): string | undefined {
  return resolveSourceOwnedHandle(interpretation, raw, endpoint);
}

export function resolveSourceOwnedEdgePorts028(
  graph: SuccessorSourceGraph028,
  interpretations: ReadonlyMap<string, PlanNodePortResolution>,
  input: SourceOwnedConnection028,
): { sourcePort?: string; targetPort?: string } {
  return resolveSourceOwnedEdgePorts(graph, interpretations, input);
}

export function appendSourceOwnedEdge028(source: string, input: SourceOwnedConnection028): string {
  return appendSourceOwnedEdge(editorPlanEnv, source, input);
}

export function connectorsNamingPort029(
  graph: SuccessorSourceGraph028,
  symbolId: string,
  portId: string,
): string[] {
  return connectorsNamingPort(graph, symbolId, portId);
}

export function editSourceOwnedSymbolDefinition029(
  source: string,
  symbolId: string,
  next: SuccessorUserSymbol029,
): string {
  return editSourceOwnedSymbolDefinition(editorPlanEnv, source, symbolId, next);
}

export function editSourceOwnedPortFields029(
  source: string,
  nodeId: string,
  portId: string,
  fields: { label?: string; maxConnections?: number },
): string {
  return editSourceOwnedPortFields(editorPlanEnv, source, nodeId, portId, fields);
}
