import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { HEADER_MANIFEST_028, parseDocument028, sha256Hex028, type HeaderRuntime028 } from '../../src/index.js';
import {
  FLOWCHART_PLAN_V1,
  PLAN_CAPABILITIES,
  PLAN_LIMITS,
  PLAN_PROTOCOL,
  alignConnectors,
  appendSourceOwnedEdge,
  appendSourceOwnedNode,
  assertOwnedSpanPreserved,
  canonicalJson,
  capturePlanSnapshot,
  compilePass,
  computeSourceDigest,
  computeSpatialPositions,
  declarationSpan,
  decodePlanResponse,
  deleteSourceOwnedEdges,
  deleteSourceOwnedGroup,
  deleteSourceOwnedLeafNode,
  describePlanContract,
  diffPlanDocuments,
  editSourceOwnedNodeLabel,
  executePlan,
  executePlanWithGeometry,
  expandPlanContext,
  hasLineCommentOutsideQuotes,
  newlineOf,
  planCaptureIsCurrent,
  planResponseJsonSchema,
  setSourceOwnedNodePosition,
  type PlanCapability,
  type PlanKernelEnv,
  type PlanNodePortResolution,
  type PlanParsedDocument,
  type PlanSourceEdge,
  type PlanSourceGraph,
  type PlanSourceNode,
} from '../../src/plan/index.js';

function projectMockNode(node: {
  id: string;
  type: string;
  label?: string;
  parent?: string;
  position?: { x: number; y: number };
  pinned?: boolean;
  children?: readonly unknown[];
}): PlanSourceNode {
  const out: PlanSourceNode = {
    id: node.id,
    type: node.type,
    ...(node.label !== undefined ? { label: node.label } : {}),
    ...(node.parent !== undefined ? { parent: node.parent } : {}),
    ...(node.position !== undefined ? { position: { ...node.position } } : {}),
    ...(node.pinned !== undefined ? { pinned: node.pinned } : {}),
  };
  if (node.children?.length) {
    out.children = node.children.map((child) =>
      projectMockNode(child as Parameters<typeof projectMockNode>[0]),
    );
  }
  return out;
}

const MOCK_HEADER_RUNTIME: HeaderRuntime028 = {
  manifest: HEADER_MANIFEST_028,
  currentVersion: '0.2.8',
  trustedDigests: {},
};

function projectMockGraph(source: string): { graph?: PlanSourceGraph; diagnostics: readonly { code: string; message: string }[] } {
  const doc = parseDocument028(source, MOCK_HEADER_RUNTIME);
  if (doc.syntax.diagnostics.some((d) => d.severity === 'error')) {
    return {
      diagnostics: doc.syntax.diagnostics.map((d) => ({ code: d.code, message: d.message })),
    };
  }
  const syntaxGraph = doc.syntax.graph;
  const profileId = doc.header.header?.diagramType ?? /^@diagram\s+(\S+)/m.exec(source)?.[1] ?? 'flowchart';
  const nodes = syntaxGraph.nodes.map((node) => projectMockNode(node));
  const edges: PlanSourceEdge[] = syntaxGraph.edges.map((edge) => ({
    id: edge.id,
    ...(edge.type !== undefined ? { type: edge.type } : {}),
    ...(edge.label !== undefined ? { label: edge.label } : {}),
    first: { node: edge.source, ...(edge.sourcePort ? { port: edge.sourcePort } : {}) },
    second: { node: edge.target, ...(edge.targetPort ? { port: edge.targetPort } : {}) },
    direction: 'first-to-second',
    proximityHint: 1,
    secondEnd: { marker: { kind: 'arrow', fill: 'open' } },
  }));
  return {
    graph: {
      version: '4.0.0',
      id: syntaxGraph.id,
      profile: { id: profileId, version: '1.0.0' },
      catalog: { id: profileId, version: '1.0.0', digest: 'sha256-mock' },
      conformanceLevel: 'typical',
      nodes,
      edges,
    },
    diagnostics: [],
  };
}

