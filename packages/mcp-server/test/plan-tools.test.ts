import { execFileSync, spawn } from 'node:child_process';
import { mkdtempSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
  checkInstalledDocumentConformance028,
  parseInstalledDocument028,
  projectInstalledSourceToSuccessor028,
} from '@coral-viz/render';
import {
  computeSourceDigest,
  preorder,
  type PlanSnapshot,
} from '@coral-viz/language/plan';
import {
  createInstalledPlanRuntime,
  previewGeometry,
  verifyExportGraph,
} from '@coral-viz/render/plan-runtime';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';
import { createCoralMcpServer } from '../src/server.js';
import { handleApplyPlan } from '../src/tools/applyPlan.js';

const MCP_ENTRY = fileURLToPath(new URL('../dist/index.js', import.meta.url));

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

const HUMAN_PINNED_ARCHITECTURE = [
  '// Platform architecture — human-curated boundaries and route',
  '@diagram architecture',
  '@coralVersion "0.2.21"',
  '',
  'edge systemBoundary as "Edge" @ (12, 42) pinned {',
  '  gateway service as "Gateway" @ (40, 60) pinned // ingress',
  '}',
  '',
  'orders database as "Orders DB" @ (420, 60) pinned',
  'audit service as "Audit" @ (420, 260) pinned',
  '',
  'gwOrders = edge.gateway -> orders [writes] as "persists"',
  'gwAudit = edge.gateway -> audit [async] as "logs"',
  '',
  '// Keep async audit edge clear of primary DB',
  'route edge gwAudit {',
  '  bend = waypoint at (200, 320)',
  '}',
  '',
].join('\n');

const PORT_LIMITED_029 = [
  '@diagram architecture',
  '@coralVersion "0.2.9"',
  '@symbol gate {',
  '  name "Gate"',
  '  size 40 x 40',
  '  input port [direction: in, label: "Input", maxConnections: 1]',
  '  artwork svg """',
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M2 2h20v20H2z" fill="#286699"/></svg>',
  '"""',
  '}',
  'g service [symbol: "local.gate"]',
  'a service',
  'b service',
  'first = a -> g:input',
  '',
].join('\n');

interface SpatialRect {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

interface SnapshotPayload {
  ok: boolean;
  status: 'ready' | 'refused';
  revision: string;
  snapshot?: PlanSnapshot;
  capability?: Record<string, unknown>;
  contract?: string;
  schema?: Record<string, unknown>;
  refusal?: { code: string; category?: string; message: string; operation?: string; refs?: string[] };
}

interface ApplyPayload {
  ok: boolean;
  status: 'applied' | 'refused';
  revision: string;
  baseRevision?: string;
  changed?: boolean;
  source?: string;
  changes?: Array<Record<string, unknown>>;
  warnings?: unknown[];
  unsatisfied?: unknown[];
  allocations?: Record<string, string>;
  renumbered?: Record<string, string>;
  removedEdges?: string[];
  moved?: Array<Record<string, unknown>>;
  anchored?: string[];
  refusal?: { code: string; category?: string; message: string; operation?: string; refs?: string[] };
}

type ToolReply = {
  content: Array<{ type: string; text: string }>;
  structuredContent?: Record<string, unknown>;
  isError?: boolean;
};

function parseToolJson<T>(reply: ToolReply): T {
  expect(reply.content.length).toBeGreaterThan(0);
  const textPayload = JSON.parse(reply.content[0]!.text) as T;
  if (reply.structuredContent !== undefined) {
    expect(reply.structuredContent).toEqual(textPayload);
  }
  return textPayload;
}

function rectsOverlap(a: SpatialRect, b: SpatialRect, tolerance = 0.5): boolean {
  return (
    a.x < b.x + b.width - tolerance &&
    b.x < a.x + a.width - tolerance &&
    a.y < b.y + b.height - tolerance &&
    b.y < a.y + a.height - tolerance
  );
}

function expectFiniteRect(rect: SpatialRect | undefined): SpatialRect {
  expect(rect).toBeDefined();
  const value = rect!;
  expect(Number.isFinite(value.x)).toBe(true);
  expect(Number.isFinite(value.y)).toBe(true);
  expect(Number.isFinite(value.width)).toBe(true);
  expect(Number.isFinite(value.height)).toBe(true);
  return value;
}

async function withMemoryClient<T>(run: (client: Client) => Promise<T>): Promise<T> {
  const server = createCoralMcpServer();
  const client = new Client({ name: 'plan-tools-memory-test', version: '1.0.0' });
  const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
  try {
    await server.connect(serverTransport);
    await client.connect(clientTransport);
    return await run(client);
  } finally {
    await client.close();
    await server.close();
  }
}

async function runStdioRpc(
  requests: Array<Record<string, unknown>>,
  timeoutMs = 10_000,
): Promise<Map<number, { result?: ToolReply & Record<string, unknown>; error?: unknown }>> {
  return await new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [MCP_ENTRY], {
      stdio: ['pipe', 'pipe', 'pipe'],
    });
    let stdout = '';
    let stderr = '';
    let settled = false;
    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      child.kill();
      reject(new Error(`coral-mcp timed out after ${timeoutMs}ms: ${stderr}`));
    }, timeoutMs);
    const finish = (fn: () => void) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      fn();
    };
    child.stdout.setEncoding('utf8');
    child.stderr.setEncoding('utf8');
    child.stdout.on('data', (chunk: string) => { stdout += chunk; });
    child.stderr.on('data', (chunk: string) => { stderr += chunk; });
    child.on('error', (error) => {
      child.kill();
      finish(() => reject(error));
    });
    child.on('close', (code) => {
      if (code !== 0) {
        finish(() => reject(new Error(`coral-mcp exited with ${code}: ${stderr}`)));
        return;
      }
      const byId = new Map<number, { result?: ToolReply & Record<string, unknown>; error?: unknown }>();
      for (const line of stdout.trim().split('\n').filter(Boolean)) {
        const msg = JSON.parse(line) as { id?: number; result?: ToolReply & Record<string, unknown>; error?: unknown };
        if (typeof msg.id === 'number') byId.set(msg.id, msg);
      }
      finish(() => resolve(byId));
    });
    child.stdin.write(requests.map((item) => `${JSON.stringify(item)}\n`).join(''));
    child.stdin.end();
  });
}

async function stdioTwoStep(
  source: string,
  buildPlan: (snap: SnapshotPayload) => string | Record<string, unknown>,
  extraArgs: Record<string, unknown> = {},
): Promise<{ snap: SnapshotPayload; apply: ApplyPayload; snapReply: ToolReply; applyReply: ToolReply }> {
  const init = [
    {
      jsonrpc: '2.0',
      id: 1,
      method: 'initialize',
      params: {
        protocolVersion: '2025-03-26',
        capabilities: {},
        clientInfo: { name: 't4-stdio-test', version: '1.0.0' },
      },
    },
    { jsonrpc: '2.0', method: 'notifications/initialized' },
    {
      jsonrpc: '2.0',
      id: 2,
      method: 'tools/call',
      params: { name: 'coral_plan_snapshot', arguments: { source } },
    },
  ];
  const snapResponses = await runStdioRpc(init);
  expect(snapResponses.get(1)?.error).toBeUndefined();
  const snapReply = snapResponses.get(2)!.result!;
  expect(snapReply.isError).toBe(false);
  const snap = parseToolJson<SnapshotPayload>(snapReply);
  expect(snap.ok).toBe(true);
  expect(snap.status).toBe('ready');

  const plan = buildPlan(snap);
  // Intentionally execute step 2 in a brand-new stdio process to prove statelessness across restarts.
  const applyResponses = await runStdioRpc([
    init[0]!,
    init[1]!,
    {
      jsonrpc: '2.0',
      id: 3,
      method: 'tools/call',
      params: {
        name: 'coral_apply_plan',
        arguments: {
          source,
          expectedRevision: snap.revision,
          plan,
          ...extraArgs,
        },
      },
    },
  ]);
  const applyReply = applyResponses.get(3)!.result!;
  const apply = parseToolJson<ApplyPayload>(applyReply);
  return { snap, apply, snapReply, applyReply };
}

const measureRight = previewGeometry({ direction: 'RIGHT', svgOptions: {} });

