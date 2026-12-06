import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import {
  admitSvgArtwork029,
  documentSymbolDefinition029,
  printUserSymbolDefinition029,
  projectInstalledSourceToSuccessor028,
} from '../packages/render/dist/index.js';
import {
  checkSvgIconBounds029,
  prepareSvgIconImport029,
} from '../packages/render/dist/artwork/svgIconImport029.js';

const require = createRequire(import.meta.url);
const repositoryRoot = resolve(fileURLToPath(new URL('..', import.meta.url)));
const thirdPartyRoot = join(repositoryRoot, 'packages/diagram-editor/third_party/starter-icons');
const packsOutputRoot = join(repositoryRoot, 'packages/diagram-editor/src/starterPacks/packs');

let resvgReady;
async function getResvgFactory() {
  if (!resvgReady) {
    resvgReady = (async () => {
      const { Resvg, initWasm } = await import('@resvg/resvg-wasm');
      await initWasm(readFileSync(require.resolve('@resvg/resvg-wasm/index_bg.wasm')));
      return (svg) => new Resvg(svg);
    })();
  }
  return resvgReady;
}

test('importing convert-cloud-icons.mjs does not trigger CLI process.exit', async () => {
  const mod = await import('./convert-cloud-icons.mjs');
  assert.equal(typeof mod.sanitizeSvg, 'function');
  assert.equal(typeof mod.prepareStarterIconSymbol, 'function');
});

test('sanitizeSvg and prepareStarterIconSymbol inline styles, expand <use>, resolve currentColor, and normalize viewBox', async () => {
  const { sanitizeSvg, prepareStarterIconSymbol } = await import('./convert-cloud-icons.mjs');
  const createResvg = await getResvgFactory();

  const rawWithStyleAndUse = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<!DOCTYPE svg PUBLIC "-//W3C//DTD SVG 1.1//EN" "http://www.w3.org/Graphics/SVG/1.1/DTD/svg11.dtd">',
    '<!-- comment -->',
    '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" data-test="1">',
    '<title>Demo</title><desc>Demo desc</desc><metadata>meta</metadata>',
    '<style>.outline { fill: none; stroke: currentColor; stroke-width: 2; }</style>',
    '<defs><rect id="box-1" x="4" y="4" width="16" height="16" class="outline"/></defs>',
    '<use href="#box-1"/>',
    '</svg>',
  ].join('');

  const cleaned = sanitizeSvg(rawWithStyleAndUse);
  assert.doesNotMatch(cleaned, /<style|<title|<desc|<metadata|class=/i);
  assert.match(cleaned, /viewBox="0 0 24 24"/);
  assert.match(cleaned, /color="#1c2530"/);

  const entry = prepareStarterIconSymbol({
    id: 'k8s_demo',
    name: 'Demo',
    svgText: rawWithStyleAndUse,
    tags: ['kubernetes', 'demo'],
    size: 56,
    outline: 'rounded',
    tint: 'stroke',
    source: 'Coral Starter Icon Packs (k8s-cncf)',
    license: 'Apache-2.0',
    createResvg,
  });

  assert.equal(entry.definition.id, 'k8s_demo');
  assert.equal(entry.definition.symbolId, 'local.k8s_demo');
  assert.deepEqual(entry.definition.size, { width: 56, height: 56 });
  assert.equal(entry.definition.tint, 'stroke');
  assert.equal(entry.definition.source, 'Coral Starter Icon Packs (k8s-cncf)');
  assert.equal(entry.definition.license, 'Apache-2.0');
  assert.match(entry.digest, /^sha256:[a-f0-9]{64}$/);
  assert.equal(admitSvgArtwork029(entry.definition.artwork.text).ok, true);
});

test('prepareStarterIconSymbol rejects <filter>, <mask>, <foreignObject>, external refs, and > 100 shapes', async () => {
  const { prepareStarterIconSymbol } = await import('./convert-cloud-icons.mjs');
  const createResvg = await getResvgFactory();
  const base = {
    id: 'bad_icon',
    name: 'Bad',
    source: 'Test',
    license: 'Apache-2.0',
    createResvg,
  };

  const tooManyRects = Array.from({ length: 101 }, () => '<rect x="2" y="2" width="4" height="4" fill="#1c2530"/>').join('');
  for (const [label, svgText] of [
    ['filter', '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><defs><filter id="f"/></defs><rect x="2" y="2" width="20" height="20" filter="url(#f)"/></svg>'],
    ['mask', '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><mask id="m"><rect width="24" height="24" fill="#fff"/></mask><rect x="2" y="2" width="20" height="20" mask="url(#m)"/></svg>'],
    ['foreignObject', '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><foreignObject x="2" y="2" width="20" height="20"/></svg>'],
    ['external http ref', '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><use href="https://example.com/a.svg#x"/></svg>'],
    ['> 100 shapes', `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">${tooManyRects}</svg>`],
  ]) {
    assert.throws(
      () => prepareStarterIconSymbol({ ...base, svgText }),
      Error,
      `Expected rejection for ${label}`,
    );
  }
});

