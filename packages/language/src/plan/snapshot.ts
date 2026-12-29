/**
 * Source snapshot, revision digest, and capability capture for `@coral-viz/language/plan`.
 */
import { sha256Hex028 } from '../sha256.js';
import type {
  PlanCapability,
  PlanKernelEnv,
  PlanNotationSelector,
  PlanRefusal,
  PlanSourceEdge,
  PlanSourceGraph,
  PlanSourceNode,
} from './env.js';
import { PLAN_IDENTIFIER, PLAN_LIMITS } from './registry.js';
import { toAuthoredRelationType } from './sourceOwnedEdits.js';

export type { PlanRefusal } from './env.js';

export interface SnapshotEndpoint { node: string; port?: string }
export interface SnapshotPort { id: string; direction: 'in' | 'out' | 'inout'; maxConnections?: number }
export interface SnapshotNode {
  ref: string; sourceId: string; type: string; label?: string; parent: string | null; ports?: SnapshotPort[];
}
/** An endpoint outside a partial view: identity only; its parent and ports are not shown. */
export interface SnapshotStub { ref: string; sourceId: string; type: string; label?: string; stub: true }
export interface SnapshotRelation {
  ref: string; type: string; first: SnapshotEndpoint; second: SnapshotEndpoint; direction: string; label?: string;
}
export type Coverage = 'complete' | 'partial';
export interface PlanSnapshot {
  snapshot: string;
  profile: string;
  capabilities: string;
  coverage: { nodes: Coverage; relations: Coverage; hierarchy: Coverage; details: 'complete' | 'selected-and-neighbors' };
  /** Present only on partial views: omission never means absence. */
  totals?: { nodes: number; relations: number };
  selected: string[];
  nodes: (SnapshotNode | SnapshotStub)[];
  relations: SnapshotRelation[];
}

/** The shape the frozen on-device contract renders: complete coverage, ports as IDs only. */
export interface CompactSnapshot extends Omit<PlanSnapshot, 'nodes' | 'totals' | 'selected'> {
  selected?: string[];
  comment?: string;
  nodes: (Omit<SnapshotNode, 'ports'> & { ports?: { id: string }[] })[];
}

export type EntityKind = 'node' | 'relation';
export interface EntityId { kind: EntityKind; id: string }

export interface PlanRevisionToken {
  /** Synchronous content digest (`sha256-<hex>`) over exact UTF-8 source bytes. */
  readonly sourceDigest: string;
  /** Optional editor monotonic document revision. */
  readonly sourceRevision?: number;
  /** Optional editor canvas geometry revision. */
  readonly geometryRevision?: number;
}

/** Synchronous SHA-256 (`sha256-<hex>`) over exact UTF-8 source bytes. */
export function computeSourceDigest(source: string): string {
  return `sha256-${sha256Hex028(source)}`;
}

export interface PlanCapture {
  readonly token: string;
  readonly requestId: string;
  readonly source: string;
  readonly revision: PlanRevisionToken;
  readonly capability: PlanCapability;
  /** The complete accepted successor projection; the executor works on this, never the view. */
  readonly graph: PlanSourceGraph;
  readonly entities: ReadonlyMap<string, EntityId>;
  /** Selected refs, in view order. */
  readonly selection: readonly string[];
  /** Focused node IDs of a partial view. */
  readonly focus?: ReadonlySet<string>;
  readonly contextRounds: number;
  readonly view: PlanSnapshot;
}

export type CaptureResult = { ok: true; capture: PlanCapture } | { ok: false; refusal: PlanRefusal };

export interface CaptureInput {
  source: string;
  sourceRevision?: number;
  geometryRevision?: number;
  requestId: string;
  /** Optional explicit snapshot token binding for stateless callers (e.g. MCP `coral_apply_plan`). */
  snapshotToken?: string;
  /** Selected nodes and connectors; a node and a connector may share an ID. */
  selection?: readonly EntityId[];
  limits?: { nodes: number; relations: number };
}

const refuse = (code: string, message: string): CaptureResult => ({ ok: false, refusal: { code, message } });

const MAX_ISSUED_TOKENS = 4_096;
/** Recent tokens minted by this session, capped to avoid unbounded growth in long-lived servers. */
const issuedTokens = new Set<string>();

/** A fresh `s` + 7 hex token, random and never reissued within the active window. */
function mintSnapshotToken(): string {
  const cryptoApi = (globalThis as { crypto?: { getRandomValues(array: Uint8Array): Uint8Array } }).crypto;
  if (!cryptoApi?.getRandomValues) {
    throw new Error('coral.plan.snapshot.invalid: crypto.getRandomValues is unavailable in this runtime.');
  }
  for (;;) {
    const bytes = cryptoApi.getRandomValues(new Uint8Array(4));
    const token = `s${Array.from(bytes, (byte: number) => byte.toString(16).padStart(2, '0')).join('').slice(0, 7)}`;
    if (!issuedTokens.has(token)) {
      if (issuedTokens.size >= MAX_ISSUED_TOKENS) {
        const oldest = issuedTokens.values().next().value;
        if (oldest !== undefined) issuedTokens.delete(oldest);
      }
      issuedTokens.add(token);
      return token;
    }
  }
}

