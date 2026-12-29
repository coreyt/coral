import { globSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { gzipSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { GENERATED_FONT_ASSETS } from '../../render/src/text/generated-fonts.js';
import { BUNDLED_PACKAGES } from './support/bundledPackages.js';

/**
 * Build intermediates (R-061 AC-1 / Slice 30). `scripts/build.mjs` writes these
 * under build/; they are not packaged. Run after a real `npm run build -w
 * @coral-viz/browser`. CI runs this file where the bundles are built, not in
 * unit stages that restore only packaged dist.
 */
const packageRoot = resolve(import.meta.dirname, '..');
const build = resolve(packageRoot, 'build');
const dist = resolve(packageRoot, 'dist');

const REQUIRED_BUCKETS = [
  'elkjs',
  'caveat-woff2',
  'inter-woff2',
  'textRenderer',
  'libavoided-js',
  'layout',
  'notations-symbols',
  'parrotfish-visual',
  'svg-serialize',
  'artwork',
  'language',
  'graphir-core-validator',
  'browser-src',
] as const;

interface AttributionReport {
  schemaVersion: number;
  packageVersion: string;
  bucketMeasurement: string;
  bundles: Record<string, { rawBytes: number; gzip9Bytes: number }>;
  esmChunks: Record<string, {
    isEntry: boolean;
    rawBytes: number;
    gzip9Bytes: number;
    imports: string[];
    dynamicImports: string[];
  }>;
  buckets: Record<string, {
    preMinifyRawBytes: number;
    preMinifyGzip9Bytes: number;
    shareOfTotalPreMinifyRaw: number;
    moduleCount: number;
  }>;
}

describe('browser build intermediates', () => {
  it('records exactly the bundled third-party packages', () => {
    const bundled = JSON.parse(readFileSync(resolve(build, 'bundled-packages.json'), 'utf8')) as string[];
    expect(bundled).toEqual(BUNDLED_PACKAGES);
  });

  it('retains exact Inter font data and metrics in the reduced font module', async () => {
    const generated = await import(pathToFileURL(resolve(build, 'generated-fonts.js')).href);
    expect(generated.GENERATED_FONT_ASSETS.sans).toEqual(GENERATED_FONT_ASSETS.sans);
  });

  it('emits deterministic per-bucket attribution and exact disk-matched bundle/chunk sizes', () => {
    const report = JSON.parse(readFileSync(resolve(build, 'bundle-attribution.json'), 'utf8')) as AttributionReport;
    expect(report.schemaVersion).toBe(1);
    expect(typeof report.packageVersion).toBe('string');
    expect(report.bucketMeasurement).toContain('pre-minify');

    const diskJsFiles = globSync('**/*.js', { cwd: dist })
      .map((file) => file.replaceAll('\\', '/'))
      .sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
    expect(Object.keys(report.bundles)).toEqual(diskJsFiles);

    for (const file of diskJsFiles) {
      const diskBytes = readFileSync(resolve(dist, file));
      const expectedRaw = diskBytes.byteLength;
      const expectedGz9 = gzipSync(diskBytes, { level: 9 }).length;
      expect(report.bundles[file], file).toEqual({
        rawBytes: expectedRaw,
        gzip9Bytes: expectedGz9,
      });
    }

    const entryChunk = report.esmChunks['coral-browser.js'];
    expect(entryChunk?.isEntry).toBe(true);
    expect(entryChunk?.dynamicImports.length).toBeGreaterThanOrEqual(3);

    expect(Object.keys(report.buckets).sort()).toEqual([...REQUIRED_BUCKETS].sort());
    let shareSum = 0;
    for (const bucket of REQUIRED_BUCKETS) {
      const entry = report.buckets[bucket]!;
      expect(entry.moduleCount, `${bucket}.moduleCount`).toBeGreaterThan(0);
      expect(entry.preMinifyRawBytes, `${bucket}.preMinifyRawBytes`).toBeGreaterThan(0);
      expect(entry.preMinifyGzip9Bytes, `${bucket}.preMinifyGzip9Bytes`).toBeGreaterThan(0);
      expect(entry.shareOfTotalPreMinifyRaw, `${bucket}.share`).toBeGreaterThan(0);
      shareSum += entry.shareOfTotalPreMinifyRaw;
    }
    expect(shareSum).toBeCloseTo(1, 2);
  });

  it('strips Windows extended-length //?/ prefixes before stripping query/hash in scripts/build.mjs', () => {
    const buildScript = readFileSync(resolve(packageRoot, 'scripts/build.mjs'), 'utf8');
    const fnMatch = buildScript.match(
      /const posix = [\s\S]*?const normPath = [\s\S]*?\n\};/,
    );
    expect(fnMatch).not.toBeNull();
    const helpers = new Function(
      'process',
      `${fnMatch![0]}\nreturn { posix, stripQuery, normPath };`,
    )({ platform: 'win32' }) as {
      posix: (id: string) => string;
      stripQuery: (id: string) => string;
      normPath: (id: string) => string;
    };

    const extended = '\\\\?\\C:\\Repo\\packages\\language\\dist\\didYouMean.js?v=1';
    expect(helpers.stripQuery(extended))
      .toBe('C:\\Repo\\packages\\language\\dist\\didYouMean.js');
    expect(helpers.stripQuery('\\\\?\\C:\\Repo\\packages\\language\\dist\\plan\\index.js#hash'))
      .toBe('C:\\Repo\\packages\\language\\dist\\plan\\index.js');
    expect(helpers.stripQuery('//?/C:/Repo/packages/language/dist/didYouMean.js?v=1'))
      .toBe('C:/Repo/packages/language/dist/didYouMean.js');
    expect(helpers.stripQuery(helpers.posix(extended)))
      .toBe('C:/Repo/packages/language/dist/didYouMean.js');
    expect(helpers.normPath(extended))
      .toBe('c:/repo/packages/language/dist/didyoumean.js');
    expect(helpers.stripQuery(helpers.posix('\\\\?\\C:\\Repo\\packages\\language\\dist\\plan\\index.js#hash')))
      .toBe('C:/Repo/packages/language/dist/plan/index.js');
  });
});
