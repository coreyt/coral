#!/usr/bin/env node
/**
 * Build or verify (`--check`) the curated Coral starter icon packs from offline
 * Apache-2.0 / CC0-1.0 SVG sources in `packages/diagram-editor/third_party/starter-icons/`.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { prepareStarterIconSymbol } from './convert-cloud-icons.mjs';

const require = createRequire(import.meta.url);
const repositoryRoot = resolve(fileURLToPath(new URL('..', import.meta.url)));

export const STARTER_PACK_PREFIXES = Object.freeze({
  'k8s-cncf': 'k8s_',
  'cloud-generic': 'cloud_',
  'platform-primitives': 'plat_',
});

const MAX_PACK_ENTRIES = 256;
const MAX_PACK_ARTWORK_BYTES = 4_194_304;
const MAX_PACK_BUNDLE_BYTES = 5_242_880;

const codeUnitOrder = (left, right) => (left < right ? -1 : left > right ? 1 : 0);

let resvgPromise;
async function loadResvgFactory() {
  if (!resvgPromise) {
    resvgPromise = (async () => {
      const { Resvg, initWasm } = await import('@resvg/resvg-wasm');
      await initWasm(readFileSync(require.resolve('@resvg/resvg-wasm/index_bg.wasm')));
      return (svg) => new Resvg(svg);
    })();
  }
  return resvgPromise;
}

function normalizePosixPath(value) {
  const normalized = String(value ?? '').replace(/\\/g, '/');
  if (!normalized || normalized.startsWith('/') || normalized.includes('..')) {
    throw new Error(`Invalid relative starter icon path: ${value}`);
  }
  return normalized;
}

export async function buildStarterIconPacks({ checkOnly = false, repository = repositoryRoot } = {}) {
  const root = resolve(repository);
  const sourceDir = join(root, 'packages/diagram-editor/third_party/starter-icons');
  const outputDir = join(root, 'packages/diagram-editor/src/starterPacks/packs');

  for (const required of ['README.md', 'Apache-2.0.txt', 'CC0-1.0.txt', 'manifest.json']) {
    if (!existsSync(join(sourceDir, required))) {
      throw new Error(`Missing required starter icon file: ${required}`);
    }
  }

  const manifest = JSON.parse(readFileSync(join(sourceDir, 'manifest.json'), 'utf8'));
  if (manifest?.schemaVersion !== 1 || !Array.isArray(manifest.packs) || !manifest.packs.length) {
    throw new Error('Starter icon manifest.json must declare schemaVersion 1 and non-empty packs.');
  }

  const createResvg = await loadResvgFactory();
  const seenGlobalIds = new Set();
  const results = [];

  if (!checkOnly) {
    mkdirSync(outputDir, { recursive: true });
  }

  for (const pack of manifest.packs) {
    const expectedPrefix = STARTER_PACK_PREFIXES[pack.id];
    if (!expectedPrefix) {
      throw new Error(`Unexpected starter icon pack ID: ${pack.id}`);
    }
    const licenseFile = normalizePosixPath(pack.licenseFile);
    if (!existsSync(join(sourceDir, licenseFile))) {
      throw new Error(`Missing license file ${licenseFile} for pack ${pack.id}`);
    }
    if (!Array.isArray(pack.icons) || pack.icons.length === 0 || pack.icons.length > MAX_PACK_ENTRIES) {
      throw new Error(`Starter pack ${pack.id} must have between 1 and ${MAX_PACK_ENTRIES} icons.`);
    }

    const icons = [];
    let artworkBytes = 0;

    for (const item of pack.icons) {
      if (!String(item.id ?? '').startsWith(expectedPrefix)) {
        throw new Error(`Starter icon ${item.id} in pack ${pack.id} must start with ${expectedPrefix}`);
      }
      if (seenGlobalIds.has(item.id)) {
        throw new Error(`Duplicate starter icon ID across packs: ${item.id}`);
      }
      seenGlobalIds.add(item.id);

      const relFile = normalizePosixPath(item.file);
      const svgPath = join(sourceDir, relFile);
      if (!existsSync(svgPath)) {
        throw new Error(`Missing starter SVG source: ${relFile}`);
      }

      const prepared = prepareStarterIconSymbol({
        id: item.id,
        name: item.name,
        svgText: readFileSync(svgPath, 'utf8'),
        tags: [...(item.tags ?? [])].sort(codeUnitOrder),
        size: pack.size ?? 56,
        label: item.label ?? pack.label ?? 'below',
        outline: item.outline ?? pack.outline ?? 'rounded',
        tint: item.tint ?? pack.tint ?? 'stroke',
        source: pack.source,
        license: pack.license,
        description: item.description,
        createResvg,
      });

      artworkBytes += Buffer.byteLength(prepared.definition.artwork.text, 'utf8');
      icons.push({ definition: prepared.definition, digest: prepared.digest });
    }

    icons.sort((left, right) => codeUnitOrder(left.definition.id, right.definition.id));

    if (artworkBytes > MAX_PACK_ARTWORK_BYTES) {
      throw new Error(`Starter pack ${pack.id} artwork exceeds 4 MiB (${artworkBytes} bytes).`);
    }

    const json = `${JSON.stringify({ format: 'coral.my-icons', version: 1, icons }, null, 2).replace(/\r\n/g, '\n')}\n`;
    const bundleBytes = Buffer.byteLength(json, 'utf8');
    if (bundleBytes > MAX_PACK_BUNDLE_BYTES) {
      throw new Error(`Starter pack ${pack.id} JSON exceeds 5 MiB (${bundleBytes} bytes).`);
    }

    const outPath = join(outputDir, `${pack.id}.json`);
    if (checkOnly) {
      if (!existsSync(outPath)) {
        throw new Error(`Starter pack output missing: ${outPath}`);
      }
      const existing = readFileSync(outPath, 'utf8');
      if (existing !== json) {
        throw new Error(`Starter pack ${pack.id}.json is out of date. Run: node scripts/build-starter-icon-packs.mjs`);
      }
    } else {
      writeFileSync(outPath, json, 'utf8');
    }

    results.push({ id: pack.id, count: icons.length, artworkBytes, bundleBytes });
  }

  return results;
}

async function main() {
  const checkOnly = process.argv.includes('--check');
  const results = await buildStarterIconPacks({ checkOnly });
  const summary = results.map((r) => `${r.id}:${r.count}(${r.bundleBytes}B)`).join(', ');
  console.log(`${checkOnly ? 'Verified' : 'Built'} starter icon packs: ${summary}`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  await main();
}
