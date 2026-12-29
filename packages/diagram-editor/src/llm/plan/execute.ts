/** Thin editor wrapper over `@coral-viz/language/plan` execution helpers bound to `editorPlanEnv`. */
import {
  RENUMBER_UNNAMED_CONNECTORS,
  Refusal,
  admitCandidate as admitCandidateCore,
  assertOwnedSpanPreserved,
  compilePass as compilePassCore,
  declarationSpan as declarationSpanCore,
  executePlan as executePlanCore,
  operationEditability as operationEditabilityCore,
  preparePlan as preparePlanCore,
  refuse,
  type ExecutionResult,
  type OperationEditability,
  type PlanCapture,
  type PlanExecution,
  type PlanExecutionRefusal,
  type PlanResponse,
  type PlanSourceGraph,
  type SpatialIntent,
  type Step,
} from '@coral-viz/language/plan';
import { editorPlanEnv } from './runtime';

export function compilePass(base: string, steps: Step[]): string {
  return compilePassCore(editorPlanEnv, base, steps);
}

export function preparePlan(capture: PlanCapture, response: PlanResponse) {
  return preparePlanCore(editorPlanEnv, capture, response);
}

export function admitCandidate(capture: PlanCapture, source: string, expected: PlanSourceGraph): PlanSourceGraph {
  return admitCandidateCore(editorPlanEnv, capture, source, expected);
}

export function executePlan(capture: PlanCapture, response: PlanResponse): ExecutionResult {
  return executePlanCore(editorPlanEnv, capture, response);
}

export function operationEditability(capture: PlanCapture, response: PlanResponse): OperationEditability[] {
  return operationEditabilityCore(editorPlanEnv, capture, response);
}

export function declarationSpan(source: string, owns: NonNullable<Step['owns']>) {
  return declarationSpanCore(editorPlanEnv, source, owns);
}

export {
  RENUMBER_UNNAMED_CONNECTORS,
  Refusal,
  assertOwnedSpanPreserved,
  refuse,
  type ExecutionResult,
  type OperationEditability,
  type PlanExecution,
  type PlanExecutionRefusal,
  type SpatialIntent,
  type Step,
};
