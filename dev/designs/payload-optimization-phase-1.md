# Payload Optimization — Phase 1: Decoupling, Deduplication, and App-Level Splitting

Status: proposed design (Phase 1 of the
[payload optimization design note](payload-optimization-design-note.md))

## Scope and objectives

Phase 1 eliminates accidental main-thread bundling, byte-for-byte variable-font
duplication, and eager PWA precaching of optional speech-to-text assets without
breaking any existing 0.2.x public package contract.

Measured baseline (`main`, `packages/diagram-editor/dist/assets/`):

| Asset | Current raw | Current gzip | Phase 1 target gzip |
| --- | ---: | ---: | ---: |
| `index-*.js` (main thread) | 2,598 KB | 973 KB | <= 400 KB |
| `layout.worker-*.js` | 1,404 KB | 428 KB | <= 430 KB (unchanged) |
| PWA initial shell precache | ~27.5 MB | ~7.1 MB | <= 1.0 MB |
| `@coral-viz/render` JS (no ELK) | 640 KB | 385 KB | <= 250 KB |

## Non-goals

- Removing base64 WOFF2 font data from `@coral-viz/render`'s default export
  (deferred to [Phase 2](payload-optimization-phase-2.md)).
- Breaking any 0.2.4 published export or type signature checked by
  [public-api-compatibility.md](public-api-compatibility.md).
- Introducing a read-only embed viewer (deferred to
  [Phase 3](payload-optimization-phase-3.md)).

## Architectural changes

### 1. Remove ELK from the editor main thread (-428 KB gzip)

Three static import chains currently pull `elkjs/lib/elk.bundled.js` (~1.4 MB
raw / ~428 KB gzip) into `index-*.js` even though `layout.worker.ts` already
runs ELK in a dedicated Web Worker:

1. **Worker fallback in `packages/diagram-editor/src/layoutWorkerClient.ts`**:
   - Currently imports `computeElkLayout` statically from
     `@coral-viz/render/layout` solely for the rare Worker-unavailable
     `fallback()` path.
   - Move `LayoutExecutionError` into a pure-TS module
     (`packages/render/src/layout/errors.ts`) re-exported from both
     `@coral-viz/render/layout` and `@coral-viz/render/layout/spatial`.
   - Change `fallback()` to dynamically import ELK only when worker creation
     throws:

   ```ts
   const { computeElkLayout } = await import('@coral-viz/render/layout');
   ```

2. **Spatial resolver in `packages/render/src/layout/spatial.ts`**:
   - Currently statically imports `computeElkLayout` from `./engine.ts`, so
     `packages/diagram-editor/src/hooks/diagramUtils.ts` pulls ELK onto the
     main thread when importing `resolveSpatialLayout`.
   - Extend `SpatialLayoutRequest` in `packages/render/src/layout/types.ts`
     with an optional additive callback:

   ```ts
   export type LayoutRunner = (
     request: LayoutRequest,
     options?: { signal?: AbortSignal },
   ) => Promise<LayoutResult>;

   export interface SpatialLayoutRequest {
     // existing required/optional fields unchanged
     runLayout?: LayoutRunner;
   }
   ```

   - In `resolveSpatialLayout`, invoke `request.runLayout` when supplied. When
     omitted (Node, MCP, or direct callers), lazily load `./engine.js` via
     `await import('./engine.js')` (cached in a module-level promise).
   - Add an additive subpath export `./layout/spatial` in
     `packages/render/package.json` pointing to `dist/layout/spatial-entry.js`,
     exporting `resolveSpatialLayout`, `canPublishResolvedLayout`,
     `SpatialLayoutError`, `LayoutExecutionError`, `normalizeLayoutOptions`,
     and pure-TS layout types with zero static `elkjs` import.
   - Update `packages/diagram-editor/src/hooks/diagramUtils.ts` to import from
     `@coral-viz/render/layout/spatial` and pass `runLayout: runEditorLayout`.

3. **Top-level ELK instantiation in `packages/viz/src/layout/elk.ts`**:
   - Currently executes `const elk = getElkLayoutEngine()` at module top level.
     Because `packages/viz/src/index.ts` re-exports `./layout/index.js`, any
     import from `@coral-viz/viz` executes that side effect and prevents
     tree-shaking.
   - Replace the eager constant with a lazy singleton:

   ```ts
   let cachedElk: import('elkjs').ELK | undefined;

   export function getElk(): import('elkjs').ELK {
     if (!cachedElk) {
       cachedElk = getElkLayoutEngine() as unknown as import('elkjs').ELK;
     }
     return cachedElk;
   }
   ```

   - Update `packages/viz/src/layout/elk.ts` internal callers to call `getElk()`
     rather than reading a top-level constant.

