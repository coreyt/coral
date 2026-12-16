import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import {
  ANEMONE_MODEL_0214,
  PARROTFISH_MODEL_0215,
  normalizeRenderStyle0214,
  parrotfish,
  parseInstalledDocument028,
  prepareSequenceScene028,
  prepareSpatialScene028,
  projectInstalledSourceToSuccessor028,
  renderSvg,
  resolveParrotfishModel,
  resolveParrotfishSequenceTheme0215,
  successorSequenceDisplay028,
  successorSourceDisplayWithSemanticPorts028,
  type ParrotfishModel,
} from '../src/index.js';
import { evaluatePreparedSceneQuality0214 } from '../src/quality/diagramQuality0214.js';
import { layoutGraphForSvg } from '../src/svg/layout.js';

const ARCH_SAMPLE = `@diagram architecture
shopper actor as "Shopper"
stripe service as "Stripe"
platform group as "E-Commerce System" {
  web service as "Web Storefront"
  api service as "Order Service"
  db database as "Orders DB"
  events queue as "Order Events"
}
e1 = shopper -> platform.web [calls] as "Browses"
e2 = platform.web -> platform.api [calls] as "Submits"
e3 = platform.api -> platform.db [reads] as "Persists"
e4 = platform.api -> platform.events [async] as "Publishes"
e5 = platform.api -> stripe [calls] as "Charges"
`;

async function layoutSample(source: string, style: 'lowfi' | 'hifi' = 'hifi') {
  const projected = projectInstalledSourceToSuccessor028(source);
  const { display, semanticInterpretations } = successorSourceDisplayWithSemanticPorts028(projected.graph!);
  const laid = await layoutGraphForSvg(display, {
    direction: 'RIGHT',
    svgOptions: { style },
    semanticInterpretations,
  });
  return { laid, display, successorSource: projected.graph! };
}

async function layoutSample0214(source: string, direction: 'RIGHT' | 'DOWN' = 'RIGHT') {
  const parsed = parseInstalledDocument028(source);
  expect(parsed.header.diagnostics).toEqual([]);
  expect(parsed.syntax.diagnostics.filter((d) => d.severity === 'error')).toEqual([]);
  const graph = parsed.graph ?? parsed.syntax.graph;
  const notation = parsed.header.header!.diagramType;
  const laid = await layoutGraphForSvg(graph, {
    direction,
    svgOptions: { notation, style: 'hifi', layoutDirection: direction },
  });
  return { laid, notation };
}

