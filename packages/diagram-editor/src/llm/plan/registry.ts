/**
 * Thin re-export of the `@coral-viz/language/plan` registry so editor callers
 * and `packages/diagram-editor/scripts/on-device-model-manifest.mjs` (Node
 * type-stripping) share the single promoted wire contract.
 */
export {
  FLOWCHART_PLAN_V1,
  PLAN_CAPABILITIES,
  PLAN_ENUMS,
  PLAN_FIELD_DESCRIPTIONS,
  PLAN_IDENTIFIER,
  PLAN_LIMITS,
  PLAN_OPERATIONS,
  PLAN_PROTOCOL,
  PLAN_RESPONSE_VARIANTS,
  capabilityForProfile,
  describePlanContract,
  planResponseJsonSchema,
  type ExtendedPlanOperationName,
  type PlanCapability,
  type PlanEdgeDirection,
  type PlanField,
  type PlanFieldKind,
  type PlanOperationName,
  type PlanOperationSpec,
  type PlanResponseVariant,
} from '@coral-viz/language/plan';