export function preorder<T extends { children?: T[] }>(nodes: readonly T[]): T[] {
  return nodes.flatMap(node => [node, ...preorder(node.children ?? [])]);
}

function notationSelectorFor(graph: PlanSourceGraph): PlanNotationSelector {
  if (graph.catalog.id) return graph.catalog.id;
  return graph.profile.kind ? { id: graph.profile.id, kind: graph.profile.kind } : graph.profile.id;
}

/**
 * Capture one request's authority and build its view. Refuses an invalid,
 * unprojectable or non-exportable source, and a notation/edition without a capability.
 */
export function capturePlanSnapshot(env: PlanKernelEnv, input: CaptureInput): CaptureResult {
  if (input.snapshotToken !== undefined && !PLAN_IDENTIFIER.test(input.snapshotToken)) {
    return refuse('coral.plan.snapshot.invalid', 'Snapshot token must be a valid plan identifier.');
  }
  const parsed = env.runtime.parseDocument(input.source);
  const projected = env.runtime.projectSource(parsed);
  const graph = projected.graph;
  if (!graph || projected.diagnostics.length) {
    const [first] = projected.diagnostics;
    return refuse('coral.plan.snapshot.invalid', first ? `${first.code}: ${first.message}` : 'The source has no complete semantic projection.');
  }
  const edition = parsed.header.header?.effectiveCoralVersion ?? parsed.header.effectiveCoralVersion;
  const capability = env.validator.resolveCapability(notationSelectorFor(graph), edition);
  if (!capability) {
    const label = graph.catalog.id || graph.profile.id;
    return refuse('coral.plan.snapshot.profile', `AI editing does not support the ${label} profile.`);
  }
  const portRefusal = env.validator.checkPorts(input.source, graph);
  if (portRefusal) return refuse('coral.plan.snapshot.invalid', `${portRefusal.code}: ${portRefusal.message}`);
  const exportRefusal = env.validator.checkExportGate(input.source, graph);
  if (exportRefusal) return refuse('coral.plan.snapshot.invalid', `${exportRefusal.code}: ${exportRefusal.message}`);
  const entities = new Map<string, EntityId>();
  preorder(graph.nodes).forEach((node, k) => entities.set(`n${k + 1}`, { kind: 'node', id: node.id }));
  graph.edges.forEach((edge, k) => entities.set(`e${k + 1}`, { kind: 'relation', id: edge.id }));
  const chosen = new Set((input.selection ?? []).map(({ kind, id }) => `${kind}:${id}`));
  const selection = [...entities].filter(([, { kind, id }]) => chosen.has(`${kind}:${id}`)).map(([ref]) => ref);
  const revision: PlanRevisionToken = {
    sourceDigest: computeSourceDigest(input.source),
    ...(input.sourceRevision !== undefined ? { sourceRevision: input.sourceRevision } : {}),
    ...(input.geometryRevision !== undefined ? { geometryRevision: input.geometryRevision } : {}),
  };
  const capture: CaptureBase = {
    token: input.snapshotToken ?? mintSnapshotToken(),
    requestId: input.requestId,
    source: input.source,
    revision,
    capability,
    graph,
    entities,
    selection,
    contextRounds: 0,
  };
  const limits = input.limits ?? { nodes: PLAN_LIMITS.snapshotNodes, relations: PLAN_LIMITS.snapshotRelations };
  if (entities.size - graph.edges.length <= limits.nodes && graph.edges.length <= limits.relations) {
    return { ok: true, capture: { ...capture, view: buildView(env, capture, capability.id, capability.defaultRelationType) } };
  }
  const focus = focusOf(capture, selection, new Set());
  if (!focus.size) return refuse('coral.plan.snapshot.too-large', 'The diagram is too large to describe whole. Select the part to edit.');
  return partial(env, capture, focus, limits, capability.id, capability.defaultRelationType);
}

type CaptureBase = Omit<PlanCapture, 'view'>;

/** Nodes to describe in full: listed nodes, and both endpoints of listed relations. */
function focusOf(capture: CaptureBase, refs: readonly string[], prior: ReadonlySet<string>): Set<string> {
  const focus = new Set(prior);
  for (const ref of refs) {
    const entity = capture.entities.get(ref)!;
    const edge = entity.kind === 'relation' ? capture.graph.edges.find(item => item.id === entity.id)! : undefined;
    for (const id of edge ? [edge.first.node, edge.second.node] : [entity.id]) focus.add(id);
  }
  return focus;
}

function partial(
  env: PlanKernelEnv,
  capture: CaptureBase,
  focus: Set<string>,
  limits: { nodes: number; relations: number },
  capabilityId: string,
  defaultRelationType: string,
): CaptureResult {
  const view = buildView(env, { ...capture, focus }, capabilityId, defaultRelationType);
  if (view.nodes.length > limits.nodes || view.relations.length > limits.relations) {
    return refuse('coral.plan.snapshot.too-large', 'The selected part of the diagram is too large to describe. Select fewer items.');
  }
  return { ok: true, capture: { ...capture, focus, view } };
}

