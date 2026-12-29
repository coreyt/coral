/**
 * Thin editor wrapper over `@coral-viz/language/plan` spatial execution and
 * `@coral-viz/render/plan-runtime` `previewGeometry`.
 */
import {
  LOCAL_REPAIR_LIMIT,
  executePlanWithGeometry as executePlanWithGeometryCore,
  type ExecutionResult,
  type MeasurePlanGeometry,
  type PlanCapture,
  type PlanGeometry,
  type PlanResponse,
  type SpatialRect,
} from '@coral-viz/language/plan';
import { previewGeometry } from '@coral-viz/render/plan-runtime';
import { editorPlanEnv } from './runtime';

export async function executePlanWithGeometry(
  capture: PlanCapture,
  response: PlanResponse,
  measure: MeasurePlanGeometry,
  shown?: ReadonlyMap<string, SpatialRect>,
): Promise<ExecutionResult> {
  return executePlanWithGeometryCore(editorPlanEnv, capture, response, measure, shown);
}

export {
  LOCAL_REPAIR_LIMIT,
  previewGeometry,
  type MeasurePlanGeometry,
  type PlanGeometry,
};