const ARCH_CAPABILITY: PlanCapability = {
  id: 'architecture-plan-v1',
  version: 1,
  profile: 'architecture',
  edition: '0.2.21',
  operations: [
    'node.add',
    'entity.label.set',
    'entity.label.unset',
    'edge.add',
    'edge.remove',
    'node.remove',
    'layout.relative',
    'layout.arrange',
    'layout.boundary',
  ],
  nodeTypes: {
    service: 'a software service',
    database: 'a data store',
    group: 'a container for nodes',
  },
  containers: ['group'],
  relationTypes: {
    sync: 'synchronous call',
    async: 'asynchronous message',
  },
  defaultRelationType: 'sync',
  edgeDirections: ['first-to-second'],
  symbols: [],
  unsupported: ['reparenting a node'],
};

function createMockEnv(overrides?: Partial<PlanKernelEnv['validator']>): PlanKernelEnv {
  const sources = new WeakMap<PlanParsedDocument, string>();
  return {
    runtime: {
      parseDocument: (source) => {
        const doc = parseDocument028(source, MOCK_HEADER_RUNTIME) as unknown as PlanParsedDocument;
        sources.set(doc, source);
        return doc;
      },
      projectSource: (sourceOrDoc) => {
        if (typeof sourceOrDoc === 'string') return projectMockGraph(sourceOrDoc);
        return projectMockGraph(sources.get(sourceOrDoc) ?? sourceOrDoc.header.body);
      },
    },
    validator: {
      resolveCapability: (selector) => {
        const id = typeof selector === 'string' ? selector : selector.id;
        if (id === 'flowchart') return FLOWCHART_PLAN_V1;
        if (id === 'architecture') return ARCH_CAPABILITY;
        return undefined;
      },
      resolveNodePorts: (graph) => {
        const map = new Map<string, PlanNodePortResolution>();
        const walk = (nodes: readonly PlanSourceNode[]) => {
          for (const node of nodes) {
            map.set(node.id, { semanticPorts: node.semanticPorts ?? [], diagnostics: [] });
            if (node.children) walk(node.children);
          }
        };
        walk(graph.nodes);
        return map;
      },
      checkPorts: () => undefined,
      checkExportGate: () => undefined,
      isContainer: (node) => node.type === 'group' || Boolean(node.children?.length),
      ...overrides,
    },
  };
}

