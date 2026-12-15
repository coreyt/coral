import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const read = (path) => readFile(new URL(`../${path}`, import.meta.url), 'utf8');

function assertNoStaleCreationProhibition(content, source) {
  const stale = content.split('\n').filter((line) => [
    /\bdoes not (?:provide|include|ship)\b[^.\n]*(?:palette|drag-to-create)\b/i,
  ].some((pattern) => pattern.test(line)));

  assert.deepEqual(stale, [], `${source} still carries a stale Slice 35 palette/drag-to-create prohibition`);
}

test('stale-prohibition guard rejects retired Slice 35 claims without blocking dual-mode guidance', () => {
  for (const staleLine of [
    'Coral does not ship a notation palette or drag-to-create interaction.',
    'Coral does not provide drag-to-create.',
  ]) assert.throws(() => assertNoStaleCreationProhibition(staleLine, 'fixture'));

  assert.doesNotThrow(() => assertNoStaleCreationProhibition([
    'In Coral DSL mode, drag a symbol from **Stencil Palette** onto the canvas.',
    'Drag an existing object to move it on the canvas.',
    'Drag from a port to create a connection.',
  ].join('\n'), 'fixture'));
});

test('current guidance names both Create Node and Stencil Palette dual-mode placement paths', async () => {
  const guide = await read('docs/use/how-to/place-and-edit-objects.md');

  assert.match(guide, /\*\*Command palette\*\*\s*>\s*\*\*Create Node\*\*/i);
  assert.match(guide, /Ctrl\/Command\+Alt\+N/);
  assert.match(guide, /\*\*Stencil Palette\*\*/);
  assert.match(guide, /drag a symbol from \*\*Stencil Palette\*\* onto the canvas/i);
  assert.match(guide, /Shift/i);
  assertNoStaleCreationProhibition(guide, 'current user guide');
});

test('active design and style authorities preserve Slice 35 baseline and record Slice 30 superseding contract', async () => {
  const [design, style] = await Promise.all([
    read('dev/designs/canvas-object-creation.md'),
    read('dev/documentation-style.md'),
  ]);

  assert.match(design, /Status: accepted after independent Slice 35 design review/);
  assert.match(design, /## Superseding Note \(0\.2\.20 Slice 30\)/);
  assert.match(design, /\*\*Stencil Palette\*\*/);
  assert.match(style, /notation library/);
  assert.match(style, /\*\*Stencil Palette\*\*/);
  for (const [source, content] of [
    ['creation design', design],
    ['documentation style', style],
  ]) assertNoStaleCreationProhibition(content, source);
});
