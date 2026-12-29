/**
 * Thin editor wrapper over `@coral-viz/language/plan` snapshot helpers bound
 * to `editorPlanEnv`. Preserves the on-device editor flow's flowchart-only
 * capability gate (matching `PLAN_CAPABILITIES`).
 */
import {
  capturePlanSnapshot as capturePlanSnapshotCore,
  computeSourceDigest,
  expandPlanContext as expandPlanContextCore,
  planCaptureIsCurrent,
  preorder,
  stubRefs,
  type CaptureInput,
  type CaptureResult,
  type CompactSnapshot,
  type Coverage,
  type EntityId,
  type EntityKind,
  type PlanCapture,
  type PlanKernelEnv,
  type PlanRefusal,
  type PlanRevisionToken,
  type PlanSnapshot,
  type SnapshotEndpoint,
  type SnapshotNode,
  type SnapshotPort,
  type SnapshotRelation,
  type SnapshotStub,
} from '@coral-viz/language/plan';
import { editorPlanEnv } from './runtime';

const editorSnapshotEnv: PlanKernelEnv = {
  runtime: editorPlanEnv.runtime,
  validator: {
    ...editorPlanEnv.validator,
    resolveCapability: (notationOrProfile, edition) => {
      const id = typeof notationOrProfile === 'string' ? notationOrProfile : notationOrProfile.id;
      return id === 'flowchart' ? editorPlanEnv.validator.resolveCapability(notationOrProfile, edition) : undefined;
    },
  },
};

export function capturePlanSnapshot(input: CaptureInput): CaptureResult {
  return capturePlanSnapshotCore(editorSnapshotEnv, input);
}

export function expandPlanContext(
  capture: PlanCapture,
  refs: readonly string[],
  limits?: { nodes: number; relations: number },
): CaptureResult {
  return expandPlanContextCore(editorSnapshotEnv, capture, refs, limits);
}

export {
  computeSourceDigest,
  planCaptureIsCurrent,
  preorder,
  stubRefs,
  type CaptureInput,
  type CaptureResult,
  type CompactSnapshot,
  type Coverage,
  type EntityId,
  type EntityKind,
  type PlanCapture,
  type PlanRefusal,
  type PlanRevisionToken,
  type PlanSnapshot,
  type SnapshotEndpoint,
  type SnapshotNode,
  type SnapshotPort,
  type SnapshotRelation,
  type SnapshotStub,
};
