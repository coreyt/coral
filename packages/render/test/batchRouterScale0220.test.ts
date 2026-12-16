import { describe, expect, it } from 'vitest';
import type { GraphIR } from '@graph-ir/core';
import {
  coordinateBatchRoutes0211,
  SpatialIndex0211,
  type BatchNodeInfo0211,
} from '../src/layout/batchRouter0211.js';
import type { AlignableRect } from '../src/layout/visualFlowAlign0210.js';
import type { Point, ResolvedEdgeRoute } from '../src/layout/types.js';
import { validateRouteSections } from '../src/layout/routeGeometry.js';
import { layoutGraphForSvg } from '../src/svg/layout.js';
import { completeSpatialSource029 } from './helpers/spatialQuality029.js';
import { evaluatePreparedSceneQuality0211 } from '../src/quality/diagramQuality0211.js';
import { finalSceneRouteIssues028 } from '../src/sceneRouteValidation028.js';

function ptsOf(route: ResolvedEdgeRoute): Point[] {
  const s = route.sections[0]!;
  return [s.startPoint, ...s.bendPoints, s.endPoint];
}

function makeRect(id: string, x: number, y: number, width = 100, height = 50): AlignableRect {
  return { id, absolutePosition: { x, y }, width, height };
}

describe('Slice 50 batchRouter0211 SpatialIndex0211, raised caps & self-loops', () => {
  it('SpatialIndex0211 indexes at 128px cells, handles >= 12px padding, overflow bucket, updates, and active overrideMap swaps', () => {
    const routes: Point[][] = [
      [{ x: 10, y: 10 }, { x: 100, y: 10 }],             // 0: small route in cell (0,0)
      [{ x: 10, y: 21.5 }, { x: 100, y: 21.5 }],         // 1: 11.5px below route 0 (within 12px pad)
      [{ x: 600, y: 600 }, { x: 700, y: 600 }],         // 2: far away
      [{ x: -5000, y: 15 }, { x: 5000, y: 15 }],         // 3: huge span (> 64 cells -> overflow bucket)
    ];
    const index = new SpatialIndex0211(routes, 128);

    const near0 = new Set(index.query(routes[0]!, 12));
    expect(near0.has(1)).toBe(true);
    expect(near0.has(3)).toBe(true);
    expect(near0.has(2)).toBe(false);

    // Querying with overrideMap: swap route 2 into route 0's corridor and move route 1 far away.
    const overrideMap = new Map<number, readonly Point[]>([
      [1, [{ x: 900, y: 900 }, { x: 960, y: 900 }]],
      [2, [{ x: 10, y: 18 }, { x: 100, y: 18 }]],
    ]);
    const withOverrides = new Set(index.query(routes[0]!, 12, overrideMap));
    expect(withOverrides.has(2)).toBe(true);  // newly overlapping via overrideMap
    expect(withOverrides.has(1)).toBe(false); // stale stored bbox ignored when overridden away

    // Persistent update clears stale keys and indexes new location.
    index.update(2, [{ x: 10, y: 18 }, { x: 100, y: 18 }]);
    expect(new Set(index.query(routes[0]!, 12)).has(2)).toBe(true);
    expect(new Set(index.query([{ x: 600, y: 600 }, { x: 700, y: 600 }], 12)).has(2)).toBe(false);
  });

  it('runs Phases E3/E4 up to 240 routes (re-centering & uncrossing at 200 routes)', () => {
    const rects = new Map<string, AlignableRect>();
    const infoMap = new Map<string, BatchNodeInfo0211>();
    const nodes: GraphIR['nodes'] = [];
    const edges: GraphIR['edges'] = [];
    const routes: ResolvedEdgeRoute[] = [];

    // Create 150 nodes arranged in columns.
    for (let i = 0; i < 150; i++) {
      const id = `n${i}`;
      const col = Math.floor(i / 10);
      const row = i % 10;
      const x = col * 200;
      const y = row * 120;
      rects.set(id, makeRect(id, x, y, 100, 60));
      infoMap.set(id, {
        shapeId: 'rectangle',
        frame: { x, y, width: 100, height: 60 },
        hasBottomCaption: false,
        isContainer: false,
      });
      nodes.push({ id, type: 'process', label: id });
    }

    // Add an off-center single-port Z-route at index 0 (< frame.y + 8 so Phase C1a leaves it; Phase E3 centers it at y = 30).
    edges.push({ id: 'e0', source: 'n0', target: 'n10' });
    routes.push({
      id: 'e0',
      sections: [{
        startPoint: { x: 100, y: 6 }, // off-center (center is 30, diff = 24 >= 22)
        bendPoints: [{ x: 150, y: 6 }, { x: 150, y: 30 }],
        endPoint: { x: 200, y: 30 },
      }],
      waypointIds: [],
    });

    // Add a crossing different-face pair at n1 -> n11 (SOUTH exit) & n12 (EAST exit) so ONLY Phase E4 Move 1 uncrosses them.
    edges.push({ id: 'e1', source: 'n1', target: 'n11' });
    routes.push({
      id: 'e1',
      sections: [{
        startPoint: { x: 50, y: 180 }, // SOUTH face of n1 -> crosses e2 to reach n11 (y = 150)
        bendPoints: [{ x: 50, y: 210 }, { x: 160, y: 210 }, { x: 160, y: 150 }],
        endPoint: { x: 200, y: 150 },
      }],
      waypointIds: [],
    });
    edges.push({ id: 'e2', source: 'n1', target: 'n12' });
    routes.push({
      id: 'e2',
      sections: [{
        startPoint: { x: 100, y: 150 }, // EAST face of n1 -> n12 (y = 270)
        bendPoints: [{ x: 130, y: 150 }, { x: 130, y: 270 }],
        endPoint: { x: 200, y: 270 },
      }],
      waypointIds: [],
    });

    // Pad total routes up to 200 (> old 120 cap, <= new 240 cap).
    for (let k = 3; k < 200; k++) {
      const s = 20 + (k % 120);
      const t = s + 10;
      const sx = rects.get(`n${s}`)!.absolutePosition.x + 100;
      const sy = rects.get(`n${s}`)!.absolutePosition.y + 30;
      const tx = rects.get(`n${t}`)!.absolutePosition.x;
      const ty = rects.get(`n${t}`)!.absolutePosition.y + 30;
      edges.push({ id: `e${k}`, source: `n${s}`, target: `n${t}` });
      routes.push({
        id: `e${k}`,
        sections: [{ startPoint: { x: sx, y: sy }, bendPoints: [], endPoint: { x: tx, y: ty } }],
        waypointIds: [],
      });
    }

    const start = performance.now();
    coordinateBatchRoutes0211({
      graph: { version: '3.0.0', id: 'scale-200', metadata: { notation: 'flowchart' }, nodes, edges },
      routes,
      rects,
      nodeInfo: (id) => infoMap.get(id),
      isFixedPort: () => false,
      direction: 'RIGHT',
      routingStyle: 'orthogonal',
    });
    const elapsed = performance.now() - start;

    // E3 centered e0 source port onto y = 30.
    expect(ptsOf(routes[0]!)[0]!.y).toBeCloseTo(30, 1);
    // E4 uncrossed e1 & e2 (e1 now starts above e2).
    expect(ptsOf(routes[1]!)[0]!.y).toBeLessThan(ptsOf(routes[2]!)[0]!.y);
    expect(elapsed).toBeLessThan(1500);
  });

  it('enables batch routing in spatial.ts above 80 nodes / 160 edges (up to 160 / 320)', async () => {
    const nodes: GraphIR['nodes'] = Array.from({ length: 90 }, (_, i) => ({
      id: `n${i}`,
      type: 'process',
      symbol: 'flowchart-process',
      label: `Step ${i}`,
    }));
    const edges: GraphIR['edges'] = [];
    for (let i = 0; i < 89; i++) {
      edges.push({ id: `e${i}`, source: `n${i}`, target: `n${i + 1}` });
    }
    // Add extra skip edges + a self-loop so edge count > 160 (total 170 edges <= 320).
    for (let i = 0; i < 80; i++) {
      edges.push({ id: `s${i}`, source: `n${i}`, target: `n${i + 2}` });
    }
    edges.push({ id: 'loop0', source: 'n0', target: 'n0' });
    const graph: GraphIR = { version: '3.0.0', id: 'spatial-90-170', metadata: { notation: 'flowchart' }, nodes, edges };
    const laid = await layoutGraphForSvg(graph, { direction: 'RIGHT', svgOptions: { style: 'hifi' } });
    expect(laid.edgeRoutes.size).toBe(170);
    for (const [edgeId, sections] of laid.edgeRoutes) {
      const issues = validateRouteSections(sections, { routingStyle: 'orthogonal' });
      expect(issues, `edge ${edgeId}`).toEqual([]);
    }
    const loopPts = ptsOf({ id: 'loop0', sections: laid.edgeRoutes.get('loop0')!, waypointIds: [] });
    expect(loopPts.length).toBeGreaterThanOrEqual(4);
  }, 15000);

  it('repairs colliding or tilted self-loops onto non-caption orthogonal outer-perimeter contours while preserving authored/fixed loops', () => {
    const rects = new Map<string, AlignableRect>([
      ['box', makeRect('box', 200, 200, 100, 60)],
      ['cap', makeRect('cap', 200, 360, 80, 90)],
      ['diamond', makeRect('diamond', 450, 200, 80, 80)],
      ['blocker', makeRect('blocker', 315, 195, 80, 70)], // blocks EAST of 'box'
      ['fixedNode', makeRect('fixedNode', 650, 200, 100, 60)],
    ]);
    const infoMap = new Map<string, BatchNodeInfo0211>([
      ['box', { shapeId: 'rectangle', frame: { x: 200, y: 200, width: 100, height: 60 }, hasBottomCaption: false, isContainer: false }],
      ['cap', {
        shapeId: 'cylinder',
        frame: { x: 200, y: 360, width: 80, height: 60 },
        hasBottomCaption: true,
        captionBox: { x: 190, y: 424, width: 100, height: 26 },
        isContainer: false,
      }],
      ['diamond', { shapeId: 'diamond', frame: { x: 450, y: 200, width: 80, height: 80 }, hasBottomCaption: false, isContainer: false }],
      ['blocker', { shapeId: 'rectangle', frame: { x: 315, y: 195, width: 80, height: 70 }, hasBottomCaption: false, isContainer: false }],
      ['fixedNode', { shapeId: 'rectangle', frame: { x: 650, y: 200, width: 100, height: 60 }, hasBottomCaption: false, isContainer: false }],
    ]);

    // Diamond contour contact helper: maps sides onto the diamond boundary (off-midpoint points move inward!).
    const contourContact = (nodeId: string, side: 'NORTH' | 'SOUTH' | 'EAST' | 'WEST', along: number): Point | undefined => {
      const f = infoMap.get(nodeId)!.frame;
      if (nodeId !== 'diamond') {
        if (side === 'NORTH') return { x: along, y: f.y };
        if (side === 'SOUTH') return { x: along, y: f.y + f.height };
        if (side === 'WEST') return { x: f.x, y: along };
        return { x: f.x + f.width, y: along };
      }
      const cx = f.x + f.width / 2, cy = f.y + f.height / 2, hw = f.width / 2, hh = f.height / 2;
      if (side === 'NORTH') {
        const t = Math.min(1, Math.abs(along - cx) / hw);
        return { x: along, y: f.y + t * hh };
      }
      if (side === 'SOUTH') {
        const t = Math.min(1, Math.abs(along - cx) / hw);
        return { x: along, y: f.y + f.height - t * hh };
      }
      if (side === 'WEST') {
        const t = Math.min(1, Math.abs(along - cy) / hh);
        return { x: f.x + t * hw, y: along };
      }
      const t = Math.min(1, Math.abs(along - cy) / hh);
      return { x: f.x + f.width - t * hw, y: along };
    };

    const routes: ResolvedEdgeRoute[] = [
      // Self-loop on 'box' colliding through 'blocker' on EAST.
      {
        id: 'loopBox',
        sections: [{
          startPoint: { x: 300, y: 230 },
          bendPoints: [{ x: 340, y: 230 }, { x: 340, y: 180 }, { x: 250, y: 180 }],
          endPoint: { x: 250, y: 200 },
        }],
        waypointIds: [],
      },
      // Self-loop on bottom-captioned 'cap' cutting across its own captionBox.
      {
        id: 'loopCap',
        sections: [{
          startPoint: { x: 240, y: 420 },
          bendPoints: [{ x: 240, y: 445 }, { x: 295, y: 445 }, { x: 295, y: 390 }],
          endPoint: { x: 280, y: 390 },
        }],
        waypointIds: [],
      },
      // Self-loop on 'diamond' that has a diagonal tilt & re-enters diamond.
      {
        id: 'loopDiamond',
        sections: [{
          startPoint: { x: 490, y: 220 },
          bendPoints: [{ x: 520, y: 225 }],
          endPoint: { x: 510, y: 240 },
        }],
        waypointIds: [],
      },
      // Authored/fixed self-loop on 'fixedNode' must NOT be modified even if unusual.
      {
        id: 'loopFixed',
        sections: [{
          startPoint: { x: 700, y: 230 },
          bendPoints: [{ x: 760, y: 230 }, { x: 760, y: 190 }],
          endPoint: { x: 700, y: 190 },
        }],
        waypointIds: [],
      },
    ];
    const origFixed = JSON.stringify(routes[3]);

    const edges: GraphIR['edges'] = [
      { id: 'loopBox', source: 'box', target: 'box' },
      { id: 'loopCap', source: 'cap', target: 'cap' },
      { id: 'loopDiamond', source: 'diamond', target: 'diamond' },
      { id: 'loopFixed', source: 'fixedNode', target: 'fixedNode', sourcePort: 'p1', targetPort: 'p1' },
    ];
    const nodes: GraphIR['nodes'] = [...rects.keys()].map((id) => ({ id, type: 'process', label: id }));

    coordinateBatchRoutes0211({
      graph: { version: '3.0.0', id: 'self-loops', metadata: { notation: 'flowchart' }, nodes, edges },
      routes,
      rects,
      nodeInfo: (id) => infoMap.get(id),
      isFixedPort: (nodeId) => nodeId === 'fixedNode',
      contourContact,
      direction: 'RIGHT',
      routingStyle: 'orthogonal',
    });

    // loopBox avoids blocker & stays orthogonal
    const boxPts = ptsOf(routes[0]!);
    expect(validateRouteSections(routes[0]!.sections, {
      obstacles: [{ id: 'blocker', ...rects.get('blocker')!.absolutePosition, width: 80, height: 70 }],
      routingStyle: 'orthogonal',
    })).toEqual([]);
    expect(boxPts.length).toBeGreaterThanOrEqual(4);

    // loopCap avoids bottom captionBox (y: 424..450)
    expect(validateRouteSections(routes[1]!.sections, {
      obstacles: [{ id: 'cap__cap', ...infoMap.get('cap')!.captionBox! }],
      routingStyle: 'orthogonal',
    })).toEqual([]);

    // loopDiamond is strictly orthogonal (zero diagonal segments!) and stays outside diamond
    const diaPts = ptsOf(routes[2]!);
    expect(validateRouteSections(routes[2]!.sections, { routingStyle: 'orthogonal' })).toEqual([]);
    expect(diaPts.length).toBeGreaterThanOrEqual(4);

    // loopFixed untouched
    expect(JSON.stringify(routes[3])).toBe(origFixed);
  });

  it('produces valid orthogonal self-loops end-to-end across flowchart decision and uml-state fork/state', async () => {
    const fc = [
      '@diagram flowchart',
      'a process as "Init"',
      'd decision as "Retry?"',
      'b process as "Done"',
      'a -> d',
      'd -> d as "again"',
      'd -> b as "yes"',
      'a -> b as "fast"',
    ].join('\n');
    const fcRes = await completeSpatialSource029(fc, 'hifi', 'RIGHT');
    const fcIssues = finalSceneRouteIssues028(fcRes.scene.resolved, fcRes.laid.nodes, { layoutDirection: 'RIGHT' });
    expect(fcIssues).toEqual([]);
    const fcReport = evaluatePreparedSceneQuality0211(fcRes.scene, { id: 'fc-self-loop', direction: 'RIGHT', orthogonal: true });
    expect(fcReport.tier1.pass, JSON.stringify(fcReport.tier1.findings)).toBe(true);

    const state = [
      '@diagram uml-state',
      '@coralVersion "0.2.17"',
      's initial',
      'idle state as "Idle"',
      'idle -> idle as "tick"',
      'done final',
      's -> idle',
      'idle -> done',
    ].join('\n');
    const stRes = await completeSpatialSource029(state, 'hifi', 'RIGHT');
    const stIssues = finalSceneRouteIssues028(stRes.scene.resolved, stRes.laid.nodes, { layoutDirection: 'RIGHT' });
    expect(stIssues).toEqual([]);
  });
});
