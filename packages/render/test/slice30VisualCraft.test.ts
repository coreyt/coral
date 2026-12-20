import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import type { GraphIR } from '@graph-ir/core';
import {
  ANEMONE_DARK_PALETTE_0214,
  ANEMONE_LIGHT_PALETTE_0214,
  ANEMONE_MODEL_0214,
  MONOCHROME_MODEL_0214,
  VISUAL_STYLES_028,
  prepareSpatialScene028,
  projectInstalledSourceToSuccessor028,
  renderSvg,
  renderText,
  renderTextGraph,
  resolveParrotfishSequenceTheme0215,
  sequencePrimitives,
  shapeRegistry,
  stencilAnchorPoint028,
  successorSourceDisplayWithSemanticPorts028,
  visualContour028,
  visualOverdraw028,
  type SequenceGraph,
  type SequenceScene,
} from '../src/index.js';
import * as renderApi from '../src/index.js';
import { layoutGraphForSvg } from '../src/svg/layout.js';
import { evaluatePreparedSceneQuality0214 } from '../src/quality/diagramQuality0214.js';
import { svgPathContour028 } from '../src/svgPathContour028.js';
import { compactLayout, terminalSegmentGlyph } from '../src/textRenderer/cellLayout.js';
import { settings } from '../src/textRenderer/format.js';
import { makeScene } from '../src/textRenderer/textScene.js';
import { notationEdge, notationNode } from '../src/textRenderer/notations.js';
import { applyParrotfishToScene0214 } from '../src/parrotfishCore.js';

function srgbLinear(channel: number): number {
  const s = channel / 255;
  return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}

function relLum(hex: string): number {
  const h = hex.replace('#', '');
  const full = h.length === 3 ? h.split('').map((c) => c + c).join('') : h;
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  return 0.2126 * srgbLinear(r) + 0.7152 * srgbLinear(g) + 0.0722 * srgbLinear(b);
}

function contrastRatio(a: string, b: string): number {
  const l1 = Math.max(relLum(a), relLum(b));
  const l2 = Math.min(relLum(a), relLum(b));
  return (l1 + 0.05) / (l2 + 0.05);
}

async function layoutCoralSource(source: string, renderStyle: 'hifi' | 'lowfi' | 'anemone' = 'anemone', direction: 'RIGHT' | 'DOWN' = 'RIGHT') {
  const projected = projectInstalledSourceToSuccessor028(source);
  expect(projected.diagnostics.filter((d) => d.code.includes('error'))).toEqual([]);
  const successorSource = projected.graph!;
  const { display, semanticInterpretations } = successorSourceDisplayWithSemanticPorts028(successorSource);
  const notation = display.metadata?.notation;
  const laid = await layoutGraphForSvg(display, {
    direction,
    semanticInterpretations,
    svgOptions: { renderStyle, notation },
  });
  return { laid, display, successorSource, notation };
}

const BASELINE_SEQUENCE_GRAPH: SequenceGraph = {
  id: 'slice30-baseline-seq',
  name: 'Slice 30 Baseline Sequence',
  metadata: { notation: 'uml-sequence' },
  nodes: [
    { id: 'user', type: 'actor', symbol: 'uml-actor', label: 'User' },
    { id: 'app', type: 'participant', symbol: 'uml-participant', label: 'App' },
    { id: 'auth', type: 'participant', symbol: 'uml-participant', label: 'Auth' },
  ],
  edges: [
    { id: 'e1', source: 'user', target: 'app', label: 'sign in' },
    { id: 'e2', source: 'app', target: 'auth', label: 'verify' },
    { id: 'e3', source: 'auth', target: 'app', label: 'token' },
    { id: 'e4', source: 'auth', target: 'app', label: 'mfa' },
    { id: 'e5', source: 'auth', target: 'app', label: 'denied' },
    { id: 'e6', source: 'app', target: 'user', label: 'result' },
  ],
  interaction: {
    participants: [
      { id: 'user', nodeId: 'user' },
      { id: 'app', nodeId: 'app' },
      { id: 'auth', nodeId: 'auth' },
    ],
    participantOrder: ['user', 'app', 'auth'],
    messages: [
      { id: 'm1', edgeId: 'e1', kind: 'synchronous', sourceParticipantId: 'user', targetParticipantId: 'app' },
      { id: 'm2', edgeId: 'e2', kind: 'synchronous', sourceParticipantId: 'app', targetParticipantId: 'auth' },
      { id: 'm3', edgeId: 'e3', kind: 'return', sourceParticipantId: 'auth', targetParticipantId: 'app' },
      { id: 'm4', edgeId: 'e4', kind: 'return', sourceParticipantId: 'auth', targetParticipantId: 'app' },
      { id: 'm5', edgeId: 'e5', kind: 'return', sourceParticipantId: 'auth', targetParticipantId: 'app' },
      { id: 'm6', edgeId: 'e6', kind: 'asynchronous', sourceParticipantId: 'app', targetParticipantId: 'user' },
    ],
    messageOrder: ['m1', 'm2', 'm3', 'm4', 'm5', 'm6'],
    activations: [
      { id: 'act1', participantId: 'auth', startMessageId: 'm2', endMessageId: 'm5' },
    ],
    fragments: [
      {
        id: 'f1', kind: 'alt', operands: [
          { id: 'op1', guard: { id: 'g1', text: 'valid' }, messageIds: ['m3', 'm4'] },
          { id: 'op2', guard: { id: 'g2', text: 'invalid' }, messageIds: ['m5'] },
        ],
      },
    ],
    notes: [
      { id: 'n1', text: 'Passwords are never logged', participantIds: ['auth'], messageIds: ['m2'] },
    ],
  },
  sourceTimeline028: {
    participants: [
      { id: 'user', nodeId: 'user' },
      { id: 'app', nodeId: 'app' },
      { id: 'auth', nodeId: 'auth' },
    ],
    participantOrder: ['user', 'app', 'auth'],
    messages: [
      { id: 'm1', edgeId: 'e1', kind: 'synchronous', senderParticipantId: 'user', receiverParticipantId: 'app' },
      { id: 'm2', edgeId: 'e2', kind: 'synchronous', senderParticipantId: 'app', receiverParticipantId: 'auth' },
      { id: 'm3', edgeId: 'e3', kind: 'return', senderParticipantId: 'auth', receiverParticipantId: 'app' },
      { id: 'm4', edgeId: 'e4', kind: 'return', senderParticipantId: 'auth', receiverParticipantId: 'app' },
      { id: 'm5', edgeId: 'e5', kind: 'return', senderParticipantId: 'auth', receiverParticipantId: 'app' },
      { id: 'm6', edgeId: 'e6', kind: 'asynchronous', senderParticipantId: 'app', receiverParticipantId: 'user' },
    ],
    groups: [
      { id: 'grp1', label: 'Backend', participantIds: ['app', 'auth'] },
    ],
    regions: [
      { id: 'reg1', label: 'Auth Flow', items: [{ kind: 'message', id: 'm2' }, { kind: 'fragment', id: 'f1' }] },
    ],
    activations: [
      { id: 'act1', participantId: 'auth' },
    ],
    fragments: [
      {
        id: 'f1', kind: 'alt', operands: [
          { id: 'op1', guard: { id: 'g1', text: 'valid' }, items: [{ kind: 'fragment', id: 'f2' }] },
          { id: 'op2', guard: { id: 'g2', text: 'invalid' }, items: [{ kind: 'message', id: 'm5' }] },
        ],
      },
      {
        id: 'f2', kind: 'alt', operands: [
          { id: 'op3', guard: { id: 'g3', text: 'cached' }, items: [{ kind: 'message', id: 'm3' }] },
          { id: 'op4', guard: { id: 'g4', text: 'challenge' }, items: [{ kind: 'message', id: 'm4' }] },
        ],
      },
    ],
    notes: [
      { id: 'n1', text: 'Passwords are never logged', participantIds: ['auth'] },
    ],
    items: [
      { kind: 'message', id: 'm1' },
      { kind: 'activation-start', id: 'act1' },
      { kind: 'region', id: 'reg1' },
      { kind: 'activation-end', id: 'act1' },
      { kind: 'note', id: 'n1' },
      { kind: 'message', id: 'm6' },
    ],
  },
};

const BASELINE_SEQUENCE_SHA256 = {
  lowfi: {
    light: '70209cd7d4ae6b8ddfa3125c494ef5a8f18ae34aad155837b5d9c4c6ba38474c',
    dark: 'a3636f0c48e80136c836b931ce4044a650a1c05dd35b96c3cc518cc21bb91e9c',
  },
  hifi: {
    light: 'b602ca7654baa3e25aaa84a9620484ada3d8a8ceace42c356530a0bdf6b9ec4f',
    dark: '0ac4558b9245fb0c1cae77991ec46ed8bf739b34a02a8c3c71a373fafee309ca',
  },
} as const;

