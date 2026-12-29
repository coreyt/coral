import type {
  PlanKernelEnv,
  PlanNodePortResolution,
  PlanParsedDocument,
  PlanProjectionResult,
  PlanSemanticValidator,
  PlanSourceEdge,
  PlanSourceGraph,
  PlanSourceNode,
  PlanSourceRuntime,
} from '@coral-viz/language/plan';
import type {
  InstalledDocument028,
  NodeInterpretation028,
  SuccessorSourceEdge028,
  SuccessorSourceGraph028,
  SuccessorSourceNode028,
  SuccessorSourceProjection028,
} from '../src/index.js';
import type { createInstalledPlanRuntime } from '../src/planRuntime.js';

type AssertAssignable<T extends Expected, Expected> = T;
type InstalledRuntime = ReturnType<typeof createInstalledPlanRuntime>;

export type SourceGraphAssignable = AssertAssignable<SuccessorSourceGraph028, PlanSourceGraph>;
export type SourceNodeAssignable = AssertAssignable<SuccessorSourceNode028, PlanSourceNode>;
export type SourceEdgeAssignable = AssertAssignable<SuccessorSourceEdge028, PlanSourceEdge>;
export type InstalledDocumentAssignable = AssertAssignable<InstalledDocument028, PlanParsedDocument>;
export type NodeInterpretationAssignable = AssertAssignable<NodeInterpretation028, PlanNodePortResolution>;
export type ProjectionResultAssignable = AssertAssignable<SuccessorSourceProjection028, PlanProjectionResult>;
export type RuntimeAssignable = AssertAssignable<InstalledRuntime['runtime'], PlanSourceRuntime>;
export type ValidatorAssignable = AssertAssignable<InstalledRuntime['validator'], PlanSemanticValidator>;
export type KernelEnvAssignable = AssertAssignable<InstalledRuntime, PlanKernelEnv>;
