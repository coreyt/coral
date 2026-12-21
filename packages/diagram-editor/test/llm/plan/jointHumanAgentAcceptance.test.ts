import { describe, expect, it } from 'vitest';
import {
  checkInstalledDocumentConformance028,
  parseInstalledDocument028,
  projectInstalledSourceToSuccessor028,
} from '@coral-viz/render';
import {
  canonicalJson,
  editSourceOwnedNodeLabel028,
  setSourceOwnedNodePosition028,
  sourceOwnedGraphForExport028,
} from '../../../src/sourceOwnedEdits028';
import { decodePlanResponse, PlanDecodeError } from '../../../src/llm/plan/decode';
import { executePlan, type ExecutionResult } from '../../../src/llm/plan/execute';
import {
  capturePlanSnapshot,
  planCaptureIsCurrent,
  preorder,
  type PlanCapture,
} from '../../../src/llm/plan/snapshot';
import { executePlanWithGeometry, previewGeometry } from '../../../src/llm/plan/spatial';
import {
  diffPlanDocuments,
  planStageIsOpen,
  stagePlan,
  type PlanBase,
  type PlanStage,
} from '../../../src/llm/plan/stage';
import type { SpatialRect } from '../../../src/llm/spatial/types';

/**
 * Executable joint human+agent acceptance fixtures (T4, UN-03, UN-09, REQ-A2,
 * REQ-F3). These tests lock the 0.2.22 baseline contract that the promoted
 * `@coral-viz/language/plan` mutation kernel and future 0.2.24 (`coral_apply_plan`)
 * / 0.2.26 (canvas edge waypoints & visual sequence) consumers must preserve.
 */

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

const measureRight = previewGeometry({ direction: 'RIGHT', svgOptions: {} });

function captureOrThrow(
  source: string,
  revisions: { sourceRevision?: number; geometryRevision?: number } = {},
): PlanCapture {
  const result = capturePlanSnapshot({
    source,
    sourceRevision: revisions.sourceRevision ?? 1,
    ...(revisions.geometryRevision !== undefined
      ? { geometryRevision: revisions.geometryRevision }
      : {}),
    requestId: 'joint-acceptance',
  });
  if (!result.ok) {
    throw new Error(`${result.refusal.code}: ${result.refusal.message}`);
  }
  return result.capture;
}

function rawPlanJson(snapshotToken: string, operations: Record<string, unknown>[]): string {
  return JSON.stringify({
    protocol: 'coral-plan/1',
    snapshot: snapshotToken,
    kind: 'plan',
    operations: operations.map((op, index) => ({ id: `o${index + 1}`, ...op })),
  });
}

