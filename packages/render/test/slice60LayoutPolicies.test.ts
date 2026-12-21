import { describe, expect, it } from 'vitest';
import type { GraphIR } from '@graph-ir/core';
import type { Obstacle } from 'libavoided-js';
import {
  resolveEffectiveEdgeRouting0221,
  resolveLayoutPolicy0221,
  resolveSpatialLayout,
  validateRouteSections,
  type LayoutDirection,
  type Point,
  type ResolvedEdgeRoute,
} from '../src/layout/index.js';
import {
  coordinateBatchRoutes0211,
  coordinateNonOrthogonalRoutes0221,
  routeOrthogonalBatchFallback0221,
  type BatchNodeInfo0211,
  type BatchRouterContext0211,
} from '../src/layout/batchRouter0211.js';
import { alignVisualFlow0210, type AlignableRect } from '../src/layout/visualFlowAlign0210.js';
import { alignFlowchartSpine0211 } from '../src/layout/flowchartSpineAlign0211.js';
import { completeSpatialSource029 } from './helpers/spatialQuality029.js';

const SPATIAL_NOTATIONS = [
  'flowchart',
  'architecture',
  'aiml',
  'data-engineering',
  'bpmn',
  'code',
  'block',
  'sketch',
  'uml-class',
  'infrastructure',
  'erd',
  'uml-state',
] as const;

function makeRect(id: string, x: number, y: number, width = 120, height = 60): AlignableRect {
  return {
    id,
    position: { x, y },
    absolutePosition: { x, y },
    width,
    height,
    fixed: false,
  };
}

function makeNodeInfo(rects: Map<string, AlignableRect>, id: string): BatchNodeInfo0211 | undefined {
  const r = rects.get(id);
  if (!r) return undefined;
  return {
    shapeId: 'rectangle',
    frame: { x: r.absolutePosition.x, y: r.absolutePosition.y, width: r.width, height: r.height },
    hasBottomCaption: false,
    isContainer: false,
  };
}

function sectionPoints(route: ResolvedEdgeRoute): Point[] {
  return route.sections.flatMap((s, i) =>
    i === 0 ? [s.startPoint, ...s.bendPoints, s.endPoint] : [...s.bendPoints, s.endPoint],
  );
}

function interiorAngleDeg(a: Point, b: Point, c: Point): number {
  const ux = a.x - b.x;
  const uy = a.y - b.y;
  const vx = c.x - b.x;
  const vy = c.y - b.y;
  const lu = Math.hypot(ux, uy);
  const lv = Math.hypot(vx, vy);
  if (lu <= 1e-6 || lv <= 1e-6) return 0;
  const cos = Math.max(-1, Math.min(1, (ux * vx + uy * vy) / (lu * lv)));
  return (Math.acos(cos) * 180) / Math.PI;
}

