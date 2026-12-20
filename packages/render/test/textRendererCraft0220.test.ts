import { describe, expect, it } from 'vitest';
import type { GraphIR } from '@graph-ir/core';
import { renderText, renderTextGraph } from '../src/textRenderer/index.js';
import { compactLayout } from '../src/textRenderer/cellLayout.js';
import { makeScene } from '../src/textRenderer/textScene.js';
import { notationEdge, notationNode } from '../src/textRenderer/notations.js';
import { settings } from '../src/textRenderer/format.js';

describe('Slice 50 plain-text layout direction & craft', () => {
  it.each(['RIGHT', 'DOWN', 'UP', 'LEFT'] as const)(
    'does not emit text.geometry.ignored for pure layout [direction: %s]',
    async (dir) => {
      const src = `@diagram flowchart\nlayout [direction: ${dir}]\na process as "Alpha"\nb process as "Beta"\na -> b`;
      const result = await renderText(src, { strict: true });
      expect(result.diagnostics.some((d) => d.code === 'text.geometry.ignored')).toBe(false);
      expect(result.text).toContain('Alpha');
      expect(result.text).toContain('Beta');
    },
  );

  it.each([
    'layout [direction: RIGHT, algorithm: layered]',
    'layout [edgeRouting: ORTHOGONAL]',
    'layout [nodeNode: 40]',
  ])('still emits text.geometry.ignored when non-direction option is present: %s', async (stmt) => {
    const src = `@diagram flowchart\n${stmt}\na process as "Alpha"\nb process as "Beta"\na -> b`;
    const result = await renderText(src);
    expect(result.diagnostics.some((d) => d.code === 'text.geometry.ignored')).toBe(true);
    await expect(renderText(src, { strict: true })).rejects.toHaveProperty('code', 'text.geometry.ignored');
  });

  it('compacts horizontally in comment mode for RIGHT, LEFT, or omitted direction, keeping DOWN/UP vertical', async () => {
    const base = 'a process as "One"\nb process as "Two"\na -> b';
    const rightRes = await renderText(`@diagram flowchart\nlayout [direction: RIGHT]\n${base}`, { profile: 'comment' });
    const rightLines = rightRes.text.split('\n');
    // Horizontal layout puts both boxes side-by-side on the same rows (<= 4 lines total).
    expect(rightLines.length).toBeLessThanOrEqual(4);
    expect(rightLines.some((line) => line.includes('One') && line.includes('Two'))).toBe(true);

    const leftRes = await renderText(`@diagram flowchart\nlayout [direction: LEFT]\n${base}`, { profile: 'comment', strict: true });
    const leftLines = leftRes.text.split('\n');
    expect(leftLines.length).toBeLessThanOrEqual(4);
    expect(leftLines.some((line) => line.includes('Two') && line.includes('One'))).toBe(true);

    for (const dir of ['DOWN', 'UP'] as const) {
      const res = await renderText(`@diagram flowchart\nlayout [direction: ${dir}]\n${base}`, { profile: 'comment', strict: true });
      const lines = res.text.split('\n');
      expect(lines.some((line) => line.includes('One') && line.includes('Two'))).toBe(false);
      expect(res.text).toMatch(/One[\s\S]+Two/);
    }
  });

  it('threads layoutOptions028.direction in renderTextGraph, makeScene, and optional compactLayout', async () => {
    const graphWith028 = (dir: 'RIGHT' | 'DOWN'): GraphIR & { layoutOptions028?: { direction?: 'RIGHT' | 'DOWN' } } => ({
      version: '3.0.0',
      id: 'g028',
      metadata: { notation: 'flowchart' },
      layoutOptions028: { direction: dir },
      nodes: [
        { id: 'a', type: 'process', label: 'LeftTop', position: { x: 200, y: 10 } },
        { id: 'b', type: 'process', label: 'RightBot', position: { x: 10, y: 200 } },
      ],
      edges: [{ id: 'e1', source: 'a', target: 'b' }],
    });

    // RIGHT orders positioned nodes by X (RightBot at x=10 comes before LeftTop at x=200).
    const rightText = await renderTextGraph(graphWith028('RIGHT'));
    expect(rightText.text).toMatch(/RightBot[\s\S]+LeftTop/);

    // DOWN orders positioned nodes by Y (LeftTop at y=10 comes before RightBot at y=200).
    const downText = await renderTextGraph(graphWith028('DOWN'));
    expect(downText.text).toMatch(/LeftTop[\s\S]+RightBot/);

    // Comment compaction also respects layoutOptions028.direction when positions are omitted.
    const unpositioned = (dir: 'RIGHT' | 'DOWN'): GraphIR & { layoutOptions028?: { direction?: 'RIGHT' | 'DOWN' } } => ({
      version: '3.0.0',
      id: 'g028-unpos',
      metadata: { notation: 'flowchart' },
      layoutOptions028: { direction: dir },
      nodes: [
        { id: 'a', type: 'process', label: 'First' },
        { id: 'b', type: 'process', label: 'Second' },
      ],
      edges: [{ id: 'e1', source: 'a', target: 'b' }],
    });
    const commentRight = await renderTextGraph(unpositioned('RIGHT'), { profile: 'comment' });
    expect(commentRight.text.split('\n').some((l) => l.includes('First') && l.includes('Second'))).toBe(true);
    const commentDown = await renderTextGraph(unpositioned('DOWN'), { profile: 'comment' });
    expect(commentDown.text.split('\n').some((l) => l.includes('First') && l.includes('Second'))).toBe(false);

    // compactLayout remains callable with 2 arguments (direction? optional).
    const cfg = settings({ profile: 'comment' }, []);
    const scene = makeScene(unpositioned('RIGHT'), cfg, [], (n, l) => notationNode('flowchart', n, l, cfg), notationEdge);
    const compacted = await compactLayout(scene, cfg);
    expect(compacted.bands[0]!.rows.some((r) => r.includes('First') && r.includes('Second'))).toBe(true);
  });

  it('formats block shape-aware labels cleanly without cue double-emit or double diamond brackets', async () => {
    const src = [
      '@diagram block',
      '@coralVersion "0.2.14"',
      'unit block [description: "Core"] as "Engine"',
      'store cylinder [technology: "PG"] as "Vault"',
      'check diamond as "Valid?"',
      'done pill as "Finish"',
      'ring circle as "Hub"',
      'lens oval as "Loop"',
      'memo note as "Keep synced"',
      'unit -> store',
      'store -> check',
      'check -> done',
      'done -> ring',
      'ring -> lens',
    ].join('\n');

    const std = await renderText(src, { profile: 'document' });
    expect(std.text).toContain('[block] Engine');
    expect(std.text).toContain('[(Vault)]');
    expect(std.text).not.toContain('[cylinder]');
    expect(std.text).toContain('( Finish )');
    expect(std.text).not.toContain('[pill]');
    expect(std.text).toContain('( Hub )');
    expect(std.text).not.toContain('[circle]');
    expect(std.text).toContain('( Loop )');
    expect(std.text).not.toContain('[oval]');
    expect(std.text).toContain('[note] Keep synced');
    expect(std.text).not.toContain('[note] [note]');
    // Standard diamond draws ASCII diamond without double brackets or [diamond] cue
    expect(std.text).toContain('< Valid? >');
    expect(std.text).not.toContain('< <');
    expect(std.text).not.toContain('[diamond]');
    // Technology and description appear exactly once
    expect(std.text.split('[PG]')).toHaveLength(2);
    expect(std.text.split('Core')).toHaveLength(2);

    // Compact mode renders | < Valid? > | cleanly without double brackets or [diamond] cue
    const compact = await renderText(src, { profile: 'comment' });
    expect(compact.text).toContain('< Valid? >');
    expect(compact.text).not.toContain('< <');
    expect(compact.text).not.toContain('[diamond]');

    // GraphIR callout node in block clears cue cleanly
    const calloutGraph: GraphIR = {
      version: '3.0.0',
      id: 'b-callout',
      metadata: { notation: 'block' },
      nodes: [{ id: 'c1', type: 'callout', label: 'Tip' }],
      edges: [],
    };
    const calloutRes = await renderTextGraph(calloutGraph);
    expect(calloutRes.text).not.toMatch(/\[callout\]\s+\[callout\]/);
  });

  it('supports aiml, data-engineering, and code type aliases and secondary metadata', async () => {
    const aimlGraph: GraphIR = {
      version: '3.0.0',
      id: 'aiml-meta',
      metadata: { notation: 'aiml' },
      nodes: [
        { id: 'v1', type: 'vectorStore', label: 'Docs Index' },
        { id: 'v2', type: 'vectorDb', label: 'Cache Index' },
        { id: 'r1', type: 'retriever', label: 'Top-K Lookup' },
        { id: 'r2', type: 'rag', label: 'Context Fetch' },
        { id: 'f1', type: 'featureStore', label: 'User Features' },
        {
          id: 'm1',
          type: 'model',
          label: 'Classifier',
          properties: { model: 'Llama-3', framework: 'PyTorch', metric: 'F1=0.95' },
        },
      ],
      edges: [],
    };
    const aimlOut = await renderTextGraph(aimlGraph);
    expect(aimlOut.text).toContain('[vector-store] Docs Index');
    expect(aimlOut.text).toContain('[vector-store] Cache Index');
    expect(aimlOut.text).toContain('[rag] Top-K Lookup');
    expect(aimlOut.text).toContain('[rag] Context Fetch');
    expect(aimlOut.text).toContain('[feature-store] User Features');
    expect(aimlOut.text).toContain('[model] Classifier');
    expect(aimlOut.text).toContain('Llama-3');
    expect(aimlOut.text).toContain('PyTorch');
    expect(aimlOut.text).toContain('F1=0.95');

    const deGraph: GraphIR = {
      version: '3.0.0',
      id: 'de-meta',
      metadata: { notation: 'data-engineering' },
      nodes: [
        {
          id: 't1',
          type: 'transform',
          label: 'Clean Events',
          properties: { engine: 'Spark', format: 'Parquet', schedule: '0 * * * *' },
        },
        { id: 'l1', type: 'lake', label: 'Bronze' },
      ],
      edges: [],
    };
    const deOut = await renderTextGraph(deGraph);
    expect(deOut.text).toContain('[transform] Clean Events');
    expect(deOut.text).toContain('Spark');
    expect(deOut.text).toContain('Parquet');
    expect(deOut.text).toContain('0 * * * *');
    expect(deOut.text).toContain('[lake] Bronze');

    const codeGraph: GraphIR = {
      version: '3.0.0',
      id: 'code-meta',
      metadata: { notation: 'code' },
      nodes: [
        {
          id: 'fn1',
          type: 'function',
          label: 'compile()',
          properties: { visibility: 'public', language: 'TypeScript' },
        },
        {
          id: 'fn2',
          type: 'function',
          label: 'parse()',
          properties: { lang: 'Rust' },
        },
      ],
      edges: [],
    };
    const codeOut = await renderTextGraph(codeGraph);
    expect(codeOut.text).toContain('[function] compile()');
    expect(codeOut.text).toContain('public');
    expect(codeOut.text).toContain('TypeScript');
    expect(codeOut.text).toContain('Rust');
  });
});