function buildView(env: PlanKernelEnv, capture: CaptureBase, capabilityId: string, defaultRelationType: string): PlanSnapshot {
  const { graph, focus } = capture;
  const refOf = new Map<string, string>();
  for (const [ref, entity] of capture.entities) refOf.set(`${entity.kind}:${entity.id}`, ref);
  const nodeRef = (id: string) => refOf.get(`node:${id}`)!;
  const all = preorder<PlanSourceNode>(graph.nodes);
  const byId = new Map(all.map(node => [node.id, node]));
  const interpretations = env.validator.resolveNodePorts(graph);
  const ancestors = (id: string): string[] => {
    const parent = byId.get(id)?.parent;
    return parent ? [parent, ...ancestors(parent)] : [];
  };
  const included = focus ? new Set([...focus].flatMap(id => [id, ...ancestors(id)])) : undefined;
  const edges = focus ? graph.edges.filter(edge => focus.has(edge.first.node) || focus.has(edge.second.node)) : graph.edges;
  const stubs = new Set(edges.flatMap(edge => [edge.first.node, edge.second.node]).filter(id => included && !included.has(id)));
  const label = (item: { label?: string }) => (item.label !== undefined ? { label: item.label } : {});
  const nodes = all.filter(node => !included || included.has(node.id) || stubs.has(node.id)).map((node): SnapshotNode | SnapshotStub => {
    const base = { ref: nodeRef(node.id), sourceId: node.id, type: node.type, ...label(node) };
    if (stubs.has(node.id)) return { ...base, stub: true };
    const ports = (interpretations.get(node.id)?.semanticPorts ?? []).map(({ id, direction, maxConnections }) =>
      ({ id, direction, ...(maxConnections !== undefined ? { maxConnections } : {}) }));
    return { ...base, parent: node.parent ? nodeRef(node.parent) : null, ...(ports.length ? { ports } : {}) };
  });
  const endpoint = (end: PlanSourceEdge['first']): SnapshotEndpoint => ({ node: nodeRef(end.node), ...(end.port ? { port: end.port } : {}) });
  const coverage: Coverage = focus ? 'partial' : 'complete';
  const notationId = graph.catalog.id
    || (graph.profile.kind ? `${graph.profile.id}-${graph.profile.kind}` : graph.profile.id);
  return {
    snapshot: capture.token,
    profile: graph.profile.id,
    capabilities: capabilityId,
    coverage: { nodes: coverage, relations: coverage, hierarchy: coverage, details: focus ? 'selected-and-neighbors' : 'complete' },
    ...(focus ? { totals: { nodes: all.length, relations: graph.edges.length } } : {}),
    selected: [...capture.selection],
    nodes,
    relations: edges.map(edge => ({
      ref: refOf.get(`relation:${edge.id}`)!,
      type: edge.type !== undefined ? toAuthoredRelationType(notationId, edge.type) : defaultRelationType,
      first: endpoint(edge.first),
      second: endpoint(edge.second),
      direction: edge.direction,
      ...label(edge),
    })),
  };
}

/**
 * Read-only context expansion within the same snapshot, at most
 * PLAN_LIMITS.contextRounds rounds whatever the coverage.
 */
export function expandPlanContext(
  env: PlanKernelEnv,
  capture: PlanCapture,
  refs: readonly string[],
  limits: { nodes: number; relations: number } = { nodes: PLAN_LIMITS.snapshotNodes, relations: PLAN_LIMITS.snapshotRelations },
): CaptureResult {
  if (capture.contextRounds >= PLAN_LIMITS.contextRounds) {
    return refuse('coral.plan.context.rounds', 'More context was requested than this exchange allows. Narrow the request.');
  }
  const unknown = refs.find(ref => !capture.entities.has(ref));
  if (unknown !== undefined) return refuse('coral.plan.context.unknown', `${unknown} is not in this snapshot.`);
  const contextRounds = capture.contextRounds + 1;
  if (!capture.focus) return { ok: true, capture: { ...capture, contextRounds } };
  return partial(
    env,
    { ...capture, contextRounds },
    focusOf(capture, refs, capture.focus),
    limits,
    capture.capability.id,
    capture.capability.defaultRelationType,
  );
}

/** Refs the view shows only as endpoint stubs; no operation may write them. */
export function stubRefs(capture: PlanCapture): Set<string> {
  return new Set(capture.view.nodes.filter(node => 'stub' in node).map(node => node.ref));
}

/** A capture is current only for the exact source digest/bytes and optional editor revisions it captured. */
export function planCaptureIsCurrent(
  capture: PlanCapture,
  current:
    | { source: string; sourceRevision?: number; geometryRevision?: number }
    | { sourceDigest: string; sourceRevision?: number; geometryRevision?: number },
): boolean {
  const sourceMatches = 'sourceDigest' in current
    ? current.sourceDigest === capture.revision.sourceDigest
    : current.source === capture.source;
  return sourceMatches
    && current.sourceRevision === capture.revision.sourceRevision
    && current.geometryRevision === capture.revision.geometryRevision;
}
