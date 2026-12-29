/**
 * Bundle @coral-viz/browser into:
 * - Split root ESM (`dist/coral-browser.js` + lazy `dist/chunks/*.js`)
 * - Full backward-compatible zero-fetch IIFE (`dist/coral-browser.iife.js`)
 * - Slim modern zero-fetch IIFE (`dist/coral-browser.modern.iife.js`, no Caveat/renderText)
 * - Ultra-light pre-rendered SVG viewer (`dist/coral-viewer.js`, zero ELK/language/render/fonts)
 *
 * Also emits deterministic per-bucket raw/gzip-9 attribution to
 * `build/bundle-attribution.json` and `build/bundled-packages.json`.
 *
 * Exact build-time rewrites keep the bundles within R-061:
 * - portable font faces the default render path cannot reach keep their
 *   metrics but carry a sentinel instead of font data (budget; render refuses
 *   SVG that references the sentinel);
 * - GraphIR 3 uses semantic validation; its unused schema compiler is stubbed.
 *   Successor validation uses an ahead-of-time compiled exact schema, keeping
 *   Core's structural, local and catalog verification without runtime codegen;
 * - @coral-viz/language's CLI/editor "Did you mean?" alias tables are stubbed
 *   with zero-overhead no-ops so browser bundles stay within headroom (browser
 *   `toCoralDiagnostic` already omits `.hint`, so public diagnostics are unchanged);
 * - ELK's GWT module stops creating `window.goog`, a global nothing reads.
 * Each rewrite fails the build if its target is not found exactly.
 */
import { mkdirSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, relative, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { gzipSync } from 'node:zlib';
import { createSuccessorBrowserBinding028 } from './successorBrowserBinding028.mjs';
import { build } from 'rolldown';

const packageRoot = resolve(import.meta.dirname, '..');
const repoRoot = resolve(packageRoot, '../..');
const distDirectory = resolve(packageRoot, 'dist');
const manifest = JSON.parse(readFileSync(resolve(packageRoot, 'package.json'), 'utf8'));
const UNAVAILABLE_FACE = 'coral-browser:unavailable-face';
const KEPT_FACES = new Set(['sans:400', 'sans:700']);
const ELK_GLOBAL = '$wnd.goog=$wnd.goog||{};$wnd.goog.global=$wnd.goog.global||$wnd;';

const renderDist = realpathSync(dirname(fileURLToPath(import.meta.resolve('@coral-viz/render'))));
const languageDist = realpathSync(dirname(fileURLToPath(import.meta.resolve('@coral-viz/language'))));
const didYouMeanModulePath = resolve(languageDist, 'didYouMean.js');
const didYouMeanMod = await import(pathToFileURL(didYouMeanModulePath).href);
const expectedDidYouMeanExports = ['formatDidYouMeanHint', 'levenshteinDistance', 'suggestCandidates'];
const actualDidYouMeanExports = Object.keys(didYouMeanMod).sort();
if (JSON.stringify(actualDidYouMeanExports) !== JSON.stringify(expectedDidYouMeanExports)) {
  throw new Error(
    `Unexpected exports in ${didYouMeanModulePath}: expected ${expectedDidYouMeanExports.join(', ')}; got ${actualDidYouMeanExports.join(', ')}.`,
  );
}
const fontModulePath = resolve(renderDist, 'text/generated-fonts.js');
const { GENERATED_FONT_ASSETS } = await import(pathToFileURL(fontModulePath).href);
const reducedFonts = Object.fromEntries(Object.entries(GENERATED_FONT_ASSETS).map(([id, { metrics, source, data400, data700 }]) => [id, {
  metrics,
  ...(KEPT_FACES.has(`${id}:400`) ? { source } : {}),
  data400: KEPT_FACES.has(`${id}:400`) ? data400 : UNAVAILABLE_FACE,
  data700: KEPT_FACES.has(`${id}:700`) ? data700 : UNAVAILABLE_FACE,
}]));
const generatedDirectory = resolve(packageRoot, 'build');
mkdirSync(generatedDirectory, { recursive: true });
const reducedFontModule = resolve(generatedDirectory, 'generated-fonts.js');
// The variable Inter font supplies both weights. Share its exact bytes rather
// than serializing duplicate literals beyond gzip's 32 KiB backreference window.
const fontData = new Map();
const fontReference = (data) => {
  if (!fontData.has(data)) fontData.set(data, `fontData${fontData.size}`);
  return fontData.get(data);
};
const sansMetrics = GENERATED_FONT_ASSETS.sans.metrics;
const packIntTable = (weightsObj, extractMap, scale, decimals, tuple) => {
  const weights = Object.keys(weightsObj);
  const keys = Object.keys(extractMap(weightsObj[weights[0]])).map(Number).sort((a, b) => a - b);
  let prev = 0;
  const keyDeltas = keys.map((k) => { const d = k - prev; prev = k; return d; });
  const tables = {};
  const overrides = {};
  for (const w of weights) {
    const map = extractMap(weightsObj[w]);
    const mapKeys = Object.keys(map).map(Number).sort((a, b) => a - b);
    if (mapKeys.length !== keys.length || mapKeys.some((k, i) => k !== keys[i])) {
      throw new Error(`Font metric table key mismatch for weight ${w}.`);
    }
    const vals = [];
    for (const k of keys) {
      const orig = map[String(k)];
      if (tuple) {
        const a = Math.round(orig[0] * scale);
        const b = Math.round(orig[1] * scale);
        if (Number((a / scale).toFixed(decimals)) !== orig[0] || Number((b / scale).toFixed(decimals)) !== orig[1]) {
          (overrides[w] ??= {})[String(k)] = orig;
        }
        vals.push(a, b);
      } else {
        const n = Math.round(orig * scale);
        if (Number((n / scale).toFixed(decimals)) !== orig) {
          (overrides[w] ??= {})[String(k)] = orig;
        }
        vals.push(n);
      }
    }
    tables[w] = vals;
  }
  return { keyDeltas, tables, overrides };
};
const packSans = packIntTable(sansMetrics, (w) => w.advances, 2048, 6, false);
const sansMeta = Object.fromEntries(Object.entries(sansMetrics).map(([w, m]) => [w, [m.unitsPerEm, m.ascent, m.descent, m.fallback]]));
const fontRecords = Object.entries(reducedFonts).map(([id, { data400, data700, source }]) => {
  return `${JSON.stringify(id)}:{metrics:sansMetrics,${source ? `source:${JSON.stringify(source)},` : ''}data400:${fontReference(data400)},data700:${fontReference(data700)}}`;
});
writeFileSync(reducedFontModule, `/** GENERATED by packages/browser/scripts/build.mjs: Inter 400/700; Caveat is bundled separately. */\n` +
  `const _unp=(d,t,o,s,f,tp)=>{const ks=[];let p=0;for(const x of d)ks.push(String(p+=x));const out={};for(const [w,vs] of Object.entries(t)){const m={};for(let i=0;i<ks.length;i++)m[ks[i]]=tp?[Number((vs[i*2]/s).toFixed(f)),Number((vs[i*2+1]/s).toFixed(f))]:Number((vs[i]/s).toFixed(f));if(o[w])Object.assign(m,o[w]);out[w]=m;}return out;};\n` +
  `const _sa=_unp(${JSON.stringify(packSans.keyDeltas)},${JSON.stringify(packSans.tables)},${JSON.stringify(packSans.overrides)},2048,6,false);\n` +
  `const sansMetrics=Object.fromEntries(Object.entries(${JSON.stringify(sansMeta)}).map(([w,[unitsPerEm,ascent,descent,fallback]])=>[w,{unitsPerEm,ascent,descent,fallback,advances:_sa[w]}]));\n` +
  [...fontData].map(([data, name]) => `const ${name}=${JSON.stringify(data)};`).join('\n') +
  `\nexport const GENERATED_FONT_ASSETS = {${fontRecords.join(',')}};\n`);

const caveatMetricsPath = resolve(renderDist, 'text/caveat-metrics028.js');
const caveatInkPath = resolve(renderDist, 'text/caveat-ink028.js');
const caveatDataPath = resolve(renderDist, 'text/caveat028.js');
const { CAVEAT_METRICS_028 } = await import(pathToFileURL(caveatMetricsPath).href);
const { CAVEAT_INK_028 } = await import(pathToFileURL(caveatInkPath).href);
const packCaveatMetrics = packIntTable(CAVEAT_METRICS_028, (w) => w.advances, 1000, 3, false);
const caveatMeta = Object.fromEntries(Object.entries(CAVEAT_METRICS_028).map(([w, m]) => [w, [m.unitsPerEm, m.ascent, m.descent, m.fallback]]));
const packCaveatInk = packIntTable(CAVEAT_INK_028, (w) => w, 1000, 3, true);
const packedCaveatMetricsModule = resolve(generatedDirectory, 'caveat-metrics028.js');
const packedCaveatInkModule = resolve(generatedDirectory, 'caveat-ink028.js');
const unpackHelper = `const _unp=(d,t,o,s,f,tp)=>{const ks=[];let p=0;for(const x of d)ks.push(String(p+=x));const out={};for(const [w,vs] of Object.entries(t)){const m={};for(let i=0;i<ks.length;i++)m[ks[i]]=tp?[Number((vs[i*2]/s).toFixed(f)),Number((vs[i*2+1]/s).toFixed(f))]:Number((vs[i]/s).toFixed(f));if(o[w])Object.assign(m,o[w]);out[w]=m;}return out;};\n`;
writeFileSync(packedCaveatMetricsModule, `/** GENERATED lossless browser packing of caveat-metrics028. */\n` +
  unpackHelper +
  `const _ca=_unp(${JSON.stringify(packCaveatMetrics.keyDeltas)},${JSON.stringify(packCaveatMetrics.tables)},${JSON.stringify(packCaveatMetrics.overrides)},1000,3,false);\n` +
  `export const CAVEAT_METRICS_028 = Object.fromEntries(Object.entries(${JSON.stringify(caveatMeta)}).map(([w,[unitsPerEm,ascent,descent,fallback]])=>[w,{unitsPerEm,ascent,descent,fallback,advances:_ca[w]}]));\n`);
writeFileSync(packedCaveatInkModule, `/** GENERATED lossless browser packing of caveat-ink028. */\n` +
  unpackHelper +
  `export const CAVEAT_INK_028 = _unp(${JSON.stringify(packCaveatInk.keyDeltas)},${JSON.stringify(packCaveatInk.tables)},${JSON.stringify(packCaveatInk.overrides)},1000,3,true);\n`);
// Verify exact lossless round-trip at build time.
const [{ GENERATED_FONT_ASSETS: rtSans }, { CAVEAT_METRICS_028: rtCm }, { CAVEAT_INK_028: rtCi }] = await Promise.all([
  import(pathToFileURL(reducedFontModule).href),
  import(pathToFileURL(packedCaveatMetricsModule).href),
  import(pathToFileURL(packedCaveatInkModule).href),
]);
if (JSON.stringify(rtSans.sans.metrics) !== JSON.stringify(sansMetrics)) throw new Error('Packed sans metrics diverged from source.');
if (JSON.stringify(rtCm) !== JSON.stringify(CAVEAT_METRICS_028)) throw new Error('Packed caveat metrics diverged from source.');
if (JSON.stringify(rtCi) !== JSON.stringify(CAVEAT_INK_028)) throw new Error('Packed caveat ink diverged from source.');

const successorBinding = createSuccessorBrowserBinding028(generatedDirectory);
const successorValidatorModule = successorBinding.validatorModule;

// Rolldown reports native ids; compare them with POSIX separators.
const posix = (id) => id?.replaceAll('\\', '/');
const stripQuery = (id) => id?.replace(/^(?:\/\/|\\\\)\?(?:\/|\\)/, '').replace(/[?#].*$/, '');
const normPath = (id) => {
  if (!id) return id;
  const p = stripQuery(posix(id));
  return process.platform === 'win32' ? p.toLowerCase() : p;
};
const AJV_STUB = '\0coral-browser:ajv-stub';
const SCHEMA_STUB = '\0coral-browser:schema-stub';
const DID_YOU_MEAN_STUB = '\0coral-browser:did-you-mean-stub';
const STATIC_CAVEAT_LOADER = '\0coral-browser:static-caveat-loader';
const MODERN_CAVEAT_LOADER = '\0coral-browser:modern-caveat-loader';
const STATIC_SPATIAL_LOADER = '\0coral-browser:static-spatial-loader';
const STATIC_RENDER_TEXT = '\0coral-browser:static-render-text';
const MODERN_RENDER_TEXT = '\0coral-browser:modern-render-text';
const EMPTY_CAVEAT_METRICS = '\0coral-browser:empty-caveat-metrics';
const EMPTY_CAVEAT_INK = '\0coral-browser:empty-caveat-ink';

const fontsModuleNorm = normPath(resolve(renderDist, 'text/fonts.js'));
const didYouMeanModuleNorm = normPath(didYouMeanModulePath);
const reducedFontModuleNorm = normPath(reducedFontModule);
const caveatRegistryPosix = posix(resolve(packageRoot, 'src/caveatRegistry.ts'));
const errorsModulePosix = posix(resolve(packageRoot, 'src/errors.ts'));
const svgLayoutModulePosix = posix(resolve(renderDist, 'svg/layout.js'));
const textRendererIndexPosix = posix(resolve(renderDist, 'textRenderer/index.js'));

const CAVEAT_SOURCE_RE = /\n\s*source:\s*\{\s*packageName:\s*'Caveat Latin variable'[\s\S]*?metricsSha256:\s*'generated-by-scripts\/generate-caveat-metrics028\.mjs',\s*\},/;
const SANS_SOURCE_RE = /source:\{"packageName":[^}]+\},/;
const CAVEAT_IMPORT_LINE = "import { CAVEAT_FONT_DATA_028 } from './caveat028.js';";
const CAVEAT_DATA_FIELDS = 'data400: CAVEAT_FONT_DATA_028, data700: CAVEAT_FONT_DATA_028,';

/**
 * Create the Rolldown rewrite plugin specialized for a build target:
 * - `'esm'`: split ESM with lazy Caveat, spatial layout, and renderText chunks
 * - `'iife'`: full backward-compatible monolithic IIFE (no dynamic import)
 * - `'iife-modern'`: slim monolithic IIFE omitting Caveat and renderText
 */
function createRewritesPlugin(mode) {
  let elkRewritten = false;
  let successorRewritten = false;
  let caveatSourceRewritten = false;
  let sansSourceRewritten = false;
  let caveatHookRewritten = mode === 'iife';

  return {
    name: `coral-browser-rewrites-${mode}`,
    resolveId(source, importer) {
      const imp = posix(importer);
      const impNorm = normPath(importer);
      // Unused migration exports compile old schemas at module initialization.
      if (['./skills/migrate.js', './skills/successor-migrate.js'].includes(source) &&
        imp?.endsWith('/@graph-ir/core/dist/index.js'))
        return { id: resolve(dirname(importer), source), moduleSideEffects: false };
      if (['fs', 'path'].includes(source) && imp?.endsWith('/@graph-ir/core/dist/testing/snapshot.js'))
        return { id: source, external: true, moduleSideEffects: false };
      if (source === 'ajv/dist/2020.js' && imp?.endsWith('/@graph-ir/core/dist/validation/ir-validator.js')) return AJV_STUB;
      if (source === '../schemas/graph-ir.schema.json' && imp?.endsWith('/@graph-ir/core/dist/validation/ir-validator.js')) return SCHEMA_STUB;
      if (source === './generated-fonts.js' && impNorm === fontsModuleNorm) return reducedFontModule;
      if (importer && !importer.startsWith('\0') && source.startsWith('.') &&
        normPath(resolve(dirname(posix(stripQuery(importer))), posix(stripQuery(source)))) === didYouMeanModuleNorm) {
        return { id: DID_YOU_MEAN_STUB, moduleSideEffects: false };
      }

      if (source === './caveat-metrics028.js' && imp?.includes('/packages/render/dist/text/')) {
        return mode === 'iife-modern' ? EMPTY_CAVEAT_METRICS : packedCaveatMetricsModule;
      }
      if (source === './caveat-ink028.js' && imp?.includes('/packages/render/dist/text/')) {
        return mode === 'iife-modern' ? EMPTY_CAVEAT_INK : packedCaveatInkModule;
      }

      // Target-specific lazy vs static boundaries inside packages/browser/src/
      if (imp?.includes('/packages/browser/src/')) {
        if (source === './caveatLoader.js') {
          if (mode === 'iife') return STATIC_CAVEAT_LOADER;
          if (mode === 'iife-modern') return MODERN_CAVEAT_LOADER;
        }
        if (source === './caveatPayload.js' && mode === 'esm') {
          return caveatDataPath;
        }
        if (source === './spatialLayoutLoader.js' && (mode === 'iife' || mode === 'iife-modern')) {
          return STATIC_SPATIAL_LOADER;
        }
        if (source === './renderText.js') {
          if (mode === 'iife') return STATIC_RENDER_TEXT;
          if (mode === 'iife-modern') return MODERN_RENDER_TEXT;
        }
        if (source === './renderTextImpl.js' && mode === 'esm') {
          return resolve(renderDist, 'textRenderer/index.js');
        }
      }

      // Internal @coral-viz/render and @coral-viz/language submodules have no
      // browser import side effects; tree-shake unreachable character/writer/ruleset modules.
      if (importer && source.startsWith('.') && (imp.includes('/packages/render/dist/') || imp.includes('/packages/language/dist/'))) {
        return { id: resolve(dirname(importer), source), moduleSideEffects: false };
      }
      return null;
    },
    load(id) {
      if (id === AJV_STUB) {
        return 'export default class Ajv2020 { compile() { const validate = () => { throw new Error("coral.browser.validation.unsupported: GraphIR 3 schema validation is unavailable in the semantic browser path"); }; validate.errors = null; return validate; } }';
      }
      if (id === SCHEMA_STUB) return 'export default {};';
      if (id === DID_YOU_MEAN_STUB) {
        return 'export function levenshteinDistance() { return 0; }\n' +
          'export function suggestCandidates() { return []; }\n' +
          'export function formatDidYouMeanHint() { return undefined; }\n';
      }
      if (id === STATIC_CAVEAT_LOADER) {
        return 'export const MODERN_BUILD_ONLY = false;\nexport async function ensureCaveatFontLoaded() {}\n';
      }
      if (id === MODERN_CAVEAT_LOADER) {
        return 'export const MODERN_BUILD_ONLY = true;\nexport async function ensureCaveatFontLoaded() {}\n';
      }
      if (id === STATIC_SPATIAL_LOADER) {
        return `import { layoutGraphForSvg } from ${JSON.stringify(svgLayoutModulePosix)};\nexport function layoutSpatialGraphForSvg(graph, options) { return layoutGraphForSvg(graph, options); }\n`;
      }
      if (id === STATIC_RENDER_TEXT) {
        return `export { renderText } from ${JSON.stringify(textRendererIndexPosix)};\n`;
      }
      if (id === MODERN_RENDER_TEXT) {
        return `import { CoralRenderError } from ${JSON.stringify(errorsModulePosix)};\n` +
          `export async function renderText() {\n` +
          `  throw new CoralRenderError('coral.browser.render.failed', ` +
          `'renderText() is not included in @coral-viz/browser/iife-modern. Use @coral-viz/browser/iife or @coral-viz/browser (ESM) for plain-text rendering.');\n` +
          `}\n`;
      }
      if (id === EMPTY_CAVEAT_METRICS) return 'export const CAVEAT_METRICS_028 = {};\n';
      if (id === EMPTY_CAVEAT_INK) return 'export const CAVEAT_INK_028 = {};\n';
      return null;
    },
    transform(code, id) {
      const successorCode = successorBinding.transform(code, id);
      if (successorCode !== null) {
        successorRewritten = true;
        return successorCode;
      }
      if (normPath(id) === reducedFontModuleNorm) {
        if (!SANS_SOURCE_RE.test(code)) throw new Error(`Expected Inter build-time provenance block in ${id}.`);
        sansSourceRewritten = true;
        return code.replace(SANS_SOURCE_RE, '');
      }
      if (normPath(id) === fontsModuleNorm) {
        if (!CAVEAT_SOURCE_RE.test(code)) throw new Error(`Expected Caveat build-time provenance block in ${id}.`);
        caveatSourceRewritten = true;
        let next = code.replace(CAVEAT_SOURCE_RE, '');
        if (mode === 'esm' || mode === 'iife-modern') {
          if (!next.includes(CAVEAT_IMPORT_LINE) || !next.includes(CAVEAT_DATA_FIELDS)) {
            throw new Error(`Expected Caveat import and fields in ${id} for mode ${mode}.`);
          }
          caveatHookRewritten = true;
          if (mode === 'esm') {
            next = next.replace(CAVEAT_IMPORT_LINE,
              `import { getCaveatFontData } from ${JSON.stringify(caveatRegistryPosix)};`);
            next = next.replace(CAVEAT_DATA_FIELDS,
              'get data400() { return getCaveatFontData(); }, get data700() { return getCaveatFontData(); },');
          } else {
            next = next.replace(CAVEAT_IMPORT_LINE, '');
            next = next.replace(CAVEAT_DATA_FIELDS,
              `data400: ${JSON.stringify(UNAVAILABLE_FACE)}, data700: ${JSON.stringify(UNAVAILABLE_FACE)},`);
          }
        }
        return next;
      }
      if (!posix(id).endsWith('/elkjs/lib/elk.bundled.js')) return null;
      elkRewritten = true;
      const count = code.split(ELK_GLOBAL).length - 1;
      if (count !== 1) throw new Error(`Expected the ELK window.goog statement once in ${id}; found ${count}.`);
      return code.replace(ELK_GLOBAL, '');
    },
    buildEnd(error) {
      if (error) return;
      const seen = new Set(this.getModuleIds());
      for (const required of [AJV_STUB, SCHEMA_STUB, DID_YOU_MEAN_STUB, reducedFontModule, successorValidatorModule]) {
        if (!seen.has(required)) throw new Error(`Build rewrite target was not used (${mode}): ${required}`);
      }
      if (!elkRewritten) throw new Error(`The ELK window.goog rewrite did not run (${mode}).`);
      if (!successorRewritten) throw new Error(`The successor standalone validator binding did not run (${mode}).`);
      if (!caveatSourceRewritten) throw new Error(`The Caveat build-time provenance rewrite did not run (${mode}).`);
      if (!sansSourceRewritten) throw new Error(`The Inter build-time provenance rewrite did not run (${mode}).`);
      if (!caveatHookRewritten) throw new Error(`The Caveat lazy/slim hook rewrite did not run (${mode}).`);
    },
  };
}

const fullBanner = `/*! ${manifest.name} ${manifest.version} | Apache-2.0 | bundles elkjs (EPL-2.0), canonicalize (Apache-2.0), @graph-ir/core, @noble/hashes, ajv runtime helpers, fast-deep-equal and libavoided-js (MIT), Inter and Caveat (OFL-1.1); see THIRD_PARTY_NOTICES.md */`;
const modernBanner = `/*! ${manifest.name} ${manifest.version} (modern) | Apache-2.0 | bundles elkjs (EPL-2.0), canonicalize (Apache-2.0), @graph-ir/core, @noble/hashes, ajv runtime helpers, fast-deep-equal and libavoided-js (MIT), Inter (OFL-1.1); see THIRD_PARTY_NOTICES.md */`;
const viewerBanner = `/*! ${manifest.name}/viewer ${manifest.version} | Apache-2.0 | pre-rendered Coral SVG viewer; zero runtime dependencies */`;

function wrapIife(esmCode, banner, label) {
  const trimmed = esmCode.trimEnd();
  const exportClause = /export\{([^{}]*)\};?$/.exec(trimmed);
  if (!exportClause || trimmed.slice(0, exportClause.index).includes('export{') || /\bimport\s*[{*\w]/.test(trimmed.slice(0, 200))) {
    throw new Error(`The ${label} bundle must end in exactly one export clause and import nothing.`);
  }
  const members = exportClause[1].split(',').map((entry) => {
    const [local, exported = local] = entry.split(/\s+as\s+/);
    return `${exported}:${local}`;
  });
  const body = trimmed.slice(0, exportClause.index);
  return `${banner}\nvar Coral=(function(){"use strict";${body}return Object.freeze({${members.join(',')}})})();\n`;
}

const gzip9 = (text) => gzipSync(text, { level: 9 }).length;

const FORBIDDEN_BUNDLED_MODULE_PATTERNS = [
  { label: '@coral-viz/language plan module', pattern: /(?:^|\/)language\/dist\/plan(?:\/|\.js$)/i },
  { label: '@coral-viz/language didYouMean module', pattern: /(?:^|\/)didYouMean\.js$/i },
];

function assertNoForbiddenBundledModules(targetLabel, chunks) {
  for (const chunk of chunks) {
    for (const [id, mod] of Object.entries(chunk.modules ?? {})) {
      if (!mod.renderedLength) continue;
      const normalized = stripQuery(posix(id));
      for (const { label, pattern } of FORBIDDEN_BUNDLED_MODULE_PATTERNS) {
        if (pattern.test(normalized)) {
          throw new Error(`Forbidden ${label} bundled in ${targetLabel} (${chunk.fileName}): ${normalized}`);
        }
      }
    }
  }
}

const BUCKET_NAMES = [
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
];

function classifyModuleBucket(id) {
  const p = posix(id);
  if (p.includes('/node_modules/elkjs/')) return 'elkjs';
  if (p.includes('/node_modules/libavoided-js/')) return 'libavoided-js';
  if (p.includes('/text/caveat028.js') || p.includes('/caveat-metrics028.js') || p.includes('/caveat-ink028.js')) return 'caveat-woff2';
  if (p.includes('/generated-fonts.js') || p.includes('/packages/render/dist/text/')) return 'inter-woff2';
  if (p.includes('/packages/render/dist/textRenderer/') || p.includes('/characterEndpoint') || p.includes('/characterGlyphRoles')) return 'textRenderer';
  if (p.includes('/packages/render/dist/layout/') || p.includes('/packages/render/dist/svg/layout.js')) return 'layout';
  if (p.includes('/packages/render/dist/artwork/') || p.includes('/graphIrDocumentSymbols') || p.includes('/node_modules/saxes/')) return 'artwork';
  if (p.includes('/packages/render/dist/parrotfish') || p.includes('/visualStyle028') || p.includes('/drawingPrimitives')
    || p.includes('/bpmnEventVisual') || p.includes('/bpmnGatewayVisual') || p.includes('/stateVisual')) return 'parrotfish-visual';
  if (p.includes('/packages/render/dist/notations/') || p.includes('/packages/render/dist/symbols/')
    || p.includes('/packages/render/dist/shapes/') || p.includes('/packages/render/dist/glyphs/')
    || p.includes('/catalogLookup') || p.includes('/documentCatalog') || p.includes('/stencil')
    || p.includes('/userSymbol') || p.includes('/containerGeometry') || p.includes('/portAttachment')
    || p.includes('/semanticLayoutPorts') || p.includes('/semanticPorts') || p.includes('/portReferences')
    || p.includes('/conformance') || p.includes('/interpretation') || p.includes('/graphPortReferences')
    || p.includes('/graphConformance') || p.includes('/graphNotation')) return 'notations-symbols';
  if (p.includes('/packages/render/dist/svg/') || p.includes('/packages/render/dist/html/')
    || p.includes('/packages/render/dist/sequence') || p.includes('/packages/render/dist/scene')
    || p.includes('/packages/render/dist/renderScene') || p.includes('/packages/render/dist/successor')
    || p.includes('/packages/render/dist/installedDocument') || p.includes('/packages/render/dist/source')
    || p.includes('/packages/render/dist/')) return 'svg-serialize';
  if (p.includes('/packages/language/dist/')) return 'language';
  if (p.includes('/node_modules/@graph-ir/core/') || p.includes('/node_modules/@noble/hashes/')
    || p.includes('/node_modules/ajv/') || p.includes('/node_modules/canonicalize/')
    || p.includes('/node_modules/fast-deep-equal/') || p.includes('successor-schema-validator')
    || p === AJV_STUB || p === SCHEMA_STUB) return 'graphir-core-validator';
  if (p.includes('/packages/browser/src/') || p.startsWith('\0coral-browser:') || p.startsWith('\0rolldown/')) return 'browser-src';
  throw new Error(`Unclassified module in bundle attribution: ${p}`);
}

// 1. Build split root ESM (`dist/coral-browser.js` + `dist/chunks/*.js`)
const esmBuild = await build({
  cwd: packageRoot,
  input: resolve(packageRoot, 'src/index.ts'),
  platform: 'browser',
  plugins: [createRewritesPlugin('esm')],
  logLevel: 'warn',
  output: {
    dir: distDirectory,
    entryFileNames: 'coral-browser.js',
    chunkFileNames: 'chunks/[name]-[hash].js',
    format: 'esm',
    minify: true,
    codeSplitting: true,
    sourcemap: false,
    banner: fullBanner,
  },
});

const esmChunks = esmBuild.output.filter((item) => item.type === 'chunk');
assertNoForbiddenBundledModules('esm', esmChunks);
const emittedChunkFiles = new Set(esmChunks.map((chunk) => chunk.fileName));
for (const chunk of esmChunks) {
  for (const imp of [...chunk.imports, ...chunk.dynamicImports]) {
    if (!emittedChunkFiles.has(imp)) {
      throw new Error(`ESM bundle ${chunk.fileName} has external import: ${imp}`);
    }
  }
}

// 2. Build full backward-compatible monolithic IIFE (`dist/coral-browser.iife.js`)
const iifeBuild = await build({
  cwd: packageRoot,
  input: resolve(packageRoot, 'src/index.ts'),
  platform: 'browser',
  plugins: [createRewritesPlugin('iife')],
  logLevel: 'warn',
  write: false,
  output: { format: 'esm', minify: true, codeSplitting: false, sourcemap: false },
});
const iifeChunks = iifeBuild.output.filter((item) => item.type === 'chunk');
if (iifeChunks.length !== 1) throw new Error(`Expected 1 full IIFE chunk; got ${iifeChunks.length}`);
assertNoForbiddenBundledModules('iife', iifeChunks);
const iifeImports = [...iifeChunks[0].imports, ...iifeChunks[0].dynamicImports];
if (iifeImports.length) throw new Error(`Full IIFE bundle has external imports: ${iifeImports.join(', ')}`);

const runtimePackages = new Set();
const renderedModules = new Set();
const bucketEntries = new Map(BUCKET_NAMES.map((name) => [name, []]));
for (const [id, mod] of Object.entries(iifeChunks[0].modules)) {
  if (!mod.renderedLength) continue;
  const normalized = posix(id);
  renderedModules.add(normalized);
  const match = [...normalized.matchAll(/\/node_modules\/((?:@[^/]+\/)?[^/]+)\//g)].at(-1);
  if (match && !match[1].startsWith('@coral-viz/')) runtimePackages.add(match[1]);
  const bucket = classifyModuleBucket(normalized);
  const relKey = normalized.startsWith('\0') ? normalized : posix(relative(repoRoot, id));
  bucketEntries.get(bucket).push({ key: relKey, code: mod.code ?? '' });
}
for (const id of [successorBinding.coreModule, successorValidatorModule]) {
  if (!renderedModules.has(posix(id))) throw new Error(`Required successor validation was not emitted: ${id}`);
}
writeFileSync(resolve(generatedDirectory, 'bundled-packages.json'), `${JSON.stringify([...runtimePackages].sort(), null, 2)}\n`);

const fullIifeText = wrapIife(iifeChunks[0].code, fullBanner, 'full IIFE');
writeFileSync(resolve(distDirectory, 'coral-browser.iife.js'), fullIifeText);

// 3. Build slim modern monolithic IIFE (`dist/coral-browser.modern.iife.js`)
const modernBuild = await build({
  cwd: packageRoot,
  input: resolve(packageRoot, 'src/index.ts'),
  platform: 'browser',
  plugins: [createRewritesPlugin('iife-modern')],
  logLevel: 'warn',
  write: false,
  output: { format: 'esm', minify: true, codeSplitting: false, sourcemap: false },
});
const modernChunks = modernBuild.output.filter((item) => item.type === 'chunk');
if (modernChunks.length !== 1) throw new Error(`Expected 1 modern IIFE chunk; got ${modernChunks.length}`);
assertNoForbiddenBundledModules('iife-modern', modernChunks);
const modernImports = [...modernChunks[0].imports, ...modernChunks[0].dynamicImports];
if (modernImports.length) throw new Error(`Modern IIFE bundle has external imports: ${modernImports.join(', ')}`);
const modernIifeText = wrapIife(modernChunks[0].code, modernBanner, 'modern IIFE');
writeFileSync(resolve(distDirectory, 'coral-browser.modern.iife.js'), modernIifeText);

// 4. Build ultra-light pre-rendered SVG viewer (`dist/coral-viewer.js`)
const viewerFile = resolve(distDirectory, 'coral-viewer.js');
const viewerBuild = await build({
  cwd: packageRoot,
  input: resolve(packageRoot, 'src/viewer.ts'),
  platform: 'browser',
  logLevel: 'warn',
  output: {
    file: viewerFile,
    format: 'esm',
    minify: true,
    codeSplitting: false,
    sourcemap: false,
    banner: viewerBanner,
  },
});
const viewerChunks = viewerBuild.output.filter((item) => item.type === 'chunk');
if (viewerChunks.length !== 1) throw new Error(`Expected 1 viewer chunk; got ${viewerChunks.length}`);
assertNoForbiddenBundledModules('viewer', viewerChunks);
const viewerImports = [...viewerChunks[0].imports, ...viewerChunks[0].dynamicImports];
if (viewerImports.length) throw new Error(`Viewer bundle has external imports: ${viewerImports.join(', ')}`);

// 5. Emit deterministic per-bucket attribution + exact dist bundle/chunk sizes
const cmp = (a, b) => (a < b ? -1 : a > b ? 1 : 0);
const bundlesReport = {};
const recordBundle = (fileName, text) => {
  bundlesReport[fileName] = {
    rawBytes: Buffer.byteLength(text, 'utf8'),
    gzip9Bytes: gzip9(text),
  };
};
for (const chunk of [...esmChunks].sort((a, b) => cmp(a.fileName, b.fileName))) {
  const content = readFileSync(resolve(distDirectory, chunk.fileName), 'utf8');
  recordBundle(chunk.fileName, content);
}
recordBundle('coral-browser.iife.js', fullIifeText);
recordBundle('coral-browser.modern.iife.js', modernIifeText);
recordBundle('coral-viewer.js', readFileSync(viewerFile, 'utf8'));

const esmChunksReport = {};
for (const chunk of [...esmChunks].sort((a, b) => cmp(a.fileName, b.fileName))) {
  const content = readFileSync(resolve(distDirectory, chunk.fileName), 'utf8');
  esmChunksReport[chunk.fileName] = {
    isEntry: chunk.isEntry,
    rawBytes: Buffer.byteLength(content, 'utf8'),
    gzip9Bytes: gzip9(content),
    imports: [...chunk.imports].sort(cmp),
    dynamicImports: [...chunk.dynamicImports].sort(cmp),
  };
}

const bucketRawTotals = new Map();
let totalPreMinifyRawBytes = 0;
for (const bucketName of BUCKET_NAMES) {
  const items = bucketEntries.get(bucketName).sort((a, b) => cmp(a.key, b.key));
  const joined = items.map((item) => item.code).join('\n');
  const raw = Buffer.byteLength(joined, 'utf8');
  bucketRawTotals.set(bucketName, { items, joined, raw });
  totalPreMinifyRawBytes += raw;
}

const bucketsReport = {};
for (const bucketName of BUCKET_NAMES) {
  const { items, joined, raw } = bucketRawTotals.get(bucketName);
  bucketsReport[bucketName] = {
    preMinifyRawBytes: raw,
    preMinifyGzip9Bytes: joined.length ? gzip9(joined) : 0,
    shareOfTotalPreMinifyRaw: totalPreMinifyRawBytes > 0
      ? Number((raw / totalPreMinifyRawBytes).toFixed(4))
      : 0,
    moduleCount: items.length,
  };
}

const attribution = {
  schemaVersion: 1,
  packageVersion: manifest.version,
  bucketMeasurement: 'pre-minify rendered module code from full IIFE graph',
  bundles: Object.fromEntries(Object.entries(bundlesReport).sort(([a], [b]) => cmp(a, b))),
  esmChunks: esmChunksReport,
  buckets: bucketsReport,
};
writeFileSync(resolve(generatedDirectory, 'bundle-attribution.json'), `${JSON.stringify(attribution, null, 2)}\n`);

// 6. Declarations: ship self-contained text contract and prune internal loader .d.ts files
const browserIndex = resolve(distDirectory, 'index.d.ts');
if (!readFileSync(browserIndex, 'utf8').includes("from './renderText.js'")) {
  throw new Error('Expected dist/index.d.ts to re-export renderText from ./renderText.js.');
}
const textContract = readFileSync(resolve(renderDist, 'textRenderer/publicTypes.d.ts'), 'utf8');
const textDeclaration = readFileSync(resolve(renderDist, 'textRenderer/index.d.ts'), 'utf8')
  .split('\n').find(line => line.startsWith('export declare function renderText('));
if (!textDeclaration) throw new Error('Missing public renderText declaration.');
writeFileSync(resolve(distDirectory, 'renderText.d.ts'),
  textContract.replace(/\/\/# sourceMappingURL=.*$/m, '') + textDeclaration + '\n');

for (const internalDecl of [
  'caveatLoader.d.ts',
  'caveatPayload.d.ts',
  'caveatRegistry.d.ts',
  'renderTextImpl.d.ts',
  'spatialLayoutLoader.d.ts',
]) {
  rmSync(resolve(distDirectory, internalDecl), { force: true });
}
