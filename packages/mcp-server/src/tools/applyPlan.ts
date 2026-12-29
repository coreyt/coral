/** Pure source-in / source-out atomic `coral-plan/1` application tool. */
import { isProxy } from 'node:util/types';
import {
  PLAN_LIMITS,
  PlanDecodeError,
  alignConnectors,
  capturePlanSnapshot,
  computeSourceDigest,
  decodePlanResponse,
  diffPlanDocuments,
  executePlan,
  executePlanWithGeometry,
  preorder,
} from '@coral-viz/language/plan';
import { previewGeometry } from '@coral-viz/render/plan-runtime';
import { z } from 'zod';
import {
  EntityIdSchema,
  LimitsSchema,
  deriveSnapshotToken,
  jsonToolResponse,
  limitsInputSchema,
  planEnv,
  selectionInputSchema,
} from './planSnapshot.js';

const MAX_PLAN_OBJECT_NODES = 4_096;
const CANONICAL_ARRAY_INDEX_RE = /^(?:0|[1-9]\d*)$/;

export const applyPlanTool = {
  name: 'coral_apply_plan',
  description:
    'Validate and atomically apply a coral-plan/1 JSON edit plan to Coral source text using the shared byte-preserving mutation kernel without modifying files.',
  inputSchema: {
    type: 'object' as const,
    properties: {
      source: { type: 'string', description: 'Exact current Coral DSL source text' },
      expectedRevision: {
        type: 'string',
        description: 'Required sha256-<hex> content digest from coral_plan_snapshot',
      },
      plan: {
        oneOf: [{ type: 'string' }, { type: 'object' }],
        description: 'coral-plan/1 response as a raw JSON string or plain JSON object',
      },
      selection: selectionInputSchema,
      limits: limitsInputSchema,
      measureLayout: {
        type: 'boolean',
        description:
          'Measure pre-edit layout for keepCanvas preservation and post-edit layout via SVG layout even when no spatial operation is present (refuses with coral.plan.spatial.measure if measurement fails)',
      },
      layoutOptions: {
        type: 'object',
        additionalProperties: false,
        description: 'Optional fallback layout direction for spatial measurement (overridden by authored layout [direction: ...])',
        properties: {
          direction: { type: 'string', enum: ['RIGHT', 'DOWN', 'LEFT', 'UP'], default: 'RIGHT' },
        },
      },
    },
    required: ['source', 'expectedRevision', 'plan'],
    additionalProperties: false,
  },
};

const ApplyPlanMetaSchema = z.object({
  source: z.string(),
  expectedRevision: z.string(),
  plan: z.union([z.string(), z.literal(true)]),
  selection: z.array(EntityIdSchema).optional(),
  limits: LimitsSchema.optional(),
  measureLayout: z.boolean().optional(),
  layoutOptions: z.object({
    direction: z.enum(['RIGHT', 'DOWN', 'LEFT', 'UP']).optional(),
  }).strict().optional(),
}).strict();

type StrictSerializeResult =
  | { readonly ok: true; readonly json: string }
  | { readonly ok: false; readonly category: 'malformed' | 'resources'; readonly message: string };

/**
 * Measure the exact UTF-8 byte length of `JSON.stringify(value)` for a string,
 * stopping immediately once `bytes > budget` so shared-DAG references can never
 * allocate beyond `PLAN_LIMITS.responseBytes`.
 */
function addJsonStringBytes(value: string, current: number, budget: number): number {
  let bytes = current + 2; // opening and closing quotes
  if (bytes > budget) return bytes;
  for (let i = 0; i < value.length; i++) {
    const code = value.charCodeAt(i);
    if (code === 0x22 || code === 0x5c || code === 0x08 || code === 0x0c || code === 0x0a || code === 0x0d || code === 0x09) {
      bytes += 2;
    } else if (code < 0x20) {
      bytes += 6; // \u00xx
    } else if (code >= 0xd800 && code <= 0xdbff) {
      const next = i + 1 < value.length ? value.charCodeAt(i + 1) : 0;
      if (next >= 0xdc00 && next <= 0xdfff) {
        bytes += 4;
        i += 1;
      } else {
        bytes += 6; // lone high surrogate escaped as \udxxx
      }
    } else if (code >= 0xdc00 && code <= 0xdfff) {
      bytes += 6; // lone low surrogate escaped as \udxxx
    } else if (code < 0x80) {
      bytes += 1;
    } else if (code < 0x800) {
      bytes += 2;
    } else {
      bytes += 3;
    }
    if (bytes > budget) return bytes;
  }
  return bytes;
}