test('offline starter icon packs build deterministically, pass admission & bounds checks, and match --check', async () => {
  const createResvg = await getResvgFactory();
  assert.equal(existsSync(join(thirdPartyRoot, 'manifest.json')), true, 'manifest.json must exist');
  assert.equal(existsSync(join(thirdPartyRoot, 'README.md')), true, 'README.md must exist');
  assert.equal(existsSync(join(thirdPartyRoot, 'Apache-2.0.txt')), true, 'Apache-2.0.txt must exist');
  assert.equal(existsSync(join(thirdPartyRoot, 'CC0-1.0.txt')), true, 'CC0-1.0.txt must exist');

  const expectedPacks = ['k8s-cncf', 'cloud-generic', 'platform-primitives'];
  for (const packId of expectedPacks) {
    const filePath = join(packsOutputRoot, `${packId}.json`);
    assert.equal(existsSync(filePath), true, `Missing generated pack JSON: ${packId}.json`);
    const raw = readFileSync(filePath, 'utf8');
    assert.equal(raw.includes('\r\n'), false, `${packId}.json must use LF line endings`);
    assert.equal(raw.endsWith('\n'), true, `${packId}.json must end with LF`);
    assert.equal(Buffer.byteLength(raw, 'utf8') <= 5_242_880, true, `${packId}.json exceeds 5 MiB`);

    const parsed = JSON.parse(raw);
    assert.equal(parsed.format, 'coral.my-icons');
    assert.equal(parsed.version, 1);
    assert.ok(Array.isArray(parsed.icons));
    assert.ok(parsed.icons.length >= 24 && parsed.icons.length <= 256, `${packId} icon count out of range: ${parsed.icons.length}`);

    const ids = parsed.icons.map((item) => item.definition.id);
    assert.equal(new Set(ids).size, ids.length, `${packId} has duplicate IDs`);
    const sortedIds = [...ids].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
    assert.deepEqual(ids, sortedIds, `${packId} entries must be deterministically sorted by ID`);

    let artworkBytes = 0;
    for (const item of parsed.icons) {
      const def = item.definition;
      assert.equal(def.symbolId, `local.${def.id}`);
      assert.ok(def.source && !def.source.includes('\\'), `${def.id} missing POSIX source`);
      assert.ok(def.license === 'Apache-2.0' || def.license === 'CC0-1.0', `${def.id} invalid license ${def.license}`);
      assert.equal(def.tint, 'stroke', `${def.id} should use stroke tint`);
      assert.match(def.artwork.text, /fill="none"/, `${def.id} monochrome stroke icon must declare fill="none"`);

      artworkBytes += Buffer.byteLength(def.artwork.text, 'utf8');
      const prepared = prepareSvgIconImport029(def.artwork.text);
      assert.equal(admitSvgArtwork029(prepared.artwork.canonicalText).ok, true);
      checkSvgIconBounds029(prepared.artwork, createResvg);

      const coral = `@diagram architecture\n@coralVersion "0.2.9"\n${printUserSymbolDefinition029(def)}`;
      const projected = projectInstalledSourceToSuccessor028(coral);
      assert.deepEqual(projected.diagnostics, [], `${def.id} failed projection`);
      const canonicalDef = projected.graph?.userSymbols029?.[0];
      assert.ok(canonicalDef);
      assert.equal(documentSymbolDefinition029(canonicalDef).digest, item.digest, `${def.id} digest mismatch`);
    }
    assert.ok(artworkBytes <= 4_194_304, `${packId} artwork exceeds 4 MiB`);
  }

  const checkOut = execFileSync(process.execPath, ['scripts/build-starter-icon-packs.mjs', '--check'], {
    cwd: repositoryRoot,
    encoding: 'utf8',
  });
  assert.match(checkOut, /k8s-cncf/);
  assert.match(checkOut, /cloud-generic/);
  assert.match(checkOut, /platform-primitives/);
});