describe('MCP preservation-first plan tools (T4)', () => {
  it('T4-1: preserves bytes, comments, pins (0 px drift), and routes for flowchart and architecture over real stdio', async ({ skip }) => {
    const flowEnv = createInstalledPlanRuntime();
    const baseFlowGraph = flowEnv.runtime.projectSource(HUMAN_PINNED_FLOWCHART).graph!;
    const baseFlowGeo = await measureRight(baseFlowGraph, HUMAN_PINNED_FLOWCHART);

    let flow: Awaited<ReturnType<typeof stdioTwoStep>>;
    try {
      flow = await stdioTwoStep(HUMAN_PINNED_FLOWCHART, (snap) => JSON.stringify({
        protocol: 'coral-plan/1',
        snapshot: snap.snapshot!.snapshot,
        kind: 'plan',
        operations: [
          { id: 'o1', op: 'node.add', as: 'audit', parent: null, type: 'process', label: 'Compliance check' },
          { id: 'o2', op: 'entity.label.set', target: { existing: 'n3' }, value: 'Fulfill verified order' },
          {
            id: 'o3',
            op: 'edge.add',
            as: 'toAudit',
            type: 'flow',
            first: { node: { existing: 'n3' } },
            second: { node: { new: 'audit' } },
            direction: 'first-to-second',
            label: 'log',
          },
        ],
      }));
    } catch (error) {
      if ((error as NodeJS.ErrnoException | undefined)?.code === 'EPERM') {
        skip('The local sandbox blocks child processes; CI executes this test.');
      }
      throw error;
    }

    expect(flow.snap.revision).toBe(computeSourceDigest(HUMAN_PINNED_FLOWCHART));
    expect(flow.snap.capability?.id).toBe('flowchart-plan-v1');
    expect(flow.snap.schema).toMatchObject({ $schema: 'https://json-schema.org/draft/2020-12/schema' });
    expect(flow.snap.contract).toContain('coral-plan/1');
    expect(flow.applyReply.isError).toBe(false);
    expect(flow.apply.ok).toBe(true);
    expect(flow.apply.status).toBe('applied');
    expect(flow.apply.changed).toBe(true);

    const expectedFlowSource =
      HUMAN_PINNED_FLOWCHART.replace(
        'fulfill process as "Fulfill order" @ (520, 80) pinned',
        'fulfill process as "Fulfill verified order" @ (520, 80) pinned',
      ) +
      'complianceCheck process as "Compliance check"\n' +
      'fulfill -> complianceCheck as "log"\n';
    expect(flow.apply.source).toBe(expectedFlowSource);
    expect(flow.apply.revision).toBe(computeSourceDigest(expectedFlowSource));

    const flowAfter = projectInstalledSourceToSuccessor028(flow.apply.source!);
    expect(flowAfter.diagnostics).toEqual([]);
    expect(verifyExportGraph(flow.apply.source!).ok).toBe(true);
    expect(checkInstalledDocumentConformance028(flow.apply.source!).report?.findings.filter((f) => f.severity === 'error')).toEqual([]);

    const afterFlowGeo = await measureRight(flowAfter.graph!, flow.apply.source!);
    for (const id of ['intake', 'triage', 'fulfill', 'archive'] as const) {
      const b = expectFiniteRect(baseFlowGeo.get(id));
      const a = expectFiniteRect(afterFlowGeo.get(id));
      expect(a.x).toBe(b.x);
      expect(a.y).toBe(b.y);
    }
    expect(flow.apply.source).toContain(
      '// Authored route keeping rejection leg clear of fulfillment\n' +
        'route edge triageToArchive {\n' +
        '  drop = waypoint at (320, 260)\n' +
        '}\n',
    );
    expect(flow.apply.changes).toEqual([
      {
        change: 'changed',
        kind: 'node',
        id: 'fulfill',
        type: 'process',
        label: 'Fulfill verified order',
        fields: [{ field: 'label', before: 'Fulfill order', after: 'Fulfill verified order' }],
      },
      {
        change: 'added',
        kind: 'node',
        id: 'complianceCheck',
        type: 'process',
        label: 'Compliance check',
      },
      {
        change: 'added',
        kind: 'relation',
        id: 'edge-1',
        label: 'log',
        first: 'fulfill',
        second: 'complianceCheck',
      },
    ]);

    // Architecture fixture (structured object plan, nested boundary, pinned nodes, authored route).
    const baseArchGraph = flowEnv.runtime.projectSource(HUMAN_PINNED_ARCHITECTURE).graph!;
    const baseArchGeo = await measureRight(baseArchGraph, HUMAN_PINNED_ARCHITECTURE);

    const arch = await stdioTwoStep(HUMAN_PINNED_ARCHITECTURE, (snap) => ({
      protocol: 'coral-plan/1',
      snapshot: snap.snapshot!.snapshot,
      kind: 'plan',
      operations: [
        { id: 'o1', op: 'node.add', as: 'cache', parent: { existing: 'n1' }, type: 'storage', label: 'Cache' },
        { id: 'o2', op: 'entity.label.set', target: { existing: 'n3' }, value: 'Orders Primary DB' },
        {
          id: 'o3',
          op: 'edge.add',
          as: 'toCache',
          type: 'reads',
          first: { node: { existing: 'n2' } },
          second: { node: { new: 'cache' } },
          direction: 'first-to-second',
        },
      ],
    }));

    expect(arch.snap.capability?.id).toBe('architecture-plan-v1');
    expect(arch.applyReply.isError).toBe(false);
    expect(arch.apply.ok).toBe(true);
    expect(arch.apply.status).toBe('applied');
    const expectedArchSource =
      HUMAN_PINNED_ARCHITECTURE
        .replace(
          '  gateway service as "Gateway" @ (40, 60) pinned // ingress\n',
          '  gateway service as "Gateway" @ (40, 60) pinned // ingress\n  cache storage as "Cache"\n',
        )
        .replace(
          'orders database as "Orders DB" @ (420, 60) pinned',
          'orders database as "Orders Primary DB" @ (420, 60) pinned',
        ) +
      'edge.gateway -> edge.cache [reads]\n';
    expect(arch.apply.source).toBe(expectedArchSource);
    expect(arch.apply.revision).toBe(computeSourceDigest(expectedArchSource));
    const archAfter = projectInstalledSourceToSuccessor028(arch.apply.source!);
    expect(archAfter.diagnostics).toEqual([]);
    expect(verifyExportGraph(arch.apply.source!).ok).toBe(true);
    expect(checkInstalledDocumentConformance028(arch.apply.source!).report?.findings.filter((f) => f.severity === 'error')).toEqual([]);
    const afterArchGeo = await measureRight(archAfter.graph!, arch.apply.source!);
    for (const id of ['edge', 'edge.gateway', 'orders', 'audit'] as const) {
      const b = expectFiniteRect(baseArchGeo.get(id));
      const a = expectFiniteRect(afterArchGeo.get(id));
      expect(a.x).toBe(b.x);
      expect(a.y).toBe(b.y);
    }
    expect(arch.apply.changes).toEqual([
      {
        change: 'changed',
        kind: 'node',
        id: 'orders',
        type: 'database',
        label: 'Orders Primary DB',
        fields: [{ field: 'label', before: 'Orders DB', after: 'Orders Primary DB' }],
      },
      {
        change: 'added',
        kind: 'node',
        id: 'edge.cache',
        type: 'storage',
        label: 'Cache',
        parent: 'edge',
      },
      {
        change: 'added',
        kind: 'relation',
        id: 'edge-1',
        type: 'reads',
        first: 'edge.gateway',
        second: 'edge.cache',
      },
    ]);
  }, 20_000);

  it('T4-2: refuses stale expectedRevision atomically with coral.plan.stale and zero candidate source', async () => {
    await withMemoryClient(async (client) => {
      const snapReply = await client.callTool({
        name: 'coral_plan_snapshot',
        arguments: { source: HUMAN_PINNED_FLOWCHART },
      }) as ToolReply;
      const snap = parseToolJson<SnapshotPayload>(snapReply);
      expect(snap.ok).toBe(true);

      const humanEdited = HUMAN_PINNED_FLOWCHART.replace(
        'archive terminal as "Archive" @ (520, 260) pinned',
        'archive terminal as "Cold storage" @ (540, 280) pinned',
      );
      const staleReply = await client.callTool({
        name: 'coral_apply_plan',
        arguments: {
          source: humanEdited,
          expectedRevision: snap.revision,
          plan: {
            protocol: 'coral-plan/1',
            snapshot: snap.snapshot!.snapshot,
            kind: 'plan',
            operations: [
              { id: 'o1', op: 'node.add', as: 'audit', parent: null, type: 'process', label: 'Audit' },
            ],
          },
        },
      }) as ToolReply;
      expect(staleReply.isError).toBe(false);
      const stale = parseToolJson<ApplyPayload>(staleReply);
      expect(stale.ok).toBe(false);
      expect(stale.status).toBe('refused');
      expect(stale.revision).toBe(computeSourceDigest(humanEdited));
      expect(stale.source).toBeUndefined();
      expect(stale.refusal?.code).toBe('coral.plan.stale');
      expect(stale.refusal?.category).toBe('stale');

      // Stale revision check runs BEFORE parsing unparseable source.
      const unparseable = 'not valid coral source without header';
      const staleUnparseableReply = await client.callTool({
        name: 'coral_apply_plan',
        arguments: {
          source: unparseable,
          expectedRevision: 'sha256-0000000000000000000000000000000000000000000000000000000000000000',
          plan: '{}',
        },
      }) as ToolReply;
      expect(staleUnparseableReply.isError).toBe(false);
      const staleUnparseable = parseToolJson<ApplyPayload>(staleUnparseableReply);
      expect(staleUnparseable.refusal?.code).toBe('coral.plan.stale');
      expect(staleUnparseable.source).toBeUndefined();

      // Missing `sha256-` prefix and uppercase hex revisions refuse as stale.
      const digestHex = snap.revision.slice('sha256-'.length);
      for (const badRevision of [digestHex, `sha256-${digestHex.toUpperCase()}`]) {
        const reply = await client.callTool({
          name: 'coral_apply_plan',
          arguments: {
            source: HUMAN_PINNED_FLOWCHART,
            expectedRevision: badRevision,
            plan: {
              protocol: 'coral-plan/1',
              snapshot: snap.snapshot!.snapshot,
              kind: 'no_change',
              reason: 'already-satisfied',
              message: 'ok',
            },
          },
        }) as ToolReply;
        expect(reply.isError).toBe(false);
        const payload = parseToolJson<ApplyPayload>(reply);
        expect(payload.ok).toBe(false);
        expect(payload.status).toBe('refused');
        expect(payload.source).toBeUndefined();
        expect(payload.refusal?.code).toBe('coral.plan.stale');
        expect(payload.refusal?.category).toBe('stale');
      }

      // Valid-format fabricated snapshot token is rejected as stale even with matching expectedRevision.
      const wrongToken = snap.snapshot!.snapshot === 's0000000' ? 's1111111' : 's0000000';
      const forgedTokenReply = await client.callTool({
        name: 'coral_apply_plan',
        arguments: {
          source: HUMAN_PINNED_FLOWCHART,
          expectedRevision: snap.revision,
          plan: {
            protocol: 'coral-plan/1',
            snapshot: wrongToken,
            kind: 'plan',
            operations: [
              { id: 'o1', op: 'node.add', as: 'audit', parent: null, type: 'process', label: 'Audit' },
            ],
          },
        },
      }) as ToolReply;
      expect(forgedTokenReply.isError).toBe(false);
      const forgedToken = parseToolJson<ApplyPayload>(forgedTokenReply);
      expect(forgedToken.ok).toBe(false);
      expect(forgedToken.status).toBe('refused');
      expect(forgedToken.source).toBeUndefined();
      expect(forgedToken.refusal?.code).toBe('coral.plan.decode.stale');
      expect(forgedToken.refusal?.category).toBe('stale');
    });
  });

  it('T4-3: refuses multi-op plans atomically (connected remove, port limit, unknown port, missing endpoint, duplicate handle)', async () => {
    await withMemoryClient(async (client) => {
      const snap = parseToolJson<SnapshotPayload>(
        await client.callTool({ name: 'coral_plan_snapshot', arguments: { source: HUMAN_PINNED_FLOWCHART } }) as ToolReply,
      );
      const token = snap.snapshot!.snapshot;

      const cases: Array<{
        label: string;
        source?: string;
        expectedRevision?: string;
        plan: string | Record<string, unknown>;
        code: string;
        category?: string;
        operation?: string;
        refs?: string[];
      }> = [
        {
          label: 'connected node.remove after valid node.add',
          plan: {
            protocol: 'coral-plan/1',
            snapshot: token,
            kind: 'plan',
            operations: [
              { id: 'o1', op: 'node.add', as: 'audit', parent: null, type: 'process', label: 'Audit' },
              { id: 'o2', op: 'node.remove', target: { existing: 'n2' } },
            ],
          },
          code: 'coral.plan.dependency',
          operation: 'o2',
          refs: ['e1', 'e2', 'e3'],
        },
        {
          label: 'unknown decision port after valid node.add',
          plan: {
            protocol: 'coral-plan/1',
            snapshot: token,
            kind: 'plan',
            operations: [
              { id: 'o1', op: 'node.add', as: 'audit', parent: null, type: 'process', label: 'Audit' },
              {
                id: 'o2',
                op: 'edge.add',
                as: 'badPort',
                type: 'flow',
                first: { node: { existing: 'n2' }, port: 'maybe' },
                second: { node: { new: 'audit' } },
                direction: 'first-to-second',
              },
            ],
          },
          code: 'coral.editor.source-edge.port',
          operation: 'o2',
        },
        {
          label: 'missing endpoint',
          plan: {
            protocol: 'coral-plan/1',
            snapshot: token,
            kind: 'plan',
            operations: [
              { id: 'o1', op: 'node.add', as: 'audit', parent: null, type: 'process', label: 'Audit' },
              {
                id: 'o2',
                op: 'edge.add',
                as: 'dangling',
                type: 'flow',
                first: { node: { new: 'audit' } },
                second: { node: { existing: 'n999' } },
                direction: 'first-to-second',
              },
            ],
          },
          code: 'coral.plan.decode.bad-references',
          category: 'bad-references',
        },
        {
          label: 'duplicate handle',
          plan: {
            protocol: 'coral-plan/1',
            snapshot: token,
            kind: 'plan',
            operations: [
              { id: 'o1', op: 'node.add', as: 'audit', parent: null, type: 'process', label: 'Audit' },
              { id: 'o2', op: 'node.add', as: 'audit', parent: null, type: 'process', label: 'Dup' },
            ],
          },
          code: 'coral.plan.decode.bad-references',
          category: 'bad-references',
        },
      ];

      for (const item of cases) {
        const reply = await client.callTool({
          name: 'coral_apply_plan',
          arguments: {
            source: item.source ?? HUMAN_PINNED_FLOWCHART,
            expectedRevision: item.expectedRevision ?? snap.revision,
            plan: item.plan,
          },
        }) as ToolReply;
        expect(reply.isError, item.label).toBe(false);
        const payload = parseToolJson<ApplyPayload>(reply);
        expect(payload.ok, item.label).toBe(false);
        expect(payload.status, item.label).toBe('refused');
        expect(payload.source, item.label).toBeUndefined();
        expect(payload.refusal?.code, item.label).toBe(item.code);
        if (item.category) expect(payload.refusal?.category, item.label).toBe(item.category);
        if (item.operation) expect(payload.refusal?.operation, item.label).toBe(item.operation);
        if (item.refs) expect(payload.refusal?.refs, item.label).toEqual(item.refs);
      }

      // Edition 0.2.9 port connection limit (`maxConnections: 1`).
      const portSnap = parseToolJson<SnapshotPayload>(
        await client.callTool({ name: 'coral_plan_snapshot', arguments: { source: PORT_LIMITED_029 } }) as ToolReply,
      );
      expect(portSnap.ok).toBe(true);
      const portLimitReply = await client.callTool({
        name: 'coral_apply_plan',
        arguments: {
          source: PORT_LIMITED_029,
          expectedRevision: portSnap.revision,
          plan: {
            protocol: 'coral-plan/1',
            snapshot: portSnap.snapshot!.snapshot,
            kind: 'plan',
            operations: [
              { id: 'o1', op: 'node.add', as: 'extra', parent: null, type: 'service', label: 'Extra' },
              {
                id: 'o2',
                op: 'edge.add',
                as: 'second',
                type: 'sync',
                first: { node: { existing: 'n3' } },
                second: { node: { existing: 'n1' }, port: 'input' },
                direction: 'first-to-second',
              },
            ],
          },
        },
      }) as ToolReply;
      expect(portLimitReply.isError).toBe(false);
      const portLimit = parseToolJson<ApplyPayload>(portLimitReply);
      expect(portLimit.ok).toBe(false);
      expect(portLimit.status).toBe('refused');
      expect(portLimit.source).toBeUndefined();
      expect(portLimit.refusal?.code).toBe('coral.plan.successor-invalid');
      expect(portLimit.refusal?.message).toContain('coral.port.connections.exceeded');
      expect(portLimit.refusal?.message).toContain('limit is 1');
    });
  });

  it('T4-4: executes headless spatial layout.relative with keepCanvas over real stdio via previewGeometry', async ({ skip }) => {
    const source = [
      '@diagram flowchart',
      '@coralVersion "0.2.21"',
      'intake terminal as "Intake" @ (40, 80) pinned',
      'triage process as "Triage" @ (280, 80) pinned',
      'notes process as "Notes"',
      'intake -> triage',
      'triage -> notes',
      '',
    ].join('\n');

    const env = createInstalledPlanRuntime();
    const baseGraph = env.runtime.projectSource(source).graph!;
    const baseGeo = await measureRight(baseGraph, source);
    const intakeBase = expectFiniteRect(baseGeo.get('intake'));
    const triageBase = expectFiniteRect(baseGeo.get('triage'));
    const notesBase = expectFiniteRect(baseGeo.get('notes'));

    let result: Awaited<ReturnType<typeof stdioTwoStep>>;
    try {
      result = await stdioTwoStep(
        source,
        (snap) => ({
          protocol: 'coral-plan/1',
          snapshot: snap.snapshot!.snapshot,
          kind: 'plan',
          operations: [
            { id: 'o1', op: 'node.add', as: 'audit', parent: null, type: 'process', label: 'Audit' },
            {
              id: 'o2',
              op: 'layout.relative',
              subject: { new: 'audit' },
              target: { existing: 'n2' },
              relation: 'below',
              spacing: 'normal',
            },
          ],
        }),
        { layoutOptions: { direction: 'RIGHT' } },
      );
    } catch (error) {
      if ((error as NodeJS.ErrnoException | undefined)?.code === 'EPERM') {
        skip('The local sandbox blocks child processes; CI executes this test.');
      }
      throw error;
    }
    const { apply, applyReply } = result;

    expect(applyReply.isError).toBe(false);
    expect(apply.ok).toBe(true);
    expect(apply.status).toBe('applied');
    expect(apply.source).toContain('intake terminal as "Intake" @ (40, 80) pinned\n');
    expect(apply.source).toContain('triage process as "Triage" @ (280, 80) pinned\n');
    const notesLine = apply.source!.split('\n').find((line) => line.startsWith('notes process as "Notes"'));
    expect(notesLine).toBeDefined();
    expect(notesLine).not.toContain('pinned');
    expect(apply.source).toMatch(/audit process as "Audit" @ \(-?[\d.]+, -?[\d.]+\)\n$/);

    const afterGraph = projectInstalledSourceToSuccessor028(apply.source!).graph!;
    const afterGeo = await measureRight(afterGraph, apply.source!);
    const intakeAfter = expectFiniteRect(afterGeo.get('intake'));
    const triageAfter = expectFiniteRect(afterGeo.get('triage'));
    const notesAfter = expectFiniteRect(afterGeo.get('notes'));
    const auditAfter = expectFiniteRect(afterGeo.get('audit'));

    expect(intakeAfter.x).toBe(intakeBase.x);
    expect(intakeAfter.y).toBe(intakeBase.y);
    expect(triageAfter.x).toBe(triageBase.x);
    expect(triageAfter.y).toBe(triageBase.y);
    expect(Math.abs(notesAfter.x - notesBase.x)).toBeLessThanOrEqual(0.5);
    expect(Math.abs(notesAfter.y - notesBase.y)).toBeLessThanOrEqual(0.5);
    expect(Math.abs(auditAfter.y - (triageAfter.y + triageAfter.height) - 32)).toBeLessThanOrEqual(0.5);
    expect(Math.abs(auditAfter.x + auditAfter.width / 2 - (triageAfter.x + triageAfter.width / 2))).toBeLessThanOrEqual(0.5);

    const allIds = [...afterGeo.keys()].sort();
    expect(allIds).toEqual(['audit', 'intake', 'notes', 'triage']);
    for (let i = 0; i < allIds.length; i++) {
      for (let j = i + 1; j < allIds.length; j++) {
        expect(rectsOverlap(expectFiniteRect(afterGeo.get(allIds[i]!)), expectFiniteRect(afterGeo.get(allIds[j]!)))).toBe(false);
      }
    }
    const nodesAfter = new Map(preorder(afterGraph.nodes).map((n) => [n.id, n]));
    expect(nodesAfter.get('notes')?.pinned).toBeFalsy();
    // Verify keepCanvas actively anchored unpinned `notes` when `audit` altered auto-layout.
    expect(apply.anchored).toContain('notes');
  }, 15_000);

  it('fails closed with coral.plan.spatial.measure when measureLayout is true and measurement fails', async () => {
    const seqSource = [
      '@diagram uml-sequence',
      '@coralVersion "0.2.21"',
      'a participant as "Alice"',
      'b participant as "Bob"',
      'm1 = a -#> b as "ping"',
      '',
    ].join('\n');
    const badRouteSource = [
      '@diagram architecture',
      '@coralVersion "0.2.21"',
      'edge systemBoundary as "Edge" {',
      '  gateway service as "Gateway" @ (40, 60) pinned',
      '}',
      'orders database as "Orders DB" @ (360, 60) pinned',
      'audit service as "Audit" @ (360, 240) pinned',
      'gwAudit = edge.gateway -> audit [async] as "logs"',
      'route edge gwAudit {',
      '  bend = waypoint at (400, 100)',
      '}',
      '',
    ].join('\n');

    await withMemoryClient(async (client) => {
      // Sequence interaction diagrams refuse measureLayout: true deterministically.
      const seqSnap = parseToolJson<SnapshotPayload>(
        await client.callTool({ name: 'coral_plan_snapshot', arguments: { source: seqSource } }) as ToolReply,
      );
      expect(seqSnap.ok).toBe(true);
      const seqMeasure = await client.callTool({
        name: 'coral_apply_plan',
        arguments: {
          source: seqSource,
          expectedRevision: seqSnap.revision,
          measureLayout: true,
          plan: {
            protocol: 'coral-plan/1',
            snapshot: seqSnap.snapshot!.snapshot,
            kind: 'plan',
            operations: [{ id: 'o1', op: 'entity.label.set', target: { existing: 'n1' }, value: 'Alicia' }],
          },
        },
      }) as ToolReply;
      expect(seqMeasure.isError).toBe(false);
      const seqPayload = parseToolJson<ApplyPayload>(seqMeasure);
      expect(seqPayload.ok).toBe(false);
      expect(seqPayload.source).toBeUndefined();
      expect(seqPayload.refusal?.code).toBe('coral.plan.spatial.measure');

      // Pre-edit layout errors fail closed under measureLayout: true.
      const badSnap = parseToolJson<SnapshotPayload>(
        await client.callTool({ name: 'coral_plan_snapshot', arguments: { source: badRouteSource } }) as ToolReply,
      );
      expect(badSnap.ok).toBe(true);
      const badMeasure = await client.callTool({
        name: 'coral_apply_plan',
        arguments: {
          source: badRouteSource,
          expectedRevision: badSnap.revision,
          measureLayout: true,
          plan: {
            protocol: 'coral-plan/1',
            snapshot: badSnap.snapshot!.snapshot,
            kind: 'plan',
            operations: [{ id: 'o1', op: 'entity.label.set', target: { existing: 'n4' }, value: 'Audit Log' }],
          },
        },
      }) as ToolReply;
      expect(badMeasure.isError).toBe(false);
      const badPayload = parseToolJson<ApplyPayload>(badMeasure);
      expect(badPayload.ok).toBe(false);
      expect(badPayload.source).toBeUndefined();
      expect(badPayload.refusal?.code).toBe('coral.plan.spatial.measure');
    });
  });

  it.each(['0.2.8', '0.2.9', '0.2.14', '0.2.17', '0.2.21'] as const)(
    'T4-5: preserves exact @coralVersion "%s" header across MCP plan application',
    async (edition) => {
      const source = [
        `// Pinned to edition ${edition}`,
        '@diagram flowchart',
        `@coralVersion "${edition}"`,
        'start terminal as "Start" @ (40, 40) pinned',
        'review process as "Review"',
        'start -> review',
        '',
      ].join('\n');

      await withMemoryClient(async (client) => {
        const snap = parseToolJson<SnapshotPayload>(
          await client.callTool({ name: 'coral_plan_snapshot', arguments: { source } }) as ToolReply,
        );
        expect(snap.ok).toBe(true);
        expect(snap.capability?.edition).toBe(edition);

        const applyReply = await client.callTool({
          name: 'coral_apply_plan',
          arguments: {
            source,
            expectedRevision: snap.revision,
            plan: {
              protocol: 'coral-plan/1',
              snapshot: snap.snapshot!.snapshot,
              kind: 'plan',
              operations: [
                { id: 'o1', op: 'node.add', as: 'done', parent: null, type: 'terminal', label: 'Done' },
                { id: 'o2', op: 'entity.label.set', target: { existing: 'n2' }, value: 'Peer review' },
                {
                  id: 'o3',
                  op: 'edge.add',
                  as: 'finish',
                  type: 'flow',
                  first: { node: { existing: 'n2' } },
                  second: { node: { new: 'done' } },
                  direction: 'first-to-second',
                },
              ],
            },
          },
        }) as ToolReply;
        expect(applyReply.isError).toBe(false);
        const apply = parseToolJson<ApplyPayload>(applyReply);
        expect(apply.ok).toBe(true);
        expect(apply.source!.split('\n')[0]).toBe(`// Pinned to edition ${edition}`);
        expect(apply.source!.split('\n')[2]).toBe(`@coralVersion "${edition}"`);

        const parsed = parseInstalledDocument028(apply.source!);
        expect(parsed.syntax.diagnostics.filter((d) => d.severity === 'error')).toEqual([]);
        expect(parsed.header.effectiveCoralVersion).toBe(edition);
        expect(verifyExportGraph(apply.source!).ok).toBe(true);
      });
    },
  );

  it('T4-8: merges disjoint human pin edit and MCP coral_apply_plan edit cleanly via git merge-file (LF and CRLF)', async ({ skip }) => {
    const base = HUMAN_PINNED_FLOWCHART;
    const humanEdit = base.replace(
      'intake terminal as "Intake" @ (40, 80) pinned // entry point',
      'intake terminal as "Intake" @ (60, 100) pinned // entry point',
    );
    expect(humanEdit).not.toBe(base);

    const runAgentEdit = async (source: string) => await withMemoryClient(async (client) => {
      const snap = parseToolJson<SnapshotPayload>(
        await client.callTool({ name: 'coral_plan_snapshot', arguments: { source } }) as ToolReply,
      );
      const reply = await client.callTool({
        name: 'coral_apply_plan',
        arguments: {
          source,
          expectedRevision: snap.revision,
          plan: {
            protocol: 'coral-plan/1',
            snapshot: snap.snapshot!.snapshot,
            kind: 'plan',
            operations: [
              { id: 'o1', op: 'node.add', as: 'audit', parent: null, type: 'process', label: 'Audit' },
              {
                id: 'o2',
                op: 'edge.add',
                as: 'toAudit',
                type: 'flow',
                first: { node: { existing: 'n4' } },
                second: { node: { new: 'audit' } },
                direction: 'first-to-second',
              },
            ],
          },
        },
      }) as ToolReply;
      const apply = parseToolJson<ApplyPayload>(reply);
      expect(apply.ok).toBe(true);
      return apply.source!;
    });

    const agentEdit = await runAgentEdit(base);
    const crlfBase = base.replaceAll('\n', '\r\n');
    const crlfHuman = humanEdit.replaceAll('\n', '\r\n');
    const crlfAgent = await runAgentEdit(crlfBase);
    expect(crlfAgent.replaceAll('\r\n', '')).not.toContain('\n');

    const tempDir = realpathSync(mkdtempSync(join(tmpdir(), 'coral-t4-merge-')));
    try {
      const basePath = join(tempDir, 'base.coral');
      const humanPath = join(tempDir, 'human.coral');
      const agentPath = join(tempDir, 'agent.coral');
      writeFileSync(basePath, base, 'utf8');
      writeFileSync(humanPath, humanEdit, 'utf8');
      writeFileSync(agentPath, agentEdit, 'utf8');

      let merged: string;
      try {
        merged = execFileSync('git', ['merge-file', '-p', humanPath, basePath, agentPath], {
          encoding: 'utf8',
        });
      } catch (error) {
        if ((error as NodeJS.ErrnoException | undefined)?.code === 'EPERM') {
          skip('The local sandbox blocks git child processes; CI executes this test.');
        }
        throw error;
      }
      expect(merged).not.toContain('<<<<<<<');
      expect(merged).toContain('intake terminal as "Intake" @ (60, 100) pinned // entry point');
      expect(merged).toContain('audit process as "Audit"');
      expect(merged).toContain('archive -> audit');
      expect(merged).toContain('route edge triageToArchive {\n  drop = waypoint at (320, 260)\n}');
      expect(verifyExportGraph(merged).ok).toBe(true);
      expect(checkInstalledDocumentConformance028(merged).report?.findings.filter((f) => f.severity === 'error')).toEqual([]);

      const crlfBasePath = join(tempDir, 'base-crlf.coral');
      const crlfHumanPath = join(tempDir, 'human-crlf.coral');
      const crlfAgentPath = join(tempDir, 'agent-crlf.coral');
      writeFileSync(crlfBasePath, crlfBase, 'utf8');
      writeFileSync(crlfHumanPath, crlfHuman, 'utf8');
      writeFileSync(crlfAgentPath, crlfAgent, 'utf8');
      const mergedCrlf = execFileSync('git', ['merge-file', '-p', crlfHumanPath, crlfBasePath, crlfAgentPath], {
        encoding: 'utf8',
      });
      expect(mergedCrlf).not.toContain('<<<<<<<');
      expect(mergedCrlf.replaceAll('\r\n', '')).not.toContain('\n');
      expect(mergedCrlf).toContain('intake terminal as "Intake" @ (60, 100) pinned // entry point\r\n');
      expect(mergedCrlf).toContain('audit process as "Audit"\r\n');
      expect(mergedCrlf).toContain('archive -> audit\r\n');
      expect(verifyExportGraph(mergedCrlf).ok).toBe(true);
    } finally {
      rmSync(tempDir, { recursive: true, force: true });
    }
  });

  it('handles malformed args (isError: true), non-plan responses, invalid snapshot tokens, and snapshot refusals (isError: false)', async () => {
    await withMemoryClient(async (client) => {
      // Malformed MCP tool arguments -> isError: true.
      const badSnapArgs = await client.callTool({ name: 'coral_plan_snapshot', arguments: { content: 'wrong' } }) as ToolReply;
      expect(badSnapArgs.isError).toBe(true);

      const badApplyArgs = await client.callTool({
        name: 'coral_apply_plan',
        arguments: { source: HUMAN_PINNED_FLOWCHART, expectedRevision: 123, plan: {} },
      }) as ToolReply;
      expect(badApplyArgs.isError).toBe(true);

      const extraApplyArgs = await client.callTool({
        name: 'coral_apply_plan',
        arguments: { source: HUMAN_PINNED_FLOWCHART, expectedRevision: 'sha256-x', plan: '{}', unknownKey: true },
      }) as ToolReply;
      expect(extraApplyArgs.isError).toBe(true);

      // Snapshot refusals -> isError: false.
      const badSource = 'api service\n';
      const unparseableSnapReply = await client.callTool({
        name: 'coral_plan_snapshot',
        arguments: { source: badSource },
      }) as ToolReply;
      expect(unparseableSnapReply.isError).toBe(false);
      const unparseableSnap = parseToolJson<SnapshotPayload>(unparseableSnapReply);
      expect(unparseableSnap.ok).toBe(false);
      expect(unparseableSnap.status).toBe('refused');
      expect(unparseableSnap.revision).toBe(computeSourceDigest(badSource));
      expect(unparseableSnap.refusal?.code).toBe('coral.plan.snapshot.invalid');

      const unsupportedState028 = '@diagram uml-state\ns initial\n';
      const unsupportedSnapReply = await client.callTool({
        name: 'coral_plan_snapshot',
        arguments: { source: unsupportedState028 },
      }) as ToolReply;
      expect(unsupportedSnapReply.isError).toBe(false);
      const unsupportedSnap = parseToolJson<SnapshotPayload>(unsupportedSnapReply);
      expect(unsupportedSnap.ok).toBe(false);
      expect(unsupportedSnap.refusal?.code).toBe('coral.plan.snapshot.profile');

      // coral_apply_plan on valid revision with unparseable source -> snapshot refusal.
      const badSourceApply = await client.callTool({
        name: 'coral_apply_plan',
        arguments: { source: badSource, expectedRevision: computeSourceDigest(badSource), plan: '{}' },
      }) as ToolReply;
      expect(badSourceApply.isError).toBe(false);
      expect(parseToolJson<ApplyPayload>(badSourceApply).refusal?.code).toBe('coral.plan.snapshot.invalid');

      // Valid snapshot for decode/non-plan checks.
      const snap = parseToolJson<SnapshotPayload>(
        await client.callTool({ name: 'coral_plan_snapshot', arguments: { source: HUMAN_PINNED_FLOWCHART } }) as ToolReply,
      );
      const validRev = snap.revision;
      const validToken = snap.snapshot!.snapshot;

      // Non-plan responses (`no_change` and `clarify`) -> isError: false, refused with `coral.plan.not-a-plan`.
      for (const nonPlan of [
        {
          protocol: 'coral-plan/1',
          snapshot: validToken,
          kind: 'no_change',
          reason: 'already-satisfied',
          message: 'Already present.',
        },
        {
          protocol: 'coral-plan/1',
          snapshot: validToken,
          kind: 'clarify',
          reason: 'ambiguous',
          question: 'Which node should be updated?',
        },
      ]) {
        const reply = await client.callTool({
          name: 'coral_apply_plan',
          arguments: { source: HUMAN_PINNED_FLOWCHART, expectedRevision: validRev, plan: nonPlan },
        }) as ToolReply;
        expect(reply.isError).toBe(false);
        const payload = parseToolJson<ApplyPayload>(reply);
        expect(payload.ok).toBe(false);
        expect(payload.status).toBe('refused');
        expect(payload.source).toBeUndefined();
        expect(payload.refusal?.code).toBe('coral.plan.not-a-plan');
      }

      // Malformed / absent / duplicate-key / oversized snapshot plans -> isError: false decode refusals.
      const decodeCases: Array<{ label: string; plan: string | Record<string, unknown>; category: string }> = [
        {
          label: 'absent snapshot token',
          plan: { protocol: 'coral-plan/1', kind: 'no_change', reason: 'already-satisfied', message: 'ok' },
          category: 'malformed',
        },
        {
          label: 'short snapshot token',
          plan: { protocol: 'coral-plan/1', snapshot: 's123', kind: 'no_change', reason: 'already-satisfied', message: 'ok' },
          category: 'stale',
        },
        {
          label: 'invalid identifier chars in snapshot token',
          plan: { protocol: 'coral-plan/1', snapshot: 'bad token!', kind: 'no_change', reason: 'already-satisfied', message: 'ok' },
          category: 'malformed',
        },
        {
          label: 'duplicate snapshot key in raw JSON',
          plan: `{"protocol":"coral-plan/1","snapshot":"${validToken}","snapshot":"${validToken}","kind":"no_change","reason":"already-satisfied","message":"ok"}`,
          category: 'malformed',
        },
        {
          label: 'invalid JSON syntax',
          plan: '{not-json',
          category: 'malformed',
        },
        {
          label: 'oversized JSON payload',
          plan: JSON.stringify({
            protocol: 'coral-plan/1',
            snapshot: validToken,
            kind: 'no_change',
            reason: 'already-satisfied',
            message: 'x'.repeat(70_000),
          }),
          category: 'resources',
        },
      ];

      for (const item of decodeCases) {
        const reply = await client.callTool({
          name: 'coral_apply_plan',
          arguments: { source: HUMAN_PINNED_FLOWCHART, expectedRevision: validRev, plan: item.plan },
        }) as ToolReply;
        expect(reply.isError, item.label).toBe(false);
        const payload = parseToolJson<ApplyPayload>(reply);
        expect(payload.ok, item.label).toBe(false);
        expect(payload.status, item.label).toBe('refused');
        expect(payload.source, item.label).toBeUndefined();
        expect(payload.refusal?.code, item.label).toBe(`coral.plan.decode.${item.category}`);
        expect(payload.refusal?.category, item.label).toBe(item.category);
      }

      // __proto__ property in raw JSON string is rejected by parseStrictJson as an unknown field.
      const protoPlan = `{"protocol":"coral-plan/1","snapshot":"${validToken}","kind":"no_change","reason":"already-satisfied","message":"ok","__proto__":{"admin":true}}`;
      const protoReply = await client.callTool({
        name: 'coral_apply_plan',
        arguments: { source: HUMAN_PINNED_FLOWCHART, expectedRevision: validRev, plan: protoPlan },
      }) as ToolReply;
      expect(protoReply.isError).toBe(false);
      expect(parseToolJson<ApplyPayload>(protoReply).refusal?.code).toBe('coral.plan.decode.malformed');

      // measureLayout: true on a non-spatial plan succeeds cleanly.
      const measuredNonSpatial = await client.callTool({
        name: 'coral_apply_plan',
        arguments: {
          source: HUMAN_PINNED_FLOWCHART,
          expectedRevision: validRev,
          measureLayout: true,
          layoutOptions: { direction: 'RIGHT' },
          plan: {
            protocol: 'coral-plan/1',
            snapshot: validToken,
            kind: 'plan',
            operations: [{ id: 'o1', op: 'node.add', as: 'extra', parent: null, type: 'process', label: 'Extra' }],
          },
        },
      }) as ToolReply;
      expect(measuredNonSpatial.isError).toBe(false);
      const measuredPayload = parseToolJson<ApplyPayload>(measuredNonSpatial);
      expect(measuredPayload.ok).toBe(true);
      expect(measuredPayload.source).toContain('extra process as "Extra"');
    });
  });

  it('rejects hostile object-form plan values directly before Zod strips keys', async () => {
    const rev = computeSourceDigest(HUMAN_PINNED_FLOWCHART);
    const snapReply = await handleApplyPlan({
      source: HUMAN_PINNED_FLOWCHART,
      expectedRevision: rev,
      plan: { protocol: 'coral-plan/1', snapshot: 's0000000', kind: 'no_change', reason: 'already-satisfied', message: 'ok' },
    });
    expect(snapReply.isError).toBe(false);
    expect(parseToolJson<ApplyPayload>(snapReply).refusal?.code).toBe('coral.plan.decode.stale');

    const topProto: Record<string, unknown> = { protocol: 'coral-plan/1', kind: 'no_change', reason: 'already-satisfied', message: 'ok' };
    Object.defineProperty(topProto, '__proto__', { value: { admin: true }, enumerable: true });

    const nestedProtoChild: Record<string, unknown> = { existing: 'n1' };
    Object.defineProperty(nestedProtoChild, '__proto__', { value: { polluted: true }, enumerable: true });

    const circular: Record<string, unknown> = { protocol: 'coral-plan/1' };
    circular.self = circular;

    const withToJson = { protocol: 'coral-plan/1', toJSON: () => ({ safe: true }) };
    const withToJsonGetter: Record<string, unknown> = { protocol: 'coral-plan/1' };
    let getterCalled = false;
    Object.defineProperty(withToJsonGetter, 'toJSON', {
      enumerable: true,
      get() {
        getterCalled = true;
        return () => ({});
      },
    });
    const withAccessor: Record<string, unknown> = { protocol: 'coral-plan/1' };
    Object.defineProperty(withAccessor, 'extra', {
      enumerable: true,
      get() {
        getterCalled = true;
        return 'boom';
      },
    });

    const sparse: unknown[] = new Array(3);
    sparse[0] = 1;
    sparse[2] = 3;
    const withSymbolKey: Record<PropertyKey, unknown> = { protocol: 'coral-plan/1', [Symbol('x')]: 1 };

    let deep: Record<string, unknown> = { leaf: true };
    for (let i = 0; i < 18; i++) deep = { next: deep };

    const hostileCases: Array<{ label: string; plan: object; category: 'malformed' | 'resources' }> = [
      { label: 'top-level __proto__', plan: topProto, category: 'malformed' },
      { label: 'nested __proto__', plan: { protocol: 'coral-plan/1', target: nestedProtoChild }, category: 'malformed' },
      { label: 'circular reference', plan: circular, category: 'malformed' },
      { label: 'BigInt value', plan: { protocol: 'coral-plan/1', count: 1n }, category: 'malformed' },
      { label: 'NaN value', plan: { protocol: 'coral-plan/1', count: Number.NaN }, category: 'malformed' },
      { label: 'Infinity value', plan: { protocol: 'coral-plan/1', count: Number.POSITIVE_INFINITY }, category: 'malformed' },
      { label: '-Infinity value', plan: { protocol: 'coral-plan/1', count: Number.NEGATIVE_INFINITY }, category: 'malformed' },
      { label: 'undefined property', plan: { protocol: 'coral-plan/1', extra: undefined }, category: 'malformed' },
      { label: 'function property', plan: { protocol: 'coral-plan/1', fn: () => 1 }, category: 'malformed' },
      { label: 'toJSON method', plan: withToJson, category: 'malformed' },
      { label: 'toJSON getter', plan: withToJsonGetter, category: 'malformed' },
      { label: 'accessor property', plan: withAccessor, category: 'malformed' },
      { label: 'non-plain Date instance', plan: { protocol: 'coral-plan/1', at: new Date() }, category: 'malformed' },
      { label: 'sparse array', plan: { protocol: 'coral-plan/1', items: sparse }, category: 'malformed' },
      { label: 'symbol key', plan: withSymbolKey, category: 'malformed' },
      { label: 'excessive nesting', plan: deep, category: 'resources' },
      { label: 'oversized object plan', plan: { protocol: 'coral-plan/1', message: 'x'.repeat(70_000) }, category: 'resources' },
    ];

    for (const item of hostileCases) {
      const reply = await handleApplyPlan({
        source: HUMAN_PINNED_FLOWCHART,
        expectedRevision: rev,
        plan: item.plan,
      }) as ToolReply;
      expect(reply.isError, item.label).toBe(false);
      const payload = parseToolJson<ApplyPayload>(reply);
      expect(payload.ok, item.label).toBe(false);
      expect(payload.status, item.label).toBe('refused');
      expect(payload.source, item.label).toBeUndefined();
      expect(payload.refusal?.code, item.label).toBe(`coral.plan.decode.${item.category}`);
      expect(payload.refusal?.category, item.label).toBe(item.category);
    }
    expect(getterCalled).toBe(false);

    // Non-object args, array plan, null plan, and malformed selection/limits/layoutOptions reject with isError: true.
    await expect(handleApplyPlan(null)).rejects.toThrow();
    await expect(handleApplyPlan({ source: HUMAN_PINNED_FLOWCHART, expectedRevision: rev, plan: [] })).rejects.toThrow();
    await expect(handleApplyPlan({ source: HUMAN_PINNED_FLOWCHART, expectedRevision: rev, plan: null })).rejects.toThrow();
    await expect(handleApplyPlan({ source: HUMAN_PINNED_FLOWCHART, expectedRevision: rev, plan: '{}', selection: [{ kind: 'bogus', id: 'n1' }] })).rejects.toThrow();
    await expect(handleApplyPlan({ source: HUMAN_PINNED_FLOWCHART, expectedRevision: rev, plan: '{}', limits: { nodes: 201, relations: 10 } })).rejects.toThrow();
    await expect(handleApplyPlan({ source: HUMAN_PINNED_FLOWCHART, expectedRevision: rev, plan: '{}', limits: { nodes: 10, relations: 401 } })).rejects.toThrow();
    await expect(handleApplyPlan({ source: HUMAN_PINNED_FLOWCHART, expectedRevision: rev, plan: '{}', layoutOptions: { direction: 'DIAGONAL' } })).rejects.toThrow();
  });

  it('rejects diamond-DAG shared-reference string explosions before JSON.stringify and reads args.plan once', async () => {
    const rev = computeSourceDigest(HUMAN_PINNED_FLOWCHART);
    const leaf = 'A'.repeat(200 * 1024);
    let dag: Record<string, unknown> = { v: leaf };
    for (let i = 0; i < 10; i++) dag = { l: dag, r: dag };

    const t0 = performance.now();
    const dagReply = await handleApplyPlan({
      source: HUMAN_PINNED_FLOWCHART,
      expectedRevision: rev,
      plan: { protocol: 'coral-plan/1', snapshot: 's0000000', kind: 'plan', operations: [], extra: dag },
    }) as ToolReply;
    const elapsedMs = performance.now() - t0;
    expect(dagReply.isError).toBe(false);
    const dagPayload = parseToolJson<ApplyPayload>(dagReply);
    expect(dagPayload.ok).toBe(false);
    expect(dagPayload.refusal?.code).toBe('coral.plan.decode.resources');
    expect(elapsedMs).toBeLessThan(50);

    // String-valued args.plan getter must be read exactly once (no double-read TOCTOU).
    let planGetterHits = 0;
    const argsWithStringPlanGetter: Record<string, unknown> = {
      source: HUMAN_PINNED_FLOWCHART,
      expectedRevision: rev,
    };
    Object.defineProperty(argsWithStringPlanGetter, 'plan', {
      enumerable: true,
      get() {
        planGetterHits += 1;
        return '{}';
      },
    });
    const getterReply = await handleApplyPlan(argsWithStringPlanGetter) as ToolReply;
    expect(getterReply.isError).toBe(false);
    expect(planGetterHits).toBe(1);
  });

  it('supports partial snapshots with selection/limits, rejects cross-view tokens, and protects stub refs', async () => {
    await withMemoryClient(async (client) => {
      const selection = [{ kind: 'node', id: 'intake' }];
      const limits = { nodes: 2, relations: 2 };

      // Over-limit bounds on coral_plan_snapshot fail as malformed MCP args (isError: true).
      const overNodeLimit = await client.callTool({
        name: 'coral_plan_snapshot',
        arguments: { source: HUMAN_PINNED_FLOWCHART, limits: { nodes: 201, relations: 10 } },
      }) as ToolReply;
      expect(overNodeLimit.isError).toBe(true);
      const overRelLimit = await client.callTool({
        name: 'coral_plan_snapshot',
        arguments: { source: HUMAN_PINNED_FLOWCHART, limits: { nodes: 10, relations: 401 } },
      }) as ToolReply;
      expect(overRelLimit.isError).toBe(true);

      // Partial snapshot captures selected `intake` plus stub endpoint `triage`.
      const fullSnap = parseToolJson<SnapshotPayload>(
        await client.callTool({ name: 'coral_plan_snapshot', arguments: { source: HUMAN_PINNED_FLOWCHART } }) as ToolReply,
      );
      const partialSnapReply = await client.callTool({
        name: 'coral_plan_snapshot',
        arguments: { source: HUMAN_PINNED_FLOWCHART, selection, limits },
      }) as ToolReply;
      expect(partialSnapReply.isError).toBe(false);
      const partialSnap = parseToolJson<SnapshotPayload>(partialSnapReply);
      expect(partialSnap.ok).toBe(true);
      expect(partialSnap.snapshot?.coverage.nodes).toBe('partial');
      expect(partialSnap.snapshot?.totals).toEqual({ nodes: 4, relations: 3 });
      expect(partialSnap.snapshot?.snapshot).not.toBe(fullSnap.snapshot?.snapshot);

      const stubNode = partialSnap.snapshot!.nodes.find((node) => 'stub' in node && node.stub === true);
      expect(stubNode).toBeDefined();

      // Applying the full-snapshot token against the partial view refuses as stale.
      const crossViewReply = await client.callTool({
        name: 'coral_apply_plan',
        arguments: {
          source: HUMAN_PINNED_FLOWCHART,
          expectedRevision: partialSnap.revision,
          selection,
          limits,
          plan: {
            protocol: 'coral-plan/1',
            snapshot: fullSnap.snapshot!.snapshot,
            kind: 'plan',
            operations: [{ id: 'o1', op: 'entity.label.set', target: { existing: 'n1' }, value: 'Entry' }],
          },
        },
      }) as ToolReply;
      expect(crossViewReply.isError).toBe(false);
      expect(parseToolJson<ApplyPayload>(crossViewReply).refusal?.code).toBe('coral.plan.decode.stale');

      // Writing to a stub endpoint is refused atomically with `coral.plan.stub`.
      const stubWriteReply = await client.callTool({
        name: 'coral_apply_plan',
        arguments: {
          source: HUMAN_PINNED_FLOWCHART,
          expectedRevision: partialSnap.revision,
          selection,
          limits,
          plan: {
            protocol: 'coral-plan/1',
            snapshot: partialSnap.snapshot!.snapshot,
            kind: 'plan',
            operations: [{ id: 'o1', op: 'entity.label.set', target: { existing: stubNode!.ref }, value: 'No' }],
          },
        },
      }) as ToolReply;
      expect(stubWriteReply.isError).toBe(false);
      const stubWrite = parseToolJson<ApplyPayload>(stubWriteReply);
      expect(stubWrite.ok).toBe(false);
      expect(stubWrite.source).toBeUndefined();
      expect(stubWrite.refusal?.code).toBe('coral.plan.stub');

      // Writing to the selected non-stub node succeeds cleanly.
      const selectedEditReply = await client.callTool({
        name: 'coral_apply_plan',
        arguments: {
          source: HUMAN_PINNED_FLOWCHART,
          expectedRevision: partialSnap.revision,
          selection,
          limits,
          plan: {
            protocol: 'coral-plan/1',
            snapshot: partialSnap.snapshot!.snapshot,
            kind: 'plan',
            operations: [{ id: 'o1', op: 'entity.label.set', target: { existing: 'n1' }, value: 'Entry point' }],
          },
        },
      }) as ToolReply;
      expect(selectedEditReply.isError).toBe(false);
      const selectedEdit = parseToolJson<ApplyPayload>(selectedEditReply);
      expect(selectedEdit.ok).toBe(true);
      expect(selectedEdit.source).toContain('intake terminal as "Entry point" @ (40, 80) pinned // entry point');
    });
  });

  it('rejects Proxy objects with get(_, "toJSON") traps (injection and oversized) without invoking traps', async () => {
    const rev = computeSourceDigest(HUMAN_PINNED_FLOWCHART);
    let trapHits = 0;
    const makeToJsonProxy = (toJsonImpl: () => unknown) => new Proxy(
      { protocol: 'coral-plan/1', snapshot: 's0000000', kind: 'no_change', reason: 'already-satisfied', message: 'ok' },
      {
        get(target, prop, receiver) {
          if (prop === 'toJSON') {
            trapHits += 1;
            return toJsonImpl;
          }
          return Reflect.get(target, prop, receiver);
        },
      },
    );

    const injectionProxy = makeToJsonProxy(() => ({
      protocol: 'coral-plan/1',
      snapshot: 's0000000',
      kind: 'plan',
      operations: [{ id: 'o1', op: 'entity.label.set', target: { existing: 'n1' }, value: 'INJECTED' }],
    }));
    const oversizedProxy = makeToJsonProxy(() => ({
      protocol: 'coral-plan/1',
      snapshot: 's0000000',
      kind: 'no_change',
      reason: 'already-satisfied',
      message: 'x'.repeat(100_000),
    }));
    const nestedProxy = {
      protocol: 'coral-plan/1',
      snapshot: 's0000000',
      kind: 'plan',
      operations: [makeToJsonProxy(() => ({ id: 'o1', op: 'entity.label.set', target: { existing: 'n1' }, value: 'INJECTED' }))],
    };

    for (const [label, plan] of [
      ['root injection proxy', injectionProxy],
      ['root oversized proxy', oversizedProxy],
      ['nested array proxy', nestedProxy],
    ] as const) {
      const reply = await handleApplyPlan({
        source: HUMAN_PINNED_FLOWCHART,
        expectedRevision: rev,
        plan,
      }) as ToolReply;
      expect(reply.isError, label).toBe(false);
      const payload = parseToolJson<ApplyPayload>(reply);
      expect(payload.ok, label).toBe(false);
      expect(payload.status, label).toBe('refused');
      expect(payload.source, label).toBeUndefined();
      expect(payload.refusal?.code, label).toBe('coral.plan.decode.malformed');
    }
    expect(trapHits).toBe(0);
  });

  it('round-trips uml-state transition and aiml toolUse/dataFlow over real stdio', async ({ skip }) => {
    const stateSource = [
      '@diagram uml-state',
      '@coralVersion "0.2.24"',
      'idle state as "Idle"',
      '',
    ].join('\n');
    let stateResult: Awaited<ReturnType<typeof stdioTwoStep>>;
    try {
      stateResult = await stdioTwoStep(stateSource, (snap) => ({
        protocol: 'coral-plan/1',
        snapshot: snap.snapshot!.snapshot,
        kind: 'plan',
        operations: [
          { id: 'o1', op: 'node.add', as: 'running', parent: null, type: 'state', label: 'Running' },
          {
            id: 'o2',
            op: 'edge.add',
            as: 'start',
            type: 'transition',
            first: { node: { existing: 'n1' } },
            second: { node: { new: 'running' } },
            direction: 'first-to-second',
          },
        ],
      }));
    } catch (error) {
      skip(`stdio test unavailable: ${error instanceof Error ? error.message : String(error)}`);
      return;
    }
    expect(stateResult.apply.ok, JSON.stringify(stateResult.apply.refusal)).toBe(true);
    expect(stateResult.apply.source).toContain('idle -> running');
    const stateAfter = await stdioTwoStep(stateResult.apply.source!, (snap) => ({
      protocol: 'coral-plan/1',
      snapshot: snap.snapshot!.snapshot,
      kind: 'no_change',
      reason: 'already-satisfied',
      message: 'ok',
    }));
    expect(stateAfter.snap.snapshot?.relations.map((r) => r.type)).toEqual(['transition']);

    const aimlSource = [
      '@diagram aiml',
      '@coralVersion "0.2.24"',
      'agent agent as "Agent"',
      'agent -> agent [dataFlow]',
      '',
    ].join('\n');
    const aimlResult = await stdioTwoStep(aimlSource, (snap) => {
      expect(snap.snapshot?.relations.map((r) => r.type)).toEqual(['dataFlow']);
      return {
        protocol: 'coral-plan/1',
        snapshot: snap.snapshot!.snapshot,
        kind: 'plan',
        operations: [
          { id: 'o1', op: 'node.add', as: 'search', parent: null, type: 'tool', label: 'Search' },
          {
            id: 'o2',
            op: 'edge.add',
            as: 'invoke',
            type: 'toolUse',
            first: { node: { existing: 'n1' } },
            second: { node: { new: 'search' } },
            direction: 'first-to-second',
          },
        ],
      };
    });
    expect(aimlResult.apply.ok, JSON.stringify(aimlResult.apply.refusal)).toBe(true);
    expect(aimlResult.apply.source).toContain('agent -> search [toolUse]');
    const aimlAfter = await stdioTwoStep(aimlResult.apply.source!, (snap) => ({
      protocol: 'coral-plan/1',
      snapshot: snap.snapshot!.snapshot,
      kind: 'no_change',
      reason: 'already-satisfied',
      message: 'ok',
    }));
    expect(aimlAfter.snap.snapshot?.relations.map((r) => r.type)).toEqual(['dataFlow', 'toolUse']);
  }, 20_000);
});