/**
 * Validate and serialize an object-form `plan` without Zod stripping keys like
 * `"__proto__"`. Rejects JS `Proxy` objects (preventing `get(_, "toJSON")`
 * bypasses), cycles, excessive nesting, non-plain objects, `toJSON` hooks,
 * accessors, symbol keys, sparse arrays, non-JSON primitives, non-finite
 * numbers, and shared-DAG byte explosions iteratively while emitting JSON
 * directly so no untrusted object is ever read twice.
 */
function serializeStrictPlanObject(root: object): StrictSerializeResult {
  type Frame =
    | { readonly phase: 'enter'; readonly value: unknown; readonly depth: number; readonly path: string; readonly prefix: string }
    | { readonly phase: 'exit'; readonly ref: object; readonly close: string };

  const active = new WeakSet<object>();
  const stack: Frame[] = [{ phase: 'enter', value: root, depth: 1, path: 'plan', prefix: '' }];
  const parts: string[] = [];
  let visitedNodes = 0;
  let estimatedBytes = 0;
  const maxBytes = PLAN_LIMITS.responseBytes;

  const malformed = (message: string): StrictSerializeResult => ({
    ok: false,
    category: 'malformed',
    message,
  });
  const tooLarge = (): StrictSerializeResult => ({
    ok: false,
    category: 'resources',
    message: `response longer than ${maxBytes} bytes`,
  });

  while (stack.length > 0) {
    const frame = stack.pop()!;
    if (frame.phase === 'exit') {
      active.delete(frame.ref);
      parts.push(frame.close);
      continue;
    }

    const { value, depth, path, prefix } = frame;
    if (prefix) parts.push(prefix);
    if (value === null) {
      estimatedBytes += 4;
      if (estimatedBytes > maxBytes) return tooLarge();
      parts.push('null');
      continue;
    }
    if (typeof value === 'boolean') {
      const lit = value ? 'true' : 'false';
      estimatedBytes += lit.length;
      if (estimatedBytes > maxBytes) return tooLarge();
      parts.push(lit);
      continue;
    }
    if (typeof value === 'string') {
      estimatedBytes = addJsonStringBytes(value, estimatedBytes, maxBytes);
      if (estimatedBytes > maxBytes) return tooLarge();
      parts.push(JSON.stringify(value));
      continue;
    }
    if (typeof value === 'number') {
      if (!Number.isFinite(value)) {
        return malformed(`${path}: non-finite number is not permitted in JSON.`);
      }
      const lit = JSON.stringify(value);
      estimatedBytes += lit.length;
      if (estimatedBytes > maxBytes) return tooLarge();
      parts.push(lit);
      continue;
    }
    if (typeof value !== 'object') {
      return malformed(`${path}: value of type "${typeof value}" is not permitted in JSON.`);
    }
    if (isProxy(value)) {
      return malformed(`${path}: proxy objects are not permitted in plan object.`);
    }

    if (depth > PLAN_LIMITS.nesting) {
      return {
        ok: false,
        category: 'resources',
        message: `nesting deeper than ${PLAN_LIMITS.nesting}`,
      };
    }
    if (++visitedNodes > MAX_PLAN_OBJECT_NODES) {
      return {
        ok: false,
        category: 'resources',
        message: `${path}: object graph exceeds maximum node count (${MAX_PLAN_OBJECT_NODES}).`,
      };
    }
    if (active.has(value)) {
      return malformed(`${path}: circular reference is not permitted in plan object.`);
    }

    if (Object.getOwnPropertySymbols(value).length > 0) {
      return malformed(`${path}: symbol keys are not permitted in plan object.`);
    }

    const isArray = Array.isArray(value);
    const proto = Object.getPrototypeOf(value);
    if (isArray ? proto !== Array.prototype : proto !== Object.prototype && proto !== null) {
      return malformed(`${path}: non-plain object instances are not permitted in plan object.`);
    }

    const names = Object.getOwnPropertyNames(value);
    active.add(value);
    parts.push(isArray ? '[' : '{');
    stack.push({ phase: 'exit', ref: value, close: isArray ? ']' : '}' });

    if (isArray) {
      estimatedBytes += 2 + Math.max(0, value.length - 1);
      if (estimatedBytes > maxBytes) return tooLarge();
      for (const key of names) {
        if (key === '__proto__' || key === 'toJSON') {
          return malformed(`${path}: forbidden property "${key}" in plan array.`);
        }
        if (key === 'length') continue;
        if (!CANONICAL_ARRAY_INDEX_RE.test(key)) {
          return malformed(`${path}: unexpected array property "${key}".`);
        }
        const index = Number(key);
        if (!Number.isInteger(index) || index < 0 || index >= value.length) {
          return malformed(`${path}: out-of-range array property "${key}".`);
        }
      }
      for (let i = value.length - 1; i >= 0; i--) {
        if (!Object.prototype.hasOwnProperty.call(value, i)) {
          return malformed(`${path}[${i}]: sparse arrays are not permitted in plan object.`);
        }
        const descriptor = Object.getOwnPropertyDescriptor(value, String(i));
        if (!descriptor || descriptor.get !== undefined || descriptor.set !== undefined) {
          return malformed(`${path}[${i}]: accessor properties are not permitted in plan object.`);
        }
        stack.push({
          phase: 'enter',
          value: descriptor.value,
          depth: depth + 1,
          path: `${path}[${i}]`,
          prefix: i === 0 ? '' : ',',
        });
      }
    } else {
      const enumEntries: Array<{ readonly key: string; readonly value: unknown }> = [];
      for (const key of names) {
        if (key === '__proto__' || key === 'toJSON') {
          return malformed(`${path}: forbidden property "${key}" in plan object.`);
        }
        const descriptor = Object.getOwnPropertyDescriptor(value, key);
        if (!descriptor || descriptor.get !== undefined || descriptor.set !== undefined) {
          return malformed(`${path}.${key}: accessor properties are not permitted in plan object.`);
        }
        if (!descriptor.enumerable) continue;
        enumEntries.push({ key, value: descriptor.value });
      }
      estimatedBytes += 2 + Math.max(0, enumEntries.length - 1);
      if (estimatedBytes > maxBytes) return tooLarge();
      for (let i = enumEntries.length - 1; i >= 0; i--) {
        const entry = enumEntries[i]!;
        estimatedBytes = addJsonStringBytes(entry.key, estimatedBytes, maxBytes) + 1; // ":"
        if (estimatedBytes > maxBytes) return tooLarge();
        stack.push({
          phase: 'enter',
          value: entry.value,
          depth: depth + 1,
          path: `${path}.${entry.key}`,
          prefix: `${i === 0 ? '' : ','}${JSON.stringify(entry.key)}:`,
        });
      }
    }
  }

  const json = parts.join('');
  if (json.length > maxBytes || Buffer.byteLength(json, 'utf8') > maxBytes) {
    return tooLarge();
  }
  return { ok: true, json };
}

