import { describe, expect, it } from 'vitest';
import { LAYOUT_CORPUS_0211, SEQUENCE_CORPUS_0220 } from './fixtures/layoutCorpus0211.js';
import { completeSpatialSource029 } from './helpers/spatialQuality029.js';
import { evaluatePreparedSceneQuality0211 } from '../src/quality/diagramQuality0211.js';
import { resolveEffectiveEdgeRouting0221 } from '../src/layout/layoutPolicies.js';
import type { LayoutDirection } from '../src/layout/types.js';
import { layoutGraphForSvg } from '../src/svg/layout.js';
import {
  getAvailableNotations0217,
  prepareSequenceScene028,
  prepareSpatialScene028,
  projectInstalledSourceToSuccessor028,
  successorSourceDisplay028,
  successorSourceDisplayWithSemanticPorts028,
  type SequenceGraph,
} from '../src/index.js';

async function completeCorpusEntry(sourceText: string, style: 'lowfi' | 'hifi', direction: LayoutDirection) {
  const projected = projectInstalledSourceToSuccessor028(sourceText);
  expect(projected.diagnostics.filter((issue) => issue.severity === 'error')).toEqual([]);
  expect(projected.graph).toBeDefined();
  const source = projected.graph!;
  const { display, semanticInterpretations } = successorSourceDisplayWithSemanticPorts028(source);
  const hasProximitySymbol = display.edges.some((e) => Object.getOwnPropertySymbols(e).length > 0);
  if (!hasProximitySymbol) {
    return completeSpatialSource029(sourceText, style, direction);
  }
  const original = structuredClone(source);
  const originalDisplay = structuredClone(display);
  const laid = await layoutGraphForSvg(display, { direction, svgOptions: { style }, semanticInterpretations });
  const scene = prepareSpatialScene028(laid, {
    style,
    layoutDirection: direction,
    edgeRoutes: laid.edgeRoutes,
    semanticGraph: display,
    successorSource: source,
  });
  expect(source).toEqual(original);
  // structuredClone strips Symbol proximity keys; verify non-symbol display data stays invariant.
  expect(structuredClone(display)).toEqual(originalDisplay);
  return { source, display, laid, scene };
}

describe('Slice 20 & Slice 50: Canonical 13-notation Coral layout verification corpus', () => {
  it('meets stratification coverage targets across all 13 supported notations (12 spatial + uml-sequence)', () => {
    expect(LAYOUT_CORPUS_0211.length).toBeGreaterThanOrEqual(54);
    const ids = new Set(LAYOUT_CORPUS_0211.map((c) => c.id));
    expect(ids.size).toBe(LAYOUT_CORPUS_0211.length);

    const spatialNotations = new Set<string>(LAYOUT_CORPUS_0211.map((c) => c.notation));
    expect(spatialNotations.size).toBe(12);
    expect(spatialNotations.has('infrastructure')).toBe(true);
    expect(spatialNotations.has('erd')).toBe(true);
    expect(spatialNotations.has('uml-state')).toBe(true);

    expect(SEQUENCE_CORPUS_0220.length).toBeGreaterThanOrEqual(2);
    const seqIds = new Set(SEQUENCE_CORPUS_0220.map((c) => c.id));
    expect(seqIds.size).toBe(SEQUENCE_CORPUS_0220.length);

    const combinedNotations = new Set<string>([
      ...spatialNotations,
      ...SEQUENCE_CORPUS_0220.map((c) => c.notation),
    ]);
    const supported = new Set(getAvailableNotations0217().map((n) => n.id));
    expect(supported.size).toBe(13);
    expect(combinedNotations).toEqual(supported);

    const scales = new Set(LAYOUT_CORPUS_0211.map((c) => c.scale));
    expect(scales).toEqual(new Set(['small', 'medium', 'large', 'stress']));

    const directions = new Set(LAYOUT_CORPUS_0211.map((c) => c.direction));
    expect(directions).toEqual(new Set(['RIGHT', 'DOWN', 'LEFT', 'UP']));

    const grouped = LAYOUT_CORPUS_0211.filter((c) => c.source.includes(' group as '));
    expect(grouped.length).toBeGreaterThanOrEqual(8);
  });

  const scores: number[] = [];

  it.each(LAYOUT_CORPUS_0211)(
    'renders and scores deterministically: $id ($notation, $direction, $scale)',
    async (entry) => {
      const { scene } = await completeCorpusEntry(entry.source, entry.style, entry.direction);
      expect(scene.status).toBe('complete');
      const edition = entry.source.match(/@coralVersion\s+"([^"]+)"/)?.[1];
      const orthogonal = resolveEffectiveEdgeRouting0221({ notationId: entry.notation, edition }) === 'orthogonal';
      const report = evaluatePreparedSceneQuality0211(scene, {
        id: entry.id,
        direction: entry.direction,
        orthogonal,
      });
      expect(report.tier1.pass, JSON.stringify(report.tier1.findings)).toBe(true);
      expect(report.tier2.intraGroupAlignmentMaxPx).toBeLessThanOrEqual(1);
      expect(report.nodeCount).toBeGreaterThanOrEqual(5);
      expect(report.edgeCount).toBeGreaterThanOrEqual(5);
      expect(report.tier2.compositeScore).toBeGreaterThanOrEqual(65);
      expect(report.tier2.compositeScore).toBeLessThanOrEqual(100);
      scores.push(report.tier2.compositeScore);
    },
    15000,
  );

  it.each(SEQUENCE_CORPUS_0220)(
    'prepares uml-sequence corpus cleanly in hifi and anemone (light/dark): $id',
    (entry) => {
      const projected = projectInstalledSourceToSuccessor028(entry.source);
      expect(projected.diagnostics).toEqual([]);
      expect(projected.graph).toBeDefined();
      const graph = projected.graph!;
      const display = successorSourceDisplay028(graph) as SequenceGraph;

      const variants = [
        prepareSequenceScene028(display, { style: 'hifi', successorSource: graph }),
        prepareSequenceScene028(display, { renderStyle: 'anemone', theme: 'light', successorSource: graph }),
        prepareSequenceScene028(display, { renderStyle: 'anemone', theme: 'dark', successorSource: graph }),
      ] as const;

      const [hifi, aneLight, aneDark] = variants;
      for (const prepared of variants) {
        expect(prepared.status).toBe('complete');
        expect(prepared.diagnostics).toEqual([]);
        expect(prepared.parts.length).toBeGreaterThan(0);
        expect(prepared.viewport.width).toBeGreaterThan(0);
        expect(prepared.viewport.height).toBeGreaterThan(0);
        expect(prepared.scene.participants.length).toBeGreaterThanOrEqual(3);
        expect(prepared.scene.messages.length).toBeGreaterThanOrEqual(4);
      }

      // Scene geometry remains invariant across hifi and anemone light/dark themes.
      expect(aneLight.viewport).toEqual(hifi.viewport);
      expect(aneDark.viewport).toEqual(hifi.viewport);
      expect(aneLight.scene.participants.map((p) => p.header)).toEqual(hifi.scene.participants.map((p) => p.header));
      expect(aneDark.scene.messages.map((m) => m.points)).toEqual(hifi.scene.messages.map((m) => m.points));
    },
  );

  it('meets the >= 95.0 composite quality bar across the full spatial corpus', () => {
    expect(scores.length).toBe(LAYOUT_CORPUS_0211.length);
    const mean = scores.reduce((a, b) => a + b, 0) / scores.length;
    expect(mean).toBeGreaterThanOrEqual(95.0);
  });
});