describe('0.2.14 Anemone peer output style & Parrotfish modeled renderer', () => {
  it('normalizes lowfi, hifi, anemone, and ane shorthand while reserving thx', () => {
    expect(normalizeRenderStyle0214('lowfi')).toBe('lowfi');
    expect(normalizeRenderStyle0214('hifi')).toBe('hifi');
    expect(normalizeRenderStyle0214('anemone')).toBe('anemone');
    expect(normalizeRenderStyle0214('ane')).toBe('anemone');
    expect(() => normalizeRenderStyle0214('thx')).toThrow(/thx is reserved/);
  });

  it('keeps default lowfi and hifi outputs monochrome black-and-white', async () => {
    const { laid, display, successorSource } = await layoutSample(ARCH_SAMPLE, 'hifi');
    const hifiSvg = renderSvg(laid, {
      style: 'hifi',
      edgeRoutes: laid.edgeRoutes,
      semanticGraph: display,
      successorSource,
    });
    expect(hifiSvg).toContain('fill="#ffffff"');
    expect(hifiSvg).toContain('stroke="#22272b"');
    // Default monochrome hifi must NOT emit Anemone v2 canvas, elevation, or tinted surfaces
    expect(hifiSvg).not.toContain('#f8fafc');
    expect(hifiSvg).not.toContain('anemone-shadow-sm');
    expect(hifiSvg).not.toContain('anemone-dots');
  });

  it('renders anemone and its ane shorthand identically as a peer to hifi/lowfi', async () => {
    const { laid, display, successorSource } = await layoutSample(ARCH_SAMPLE, 'hifi');
    const common = {
      edgeRoutes: laid.edgeRoutes,
      semanticGraph: display,
      successorSource,
    };
    const aneFull = renderSvg(laid, { ...common, renderStyle: 'anemone' });
    const aneShort = renderSvg(laid, { ...common, renderStyle: 'ane' });
    expect(aneShort).toBe(aneFull);
    // Anemone v2: Studio Paper canvas + dot grid, soft shadows, restrained semantic borders/accents, layered container tint
    expect(aneFull).toContain('#f8fafc');
    expect(aneFull).toContain('anemone-shadow-sm');
    expect(aneFull).toContain('anemone-dots');
    expect(aneFull).toContain('#be123c');
    expect(aneFull).toContain('#a5f3fc');
    expect(aneFull).toContain('#fde68a');
    expect(aneFull).toContain('#e9d5ff');
    expect(aneFull).toContain('#f1f5f9');
  });

  it.each(['hifi', 'anemone'] as const)('paints containers behind connectors in %s on shared scenes and SVG', async (renderStyle) => {
    const { laid, display, successorSource } = await layoutSample(ARCH_SAMPLE);
    const common = { renderStyle, edgeRoutes: laid.edgeRoutes, semanticGraph: display, successorSource };
    const scene = prepareSpatialScene028(laid, common);
    const svg = renderSvg(laid, common);
    const containerIds = new Set(scene.resolved.nodes.filter((node) => node.container).map((node) => node.id));
    const firstEdge = scene.parts.findIndex((part) => part.owner.kind === 'edge');
    const lastContainer = scene.parts.findLastIndex((part) => part.owner.kind === 'node' && containerIds.has(part.owner.id));
    expect(lastContainer).toBeGreaterThanOrEqual(0);
    expect(firstEdge).toBeGreaterThan(lastContainer);
    const serializedIds = [...svg.matchAll(/data-coral-part-id="([^"]+)"/g)].map((match) => match[1]);
    expect(serializedIds).toEqual(scene.parts.map((part) => part.id));
    expect(svg.indexOf('data-coral-node="platform"')).toBeLessThan(svg.indexOf('data-coral-edge="e1"'));
  });

  it('parrotfish preserves exact layout, flow, and routing geometry while transforming only presentation', async () => {
    const { laid, display, successorSource } = await layoutSample(ARCH_SAMPLE, 'hifi');
    const baseScene = prepareSpatialScene028(laid, {
      style: 'hifi',
      edgeRoutes: laid.edgeRoutes,
      semanticGraph: display,
      successorSource,
    });
    const customModel: ParrotfishModel = {
      name: 'reef-custom',
      extends: 'ane',
      light: { background: '#fafaf9', containerFill: '#eef2f6' },
      nodes: {
        'platform.api': { fill: '#e0f2fe', stroke: '#0284c7', accentColor: '#0369a1', accentPosition: 'top' },
      },
      edges: {
        e5: { stroke: '#dc2626', strokeWidth: 2.5, dash: '4 3' },
      },
      symbols: {
        'platform.api': {
          name: 'Custom API badge',
          viewBox: '0 0 24 24',
          paths: [{ d: 'M4 12 L12 4 L20 12 L12 20 Z', filled: true }],
        },
      },
    };
    const result = parrotfish(baseScene, customModel, { theme: 'light' });
    expect(result.modelName).toBe('reef-custom');
    expect(result.theme).toBe('light');

    // Geometry invariants: viewport, bounds, node frames, port contacts, and edge routes MUST stay identical
    expect(result.scene.viewport).toEqual(baseScene.viewport);
    expect(result.scene.bounds).toEqual(baseScene.bounds);
    expect(result.scene.portContacts).toEqual(baseScene.portContacts);
    expect(result.scene.nodes.map((n) => ({ id: n.node.id, x: n.x, y: n.y, w: n.width, h: n.height }))).toEqual(
      baseScene.nodes.map((n) => ({ id: n.node.id, x: n.x, y: n.y, w: n.width, h: n.height })),
    );
    const routePathMap = (s: typeof baseScene) => s.parts
      .filter((p) => p.geometry.kind === 'route')
      .map((p) => [p.id, p.geometry.kind === 'route' ? p.geometry.d : '']);
    expect(routePathMap(result.scene)).toEqual(routePathMap(baseScene));

    // Presentation overrides took effect in SVG
    expect(result.svg).toContain('fill="#fafaf9"');
    expect(result.svg).toContain('fill="#e0f2fe"');
    expect(result.svg).toContain('stroke="#0284c7"');
    expect(result.svg).toContain('stroke="#dc2626"');
    expect(result.svg).toContain('stroke-dasharray="4 3"');
    expect(result.svg).toContain('M4 12 L12 4 L20 12 L12 20 Z');
  });

  it('supports dark theme in anemone and resolves preset aliases cleanly', async () => {
    expect(resolveParrotfishModel('ane')).toBe(ANEMONE_MODEL_0214);
    const { laid, display, successorSource } = await layoutSample(ARCH_SAMPLE, 'hifi');
    const darkResult = parrotfish(laid, 'ane', {
      theme: 'dark',
      svgOptions: { edgeRoutes: laid.edgeRoutes, semanticGraph: display, successorSource },
    });
    expect(darkResult.theme).toBe('dark');
    expect(darkResult.svg).toContain('fill="#0b101b"');
    expect(darkResult.svg).toContain('#22d3ee');
    expect(darkResult.svg).toContain('anemone-shadow-sm');
  });

  it('uses the dedicated warm tactile sketch register for @diagram sketch in anemone', async () => {
    const SKETCH_SAMPLE = `@diagram sketch
@coralVersion "0.2.14"
idea step as "Rough Idea"
check decision as "Looks right?"
ship step as "Commit SVG"
idea -> check as "draft"
check -> ship as "Yes"
`;
    const { laid, display, successorSource } = await layoutSample(SKETCH_SAMPLE, 'hifi');
    const svg = renderSvg(laid, {
      renderStyle: 'anemone',
      edgeRoutes: laid.edgeRoutes,
      semanticGraph: display,
      successorSource,
    });
    expect(svg).toContain('fill="#faf8f4"');
    expect(svg).toContain('fill="#e0f2fe"');
    expect(svg).toContain('fill="#fef3c7"');
    expect(svg).toContain('stroke="#1e293b"');
  });

  it('parrotfish preset applies classic lavender/butter styling to non-UML diagrams without altering geometry', async () => {
    expect(resolveParrotfishModel('parrotfish')).toBe(PARROTFISH_MODEL_0215);
    expect(resolveParrotfishModel('pf')).toBe(PARROTFISH_MODEL_0215);

    const { laid, display, successorSource } = await layoutSample(ARCH_SAMPLE, 'hifi');
    const baseScene = prepareSpatialScene028(laid, {
      style: 'hifi',
      edgeRoutes: laid.edgeRoutes,
      semanticGraph: display,
      successorSource,
    });
    const res = parrotfish(baseScene, 'pf', { theme: 'light' });
    expect(res.modelName).toBe('parrotfish');

    // Geometry invariants preserved identically
    expect(res.scene.viewport).toEqual(baseScene.viewport);
    expect(res.scene.bounds).toEqual(baseScene.bounds);
    expect(res.scene.portContacts).toEqual(baseScene.portContacts);

    // Classic non-UML palette: lavender nodes, mediumpurple borders, butter solid clusters, gray edge labels, no left stripes
    expect(res.svg).toContain('fill="#ececff"');
    expect(res.svg).toContain('stroke="#9370db"');
    expect(res.svg).toContain('fill="#ffffde"');
    expect(res.svg).toContain('stroke="#aaaa33"');
    expect(res.svg).toContain('stroke="#333333"');
    expect(res.svg).toContain('fill="#e8e8e8"');
    expect(res.svg).not.toContain('parrotfish-accent');
    // Container border must be solid (not dashed)
    const platformChunk = res.svg.slice(res.svg.indexOf('data-coral-node="platform"'), res.svg.indexOf('data-coral-edge="e1"'));
    expect(platformChunk).not.toContain('stroke-dasharray');

    // Dark variant
    const darkRes = parrotfish(baseScene, 'parrotfish', { theme: 'dark' });
    expect(darkRes.svg).toContain('fill="#1f2020"');
    expect(darkRes.svg).toContain('stroke="#81b1db"');
  });

  it('parrotfish preset switches to classic parchment-and-maroon styling on UML Class diagrams', async () => {
    const UML_CLASS_SAMPLE = `@diagram uml-class
Order class as "Order" {
  attributes {
    + id: UUID
  }
  operations {
    + total(): Money
  }
}
Payable interface as "Payable" {
  operations {
    + charge(): Receipt
  }
}
e1 = Order -> Payable [realization] as "implements"
`;
    const { laid, display, successorSource } = await layoutSample(UML_CLASS_SAMPLE, 'hifi');
    const baseScene = prepareSpatialScene028(laid, {
      style: 'hifi',
      edgeRoutes: laid.edgeRoutes,
      semanticGraph: display,
      successorSource,
    });
    const res = parrotfish(baseScene, 'parrotfish', { theme: 'light' });
    expect(res.scene.viewport).toEqual(baseScene.viewport);
    expect(res.scene.portContacts).toEqual(baseScene.portContacts);

    // Classic UML palette: parchment cream boxes, deep maroon strokes/dividers/arrows, black ink, zero lavender
    expect(res.svg).toContain('fill="#fefece"');
    expect(res.svg).toContain('stroke="#a80036"');
    expect(res.svg).toContain('fill="#000000"');
    expect(res.svg).not.toContain('#ececff');
    expect(res.svg).not.toContain('parrotfish-accent');
  });

  it('parrotfish preset styles UML Sequence diagrams with classic parchment, maroon, and yellow notes', () => {
    const SEQ_SAMPLE = `@diagram uml-sequence
client participant as "Client"
api participant as "Order API"
m1 = client -> api [sync] as "POST /orders"
note "Idempotent 24h" on api
m2 = api -.-> client [return] as "201 Created"
`;
    const projected = projectInstalledSourceToSuccessor028(SEQ_SAMPLE);
    const seqGraph = successorSequenceDisplay028(projected.graph!);
    const res = parrotfish(seqGraph, 'pf', { theme: 'light' });
    expect(res.modelName).toBe('parrotfish');
    expect(res.scene.kind).toBe('sequence');
    expect(res.svg).toContain('fill="#fefece"');
    expect(res.svg).toContain('stroke="#a80036"');
    expect(res.svg).toContain('fill="#fbfb77"');
    expect(res.svg).toContain('fill="#000000"');
    expect(res.svg).not.toContain('#ececff');

    // Direct renderSvg option parity
    const directSvg = renderSvg(seqGraph, { style: 'hifi', parrotfish: 'parrotfish' });
    expect(directSvg).toBe(res.svg);
  });

  it('parrotfish preset styles 0.2.17 UML State markers, notes, annotations, sketch labels, and BPMN end rings', async () => {
    const STATE_0217 = `@diagram uml-state
@coralVersion "0.2.17"
start initial
idle state as "Idle"
fork1 fork
running state as "Running"
done final
n1 note as "Check"
start -> idle
idle -> fork1
fork1 -> running
running -> done
n1 -.- running [annotation]
`;
    const { laid, display, successorSource } = await layoutSample(STATE_0217, 'hifi');
    const baseScene = prepareSpatialScene028(laid, {
      style: 'hifi',
      notation: 'uml-state',
      edgeRoutes: laid.edgeRoutes,
      semanticGraph: display,
      successorSource,
    });
    const light = parrotfish(baseScene, 'parrotfish', { theme: 'light' });
    expect(light.svg).toMatch(/data-coral-part-id="start:outline"[^>]*fill="#222222"[^>]*stroke="#222222"/);
    expect(light.svg).toMatch(/data-coral-part-id="fork1:outline"[^>]*fill="#222222"[^>]*stroke="#222222"/);
    expect(light.svg).toMatch(/data-coral-part-id="done:outline"[^>]*fill="#ffffff"[^>]*stroke="#222222"/);
    expect(light.svg).toMatch(/data-coral-part-id="done:inner-outline"[^>]*fill="#222222"/);
    expect(light.svg).toMatch(/data-coral-part-id="idle:outline"[^>]*fill="#fefece"[^>]*stroke="#a80036"/);
    expect(light.svg).toMatch(/data-coral-part-id="n1:outline"[^>]*fill="#fbfb77"[^>]*stroke="#a80036"/);
    expect(light.svg).toContain('stroke-dasharray="4 3"');

    const dark = parrotfish(baseScene, 'pf', { theme: 'dark' });
    expect(dark.svg).toMatch(/data-coral-part-id="start:outline"[^>]*fill="#d46a84"[^>]*stroke="#d46a84"/);
    expect(dark.svg).toMatch(/data-coral-part-id="done:outline"[^>]*fill="#1b1b1b"[^>]*stroke="#d46a84"/);
    expect(dark.svg).toMatch(/data-coral-part-id="done:inner-outline"[^>]*fill="#d46a84"/);

    // Sketch labels stay borderless and unboxed in parrotfish preset
    const SKETCH_SAMPLE = `@diagram sketch
a box as "Idea"
lbl label as "Loose Note"
a -> lbl
`;
    const sketchLay = await layoutSample(SKETCH_SAMPLE, 'hifi');
    const sketchScene = prepareSpatialScene028(sketchLay.laid, {
      style: 'hifi',
      notation: 'sketch',
      edgeRoutes: sketchLay.laid.edgeRoutes,
      semanticGraph: sketchLay.display,
      successorSource: sketchLay.successorSource,
    });
    const sketchPf = parrotfish(sketchScene, 'parrotfish', { theme: 'light' });
    expect(sketchPf.svg).toMatch(/data-coral-part-id="lbl:outline"[^>]*fill="none"[^>]*stroke="none"/);

    // BPMN end events keep thick outer ring in parrotfish preset
    const BPMN_SAMPLE = `@diagram bpmn
s start as "Start"
t task as "Work"
e end as "End"
s -> t
t -> e
`;
    const bpmnLay = await layoutSample(BPMN_SAMPLE, 'hifi');
    const bpmnScene = prepareSpatialScene028(bpmnLay.laid, {
      style: 'hifi',
      notation: 'bpmn',
      edgeRoutes: bpmnLay.laid.edgeRoutes,
      semanticGraph: bpmnLay.display,
      successorSource: bpmnLay.successorSource,
    });
    const bpmnPf = parrotfish(bpmnScene, 'parrotfish', { theme: 'light' });
    const startPart = bpmnPf.scene.parts.find((p) => p.id === 's:outline');
    const endPart = bpmnPf.scene.parts.find((p) => p.id === 'e:outline');
    expect(startPart?.geometry.kind).toBe('stencil-path');
    expect(endPart?.geometry.kind).toBe('stencil-path');
    if (startPart?.geometry.kind === 'stencil-path' && endPart?.geometry.kind === 'stencil-path') {
      expect(endPart.geometry.strokeWidth * endPart.geometry.transform.scale).toBeCloseTo(3, 4);
      expect(startPart.geometry.strokeWidth * startPart.geometry.transform.scale).toBeCloseTo(1.5, 4);
    }
  });

  it('styles nested domain containers across infrastructure, architecture, bpmn, and sketch with distinct nestingDepth fills', async () => {
    const INFRA_NESTED = `@diagram infrastructure
@coralVersion "0.2.14"
vpc vpc [provider: "aws"] as "Prod VPC" {
  pub subnet [variant: "public"] as "Public Subnet" {
    web compute [provider: "aws"] as "Edge Proxy"
  }
  priv subnet [variant: "private"] as "Private Subnet" {
    api container [provider: "aws", technology: "ECS"] as "Orders Service"
  }
}
vpc.pub.web -> vpc.priv.api
`;
    const infraLay = await layoutSample0214(INFRA_NESTED, 'RIGHT');
    const infraAne = prepareSpatialScene028(infraLay.laid, {
      renderStyle: 'anemone',
      notation: infraLay.notation,
      edgeRoutes: infraLay.laid.edgeRoutes,
    });
    const infraQuality = evaluatePreparedSceneQuality0214(infraAne);
    expect(infraQuality.tier1.pass, JSON.stringify(infraQuality.tier1)).toBe(true);
    expect(infraQuality.grokability.nestedGroupsDistinguished).toBe(true);
    const fillOf = (scene: typeof infraAne, id: string) => {
      const p = scene.parts.find((part) => part.id === `${id}:outline`);
      return p?.geometry.kind === 'stencil-path' ? p.geometry.fill : undefined;
    };
    const strokeOf = (scene: typeof infraAne, id: string) => {
      const p = scene.parts.find((part) => part.id === `${id}:outline`);
      return p?.geometry.kind === 'stencil-path' ? p.geometry.stroke : undefined;
    };
    const dashOf = (scene: typeof infraAne, id: string) => {
      const p = scene.parts.find((part) => part.id === `${id}:outline`);
      return p?.geometry.kind === 'stencil-path' ? p.geometry.strokeDasharray : undefined;
    };
    // AWS outer VPC, emerald public subnet, and sky private subnet get distinct fills
    expect(fillOf(infraAne, 'vpc')).toBe('#fffbf5');
    expect(fillOf(infraAne, 'vpc.pub')).toBe('#d1fae5');
    expect(fillOf(infraAne, 'vpc.priv')).toBe('#e0f2fe');

    // Same-provider nested k8s containers (via GraphIR provider: 'k8s') get distinct depth 0 vs depth >= 1 fills
    const k8sGraph = {
      version: '3.0.0' as const,
      id: 'k8s-nested',
      metadata: { notation: 'infrastructure' },
      nodes: [{
        id: 'c1',
        type: 'cluster',
        symbol: 'infra-boundary',
        label: 'Cluster',
        properties: { provider: 'k8s' },
        position: { x: 20, y: 20 },
        dimensions: { width: 320, height: 250 },
        children: [{
          id: 'c1.c2',
          type: 'cluster',
          symbol: 'infra-boundary',
          label: 'Namespace',
          properties: { provider: 'k8s' },
          position: { x: 40, y: 70 },
          dimensions: { width: 260, height: 180 },
          children: [{
            id: 'c1.c2.api',
            type: 'container',
            symbol: 'infra-container',
            label: 'API',
            properties: { provider: 'k8s' },
            position: { x: 60, y: 110 },
            dimensions: { width: 160, height: 110 },
          }],
        }],
      }],
      edges: [],
    };
    const k8sAne = prepareSpatialScene028(k8sGraph, { renderStyle: 'anemone', notation: 'infrastructure' });
    expect(fillOf(k8sAne, 'c1')).toBe('#f5f7ff');
    expect(fillOf(k8sAne, 'c1.c2')).toBe('#eef2ff');
    expect(evaluatePreparedSceneQuality0214(k8sAne).grokability.nestedGroupsDistinguished).toBe(true);
    expect(strokeOf(k8sAne, 'c1')).toBe('#326ce5');

    // Architecture systemBoundary / containerBoundary
    const ARCH_BOUNDARIES = `@diagram architecture
@coralVersion "0.2.14"
sys systemBoundary as "Core Platform" {
  api containerBoundary as "Orders Boundary" {
    svc component [technology: "TS"] as "Order Handler"
  }
}
`;
    const archLay = await layoutSample0214(ARCH_BOUNDARIES, 'DOWN');
    const archAne = prepareSpatialScene028(archLay.laid, {
      renderStyle: 'anemone',
      notation: archLay.notation,
      layoutDirection: 'DOWN',
      edgeRoutes: archLay.laid.edgeRoutes,
    });
    expect(fillOf(archAne, 'sys')).not.toBe(fillOf(archAne, 'sys.api'));
    expect(dashOf(archAne, 'sys')).toBe('8 4');
    expect(dashOf(archAne, 'sys.api')).toBe('4 3');
    expect(evaluatePreparedSceneQuality0214(archAne).grokability.nestedGroupsDistinguished).toBe(true);

    // BPMN pool & lane: solid borders (no strokeDasharray) + distinct depth washes
    const BPMN_SWIM = `@diagram bpmn
pool group [symbol: "bpmn-pool"] as "Fulfillment Pool" {
  lane group [symbol: "bpmn-lane"] as "Warehouse Lane" {
    s start as "Start"
    t task as "Pack Order"
    e end as "Done"
  }
}
pool.lane.s -> pool.lane.t
pool.lane.t -> pool.lane.e
`;
    const bpmnLay = await layoutSample(BPMN_SWIM, 'hifi');
    const bpmnAne = prepareSpatialScene028(bpmnLay.laid, {
      renderStyle: 'anemone',
      notation: 'bpmn',
      edgeRoutes: bpmnLay.laid.edgeRoutes,
      semanticGraph: bpmnLay.display,
      successorSource: bpmnLay.successorSource,
    });
    expect(dashOf(bpmnAne, 'pool')).toBeUndefined();
    expect(dashOf(bpmnAne, 'pool.lane')).toBeUndefined();
    expect(fillOf(bpmnAne, 'pool')).not.toBe(fillOf(bpmnAne, 'pool.lane'));
    expect(evaluatePreparedSceneQuality0214(bpmnAne).grokability.nestedGroupsDistinguished).toBe(true);

    // Sketch nested groups: warm paper washes + 8 5 dash
    const SKETCH_NESTED = `@diagram sketch
outer group as "Discovery" {
  inner group as "Ideas" {
    a box as "Prototype"
  }
}
`;
    const sketchLay = await layoutSample(SKETCH_NESTED, 'hifi');
    const sketchAneLight = prepareSpatialScene028(sketchLay.laid, {
      renderStyle: 'anemone',
      notation: 'sketch',
      theme: 'light',
      edgeRoutes: sketchLay.laid.edgeRoutes,
      semanticGraph: sketchLay.display,
      successorSource: sketchLay.successorSource,
    });
    expect(fillOf(sketchAneLight, 'outer')).toBe('#faf8f4');
    expect(fillOf(sketchAneLight, 'outer.inner')).toBe('#f3eee4');
    expect(dashOf(sketchAneLight, 'outer')).toBe('8 5');
    expect(evaluatePreparedSceneQuality0214(sketchAneLight).grokability.nestedGroupsDistinguished).toBe(true);
    const sketchAneDark = prepareSpatialScene028(sketchLay.laid, {
      renderStyle: 'anemone',
      notation: 'sketch',
      theme: 'dark',
      edgeRoutes: sketchLay.laid.edgeRoutes,
      semanticGraph: sketchLay.display,
      successorSource: sketchLay.successorSource,
    });
    expect(fillOf(sketchAneDark, 'outer')).toBe('#1d1b18');
    expect(fillOf(sketchAneDark, 'outer.inner')).toBe('#26231e');

    // GraphIR children-only nested containers (raw.parent === undefined) use resolvedParentById fallback fill
    const flowChildrenOnly = {
      version: '3.0.0' as const,
      id: 'flow-children-only',
      name: 'Flowchart Children Only',
      metadata: { notation: 'flowchart' },
      nodes: [{
        id: 'outer',
        type: 'group',
        label: 'Outer',
        position: { x: 20, y: 20 },
        dimensions: { width: 320, height: 220 },
        children: [{
          id: 'inner',
          type: 'group',
          label: 'Inner',
          position: { x: 40, y: 60 },
          dimensions: { width: 240, height: 150 },
          children: [{
            id: 'leaf',
            type: 'process',
            label: 'Step',
            position: { x: 70, y: 100 },
            dimensions: { width: 140, height: 60 },
          }],
        }],
      }],
      edges: [],
    };
    const flowAne = prepareSpatialScene028(flowChildrenOnly, { renderStyle: 'anemone', notation: 'flowchart', theme: 'light' });
    expect(fillOf(flowAne, 'outer')).toBe('#f1f5f9');
    expect(fillOf(flowAne, 'inner')).toBe('#e8eff7');
    expect(evaluatePreparedSceneQuality0214(flowAne).grokability.nestedGroupsDistinguished).toBe(true);

    const stateChildrenOnly = {
      version: '3.0.0' as const,
      id: 'state-children-only',
      name: 'State Children Only',
      metadata: { notation: 'uml-state', custom: { coralEdition: '0.2.17' } },
      nodes: [{
        id: 'outer',
        type: 'composite',
        symbol: 'uml-state-composite',
        label: 'Outer State',
        position: { x: 20, y: 20 },
        dimensions: { width: 340, height: 240 },
        children: [{
          id: 'inner',
          type: 'composite',
          symbol: 'uml-state-composite',
          label: 'Inner State',
          position: { x: 40, y: 60 },
          dimensions: { width: 260, height: 170 },
          children: [{
            id: 's1',
            type: 'state',
            symbol: 'uml-state',
            label: 'Ready',
            position: { x: 80, y: 110 },
            dimensions: { width: 120, height: 50 },
          }],
        }],
      }],
      edges: [],
    };
    const stateAne = prepareSpatialScene028(stateChildrenOnly, { renderStyle: 'anemone', notation: 'uml-state', theme: 'light' });
    expect(fillOf(stateAne, 'outer')).toBe('#f1f5f9');
    expect(fillOf(stateAne, 'inner')).toBe('#e8eff7');
    expect(evaluatePreparedSceneQuality0214(stateAne).grokability.nestedGroupsDistinguished).toBe(true);
  });

  it('supports k8s provider ramp and keyword classification in light and dark modes', async () => {
    const K8S_SAMPLE = `@diagram infrastructure
@coralVersion "0.2.14"
pod compute [provider: "generic", technology: "FastAPI"] as "Inference Pod"
eks kubernetes as "EKS Control Plane"
gke compute [technology: "GKE Autopilot"] as "Batch Worker"
pod -> eks
eks -> gke
`;
    const { laid, notation } = await layoutSample0214(K8S_SAMPLE, 'RIGHT');
    const light = renderSvg(laid, {
      renderStyle: 'anemone',
      notation,
      theme: 'light',
      edgeRoutes: laid.edgeRoutes,
    });
    const dark = renderSvg(laid, {
      renderStyle: 'anemone',
      notation,
      theme: 'dark',
      edgeRoutes: laid.edgeRoutes,
    });
    expect(light).toContain('#326ce5');
    expect(light).toContain('#a5b4fc');
    expect(dark).toContain('#1d4ed8');
    expect(dark).toContain('#60a5fa');

    // Explicit provider: 'k8s' and 'kubernetes' in GraphIR also map to k8s ramp (including #172554 icon badge fill in dark mode)
    const k8sDirect = {
      version: '3.0.0' as const,
      id: 'k8s-direct',
      metadata: { notation: 'architecture', custom: { coralEdition: '0.2.14' } },
      nodes: [
        { id: 'svc1', type: 'container', symbol: 'arch-deployable', label: 'Ingress Gateway', description: 'Edge proxy', properties: { provider: 'k8s' }, position: { x: 20, y: 20 }, dimensions: { width: 200, height: 110 } },
        { id: 'svc2', type: 'container', symbol: 'arch-deployable', label: 'Worker Service', description: 'Async jobs', properties: { provider: 'kubernetes' }, position: { x: 260, y: 20 }, dimensions: { width: 200, height: 110 } },
      ],
      edges: [],
    };
    const directLight = renderSvg(k8sDirect, { renderStyle: 'anemone', notation: 'architecture', theme: 'light' });
    const directDark = renderSvg(k8sDirect, { renderStyle: 'anemone', notation: 'architecture', theme: 'dark' });
    expect(directLight).toContain('#326ce5');
    expect(directLight).toContain('#a5b4fc');
    expect(directDark).toContain('#172554');
    expect(directDark).toContain('#60a5fa');
  });

  it('renders duotone icon badges inside fitted contours for rectangle, cylinder, stadium, and note while rejecting collisions', async () => {
    const { laid, display, successorSource } = await layoutSample(ARCH_SAMPLE, 'hifi');
    const ane = prepareSpatialScene028(laid, {
      renderStyle: 'anemone',
      edgeRoutes: laid.edgeRoutes,
      semanticGraph: display,
      successorSource,
    });
    // Cylinder database now receives duotone database icon badge positioned strictly below the 0.375 top ellipse rim
    const dbOutline = ane.parts.find((p) => p.id === 'platform.db:outline')!;
    expect(dbOutline.geometry.kind).toBe('stencil-path');
    if (dbOutline.geometry.kind === 'stencil-path') {
      const fitX = dbOutline.geometry.transform.x;
      const fitY = dbOutline.geometry.transform.y;
      const fitW = 100 * dbOutline.geometry.transform.scale;
      const fitH = 80 * dbOutline.geometry.transform.scale;
      const dbBadge = ane.parts.find((p) => p.id === 'platform.db:anemone-icon-badge')!;
      expect(dbBadge).toBeDefined();
      expect(dbBadge.bounds.x).toBeGreaterThanOrEqual(fitX + 8 - 1e-6);
      expect(dbBadge.bounds.x + dbBadge.bounds.width).toBeLessThanOrEqual(fitX + fitW - 8 + 1e-6);
      expect(dbBadge.bounds.y).toBeGreaterThanOrEqual(fitY + Math.ceil(fitH * 0.40) - 1e-6);
      expect(dbBadge.bounds.y + dbBadge.bounds.height).toBeLessThanOrEqual(fitY + fitH - 6 + 1e-6);
    }
    // Duotone paths on platform.web: subtle filled accent layer (not opaque dark ink) + crisp foreground stroke
    const webGlyphs = ane.parts.filter((p) => p.id.startsWith('platform.web:parrotfish-glyph:'));
    expect(webGlyphs.length).toBeGreaterThanOrEqual(2);
    const accentLayer = webGlyphs[0]!;
    const strokeLayer = webGlyphs[1]!;
    expect(accentLayer.geometry.kind).toBe('decoration-path');
    expect(strokeLayer.geometry.kind).toBe('decoration-path');
    if (accentLayer.geometry.kind === 'decoration-path' && strokeLayer.geometry.kind === 'decoration-path') {
      expect(accentLayer.geometry.fill).not.toBe('none');
      expect(accentLayer.geometry.fill).not.toBe(strokeLayer.geometry.stroke);
      expect(strokeLayer.geometry.fill).toBe('none');
      expect(strokeLayer.geometry.strokeWidth).toBe(1.75);
    }
    // Narrow rectangle ('stripe') rejects icon badge cleanly rather than colliding with text
    expect(ane.parts.find((p) => p.id === 'stripe:anemone-icon-badge')).toBeUndefined();

    // Stadium & note fitted-contour placement + rejection of explicitSymbolOf when colliding with text or symbol-marker
    const MIXED = `@diagram block
@coralVersion "0.2.14"
widePill pill as "Long Spacious Pill Element"
shortNote note as "Hi"
wideNote note as "Note header"
`;
    const mixLay = await layoutSample0214(MIXED, 'RIGHT');
    // Widen wideNote & widePill so text clears top-left corner, keep shortNote narrow so text overlaps top-left
    const modifiedLaid = {
      ...mixLay.laid,
      nodes: mixLay.laid.nodes.map((n) => (
        n.id === 'widePill' ? { ...n, dimensions: { width: 280, height: 48 } }
          : n.id === 'wideNote' ? { ...n, dimensions: { width: 220, height: 110 } }
            : n.id === 'shortNote' ? { ...n, dimensions: { width: 72, height: 56 } }
              : n
      )),
    };
    const baseMixed = prepareSpatialScene028(modifiedLaid, {
      style: 'hifi',
      notation: mixLay.notation,
      edgeRoutes: modifiedLaid.edgeRoutes,
    });
    const customBadgeModel: ParrotfishModel = {
      name: 'badge-probe',
      extends: 'anemone',
      nodes: {
        widePill: { iconBadgeFill: '#eef2ff', iconBadgeBorder: '#c7d2fe', glyphStroke: '#4338ca' },
        wideNote: { iconBadgeFill: '#fef3c7', iconBadgeBorder: '#fde68a', glyphStroke: '#b45309' },
        shortNote: { iconBadgeFill: '#fef3c7', iconBadgeBorder: '#fde68a', glyphStroke: '#b45309' },
      },
      symbols: {
        widePill: { name: 'Pill badge', viewBox: '0 0 24 24', paths: [{ d: 'M6 6h12v12H6z', filled: true }, { d: 'M6 6h12v12H6z' }] },
        wideNote: { name: 'Note badge', viewBox: '0 0 24 24', paths: [{ d: 'M6 6h12v12H6z', filled: true }, { d: 'M6 6h12v12H6z' }] },
        shortNote: { name: 'Colliding badge', viewBox: '0 0 24 24', paths: [{ d: 'M6 6h12v12H6z', filled: true }] },
      },
    };
    const mixedStyled = parrotfish(baseMixed, customBadgeModel, { theme: 'light' });
    // widePill & wideNote clear text and fit inside contour; shortNote has explicitSymbolOf but collides with text so MUST be rejected
    const pillOutline = mixedStyled.scene.parts.find((p) => p.id === 'widePill:outline')!;
    const pillBadge = mixedStyled.scene.parts.find((p) => p.id === 'widePill:anemone-icon-badge')!;
    expect(pillBadge).toBeDefined();
    if (pillOutline.geometry.kind === 'stencil-path') {
      const fitX = pillOutline.geometry.transform.x;
      const fitH = 40 * pillOutline.geometry.transform.scale;
      expect(pillBadge.bounds.x).toBeGreaterThanOrEqual(fitX + Math.max(10, Math.round(fitH * 0.25)) - 1e-6);
    }
    expect(mixedStyled.scene.parts.find((p) => p.id === 'wideNote:anemone-icon-badge')).toBeDefined();
    expect(mixedStyled.scene.parts.find((p) => p.id === 'shortNote:anemone-icon-badge')).toBeUndefined();
  });

  it('emits compact presentationOnly provider badge pills strictly on clear non-container rectangle cards', async () => {
    const PROVIDER_SAMPLE = `@diagram architecture
@coralVersion "0.2.14"
vpc group [provider: "aws"] as "AWS VPC" {
  web container [provider: "aws", technology: "React SPA", description: "Storefront"] as "Web Storefront"
  az container [provider: "azure", technology: "Functions", description: "Event Hook"] as "Billing Webhook"
  gcpSvc container [provider: "gcp", technology: "Cloud Run", description: "PDF Maker"] as "Invoice Worker"
  dup container [provider: "aws", technology: "AWS", description: "Already tagged"] as "Tagged Svc"
  db database [provider: "aws", technology: "RDS"] as "Orders DB"
}
vpc.web -> vpc.az
vpc.az -> vpc.gcpSvc
vpc.gcpSvc -> vpc.db
`;
    const { laid, notation } = await layoutSample0214(PROVIDER_SAMPLE, 'DOWN');
    const scene = prepareSpatialScene028(laid, {
      renderStyle: 'anemone',
      notation,
      layoutDirection: 'DOWN',
      edgeRoutes: laid.edgeRoutes,
    });
    const quality = evaluatePreparedSceneQuality0214(scene);
    expect(quality.tier1.pass, JSON.stringify(quality.tier1)).toBe(true);

    const pills = scene.parts.filter((p) => p.id.endsWith(':anemone-provider-pill'));
    const pillByOwner = new Map(pills.map((p) => [p.owner.id, p]));
    expect(pillByOwner.has('vpc.web')).toBe(true);
    expect(pillByOwner.has('vpc.az')).toBe(true);
    expect(pillByOwner.has('vpc.gcpSvc')).toBe(true);
    // Container, already-[AWS]-tagged card, and non-rectangle cylinder must NOT get provider pills
    expect(pillByOwner.has('vpc')).toBe(false);
    expect(pillByOwner.has('vpc.dup')).toBe(false);
    expect(pillByOwner.has('vpc.db')).toBe(false);

    // K8s provider pill via GraphIR (and rejection when card < 96x44 or text collides)
    const k8sPillGraph = {
      version: '3.0.0' as const,
      id: 'k8s-pill',
      metadata: { notation: 'architecture', custom: { coralEdition: '0.2.14' } },
      nodes: [
        { id: 'k8sCard', type: 'container', symbol: 'arch-deployable', label: 'Orders API', description: 'Go service', properties: { provider: 'k8s' }, position: { x: 20, y: 20 }, dimensions: { width: 200, height: 120 } },
        { id: 'tinyCard', type: 'container', symbol: 'arch-deployable', label: 'Mini', properties: { provider: 'kubernetes' }, position: { x: 260, y: 20 }, dimensions: { width: 90, height: 42 } },
        { id: 'tightCard', type: 'container', symbol: 'arch-deployable', label: 'Order Router', properties: { provider: 'k8s' }, position: { x: 260, y: 100 }, dimensions: { width: 110, height: 48 } },
      ],
      edges: [],
    };
    const k8sScene = prepareSpatialScene028(k8sPillGraph, { renderStyle: 'anemone', notation: 'architecture' });
    const k8sPill = k8sScene.parts.find((p) => p.id === 'k8sCard:anemone-provider-pill');
    expect(k8sPill).toBeDefined();
    expect(k8sPill?.geometry.kind === 'text' ? k8sPill.geometry.text : undefined).toBe('K8s');
    expect(k8sScene.parts.find((p) => p.id === 'tinyCard:anemone-provider-pill')).toBeUndefined();
    expect(k8sScene.parts.find((p) => p.id === 'tightCard:anemone-provider-pill')).toBeUndefined();

    for (const [ownerId, expectedTag] of [
      ['vpc.web', 'AWS'],
      ['vpc.az', 'Azure'],
      ['vpc.gcpSvc', 'GCP'],
    ] as const) {
      const pill = pillByOwner.get(ownerId)!;
      expect(pill.presentationOnly).toBe(true);
      expect(pill.geometry.kind).toBe('text');
      if (pill.geometry.kind === 'text') {
        expect(pill.geometry.text).toBe(expectedTag);
        expect(pill.geometry.fontSize).toBe(9.5);
        expect(pill.geometry.fontWeight).toBe(600);
        expect(pill.geometry.backgroundPadX).toBe(4);
        expect(pill.geometry.backgroundPadY).toBe(1);
        expect(pill.geometry.backgroundRadius).toBe(4);
      }
      // Strictly clears icon badge and all other text parts of the owner node
      const otherParts = scene.parts.filter((p) =>
        p.owner.id === ownerId && p.id !== pill.id
        && (p.id.endsWith(':anemone-icon-badge') || p.geometry.kind === 'text' || p.role === 'symbol-marker'));
      for (const other of otherParts) {
        const px = pill.bounds.x - 4;
        const py = pill.bounds.y - 1;
        const pw = pill.bounds.width + 8;
        const ph = pill.bounds.height + 2;
        const hits = px < other.bounds.x + other.bounds.width
          && px + pw > other.bounds.x
          && py < other.bounds.y + other.bounds.height
          && py + ph > other.bounds.y;
        expect(hits).toBe(false);
      }
    }
  });

  it('keeps lowfi and hifi sequence SVGs byte-identical to 4e50aa5b baseline while elevating anemone sequence theme', () => {
    const seqSrc = [
      '@diagram uml-sequence',
      'u actor as "User"',
      'web participant as "Web"',
      'api participant as "API"',
      'm1 = u -> web [sync] as "Request"',
      'choice = alt "ok" {',
      '  m2 = web -> api [sync] as "Forward"',
      '  m3 = api -.-> web [return] as "200"',
      '} else "err" {',
      '  m4 = web -.-> u [return] as "500"',
      '}',
      'note "Auth" on api',
    ].join('\n');
    const g = successorSequenceDisplay028(projectInstalledSourceToSuccessor028(seqSrc).graph!);
    g.interaction!.activations = [{ id: 'act-1', participantId: 'api', startMessageId: 'm2', endMessageId: 'm3' }];
    g.interaction!.groups = [{ id: 'grp-1', label: 'Backend', participantIds: ['web', 'api'] }];
    g.interaction!.regions = [{ id: 'reg-1', label: 'Critical', items: [{ kind: 'message', id: 'm2' }, { kind: 'message', id: 'm3' }] }];
    g.interaction!.items = [{ kind: 'region', id: 'reg-1' }];
    const sha = (s: string) => createHash('sha256').update(s).digest('hex');

    const expectedBaselines = [
      ['lowfi', 'light', '13ccc23d5ed928a3a681277e53cf73e6f4fcc6f2073cb02269fbba7ce1ce810e', '3a9b64ef85edef5d036e559132c586dfbf6ffa630a1d285040d6cbeef210697a'],
      ['lowfi', 'dark', 'c4fdb6de8f253993b629cd93c06f5482c3335b527edc281c187d98ffa536de29', 'b7ed6fb3e83a58675a0bfccf02c2bf530ae99e6bbbbd206c0d89400bec554ab0'],
      ['hifi', 'light', '16e70259d12393978fee2f947ecee2196e7e0f8423e201d14b5a5c1283aac0b4', '9bdb5596a411161077e5d4325ed5290ebb8b1d07d292c1e18444ccc6038c52c6'],
      ['hifi', 'dark', '28f58bf545a3c1b9616bfa6cc120eacff9a2fd1dda6f83653dc6da3eeef7bfc0', '39afe5ce894e576775d01c3d942c3655c5c8100b7e15fee10138a94dc84a6d4f'],
    ] as const;
    for (const [style, theme, svgSha, partsSha] of expectedBaselines) {
      expect(sha(renderSvg(g, { style, theme }))).toBe(svgSha);
      expect(sha(JSON.stringify(prepareSequenceScene028(g, { style, theme }).parts))).toBe(partsSha);
    }

    // Elevated anemone sequence semantic fields in light & dark
    const aneLightTheme = resolveParrotfishSequenceTheme0215('anemone', 'light');
    const aneDarkTheme = resolveParrotfishSequenceTheme0215('anemone', 'dark');
    expect(aneLightTheme.participantHeaderFill).toBeDefined();
    expect(aneLightTheme.activationFill).toBeDefined();
    expect(aneLightTheme.lifelineStroke).toBeDefined();
    expect(aneLightTheme.noteStroke).toBeDefined();
    expect(aneDarkTheme.participantHeaderFill).toBeDefined();
    expect(aneDarkTheme.activationFill).toBeDefined();

    const aneSvgLight = renderSvg(g, { renderStyle: 'anemone', theme: 'light' });
    const aneSvgDark = renderSvg(g, { renderStyle: 'ane', theme: 'dark' });
    expect(aneSvgLight).toContain(aneLightTheme.participantHeaderFill!);
    expect(aneSvgLight).toContain(aneLightTheme.noteStroke!);
    expect(aneSvgDark).toContain(aneDarkTheme.participantHeaderFill!);
    expect(aneSvgDark).toContain(aneDarkTheme.noteStroke!);
    // Geometry stays identical between hifi and anemone sequence scenes
    expect(prepareSequenceScene028(g, { renderStyle: 'anemone', theme: 'light' }).scene)
      .toEqual(prepareSequenceScene028(g, { style: 'hifi', theme: 'light' }).scene);

    // Rich Coral sequence with regions, alt fragment, activation, group, and note exercises all 14 elevated theme tokens
    const richDsl = [
      '@diagram uml-sequence',
      'u actor as "User"',
      'web participant as "Web"',
      'api participant as "API"',
      'r1 = region "Intake" {',
      '  m1 = u -> web [sync] as "Request"',
      '}',
      'r2 = region "Fulfillment" {',
      '  work = activation api {',
      '    choice = alt "ok" {',
      '      m2 = web -> api [sync] as "Forward"',
      '      m3 = api -.-> web [return] as "200"',
      '    } else "err" {',
      '      m4 = web -.-> u [return] as "500"',
      '    }',
      '  }',
      '}',
      'note "Auth" on api',
    ].join('\n');
    const richProjected = projectInstalledSourceToSuccessor028(richDsl);
    expect(richProjected.diagnostics).toEqual([]);
    const richSource = richProjected.graph!;
    richSource.interaction!.groups = [{ id: 'backend', label: 'Backend', participantIds: ['web', 'api'] }];
    const richDisplay = successorSequenceDisplay028(richSource);
    const richLight = renderSvg(richDisplay, { renderStyle: 'anemone', theme: 'light', successorSource: richSource });
    const richDark = renderSvg(richDisplay, { renderStyle: 'anemone', theme: 'dark', successorSource: richSource });
    for (const [svg, aneTheme] of [
      [richLight, aneLightTheme],
      [richDark, aneDarkTheme],
    ] as const) {
      expect(svg).toContain('data-coral-sequence-group="backend"');
      expect(svg).toContain('data-coral-sequence-region="r1"');
      expect(svg).toContain('data-coral-sequence-region="r2"');
      expect(svg).toContain('data-coral-sequence-fragment="choice"');
      expect(svg).toContain('data-coral-sequence-activation="work"');
      expect(svg).toContain('data-coral-sequence-note="');
      expect(svg).toContain(aneTheme.background);
      expect(svg).toContain(aneTheme.stroke);
      expect(svg).toContain(aneTheme.text);
      expect(svg).toContain(aneTheme.edge);
      expect(svg).toContain(aneTheme.noteFill);
      expect(svg).toContain(aneTheme.participantHeaderFill!);
      expect(svg).toContain(aneTheme.participantStroke!);
      expect(svg).toContain(aneTheme.lifelineStroke!);
      expect(svg).toContain(aneTheme.activationFill!);
      expect(svg).toContain(aneTheme.activationStroke!);
      expect(svg).toContain(aneTheme.fragmentFill!);
      expect(svg).toContain(aneTheme.fragmentStroke!);
      expect(svg).toContain(aneTheme.fragmentTabFill!);
      expect(svg).toContain(aneTheme.groupFill!);
      expect(svg).toContain(aneTheme.groupStroke!);
      expect(svg).toContain(aneTheme.regionTints![0]);
      expect(svg).toContain(aneTheme.regionTints![1]);
      expect(svg).toContain(aneTheme.regionBadgeFill!);
      expect(svg).toContain(aneTheme.regionBadgeBorder!);
      expect(svg).toContain(aneTheme.noteStroke!);
    }
  });
});
