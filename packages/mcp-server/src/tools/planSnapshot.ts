/** Pure source-in / source-out snapshot tool for `coral-plan/1` editing. */
import { sha256Hex028 } from '@coral-viz/language';
import {
  PLAN_LIMITS,
  canonicalJson,
  capturePlanSnapshot,
  computeSourceDigest,
  describePlanContract,
  planResponseJsonSchema,
  type EntityId,
} from '@coral-viz/language/plan';
import { createInstalledPlanRuntime } from '@coral-viz/render/plan-runtime';
import { z } from 'zod';

/** Shared stateless mutation-kernel environment for MCP plan tools. */
export const planEnv = createInstalledPlanRuntime();

export const EntityIdSchema = z.object({
  kind: z.enum(['node', 'relation']),
  id: z.string().min(1),
}).strict();

export const LimitsSchema = z.object({
  nodes: z.number().int().positive().max(PLAN_LIMITS.snapshotNodes),
  relations: z.number().int().positive().max(PLAN_LIMITS.snapshotRelations),
}).strict();

export const selectionInputSchema = {
  type: 'array' as const,
  description: 'Optional selected entities for partial snapshots of large diagrams',
  items: {
    type: 'object' as const,
    additionalProperties: false,
    required: ['kind', 'id'],
    properties: {
      kind: { type: 'string' as const, enum: ['node', 'relation'] },
      id: { type: 'string' as const, minLength: 1 },
    },
  },
};

export const limitsInputSchema = {
  type: 'object' as const,
  additionalProperties: false,
  required: ['nodes', 'relations'],
  description: `Optional snapshot bounds (at most ${PLAN_LIMITS.snapshotNodes} nodes and ${PLAN_LIMITS.snapshotRelations} relations)`,
  properties: {
    nodes: { type: 'integer' as const, minimum: 1, maximum: PLAN_LIMITS.snapshotNodes },
    relations: { type: 'integer' as const, minimum: 1, maximum: PLAN_LIMITS.snapshotRelations },
  },
};

/**
 * Derive a deterministic `s` + 7-hex snapshot token bound to exact source bytes
 * and any partial-snapshot selection or limits.
 */
export function deriveSnapshotToken(
  source: string,
  selection?: readonly EntityId[],
  limits?: { readonly nodes: number; readonly relations: number },
): string {
  const uniqueSelection = selection?.length
    ? Array.from(
        new Map(selection.map((item) => [`${item.kind}:${item.id}`, { kind: item.kind, id: item.id }])).values(),
      ).sort((a, b) => (a.kind < b.kind ? -1 : a.kind > b.kind ? 1 : a.id < b.id ? -1 : a.id > b.id ? 1 : 0))
    : undefined;
  const canonicalKey = canonicalJson({
    source,
    ...(uniqueSelection !== undefined ? { selection: uniqueSelection } : {}),
    ...(limits !== undefined ? { limits: { nodes: limits.nodes, relations: limits.relations } } : {}),
  });
  return `s${sha256Hex028(`coral-mcp-plan-snapshot:${canonicalKey}`).slice(0, 7)}`;
}

export const planSnapshotTool = {
  name: 'coral_plan_snapshot',
  description:
    'Capture a preservation-first coral-plan/1 snapshot, content revision digest, capability metadata, and response schema for Coral source without modifying files.',
  inputSchema: {
    type: 'object' as const,
    properties: {
      source: { type: 'string', description: 'Exact Coral DSL source text to snapshot' },
      selection: selectionInputSchema,
      limits: limitsInputSchema,
    },
    required: ['source'],
    additionalProperties: false,
  },
};

const PlanSnapshotArgsSchema = z.object({
  source: z.string(),
  selection: z.array(EntityIdSchema).optional(),
  limits: LimitsSchema.optional(),
}).strict();

export function jsonToolResponse<T extends Record<string, unknown>>(payload: T) {
  return {
    content: [{ type: 'text' as const, text: JSON.stringify(payload, null, 2) }],
    structuredContent: payload,
    isError: false as const,
  };
}

export async function handlePlanSnapshot(args: unknown) {
  const { source, selection, limits } = PlanSnapshotArgsSchema.parse(args);
  const snapshotToken = deriveSnapshotToken(source, selection, limits);
  const captured = capturePlanSnapshot(planEnv, {
    source,
    requestId: 'mcp-plan-snapshot',
    snapshotToken,
    ...(selection !== undefined ? { selection } : {}),
    ...(limits !== undefined ? { limits } : {}),
  });
  if (!captured.ok) {
    return jsonToolResponse({
      ok: false as const,
      status: 'refused' as const,
      revision: computeSourceDigest(source),
      refusal: {
        code: captured.refusal.code,
        message: captured.refusal.message,
      },
    });
  }
  const { capture } = captured;
  return jsonToolResponse({
    ok: true as const,
    status: 'ready' as const,
    snapshot: capture.view,
    revision: capture.revision.sourceDigest,
    capability: capture.capability,
    contract: describePlanContract(capture.capability),
    schema: planResponseJsonSchema(capture.capability),
  });
}
