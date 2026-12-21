/**
 * Non-hashed layout and edge-routing policy table (Slice 60, AC-60.1).
 *
 * Frozen edition catalog definitions under `packages/render/src/notations/*.ts`
 * are digest-pinned in `HEADER_MANIFEST_028` and must remain immutable.
 * All per-notation layout behavior and edition-aware default routing policies
 * live here instead of scattered `notationId === ...` switches in `spatial.ts`.
 */
import { editionAdmits0214 } from '@coral-viz/language';

export type EffectiveEdgeRouting0221 = 'orthogonal' | 'polyline' | 'splines';

export interface LayoutPolicy0221 {
  readonly notationId?: string;
  readonly elkSpacingDefaults: Readonly<Record<string, number>>;
  readonly rankReverseGeneralizations: boolean;
  readonly breakNestedContainerCycles: boolean;
  readonly modelOrderCycleBreaking: 'always' | 'horizontal-only' | 'never';
  readonly bpmnSpineAlign: boolean;
  readonly preferVisualFlowAlign: boolean;
  readonly excludeVisualFlowAlign: boolean;
  readonly flowchartSpineAlign: boolean;
  readonly feedbackRouteMode: 'flowchart' | 'sketch' | 'bpmn' | 'none';
  readonly downwardBranchMode: 'flowchart' | 'bpmn' | 'none';
  readonly simplifyBlockFeedback: boolean;
  readonly classRankLane: boolean;
  readonly enableBatchRouter: boolean;
  readonly defaultEdgeRouting: EffectiveEdgeRouting0221;
}

const EDGE_NODE_BETWEEN_LAYERS = 'elk.layered.spacing.edgeNodeBetweenLayers';
const EDGE_EDGE_BETWEEN_LAYERS = 'elk.layered.spacing.edgeEdgeBetweenLayers';

/** Normalize authored/ELK routing strings (`ORTHOGONAL`, `POLYLINE`, `SPLINES`, `SPLINE`). */
export function normalizeEdgeRoutingStyle0221(value: string | undefined): EffectiveEdgeRouting0221 | undefined {
  const upper = value?.toUpperCase();
  if (upper === 'ORTHOGONAL') return 'orthogonal';
  if (upper === 'POLYLINE') return 'polyline';
  if (upper === 'SPLINES' || upper === 'SPLINE') return 'splines';
  return undefined;
}

/**
 * Resolve the effective edge-routing style for layout, batch routing, and validation.
 * Authored `edgeRouting` always wins; otherwise edition 0.2.14+ reconciles
 * `block`, `architecture`, and `erd` to `'orthogonal'`.
 */
export function resolveEffectiveEdgeRouting0221(input: {
  notationId?: string;
  edition?: string;
  authoredEdgeRouting?: string;
  elkEdgeRouting?: string;
}): EffectiveEdgeRouting0221 {
  const authored = normalizeEdgeRoutingStyle0221(input.authoredEdgeRouting);
  if (authored) return authored;

  const is0214Plus = input.edition !== undefined && editionAdmits0214(input.edition);
  if (
    is0214Plus
    && (input.notationId === 'block' || input.notationId === 'architecture' || input.notationId === 'erd')
  ) {
    return 'orthogonal';
  }

  const elk = normalizeEdgeRoutingStyle0221(input.elkEdgeRouting);
  if (elk === 'splines' || input.notationId === 'sketch') return 'splines';
  if (elk === 'polyline' || input.notationId === 'block') return 'polyline';
  return 'orthogonal';
}

/**
 * Resolve the complete non-hashed layout policy for a notation and edition.
 */
export function resolveLayoutPolicy0221(notationId?: string, edition?: string): LayoutPolicy0221 {
  const elkSpacingDefaults: Record<string, number> =
    notationId === 'code'
      ? { [EDGE_NODE_BETWEEN_LAYERS]: 28 }
      : notationId === 'aiml'
        ? { [EDGE_NODE_BETWEEN_LAYERS]: 36, [EDGE_EDGE_BETWEEN_LAYERS]: 16 }
        : {};

  return {
    ...(notationId !== undefined ? { notationId } : {}),
    elkSpacingDefaults,
    rankReverseGeneralizations: notationId === 'uml-class',
    breakNestedContainerCycles: notationId === 'architecture' || notationId === 'infrastructure',
    modelOrderCycleBreaking:
      notationId === 'flowchart' ? 'always'
        : notationId === 'sketch' ? 'horizontal-only'
          : 'never',
    bpmnSpineAlign: notationId === 'bpmn',
    preferVisualFlowAlign: notationId === 'aiml' || notationId === 'data-engineering',
    excludeVisualFlowAlign: notationId === 'uml-class' || notationId === 'bpmn',
    flowchartSpineAlign: notationId === 'flowchart',
    feedbackRouteMode:
      notationId === 'flowchart' ? 'flowchart'
        : notationId === 'sketch' ? 'sketch'
          : notationId === 'bpmn' ? 'bpmn'
            : 'none',
    downwardBranchMode:
      notationId === 'flowchart' ? 'flowchart'
        : notationId === 'bpmn' ? 'bpmn'
          : 'none',
    simplifyBlockFeedback: notationId === 'block',
    classRankLane: notationId === 'uml-class',
    enableBatchRouter: true,
    defaultEdgeRouting: resolveEffectiveEdgeRouting0221({ notationId, edition }),
  };
}
