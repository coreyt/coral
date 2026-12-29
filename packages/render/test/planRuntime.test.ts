import { describe, expect, it } from 'vitest';
import { CAMEL_RELATION_MAP_0214, HEADER_MANIFEST_028 } from '@coral-viz/language';
import {
  FLOWCHART_PLAN_V1,
  alignConnectors,
  appendSourceOwnedEdge,
  capturePlanSnapshot,
  computeSourceDigest,
  decodePlanResponse,
  describePlanContract,
  diffPlanDocuments,
  executePlan,
  executePlanWithGeometry,
  planCaptureIsCurrent,
  planResponseJsonSchema,
} from '@coral-viz/language/plan';
import {
  checkInstalledDocumentConformance028,
  getNotationVocabulary,
  notationRegistry,
  parseInstalledDocument028,
} from '../src/index.js';
import { buildNotationCapability, createInstalledPlanRuntime, previewGeometry } from '../src/planRuntime.js';

const HUMAN_PINNED_FLOWCHART = [
  '// Order approval workflow — maintained by platform & ops',
  '@diagram flowchart',
  '@coralVersion "0.2.21"',
  '',
  '// Human-pinned primary backbone',
  'intake terminal as "Intake" @ (40, 80) pinned // entry point',
  'triage decision as "Valid?" @ (260, 80) pinned',
  'fulfill process as "Fulfill order" @ (520, 80) pinned',
  '',
  '// Exception & archival sink',
  'archive terminal as "Archive" @ (520, 260) pinned',
  '',
  'intakeToTriage = intake -> triage',
  'triageToFulfill = triage:yes -> fulfill as "approved"',
  'triageToArchive = triage:no -> archive as "rejected"',
  '',
  '// Authored route keeping rejection leg clear of fulfillment',
  'route edge triageToArchive {',
  '  drop = waypoint at (320, 260)',
  '}',
  '',
].join('\n');

const ARCH_FIXTURE = [
  '// Platform architecture',
  '@diagram architecture',
  '@coralVersion "0.2.21"',
  '',
  'edge systemBoundary as "Edge" {',
  '  gateway service as "Gateway" @ (40, 60) pinned',
  '}',
  'orders database as "Orders DB" @ (360, 60) pinned',
  'edge.gateway -> orders [writes] as "persists"',
  '',
].join('\n');

const EDITIONS = ['0.2.8', '0.2.9', '0.2.14', '0.2.17', '0.2.21'] as const;