describe('Slice 60 layout policies, polyline/splines, alignment, and bounded batch fallback', () => {
  describe('AC-60.1: non-hashed layoutPolicies.ts', () => {
    it('covers all 12 spatial notations with consistent policy flags', () => {
      for (const notation of SPATIAL_NOTATIONS) {
        const policy = resolveLayoutPolicy0221(notation, '0.2.21');
        expect(policy.notationId).toBe(notation);
        expect(policy.enableBatchRouter).toBe(true);
      }
      expect(resolveLayoutPolicy0221('architecture', '0.2.21').breakNestedContainerCycles).toBe(true);
      expect(resolveLayoutPolicy0221('infrastructure', '0.2.21').breakNestedContainerCycles).toBe(true);
      expect(resolveLayoutPolicy0221('flowchart', '0.2.21').breakNestedContainerCycles).toBe(false);
      expect(resolveLayoutPolicy0221('code', '0.2.21').elkSpacingDefaults['elk.layered.spacing.edgeNodeBetweenLayers']).toBe(28);
      expect(resolveLayoutPolicy0221('aiml', '0.2.21').elkSpacingDefaults['elk.layered.spacing.edgeEdgeBetweenLayers']).toBe(16);
      expect(resolveLayoutPolicy0221('uml-class', '0.2.21').rankReverseGeneralizations).toBe(true);
      expect(resolveLayoutPolicy0221('uml-class', '0.2.21').enableBatchRouter).toBe(true);
    });

    it('reconciles block/architecture/erd to orthogonal in 0.2.14+ while honoring explicit overrides', () => {
      for (const notation of ['block', 'architecture', 'erd'] as const) {
        expect(resolveEffectiveEdgeRouting0221({ notationId: notation, edition: '0.2.14' })).toBe('orthogonal');
        expect(resolveEffectiveEdgeRouting0221({ notationId: notation, edition: '0.2.21' })).toBe('orthogonal');
        expect(resolveEffectiveEdgeRouting0221({ notationId: notation, edition: '0.2.21', authoredEdgeRouting: 'POLYLINE' })).toBe('polyline');
        expect(resolveEffectiveEdgeRouting0221({ notationId: notation, edition: '0.2.21', authoredEdgeRouting: 'SPLINES' })).toBe('splines');
        expect(resolveEffectiveEdgeRouting0221({ notationId: notation, edition: '0.2.21', authoredEdgeRouting: 'SPLINE' })).toBe('splines');
      }
      expect(resolveEffectiveEdgeRouting0221({ notationId: 'block', edition: '0.2.8' })).toBe('polyline');
      expect(resolveEffectiveEdgeRouting0221({ notationId: 'sketch', edition: '0.2.21' })).toBe('splines');
      expect(resolveEffectiveEdgeRouting0221({ notationId: 'sketch', edition: '0.2.21', authoredEdgeRouting: 'ORTHOGONAL' })).toBe('orthogonal');
    });

    it('keeps nested VPC/subnet cycle container order left-to-right in infrastructure', async () => {
      const source = `@diagram infrastructure
@coralVersion "0.2.21"
vpc vpc [provider: "aws", technology: "10.0.0.0/16"] as "Prod VPC" {
  pub subnet [variant: "public"] as "Public Subnet" {
    alb loadBalancer [provider: "aws"] as "ALB"
    nat loadBalancer [provider: "aws"] as "NAT"
  }
  priv subnet [variant: "private"] as "Private Subnet" {
    api container [provider: "aws"] as "API"
    worker container [provider: "aws"] as "Worker"
  }
}
e1 = vpc.pub.alb -> vpc.priv.api [sync]
e2 = vpc.priv.api -> vpc.priv.worker [async]
e3 = vpc.priv.worker -> vpc.pub.nat [network]
`;
      const result = await completeSpatialSource029(source, 'hifi', 'RIGHT');
      expect(result.scene.status).toBe('complete');
      const pubNode = result.scene.nodes.find((n) => n.node.id === 'vpc.pub');
      const privNode = result.scene.nodes.find((n) => n.node.id === 'vpc.priv');
      expect(pubNode).toBeDefined();
      expect(privNode).toBeDefined();
      expect(pubNode!.x).toBeLessThan(privNode!.x);
    });
  });

  describe('AC-60.2: splines preservation and free samePort self-loop relocation', () => {
    it('accepts diagonal/curved routes in validateRouteSections under routingStyle splines', () => {
      const issues = validateRouteSections(
        [{
          startPoint: { x: 0, y: 0 },
          bendPoints: [{ x: 40, y: 30 }, { x: 80, y: 10 }],
          endPoint: { x: 120, y: 50 },
        }],
        { routingStyle: 'splines' },
      );
      expect(issues).toEqual([]);
    });

    it('preserves non-orthogonal routes under resolveSpatialLayout with edgeRouting SPLINES', async () => {
      const graph: GraphIR = {
        id: 'splines-test',
        version: '4.0.0',
        metadata: { notation: 'sketch', custom: { coralEdition: '0.2.21' } },
        layoutOptions: { direction: 'RIGHT', edgeRouting: 'SPLINES' },
        nodes: [
          { id: 'a', type: 'box', label: 'A', position: { x: 0, y: 0 }, dimensions: { width: 100, height: 50 } },
          { id: 'b', type: 'box', label: 'B', position: { x: 220, y: 120 }, dimensions: { width: 100, height: 50 } },
        ],
        edges: [
          { id: 'e1', source: 'a', target: 'b' },
        ],
      };
      const resolved = await resolveSpatialLayout({
        graph,
        revision: 1,
        operation: 'move',
        options: { direction: 'RIGHT', edgeRouting: 'SPLINES' },
      });
      expect(resolved.edges).toHaveLength(1);
      const pts = sectionPoints(resolved.edges[0]!);
      expect(pts.length).toBeGreaterThanOrEqual(2);
      const hasDiagonal = pts.slice(1).some((p, i) =>
        Math.abs(p.x - pts[i]!.x) > 1 && Math.abs(p.y - pts[i]!.y) > 1,
      );
      expect(hasDiagonal).toBe(true);
    });

    it('relocates a single-edge free samePort self-loop when its initial side is blocked, but preserves fixed/shared/classed ports', async () => {
      const makeSelfLoopGraph = (
        attachment: 'free' | 'fixed',
        attachmentClass?: string,
        addSharedEdge = false,
      ): GraphIR => ({
        id: `loop-${attachment}-${attachmentClass ?? 'none'}-${addSharedEdge}`,
        version: '4.0.0',
        metadata: { notation: 'flowchart', custom: { coralEdition: '0.2.21' } },
        nodes: [
          {
            id: 'a',
            type: 'process',
            label: 'A',
            position: { x: 100, y: 100 },
            dimensions: { width: 100, height: 60 },
            ports: [
              {
                id: 'p1',
                side: 'EAST',
                attachment,
                offset: 0.5,
                ...(attachmentClass ? { attachmentClass } : {}),
              } as GraphIR['nodes'][number]['ports'] extends Array<infer P> | undefined ? P : never,
            ],
          },
          {
            id: 'blocker',
            type: 'process',
            label: 'Blocker',
            position: { x: 204, y: 80 },
            dimensions: { width: 100, height: 100 },
          },
        ],
        edges: [
          { id: 'loop', source: 'a', target: 'a', sourcePort: 'p1', targetPort: 'p1' },
          ...(addSharedEdge ? [{ id: 'shared', source: 'a', target: 'blocker', sourcePort: 'p1' }] : []),
        ],
      });

      const makeCandidateLayout = (addSharedEdge = false) => ({
        width: 304,
        height: 204,
        nodes: [
          { id: 'a', position: { x: 100, y: 100 }, absolutePosition: { x: 100, y: 100 }, width: 100, height: 60 },
          { id: 'blocker', position: { x: 204, y: 80 }, absolutePosition: { x: 204, y: 80 }, width: 100, height: 100 },
        ],
        edges: [
          { id: 'loop', sections: [] },
          ...(addSharedEdge ? [{ id: 'shared', sections: [] }] : []),
        ],
        diagnostics: [],
      });

      const freeRes = await resolveSpatialLayout({
        graph: makeSelfLoopGraph('free'),
        candidateLayout: makeCandidateLayout(),
        revision: 1,
        operation: 'move',
      });
      const freeLoopPts = sectionPoints(freeRes.edges.find((e) => e.id === 'loop')!);
      // Initial EAST side (x = 200) is blocked by blocker starting at x = 204; free samePort moves off EAST.
      expect(freeLoopPts[0]!.x).toBeLessThan(199);

      await expect(resolveSpatialLayout({
        graph: makeSelfLoopGraph('fixed'),
        candidateLayout: makeCandidateLayout(),
        revision: 1,
        operation: 'move',
      })).rejects.toThrow(/blocker/);

      await expect(resolveSpatialLayout({
        graph: makeSelfLoopGraph('free', 'corner'),
        candidateLayout: makeCandidateLayout(),
        revision: 1,
        operation: 'move',
      })).rejects.toThrow(/blocker/);

      await expect(resolveSpatialLayout({
        graph: makeSelfLoopGraph('free', undefined, true),
        candidateLayout: makeCandidateLayout(true),
        revision: 1,
        operation: 'move',
      })).rejects.toThrow(/blocker/);
    });
  });

  describe('AC-60.3: coordinateNonOrthogonalRoutes0221', () => {
    it('spreads crowded contacts >= 12 px, detours around obstacles, repairs <30 deg hairpins, and routes self-loops', () => {
      const rects = new Map<string, AlignableRect>([
        ['src', makeRect('src', 0, 100, 120, 80)],
        ['obs', makeRect('obs', 200, 100, 80, 80)],
        ['t1', makeRect('t1', 360, 20, 120, 60)],
        ['t2', makeRect('t2', 360, 110, 120, 60)],
        ['t3', makeRect('t3', 360, 200, 120, 60)],
      ]);
      const graph: GraphIR = {
        id: 'poly-coord',
        version: '4.0.0',
        nodes: [...rects.keys()].map((id) => ({ id, type: 'block' })),
        edges: [
          { id: 'e1', source: 'src', target: 't1' },
          { id: 'e2', source: 'src', target: 't2' },
          { id: 'e3', source: 'src', target: 't3' },
          { id: 'loop', source: 'src', target: 'src' },
        ],
      };
      const routes: ResolvedEdgeRoute[] = [
        // Hairpin (< 30 deg) on e1
        {
          id: 'e1',
          waypointIds: [],
          sections: [{
            startPoint: { x: 120, y: 140 },
            bendPoints: [{ x: 240, y: 50 }, { x: 140, y: 60 }],
            endPoint: { x: 360, y: 50 },
          }],
        },
        // Hits obs on e2
        {
          id: 'e2',
          waypointIds: [],
          sections: [{
            startPoint: { x: 120, y: 140 },
            bendPoints: [],
            endPoint: { x: 360, y: 140 },
          }],
        },
        // Crowded at exact same y = 140 on src EAST
        {
          id: 'e3',
          waypointIds: [],
          sections: [{
            startPoint: { x: 120, y: 140 },
            bendPoints: [{ x: 260, y: 230 }],
            endPoint: { x: 360, y: 230 },
          }],
        },
        // Degenerate self-loop
        {
          id: 'loop',
          waypointIds: [],
          sections: [{
            startPoint: { x: 60, y: 100 },
            bendPoints: [],
            endPoint: { x: 60, y: 100 },
          }],
        },
      ];
      const ctx: BatchRouterContext0211 = {
        graph,
        routes,
        rects,
        nodeInfo: (id) => makeNodeInfo(rects, id),
        isFixedPort: () => false,
        direction: 'RIGHT',
        routingStyle: 'polyline',
      };
      coordinateNonOrthogonalRoutes0221(ctx);

      const e1Pts = sectionPoints(routes[0]!);
      const e2Pts = sectionPoints(routes[1]!);
      const e3Pts = sectionPoints(routes[2]!);
      const loopPts = sectionPoints(routes[3]!);

      // Contacts spread >= 12 px on src EAST (excluding e2 if obstacle-free check prevents moving? Check min spacing across spread points).
      const srcYs = [e1Pts[0]!.y, e2Pts[0]!.y, e3Pts[0]!.y].sort((a, b) => a - b);
      expect(srcYs[2]! - srcYs[0]!).toBeGreaterThanOrEqual(24);
      expect(srcYs[1]! - srcYs[0]!).toBeGreaterThanOrEqual(11.9);
      expect(srcYs[2]! - srcYs[1]!).toBeGreaterThanOrEqual(11.9);

      // e2 avoids obs rectangle.
      const obs = { id: 'obs', x: 200, y: 100, width: 80, height: 80 };
      expect(validateRouteSections(routes[1]!.sections, { obstacles: [obs], routingStyle: 'polyline' })).toEqual([]);

      // e1 has no interior angle < 30 degrees.
      for (let i = 1; i < e1Pts.length - 1; i++) {
        expect(interiorAngleDeg(e1Pts[i - 1]!, e1Pts[i]!, e1Pts[i + 1]!)).toBeGreaterThanOrEqual(30);
      }

      // Self-loop coordinated into a valid multi-point contour loop.
      expect(loopPts.length).toBeGreaterThanOrEqual(4);
    });
  });

  describe('AC-60.4: cyclic/skip visual flow, DOWN/UP & 200-node spine, uml-class, labelPlacement, bounded batch fallback', () => {
    it('aligns aiml/data-engineering flows with a bounded retry cycle and skip-layer edge', () => {
      const rects = new Map<string, AlignableRect>([
        ['a', makeRect('a', 10, 80, 100, 60)],
        ['b', makeRect('b', 200, 60, 100, 60)],
        ['c', makeRect('c', 390, 95, 100, 60)],
        ['d', makeRect('d', 580, 75, 100, 60)],
      ]);
      const graph: GraphIR = {
        id: 'aiml-cyclic-skip',
        version: '4.0.0',
        metadata: { notation: 'aiml' },
        nodes: [...rects.keys()].map((id) => ({ id, type: 'model' })),
        edges: [
          { id: 'e1', source: 'a', target: 'b' },
          { id: 'e2', source: 'b', target: 'c' },
          { id: 'e3', source: 'c', target: 'd' },
          { id: 'skip', source: 'a', target: 'c' },
          { id: 'retry', source: 'c', target: 'b' },
        ],
      };
      const result = alignVisualFlow0210(
        graph,
        rects,
        (r) => ({ centerOffsetX: r.width / 2, centerOffsetY: r.height / 2, glyphWidth: r.width, glyphHeight: r.height, hasBottomCaption: false }),
        'RIGHT',
        50,
        80,
      );
      expect(result.aligned).toBe(true);
    });

    it('aligns DOWN/UP feedback loops to the left band and supports > 80 up to 200 leaf nodes', () => {
      for (const direction of ['DOWN', 'UP'] as LayoutDirection[]) {
        const sign = direction === 'DOWN' ? 1 : -1;
        const rects = new Map<string, AlignableRect>([
          ['start', makeRect('start', 200, sign > 0 ? 0 : 400, 100, 50)],
          ['check', makeRect('check', 210, sign > 0 ? 120 : 280, 100, 50)],
          ['done', makeRect('done', 195, sign > 0 ? 240 : 160, 100, 50)],
          ['retry', makeRect('retry', 340, sign > 0 ? 120 : 280, 100, 50)],
        ]);
        const graph: GraphIR = {
          id: `fc-${direction}`,
          version: '4.0.0',
          metadata: { notation: 'flowchart' },
          nodes: [...rects.keys()].map((id) => ({ id, type: 'process' })),
          edges: [
            { id: 'e1', source: 'start', target: 'check' },
            { id: 'e2', source: 'check', target: 'done' },
            { id: 'e3', source: 'check', target: 'retry' },
            { id: 'e4', source: 'retry', target: 'start' },
          ],
        };
        const res = alignFlowchartSpine0211(graph, rects, direction, 36, () => undefined);
        expect(res.aligned).toBe(true);
        const spineCenter = rects.get('check')!.absolutePosition.x + rects.get('check')!.width / 2;
        const retryCenter = rects.get('retry')!.absolutePosition.x + rects.get('retry')!.width / 2;
        expect(retryCenter).toBeLessThan(spineCenter);
      }

      // 100-node chain (> 80 cliff, <= 200).
      const bigRects = new Map<string, AlignableRect>();
      const bigNodes: GraphIR['nodes'] = [];
      const bigEdges: GraphIR['edges'] = [];
      for (let i = 0; i < 100; i++) {
        const id = `n${i}`;
        bigRects.set(id, makeRect(id, 100 + (i % 3) * 8, i * 90, 100, 40));
        bigNodes.push({ id, type: 'process' });
        if (i > 0) bigEdges.push({ id: `e${i}`, source: `n${i - 1}`, target: id });
      }
      const bigRes = alignFlowchartSpine0211(
        { id: 'fc-100', version: '4.0.0', nodes: bigNodes, edges: bigEdges },
        bigRects,
        'DOWN',
        36,
        () => undefined,
      );
      expect(bigRes.aligned).toBe(true);
      expect(bigRes.spineIds.size).toBe(100);
    });

    it('keeps isProtectedEndpoint locked in coordinateBatchRoutes0211 and gates labelPlacement edges by conflict', () => {
      const rects = new Map<string, AlignableRect>([
        ['a', makeRect('a', 0, 100, 120, 60)],
        ['b', makeRect('b', 280, 100, 120, 60)],
        ['obs', makeRect('obs', 160, 100, 80, 60)],
        ['c', makeRect('c', 0, 260, 120, 60)],
        ['e', makeRect('e', 0, 380, 120, 60)],
        ['f', makeRect('f', 180, 380, 120, 60)],
      ]);
      const graph: GraphIR = {
        id: 'uml-and-label-gate',
        version: '4.0.0',
        metadata: { notation: 'uml-class' },
        nodes: [...rects.keys()].map((id) => ({ id, type: 'class' })),
        edges: [
          // Protected target endpoint on b shared with crowded edge
          { id: 'inh', source: 'a', target: 'b' },
          { id: 'assoc', source: 'c', target: 'b' },
          // Conflicting labelPlacement edge (crosses obs)
          { id: 'lblBad', source: 'a', target: 'b', label: 'bad', labelPlacement: { fraction: 0.5 } as never },
          // Clean labelPlacement edge (no conflict)
          { id: 'lblGood', source: 'e', target: 'f', label: 'clean', labelPlacement: { fraction: 0.5 } as never },
        ],
      };
      const routes: ResolvedEdgeRoute[] = [
        { id: 'inh', waypointIds: [], sections: [{ startPoint: { x: 120, y: 120 }, bendPoints: [{ x: 140, y: 120 }, { x: 140, y: 40 }, { x: 260, y: 40 }, { x: 260, y: 120 }], endPoint: { x: 280, y: 120 } }] },
        { id: 'assoc', waypointIds: [], sections: [{ startPoint: { x: 120, y: 290 }, bendPoints: [{ x: 260, y: 290 }, { x: 260, y: 120 }], endPoint: { x: 280, y: 120 } }] },
        { id: 'lblBad', waypointIds: [], sections: [{ startPoint: { x: 120, y: 130 }, bendPoints: [], endPoint: { x: 280, y: 130 } }] },
        { id: 'lblGood', waypointIds: [], sections: [{ startPoint: { x: 120, y: 410 }, bendPoints: [{ x: 150, y: 430 }], endPoint: { x: 180, y: 410 } }] },
      ];
      coordinateBatchRoutes0211({
        graph,
        routes,
        rects,
        nodeInfo: (id) => makeNodeInfo(rects, id),
        isFixedPort: () => false,
        isProtectedEndpoint: (edgeId, end) => edgeId === 'inh' && end === 'target',
        direction: 'RIGHT',
        routingStyle: 'orthogonal',
      });
      // Protected target endpoint on 'inh' stays locked at (280, 120).
      expect(routes[0]!.sections.at(-1)!.endPoint).toEqual({ x: 280, y: 120 });
      // Clean labelPlacement edge stays untouched.
      expect(sectionPoints(routes[3]!)).toEqual([{ x: 120, y: 410 }, { x: 150, y: 430 }, { x: 180, y: 410 }]);
      // Conflicting labelPlacement edge is rerouted off obs.
      const obs = { id: 'obs', x: 160, y: 100, width: 80, height: 60 };
      expect(validateRouteSections(routes[2]!.sections, { obstacles: [obs], routingStyle: 'orthogonal' })).toEqual([]);
    });

    it('bounds routeOrthogonalBatchFallback0221 to 2..16 edges and <= 64 local obstacles with real obstacle IDs', () => {
      const obs: Obstacle[] = [{ id: 'mid', x: 180, y: 60, width: 60, height: 120 }];
      const req1 = {
        id: 'e1',
        sourceId: 's1',
        targetId: 't1',
        sourcePoint: { x: 100, y: 100 },
        targetPoint: { x: 320, y: 100 },
        sourceDirection: 'right' as const,
        targetDirection: 'left' as const,
      };
      const req2 = {
        id: 'e2',
        sourceId: 's2',
        targetId: 't2',
        sourcePoint: { x: 100, y: 140 },
        targetPoint: { x: 320, y: 140 },
        sourceDirection: 'right' as const,
        targetDirection: 'left' as const,
      };

      // < 2 edges returns empty.
      expect(routeOrthogonalBatchFallback0221([req1], obs).size).toBe(0);

      // > 16 edges returns empty.
      const tooMany = Array.from({ length: 17 }, (_, i) => ({ ...req1, id: `em${i}` }));
      expect(routeOrthogonalBatchFallback0221(tooMany, obs).size).toBe(0);

      // > 64 local obstacles returns empty.
      const denseObs: Obstacle[] = Array.from({ length: 65 }, (_, i) => ({
        id: `d${i}`,
        x: 150 + (i % 5) * 10,
        y: 60 + Math.floor(i / 5) * 10,
        width: 8,
        height: 8,
      }));
      expect(routeOrthogonalBatchFallback0221([req1, req2], denseObs).size).toBe(0);

      // Valid 2-edge batch with duplicate obstacle IDs routes cleanly around 'mid'.
      const res = routeOrthogonalBatchFallback0221([req1, req2], [...obs, ...obs]);
      expect(res.size).toBe(2);
      for (const pts of res.values()) {
        expect(validateRouteSections(
          [{ startPoint: pts[0]!, bendPoints: pts.slice(1, -1), endPoint: pts.at(-1)! }],
          { obstacles: obs, routingStyle: 'orthogonal' },
        )).toEqual([]);
      }
    });
  });
});
