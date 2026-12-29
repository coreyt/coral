import { execFile } from 'node:child_process';
import { existsSync, globSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { promisify } from 'node:util';
import { runInNewContext } from 'node:vm';
import { gzipSync } from 'node:zlib';
import { beforeAll, describe, expect, it } from 'vitest';
import { JSDOM } from 'jsdom';
import { GENERATED_FONT_ASSETS } from '../../render/src/text/generated-fonts.js';
import { CAVEAT_FONT_DATA_028 } from '../../render/src/text/caveat028.js';
import * as source from '../src/index.js';
import { ACTIVE_RENDERER_SOURCE_CASES_028 } from '../../../scripts/renderer-source-cases.mjs';
import { BUNDLED_PACKAGES } from './support/bundledPackages.js';

/** Built-artifact gates (R-061 AC-1/AC-4; browser headroom guards).
 * Run `npm run build -w @coral-viz/browser` first.
 * These read only packaged dist; build-output.test.ts owns build/ intermediates. */

const execFileAsync = promisify(execFile);
const packageRoot = resolve(import.meta.dirname, '..');
const dist = resolve(packageRoot, 'dist');
const ESM = resolve(dist, 'coral-browser.js');
const IIFE = resolve(dist, 'coral-browser.iife.js');
const MODERN_IIFE = resolve(dist, 'coral-browser.modern.iife.js');
const VIEWER = resolve(dist, 'coral-viewer.js');
const KIB = 1024;
const IIFE_BUDGET_KIB = 855;
const IIFE_HEADROOM_TARGET_KIB = 850;
const MODERN_IIFE_BUDGET_KIB = 816;
const VIEWER_BUDGET_KIB = 15;
const ESM_EAGER_BUDGET_KIB = 280;
const FORBIDDEN_DID_YOU_MEAN_MARKERS = [
  'amazonwebservices',
  'googlecloud',
  'pinecone',
  'bigquery',
  'foreignkey',
  'sequenceFlow',
  'dataAssociation',
  'Valid options: ',
] as const;
const FORBIDDEN_DID_YOU_MEAN_PATTERNS = [
  /Did you mean [^;]{1,120},? or /,
] as const;
const FORBIDDEN_PLAN_MARKERS = [
  'coral-plan/1',
] as const;
const fixture = (name: string): string => readFileSync(resolve(import.meta.dirname, 'fixtures', name), 'utf8');
const FIXTURES = ACTIVE_RENDERER_SOURCE_CASES_028.map((name: string) => `acceptance028/${name}.coral`);

let esm = '';
let iife = '';
let modernIife = '';
let viewer = '';
let chunkFiles: string[] = [];
let allEsmFiles = new Map<string, string>();
const gzip = (text: string): number => gzipSync(text, { level: 9 }).length;

const normalizeScope = (svg: string): string => {
  const ids = new Map<string, string>();
  return svg.replace(/(?:coral-instance|coral-glyph-title)-[0-9a-f]+(?:-[0-9a-f]+)*/g, (id) => {
    if (!ids.has(id)) ids.set(id, `DOM-SCOPE-${ids.size + 1}`);
    return ids.get(id)!;
  });
};

function staticImportsOf(code: string): string[] {
  const matches = [...code.matchAll(/\bimport\s*(?:[^'"`]*?\bfrom\s*)?['"]([^'"]+)['"]/g)];
  return matches.map((m) => m[1]!);
}

function dynamicImportsOf(code: string): string[] {
  const matches = [...code.matchAll(/\bimport\s*\(\s*['"`]([^'"`]+)['"`]\s*\)/g)];
  return matches.map((m) => m[1]!);
}

/** Resolve the exact transitive set of statically imported dist files starting at `coral-browser.js`. */
function eagerEsmGraphFiles(): string[] {
  const visited = new Set<string>();
  const queue = ['coral-browser.js'];
  while (queue.length) {
    const file = queue.shift()!;
    if (visited.has(file)) continue;
    visited.add(file);
    const code = allEsmFiles.get(file);
    if (!code) throw new Error(`Missing emitted ESM file: ${file}`);
    const baseDir = file.includes('/') ? file.slice(0, file.lastIndexOf('/')) : '';
    for (const spec of staticImportsOf(code)) {
      const target = spec.startsWith('./chunks/')
        ? spec.slice(2)
        : spec.startsWith('./') && baseDir
          ? `${baseDir}/${spec.slice(2)}`
          : spec;
      if (!visited.has(target)) queue.push(target);
    }
  }
  return [...visited].sort();
}

/** Run an isolated Node subprocess with `module.registerHooks` to record exact loaded dist chunks. */
async function probeLoadedChunks(scriptBody: string): Promise<{ loaded: string[]; result: unknown }> {
  const distUrl = pathToFileURL(dist).href;
  const esmUrl = pathToFileURL(ESM).href;
  const code = `
    import { registerHooks } from 'node:module';
    const distPrefix = ${JSON.stringify(distUrl)} + '/';
    const loaded = new Set();
    registerHooks({
      resolve(specifier, context, nextResolve) {
        const res = nextResolve(specifier, context);
        if (res.url && res.url.startsWith(distPrefix)) {
          loaded.add(res.url.slice(distPrefix.length));
        }
        return res;
      },
    });
    const Coral = await import(${JSON.stringify(esmUrl)});
    const result = await (async () => { ${scriptBody} })();
    process.stdout.write(JSON.stringify({ loaded: [...loaded].sort(), result }));
  `;
  const { stdout } = await execFileAsync(process.execPath, ['--input-type=module', '--eval', code], {
    cwd: packageRoot,
    timeout: 15_000,
    maxBuffer: 8 * 1024 * 1024,
  });
  return JSON.parse(stdout) as { loaded: string[]; result: unknown };
}

beforeAll(() => {
  for (const required of [ESM, IIFE, MODERN_IIFE, VIEWER]) {
    if (!existsSync(required)) throw new Error(`Build @coral-viz/browser before running bundle tests (missing ${required}).`);
  }
  esm = readFileSync(ESM, 'utf8');
  iife = readFileSync(IIFE, 'utf8');
  modernIife = readFileSync(MODERN_IIFE, 'utf8');
  viewer = readFileSync(VIEWER, 'utf8');
  chunkFiles = globSync('chunks/*.js', { cwd: dist })
    .map((file) => file.replaceAll('\\', '/'))
    .sort();
  allEsmFiles = new Map([
    ['coral-browser.js', esm],
    ...chunkFiles.map((file): [string, string] => [file, readFileSync(resolve(dist, file), 'utf8')]),
  ]);
});

describe('bundle size budgets (R-061 AC-4 / Slice 30)', () => {
  it(`keeps full IIFE <= ${IIFE_BUDGET_KIB} KiB, modern IIFE <= ${MODERN_IIFE_BUDGET_KIB} KiB, viewer <= ${VIEWER_BUDGET_KIB} KiB, and eager ESM <= ${ESM_EAGER_BUDGET_KIB} KiB`, () => {
    const eagerFiles = eagerEsmGraphFiles();
    const eagerGz = eagerFiles.reduce((sum, file) => sum + gzip(allEsmFiles.get(file)!), 0);
    const sizes = {
      iife: gzip(iife),
      modernIife: gzip(modernIife),
      viewer: gzip(viewer),
      esmEntry: gzip(esm),
      esmEager: eagerGz,
    };
    console.info(
      `gzip -9: IIFE ${(sizes.iife / KIB).toFixed(2)} KiB, ` +
      `modern IIFE ${(sizes.modernIife / KIB).toFixed(2)} KiB, ` +
      `viewer ${(sizes.viewer / KIB).toFixed(2)} KiB, ` +
      `ESM entry ${(sizes.esmEntry / KIB).toFixed(2)} KiB, ` +
      `ESM eager graph ${(sizes.esmEager / KIB).toFixed(2)} KiB (${eagerFiles.join(', ')})`,
    );
    expect(sizes.iife).toBeLessThanOrEqual(IIFE_BUDGET_KIB * KIB);
    expect(sizes.modernIife).toBeLessThanOrEqual(MODERN_IIFE_BUDGET_KIB * KIB);
    expect(sizes.modernIife).toBeLessThan(sizes.iife);
    expect(sizes.viewer).toBeLessThanOrEqual(VIEWER_BUDGET_KIB * KIB);
    expect(sizes.esmEager).toBeLessThanOrEqual(ESM_EAGER_BUDGET_KIB * KIB);
    expect(sizes.esmEager).toBeLessThan(sizes.iife);
  });

  it(`reclaims full IIFE headroom to <= ${IIFE_HEADROOM_TARGET_KIB} KiB`, () => {
    expect(gzip(iife)).toBeLessThanOrEqual(IIFE_HEADROOM_TARGET_KIB * KIB);
  });
});

describe.each([['IIFE', () => iife], ['MODERN_IIFE', () => modernIife]])('%s single-file bundle contents', (label, text) => {
  it('has no static dependency imports, including bare side-effect imports', () => {
    expect(text()).not.toMatch(/\bimport\s*(?:['"{*]|[A-Za-z_$][\w$]*\s+from\s*['"])/);
  });

  it('contains no evaluation, dynamic loading, or network construct', () => {
    const bundle = text();
    for (const pattern of [
      /\bimport\s*\(/, /\beval\s*\(/, /\(0\s*,\s*eval\)/, /importScripts/, /\bfetch\s*\(/, /XMLHttpRequest/,
      /WebSocket/, /serviceWorker/, /sendBeacon/, /EventSource/, /set(?:Timeout|Interval)\(\s*["'`]/,
    ]) {
      expect(bundle, String(pattern)).not.toMatch(pattern);
    }
    // `Function(` as a call, not a property such as `$wnd.Function`.
    expect(bundle).not.toMatch(/(?<![.\w$])Function\s*\(/);
  });

  it('keeps exactly one Worker construction site, ELK\'s unreachable worker-URL branch', () => {
    const bundle = text();
    const sites = [...bundle.matchAll(/new Worker\(/g)].map((match) => bundle.slice(Math.max(0, match.index - 400), match.index));
    expect(sites).toHaveLength(1);
    for (const before of sites) expect(before).toMatch(/workerUrl|web-worker/);
  });

  it('removes ELK\'s window.goog global and carries the license banner', () => {
    const bundle = text();
    expect(bundle).not.toContain('$wnd.goog');
    expect(bundle.startsWith('/*!')).toBe(true);
    expect(bundle.slice(0, 600)).toMatch(/@coral-viz\/browser[\s\S]*Apache-2\.0[\s\S]*EPL-2\.0[\s\S]*MIT[\s\S]*OFL-1\.1[\s\S]*THIRD_PARTY_NOTICES/);
  });

  it('names every bundled third-party package in the banner and the notices', () => {
    const notices = readFileSync(resolve(packageRoot, 'THIRD_PARTY_NOTICES.md'), 'utf8');
    for (const name of BUNDLED_PACKAGES) {
      expect(text().slice(0, 600), name).toContain(name);
      expect(notices, name).toMatch(new RegExp(`^## ${name.replace(/[/@.-]/g, '\\$&')} `, 'm'));
    }
  });

  it('embeds only the expected WOFF2 faces for this build variant', () => {
    const faces = text().match(/data:font\/woff2;base64,[A-Za-z0-9+/=]+/g) ?? [];
    if (label === 'IIFE') {
      expect(faces).toHaveLength(2);
      expect(new Set(faces)).toEqual(new Set([
        GENERATED_FONT_ASSETS.sans.data400,
        GENERATED_FONT_ASSETS.sans.data700,
        CAVEAT_FONT_DATA_028,
      ]));
    } else {
      expect(faces).toHaveLength(1);
      expect(new Set(faces)).toEqual(new Set([
        GENERATED_FONT_ASSETS.sans.data400,
        GENERATED_FONT_ASSETS.sans.data700,
      ]));
      expect(text()).not.toContain(CAVEAT_FONT_DATA_028);
    }
  });

  it('does not bundle Ajv code generation or the GraphIR schema', () => {
    expect(text()).not.toContain('$dynamicRef');
    expect(text()).not.toContain('strict mode: ');
    expect(text()).not.toContain('https://json-schema.org/draft/2020-12/schema');
    expect(text()).not.toContain('GraphIR authored graph 4.0 draft');
    expect(text()).not.toContain('https://graph-ir.dev/schemas/4.0/graph-ir.schema.json');
  });

  it('does not bundle language didYouMean alias tables or coral-plan/1', () => {
    const bundle = text();
    for (const marker of [...FORBIDDEN_DID_YOU_MEAN_MARKERS, ...FORBIDDEN_PLAN_MARKERS]) {
      expect(bundle, `${label}: ${marker}`).not.toContain(marker);
    }
    for (const pattern of FORBIDDEN_DID_YOU_MEAN_PATTERNS) {
      expect(bundle, `${label}: ${String(pattern)}`).not.toMatch(pattern);
    }
  });
});

describe('split ESM bundle contents and security gates', () => {
  it('emits only local ./chunks/*.js imports and zero external package imports', () => {
    expect(chunkFiles.length).toBeGreaterThanOrEqual(4);
    for (const [file, code] of allEsmFiles) {
      for (const spec of [...staticImportsOf(code), ...dynamicImportsOf(code)]) {
        expect(spec.startsWith('./'), `${file} -> ${spec}`).toBe(true);
        const resolved = file.startsWith('chunks/') ? `chunks/${spec.slice(2)}` : spec.slice(2);
        expect(allEsmFiles.has(resolved), `${file} -> ${resolved}`).toBe(true);
      }
      for (const pattern of [
        /\beval\s*\(/, /\(0\s*,\s*eval\)/, /importScripts/, /\bfetch\s*\(/, /XMLHttpRequest/,
        /WebSocket/, /serviceWorker/, /sendBeacon/, /EventSource/, /set(?:Timeout|Interval)\(\s*["'`]/,
      ]) {
        expect(code, `${file}: ${String(pattern)}`).not.toMatch(pattern);
      }
      expect(code, file).not.toMatch(/(?<![.\w$])Function\s*\(/);
      expect(code, file).not.toContain('$wnd.goog');
      expect(code, file).not.toContain('$dynamicRef');
      expect(code, file).not.toContain('https://json-schema.org/draft/2020-12/schema');
      expect(code, file).not.toContain('https://graph-ir.dev/schemas/4.0/graph-ir.schema.json');
      for (const marker of [...FORBIDDEN_DID_YOU_MEAN_MARKERS, ...FORBIDDEN_PLAN_MARKERS]) {
        expect(code, `${file}: ${marker}`).not.toContain(marker);
      }
      for (const pattern of FORBIDDEN_DID_YOU_MEAN_PATTERNS) {
        expect(code, `${file}: ${String(pattern)}`).not.toMatch(pattern);
      }
    }
    expect(esm.startsWith('/*!')).toBe(true);
    expect(esm.slice(0, 600)).toMatch(/@coral-viz\/browser[\s\S]*Apache-2\.0[\s\S]*EPL-2\.0[\s\S]*MIT[\s\S]*OFL-1\.1[\s\S]*THIRD_PARTY_NOTICES/);
  });

  it('keeps ELK Worker site and Caveat WOFF2 strictly out of the eager ESM graph', () => {
    const eagerFiles = new Set(eagerEsmGraphFiles());
    const allCode = [...allEsmFiles.values()].join('\n');
    const workerSites = [...allCode.matchAll(/new Worker\(/g)];
    expect(workerSites).toHaveLength(1);
    const faces = allCode.match(/data:font\/woff2;base64,[A-Za-z0-9+/=]+/g) ?? [];
    expect(faces).toHaveLength(2);
    expect(new Set(faces)).toEqual(new Set([
      GENERATED_FONT_ASSETS.sans.data400,
      CAVEAT_FONT_DATA_028,
    ]));
    for (const file of eagerFiles) {
      const code = allEsmFiles.get(file)!;
      expect(code, `${file} must not contain ELK Worker`).not.toContain('new Worker(');
      expect(code, `${file} must not contain Caveat WOFF2`).not.toContain(CAVEAT_FONT_DATA_028);
    }
  });

  it('proves lazy chunk isolation: uml-sequence skips ELK & Caveat, anemone spatial skips Caveat, lowfi loads Caveat', async () => {
    const seqSource = fixture('uml-sequence.coral');
    const seqProbe = await probeLoadedChunks(`
      const r = await Coral.render(${JSON.stringify(seqSource)}, { style: 'anemone' });
      return { hasSvg: r.svg.startsWith('<svg'), hasInter: r.svg.includes('Coral Inter') };
    `);
    expect(seqProbe.result).toEqual({ hasSvg: true, hasInter: true });
    expect(seqProbe.loaded.some((f) => /engine|layout|caveat|textRenderer/i.test(f))).toBe(false);

    const archSource = '@diagram architecture\napi service as "API"\nstore database as "DB"\napi -> store\n';
    const anemoneProbe = await probeLoadedChunks(`
      const r = await Coral.render(${JSON.stringify(archSource)}, { style: 'anemone' });
      return { hasSvg: r.svg.startsWith('<svg'), hasApi: r.svg.includes('API') };
    `);
    expect(anemoneProbe.result).toEqual({ hasSvg: true, hasApi: true });
    expect(anemoneProbe.loaded.some((f) => /engine|layout/i.test(f))).toBe(true);
    expect(anemoneProbe.loaded.some((f) => /caveat|textRenderer/i.test(f))).toBe(false);

    const lowfiProbe = await probeLoadedChunks(`
      const r = await Coral.render(${JSON.stringify(archSource)}, { style: 'lowfi' });
      return { svg: r.svg };
    `);
    expect(lowfiProbe.loaded.some((f) => /caveat/i.test(f))).toBe(true);
    expect(lowfiProbe.loaded.some((f) => /textRenderer/i.test(f))).toBe(false);
    const expectedLowfi = await source.render(archSource, { style: 'lowfi' });
    expect(normalizeScope((lowfiProbe.result as { svg: string }).svg)).toBe(normalizeScope(expectedLowfi.svg));

    const textProbe = await probeLoadedChunks(`
      const r = await Coral.renderText(${JSON.stringify(archSource)});
      return { text: r.text };
    `);
    expect(textProbe.loaded.some((f) => /textRenderer/i.test(f))).toBe(true);
    expect(textProbe.loaded.some((f) => /caveat/i.test(f))).toBe(false);
    const expectedText = await source.renderText(archSource);
    expect((textProbe.result as { text: string }).text).toBe(expectedText.text);
  }, 30_000);
});

describe('ESM artifact parity', () => {
  it('renders a saved-header 0.2.8 document through the packaged entry point', async () => {
    const built = await import(pathToFileURL(ESM).href) as typeof source;
    const text = '@diagram architecture\napi service as "API"\nstore database\n' +
      'read = api:out -> store:query [reads] as "Orders"\n';
    const result = await built.render(text);
    expect(result.svg).toContain('API');
    expect(result.svg).toContain('Orders');
    expect(result.graph.edges[0]).toMatchObject({ sourcePort: 'out', targetPort: 'query' });
    expect(result.graph.metadata?.notation).toBe('architecture');
  });

  it('renders exact Inter font data for both weights from the bundle', async () => {
    const built = await import(pathToFileURL(ESM).href) as typeof source;
    const text = fixture('acceptance028/uml-class-named.coral');
    const result = await built.render(text, { style: 'hifi' });
    expect(result.svg).toContain(GENERATED_FONT_ASSETS.sans.data400);
    expect(result.svg).toContain('font-weight="700"');
  });

  it('renders every fixture identically to source across lowfi, hifi, and anemone without adding globals', async () => {
    const before = new Set(Object.getOwnPropertyNames(globalThis));
    const built = await import(pathToFileURL(ESM).href) as typeof source;
    expect(Object.keys(built).sort()).toEqual(Object.keys(source).sort());
    const outputs = new Map<string, string>();
    for (const name of FIXTURES) outputs.set(name, (await built.render(fixture(name))).svg);
    const sample = fixture(FIXTURES[0]!);
    const builtHifi = (await built.render(sample, { style: 'hifi' })).svg;
    const builtAnemone = (await built.render(sample, { style: 'anemone' })).svg;
    expect(Object.getOwnPropertyNames(globalThis).filter((key) => !before.has(key))).toEqual([]);
    for (const name of FIXTURES) {
      expect(normalizeScope(outputs.get(name)!), name)
        .toBe(normalizeScope((await source.render(fixture(name))).svg));
    }
    expect(normalizeScope(builtHifi)).toBe(normalizeScope((await source.render(sample, { style: 'hifi' })).svg));
    expect(normalizeScope(builtAnemone)).toBe(normalizeScope((await source.render(sample, { style: 'anemone' })).svg));
  }, 25_000);

  it('handles concurrent lowfi and anemone renders safely and matches render(source) with render(source, {})', async () => {
    const built = await import(pathToFileURL(ESM).href) as typeof source;
    const arch = '@diagram architecture\napi service as "API"\ndb database as "DB"\napi -> db\n';
    const seq = fixture('uml-sequence.coral');
    const [lowfi1, lowfi2, anemone, defaultUndefined, defaultEmpty] = await Promise.all([
      built.render(arch, { style: 'lowfi' }),
      built.render(seq, { style: 'lowfi' }),
      built.render(arch, { style: 'anemone' }),
      built.render(arch),
      built.render(arch, {}),
    ]);
    expect(lowfi1.svg).toContain(CAVEAT_FONT_DATA_028);
    expect(lowfi2.svg).toContain(CAVEAT_FONT_DATA_028);
    expect(anemone.svg).toContain(GENERATED_FONT_ASSETS.sans.data400);
    expect(anemone.svg).not.toContain(CAVEAT_FONT_DATA_028);
    expect(normalizeScope(defaultUndefined.svg)).toBe(normalizeScope(defaultEmpty.svg));
    expect(normalizeScope(defaultUndefined.svg)).toBe(normalizeScope(lowfi1.svg));
  });

  it('executes formatDidYouMeanHint call sites cleanly without TypeError or hint leakage', async () => {
    const built = await import(pathToFileURL(ESM).href) as typeof source;
    const unknownRelation = '@diagram architecture\n@coralVersion "0.2.14"\na service\nb service\na -> b [http]\n';
    const invalidProvider = '@diagram infrastructure\n@coralVersion "0.2.14"\na compute [provider: "gcp2"]\n';

    const relResult = await built.render(unknownRelation, { style: 'anemone' });
    expect(relResult.svg).toContain('<svg');
    expect(relResult.diagnostics).toEqual(expect.arrayContaining([
      expect.objectContaining({ severity: 'warning', code: 'coral.relation.unknown' }),
    ]));
    for (const diag of relResult.diagnostics) {
      expect('hint' in diag).toBe(false);
      expect(diag.message).not.toContain('Did you mean');
    }

    let providerErr: unknown;
    try {
      await built.render(invalidProvider, { style: 'anemone' });
    } catch (err) {
      providerErr = err;
    }
    expect(providerErr).toMatchObject({
      name: 'CoralRenderError',
      code: 'coral.browser.input.invalid',
    });
    const errDiags = (providerErr as { diagnostics: readonly Record<string, unknown>[] }).diagnostics;
    expect(errDiags).toEqual(expect.arrayContaining([
      expect.objectContaining({ severity: 'error', code: 'coral.infrastructure.provider.unknown' }),
    ]));
    for (const diag of errDiags) {
      expect('hint' in diag).toBe(false);
      expect(String(diag.message)).not.toContain('Did you mean');
    }
  });
});

describe('IIFE artifacts', () => {
  it('full IIFE defines only the Coral global, matches all source exports, and handles stubbed didYouMean call sites cleanly', async () => {
    const bareContext: Record<string, unknown> = {};
    runInNewContext(iife, bareContext);
    expect(Object.keys(bareContext)).toEqual(['Coral']);
    expect(Object.keys(bareContext.Coral as object).sort()).toEqual(Object.keys(source).sort());

    const context: Record<string, unknown> = {
      TextEncoder, TextDecoder, setTimeout, clearTimeout, queueMicrotask, structuredClone, console,
    };
    context.window = context;
    context.self = context;
    runInNewContext(iife, context);
    const Coral = context.Coral as typeof source;

    const opt = <T extends Record<string, unknown>>(obj: T): T => Object.assign(Object.create(null), obj);
    const unknownRelation = '@diagram architecture\n@coralVersion "0.2.14"\na service\nb service\na -> b [http]\n';
    const invalidProvider = '@diagram infrastructure\n@coralVersion "0.2.14"\na compute [provider: "gcp2"]\n';

    const relResult = await Coral.render(unknownRelation, opt({ style: 'anemone' }));
    expect(relResult.diagnostics).toEqual(expect.arrayContaining([
      expect.objectContaining({ severity: 'warning', code: 'coral.relation.unknown' }),
    ]));
    for (const diag of relResult.diagnostics) {
      expect('hint' in diag).toBe(false);
      expect(diag.message).not.toContain('Did you mean');
    }

    let providerErr: unknown;
    try {
      await Coral.render(invalidProvider, opt({ style: 'anemone' }));
    } catch (err) {
      providerErr = err;
    }
    expect(providerErr).toMatchObject({
      name: 'CoralRenderError',
      code: 'coral.browser.input.invalid',
    });
    const errDiags = (providerErr as { diagnostics: readonly Record<string, unknown>[] }).diagnostics;
    expect(errDiags).toEqual(expect.arrayContaining([
      expect.objectContaining({ severity: 'error', code: 'coral.infrastructure.provider.unknown' }),
    ]));
    for (const diag of errDiags) {
      expect('hint' in diag).toBe(false);
      expect(String(diag.message)).not.toContain('Did you mean');
    }
  });

  it('modern IIFE renders anemone/hifi cleanly and fails closed with CoralRenderError on lowfi and renderText', async () => {
    const bareContext: Record<string, unknown> = {};
    runInNewContext(modernIife, bareContext);
    expect(Object.keys(bareContext)).toEqual(['Coral']);

    const context: Record<string, unknown> = {
      TextEncoder, TextDecoder, setTimeout, clearTimeout, queueMicrotask, structuredClone, console,
    };
    context.window = context;
    context.self = context;
    runInNewContext(modernIife, context);
    const Coral = context.Coral as typeof source;
    expect(Object.keys(Coral).sort()).toEqual(Object.keys(source).sort());

    const arch = '@diagram architecture\n@coralVersion "0.2.14"\napi container [technology: "Node.js"] as "API"\ndb database as "DB"\napi -> db\n';
    const seq = fixture('uml-sequence.coral');

    const opt = <T extends Record<string, unknown>>(obj: T): T => Object.assign(Object.create(null), obj);
    const anemone = await Coral.render(arch, opt({ style: 'anemone' }));
    const hifi = await Coral.render(arch, opt({ style: 'hifi', theme: 'dark' }));
    const defaultModern = await Coral.render(arch);
    const seqAnemone = await Coral.render(seq, opt({ style: 'ane' }));

    expect(anemone.svg).toContain(GENERATED_FONT_ASSETS.sans.data400);
    expect(anemone.svg).toContain('anemone-shadow-sm');
    expect(normalizeScope(anemone.svg)).toBe(normalizeScope((await source.render(arch, { style: 'anemone' })).svg));
    expect(normalizeScope(hifi.svg)).toBe(normalizeScope((await source.render(arch, { style: 'hifi', theme: 'dark' })).svg));
    expect(normalizeScope(defaultModern.svg)).toBe(normalizeScope(anemone.svg));
    expect(seqAnemone.svg).toContain('data-coral-sequence');

    let lowfiError: unknown;
    try {
      await Coral.render(arch, opt({ style: 'lowfi' }));
    } catch (err) {
      lowfiError = err;
    }
    expect(lowfiError).toMatchObject({
      name: 'CoralRenderError',
      code: 'coral.browser.option.invalid',
    });
    expect((lowfiError as Error).message).toMatch(/@coral-viz\/browser\/iife/);

    let textError: unknown;
    try {
      await Coral.renderText(arch);
    } catch (err) {
      textError = err;
    }
    expect(textError).toMatchObject({
      name: 'CoralRenderError',
      code: 'coral.browser.render.failed',
    });
    expect((textError as Error).message).toMatch(/@coral-viz\/browser\/iife/);
  });
});

describe('ultra-light viewer artifact (./viewer)', () => {
  it('has zero imports, zero fetches, zero eval, zero fonts, and zero ELK/parser runtime', () => {
    expect(staticImportsOf(viewer)).toEqual([]);
    expect(dynamicImportsOf(viewer)).toEqual([]);
    for (const pattern of [
      /\bimport\s*\(/, /\beval\s*\(/, /\(0\s*,\s*eval\)/, /importScripts/, /\bfetch\s*\(/, /XMLHttpRequest/,
      /WebSocket/, /serviceWorker/, /sendBeacon/, /EventSource/, /new Worker\(/,
      /data:font\/woff2;base64,[A-Za-z0-9+/=]+/, /\$wnd\.goog/, /elkjs/,
    ]) {
      expect(viewer, String(pattern)).not.toMatch(pattern);
    }
    expect(viewer).not.toMatch(/(?<![.\w$])Function\s*\(/);
    expect(viewer).not.toContain('Did you mean ');
    for (const marker of [...FORBIDDEN_DID_YOU_MEAN_MARKERS, ...FORBIDDEN_PLAN_MARKERS]) {
      expect(viewer, `viewer: ${marker}`).not.toContain(marker);
    }
    for (const pattern of FORBIDDEN_DID_YOU_MEAN_PATTERNS) {
      expect(viewer, `viewer: ${String(pattern)}`).not.toMatch(pattern);
    }
    expect(viewer.startsWith('/*!')).toBe(true);
    expect(viewer.slice(0, 200)).toContain('@coral-viz/browser/viewer');
  });

  it('mounts valid SVG in nested ShadowRoot and refuses hostile markup through the built dist/coral-viewer.js', async () => {
    const builtViewer = await import(pathToFileURL(VIEWER).href) as typeof import('../src/viewer.js');
    const dom = new JSDOM('<!doctype html><div id="mount"></div>');
    const prevDocument = globalThis.document;
    const prevDOMParser = globalThis.DOMParser;
    const prevNode = globalThis.Node;
    try {
      Object.assign(globalThis, {
        document: dom.window.document,
        DOMParser: dom.window.DOMParser,
        Node: dom.window.Node,
      });
      const host = dom.window.document.querySelector('#mount')!;
      const validSvg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 50"><text x="5" y="25">Built Viewer</text></svg>';
      const handle = builtViewer.mountCoralViewer(host, { svg: validSvg, alt: 'Built smoke', zoom: true });
      const stageShadow = handle.shadowRoot.querySelector('.coral-stage')?.shadowRoot;
      expect(stageShadow?.querySelector('svg')?.getAttribute('aria-label')).toBe('Built smoke');
      handle.setZoom(1.5);
      expect(handle.getZoom()).toBe(1.5);
      handle.destroy();

      expect(() => builtViewer.mountCoralViewer(host, {
        svg: '<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>',
      })).toThrow(expect.objectContaining({ name: 'CoralRenderError', code: 'coral.browser.input.invalid' }));
    } finally {
      Object.assign(globalThis, { document: prevDocument, DOMParser: prevDOMParser, Node: prevNode });
      dom.window.close();
    }
  });
});

describe('package artifacts', () => {
  it('emits only expected bundles/chunks as JavaScript and self-contained declarations', () => {
    const jsFiles = globSync('**/*.js', { cwd: dist })
      .map((file) => file.replaceAll('\\', '/'))
      .sort();
    const topLevelJs = jsFiles.filter((file) => !file.includes('/'));
    expect(topLevelJs).toEqual([
      'coral-browser.iife.js',
      'coral-browser.js',
      'coral-browser.modern.iife.js',
      'coral-viewer.js',
    ]);
    const nestedJs = jsFiles.filter((file) => file.includes('/'));
    expect(nestedJs.length).toBeGreaterThanOrEqual(4);
    for (const file of nestedJs) expect(file.startsWith('chunks/'), file).toBe(true);

    const declarations = globSync('**/*.d.ts', { cwd: dist }).map((file) => file.replaceAll('\\', '/'));
    expect(declarations).toContain('index.d.ts');
    expect(declarations).toContain('viewer.d.ts');
    for (const file of declarations) {
      const text = readFileSync(resolve(dist, file), 'utf8');
      for (const [, specifier] of text.matchAll(/(?:from|import)\s*\(?\s*['"]([^'"]+)['"]/g)) {
        expect(specifier.startsWith('./') || specifier === '@graph-ir/core', `${file}: ${specifier}`).toBe(true);
      }
    }
  });

  it('declares a complete, publishable manifest', () => {
    const manifest = JSON.parse(readFileSync(resolve(packageRoot, 'package.json'), 'utf8'));
    expect(manifest).toMatchObject({
      name: '@coral-viz/browser', license: 'Apache-2.0', type: 'module', sideEffects: false,
      main: 'dist/coral-browser.js', types: 'dist/index.d.ts',
      exports: {
        '.': { types: './dist/index.d.ts', import: './dist/coral-browser.js' },
        './iife': './dist/coral-browser.iife.js',
        './iife-modern': './dist/coral-browser.modern.iife.js',
        './viewer': { types: './dist/viewer.d.ts', import: './dist/coral-viewer.js' },
      },
      unpkg: './dist/coral-browser.iife.js', jsdelivr: './dist/coral-browser.iife.js',
      dependencies: { '@graph-ir/core': '0.2.5' },
      devDependencies: { '@coral-viz/language': '0.2.24', '@coral-viz/render': '0.2.24' },
      publishConfig: { access: 'public' },
    });
    expect(manifest.repository.directory).toBe('packages/browser');
    expect(manifest.files).toEqual(expect.arrayContaining(['dist', 'README.md', 'LICENSE', 'THIRD_PARTY_NOTICES.md']));
    for (const file of ['README.md', 'LICENSE', 'THIRD_PARTY_NOTICES.md']) expect(existsSync(resolve(packageRoot, file)), file).toBe(true);
  });
});