describe('Slice 30 Visual Craft, Live-Canvas Parity, WCAG Contrast & Plain-Text Fidelity', () => {
  describe('AC-30.1: spatialSceneEffectDefs0221 shared <defs> descriptor', () => {
    it('exports spatialSceneEffectDefs0221 using wider filter bounds and emitting only referenced filters', () => {
      const fn = (renderApi as Record<string, unknown>).spatialSceneEffectDefs0221 as
        | ((scene: ReturnType<typeof prepareSpatialScene028>) => {
          filters: readonly {
            id: string;
            x: string;
            y: string;
            width: string;
            height: string;
            shadows: readonly { dx: number; dy: number; stdDeviation: number; floodColor: string; floodOpacity: string }[];
          }[];
          pattern?: { id: string; width: number; height: number; cx: number; cy: number; r: number; fill: string; opacity: number };
        })
        | undefined;
      expect(typeof fn).toBe('function');

      const graph: GraphIR = {
        version: '3.0.0',
        id: 'defs-probe',
        metadata: { notation: 'flowchart' },
        nodes: [
          { id: 'a', type: 'process', symbol: 'flowchart-process', label: 'A', position: { x: 20, y: 20 }, dimensions: { width: 120, height: 60 } },
        ],
        edges: [],
      };
      const aneLight = prepareSpatialScene028(graph, { renderStyle: 'anemone', theme: 'light' });
      const defs = fn!(aneLight);
      expect(defs.filters.map((f) => f.id)).toEqual(['anemone-shadow-sm']);
      expect(defs.filters[0]).toMatchObject({ x: '-16%', y: '-18%', width: '132%', height: '144%' });
      expect(defs.filters[0]!.shadows).toHaveLength(2);
      expect(defs.pattern).toMatchObject({ id: 'anemone-dots', width: 20, height: 20, cx: 10, cy: 10, r: 1 });

      const mono = prepareSpatialScene028(graph, { style: 'hifi', theme: 'light' });
      const monoDefs = fn!(mono);
      expect(monoDefs.filters).toEqual([]);
      expect(monoDefs.pattern).toBeUndefined();
    });
  });

  describe('AC-30.2: Edge-label z-order, WCAG 2.1 contrast & luminance isDark', () => {
    it('places edge-label and endpoint-label parts after non-container nodes in both scene.parts and serialized SVG while keeping shafts in primary <g data-coral-edge>', async () => {
      const source = [
        '@diagram erd',
        '@coralVersion "0.2.14"',
        'pkg group as "Domain" {',
        '  customers entity as "Customers" {',
        '    columns {',
        '      id uuid [pk]',
        '    }',
        '  }',
        '  orders entity as "Orders" {',
        '    columns {',
        '      id uuid [pk]',
        '      customer_id uuid [fk]',
        '    }',
        '  }',
        '}',
        'pkg.customers ||--o{ pkg.orders [firstLabel: "1", secondLabel: "0..*"] as "places"',
      ].join('\n');
      const { laid, display, successorSource, notation } = await layoutCoralSource(source, 'anemone', 'RIGHT');
      const common = {
        renderStyle: 'anemone' as const,
        notation,
        edgeRoutes: laid.edgeRoutes,
        semanticGraph: display,
        successorSource,
      };
      const scene = prepareSpatialScene028(laid, common);
      const svg = renderSvg(laid, common);

      const containerIds = new Set(scene.resolved.nodes.filter((n) => n.container).map((n) => n.id));
      const lastNonContainerNode = scene.parts.findLastIndex(
        (p) => p.owner.kind === 'node' && !containerIds.has(p.owner.id),
      );
      const firstDeferredLabel = scene.parts.findIndex(
        (p) => p.role === 'edge-label' || p.role === 'endpoint-label',
      );
      expect(lastNonContainerNode).toBeGreaterThanOrEqual(0);
      expect(firstDeferredLabel).toBeGreaterThan(lastNonContainerNode);

      const serializedIds = [...svg.matchAll(/data-coral-part-id="([^"]+)"/g)].map((m) => m[1]);
      expect(serializedIds).toEqual(scene.parts.map((p) => p.id));

      const edgeId = laid.edges[0]!.id;
      const primaryMatch = svg.match(new RegExp(`<g data-coral-edge="${edgeId.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}">([\\s\\S]*?)</g>`));
      expect(primaryMatch).toBeTruthy();
      expect(primaryMatch![1]).toContain(':shaft');
      expect(primaryMatch![1]).not.toContain(':label');
      expect(svg).toContain(`<g data-coral-edge-label-owner="${edgeId}" data-coral-edge-layer="labels">`);
      expect(svg.match(new RegExp(`data-coral-edge="${edgeId.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}"`, 'g'))).toHaveLength(1);
      expect(svg.indexOf('data-coral-edge-layer="labels"')).toBeGreaterThan(
        svg.lastIndexOf('data-coral-node="pkg.orders"'),
      );
    });

    it('satisfies WCAG AA >= 4.5:1 text and >= 3.0:1 UI border contrast across light/dark palettes, accents, and sequence themes', () => {
      // Light hifi / MONO_LIGHT softInk
      expect(contrastRatio(VISUAL_STYLES_028.hifi.softInk, '#ffffff')).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(VISUAL_STYLES_028.hifi.softInk, '#f8fafc')).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(VISUAL_STYLES_028.hifi.softInk, '#f1f5f9')).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(MONOCHROME_MODEL_0214.light!.softInk!, '#ffffff')).toBeGreaterThanOrEqual(4.5);

      // Light containerStroke & containerLabelStroke against canvas, outer fill, and nested fill
      for (const bg of ['#ffffff', '#f8fafc', '#f1f5f9', '#e8eff7']) {
        expect(
          contrastRatio(ANEMONE_LIGHT_PALETTE_0214.containerStroke, bg),
          `light containerStroke ${ANEMONE_LIGHT_PALETTE_0214.containerStroke} vs ${bg}`,
        ).toBeGreaterThanOrEqual(3.0);
      }
      for (const bg of ['#ffffff', '#f8fafc', '#f1f5f9']) {
        expect(
          contrastRatio(ANEMONE_LIGHT_PALETTE_0214.containerLabelStroke!, bg),
          `light containerLabelStroke ${ANEMONE_LIGHT_PALETTE_0214.containerLabelStroke} vs ${bg}`,
        ).toBeGreaterThanOrEqual(3.0);
      }

      // Dark containerStroke & containerLabelStroke
      for (const bg of ['#0b101b', '#111827', '#192235']) {
        expect(
          contrastRatio(ANEMONE_DARK_PALETTE_0214.containerStroke, bg),
          `dark containerStroke ${ANEMONE_DARK_PALETTE_0214.containerStroke} vs ${bg}`,
        ).toBeGreaterThanOrEqual(3.0);
        expect(
          contrastRatio(ANEMONE_DARK_PALETTE_0214.containerLabelStroke!, bg),
          `dark containerLabelStroke ${ANEMONE_DARK_PALETTE_0214.containerLabelStroke} vs ${bg}`,
        ).toBeGreaterThanOrEqual(3.0);
      }

      // Light k8s accent ink & all 11 light + 11 dark accent borders
      const k8sNode = ANEMONE_MODEL_0214.resolveNode!({
        id: 'k8s-c', notationId: 'infrastructure', type: 'container', symbolId: 'infra-container',
        container: false, nestingDepth: 0, theme: 'light',
        node: { id: 'k8s-c', type: 'container', label: 'Pod', properties: { provider: 'k8s' } },
      });
      expect(contrastRatio(k8sNode!.pillTextColor!, '#f1f5f9')).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(k8sNode!.pillTextColor!, '#eef2ff')).toBeGreaterThanOrEqual(4.5);

      const accentContexts = (t: 'light' | 'dark'): Array<[string, Parameters<NonNullable<typeof ANEMONE_MODEL_0214.resolveNode>>[0]]> => [
        ['coral', { id: 'p1', notationId: 'architecture', type: 'person', symbolId: 'arch-person', container: false, nestingDepth: 0, theme: t, node: { id: 'p1', type: 'person', label: 'User' } }],
        ['indigo', { id: 'p2', notationId: 'architecture', type: 'system', symbolId: 'arch-system', container: false, nestingDepth: 0, theme: t, node: { id: 'p2', type: 'system', label: 'Sys' } }],
        ['teal', { id: 'p3', notationId: 'architecture', type: 'service', symbolId: 'arch-service', container: false, nestingDepth: 0, theme: t, node: { id: 'p3', type: 'service', label: 'Svc' } }],
        ['sky', { id: 'p4', notationId: 'architecture', type: 'gateway', symbolId: 'arch-gateway', container: false, nestingDepth: 0, theme: t, node: { id: 'p4', type: 'gateway', label: 'GW' } }],
        ['amber', { id: 'p5', notationId: 'architecture', type: 'database', symbolId: 'arch-database', container: false, nestingDepth: 0, theme: t, node: { id: 'p5', type: 'database', label: 'DB' } }],
        ['violet', { id: 'p6', notationId: 'architecture', type: 'queue', symbolId: 'arch-queue', container: false, nestingDepth: 0, theme: t, node: { id: 'p6', type: 'queue', label: 'Q' } }],
        ['emerald', { id: 'p7', notationId: 'infrastructure', type: 'waf', symbolId: 'infra-waf', container: false, nestingDepth: 0, theme: t, node: { id: 'p7', type: 'waf', label: 'WAF' } }],
        ['slate', { id: 'p8', notationId: 'infrastructure', type: 'boundary', symbolId: 'infra-boundary', container: true, nestingDepth: 0, theme: t, node: { id: 'p8', type: 'boundary', label: 'Net' } }],
        ['aws', { id: 'p9', notationId: 'infrastructure', type: 'container', symbolId: 'infra-container', container: false, nestingDepth: 0, theme: t, node: { id: 'p9', type: 'container', label: 'ECS', properties: { provider: 'aws' } } }],
        ['gcp', { id: 'p10', notationId: 'infrastructure', type: 'container', symbolId: 'infra-container', container: false, nestingDepth: 0, theme: t, node: { id: 'p10', type: 'container', label: 'Run', properties: { provider: 'gcp' } } }],
        ['k8s', { id: 'p11', notationId: 'infrastructure', type: 'container', symbolId: 'infra-container', container: false, nestingDepth: 0, theme: t, node: { id: 'p11', type: 'container', label: 'Pod', properties: { provider: 'k8s' } } }],
        ['block', { id: 'b1', notationId: 'block', type: 'block', symbolId: 'block-box', container: false, nestingDepth: 0, theme: t, node: { id: 'b1', type: 'block', label: 'Unit' } }],
        ['external', { id: 'e1', notationId: 'architecture', type: 'externalSystem', symbolId: 'arch-external', container: false, nestingDepth: 0, theme: t, node: { id: 'e1', type: 'externalSystem', label: 'Ext' } }],
      ];
      for (const [name, ctx] of accentContexts('dark')) {
        const style = ANEMONE_MODEL_0214.resolveNode!(ctx);
        const bg = style?.fill ?? ANEMONE_DARK_PALETTE_0214.paper;
        expect(contrastRatio(style!.stroke!, ANEMONE_DARK_PALETTE_0214.background), `${name} dark border vs canvas`).toBeGreaterThanOrEqual(3.0);
        expect(contrastRatio(style!.stroke!, bg), `${name} dark border vs fill`).toBeGreaterThanOrEqual(3.0);
        if (style?.pillBorder && style?.pillFill) {
          expect(contrastRatio(style.pillBorder, style.pillFill), `${name} dark pillBorder vs pillFill`).toBeGreaterThanOrEqual(3.0);
        }
      }
      for (const [name, ctx] of accentContexts('light')) {
        const style = ANEMONE_MODEL_0214.resolveNode!(ctx);
        for (const bg of [ANEMONE_LIGHT_PALETTE_0214.paper, ANEMONE_LIGHT_PALETTE_0214.background, ANEMONE_LIGHT_PALETTE_0214.containerFill]) {
          expect(contrastRatio(style!.stroke!, bg), `${name} light border ${style!.stroke} vs ${bg}`).toBeGreaterThanOrEqual(3.0);
        }
        if (style?.pillBorder && style?.pillFill) {
          expect(contrastRatio(style.pillBorder, style.pillFill), `${name} light pillBorder vs pillFill`).toBeGreaterThanOrEqual(3.0);
        }
      }
      const lightStateContainer = ANEMONE_MODEL_0214.resolveNode!({
        id: 'st-c', notationId: 'uml-state', type: 'composite', symbolId: 'uml-state-composite',
        container: true, nestingDepth: 0, theme: 'light', node: { id: 'st-c', type: 'composite', label: 'Active' },
      });
      for (const bg of ['#f8fafc', '#f1f5f9']) {
        expect(contrastRatio(lightStateContainer!.stroke!, bg), `light uml-state container stroke vs ${bg}`).toBeGreaterThanOrEqual(3.0);
      }
      // Edge label strokes & sketch container/edge label strokes
      expect(contrastRatio(ANEMONE_LIGHT_PALETTE_0214.edgeLabelStroke!, '#f8fafc')).toBeGreaterThanOrEqual(3.0);
      expect(contrastRatio(ANEMONE_LIGHT_PALETTE_0214.edgeLabelStroke!, '#ffffff')).toBeGreaterThanOrEqual(3.0);
      expect(contrastRatio(ANEMONE_DARK_PALETTE_0214.edgeLabelStroke!, '#0b101b')).toBeGreaterThanOrEqual(3.0);
      expect(contrastRatio(ANEMONE_DARK_PALETTE_0214.edgeLabelStroke!, '#192235')).toBeGreaterThanOrEqual(3.0);
      const lightSketchPal = ANEMONE_MODEL_0214.resolvePalette!({ notationId: 'sketch', theme: 'light' });
      expect(contrastRatio(lightSketchPal.containerLabelStroke!, '#faf8f4')).toBeGreaterThanOrEqual(3.0);
      expect(contrastRatio(lightSketchPal.edgeLabelStroke!, '#faf8f4')).toBeGreaterThanOrEqual(3.0);
      // Dark sketch containerStroke & label strokes
      const darkSketchPal = ANEMONE_MODEL_0214.resolvePalette!({ notationId: 'sketch', theme: 'dark' });
      expect(contrastRatio(darkSketchPal.containerStroke!, '#161513')).toBeGreaterThanOrEqual(3.0);
      expect(contrastRatio(darkSketchPal.containerStroke!, '#1d1b18')).toBeGreaterThanOrEqual(3.0);
      expect(contrastRatio(darkSketchPal.containerLabelStroke!, '#161513')).toBeGreaterThanOrEqual(3.0);
      expect(contrastRatio(darkSketchPal.containerLabelStroke!, '#22201d')).toBeGreaterThanOrEqual(3.0);
      expect(contrastRatio(darkSketchPal.edgeLabelStroke!, '#161513')).toBeGreaterThanOrEqual(3.0);

      // Full light & dark Anemone sequence strokes
      const seqLight = resolveParrotfishSequenceTheme0215('anemone', 'light');
      expect(contrastRatio(seqLight.lifelineStroke!, '#f8fafc')).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(seqLight.stroke, '#f8fafc')).toBeGreaterThanOrEqual(3.0);
      expect(contrastRatio(seqLight.fragmentStroke!, '#f1f5f9')).toBeGreaterThanOrEqual(3.0);
      expect(contrastRatio(seqLight.groupStroke!, '#f1f5f9')).toBeGreaterThanOrEqual(3.0);
      expect(contrastRatio(seqLight.participantStroke!, '#eef2ff')).toBeGreaterThanOrEqual(3.0);
      expect(contrastRatio(seqLight.activationStroke!, '#e0f2fe')).toBeGreaterThanOrEqual(3.0);
      expect(contrastRatio(seqLight.noteStroke!, '#fffbeb')).toBeGreaterThanOrEqual(3.0);

      const seqDark = resolveParrotfishSequenceTheme0215('anemone', 'dark');
      expect(contrastRatio(seqDark.lifelineStroke!, '#0b101b')).toBeGreaterThanOrEqual(3.0);
      expect(contrastRatio(seqDark.stroke, '#0b101b')).toBeGreaterThanOrEqual(3.0);
      expect(contrastRatio(seqDark.fragmentStroke!, '#111827')).toBeGreaterThanOrEqual(3.0);
      expect(contrastRatio(seqDark.groupStroke!, '#111827')).toBeGreaterThanOrEqual(3.0);
      expect(contrastRatio(seqDark.participantStroke!, '#1e254b')).toBeGreaterThanOrEqual(3.0);
      expect(contrastRatio(seqDark.noteStroke!, '#282012')).toBeGreaterThanOrEqual(3.0);
    });

    it('uses WCAG relative luminance for sequence isDark (incl. unparseable/named fallback returning false)', () => {
      const miniScene: SequenceScene = {
        width: 300, height: 180, fontSize: 12, lineHeight: 16,
        font: { size: 12, lineHeight: 16 },
        messageFont: { size: 12, lineHeight: 16 },
        faces: [], title: 'Lum', description: 'Lum',
        participants: [], messages: [], activations: [], notes: [], fragments: [],
        regions: [{ id: 'r1', x: 10, y: 10, width: 200, height: 80, headingHeight: 20, accessibleName: 'R1' }],
      };
      const regionFillOf = (bg: string) => {
        const prims = sequencePrimitives(miniScene, {
          background: bg, fill: '#fff', stroke: '#000', text: '#000', edge: '#000', noteFill: '#ff0',
        }, 'hifi');
        const reg = prims.find((p) => p.attrs['data-coral-sequence-region'] === 'r1');
        const rect = reg?.children?.find((c) => c.tag === 'rect');
        return String(rect?.attrs.fill);
      };
      expect(regionFillOf('#ffffff')).toBe('#f1f5f9');
      expect(regionFillOf('#1e1e1e')).toBe('#1e293b');
      expect(regionFillOf('#2d2d2d')).toBe('#1e293b');
      expect(regionFillOf('#0b101b')).toBe('#1e293b');
      expect(regionFillOf('#161513')).toBe('#1e293b');
      expect(regionFillOf('#fff')).toBe('#f1f5f9');
      expect(regionFillOf('#000')).toBe('#1e293b');
      expect(regionFillOf('rgb(20, 20, 25)')).toBe('#1e293b');
      expect(regionFillOf('rgb(245, 245, 250)')).toBe('#f1f5f9');
      // Unparseable or named colors fall back to light (false)
      expect(regionFillOf('black')).toBe('#f1f5f9');
      expect(regionFillOf('not-a-color')).toBe('#f1f5f9');
      // Light color starting with '#2' would have fooled prefix check; luminance classifies it properly!
      expect(regionFillOf('#22eeff')).toBe('#f1f5f9');
    });
  });

  describe('AC-30.3: 48 duotone ICON_GLYPHS, Option A clipart-to-card & native infrastructure pills', () => {
    it('provides >= 48 valid duotone icons in parrotfishCore', () => {
      const src = readFileSync(resolve(import.meta.dirname, '../src/parrotfishCore.ts'), 'utf8');
      const match = src.match(/const ICON_GLYPHS[\s\S]*?\n\};/);
      expect(match).toBeTruthy();
      const keys = [...match![0].matchAll(/^\s+(?:'([^']+)'|([a-zA-Z0-9_]+)):\s*\[/gm)].map((m) => m[1] ?? m[2]);
      expect(keys.length).toBeGreaterThanOrEqual(48);
      // Every entry contains a filled accent path and a stroke path
      const filledCount = (match![0].match(/filled:\s*true/g) ?? []).length;
      expect(filledCount).toBeGreaterThanOrEqual(48);
    });

    it('renders all 12 non-container bespoke clipart shapes as rounded elevated cards with icon badges while excluding pipe and cylinder', () => {
      const clipart12 = [
        ['brain', 'aiml', 'aiml-model'],
        ['cube', 'aiml', 'aiml-vector-store'],
        ['neural-net', 'aiml', 'aiml-embedding'],
        ['chip', 'aiml', 'aiml-gpu'],
        ['chat-bubble', 'aiml', 'aiml-prompt'],
        ['shield', 'aiml', 'aiml-guardrail'],
        ['gear', 'aiml', 'aiml-tool'],
        ['funnel', 'data-engineering', 'data-transform'],
        ['warehouse', 'data-engineering', 'data-warehouse'],
        ['lake', 'data-engineering', 'data-lake'],
        ['wave', 'data-engineering', 'data-stream'],
        ['dashboard', 'data-engineering', 'data-dashboard'],
      ] as const;

      for (const [shapeId, notation, symbol] of clipart12) {
        const graph: GraphIR = {
          version: '3.0.0',
          id: `clip-${shapeId}`,
          metadata: { notation, custom: { coralEdition: '0.2.14' } },
          nodes: [
            {
              id: 'n1', type: shapeId, symbol, label: 'Node',
              description: 'Details',
              properties: { provider: 'aws' },
              position: { x: 20, y: 20 },
              dimensions: { width: 200, height: 120 },
            },
          ],
          edges: [],
        };
        const scene = prepareSpatialScene028(graph, { renderStyle: 'anemone', notation });
        const outline = scene.parts.find((p) => p.id === 'n1:outline')!;
        expect(outline.geometry.kind).toBe('stencil-path');
        if (outline.geometry.kind === 'stencil-path') {
          expect(outline.geometry.filterId, `${shapeId} filterId`).toBe('anemone-shadow-sm');
          // Rounded card path uses quadratic corners instead of raw bespoke clipart path
          expect(outline.geometry.d, `${shapeId} card path`).toMatch(/^M[\d.]+ 0 H[\d.]+ Q/);
          expect(outline.geometry.transform.scale, `${shapeId} uniform card transform`).toBe(1);
        }
        expect(scene.parts.find((p) => p.id === 'n1:parrotfish-accent'), `${shapeId} accent`).toBeDefined();
        expect(scene.parts.find((p) => p.id === 'n1:anemone-icon-badge'), `${shapeId} icon badge`).toBeDefined();
        expect(scene.parts.find((p) => p.id === 'n1:anemone-provider-pill'), `${shapeId} provider pill`).toBeDefined();
      }

      // Container pipe must NOT be transformed into an elevated card
      const pipeGraph: GraphIR = {
        version: '3.0.0',
        id: 'pipe-excl',
        metadata: { notation: 'data-engineering', custom: { coralEdition: '0.2.14' } },
        nodes: [{
          id: 'p1', type: 'pipeline', symbol: 'data-pipeline', label: 'Pipe',
          position: { x: 20, y: 20 }, dimensions: { width: 300, height: 120 },
          children: [{ id: 'c1', type: 'batch', symbol: 'data-batch', label: 'Job', position: { x: 60, y: 50 }, dimensions: { width: 100, height: 48 } }],
        }],
        edges: [],
      };
      const pipeScene = prepareSpatialScene028(pipeGraph, { renderStyle: 'anemone', notation: 'data-engineering' });
      const pipeOutline = pipeScene.parts.find((p) => p.id === 'p1:outline')!;
      if (pipeOutline.geometry.kind === 'stencil-path') {
        expect(pipeOutline.geometry.filterId).toBeUndefined();
        expect(pipeOutline.geometry.d).not.toMatch(/^M[\d.]+ 0 H[\d.]+ Q/);
      }
      expect(pipeScene.parts.find((p) => p.id === 'p1:anemone-provider-pill')).toBeUndefined();

      // Raw cylinder database stays pill-free and keeps cylinder silhouette
      const dbGraph: GraphIR = {
        version: '3.0.0',
        id: 'cyl-excl',
        metadata: { notation: 'infrastructure', custom: { coralEdition: '0.2.14' } },
        nodes: [{ id: 'db', type: 'database', symbol: 'infra-database', label: 'Orders DB', properties: { provider: 'aws' }, position: { x: 20, y: 20 }, dimensions: { width: 160, height: 120 } }],
        edges: [],
      };
      const dbScene = prepareSpatialScene028(dbGraph, { renderStyle: 'anemone', notation: 'infrastructure' });
      expect(dbScene.parts.find((p) => p.id === 'db:anemone-provider-pill')).toBeUndefined();

      // Custom extends: 'anemone' models keep raw clipart silhouettes without stamping card accents/badges/pills
      const customBrainGraph: GraphIR = {
        version: '3.0.0',
        id: 'custom-pf2-brain',
        metadata: { notation: 'aiml', custom: { coralEdition: '0.2.14' } },
        nodes: [{
          id: 'm1', type: 'model', symbol: 'aiml-model', label: 'LLM',
          description: 'Classifier',
          properties: { provider: 'aws' },
          position: { x: 20, y: 20 }, dimensions: { width: 200, height: 120 },
        }],
        edges: [],
      };
      const customScene = prepareSpatialScene028(customBrainGraph, {
        style: 'hifi',
        notation: 'aiml',
        parrotfish: { name: 'custom-pf2', extends: 'anemone' },
      });
      const customOutline = customScene.parts.find((p) => p.id === 'm1:outline')!;
      expect(customOutline.geometry.kind === 'stencil-path' && customOutline.geometry.d).not.toMatch(/^M[\d.]+ 0 H[\d.]+ Q/);
      expect(customScene.parts.find((p) => p.id === 'm1:parrotfish-accent')).toBeUndefined();
      expect(customScene.parts.find((p) => p.id === 'm1:anemone-icon-badge')).toBeUndefined();
      expect(customScene.parts.find((p) => p.id === 'm1:anemone-provider-pill')).toBeUndefined();

      // Arrowheads land on the card boundary (never buried inside opaque clipart cards) for all 12 shapes
      for (const [shapeId, notation, symbol] of clipart12) {
        const edgeGraph: GraphIR = {
          version: '3.0.0',
          id: `clip-edge-${shapeId}`,
          metadata: { notation, custom: { coralEdition: '0.2.17' } },
          nodes: [
            { id: 'src', type: 'service', symbol: 'arch-service', label: 'Src', position: { x: 40, y: 80 }, dimensions: { width: 160, height: 120 } },
            { id: 'right', type: shapeId, symbol, label: 'Right', position: { x: 340, y: 80 }, dimensions: { width: 160, height: 120 } },
            { id: 'bottom', type: shapeId, symbol, label: 'Bottom', position: { x: 40, y: 320 }, dimensions: { width: 160, height: 120 } },
          ],
          edges: [
            { id: 'eh', source: 'src', target: 'right' },
            { id: 'ev', source: 'src', target: 'bottom' },
          ],
        };
        const edgeScene = prepareSpatialScene028(edgeGraph, { renderStyle: 'anemone', notation });
        const rightOutline = edgeScene.parts.find((p) => p.owner.id === 'right' && p.role === 'outline')!;
        const bottomOutline = edgeScene.parts.find((p) => p.owner.id === 'bottom' && p.role === 'outline')!;
        const ehMarker = edgeScene.parts.find((p) => p.owner.id === 'eh' && p.geometry.kind === 'marker' && p.role === 'target-marker')!;
        const evMarker = edgeScene.parts.find((p) => p.owner.id === 'ev' && p.geometry.kind === 'marker' && p.role === 'target-marker')!;
        expect(ehMarker, `${shapeId} ehMarker`).toBeDefined();
        expect(evMarker, `${shapeId} evMarker`).toBeDefined();
        if (ehMarker.geometry.kind === 'marker') {
          expect(Math.abs(ehMarker.geometry.contact.x - rightOutline.bounds.x), `${shapeId} horizontal contact`).toBeLessThanOrEqual(0.5);
        }
        if (evMarker.geometry.kind === 'marker') {
          expect(Math.abs(evMarker.geometry.contact.y - bottomOutline.bounds.y), `${shapeId} vertical contact`).toBeLessThanOrEqual(0.5);
        }
      }

      // Narrow ERD entity preserves PK/FK text when badge pills do not fit
      const narrowErd: GraphIR = {
        version: '3.0.0', id: 'narrow-erd', metadata: { notation: 'erd', custom: { coralEdition: '0.2.14' } },
        nodes: [{
          id: 't1', type: 'entity', symbol: 'erd-entity', label: 'T',
          position: { x: 0, y: 0 }, dimensions: { width: 220, height: 100 },
          properties: { erdColumns0214: [{ name: 'id', type: 'uuid', flags: ['pk', 'fk'] }] },
        }],
        edges: [],
      };
      const baseScene = prepareSpatialScene028(narrowErd, { style: 'hifi', notation: 'erd' });
      const shrunkScene = {
        ...baseScene,
        parts: baseScene.parts.map((part) => (
          part.id === 't1:outline' && part.geometry.kind === 'stencil-path'
            ? { ...part, bounds: { ...part.bounds, width: 35 }, geometry: { ...part.geometry, transform: { ...part.geometry.transform, scale: 0.35 } } }
            : part
        )),
      };
      const styled = applyParrotfishToScene0214(shrunkScene, 'anemone', 'light');
      expect(styled.parts.filter((p) => p.id.includes(':anemone-key-bg:'))).toEqual([]);
      expect(styled.parts.some((p) => p.geometry.kind === 'text' && p.geometry.text.includes('PK,FK'))).toBe(true);
    });

    it('emits provider pills on native infrastructure non-cylinder card nodes with 0 edge-text-crossing', async () => {
      const INFRA_SOURCE = [
        '@diagram infrastructure',
        '@coralVersion "0.2.14"',
        'vpc vpc [provider: "aws"] as "VPC" {',
        '  api container [provider: "aws", technology: "ECS", description: "Orders API"] as "Orders"',
        '  vm compute [provider: "gcp", technology: "GCE", description: "Worker"] as "Batch"',
        '  mon monitoring [provider: "azure", technology: "Monitor", description: "Metrics"] as "Obs"',
        '  db database [provider: "aws", technology: "RDS"] as "DB"',
        '}',
        'vpc.api -> vpc.vm',
        'vpc.vm -> vpc.mon',
        'vpc.api -> vpc.db',
      ].join('\n');
      const { laid, display, successorSource, notation } = await layoutCoralSource(INFRA_SOURCE, 'anemone', 'RIGHT');
      const scene = prepareSpatialScene028(laid, {
        renderStyle: 'anemone', notation, edgeRoutes: laid.edgeRoutes, semanticGraph: display, successorSource,
      });
      const quality = evaluatePreparedSceneQuality0214(scene);
      expect(quality.tier1.findings.filter((f) => f.kind === 'edge-text-crossing')).toEqual([]);
      const pillOwners = new Set(scene.parts.filter((p) => p.id.endsWith(':anemone-provider-pill')).map((p) => p.owner.id));
      expect(pillOwners.has('vpc.api')).toBe(true);
      expect(pillOwners.has('vpc.vm')).toBe(true);
      expect(pillOwners.has('vpc.mon')).toBe(true);
      expect(pillOwners.has('vpc.db')).toBe(false);
    });
  });

  describe('AC-30.4: visualContour028 lowfi organic contours & tactile sketch under anemone', () => {
    it.each(['cloud', 'note', 'cylinder', 'hexagon', 'trapezoid', 'triangle', 'actor'] as const)(
      '%s produces distinct lowfi organic contour for both string ID and ShapeDefinition while preserving compass anchors',
      (id) => {
        const installed = shapeRegistry.get(id)!;
        const fromId = visualContour028(id, 'lowfi');
        const fromObj = visualContour028(installed, 'lowfi');
        expect(fromId).toBe(fromObj);
        expect(fromId).not.toBe(installed.path);
        expect(visualContour028(installed, 'hifi')).toBe(installed.path);
        const sampled = svgPathContour028({ ...installed, path: fromId });
        const anchors = id === 'triangle' ? ['N', 'S', 'E', 'W'] as const
          : id === 'hexagon' ? ['N', 'S', 'E', 'W', 'NE', 'NW'] as const
          : ['N', 'S', 'E', 'W'] as const;
        for (const anchor of anchors) {
          const point = stencilAnchorPoint028(installed, anchor);
          const dist = Math.min(...sampled.flatMap((s) => [s.start, s.end]).map((p) => Math.hypot(p.x - point.x, p.y - point.y)));
          // Match exact catalog arc-sampling precision on cloud's A-command lobes.
          const exactSampled = svgPathContour028(installed);
          const exactDist = Math.min(...exactSampled.flatMap((s) => [s.start, s.end]).map((p) => Math.hypot(p.x - point.x, p.y - point.y)));
          expect(dist, `${id} ${anchor}`).toBeLessThan(Math.max(0.00001, exactDist + 1e-6));
        }
      },
    );

    it('supports organic lowfi contour for rounded rectangle while keeping visualOverdraw028 empty', () => {
      const installed = shapeRegistry.get('rectangle')!;
      const roundedFromId = visualContour028('rectangle', 'lowfi', { cornerRadius: 8 });
      const roundedFromObj = visualContour028(installed, 'lowfi', { cornerRadius: 8 });
      expect(roundedFromId).toBe(roundedFromObj);
      expect(roundedFromId).not.toBe(visualContour028('rectangle', 'hifi', { cornerRadius: 8 }));
      expect(visualOverdraw028('rectangle', 'lowfi', { cornerRadius: 8 })).toEqual([]);
      expect(visualOverdraw028(installed, 'lowfi', { cornerRadius: 8 })).toEqual([]);
    });

    it('gives @diagram sketch under anemone organic lowfi contours & uneven edge ink with #FAF8F4 paper and Coral Inter typography', async () => {
      const src = [
        '@diagram sketch',
        'idea cloud [symbol: "sketch-cloud"] as "Idea"',
        'next step [symbol: "sketch-step"] as "Next"',
        'idea -> next as "flow"',
      ].join('\n');
      const { laid, display, successorSource, notation } = await layoutCoralSource(src, 'anemone', 'RIGHT');
      const light = prepareSpatialScene028(laid, {
        renderStyle: 'anemone', theme: 'light', notation, edgeRoutes: laid.edgeRoutes, semanticGraph: display, successorSource,
      });
      const dark = prepareSpatialScene028(laid, {
        renderStyle: 'anemone', theme: 'dark', notation, edgeRoutes: laid.edgeRoutes, semanticGraph: display, successorSource,
      });
      expect(light.background0214?.toLowerCase()).toBe('#faf8f4');
      expect(dark.background0214?.toLowerCase()).toBe('#161513');
      expect(light.fontFamily).toContain('Coral Inter');
      const cloudOutline = light.parts.find((p) => p.id === 'idea:outline')!;
      expect(cloudOutline.geometry.kind === 'stencil-path' && cloudOutline.geometry.d).toBe(visualContour028('cloud', 'lowfi'));
      const shaft = light.parts.find((p) => p.role === 'edge-shaft')!;
      expect(shaft.geometry.kind === 'route' && shaft.geometry.d).toContain(' C');

      // Explicit parrotfish: 'anemone' on sketch also gets organic lowfi contours; 'monochrome' stays hifi
      const pfSketch = prepareSpatialScene028(laid, {
        style: 'hifi', parrotfish: 'anemone', theme: 'light', notation, edgeRoutes: laid.edgeRoutes, semanticGraph: display, successorSource,
      });
      const pfCloud = pfSketch.parts.find((p) => p.id === 'idea:outline')!;
      expect(pfCloud.geometry.kind === 'stencil-path' && pfCloud.geometry.d).toBe(visualContour028('cloud', 'lowfi'));

      const monoSketch = prepareSpatialScene028(laid, {
        style: 'hifi', parrotfish: 'monochrome', theme: 'light', notation, edgeRoutes: laid.edgeRoutes, semanticGraph: display, successorSource,
      });
      const monoCloud = monoSketch.parts.find((p) => p.id === 'idea:outline')!;
      expect(monoCloud.geometry.kind === 'stencil-path' && monoCloud.geometry.d).toBe(visualContour028('cloud', 'hifi'));
    });
  });

  describe('AC-30.5: Pure parrotfishCore erd/uml-class sub-runs & byte-identical mono uml-sequence', () => {
    it('adds zebra bands, PK/FK/UK pills, visibility accents, and right-aligned type tokens in anemone without overflowing or changing mono', () => {
      const erdGraph: GraphIR = {
        version: '3.0.0',
        id: 'erd-craft',
        metadata: { notation: 'erd', custom: { coralEdition: '0.2.14' } },
        nodes: [{
          id: 'users', type: 'entity', label: 'Users',
          position: { x: 20, y: 20 }, dimensions: { width: 280, height: 150 },
          properties: {
            erdColumns0214: [
              { name: 'id', type: 'uuid', flags: ['pk'] },
              { name: 'org_id', type: 'uuid', flags: ['fk'] },
              { name: 'email', type: 'varchar', flags: ['uk', 'null'] },
            ],
          },
        }],
        edges: [],
      };
      const erdAne = prepareSpatialScene028(erdGraph, { renderStyle: 'anemone', notation: 'erd' });
      const erdMono = prepareSpatialScene028(erdGraph, { style: 'hifi', notation: 'erd' });
      const outline = erdAne.parts.find((p) => p.id === 'users:outline')!;
      expect(erdAne.parts.some((p) => p.id.includes(':anemone-zebra:'))).toBe(true);
      expect(erdAne.parts.some((p) => p.geometry.kind === 'text' && p.geometry.text === 'PK')).toBe(true);
      expect(erdAne.parts.some((p) => p.geometry.kind === 'text' && p.geometry.text === 'FK')).toBe(true);
      expect(erdAne.parts.some((p) => p.geometry.kind === 'text' && p.geometry.text === 'UK')).toBe(true);
      expect(erdAne.parts.some((p) => p.id.includes(':anemone-type:'))).toBe(true);
      for (const p of erdAne.parts.filter((part) => part.presentationOnly && part.id.includes(':anemone-'))) {
        expect(p.bounds.x).toBeGreaterThanOrEqual(outline.bounds.x - 1e-6);
        expect(p.bounds.x + p.bounds.width).toBeLessThanOrEqual(outline.bounds.x + outline.bounds.width + 1e-6);
      }
      expect(erdMono.parts.some((p) => p.id.includes(':anemone-'))).toBe(false);

      const umlGraph: GraphIR = {
        version: '3.0.0',
        id: 'uml-craft',
        metadata: { notation: 'uml-class' },
        nodes: [{
          id: 'order', type: 'class', label: 'Order',
          position: { x: 20, y: 20 }, dimensions: { width: 210, height: 126 },
          classifier: {
            kind: 'class', name: 'Order',
            compartments: [
              {
                id: 'attrs', kind: 'attributes',
                items: [
                  { id: 'a1', kind: 'attribute', name: 'id', type: 'UUID', visibility: 'private' },
                  { id: 'a2', kind: 'attribute', name: 'total', type: 'Money', visibility: 'public' },
                ],
              },
              {
                id: 'ops', kind: 'operations',
                items: [
                  { id: 'o1', kind: 'operation', name: 'submit', parameters: [], returnType: 'void', visibility: 'protected' },
                  { id: 'o2', kind: 'operation', name: 'sync', parameters: [], returnType: 'bool', visibility: 'package' },
                ],
              },
            ],
          },
        }],
        edges: [],
      };
      const umlAne = prepareSpatialScene028(umlGraph, { renderStyle: 'anemone', notation: 'uml-class' });
      const umlMono = prepareSpatialScene028(umlGraph, { style: 'hifi', notation: 'uml-class' });
      expect(umlAne.parts.some((p) => p.id.includes(':anemone-vis:'))).toBe(true);
      expect(umlAne.parts.some((p) => p.id.includes(':anemone-type:'))).toBe(true);
      expect(umlMono.parts.some((p) => p.id.includes(':anemone-'))).toBe(false);
    });

    it('keeps monochrome lowfi and hifi uml-sequence SVG output byte-identical to pre-Slice-30 baseline', () => {
      for (const style of ['lowfi', 'hifi'] as const) {
        for (const theme of ['light', 'dark'] as const) {
          const svg = renderSvg(BASELINE_SEQUENCE_GRAPH, { style, theme });
          const digest = createHash('sha256').update(svg).digest('hex');
          expect(digest, `${style} ${theme}`).toBe(BASELINE_SEQUENCE_SHA256[style][theme]);
        }
      }
      // Anemone sequence still receives opt-in polish (rounded participant headers & activations)
      const aneSeqSvg = renderSvg(BASELINE_SEQUENCE_GRAPH, { renderStyle: 'anemone', theme: 'light' });
      expect(aneSeqSvg).toContain('rx="7"');
    });
  });

  describe('AC-30.6: Plain-text fidelity (textRenderer)', () => {
    it('resolves explicit [symbol: "..."] overrides via renderSymbolId', async () => {
      const src = [
        '@diagram flowchart',
        'gate process [symbol: "flowchart-decision"] as "Allowed?"',
        'gate -> gate',
      ].join('\n');
      const res = await renderText(src, { profile: 'document' });
      expect(res.text).toContain('< Allowed? >');

      const archRes = await renderText([
        '@diagram architecture',
        '@coralVersion "0.2.14"',
        'u service [symbol: "arch-actor"] as "Alice"',
        'ext service [symbol: "arch-external-system"] as "Stripe"',
        'u -> ext',
      ].join('\n'), { profile: 'document' });
      expect(archRes.text).toContain('(actor) Alice');
      expect(archRes.text).toContain('(ext) Stripe');

      const dataRes = await renderText([
        '@diagram data-engineering',
        'dw batch [symbol: "data-warehouse"] as "Snowflake"',
        'dw -> dw',
      ].join('\n'), { profile: 'document' });
      expect(dataRes.text).toContain('[warehouse]');
    });

    it('unwinds cross-scope activation-end inside a fragment operand in sourceTimeline028', async () => {
      const crossScope: SequenceGraph = {
        id: 'cross-scope-act',
        metadata: { notation: 'uml-sequence' },
        nodes: [
          { id: 'a', type: 'participant', label: 'Client' },
          { id: 'b', type: 'participant', label: 'Auth' },
        ],
        edges: [
          { id: 'e1', source: 'a', target: 'b', label: 'start' },
          { id: 'e2', source: 'b', target: 'a', label: 'inside' },
          { id: 'e3', source: 'a', target: 'b', label: 'after' },
        ],
        interaction: {
          participants: [{ id: 'a', nodeId: 'a' }, { id: 'b', nodeId: 'b' }],
          participantOrder: ['a', 'b'],
          messages: [
            { id: 'm1', edgeId: 'e1', kind: 'synchronous', sourceParticipantId: 'a', targetParticipantId: 'b' },
            { id: 'm2', edgeId: 'e2', kind: 'return', sourceParticipantId: 'b', targetParticipantId: 'a' },
            { id: 'm3', edgeId: 'e3', kind: 'synchronous', sourceParticipantId: 'a', targetParticipantId: 'b' },
          ],
          messageOrder: ['m1', 'm2', 'm3'],
        },
        sourceTimeline028: {
          participants: [{ id: 'a', nodeId: 'a' }, { id: 'b', nodeId: 'b' }],
          participantOrder: ['a', 'b'],
          messages: [
            { id: 'm1', edgeId: 'e1', kind: 'synchronous', senderParticipantId: 'a', receiverParticipantId: 'b' },
            { id: 'm2', edgeId: 'e2', kind: 'return', senderParticipantId: 'b', receiverParticipantId: 'a' },
            { id: 'm3', edgeId: 'e3', kind: 'synchronous', senderParticipantId: 'a', receiverParticipantId: 'b' },
          ],
          activations: [{ id: 'act1', participantId: 'b' }],
          fragments: [{
            id: 'f1', kind: 'alt', operands: [{
              id: 'op1', guard: { id: 'g1', text: 'ok' },
              items: [{ kind: 'message', id: 'm2' }, { kind: 'activation-end', id: 'act1' }],
            }],
          }],
          items: [
            { kind: 'message', id: 'm1' },
            { kind: 'activation-start', id: 'act1' },
            { kind: 'fragment', id: 'f1' },
            { kind: 'message', id: 'm3' },
          ],
        },
      };
      const out = await renderTextGraph(crossScope);
      const lines = out.text.split('\n');
      const activateIdx = lines.findIndex((l) => l.includes('activate b'));
      const deactivateIdx = lines.findIndex((l) => l.includes('deactivate b'));
      const afterIdx = lines.findIndex((l) => l.includes('after'));
      expect(activateIdx).toBeGreaterThanOrEqual(0);
      expect(deactivateIdx).toBeGreaterThan(activateIdx);
      expect(afterIdx).toBeGreaterThan(deactivateIdx);
      expect(lines.filter((l) => l.includes('[activate b]')).length).toBe(1);
      expect(lines.filter((l) => l.includes('alt [ok]')).length).toBe(1);
    });

    it('keeps cross-scope, non-LIFO, and colliding-ID sequence activations intact without splitting fragments', async () => {
      const baseNodes = [
        { id: 'c', type: 'participant', label: 'Client' },
        { id: 's', type: 'participant', label: 'Server' },
      ];
      const baseEdges = [
        { id: 'm1', source: 'c', target: 's', label: 'req' },
        { id: 'm2', source: 's', target: 'c', label: 'ok' },
        { id: 'm3', source: 's', target: 'c', label: 'err' },
      ];
      const baseParticipants = [{ id: 'c', nodeId: 'c' }, { id: 's', nodeId: 's' }];
      const baseMessages = [
        { id: 'm1', edgeId: 'm1', kind: 'synchronous' as const, sourceParticipantId: 'c', targetParticipantId: 's' },
        { id: 'm2', edgeId: 'm2', kind: 'return' as const, sourceParticipantId: 's', targetParticipantId: 'c' },
        { id: 'm3', edgeId: 'm3', kind: 'return' as const, sourceParticipantId: 's', targetParticipantId: 'c' },
      ];

      // Case A: activation ends inside operand 1
      const caseA = {
        version: '3.0.0', id: 'caseA', metadata: { notation: 'uml-sequence' }, nodes: baseNodes, edges: baseEdges,
        interaction: { participants: baseParticipants, participantOrder: ['c', 's'], messages: baseMessages, messageOrder: ['m1', 'm2', 'm3'] },
        sourceTimeline028: {
          fragments: [{ id: 'f1', kind: 'alt', operands: [{ id: 'op1', guard: { text: 'ok' }, items: [{ kind: 'message', id: 'm2' }, { kind: 'activation-end', id: 'a1' }, { kind: 'message', id: 'm3' }] }] }],
          activations: [{ id: 'a1', participantId: 's' }],
          items: [{ kind: 'activation-start', id: 'a1' }, { kind: 'message', id: 'm1' }, { kind: 'fragment', id: 'f1' }],
        },
      } as unknown as GraphIR;
      const outA = (await renderTextGraph(caseA)).text;
      expect(outA.split('\n').filter((l) => l.includes('alt [ok]'))).toHaveLength(1);
      expect(outA.split('\n').filter((l) => l.includes('[activate s]'))).toHaveLength(1);

      // Case B: activation crosses alt/else
      const caseB = {
        version: '3.0.0', id: 'caseB', metadata: { notation: 'uml-sequence' }, nodes: baseNodes, edges: baseEdges,
        interaction: { participants: baseParticipants, participantOrder: ['c', 's'], messages: baseMessages, messageOrder: ['m1', 'm2', 'm3'] },
        sourceTimeline028: {
          fragments: [{ id: 'f1', kind: 'alt', operands: [
            { id: 'op1', guard: { text: 'ok' }, items: [{ kind: 'message', id: 'm1' }, { kind: 'activation-start', id: 'a1' }] },
            { id: 'op2', guard: { text: 'err' }, items: [{ kind: 'message', id: 'm2' }, { kind: 'activation-end', id: 'a1' }, { kind: 'message', id: 'm3' }] },
          ] }],
          activations: [{ id: 'a1', participantId: 's' }],
          items: [{ kind: 'fragment', id: 'f1' }],
        },
      } as unknown as GraphIR;
      const outB = (await renderTextGraph(caseB)).text;
      expect(outB.split('\n').filter((l) => l.includes('else [err]'))).toHaveLength(1);
      expect(outB.split('\n').filter((l) => l.includes('[activate s]'))).toHaveLength(1);

      // Case C: non-LIFO activations
      const caseC = {
        version: '3.0.0', id: 'caseC', metadata: { notation: 'uml-sequence' }, nodes: baseNodes, edges: baseEdges,
        interaction: { participants: baseParticipants, participantOrder: ['c', 's'], messages: baseMessages, messageOrder: ['m1', 'm2', 'm3'] },
        sourceTimeline028: {
          activations: [{ id: 'a1', participantId: 'c' }, { id: 'a2', participantId: 's' }],
          items: [
            { kind: 'activation-start', id: 'a1' }, { kind: 'message', id: 'm1' },
            { kind: 'activation-start', id: 'a2' }, { kind: 'message', id: 'm2' },
            { kind: 'activation-end', id: 'a1' }, { kind: 'message', id: 'm3' },
            { kind: 'activation-end', id: 'a2' },
          ],
        },
      } as unknown as GraphIR;
      const outC = (await renderTextGraph(caseC)).text;
      expect(outC.split('\n').filter((l) => l.includes('[activate c]'))).toHaveLength(1);
      expect(outC.split('\n').filter((l) => l.includes('[activate s]'))).toHaveLength(1);

      // Case D: flat interaction activation ID collides with operand ID
      const caseD: GraphIR = {
        version: '3.0.0', id: 'caseD', metadata: { notation: 'uml-sequence' }, nodes: baseNodes, edges: baseEdges,
        interaction: {
          participants: baseParticipants, participantOrder: ['c', 's'], messages: baseMessages, messageOrder: ['m1', 'm2', 'm3'],
          fragments: [{ id: 'f1', kind: 'alt', operands: [{ id: 'op1', guard: { text: 'ok' }, messageIds: ['m2'] }, { id: 'op2', guard: { text: 'err' }, messageIds: ['m3'] }] }],
          activations: [{ id: 'op1', participantId: 's', startMessageId: 'm1', endMessageId: 'm2' }],
        },
      };
      const outD = (await renderTextGraph(caseD)).text;
      expect(outD.split('\n').filter((l) => l.includes('alt [ok]'))).toHaveLength(1);
      expect(outD.split('\n').filter((l) => l.includes('[activate s]'))).toHaveLength(1);
    });

    it('renders sourceTimeline028 nested frames/activations/regions/notes and flat GraphIR 3 interaction.activations', async () => {
      const timelineOut = await renderTextGraph(BASELINE_SEQUENCE_GRAPH);
      expect(timelineOut.text).toContain('Auth Flow');
      expect(timelineOut.text).toContain('activate auth');
      expect(timelineOut.text).toContain('cached');
      expect(timelineOut.text).toContain('challenge');
      expect(timelineOut.text).toContain('Passwords are never logged');

      const flatGraph: GraphIR = {
        version: '3.0.0',
        id: 'flat-seq',
        metadata: { notation: 'uml-sequence' },
        nodes: [
          { id: 'a', type: 'participant', label: 'Client' },
          { id: 'b', type: 'participant', label: 'Server' },
        ],
        edges: [
          { id: 'e1', source: 'a', target: 'b', label: 'call' },
          { id: 'e2', source: 'b', target: 'a', label: 'reply' },
        ],
        interaction: {
          participants: [{ id: 'a', nodeId: 'a' }, { id: 'b', nodeId: 'b' }],
          participantOrder: ['a', 'b'],
          messages: [
            { id: 'm1', edgeId: 'e1', kind: 'synchronous', sourceParticipantId: 'a', targetParticipantId: 'b' },
            { id: 'm2', edgeId: 'e2', kind: 'return', sourceParticipantId: 'b', targetParticipantId: 'a' },
          ],
          messageOrder: ['m1', 'm2'],
          activations: [{ id: 'act-srv', participantId: 'b', startMessageId: 'm1', endMessageId: 'm2' }],
        },
      };
      const flatOut = await renderTextGraph(flatGraph);
      expect(flatOut.text).toContain('activate b');
    });

    it('compacts LEFT horizontally and sorts positioned siblings descending for LEFT/UP', async () => {
      const leftSrc = '@diagram flowchart\nlayout [direction: LEFT]\na process as "One"\nb process as "Two"\na -> b';
      const leftRes = await renderText(leftSrc, { profile: 'comment', strict: true });
      const leftLines = leftRes.text.split('\n');
      expect(leftLines.some((line) => line.includes('One') && line.includes('Two'))).toBe(true);
      expect(leftLines.find((line) => line.includes('One'))!.indexOf('Two')).toBeLessThan(
        leftLines.find((line) => line.includes('One'))!.indexOf('One'),
      );

      const leftPos: GraphIR = {
        version: '3.0.0', id: 'left-pos', metadata: { notation: 'flowchart' },
        layoutOptions: { direction: 'LEFT' },
        nodes: [
          { id: 'a', type: 'process', label: 'Early', position: { x: 10, y: 10 } },
          { id: 'b', type: 'process', label: 'Late', position: { x: 200, y: 10 } },
        ],
        edges: [],
      };
      expect((await renderTextGraph(leftPos)).text).toMatch(/Late[\s\S]+Early/);

      const upPos: GraphIR = {
        version: '3.0.0', id: 'up-pos', metadata: { notation: 'flowchart' },
        layoutOptions: { direction: 'UP' },
        nodes: [
          { id: 'a', type: 'process', label: 'Top', position: { x: 10, y: 10 } },
          { id: 'b', type: 'process', label: 'Bottom', position: { x: 10, y: 200 } },
        ],
        edges: [],
      };
      expect((await renderTextGraph(upPos)).text).toMatch(/Bottom[\s\S]+Top/);

      // Direct compactLayout call with LEFT succeeds horizontally
      const cfg = settings({ profile: 'comment' }, []);
      const scene = makeScene(
        {
          version: '3.0.0', id: 'cl-left', metadata: { notation: 'flowchart' },
          nodes: [{ id: 'a', type: 'process', label: 'Src' }, { id: 'b', type: 'process', label: 'Dst' }],
          edges: [{ id: 'e1', source: 'a', target: 'b' }],
        },
        cfg, [], (n, l) => notationNode('flowchart', n, l, cfg), notationEdge, 'LEFT',
      );
      const compacted = await compactLayout(scene, cfg, 'LEFT');
      expect(compacted.bands[0]!.rows.some((r) => r.includes('Dst') && r.includes('Src'))).toBe(true);

      // LEFT 1-to-2 fanout compacts horizontally with zero gap adjacent to both Out1 and Out2 right borders
      const fanoutGraph: GraphIR = {
        version: '3.0.0', id: 'left-fanout', metadata: { notation: 'flowchart' },
        layoutOptions: { direction: 'LEFT' },
        nodes: [
          { id: 'a', type: 'process', label: 'Hub', description: 'line 2\nline 3' },
          { id: 'b', type: 'process', label: 'Out1' },
          { id: 'c', type: 'process', label: 'Out2' },
        ],
        edges: [{ id: 'e1', source: 'a', target: 'b' }, { id: 'e2', source: 'a', target: 'c' }],
      };
      const fanoutRes = await renderTextGraph(fanoutGraph, { profile: 'comment', strict: true });
      const fanoutLines = fanoutRes.text.split('\n');
      const hubRow = fanoutLines.find((l) => l.includes('Hub') && (l.includes('Out1') || l.includes('Out2')));
      expect(hubRow).toBeDefined();
      expect(hubRow!.indexOf(hubRow!.includes('Out1') ? 'Out1' : 'Out2')).toBeLessThan(hubRow!.indexOf('Hub'));
      const out1Row = fanoutLines.find((l) => l.includes('Out1'))!;
      const out2Row = fanoutLines.find((l) => l.includes('Out2'))!;
      expect(out1Row).toMatch(/Out1\s*│←/);
      expect(out2Row).toMatch(/Out2\s*│←/);

      // Upward terminal arrow segment renders ↑ (utf8-box) / ^ (ascii) instead of ↓/v
      const utf8Cfg = settings({ profile: 'comment', charset: 'utf8-box' }, []);
      const asciiCfg = settings({ profile: 'comment', charset: 'ascii' }, []);
      expect(terminalSegmentGlyph(0, -1, utf8Cfg.glyph)).toBe('↑');
      expect(terminalSegmentGlyph(0, -1, asciiCfg.glyph)).toBe('^');
      expect(terminalSegmentGlyph(0, 1, utf8Cfg.glyph)).toBe('↓');
      expect(terminalSegmentGlyph(-1, 0, utf8Cfg.glyph)).toBe('←');
      expect(terminalSegmentGlyph(1, 0, utf8Cfg.glyph)).toBe('→');
    });

    it('escapes untrusted Parrotfish and theme color strings in SVG XML attributes', () => {
      const graph: GraphIR = {
        version: '3.0.0', id: 'xss', metadata: { notation: 'flowchart' },
        nodes: [
          { id: 'a', type: 'process', symbol: 'flowchart-process', label: 'A', position: { x: 20, y: 20 }, dimensions: { width: 100, height: 50 } },
          { id: 'b', type: 'process', symbol: 'flowchart-process', label: 'B', position: { x: 220, y: 20 }, dimensions: { width: 100, height: 50 } },
        ],
        edges: [{ id: 'e1', source: 'a', target: 'b', targetEnd: { marker: { kind: 'arrow', fill: 'open' } } }],
      };
      const svg = renderSvg(graph, {
        renderStyle: 'anemone',
        parrotfish: {
          name: 'untrusted',
          extends: 'anemone',
          light: { background: '#fff" onload="alert(1)' },
          resolveEdge: () => ({ markerColor: '#000" data-injected="1' }),
        },
      });
      expect(svg).not.toContain('onload="alert(1)"');
      expect(svg).not.toContain('data-injected="1"');
      expect(svg).toContain('&quot; onload=&quot;alert(1)');
      expect(svg).toContain('&quot; data-injected=&quot;1');
    });

    it('splits UML class members on first depth-0 single colon, preserving :: qualified types and URLs', () => {
      const cls: GraphIR = {
        version: '3.0.0', id: 'uml-colons', metadata: { notation: 'uml-class' },
        nodes: [{
          id: 'c1', type: 'class', symbol: 'uml-class', label: 'Socket',
          position: { x: 20, y: 20 },
          classifier: {
            kind: 'class', name: 'Socket',
            compartments: [
              { id: 'attrs', kind: 'attributes', items: [
                { id: 'a1', kind: 'attribute', visibility: 'private', name: 'buf', type: 'std::string' },
                { id: 'a2', kind: 'attribute', name: 'endpoint', type: 'string = "https://example.com"' },
                { id: 'a3', kind: 'attribute', name: 'std::vector<int> items' },
              ] },
              { id: 'ops', kind: 'operations', items: [
                { id: 'o1', kind: 'operation', visibility: 'public', name: 'connect', parameters: [{ name: 'url', type: 'std::string' }], returnType: 'Result::Ok' },
              ] },
            ],
          },
        }],
        edges: [],
      };
      const svg = renderSvg(cls, { renderStyle: 'anemone', theme: 'light' });
      expect(svg).toMatch(/data-coral-part-id="c1:attrs:row:1"[^>]*>buf</);
      expect(svg).toMatch(/data-coral-part-id="c1:anemone-type:attrs:0"[^>]*>std::string</);
      expect(svg).toMatch(/data-coral-part-id="c1:attrs:row:2"[^>]*>endpoint</);
      expect(svg).toMatch(/data-coral-part-id="c1:anemone-type:attrs:1"[^>]*>string = &quot;https:\/\/example\.com&quot;</);
      expect(svg).toMatch(/data-coral-part-id="c1:attrs:row:3"[^>]*>std::vector&lt;int&gt; items</);
      expect(svg).toMatch(/data-coral-part-id="c1:ops:row:1"[^>]*>connect\(url: std::string\)</);
      expect(svg).toMatch(/data-coral-part-id="c1:anemone-type:ops:0"[^>]*>Result::Ok</);
    });

    it('keeps nested sequence frames contiguous, formats flat GraphIR 3 else cleanly, preserves recursiveFragments028 notes/activations, and forwards catalogIdentity', async () => {
      const nestedSeq: SequenceGraph = {
        id: 'nested-opt-act',
        metadata: { notation: 'uml-sequence' },
        nodes: [{ id: 'a', type: 'participant', label: 'Client' }, { id: 'b', type: 'participant', label: 'Server' }],
        edges: [
          { id: 'e1', source: 'a', target: 'b', label: 'login' },
          { id: 'e2', source: 'a', target: 'b', label: 'query' },
          { id: 'e3', source: 'b', target: 'a', label: 'done' },
        ],
        interaction: {
          participants: [{ id: 'a', nodeId: 'a' }, { id: 'b', nodeId: 'b' }],
          participantOrder: ['a', 'b'],
          messages: [
            { id: 'm1', edgeId: 'e1', kind: 'synchronous', sourceParticipantId: 'a', targetParticipantId: 'b' },
            { id: 'm2', edgeId: 'e2', kind: 'synchronous', sourceParticipantId: 'a', targetParticipantId: 'b' },
            { id: 'm3', edgeId: 'e3', kind: 'return', sourceParticipantId: 'b', targetParticipantId: 'a' },
          ],
          messageOrder: ['m1', 'm2', 'm3'],
        },
        sourceTimeline028: {
          participants: [{ id: 'a', nodeId: 'a' }, { id: 'b', nodeId: 'b' }],
          participantOrder: ['a', 'b'],
          messages: [
            { id: 'm1', edgeId: 'e1', kind: 'synchronous', senderParticipantId: 'a', receiverParticipantId: 'b' },
            { id: 'm2', edgeId: 'e2', kind: 'synchronous', senderParticipantId: 'a', receiverParticipantId: 'b' },
            { id: 'm3', edgeId: 'e3', kind: 'return', senderParticipantId: 'b', receiverParticipantId: 'a' },
          ],
          activations: [{ id: 'act1', participantId: 'b' }],
          fragments: [{
            id: 'f1', kind: 'opt', operands: [{
              id: 'op1', guard: { id: 'g1', text: 'authorized' },
              items: [
                { kind: 'message', id: 'm1' },
                { kind: 'activation-start', id: 'act1' },
                { kind: 'message', id: 'm2' },
                { kind: 'activation-end', id: 'act1' },
                { kind: 'message', id: 'm3' },
              ],
            }],
          }],
          items: [{ kind: 'fragment', id: 'f1' }],
        },
      };
      const nestedOut = await renderTextGraph(nestedSeq);
      expect(nestedOut.text.match(/opt \[authorized\]/g)).toHaveLength(1);
      expect(nestedOut.text.indexOf('opt [authorized]')).toBeLessThan(nestedOut.text.indexOf('activate b'));

      const flatElse: GraphIR = {
        version: '3.0.0', id: 'flat-else', metadata: { notation: 'uml-sequence' },
        nodes: [{ id: 'a', type: 'participant', label: 'A' }, { id: 'b', type: 'participant', label: 'B' }],
        edges: [{ id: 'e1', source: 'a', target: 'b', label: 'ok' }, { id: 'e2', source: 'a', target: 'b', label: 'fallback' }],
        interaction: {
          participants: [{ id: 'a', nodeId: 'a' }, { id: 'b', nodeId: 'b' }],
          participantOrder: ['a', 'b'],
          messages: [
            { id: 'm1', edgeId: 'e1', kind: 'synchronous', sourceParticipantId: 'a', targetParticipantId: 'b' },
            { id: 'm2', edgeId: 'e2', kind: 'synchronous', sourceParticipantId: 'a', targetParticipantId: 'b' },
          ],
          messageOrder: ['m1', 'm2'],
          fragments: [{ id: 'f1', kind: 'alt', operands: [
            { id: 'o1', guard: { text: 'valid' }, messageIds: ['m1'] },
            { id: 'o2', messageIds: ['m2'] },
          ] }],
        },
      };
      const flatElseOut = await renderTextGraph(flatElse);
      expect(flatElseOut.text).toContain('else');
      expect(flatElseOut.text).not.toContain('alt []');

      const recSeq: SequenceGraph = {
        ...flatElse,
        interaction: {
          ...flatElse.interaction!,
          activations: [{ id: 'act1', participantId: 'b', startMessageId: 'm1', endMessageId: 'm2' }],
          notes: [{ id: 'n1', text: 'Important note', messageIds: ['m1'] }],
        },
        recursiveFragments028: {
          fragments: [{ id: 'f1', kind: 'opt', operands: [{ id: 'o1', guard: 'ok', items: [{ kind: 'message', id: 'm1' }] }] }],
          items: [{ kind: 'fragment', id: 'f1' }, { kind: 'message', id: 'm2' }],
        },
      };
      const recOut = await renderTextGraph(recSeq);
      expect(recOut.text).toContain('activate b');
      expect(recOut.text).toContain('Important note');

      const g4State = {
        version: '4.0.0', id: 'g4-state-text',
        catalog: { id: 'uml-state', version: '1.1.0', digest: 'exact' },
        metadata: { notation: 'uml-state' },
        nodes: [{ id: 's0', type: 'state', symbol: 'uml-state-initial', label: 'Start' }],
        edges: [],
      } as unknown as GraphIR;
      const g4Out = await renderTextGraph(g4State, { profile: 'document' });
      expect(g4Out.text).toContain('(*)');
    });

    it('compacts @ (x, y)-only nodes in comment mode while preserving text.geometry.ignored diagnostic', async () => {
      const posOnlySrc = '@diagram flowchart\na process as "One" @ (10, 10)\nb process as "Two" @ (200, 10)\na -> b';
      const posOnly = await renderText(posOnlySrc, { profile: 'comment' });
      expect(posOnly.diagnostics.some((d) => d.code === 'text.geometry.ignored')).toBe(true);
      expect(posOnly.text.split('\n').some((l) => l.includes('One') && l.includes('Two'))).toBe(true);

      // Reversed authored horizontal positions preserve Left left of Right in comment mode
      const reversedSrc = '@diagram flowchart\na process as "Right" @ (200, 10)\nb process as "Left" @ (10, 10)\na -> b';
      const reversed = await renderText(reversedSrc, { profile: 'comment' });
      expect(reversed.diagnostics.some((d) => d.code === 'text.geometry.ignored')).toBe(true);
      const revLine = reversed.text.split('\n').find((l) => l.includes('Left') && l.includes('Right'));
      expect(revLine).toBeDefined();
      expect(revLine!.indexOf('Left')).toBeLessThan(revLine!.indexOf('Right'));

      const pinnedSrc = '@diagram flowchart\na process as "One" @ (10, 10) pinned\nb process as "Two" @ (200, 10)\na -> b';
      const pinned = await renderText(pinnedSrc, { profile: 'comment' });
      expect(pinned.diagnostics.some((d) => d.code === 'text.geometry.ignored')).toBe(true);
      expect(pinned.text.split('\n').some((l) => l.includes('One') && l.includes('Two'))).toBe(false);
    });

    it('keeps non-Anemone Parrotfish sequence presets unpolished (rx=3)', () => {
      const miniScene: SequenceScene = {
        width: 300, height: 180, fontSize: 12, lineHeight: 16,
        font: { size: 12, lineHeight: 16 },
        messageFont: { size: 12, lineHeight: 16 },
        faces: [], title: 'Preset', description: 'Preset',
        participants: [{
          id: 'p1', kind: 'participant', accessibleName: 'P1',
          header: { x: 20, y: 20, width: 80, height: 32 },
          lifeline: { x: 60, y1: 52, y2: 140 },
          label: { x: 60, y: 40, lines: ['P1'], anchor: 'middle' },
          font: { size: 12, lineHeight: 16 },
        }],
        messages: [], activations: [], notes: [], fragments: [],
      };
      const customTheme = resolveParrotfishSequenceTheme0215({ name: 'custom-seq', extends: 'anemone' }, 'light');
      const customPrims = sequencePrimitives(miniScene, customTheme, 'hifi');
      const customRect = customPrims.find((p) => p.attrs['data-coral-sequence-participant'] === 'p1')?.children?.find((c) => c.tag === 'rect');
      expect(customRect?.attrs.rx).toBe(3);

      const anemoneTheme = resolveParrotfishSequenceTheme0215('anemone', 'light');
      const anemonePrims = sequencePrimitives(miniScene, anemoneTheme, 'hifi');
      const anemoneRect = anemonePrims.find((p) => p.attrs['data-coral-sequence-participant'] === 'p1')?.children?.find((c) => c.tag === 'rect');
      expect(anemoneRect?.attrs.rx).toBe(7);
    });
  });
});