describe('@coral-viz/render/plan-runtime', () => {
  it('builds edition-gated capabilities across the full 13-notation x 5-edition matrix', () => {
    const all = notationRegistry.getAll();
    expect(all).toHaveLength(13);
    for (const notation of all) {
      for (const edition of EDITIONS) {
        const cap = buildNotationCapability(notation.id, { edition });
        const manifestEntry = HEADER_MANIFEST_028[edition]?.[notation.id];
        const vocab = getNotationVocabulary(notation.id, edition);
        const expectedAvailable = Boolean(
          manifestEntry
          && manifestEntry.enabled !== false
          && vocab
          && vocab.nodeTypes.length > 0
          && vocab.relations.length > 0,
        );
        if (!expectedAvailable) {
          expect(cap, `${notation.id}@${edition}`).toBeUndefined();
          continue;
        }
        expect(cap, `${notation.id}@${edition}`).toBeDefined();
        expect(cap!.id).toBe(`${notation.id}-plan-v1`);
        expect(cap!.edition).toBe(edition);
        expect(cap!.symbols).toEqual([]);
        const nodeKeys = Object.keys(cap!.nodeTypes);
        for (const container of cap!.containers) {
          expect(nodeKeys, `${notation.id}@${edition} container ${container}`).toContain(container);
        }
        expect(Object.keys(cap!.relationTypes).sort()).toEqual([...vocab!.relations].sort());
        const camelMap = CAMEL_RELATION_MAP_0214[notation.id];
        const mappedDefault = notation.defaultEdgeStyle && camelMap
          ? (Object.entries(camelMap).find(([, h]) => h === notation.defaultEdgeStyle)?.[0] ?? notation.defaultEdgeStyle)
          : notation.defaultEdgeStyle;
        if (mappedDefault && vocab!.relations.includes(mappedDefault)) {
          expect(cap!.defaultRelationType, `${notation.id}@${edition}`).toBe(mappedDefault);
        } else {
          expect(cap!.defaultRelationType, `${notation.id}@${edition}`).toBe(vocab!.relations[0]);
        }
        expect(cap!.edgeDirections.length).toBeGreaterThan(0);
        expect(planResponseJsonSchema(cap!)).toMatchObject({ title: `coral-plan/1 response for ${notation.id}-plan-v1` });
        expect(describePlanContract(cap!)).toContain('Operations');
      }
    }
    expect(buildNotationCapability('flowchart', { edition: '9.9.9' })).toBeUndefined();
  });

  it('disambiguates uml-class and uml-sequence via PlanNotationSelector and rejects invalid kinds', () => {
    const umlClassById = buildNotationCapability('uml-class', { edition: '0.2.21' });
    const umlClassByProfile = buildNotationCapability({ id: 'uml', kind: 'class' }, { edition: '0.2.21' });
    const umlSeqById = buildNotationCapability('uml-sequence', { edition: '0.2.21' });
    const umlSeqByProfile = buildNotationCapability({ id: 'uml', kind: 'sequence' }, { edition: '0.2.21' });
    expect(umlClassByProfile).toEqual(umlClassById);
    expect(umlSeqByProfile).toEqual(umlSeqById);
    expect(umlClassById?.nodeTypes).toHaveProperty('class');
    expect(umlClassById?.nodeTypes).toHaveProperty('note');
    expect(umlSeqById?.nodeTypes).toHaveProperty('participant');
    expect(umlSeqById?.nodeTypes).toHaveProperty('actor');
    expect(umlSeqById?.operations).toEqual(['entity.label.set']);
    expect(buildNotationCapability({ id: 'uml' }, { edition: '0.2.21' })).toBeUndefined();
    expect(buildNotationCapability({ id: 'flowchart', kind: 'bogus' }, { edition: '0.2.21' })).toBeUndefined();
    expect(buildNotationCapability('does-not-exist', { edition: '0.2.21' })).toBeUndefined();
  });

  it('returns frozen FLOWCHART_PLAN_V1 when frozenFlowchart is enabled and gates edition vocabularies', () => {
    expect(buildNotationCapability('flowchart', { frozenFlowchart: true })).toBe(FLOWCHART_PLAN_V1);
    expect(buildNotationCapability('flowchart', { edition: '0.2.21', frozenFlowchart: true })).toBe(FLOWCHART_PLAN_V1);
    expect(buildNotationCapability('uml-state', { edition: '0.2.8' })).toBeUndefined();
    expect(buildNotationCapability('uml-state', { edition: '0.2.14' })).toBeUndefined();
    expect(buildNotationCapability('uml-state', { edition: '0.2.17' })?.nodeTypes).toHaveProperty('composite');
    expect(buildNotationCapability('uml-state', { edition: '0.2.21' })?.nodeTypes).not.toHaveProperty('region');
    expect(buildNotationCapability('uml-state', { edition: '0.2.21' })?.containers).not.toContain('region');
    expect(buildNotationCapability('infrastructure', { edition: '0.2.8' })).toBeUndefined();
    expect(buildNotationCapability('infrastructure', { edition: '0.2.14' })?.containers).toEqual(
      expect.arrayContaining(['vpc', 'namespace', 'resourceGroup', 'group']),
    );
    expect(buildNotationCapability('erd', { edition: '0.2.8' })).toBeUndefined();
    expect(buildNotationCapability('erd', { edition: '0.2.9' })).toBeUndefined();
    expect(buildNotationCapability('erd', { edition: '0.2.14' })?.nodeTypes).toHaveProperty('weakEntity');
    expect(buildNotationCapability('erd', { edition: '0.2.14' })?.nodeTypes).not.toHaveProperty('attribute');
    expect(buildNotationCapability('code', { edition: '0.2.14' })?.defaultRelationType).toBe('uses');
    expect(buildNotationCapability('architecture', { edition: '0.2.8' })?.containers).toEqual(['group']);
    expect(buildNotationCapability('architecture', { edition: '0.2.8' })?.nodeTypes).toHaveProperty('group');
    expect(buildNotationCapability('architecture', { edition: '0.2.8' })?.relationTypes).not.toHaveProperty('uses');
    expect(buildNotationCapability('architecture', { edition: '0.2.14' })?.containers).toContain('systemBoundary');
    expect(buildNotationCapability('uml-sequence', { edition: '0.2.14' })?.relationTypes).not.toHaveProperty('lost');
    expect(buildNotationCapability('uml-sequence', { edition: '0.2.21' })?.relationTypes).toHaveProperty('lost');
  });

  it('T4-1..T4-3: runs headless flowchart and architecture edits with byte preservation and atomic refusals', () => {
    const env = createInstalledPlanRuntime({ capabilityOptions: { frozenFlowchart: true } });

    const flowCap = capturePlanSnapshot(env, { source: HUMAN_PINNED_FLOWCHART, requestId: 't4-flow' });
    expect(flowCap.ok).toBe(true);
    if (!flowCap.ok) return;
    expect(flowCap.capture.capability).toBe(FLOWCHART_PLAN_V1);
    expect(planCaptureIsCurrent(flowCap.capture, { sourceDigest: computeSourceDigest(HUMAN_PINNED_FLOWCHART) })).toBe(true);
    expect(planCaptureIsCurrent(flowCap.capture, { sourceDigest: 'sha256-stale' })).toBe(false);

    const flowPlan = decodePlanResponse(JSON.stringify({
      protocol: 'coral-plan/1',
      snapshot: flowCap.capture.token,
      kind: 'plan',
      operations: [
        { id: 'o1', op: 'node.add', as: 'audit', parent: null, type: 'process', label: 'Audit' },
        { id: 'o2', op: 'entity.label.set', target: { existing: 'n3' }, value: 'Fulfill quickly' },
        { id: 'o3', op: 'edge.add', as: 'toAudit', type: 'flow', first: { node: { existing: 'n3' } }, second: { node: { new: 'audit' } }, direction: 'first-to-second' },
      ],
    }), flowCap.capture.view, flowCap.capture.capability);
    const flowExec = executePlan(env, flowCap.capture, flowPlan);
    expect(flowExec.ok).toBe(true);
    if (!flowExec.ok) return;
    expect(flowExec.execution.source).toContain('intake terminal as "Intake" @ (40, 80) pinned // entry point');
    expect(flowExec.execution.source).toContain('route edge triageToArchive {\n  drop = waypoint at (320, 260)\n}');
    expect(flowExec.execution.source).toContain('fulfill process as "Fulfill quickly" @ (520, 80) pinned');
    expect(checkInstalledDocumentConformance028(flowExec.execution.source).report?.findings.filter((f) => f.severity === 'error')).toEqual([]);

    const badPlan = decodePlanResponse(JSON.stringify({
      protocol: 'coral-plan/1',
      snapshot: flowCap.capture.token,
      kind: 'plan',
      operations: [
        { id: 'o1', op: 'node.add', as: 'temp', parent: null, type: 'process', label: 'Temp' },
        { id: 'o2', op: 'node.remove', target: { existing: 'n1' } },
      ],
    }), flowCap.capture.view, flowCap.capture.capability);
    const refused = executePlan(env, flowCap.capture, badPlan);
    expect(refused.ok).toBe(false);
    if (!refused.ok) expect(refused.refusal.code).toBe('coral.plan.dependency');

    const archCap = capturePlanSnapshot(env, { source: ARCH_FIXTURE, requestId: 't4-arch' });
    expect(archCap.ok).toBe(true);
    if (!archCap.ok) return;
    expect(archCap.capture.capability.id).toBe('architecture-plan-v1');
    const archPlan = decodePlanResponse(JSON.stringify({
      protocol: 'coral-plan/1',
      snapshot: archCap.capture.token,
      kind: 'plan',
      operations: [
        { id: 'o1', op: 'node.add', as: 'cache', parent: { existing: 'n1' }, type: 'storage', label: 'Cache' },
      ],
    }), archCap.capture.view, archCap.capture.capability);
    const archExec = executePlan(env, archCap.capture, archPlan);
    expect(archExec.ok).toBe(true);
    if (!archExec.ok) return;
    expect(archExec.execution.source).toContain('gateway service as "Gateway" @ (40, 60) pinned');
    expect(archExec.execution.source).toContain('cache storage as "Cache"');
    const archChanges = diffPlanDocuments(
      archCap.capture.graph,
      alignConnectors(archCap.capture, archExec.execution.graph, archExec.execution.renumbered, archExec.execution.removedEdges),
    );
    expect(archChanges).toEqual([
      expect.objectContaining({ change: 'added', kind: 'node', id: 'edge.cache', type: 'storage', parent: 'edge', label: 'Cache' }),
    ]);
  });

  it('executes non-flowchart round-trips across uml-class, uml-state, uml-sequence, erd, and infrastructure', () => {
    const env = createInstalledPlanRuntime({ capabilityOptions: { frozenFlowchart: true } });

    const umlClassSource = [
      '@diagram uml-class',
      '@coralVersion "0.2.21"',
      'user class as "User"',
      'repo interface as "Repo"',
      '',
    ].join('\n');
    const ucCap = capturePlanSnapshot(env, { source: umlClassSource, requestId: 'uc' });
    if (!ucCap.ok) throw new Error(ucCap.refusal.message);
    const ucPlan = decodePlanResponse(JSON.stringify({
      protocol: 'coral-plan/1',
      snapshot: ucCap.capture.token,
      kind: 'plan',
      operations: [
        { id: 'o1', op: 'node.add', as: 'order', parent: null, type: 'class', label: 'Order' },
        { id: 'o2', op: 'node.add', as: 'status', parent: null, type: 'enum', label: 'Status' },
        { id: 'o3', op: 'entity.label.set', target: { existing: 'n1' }, value: 'Customer' },
        { id: 'o4', op: 'entity.label.set', target: { existing: 'n2' }, value: 'Repository' },
      ],
    }), ucCap.capture.view, ucCap.capture.capability);
    const ucExec = executePlan(env, ucCap.capture, ucPlan);
    if (!ucExec.ok) throw new Error(`${ucExec.refusal.code}: ${ucExec.refusal.message}`);
    expect(ucExec.execution.source).toContain('order class as "Order"');
    expect(ucExec.execution.source).toContain('status enum as "Status"');
    expect(ucExec.execution.source).toContain('user class as "Customer"');
    expect(ucExec.execution.source).toContain('repo interface as "Repository"');

    const umlStateSource = [
      '@diagram uml-state',
      '@coralVersion "0.2.21"',
      'idle state as "Idle"',
      '',
    ].join('\n');
    const usCap = capturePlanSnapshot(env, { source: umlStateSource, requestId: 'us' });
    if (!usCap.ok) throw new Error(usCap.refusal.message);
    const usPlan = decodePlanResponse(JSON.stringify({
      protocol: 'coral-plan/1',
      snapshot: usCap.capture.token,
      kind: 'plan',
      operations: [
        { id: 'o1', op: 'node.add', as: 'active', parent: null, type: 'composite', label: 'Active' },
        { id: 'o2', op: 'node.add', as: 'running', parent: { new: 'active' }, type: 'state', label: 'Running' },
      ],
    }), usCap.capture.view, usCap.capture.capability);
    const usExec = executePlan(env, usCap.capture, usPlan);
    if (!usExec.ok) throw new Error(`${usExec.refusal.code}: ${usExec.refusal.message}`);
    expect(usExec.execution.source).toContain('active composite as "Active"');
    expect(usExec.execution.source).toContain('running state as "Running"');

    const umlSeqSource = [
      '@diagram uml-sequence',
      '@coralVersion "0.2.21"',
      'client participant as "Client"',
      'api participant as "API"',
      'lost1 = client -> * [lost] as "dropped"',
      'req = client -> api as "fetch"',
      '',
    ].join('\n');
    const seqCap = capturePlanSnapshot(env, { source: umlSeqSource, requestId: 'seq' });
    if (!seqCap.ok) throw new Error(seqCap.refusal.message);
    const seqPlan = decodePlanResponse(JSON.stringify({
      protocol: 'coral-plan/1',
      snapshot: seqCap.capture.token,
      kind: 'plan',
      operations: [
        { id: 'o1', op: 'entity.label.set', target: { existing: 'n1' }, value: 'Web Client' },
        { id: 'o2', op: 'entity.label.set', target: { existing: 'e1' }, value: 'GET /items' },
      ],
    }), seqCap.capture.view, seqCap.capture.capability);
    const seqExec = executePlan(env, seqCap.capture, seqPlan);
    if (!seqExec.ok) throw new Error(`${seqExec.refusal.code}: ${seqExec.refusal.message}`);
    expect(seqExec.execution.source).toContain('client participant as "Web Client"');
    expect(seqExec.execution.source).toContain('req = client -> api as "GET /items"');

    const erdSource = [
      '@diagram erd',
      '@coralVersion "0.2.14"',
      'user entity as "User"',
      '',
    ].join('\n');
    const erdCap = capturePlanSnapshot(env, { source: erdSource, requestId: 'erd' });
    if (!erdCap.ok) throw new Error(erdCap.refusal.message);
    const erdPlan = decodePlanResponse(JSON.stringify({
      protocol: 'coral-plan/1',
      snapshot: erdCap.capture.token,
      kind: 'plan',
      operations: [
        { id: 'o1', op: 'node.add', as: 'session', parent: null, type: 'weakEntity', label: 'Session' },
        { id: 'o2', op: 'edge.add', as: 'owns', type: 'identifying', first: { node: { existing: 'n1' } }, second: { node: { new: 'session' } }, direction: 'first-to-second' },
      ],
    }), erdCap.capture.view, erdCap.capture.capability);
    const erdExec = executePlan(env, erdCap.capture, erdPlan);
    if (!erdExec.ok) throw new Error(`${erdExec.refusal.code}: ${erdExec.refusal.message}`);
    expect(erdExec.execution.source).toContain('session weakEntity as "Session"');

    const infraSource = [
      '@diagram infrastructure',
      '@coralVersion "0.2.14"',
      'prod vpc as "Prod"',
      '',
    ].join('\n');
    const infraCap = capturePlanSnapshot(env, { source: infraSource, requestId: 'infra' });
    if (!infraCap.ok) throw new Error(infraCap.refusal.message);
    const infraPlan = decodePlanResponse(JSON.stringify({
      protocol: 'coral-plan/1',
      snapshot: infraCap.capture.token,
      kind: 'plan',
      operations: [
        { id: 'o1', op: 'node.add', as: 'ns', parent: null, type: 'namespace', label: 'Core' },
        { id: 'o2', op: 'node.add', as: 'rg', parent: null, type: 'resourceGroup', label: 'Shared' },
        { id: 'o3', op: 'node.add', as: 'api', parent: { new: 'ns' }, type: 'compute', label: 'API' },
        { id: 'o4', op: 'edge.add', as: 'link', type: 'network', first: { node: { existing: 'n1' } }, second: { node: { new: 'api' } }, direction: 'first-to-second' },
      ],
    }), infraCap.capture.view, infraCap.capture.capability);
    const infraExec = executePlan(env, infraCap.capture, infraPlan);
    if (!infraExec.ok) throw new Error(`${infraExec.refusal.code}: ${infraExec.refusal.message}`);
    expect(infraExec.execution.source).toContain('core namespace as "Core" {\n  api compute as "API"\n}');
    expect(infraExec.execution.source).toContain('shared resourceGroup as "Shared" {}');
    expect(infraExec.execution.source).toContain('prod -> core.api');
  });

  it('T4-4 & T4-5: executes headless previewGeometry spatial plans with keepCanvas and preserves frozen @coralVersion headers', async () => {
    const env = createInstalledPlanRuntime({ capabilityOptions: { frozenFlowchart: true } });
    const measure = previewGeometry({ direction: 'RIGHT' });
    const spatialSource = [
      '@diagram flowchart',
      '@coralVersion "0.2.21"',
      'intake terminal as "Intake" @ (40, 80) pinned',
      'triage process as "Triage" @ (280, 80) pinned',
      'notes process as "Notes"',
      'intake -> triage',
      '',
    ].join('\n');
    const cap = capturePlanSnapshot(env, { source: spatialSource, requestId: 't4-4' });
    expect(cap.ok).toBe(true);
    if (!cap.ok) return;
    const baseGeometry = await measure(cap.capture.graph, spatialSource);
    const triageRect = baseGeometry.get('triage')!;
    const notesRect = baseGeometry.get('notes')!;
    const shown = new Map(baseGeometry);
    shown.set('notes', { ...notesRect, x: 560, y: 260 });

    const plan = decodePlanResponse(JSON.stringify({
      protocol: 'coral-plan/1',
      snapshot: cap.capture.token,
      kind: 'plan',
      operations: [
        { id: 'o1', op: 'node.add', as: 'audit', parent: null, type: 'process', label: 'Audit' },
        { id: 'o2', op: 'layout.relative', subject: { new: 'audit' }, target: { existing: 'n2' }, relation: 'below', spacing: 'normal' },
      ],
    }), cap.capture.view, cap.capture.capability);
    const executed = await executePlanWithGeometry(env, cap.capture, plan, measure, shown);
    if (!executed.ok) throw new Error(`${executed.refusal.code}: ${executed.refusal.message}`);
    expect(executed.execution.source).toContain('intake terminal as "Intake" @ (40, 80) pinned');
    expect(executed.execution.source).toContain('triage process as "Triage" @ (280, 80) pinned');
    expect(executed.execution.anchored).toContain('notes');
    expect(executed.execution.source).toContain('notes process as "Notes" @ (560, 260)\n');
    const afterGeometry = await measure(executed.execution.graph, executed.execution.source);
    const auditRect = afterGeometry.get('audit')!;
    expect(Math.abs(auditRect.y - (triageRect.y + triageRect.height + 32))).toBeLessThanOrEqual(0.5);
    expect(Math.abs((auditRect.x + auditRect.width / 2) - (triageRect.x + triageRect.width / 2))).toBeLessThanOrEqual(0.5);

    for (const edition of EDITIONS) {
      const source = `@diagram flowchart\n@coralVersion "${edition}"\na process as "A"\nb process as "B"\na -> b\n`;
      const edCap = capturePlanSnapshot(env, { source, requestId: `ed-${edition}` });
      expect(edCap.ok, edition).toBe(true);
      if (!edCap.ok) continue;
      const edPlan = decodePlanResponse(JSON.stringify({
        protocol: 'coral-plan/1',
        snapshot: edCap.capture.token,
        kind: 'plan',
        operations: [{ id: 'o1', op: 'entity.label.set', target: { existing: 'n1' }, value: 'Alpha' }],
      }), edCap.capture.view, edCap.capture.capability);
      const edExec = executePlan(env, edCap.capture, edPlan);
      expect(edExec.ok, edition).toBe(true);
      if (!edExec.ok) continue;
      expect(edExec.execution.source).toContain(`@coralVersion "${edition}"`);
      expect(parseInstalledDocument028(edExec.execution.source).header.effectiveCoralVersion).toBe(edition);
    }
  });

  it('round-trips node.add and edge.add across all 13 notations with camelCase relations and uml-state default transition', () => {
    const env = createInstalledPlanRuntime();
    const cases: ReadonlyArray<{
      notation: string;
      initialSource: string;
      nodeType: string;
      edges: ReadonlyArray<{ as: string; type: string; expectedProjected?: string; expectedSnapshot: string }>;
    }> = [
      {
        notation: 'block',
        initialSource: '@diagram block\n@coralVersion "0.2.24"\na block as "A"\n',
        nodeType: 'box',
        edges: [{ as: 'e', type: 'flow', expectedSnapshot: 'flow' }],
      },
      {
        notation: 'flowchart',
        initialSource: '@diagram flowchart\n@coralVersion "0.2.24"\na process as "A"\n',
        nodeType: 'process',
        edges: [
          { as: 'e1', type: 'flow', expectedSnapshot: 'flow' },
          { as: 'e2', type: 'annotation', expectedProjected: 'annotation', expectedSnapshot: 'annotation' },
        ],
      },
      {
        notation: 'architecture',
        initialSource: '@diagram architecture\n@coralVersion "0.2.24"\na service as "A"\n',
        nodeType: 'database',
        edges: [{ as: 'e', type: 'writes', expectedProjected: 'writes', expectedSnapshot: 'writes' }],
      },
      {
        notation: 'infrastructure',
        initialSource: '@diagram infrastructure\n@coralVersion "0.2.24"\na vpc as "A"\n',
        nodeType: 'compute',
        edges: [{ as: 'e', type: 'network', expectedSnapshot: 'network' }],
      },
      {
        notation: 'bpmn',
        initialSource: '@diagram bpmn\n@coralVersion "0.2.24"\na task as "A"\n',
        nodeType: 'task',
        edges: [{ as: 'e', type: 'sequence', expectedSnapshot: 'sequence' }],
      },
      {
        notation: 'erd',
        initialSource: '@diagram erd\n@coralVersion "0.2.24"\nuser entity as "User"\n',
        nodeType: 'entity',
        edges: [{ as: 'e', type: 'nonIdentifying', expectedProjected: 'nonIdentifying', expectedSnapshot: 'nonIdentifying' }],
      },
      {
        notation: 'code',
        initialSource: '@diagram code\n@coralVersion "0.2.24"\na module as "A"\n',
        nodeType: 'function',
        edges: [{ as: 'e', type: 'calls', expectedProjected: 'calls', expectedSnapshot: 'calls' }],
      },
      {
        notation: 'aiml',
        initialSource: '@diagram aiml\n@coralVersion "0.2.24"\nagent agent as "Agent"\nagent -> agent [dataFlow]\n',
        nodeType: 'tool',
        edges: [
          { as: 'e1', type: 'dataFlow', expectedSnapshot: 'dataFlow' },
          { as: 'e2', type: 'toolUse', expectedProjected: 'tool-use', expectedSnapshot: 'toolUse' },
        ],
      },
      {
        notation: 'data-engineering',
        initialSource: '@diagram data-engineering\n@coralVersion "0.2.24"\nsrc source as "Src"\nsrc -> src [batchFlow]\n',
        nodeType: 'sink',
        edges: [
          { as: 'e1', type: 'batchFlow', expectedSnapshot: 'batchFlow' },
          { as: 'e2', type: 'streamFlow', expectedProjected: 'stream-flow', expectedSnapshot: 'streamFlow' },
        ],
      },
      {
        notation: 'sketch',
        initialSource: '@diagram sketch\n@coralVersion "0.2.24"\na box as "A"\n',
        nodeType: 'step',
        edges: [{ as: 'e', type: 'flow', expectedSnapshot: 'flow' }],
      },
      {
        notation: 'uml-class',
        initialSource: '@diagram uml-class\n@coralVersion "0.2.24"\nOrder class as "Order"\n',
        nodeType: 'class',
        edges: [{ as: 'e', type: 'composition', expectedProjected: 'composition', expectedSnapshot: 'composition' }],
      },
      {
        notation: 'uml-state',
        initialSource: '@diagram uml-state\n@coralVersion "0.2.24"\nidle state as "Idle"\n',
        nodeType: 'state',
        edges: [
          { as: 'e1', type: 'transition', expectedProjected: 'transition', expectedSnapshot: 'transition' },
          { as: 'e2', type: 'annotation', expectedProjected: 'annotation', expectedSnapshot: 'annotation' },
        ],
      },
    ];

    expect(cases.map((c) => c.notation).concat('uml-sequence').sort())
      .toEqual(notationRegistry.getAll().map((n) => n.id).sort());

    for (const item of cases) {
      const cap = capturePlanSnapshot(env, { source: item.initialSource, requestId: `rt-${item.notation}` });
      expect(cap.ok, item.notation).toBe(true);
      if (!cap.ok) continue;
      for (const rel of cap.capture.view.relations) {
        expect(Object.keys(cap.capture.capability.relationTypes), `${item.notation} initial relation ${rel.type}`)
          .toContain(rel.type);
      }
      const plan = decodePlanResponse(JSON.stringify({
        protocol: 'coral-plan/1',
        snapshot: cap.capture.token,
        kind: 'plan',
        operations: [
          { id: 'n', op: 'node.add', as: 'added', parent: null, type: item.nodeType, label: 'Added' },
          ...item.edges.map((edge, idx) => ({
            id: `e${idx}`,
            op: 'edge.add',
            as: edge.as,
            type: edge.type,
            first: { node: { existing: 'n1' } },
            second: { node: { new: 'added' } },
            direction: 'first-to-second',
          })),
        ],
      }), cap.capture.view, cap.capture.capability);
      const exec = executePlan(env, cap.capture, plan);
      expect(exec.ok, `${item.notation}: ${exec.ok ? '' : `${exec.refusal.code}: ${exec.refusal.message}`}`).toBe(true);
      if (!exec.ok) continue;

      const afterCap = capturePlanSnapshot(env, { source: exec.execution.source, requestId: `rt-after-${item.notation}` });
      expect(afterCap.ok, `${item.notation} after`).toBe(true);
      if (!afterCap.ok) continue;
      const addedEdges = afterCap.capture.view.relations.slice(cap.capture.view.relations.length);
      expect(addedEdges.map((r) => r.type), `${item.notation} snapshot relation types`)
        .toEqual(item.edges.map((e) => e.expectedSnapshot));
      for (const rel of afterCap.capture.view.relations) {
        expect(Object.keys(afterCap.capture.capability.relationTypes), `${item.notation} after relation ${rel.type}`)
          .toContain(rel.type);
      }
      for (let i = 0; i < item.edges.length; i++) {
        const expectedProjected = item.edges[i]!.expectedProjected;
        const graphEdge = exec.execution.graph.edges[cap.capture.graph.edges.length + i]!;
        if (expectedProjected !== undefined) {
          expect(graphEdge.type, `${item.notation} projected edge ${i}`).toBe(expectedProjected);
        }
      }
    }

    // uml-sequence stays label-only in 0.2.24.
    const seqCap = capturePlanSnapshot(env, {
      source: '@diagram uml-sequence\n@coralVersion "0.2.24"\na participant as "Alice"\nb participant as "Bob"\na -#> b as "Ping"\n',
      requestId: 'rt-uml-sequence',
    });
    expect(seqCap.ok).toBe(true);
    if (seqCap.ok) {
      expect(seqCap.capture.capability.operations).toEqual(['entity.label.set']);
      const seqPlan = decodePlanResponse(JSON.stringify({
        protocol: 'coral-plan/1',
        snapshot: seqCap.capture.token,
        kind: 'plan',
        operations: [{ id: 'l1', op: 'entity.label.set', target: { existing: 'n1' }, value: 'Alicia' }],
      }), seqCap.capture.view, seqCap.capture.capability);
      const seqExec = executePlan(env, seqCap.capture, seqPlan);
      expect(seqExec.ok).toBe(true);
      if (seqExec.ok) expect(seqExec.execution.source).toContain('a participant as "Alicia"');
    }

    // Direct appendSourceOwnedEdge handles omitted type on uml-state (projected as transition)
    // and camelCase tokens on aiml/data-engineering.
    const stateEdited = appendSourceOwnedEdge(
      env,
      '@diagram uml-state\n@coralVersion "0.2.24"\nidle state\ndone state\n',
      { sourceId: 'idle', targetId: 'done', sourceHandle: null, targetHandle: null },
    );
    expect(stateEdited).toContain('idle -> done');
    const aimlEdited = appendSourceOwnedEdge(
      env,
      '@diagram aiml\n@coralVersion "0.2.24"\na agent\nt tool\n',
      { sourceId: 'a', targetId: 't', sourceHandle: null, targetHandle: null, type: 'toolUse' },
    );
    expect(aimlEdited).toContain('a -> t [toolUse]');
    const deEdited = appendSourceOwnedEdge(
      env,
      '@diagram data-engineering\n@coralVersion "0.2.24"\ns source\nk sink\n',
      { sourceId: 's', targetId: 'k', sourceHandle: null, targetHandle: null, type: 'streamFlow' },
    );
    expect(deEdited).toContain('s -> k [streamFlow]');
  });

  it('skips surviving explicit edge-N IDs when allocating edge.add ordinals', () => {
    const baseEnv = createInstalledPlanRuntime();
    const source = [
      '@diagram flowchart',
      '@coralVersion "0.2.24"',
      'a process as "A"',
      'b process as "B"',
      'c process as "C"',
      'a -> b',
      'explicitSecond = b -> c',
      '',
    ].join('\n');
    const renameExplicit = (graph: typeof baseCap.capture.graph) => {
      const hasSynthetic = graph.edges.some((edge) => edge.id === 'explicitSecond');
      if (!hasSynthetic) return graph;
      const used = new Set(['edge-2']);
      let ordinal = 0;
      const nextId = (): string => {
        let candidate: string;
        do { candidate = `edge-${++ordinal}`; } while (used.has(candidate));
        used.add(candidate);
        return candidate;
      };
      return {
        ...graph,
        edges: graph.edges.map((edge) => (
          edge.id === 'explicitSecond' ? { ...edge, id: 'edge-2' } : { ...edge, id: nextId() }
        )),
      };
    };
    const baseCap = capturePlanSnapshot(baseEnv, { source, requestId: 'edge-ordinal-base' });
    expect(baseCap.ok).toBe(true);
    if (!baseCap.ok) return;
    const env = {
      ...baseEnv,
      runtime: {
        ...baseEnv.runtime,
        projectSource(input: Parameters<typeof baseEnv.runtime.projectSource>[0]) {
          const result = baseEnv.runtime.projectSource(input);
          if (!result.graph) return result;
          return { ...result, graph: renameExplicit(result.graph) };
        },
      },
    };
    const cap = capturePlanSnapshot(env, { source, requestId: 'edge-ordinal' });
    expect(cap.ok).toBe(true);
    if (!cap.ok) return;
    const plan = decodePlanResponse(JSON.stringify({
      protocol: 'coral-plan/1',
      snapshot: cap.capture.token,
      kind: 'plan',
      operations: [{
        id: 'o1',
        op: 'edge.add',
        as: 'addedEdge',
        type: 'flow',
        first: { node: { existing: 'n1' } },
        second: { node: { existing: 'n3' } },
        direction: 'first-to-second',
      }],
    }), cap.capture.view, cap.capture.capability);
    const exec = executePlan(env, cap.capture, plan);
    expect(exec.ok, exec.ok ? '' : `${exec.refusal.code}: ${exec.refusal.message}`).toBe(true);
    if (!exec.ok) return;
    expect(exec.execution.allocations.addedEdge).toBe('edge-3');
    expect(exec.execution.graph.edges.map((e) => e.id)).toEqual(['edge-1', 'edge-2', 'edge-3']);
  });
});