describe('@coral-viz/language/plan standalone kernel', () => {
  it('computes synchronous SHA-256 digests matching node:crypto', () => {
    for (const sample of ['', 'abc', '@diagram flowchart\na process as "Café ☕"\n', 'x'.repeat(200)]) {
      const expected = createHash('sha256').update(sample, 'utf8').digest('hex');
      expect(sha256Hex028(sample)).toBe(expected);
      expect(computeSourceDigest(sample)).toBe(`sha256-${expected}`);
    }
  });

  it('keeps FLOWCHART_PLAN_V1 frozen and derives schema/description from either ID or capability', () => {
    expect(Object.isFrozen(FLOWCHART_PLAN_V1)).toBe(true);
    expect(PLAN_CAPABILITIES['flowchart-plan-v1']).toBe(FLOWCHART_PLAN_V1);
    expect(FLOWCHART_PLAN_V1.operations).toHaveLength(9);
    expect(PLAN_PROTOCOL).toBe('coral-plan/1');
    expect(PLAN_LIMITS.operations).toBe(32);
    expect(planResponseJsonSchema('flowchart-plan-v1')).toEqual(planResponseJsonSchema(FLOWCHART_PLAN_V1));
    expect(describePlanContract('flowchart-plan-v1')).toBe(describePlanContract(FLOWCHART_PLAN_V1));
    expect(planResponseJsonSchema(ARCH_CAPABILITY)).toMatchObject({
      title: 'coral-plan/1 response for architecture-plan-v1',
    });
    expect(describePlanContract(ARCH_CAPABILITY)).toContain('service (a software service)');
  });

  it('captures snapshots, supports explicit token binding, expands context, and checks revisions by digest', () => {
    const env = createMockEnv();
    const source = '@diagram flowchart\na process as "A"\nb process as "B"\na -> b\n';
    const captured = capturePlanSnapshot(env, {
      source,
      requestId: 'req-1',
      snapshotToken: 's0123456',
    });
    expect(captured.ok).toBe(true);
    if (!captured.ok) return;
    expect(captured.capture.token).toBe('s0123456');
    expect(captured.capture.revision.sourceDigest).toBe(computeSourceDigest(source));
    expect(captured.capture.revision.sourceRevision).toBeUndefined();
    expect(captured.capture.revision.geometryRevision).toBeUndefined();
    expect(planCaptureIsCurrent(captured.capture, { source })).toBe(true);
    expect(planCaptureIsCurrent(captured.capture, { sourceDigest: computeSourceDigest(source) })).toBe(true);
    expect(planCaptureIsCurrent(captured.capture, { sourceDigest: 'sha256-0000' })).toBe(false);
    expect(planCaptureIsCurrent(captured.capture, { source, sourceRevision: 1 })).toBe(false);

    const expanded = expandPlanContext(env, captured.capture, ['n1']);
    expect(expanded.ok).toBe(true);
    if (expanded.ok) expect(expanded.capture.contextRounds).toBe(1);
  });

  it('decodes and executes a non-flowchart plan using an injected capability and mock env', () => {
    const env = createMockEnv();
    const source = '@diagram architecture\napi service as "API"\n';
    const captured = capturePlanSnapshot(env, { source, requestId: 'arch-1' });
    expect(captured.ok).toBe(true);
    if (!captured.ok) return;

    const raw = JSON.stringify({
      protocol: 'coral-plan/1',
      snapshot: captured.capture.token,
      kind: 'plan',
      operations: [
        { id: 'o1', op: 'node.add', as: 'db', parent: null, type: 'database', label: 'Orders DB' },
        { id: 'o2', op: 'entity.label.set', target: { existing: 'n1' }, value: 'Gateway' },
      ],
    });
    const decoded = decodePlanResponse(raw, captured.capture.view, captured.capture.capability);
    const executed = executePlan(env, captured.capture, decoded);
    expect(executed.ok).toBe(true);
    if (!executed.ok) return;
    expect(executed.execution.source).toContain('api service as "Gateway"');
    expect(executed.execution.source).toContain('ordersDb database as "Orders DB"');
    expect(executed.execution.revision.sourceDigest).toBe(computeSourceDigest(executed.execution.source));

    const changes = diffPlanDocuments(
      captured.capture.graph,
      alignConnectors(captured.capture, executed.execution.graph, executed.execution.renumbered, executed.execution.removedEdges),
    );
    expect(changes).toEqual(expect.arrayContaining([
      expect.objectContaining({ change: 'changed', kind: 'node', id: 'api', label: 'Gateway' }),
      expect.objectContaining({ change: 'added', kind: 'node', id: 'ordersDb', type: 'database', label: 'Orders DB' }),
    ]));
  });

  it('enforces declarationSpan and assertOwnedSpanPreserved guards', () => {
    const env = createMockEnv();
    const source = '// keep\r\n@diagram flowchart\r\na process as "A"\r\nb process\r\n';
    const span = declarationSpan(env, source, { kind: 'node', id: 'a', block: false });
    expect(span).toBeDefined();
    expect(source.slice(span!.start, span!.end)).toBe('a process as "A"\r\n');

    expect(() => assertOwnedSpanPreserved(source, source.replace('"A"', '"B"'), span, 'o1')).not.toThrow();
    expect(() => assertOwnedSpanPreserved(source, source.replace('// keep', '// changed'), span, 'o1')).toThrow(
      expect.objectContaining({ refusal: expect.objectContaining({ code: 'coral.plan.preservation', operation: 'o1' }) }),
    );

    const captured = capturePlanSnapshot(env, { source, requestId: 'g1' });
    if (!captured.ok) throw new Error(captured.refusal.message);
    const edited = compilePass(env, source, [
      { op: { id: 'o1', op: 'entity.label.set' }, owns: { kind: 'node', id: 'a', block: false },
        write: (draft) => editSourceOwnedNodeLabel(env, draft, 'a', 'B') },
    ]);
    expect(edited).toContain('a process as "B"\r\n');
    expect(newlineOf(source)).toBe('\r\n');
    expect(hasLineCommentOutsideQuotes('a process as "http://x"')).toBe(false);
    expect(hasLineCommentOutsideQuotes('a process // note')).toBe(true);
    expect(canonicalJson({ b: 1, a: undefined, c: 2 })).toBe('{"b":1,"c":2}');
  });

  it('supports pure source-owned node/edge/group/position splices parameterized by env', () => {
    const env = createMockEnv();
    let source = '@diagram flowchart\ng group {\n  a process as "A"\n}\nb process as "B"\n';
    source = appendSourceOwnedNode(env, source, { id: 'c', type: 'process', label: 'C' });
    source = appendSourceOwnedEdge(env, source, { sourceId: 'b', targetId: 'c', label: 'go' });
    source = setSourceOwnedNodePosition(env, source, 'b', { x: 100, y: 50 }, { pinned: true });
    expect(source).toContain('b process as "B" @ (100, 50) pinned');
    expect(source).toContain('b -> c as "go"');
    source = deleteSourceOwnedEdges(env, source, ['edge-1']);
    source = deleteSourceOwnedLeafNode(env, source, 'c');
    source = deleteSourceOwnedGroup(env, source, 'g');
    expect(source).not.toContain('g group');
    expect(source).toContain('b process as "B" @ (100, 50) pinned');
  });

  it('runs computeSpatialPositions and executePlanWithGeometry with zero render deps', async () => {
    const spatial = computeSpatialPositions({
      version: 1,
      graphId: 'd',
      graphVersion: '4.0.0',
      classification: 'spatial-only',
      operation: { kind: 'relative', subjectIds: ['b'], relation: 'below', targetId: 'a' },
      snapshot: [
        { id: 'a', type: 'process', childIds: [], pinned: true, canonicalPosition: { x: 10, y: 20 }, origin: [0, 0], bounds: { x: 10, y: 20, width: 100, height: 40 } },
        { id: 'b', type: 'process', childIds: [], pinned: false, canonicalPosition: { x: 200, y: 20 }, origin: [0, 0], bounds: { x: 200, y: 20, width: 80, height: 40 } },
      ],
      gap: 32,
      tolerance: 0.5,
      pinPolicy: 'direct-move-preserves-pin-arrangement-pins-anchor',
      positionDependencies: [],
      baselineEdges: [],
    });
    expect(spatial.success).toBe(true);
    if (spatial.success) {
      expect(spatial.positions).toEqual([{ id: 'b', position: { x: 20, y: 92 } }]);
    }

    const env = createMockEnv();
    const source = '@diagram flowchart\na process as "A" @ (10, 20) pinned\nb process as "B"\n';
    const captured = capturePlanSnapshot(env, { source, requestId: 'sp1' });
    if (!captured.ok) throw new Error(captured.refusal.message);
    const plan = decodePlanResponse(JSON.stringify({
      protocol: 'coral-plan/1',
      snapshot: captured.capture.token,
      kind: 'plan',
      operations: [{ id: 'o1', op: 'layout.relative', subject: { existing: 'n2' }, target: { existing: 'n1' }, relation: 'below', spacing: 'normal' }],
    }), captured.capture.view);
    const measure = async (graph: PlanSourceGraph) => {
      const map = new Map<string, { x: number; y: number; width: number; height: number }>();
      for (const node of graph.nodes) {
        if (node.id === 'a') map.set('a', { x: 10, y: 20, width: 100, height: 40 });
        if (node.id === 'b') {
          map.set('b', node.position
            ? { x: node.position.x, y: node.position.y, width: 80, height: 40 }
            : { x: 200, y: 20, width: 80, height: 40 });
        }
      }
      return map;
    };
    const executed = await executePlanWithGeometry(env, captured.capture, plan, measure);
    expect(executed.ok).toBe(true);
    if (executed.ok) {
      expect(executed.execution.source).toContain('b process as "B" @ (20, 92)');
    }
  });
});