function expectCompiled(result: ExecutionResult) {
  if (!result.ok) {
    throw new Error(`Expected compilation, got ${result.refusal.code}: ${result.refusal.message}`);
  }
  return result.execution;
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

function rectsOverlap(a: SpatialRect, b: SpatialRect, tolerance = 0.5): boolean {
  return (
    a.x < b.x + b.width - tolerance &&
    b.x < a.x + a.width - tolerance &&
    a.y < b.y + b.height - tolerance &&
    b.y < a.y + a.height - tolerance
  );
}

describe('joint human+agent acceptance fixtures (T4 / REQ-A2 / REQ-F3)', () => {
  it('T4-1: preserves comments, blank lines, IDs, pins (0 px drift), and authored routes across an agent semantic edit', async () => {
    // Baseline verification: fixture parses cleanly at 0.2.21 with authored route intact.
    const parsedBase = parseInstalledDocument028(HUMAN_PINNED_FLOWCHART);
    expect(parsedBase.syntax.diagnostics.filter((d) => d.severity === 'error')).toEqual([]);
    expect(parsedBase.header.effectiveCoralVersion).toBe('0.2.21');

    const captured = captureOrThrow(HUMAN_PINNED_FLOWCHART, {
      sourceRevision: 1,
      geometryRevision: 1,
    });
    const baseGeometry = await measureRight(captured.graph, HUMAN_PINNED_FLOWCHART);

    // Agent submits a raw `coral-plan/1` JSON response adding a node, updating a label, and adding an edge.
    const raw = rawPlanJson(captured.token, [
      {
        op: 'node.add',
        as: 'audit',
        parent: null,
        type: 'process',
        label: 'Compliance check',
      },
      {
        op: 'entity.label.set',
        target: { existing: 'n3' },
        value: 'Fulfill verified order',
      },
      {
        op: 'edge.add',
        as: 'toAudit',
        type: 'flow',
        first: { node: { existing: 'n3' } },
        second: { node: { new: 'audit' } },
        direction: 'first-to-second',
        label: 'log',
      },
    ]);

    const decoded = decodePlanResponse(raw, captured.view);
    const execution = expectCompiled(executePlan(captured, decoded));

    // (a) Byte-exact preservation outside targeted spans (comments, blank lines, IDs, pins).
    const expectedSource =
      HUMAN_PINNED_FLOWCHART.replace(
        'fulfill process as "Fulfill order" @ (520, 80) pinned',
        'fulfill process as "Fulfill verified order" @ (520, 80) pinned',
      ) +
      'complianceCheck process as "Compliance check"\n' +
      'fulfill -> complianceCheck as "log"\n';
    expect(execution.source).toBe(expectedSource);

    // 0 px pin drift in both projected graph coordinates and measured SVG layout geometry.
    const nodesAfter = new Map(preorder(execution.graph.nodes).map((node) => [node.id, node]));
    const pinnedExpected: Record<string, { x: number; y: number }> = {
      intake: { x: 40, y: 80 },
      triage: { x: 260, y: 80 },
      fulfill: { x: 520, y: 80 },
      archive: { x: 520, y: 260 },
    };
    for (const [id, coords] of Object.entries(pinnedExpected)) {
      expect(nodesAfter.get(id)?.position).toEqual(coords);
      expect(nodesAfter.get(id)?.pinned).toBe(true);
    }

    const afterGeometry = await measureRight(execution.graph, execution.source);
    for (const id of ['intake', 'triage', 'fulfill', 'archive'] as const) {
      const baseRect = expectFiniteRect(baseGeometry.get(id));
      const afterRect = expectFiniteRect(afterGeometry.get(id));
      expect(afterRect.x).toBe(baseRect.x);
      expect(afterRect.y).toBe(baseRect.y);
    }

    // (b) Untouched authored route block bytes and projected routeIntent remain identical.
    expect(execution.source).toContain(
      '// Authored route keeping rejection leg clear of fulfillment\n' +
        'route edge triageToArchive {\n' +
        '  drop = waypoint at (320, 260)\n' +
        '}\n',
    );
    const baseRoute = captured.graph.edges.find((e) => e.id === 'triageToArchive')?.routeIntent;
    const afterRoute = execution.graph.edges.find((e) => e.id === 'triageToArchive')?.routeIntent;
    expect(baseRoute).toEqual({
      waypoints: [
        {
          id: 'drop',
          placement: { kind: 'absolute', position: { x: 320, y: 260 } },
        },
      ],
    });
    expect(afterRoute).toEqual(baseRoute);

    // (c) Candidate reparses cleanly and passes export and conformance admission gates.
    const reparsed = projectInstalledSourceToSuccessor028(execution.source);
    expect(reparsed.diagnostics).toEqual([]);
    expect(canonicalJson(reparsed.graph)).toBe(canonicalJson(execution.graph));
    expect(() =>
      sourceOwnedGraphForExport028(execution.source, execution.source, execution.graph),
    ).not.toThrow();

    const conformance = checkInstalledDocumentConformance028(execution.source);
    expect(conformance.report?.findings.filter((f) => f.severity === 'error')).toEqual([]);

    // (d) Structured diff matches exact added/updated entities with zero untouched drift.
    const diff = diffPlanDocuments(captured.graph, execution.graph);
    expect(diff).toEqual([
      {
        change: 'changed',
        kind: 'node',
        id: 'fulfill',
        type: 'process',
        label: 'Fulfill verified order',
        fields: [
          {
            field: 'label',
            before: 'Fulfill order',
            after: 'Fulfill verified order',
          },
        ],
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
  });

  it('T4-2: rejects stale revisions atomically with zero mutation when human edits source after snapshot', async () => {
    const captured = captureOrThrow(HUMAN_PINNED_FLOWCHART, {
      sourceRevision: 1,
      geometryRevision: 1,
    });

    // Simulate a human source-owned edit (renaming and re-pinning a node) after snapshot capture.
    const humanRenamed = editSourceOwnedNodeLabel028(
      HUMAN_PINNED_FLOWCHART,
      'archive',
      'Cold storage',
    );
    const humanEdited = setSourceOwnedNodePosition028(
      humanRenamed,
      'archive',
      { x: 540, y: 280 },
      { pinned: true },
    );
    expect(humanEdited).not.toBe(HUMAN_PINNED_FLOWCHART);

    // Revision guard detects source edit, content drift without revision bump, and geometry bump.
    const staleBase: PlanBase = {
      source: humanEdited,
      sourceRevision: 2,
      geometryRevision: 1,
    };
    expect(planCaptureIsCurrent(captured, staleBase)).toBe(false);
    expect(
      planCaptureIsCurrent(captured, {
        source: humanEdited,
        sourceRevision: 1,
        geometryRevision: 1,
      }),
    ).toBe(false);
    expect(
      planCaptureIsCurrent(captured, {
        source: HUMAN_PINNED_FLOWCHART,
        sourceRevision: 1,
        geometryRevision: 2,
      }),
    ).toBe(false);

    // Staging against the updated live base rejects atomically with `coral.plan.stale` and no open stage.
    const decoded = decodePlanResponse(
      rawPlanJson(captured.token, [
        { op: 'node.add', as: 'audit', parent: null, type: 'process', label: 'Audit' },
      ]),
      captured.view,
    );
    const staged = await stagePlan(captured, decoded, () => staleBase);
    expect(staged).toEqual({
      status: 'refused',
      refusal: {
        code: 'coral.plan.stale',
        message: 'The diagram changed after this request; ask again.',
      },
    });
    expect(planStageIsOpen(staged as unknown as PlanStage)).toBe(false);

    // A response carrying a mismatched snapshot token is rejected at decode time as `stale`.
    const wrongToken = captured.token === 's0000000' ? 's0000001' : 's0000000';
    try {
      decodePlanResponse(
        rawPlanJson(wrongToken, [
          { op: 'node.add', as: 'audit', parent: null, type: 'process', label: 'Audit' },
        ]),
        captured.view,
      );
      expect.unreachable('mismatched snapshot token must throw PlanDecodeError');
    } catch (error) {
      expect(error).toBeInstanceOf(PlanDecodeError);
      expect((error as PlanDecodeError).category).toBe('stale');
    }
  });

  it('T4-3: refuses multi-operation conflicting or invalid agent plans atomically with zero partial mutation', async () => {
    const captured = captureOrThrow(HUMAN_PINNED_FLOWCHART, {
      sourceRevision: 1,
      geometryRevision: 1,
    });
    const originalGraphJson = canonicalJson(captured.graph);
    const currentBase: PlanBase = {
      source: HUMAN_PINNED_FLOWCHART,
      sourceRevision: 1,
      geometryRevision: 1,
    };

    // Case A: op 1 is valid (`node.add`), op 2 violates decision semantic ports (`maybe` does not exist).
    const invalidPortPlan = decodePlanResponse(
      rawPlanJson(captured.token, [
        { op: 'node.add', as: 'audit', parent: null, type: 'process', label: 'Audit' },
        {
          op: 'edge.add',
          as: 'badPort',
          type: 'flow',
          first: { node: { existing: 'n2' }, port: 'maybe' },
          second: { node: { new: 'audit' } },
          direction: 'first-to-second',
        },
      ]),
      captured.view,
    );
    const portResult = executePlan(captured, invalidPortPlan);
    expect(portResult.ok).toBe(false);
    if (!portResult.ok) {
      expect(portResult.refusal.code).toBe('coral.editor.source-edge.port');
      expect(portResult.refusal.operation).toBe('o2');
    }
    const stagedPort = await stagePlan(captured, invalidPortPlan, () => currentBase);
    expect(stagedPort.status).toBe('refused');
    expect(planStageIsOpen(stagedPort as unknown as PlanStage)).toBe(false);

    // Case B: op 1 is valid (`node.add`), op 2 attempts non-cascading removal of a connected node.
    const connectedRemovePlan = decodePlanResponse(
      rawPlanJson(captured.token, [
        { op: 'node.add', as: 'audit', parent: null, type: 'process', label: 'Audit' },
        { op: 'node.remove', target: { existing: 'n2' } },
      ]),
      captured.view,
    );
    const depResult = executePlan(captured, connectedRemovePlan);
    expect(depResult.ok).toBe(false);
    if (!depResult.ok) {
      expect(depResult.refusal.code).toBe('coral.plan.dependency');
      expect(depResult.refusal.operation).toBe('o2');
      expect(depResult.refusal.refs).toEqual(['e1', 'e2', 'e3']);
    }
    const stagedDep = await stagePlan(captured, connectedRemovePlan, () => currentBase);
    expect(stagedDep.status).toBe('refused');
    expect(planStageIsOpen(stagedDep as unknown as PlanStage)).toBe(false);

    // Case C: op 1 is valid (`node.add`), op 2 reuses the same handle or targets a missing endpoint.
    const duplicateHandleRaw = rawPlanJson(captured.token, [
      { op: 'node.add', as: 'audit', parent: null, type: 'process', label: 'Audit' },
      { op: 'node.add', as: 'audit', parent: null, type: 'process', label: 'Duplicate' },
    ]);
    try {
      decodePlanResponse(duplicateHandleRaw, captured.view);
      expect.unreachable('duplicate handle must throw PlanDecodeError');
    } catch (error) {
      expect(error).toBeInstanceOf(PlanDecodeError);
      expect((error as PlanDecodeError).category).toBe('bad-references');
    }

    const missingEndpointRaw = rawPlanJson(captured.token, [
      { op: 'node.add', as: 'audit', parent: null, type: 'process', label: 'Audit' },
      {
        op: 'edge.add',
        as: 'dangling',
        type: 'flow',
        first: { node: { new: 'audit' } },
        second: { node: { existing: 'n999' } },
        direction: 'first-to-second',
      },
    ]);
    try {
      decodePlanResponse(missingEndpointRaw, captured.view);
      expect.unreachable('missing endpoint must throw PlanDecodeError');
    } catch (error) {
      expect(error).toBeInstanceOf(PlanDecodeError);
      expect((error as PlanDecodeError).category).toBe('bad-references');
    }

    // Atomic zero-mutation check: captured authority graph was never mutated in place.
    expect(canonicalJson(captured.graph)).toBe(originalGraphJson);
  });

  it('T4-4: places a new node via layout.relative while keeping pinned nodes invariant and preserving canvas positions via keepCanvas', async () => {
    const source = [
      '@diagram flowchart',
      '@coralVersion "0.2.21"',
      'intake terminal as "Intake" @ (40, 80) pinned',
      'triage process as "Triage" @ (280, 80) pinned',
      'notes process as "Notes"',
      'intake -> triage',
      '',
    ].join('\n');

    const captured = captureOrThrow(source, { sourceRevision: 1, geometryRevision: 1 });
    const measuredBase = await measureRight(captured.graph, source);
    const intakeBase = expectFiniteRect(measuredBase.get('intake'));
    const triageBase = expectFiniteRect(measuredBase.get('triage'));
    const notesBase = expectFiniteRect(measuredBase.get('notes'));

    // Simulate the canvas showing unpinned `notes` displaced away from default auto-layout.
    const shown = new Map(measuredBase);
    const shiftedNotes: SpatialRect = {
      ...notesBase,
      x: 560,
      y: 260,
    };
    shown.set('notes', shiftedNotes);

    const decoded = decodePlanResponse(
      rawPlanJson(captured.token, [
        { op: 'node.add', as: 'audit', parent: null, type: 'process', label: 'Audit' },
        {
          op: 'layout.relative',
          subject: { new: 'audit' },
          target: { existing: 'n2' },
          relation: 'below',
          spacing: 'normal',
        },
      ]),
      captured.view,
    );

    const execution = expectCompiled(
      await executePlanWithGeometry(captured, decoded, measureRight, shown),
    );

    // Pinned nodes keep exact authored bytes and 0 px coordinate drift.
    expect(execution.source).toContain('intake terminal as "Intake" @ (40, 80) pinned\n');
    expect(execution.source).toContain('triage process as "Triage" @ (280, 80) pinned\n');

    // Unpinned canvas node was anchored at its displayed canvas coordinates via keepCanvas without becoming pinned.
    expect(execution.anchored).toContain('notes');
    const notesLine = execution.source
      .split('\n')
      .find((line) => line.startsWith('notes process as "Notes"'));
    expect(notesLine).toBeDefined();
    expect(notesLine).not.toContain('pinned');
    const nodesAfter = new Map(preorder(execution.graph.nodes).map((node) => [node.id, node]));
    expect(nodesAfter.get('notes')?.pinned).toBeFalsy();

    // New node receives valid authored coordinates satisfying `below` + `normal` (32 units) with zero overlap.
    expect(execution.source).toMatch(/audit process as "Audit" @ \(-?[\d.]+, -?[\d.]+\)\n$/);
    const finalGeometry = await measureRight(execution.graph, execution.source);

    const intakeRect = expectFiniteRect(finalGeometry.get('intake'));
    const triageRect = expectFiniteRect(finalGeometry.get('triage'));
    const auditRect = expectFiniteRect(finalGeometry.get('audit'));
    const notesRect = expectFiniteRect(finalGeometry.get('notes'));

    expect(intakeRect.x).toBe(intakeBase.x);
    expect(intakeRect.y).toBe(intakeBase.y);
    expect(triageRect.x).toBe(triageBase.x);
    expect(triageRect.y).toBe(triageBase.y);
    expect(Math.abs(notesRect.x - shiftedNotes.x)).toBeLessThanOrEqual(0.5);
    expect(Math.abs(notesRect.y - shiftedNotes.y)).toBeLessThanOrEqual(0.5);
    expect(Math.abs(auditRect.y - (triageRect.y + triageRect.height) - 32)).toBeLessThanOrEqual(
      0.5,
    );
    expect(
      Math.abs(auditRect.x + auditRect.width / 2 - (triageRect.x + triageRect.width / 2)),
    ).toBeLessThanOrEqual(0.5);

    const allIds = [...finalGeometry.keys()].sort();
    expect(allIds).toEqual(['audit', 'intake', 'notes', 'triage']);
    for (let i = 0; i < allIds.length; i++) {
      for (let j = i + 1; j < allIds.length; j++) {
        expect(
          rectsOverlap(
            expectFiniteRect(finalGeometry.get(allIds[i]!)),
            expectFiniteRect(finalGeometry.get(allIds[j]!)),
          ),
        ).toBe(false);
      }
    }
  });

  it.each(['0.2.21', '0.2.14'] as const)(
    'T4-5: preserves exact @coralVersion "%s" header across plan execution',
    (edition) => {
      const source = [
        `// Pinned to edition ${edition}`,
        '@diagram flowchart',
        `@coralVersion "${edition}"`,
        'start terminal as "Start" @ (40, 40) pinned',
        'review process as "Review"',
        'start -> review',
        '',
      ].join('\n');

      const captured = captureOrThrow(source);
      const decoded = decodePlanResponse(
        rawPlanJson(captured.token, [
          { op: 'node.add', as: 'done', parent: null, type: 'terminal', label: 'Done' },
          { op: 'entity.label.set', target: { existing: 'n2' }, value: 'Peer review' },
          {
            op: 'edge.add',
            as: 'finish',
            type: 'flow',
            first: { node: { existing: 'n2' } },
            second: { node: { new: 'done' } },
            direction: 'first-to-second',
          },
        ]),
        captured.view,
      );

      const execution = expectCompiled(executePlan(captured, decoded));
      expect(execution.source.split('\n')[0]).toBe(`// Pinned to edition ${edition}`);
      expect(execution.source.split('\n')[2]).toBe(`@coralVersion "${edition}"`);

      const parsed = parseInstalledDocument028(execution.source);
      expect(parsed.syntax.diagnostics.filter((d) => d.severity === 'error')).toEqual([]);
      expect(parsed.header.effectiveCoralVersion).toBe(edition);
      expect(() =>
        sourceOwnedGraphForExport028(execution.source, execution.source, execution.graph),
      ).not.toThrow();
    },
  );
});