### 2. Deduplicate embedded variable fonts (-137 KB gzip)

In `packages/render/src/text/generated-fonts.ts`, three of the four bundled
families (`sans` / Inter, `serif` / Source Serif 4, `mono` / JetBrains Mono)
use variable WOFF2 binaries where `data400 === data700`. Serializing both keys
inline duplicates 181.7 KB raw (~137 KB gzip) byte-for-byte.

- Update `scripts/generate-font-assets.py` to deduplicate identical data URIs
  by SHA-256 into top-level `const` bindings (for example `const FONT_DATA_0 =
  "data:font/woff2;base64,...";`) and reference the shared binding from both
  `data400` and `data700`.
- Keep the exported `GeneratedFontAsset`, `GENERATED_FONT_ASSETS`, and
  `PORTABLE_FONTS` runtime shapes identical so no consumer or API check breaks.
- Update `embeddedFontCssFor()` in `packages/render/src/text/fonts.ts` to
  deduplicate by `(font.cssFamily, dataUri)`: when both weight 400 and weight
  700 resolve to the same variable-font data URI, emit a single `@font-face`
  rule with `font-weight:400 700` instead of embedding the 63 KB base64 payload
  twice into exported SVG/HTML files.

### 3. Split PWA precache from optional Whisper assets (-5.7 MB gzip install)

`scripts/pwa-build.mjs` currently injects every file in
`packages/diagram-editor/dist` into `self.__WB_MANIFEST`, forcing every PWA
install to fetch `ort-wasm-simd-threaded.asyncify-*.wasm` (23.0 MB raw /
5.57 MB gzip) and `transformers.web-*.js` (504 KB raw / 143 KB gzip).

This conflicts with the cache ownership boundary in `dev/ARCHITECTURE.md` and
[pwa-lifecycle.md](pwa-lifecycle.md), which state that Whisper never shares the
`coral-shell-` cache namespace.

- Partition `collectShellFiles()` in `scripts/pwa-build.mjs` into:
  - `shellFiles`: all files precached in `coral-shell-<version>-<commit>`
    (HTML, manifest, icons, core JS/CSS chunks, `layout.worker-*.js`).
  - `optionalRuntimeFiles`: Whisper-only assets matching `ort-wasm-*.wasm`,
    `transformers.web-*.js`, and `whisper.worker-*.js`.
- Update `REQUIRED` assertions in `scripts/pwa-build.mjs` so `shellFiles`
  requires `html`, `manifest`, `icon`, `javascript`, `stylesheet`, and `worker`,
  while `optionalRuntimeFiles` separately asserts the Whisper worker,
  transformers chunk, and ONNX WASM are present in `dist/`.
- Keep `scripts/static-delivery.mjs` hashing **all** emitted files (both shell
  and optional runtime assets) into the non-circular static integrity manifest.
