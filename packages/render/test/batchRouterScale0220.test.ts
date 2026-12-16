import { describe, expect, it } from 'vitest';
import type { GraphIR } from '@graph-ir/core';
import {
  coordinateBatchRoutes0211,
  coordinateSelfLoops0220,
  SpatialIndex0211,
  type BatchNodeInfo0211,
} from '../src/layout/batchRouter0211.js';
import type { AlignableRect } from '../src/layout/visualFlowAlign0210.js';
import type { Point, ResolvedEdgeRoute } from '../src/layout/types.js';
import { validateRouteSections } from '../src/layout/routeGeometry.js';
import { layoutGraphForSvg } from '../src/svg/layout.js';
import { prepareSpatialScene028, renderSvg, serializePreparedSpatialScene028 } from '../src/svg/serialize.js';
import { projectInstalledSourceToSuccessor028 } from '../src/successorSourceProjection028.js';
import { successorSourceDisplayWithSemanticPorts028 } from '../src/successorSourceDisplay028.js';
import { completeSpatialSource029 } from './helpers/spatialQuality029.js';
import { evaluatePreparedSceneQuality0211 } from '../src/quality/diagramQuality0211.js';
import { finalSceneRouteIssues028 } from '../src/sceneRouteValidation028.js';

function edgePathDsFromSvg(svg: string, edgeId: string): string[] {
  const escaped = edgeId.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const groupMatch = svg.match(new RegExp(`<g data-coral-edge="${escaped}">([\\s\\S]*?)</g>`));
  if (!groupMatch) return [];
  return [...groupMatch[1]!.matchAll(/<path\b[^>]*\sd="([^"]+)"/g)].map((m) => m[1]!);
}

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

  it('routes a pinned flowchart self-loop surrounded at 14px on all 4 sides cleanly without collapsing into a chord or zero-length SVG dot', async () => {
    const probe = await completeSpatialSource029('@diagram flowchart\na process as "Core"\n', 'hifi', 'RIGHT');
    const core = probe.scene.nodes.find((n) => n.node.id === 'a')!;
    const w = Math.ceil(core.width);
    const h = Math.ceil(core.height);
    const cx = 300, cy = 220, gap = 14;
    const source = [
      '@diagram flowchart',
      `a process as "Core" @ (${cx}, ${cy}) pinned`,
      `n process as "N" @ (${cx}, ${cy - gap - h}) pinned`,
      `s process as "S" @ (${cx}, ${cy + h + gap}) pinned`,
      `west process as "W" @ (${cx - gap - w}, ${cy}) pinned`,
      `east process as "E" @ (${cx + w + gap}, ${cy}) pinned`,
      'loop14 = a -> a as "loop"',
    ].join('\n');
    const res = await completeSpatialSource029(source, 'hifi', 'RIGHT');
    const sections = res.laid.edgeRoutes.get('loop14')!;
    const pts = ptsOf({ id: 'loop14', sections, waypointIds: [] });
    expect(pts.length).toBeGreaterThanOrEqual(4);
    const obstacles = res.scene.nodes
      .filter((n) => n.node.id !== 'a')
      .map((n) => ({ id: n.node.id, x: n.x, y: n.y, width: n.width, height: n.height }));
    expect(validateRouteSections(sections, { obstacles, routingStyle: 'orthogonal' })).toEqual([]);
    expect(finalSceneRouteIssues028(res.scene.resolved, res.laid.nodes, { layoutDirection: 'RIGHT' })).toEqual([]);
    const svg = serializePreparedSpatialScene028(res.scene);
    const ds = edgePathDsFromSvg(svg, 'loop14');
    expect(ds.length).toBeGreaterThanOrEqual(1);
    for (const d of ds) {
      expect(d).toMatch(/^M\s*-?\d+(?:\.\d+)?[\s,]-?\d+(?:\.\d+)?[\s\S]*L\s*-?\d/);
    }
    const coreNode = res.scene.nodes.find((n) => n.node.id === 'a')!;
    expect(pts.some((p) => p.x < coreNode.x || p.x > coreNode.x + coreNode.width || p.y < coreNode.y || p.y > coreNode.y + coreNode.height)).toBe(true);
  });

  it('routes a pinned uml-class self-loop cleanly as an orthogonal outer loop (not a 2-point through-body chord)', async () => {
    const source = [
      '@diagram uml-class',
      'Order class as "Order" @ (120, 120) pinned',
      'Customer class as "Customer" @ (420, 120) pinned',
      'Order -> Order [association]',
      'Order -> Customer [association]',
    ].join('\n');
    const res = await completeSpatialSource029(source, 'hifi', 'DOWN');
    const selfEdge = res.display.edges.find((e) => e.source === 'Order' && e.target === 'Order')!;
    const sections = res.laid.edgeRoutes.get(selfEdge.id)!;
    const pts = ptsOf({ id: selfEdge.id, sections, waypointIds: [] });
    expect(pts.length).toBeGreaterThanOrEqual(4);
    expect(validateRouteSections(sections, { routingStyle: 'orthogonal' })).toEqual([]);
    expect(finalSceneRouteIssues028(res.scene.resolved, res.laid.nodes, { layoutDirection: 'DOWN' })).toEqual([]);
    const orderNode = res.scene.nodes.find((n) => n.node.id === 'Order')!;
    expect(pts.some((p) => p.x < orderNode.x || p.x > orderNode.x + orderNode.width || p.y < orderNode.y || p.y > orderNode.y + orderNode.height)).toBe(true);
    const svg = serializePreparedSpatialScene028(res.scene);
    const ds = edgePathDsFromSvg(svg, selfEdge.id);
    expect(ds.length).toBeGreaterThanOrEqual(1);
    for (const d of ds) {
      expect(d).toMatch(/^M\s*-?\d+(?:\.\d+)?[\s,]-?\d+(?:\.\d+)?[\s\S]*L\s*-?\d/);
    }
  });

  it('routes a pinned self-loop in a >160-node graph (bypassing batchRouter0211) as a visible orthogonal outer loop', async () => {
    const nodes: GraphIR['nodes'] = Array.from({ length: 162 }, (_, i) => ({
      id: `n${i}`,
      type: 'process',
      symbol: 'flowchart-process',
      label: `Node ${i}`,
      ...(i < 2 ? { position: { x: 50 + i * 200, y: 50 }, dimensions: { width: 100, height: 60 }, pinned: true } : {}),
    }));
    const edges: GraphIR['edges'] = [];
    for (let i = 0; i < 161; i++) {
      edges.push({ id: `e${i}`, source: `n${i}`, target: `n${i + 1}` });
    }
    edges.push({ id: 'loopBig', source: 'n0', target: 'n0' });
    const graph: GraphIR = {
      version: '3.0.0',
      id: 'spatial-162-pinned',
      metadata: { notation: 'flowchart', custom: { coralEdition: '0.2.14' } },
      nodes,
      edges,
    };
    const laid = await layoutGraphForSvg(graph, { direction: 'RIGHT', svgOptions: { style: 'hifi' } });
    const sections = laid.edgeRoutes.get('loopBig')!;
    const pts = ptsOf({ id: 'loopBig', sections, waypointIds: [] });
    expect(pts.length).toBeGreaterThanOrEqual(4);
    expect(validateRouteSections(sections, { routingStyle: 'orthogonal' })).toEqual([]);
    const scene = prepareSpatialScene028(laid, { style: 'hifi', layoutDirection: 'RIGHT', edgeRoutes: laid.edgeRoutes, semanticGraph: graph });
    const n0 = scene.nodes.find((n) => n.node.id === 'n0')!;
    expect(pts.some((p) => p.x < n0.x || p.x > n0.x + n0.width || p.y < n0.y || p.y > n0.y + n0.height)).toBe(true);
    const svg = serializePreparedSpatialScene028(scene);
    const ds = edgePathDsFromSvg(svg, 'loopBig');
    expect(ds.length).toBeGreaterThanOrEqual(1);
    for (const d of ds) {
      expect(d).toMatch(/^M\s*-?\d+(?:\.\d+)?[\s,]-?\d+(?:\.\d+)?[\s\S]*L\s*-?\d/);
    }
  }, 20000);

  it('routes default GraphIR uml-class self-loop WITHOUT coralEdition (default free north -> north)', async () => {
    const graph: GraphIR = {
      version: '3.0.0',
      id: 'uml-default-free-ports-loop',
      metadata: { notation: 'uml-class' },
      nodes: [
        {
          id: 'Order',
          type: 'class',
          label: 'Order',
          position: { x: 120, y: 120 },
          dimensions: { width: 140, height: 80 },
          pinned: true,
        },
        {
          id: 'Customer',
          type: 'class',
          label: 'Customer',
          position: { x: 380, y: 120 },
          dimensions: { width: 140, height: 80 },
          pinned: true,
        },
      ],
      edges: [
        { id: 'loop', source: 'Order', target: 'Order', type: 'association' },
        { id: 'assoc', source: 'Order', target: 'Customer', type: 'association' },
      ],
    };
    const laid = await layoutGraphForSvg(graph, { direction: 'DOWN', svgOptions: { style: 'hifi' } });
    const sections = laid.edgeRoutes.get('loop')!;
    const pts = ptsOf({ id: 'loop', sections, waypointIds: [] });
    expect(pts.length).toBeGreaterThanOrEqual(4);
    expect(pts[0]!).toEqual(pts.at(-1)!);
    expect(validateRouteSections(sections, { routingStyle: 'orthogonal' })).toEqual([]);
    const scene = prepareSpatialScene028(laid, { style: 'hifi', layoutDirection: 'DOWN', edgeRoutes: laid.edgeRoutes, semanticGraph: graph });
    expect(finalSceneRouteIssues028(scene.resolved, laid.nodes, { layoutDirection: 'DOWN' })).toEqual([]);
    const svg = serializePreparedSpatialScene028(scene);
    const ds = edgePathDsFromSvg(svg, 'loop');
    expect(ds.length).toBeGreaterThanOrEqual(1);
    for (const d of ds) {
      expect(d).toMatch(/^M\s*-?\d+(?:\.\d+)?[\s,]-?\d+(?:\.\d+)?[\s\S]*L\s*-?\d/);
    }
  });

  it('routes pinned @symbol user-symbol self-loops (free, pin, deep) and distinct auto-port flowchart self-loops', async () => {
    const artwork = [
      '  artwork svg """',
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 16"><path d="M0 0 L24 0 L24 16 Z" fill="#2f6f4f"/></svg>',
      '"""',
    ];
    for (const outlineKind of ['rounded', 'diamond'] as const) {
      const text = [
        '@diagram architecture',
        '@coralVersion "0.2.9"',
        '@symbol probe {',
        '  name "Probe"',
        '  size 60 x 40',
        `  outline ${outlineKind}`,
        '  anchor top [side: N, at: 0.3]',
        '  anchor core [x: 0.5, y: 0.5, exit: E]',
        '  pin port [direction: inout, anchor: top]',
        '  deep port [direction: inout, anchor: core]',
        '  free port [direction: inout]',
        ...artwork,
        '}',
        'cfree service [symbol: "local.probe"] @ (100, 120) pinned',
        'cpin service [symbol: "local.probe"] @ (280, 120) pinned',
        'cdeep service [symbol: "local.probe"] @ (460, 120) pinned',
        'lfree = cfree:free -> cfree:free',
        'lpin = cpin:pin -> cpin:pin',
        'ldeep = cdeep:deep -> cdeep:deep',
      ].join('\n');
      const successor = projectInstalledSourceToSuccessor028(text).graph!;
      const { display, semanticInterpretations } = successorSourceDisplayWithSemanticPorts028(successor);
      const laid = await layoutGraphForSvg(display, { direction: 'RIGHT', semanticInterpretations, svgOptions: { style: 'hifi' } });
      const opts = { style: 'hifi' as const, edgeRoutes: laid.edgeRoutes, layoutDirection: 'RIGHT' as const, semanticGraph: display, successorSource: successor };
      const scene = prepareSpatialScene028(laid, opts);
      expect(finalSceneRouteIssues028(scene.resolved, laid.nodes, { layoutDirection: 'RIGHT' })).toEqual([]);
      const svg = renderSvg(laid, opts);
      for (const edgeId of ['lfree', 'lpin', 'ldeep']) {
        const pts = ptsOf({ id: edgeId, sections: laid.edgeRoutes.get(edgeId)!, waypointIds: [] });
        expect(pts.length).toBeGreaterThanOrEqual(4);
        const ds = edgePathDsFromSvg(svg, edgeId);
        expect(ds.length).toBeGreaterThanOrEqual(1);
        for (const d of ds) {
          expect(d).toMatch(/^M\s*-?\d+(?:\.\d+)?[\s,]-?\d+(?:\.\d+)?[\s\S]*L\s*-?\d/);
        }
      }
    }

    const flowchartAuto = [
      '@diagram flowchart',
      'a process @ (120, 140) pinned {',
      '  p1 port [direction: out, anchor: auto]',
      '  p2 port [direction: in, anchor: auto]',
      '}',
      'b process @ (360, 140) pinned',
      'loopAuto = a:p1 -> a:p2',
      'a -> b',
    ].join('\n');
    const res = await completeSpatialSource029(flowchartAuto, 'hifi', 'RIGHT');
    const sections = res.laid.edgeRoutes.get('loopAuto')!;
    const pts = ptsOf({ id: 'loopAuto', sections, waypointIds: [] });
    expect(pts.length).toBeGreaterThanOrEqual(4);
    expect(validateRouteSections(sections, { routingStyle: 'orthogonal' })).toEqual([]);
    expect(finalSceneRouteIssues028(res.scene.resolved, res.laid.nodes, { layoutDirection: 'RIGHT' })).toEqual([]);
    const aNode = res.scene.nodes.find((n) => n.node.id === 'a')!;
    expect(pts.some((p) => p.x < aNode.x || p.x > aNode.x + aNode.width || p.y < aNode.y || p.y > aNode.y + aNode.height)).toBe(true);
    const svg = serializePreparedSpatialScene028(res.scene);
    const ds = edgePathDsFromSvg(svg, 'loopAuto');
    expect(ds.length).toBeGreaterThanOrEqual(1);
    for (const d of ds) {
      expect(d).toMatch(/^M\s*-?\d+(?:\.\d+)?[\s,]-?\d+(?:\.\d+)?[\s\S]*L\s*-?\d/);
    }
  });

  it('handles labelPlacement marker clearance and disjoint parallel self-loops in >160-node pinned graphs', async () => {
    const nodes: GraphIR['nodes'] = Array.from({ length: 162 }, (_, i) => {
      if (i === 0) {
        return {
          id: 'n0',
          type: 'process',
          symbol: 'flowchart-process',
          label: 'Core Node',
          labelPlacement: { side: 'above', offset: 8 },
          position: { x: 200, y: 360 },
          dimensions: { width: 100, height: 60 },
          pinned: true,
        };
      }
      if (i === 1) {
        return {
          id: 'blockerSouth',
          type: 'process',
          symbol: 'flowchart-process',
          label: 'Blocker South',
          position: { x: 200, y: 434 },
          dimensions: { width: 100, height: 60 },
          pinned: true,
        };
      }
      return {
        id: `n${i}`,
        type: 'process',
        symbol: 'flowchart-process',
        label: `Node ${i}`,
      };
    });
    const edges: GraphIR['edges'] = [
      { id: 'loop1', source: 'n0', target: 'n0', label: 'L1' },
      { id: 'loop2', source: 'n0', target: 'n0', label: 'L2' },
    ];
    for (let i = 2; i < 161; i++) {
      edges.push({ id: `e${i}`, source: `n${i}`, target: `n${i + 1}` });
    }
    const graph: GraphIR = {
      version: '3.0.0',
      id: 'spatial-162-label-parallel',
      metadata: { notation: 'flowchart', custom: { coralEdition: '0.2.14' } },
      nodes,
      edges,
    };
    const laid = await layoutGraphForSvg(graph, { direction: 'RIGHT', svgOptions: { style: 'hifi' } });
    for (const style of ['hifi', 'lowfi'] as const) {
      const scene = prepareSpatialScene028(laid, { style, layoutDirection: 'RIGHT', edgeRoutes: laid.edgeRoutes, semanticGraph: graph });
      expect(finalSceneRouteIssues028(scene.resolved, laid.nodes, { layoutDirection: 'RIGHT' })).toEqual([]);
      const svg = serializePreparedSpatialScene028(scene);
      expect(edgePathDsFromSvg(svg, 'loop1').length).toBeGreaterThanOrEqual(1);
      expect(edgePathDsFromSvg(svg, 'loop2').length).toBeGreaterThanOrEqual(1);
    }
    const pts1 = ptsOf({ id: 'loop1', sections: laid.edgeRoutes.get('loop1')!, waypointIds: [] });
    const pts2 = ptsOf({ id: 'loop2', sections: laid.edgeRoutes.get('loop2')!, waypointIds: [] });
    expect(pts1.length).toBeGreaterThanOrEqual(4);
    expect(pts2.length).toBeGreaterThanOrEqual(4);
    expect(Math.hypot(pts1[0]!.x - pts2[0]!.x, pts1[0]!.y - pts2[0]!.y)).toBeGreaterThanOrEqual(10);
    expect(Math.hypot(pts1.at(-1)!.x - pts2.at(-1)!.x, pts1.at(-1)!.y - pts2.at(-1)!.y)).toBeGreaterThanOrEqual(10);
    const qualityScene = prepareSpatialScene028(laid, { style: 'hifi', layoutDirection: 'RIGHT', edgeRoutes: laid.edgeRoutes, semanticGraph: graph });
    const qualityReport = evaluatePreparedSceneQuality0211(qualityScene, { id: 'label-parallel-loop', direction: 'RIGHT', orthogonal: true });
    const loopDefects = qualityReport.tier1.findings.filter((f) =>
      f.subjects.some((s) => s === 'loop1' || s === 'loop2')
      && (f.kind === 'coincident-edge-span' || f.kind === 'colliding-port-contact' || f.kind === 'wrong-arrow-approach'),
    );
    expect(loopDefects).toEqual([]);
  }, 20000);

  it('coordinateSelfLoops0220 selects 10px tier over 7px at 14px gap and strictly prefers >=18px over tight tiers despite crossings', () => {
    // (a) 4-side 14px blocked node -> tight tier should select offset = 10 (> 9 and <= 12, strictly over 7)
    const rectsA = new Map<string, AlignableRect>([
      ['core', makeRect('core', 200, 200, 100, 60)],
      ['n', makeRect('n', 200, 126, 100, 60)],
      ['s', makeRect('s', 200, 274, 100, 60)],
      ['w', makeRect('w', 86, 200, 100, 60)],
      ['e', makeRect('e', 314, 200, 100, 60)],
    ]);
    const infoA = new Map<string, BatchNodeInfo0211>(
      [...rectsA.entries()].map(([id, r]) => [id, {
        shapeId: 'rectangle',
        frame: { x: r.absolutePosition.x, y: r.absolutePosition.y, width: r.width, height: r.height },
        hasBottomCaption: false,
        isContainer: false,
      }]),
    );
    const routesA: ResolvedEdgeRoute[] = [{
      id: 'loop14',
      sections: [{ startPoint: { x: 250, y: 200 }, bendPoints: [], endPoint: { x: 300, y: 230 } }],
      waypointIds: [],
    }];
    coordinateSelfLoops0220({
      graph: {
        version: '3.0.0',
        id: 'tight-14-tier',
        metadata: { notation: 'flowchart' },
        nodes: [...rectsA.keys()].map((id) => ({ id, type: 'process', label: id })),
        edges: [{ id: 'loop14', source: 'core', target: 'core' }],
      },
      routes: routesA,
      rects: rectsA,
      nodeInfo: (id) => infoA.get(id),
      isFixedPort: () => false,
      direction: 'RIGHT',
      routingStyle: 'orthogonal',
    });
    const loopPtsA = ptsOf(routesA[0]!);
    expect(loopPtsA.length).toBeGreaterThanOrEqual(4);
    expect(validateRouteSections(routesA[0]!.sections, { routingStyle: 'orthogonal' })).toEqual([]);
    const maxProtrusionA = Math.max(
      ...loopPtsA.map((p) => Math.max(200 - p.x, p.x - 300, 200 - p.y, p.y - 260)),
    );
    expect(maxProtrusionA).toBeGreaterThan(9);
    expect(maxProtrusionA).toBeLessThanOrEqual(12);

    // (b) Roomy >=18px candidates incur 2 crossings while tight 10px has 0 crossings -> >=18px tier MUST still win
    const rectsB = new Map<string, AlignableRect>([
      ['core', makeRect('core', 200, 200, 100, 60)],
      ['far1', makeRect('far1', 600, 200, 100, 60)],
      ['far2', makeRect('far2', 600, 320, 100, 60)],
      ['far3', makeRect('far3', 200, 500, 100, 60)],
    ]);
    const infoB = new Map<string, BatchNodeInfo0211>(
      [...rectsB.entries()].map(([id, r]) => [id, {
        shapeId: 'rectangle',
        frame: { x: r.absolutePosition.x, y: r.absolutePosition.y, width: r.width, height: r.height },
        hasBottomCaption: false,
        isContainer: false,
      }]),
    );
    const routesB: ResolvedEdgeRoute[] = [
      { id: 'loop', sections: [{ startPoint: { x: 250, y: 200 }, bendPoints: [], endPoint: { x: 300, y: 230 } }], waypointIds: [] },
      // Two horizontal lines at y = 185 and y = 275 and two vertical lines at x = 185 and x = 315 so every >=18px outer corner crosses 2 lines,
      // while 10px (x in [190..310], y in [190..270]) crosses 0 lines!
      { id: 'cTop', sections: [{ startPoint: { x: 50, y: 185 }, bendPoints: [], endPoint: { x: 600, y: 185 } }], waypointIds: [] },
      { id: 'cBot', sections: [{ startPoint: { x: 50, y: 275 }, bendPoints: [], endPoint: { x: 600, y: 275 } }], waypointIds: [] },
      { id: 'cLeft', sections: [{ startPoint: { x: 185, y: 50 }, bendPoints: [], endPoint: { x: 185, y: 500 } }], waypointIds: [] },
      { id: 'cRight', sections: [{ startPoint: { x: 315, y: 50 }, bendPoints: [], endPoint: { x: 315, y: 500 } }], waypointIds: [] },
    ];
    coordinateSelfLoops0220({
      graph: {
        version: '3.0.0',
        id: 'roomy-beats-tight-crossings',
        metadata: { notation: 'flowchart' },
        nodes: [...rectsB.keys()].map((id) => ({ id, type: 'process', label: id })),
        edges: [
          { id: 'loop', source: 'core', target: 'core' },
          { id: 'cTop', source: 'far1', target: 'far2' },
          { id: 'cBot', source: 'far2', target: 'far3' },
          { id: 'cLeft', source: 'far1', target: 'far3' },
          { id: 'cRight', source: 'far2', target: 'far1' },
        ],
      },
      routes: routesB,
      rects: rectsB,
      nodeInfo: (id) => infoB.get(id),
      isFixedPort: () => false,
      direction: 'RIGHT',
      routingStyle: 'orthogonal',
    });
    const loopPtsB = ptsOf(routesB[0]!);
    expect(loopPtsB.length).toBeGreaterThanOrEqual(4);
    const maxProtrusionB = Math.max(
      ...loopPtsB.map((p) => Math.max(200 - p.x, p.x - 300, 200 - p.y, p.y - 260)),
    );
    expect(maxProtrusionB).toBeGreaterThanOrEqual(17.5);
  });
});
