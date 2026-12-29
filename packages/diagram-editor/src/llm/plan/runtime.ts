import type { PlanKernelEnv } from '@coral-viz/language/plan';
import { createInstalledPlanRuntime } from '@coral-viz/render/plan-runtime';

/** Shared mutation-kernel environment for `@coral-viz/diagram-editor`. */
export const editorPlanEnv: PlanKernelEnv = createInstalledPlanRuntime({
  capabilityOptions: { frozenFlowchart: true },
});