function refusePayload(
  revision: string,
  refusal: {
    code: string;
    category?: string;
    message: string;
    operation?: string;
    refs?: readonly string[];
  },
) {
  return jsonToolResponse({
    ok: false as const,
    status: 'refused' as const,
    revision,
    refusal: {
      code: refusal.code,
      ...(refusal.category !== undefined ? { category: refusal.category } : {}),
      message: refusal.message,
      ...(refusal.operation !== undefined ? { operation: refusal.operation } : {}),
      ...(refusal.refs !== undefined ? { refs: [...refusal.refs] } : {}),
    },
  });
}

export async function handleApplyPlan(args: unknown) {
  // Inspect raw `args.plan` BEFORE Zod parsing so Zod cannot silently strip `"__proto__"`.
  if (args === null || typeof args !== 'object' || Array.isArray(args)) {
    throw new Error('Arguments must be an object.');
  }
  const hasPlan = Object.prototype.hasOwnProperty.call(args, 'plan');
  const rawArgPlan = hasPlan ? (args as Record<string, unknown>).plan : undefined;
  const isObjectPlan = rawArgPlan !== null && typeof rawArgPlan === 'object' && !Array.isArray(rawArgPlan);

  const metaInput: Record<string, unknown> = Object.create(null);
  for (const key of Object.keys(args)) {
    metaInput[key] = key === 'plan'
      ? (isObjectPlan ? true : rawArgPlan)
      : (args as Record<string, unknown>)[key];
  }
  const parsed = ApplyPlanMetaSchema.parse(metaInput);
  const baseRevision = computeSourceDigest(parsed.source);

  // Step 1: refuse stale revisions atomically before parsing or mutating.
  if (baseRevision !== parsed.expectedRevision) {
    return refusePayload(baseRevision, {
      code: 'coral.plan.stale',
      category: 'stale',
      message: 'The diagram source changed since the expected revision; capture a new snapshot before applying a plan.',
    });
  }

  let rawPlan: string;
  if (typeof rawArgPlan === 'string') {
    rawPlan = rawArgPlan;
  } else {
    const serialized = serializeStrictPlanObject(rawArgPlan as object);
    if (!serialized.ok) {
      return refusePayload(baseRevision, {
        code: `coral.plan.decode.${serialized.category}`,
        category: serialized.category,
        message: serialized.message,
      });
    }
    rawPlan = serialized.json;
  }

  // Step 2: bind deterministically to source bytes (plus optional selection/limits).
  const snapshotToken = deriveSnapshotToken(parsed.source, parsed.selection, parsed.limits);
  const captured = capturePlanSnapshot(planEnv, {
    source: parsed.source,
    requestId: 'mcp-apply-plan',
    snapshotToken,
    ...(parsed.selection !== undefined ? { selection: parsed.selection } : {}),
    ...(parsed.limits !== undefined ? { limits: parsed.limits } : {}),
  });
  if (!captured.ok) {
    return refusePayload(baseRevision, captured.refusal);
  }
  const { capture } = captured;

  // Step 3: strictly decode and validate against the captured view and capability.
  let decoded;
  try {
    decoded = decodePlanResponse(rawPlan, capture.view, capture.capability);
  } catch (error) {
    if (error instanceof PlanDecodeError) {
      return refusePayload(capture.revision.sourceDigest, {
        code: `coral.plan.decode.${error.category}`,
        category: error.category,
        message: error.message,
      });
    }
    throw error;
  }

  // Step 4: non-plan responses never execute or mutate source.
  if (decoded.kind !== 'plan') {
    const detail = decoded.kind === 'no_change' ? decoded.message : decoded.question;
    return refusePayload(capture.revision.sourceDigest, {
      code: 'coral.plan.not-a-plan',
      message: `A ${decoded.kind} response never executes: ${detail}`,
    });
  }

  // Step 5: execute with previewGeometry for spatial or explicitly measured plans.
  const hasSpatialOp = decoded.operations.some((op) => op.op.startsWith('layout.'));
  let result;
  if (parsed.measureLayout === true || hasSpatialOp) {
    const direction = parsed.layoutOptions?.direction ?? 'RIGHT';
    const measure = previewGeometry({ direction, svgOptions: {} });
    let shown: Awaited<ReturnType<typeof measure>> | undefined;
    if (capture.graph.interaction) {
      if (parsed.measureLayout === true) {
        return refusePayload(capture.revision.sourceDigest, {
          code: 'coral.plan.spatial.measure',
          message: 'Spatial layout measurement is unavailable for sequence interaction diagrams.',
        });
      }
    } else {
      try {
        const candidate = await measure(capture.graph, capture.source);
        const missing = preorder(capture.graph.nodes).find((node) => {
          const rect = candidate.get(node.id);
          return rect === undefined || ![rect.x, rect.y, rect.width, rect.height].every(Number.isFinite);
        });
        if (missing) {
          if (parsed.measureLayout === true) {
            return refusePayload(capture.revision.sourceDigest, {
              code: 'coral.plan.spatial.measure',
              message: `${missing.id} has no finite measured geometry.`,
            });
          }
        } else {
          shown = candidate;
        }
      } catch (error) {
        if (parsed.measureLayout === true) {
          return refusePayload(capture.revision.sourceDigest, {
            code: 'coral.plan.spatial.measure',
            message: `The diagram could not be measured: ${error instanceof Error ? error.message : String(error)}`,
          });
        }
        // Spatial execution emits deterministic measurement refusals when required.
      }
    }
    result = await executePlanWithGeometry(planEnv, capture, decoded, measure, shown);
  } else {
    result = executePlan(planEnv, capture, decoded);
  }

  if (!result.ok) {
    return refusePayload(capture.revision.sourceDigest, result.refusal);
  }

  // Step 6: emit compiled source, new revision digest, structural diff, and diagnostics.
  const { execution } = result;
  const changes = diffPlanDocuments(
    capture.graph,
    alignConnectors(capture, execution.graph, execution.renumbered, execution.removedEdges),
  );
  return jsonToolResponse({
    ok: true as const,
    status: 'applied' as const,
    changed: execution.changed,
    source: execution.source,
    revision: execution.revision.sourceDigest,
    baseRevision: capture.revision.sourceDigest,
    changes,
    allocations: execution.allocations,
    renumbered: execution.renumbered,
    removedEdges: [...execution.removedEdges],
    moved: execution.moved ?? [],
    anchored: execution.anchored ?? [],
    warnings: execution.layoutDiagnostics ?? [],
  });
}