- Keep `packages/diagram-editor/pwa/sw.js` closed-fetch semantics unchanged:
  optional Whisper files are not in `PRECACHE_SET` and pass through to the
  network (or Whisper's own runtime cache when Whisper is enabled), never
  entering `coral-shell-`.

### 4. App-level code splitting in `diagram-editor` (-50 to -80 KB gzip)

Introduce `React.lazy` and dynamic `import()` boundaries for non-startup UI and
capabilities:

| Feature / surface | Current static import | Phase 1 lazy boundary |
| --- | --- | --- |
| Modal dialogs (`AuthoringDialog`, `PreferencesDialog`, `CommandPalette`, `GuidanceDialogs`) | `AppView.tsx` | `React.lazy` rendered inside `<Suspense fallback={null}>` only when open |
| AI generation & spatial LLM pipeline (`src/llm/*`) | `useLlmChat.ts` | Dynamic `import()` when the AI dialog opens or a generation request runs |
| Non-Coral format importers (Mermaid, DOT, PlantUML) | `parsers.ts` / `@coral-viz/language` | Dynamic `import('@coral-viz/language/formats')` on format switch or file import |
| Speech backends (`webSpeechBackend.ts`, `whisperBackend.ts`) | `useSpeechRecognition.ts` | Dynamic `import()` when voice input is activated |
| SVG/HTML export (`renderSvg`, `renderHtml`) | `useEditorController.ts` | Dynamic `import('@coral-viz/render')` when an export action is triggered |

### 5. Declare tree-shaking purity (`sideEffects`)

- Audit module top-level code in `packages/language/src`,
  `packages/render/src`, and `packages/viz/src` to confirm no remaining
  import-time side effects (CSS imports excluded).
- Add `"sideEffects": false` to `packages/language/package.json` and
  `packages/render/package.json`.
- Add `"sideEffects": ["*.css"]` to `packages/viz/package.json`.

## Edge cases and failure handling

- **Lazy chunk fetch failure (offline or stale deployment)**: Wrap lazy
  dialogs and async feature loaders in explicit error handling that surfaces a
  non-destructive banner/toast and preserves current diagram state. During a
  PWA update transition, `sw.js` continues resolving hashed chunks across
  retained `coral-shell-` caches so open tabs are not stranded.
- **Worker-unavailable environments**: When `new Worker(...)` throws (for
  example under restrictive test harnesses or CSP), `layoutWorkerClient.ts`
  dynamically imports `@coral-viz/render/layout`, runs the bounded <= 100-node
  main-thread fallback, and emits the existing `layout.worker.fallback`
  diagnostic.
- **Offline Whisper invocation**: If a user toggles local Whisper while offline
  before Whisper assets have been downloaded, `whisperBackend.ts` reports the
  existing online-required status message without corrupting `coral-shell-`.

## File-by-file change inventory

| File | Change summary |
| --- | --- |
| `packages/render/src/layout/errors.ts` | New pure-TS module for `LayoutExecutionError` |
| `packages/render/src/layout/types.ts` | Add `LayoutRunner` and optional `runLayout` on `SpatialLayoutRequest` |
| `packages/render/src/layout/spatial.ts` | Use `request.runLayout` when provided; lazy-import `./engine.js` otherwise |
| `packages/render/src/layout/spatial-entry.ts` | New ELK-free entrypoint for `./layout/spatial` |
| `packages/render/package.json` | Add `./layout/spatial` export and `"sideEffects": false` |
| `scripts/generate-font-assets.py` | Emit deduplicated top-level base64 constants for variable fonts |
| `packages/render/src/text/generated-fonts.ts` | Regenerated deduplicated output (-181.7 KB raw / -137 KB gzip) |
| `packages/render/src/text/fonts.ts` | Deduplicate variable-font `@font-face` rules in `embeddedFontCssFor()` |
| `packages/viz/src/layout/elk.ts` | Lazy-initialize ELK singleton inside `getElk()` |
| `packages/viz/package.json` | Add `"sideEffects": ["*.css"]` |
| `packages/language/package.json` | Add `"sideEffects": false` |
| `packages/diagram-editor/src/layoutWorkerClient.ts` | Dynamic `import('@coral-viz/render/layout')` in `fallback()` |
| `packages/diagram-editor/src/hooks/diagramUtils.ts` | Import from `@coral-viz/render/layout/spatial`; pass `runLayout: runEditorLayout` |
| `packages/diagram-editor/src/AppView.tsx` | `React.lazy` boundaries for modal dialogs |
| `packages/diagram-editor/src/hooks/useLlmChat.ts` | Dynamic `import()` for LLM pipeline modules |
| `packages/diagram-editor/src/hooks/useSpeechRecognition.ts` | Dynamic `import()` for speech backends |
| `packages/diagram-editor/src/useEditorController.ts` | Dynamic `import()` for export and non-Coral format importers |
| `scripts/pwa-build.mjs` | Exclude optional Whisper runtime files from `self.__WB_MANIFEST`; validate separately |
| `scripts/pwa-build.test.mjs`, `scripts/pwa-worker.test.mjs` | Update precache assertions for core shell vs optional Whisper runtime |

## Verification and acceptance criteria

1. **Bundle budget gate**: Automated build check asserts:
   - `index-*.js` <= 400 KB gzip and contains no `org.eclipse.elk` or
     `elk.bundled` symbol.
   - `sw.js` precache manifest (`self.__WB_MANIFEST`) contains no `ort-wasm` or
     `transformers.web` entry.
   - `packages/render/dist/text/generated-fonts.js` contains at most 5 unique
     `data:font/woff2;base64,` literals (1 each for `sans`, `serif`, `mono`; 2
     for `handwritten`).
2. **Compatibility gate**: `npm run api-compat` and `npm run smoke:consumer`
   pass against the published 0.2.4 baseline under Node 24.19.0.
3. **Functional and offline gates**: `npm run verify`, `npm run test:e2e`, and
   `npm run test:static:integration` pass, including offline reload of the core
   editor, on-demand loading of dialogs/AI/importers/export, and bounded
   worker-fallback layout tests.

## Rollback and risk mitigation

- Every Phase 1 change is internal or strictly additive (`runLayout`,
  `./layout/spatial`). Reverting any lazy boundary in `diagram-editor` is a
  single-file import change with no persisted data or schema impact.
- Variable-font deduplication keeps the exact same font binaries, SHA-256
  digests, and advance tables as `scripts/font-assets.json`.
