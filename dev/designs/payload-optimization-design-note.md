# Payload Optimization Design Note

Status: proposed design note governing the three-phase rendering payload
optimization program:

- [Phase 1: Decoupling, Deduplication, and App-Level
  Splitting](payload-optimization-phase-1.md)
- [Phase 2: Tiered Core, Externalized Fonts, and Lazy Feature
  Packs](payload-optimization-phase-2.md)
- [Phase 3: Ultra-Light Read-Only Embed
  Viewer](payload-optimization-phase-3.md)

## Decision and overall approach

Coral adopts a **Tiered Core + Lazy Feature Packs** architecture executed across
two phases (Phases 1 and 2), layered with an **Ultra-Light Read-Only Embed
Viewer** in Phase 3 for documentation sites, blogs, dashboards, and third-party
embeds.

```text
Phase 1 (Zero-break cleanup & app splitting)
  -> Remove ELK from editor main thread (-428 KB gz),
     deduplicate variable WOFF2 strings (-137 KB gz),
     exclude Whisper WASM/transformers from PWA shell precache (-5.7 MB gz),
     lazy-load dialogs/LLM/importers/speech/export, declare sideEffects
       |
       v
Phase 2 (Tiered core & lazy feature packs)
  -> Split font metrics (5.8 KB gz) from native .woff2 binaries,
     add granular @coral-viz/render subpaths (./core, ./fonts/*,
     ./notations/*, ./symbols/*, ./layout/elk),
     introduce extensible lazy notation/symbol registry,
     lazy-load libavoided-js, align two-tier PWA cache
       |
       v
Phase 3 (Read-only embed layer)
  -> Pre-laid-out CoralEmbedPayload (Mode A SVG / Mode B IR) +
     zero-framework <= 15–30 KB gz viewer (./viewer, ./viewer-ir, ./embed)
     with progressive lazy upgrade to the full interactive editor
```

## Measured baseline and target trajectory

Measured against `main` (`packages/render/dist` and
`packages/diagram-editor/dist/assets/`):

| Surface | Baseline raw | Baseline gzip | After Phase 1 | After Phase 2 | After Phase 3 |
| --- | ---: | ---: | ---: | ---: | ---: |
| `diagram-editor` `index-*.js` | 2,598 KB | 973 KB | <= 400 KB | <= 240 KB | <= 240 KB |
| `diagram-editor` `layout.worker-*.js` | 1,404 KB | 428 KB | <= 430 KB | <= 430 KB | <= 430 KB |
| `diagram-editor` PWA shell precache | ~27.5 MB | ~7,100 KB | <= 1,000 KB | <= 650 KB | <= 650 KB |
| `@coral-viz/render` headless core | 640 KB | 385 KB | <= 250 KB | <= 30 KB | <= 30 KB |
| Read-only embed (`./viewer` / `./viewer-ir`) | N/A | N/A | N/A | N/A | <= 15 / 30 KB |

Why the current payload is oversized:

1. **Main-thread ELK duplication (~428 KB gzip)**: Static imports in
   `packages/diagram-editor/src/layoutWorkerClient.ts`,
   `packages/render/src/layout/spatial.ts`, and top-level
   `getElkLayoutEngine()` in `packages/viz/src/layout/elk.ts` pull
   `elkjs/lib/elk.bundled.js` into `index-*.js` alongside `layout.worker.js`.
2. **Inlined and duplicated WOFF2 fonts (~311 KB gzip)**:
   `packages/render/src/text/generated-fonts.ts` inlines all 4 families x 2
   weights as base64 strings—including 181.7 KB raw (~137 KB gzip) of
   byte-for-byte duplicate variable fonts (`data400 === data700` for `sans`,
   `serif`, and `mono`)—plus `legacy-inter.js` (23.4 KB gzip), whereas all four
   glyph metric tables combined are only **21.7 KB raw / 5.8 KB gzip**.
3. **Optional Whisper WASM in PWA precache (~5.7 MB gzip)**:
   `scripts/pwa-build.mjs` injects every file in `dist/` into
   `self.__WB_MANIFEST`, forcing `ort-wasm-simd-threaded.asyncify-*.wasm`
   (23.0 MB raw) and `transformers.web-*.js` (504 KB raw) into initial install.
4. **No code-splitting or tree-shaking boundaries**: Zero `React.lazy` or
   dynamic `import()` calls outside `whisper.worker.ts`, and zero `sideEffects`
   declarations in workspace manifests.

## Blast area

### 1. Workspace packages

| Package | Phase 1 | Phase 2 | Phase 3 |
| --- | --- | --- | --- |
| `@coral-viz/render` | `layout/errors.ts`, `layout/spatial.ts` (`runLayout` option), `layout/spatial-entry.ts` (`./layout/spatial`), deduplicated `generated-fonts.ts` + `embeddedFontCssFor()`, `"sideEffects": false` | Split `generated-font-metrics.ts`, raw `.woff2` assets, per-family data-URI modules, `font-data-registry.ts`, `renderSvgAsync`/`renderHtmlAsync`, `notations/manifest.ts`, `core.ts` (`./core`), lazy registry controller, granular `exports` map | `viewer/` (`types.ts`, `panZoom.ts`, `fonts.ts`, `mount.ts`, `mount-ir.ts`, `prepare.ts`) exposed as `./viewer`, `./viewer-ir`, `./embed` |
| `@coral-viz/viz` | Lazy `getElk()` singleton in `layout/elk.ts`; `"sideEffects": ["*.css"]` | Native `.woff2` URLs with SSR fallback in `DiagramFontFaces.tsx`; lazy `import('libavoided-js')` in `waypoints/router.ts` | Optional `editorLoader` handoff contract for progressive viewer -> editor upgrade |
| `@coral-viz/language` | `"sideEffects": false` | No breaking changes; consumers import `./parser`, `./printer`, `./formats` | Loaded lazily only when an embed upgrades to interactive editing |
| `@coral-viz/diagram-editor` | Dynamic `import()` for worker fallback ELK, dialogs, LLM chat/spatial AI, non-Coral importers, speech backends, export; switch to `./layout/spatial` | Migrate to `@coral-viz/render/core`, `ensureNotation()`, `renderSvgAsync()`, and native `.woff2` loading; two-tier PWA cache | Optional handoff target for "Open in Editor" from Phase 3 embeds |
| `@coral-viz/mcp-server` | Unchanged (uses root exports and Node ELK) | Continues using root compatibility facade synchronously in Node | Optional helper/tool output emitting `CoralEmbedPayload` |

### 2. Build, release, test, and documentation surfaces

| Surface | Affected files | Impact |
| --- | --- | --- |
| Font generation & provenance | `scripts/generate-font-assets.py`, `scripts/font-assets.json`, `packages/render/third_party/README.md` | Phase 1 deduplicates variable-font literals; Phase 2 splits metrics, `.woff2` files, and per-family data-URI modules while keeping Fontsource 5.3.0 pins, SHA-256 digests, and OFL-1.1 notices intact |
| PWA & static delivery | `scripts/pwa-build.mjs`, `packages/diagram-editor/pwa/sw.js`, `scripts/static-delivery.mjs` | Phase 1 partitions core shell vs optional Whisper runtime files; Phase 2 adds versioned `coral-assets-` runtime cache with coordinated `cleanupAfterBoot()`; static integrity manifest continues covering 100% of emitted files |
| API compatibility & consumer gates | `scripts/api-compat.mjs`, `scripts/consumer-smoke.mjs`, `scripts/api-compat-consumers.mjs` | All 0.2.4 published exports stay green; consumer smoke tests expand to exercise new additive subpaths under Node 24.19.0 |
| Automated tests & performance budgets | `scripts/pwa-build.test.mjs`, `scripts/pwa-worker.test.mjs`, `e2e/`, `playwright.performance.config.ts` | New bundle-size assertions, zero-ELK main-thread check, zero-CLS font-readiness checks, offline reload tests, and Phase 3 viewer + progressive upgrade tests |
| Project documentation | `dev/ARCHITECTURE.md`, `dev/designs/diagram-fonts.md`, `dev/designs/pwa-lifecycle.md`, `docs/embed/` | Document granular subpaths, two-tier PWA caching, and Phase 3 embed integration |

## Cross-cutting considerations

### 1. Public API compatibility (0.2.x vs 0.3.0)

Per [public-api-compatibility.md](public-api-compatibility.md), every published
0.2.4 export and type signature across `@coral-viz/language`,
`@coral-viz/render`, `@coral-viz/viz`, and `@coral-viz/mcp-server` must remain
intact and type-compatible. All new subpaths (`./layout/spatial`, `./core`,
`./fonts/*`, `./notations/*`, `./symbols/*`, `./layout/elk`, `./viewer`,
`./viewer-ir`, `./embed`) and options (`runLayout`, `fontDataResolver`,
`fontUrls`) are strictly additive. Retiring the monolithic root barrel or
`legacy-inter` compatibility export is deferred to 0.3.0.

### 2. Deterministic layout and font readiness

Per [diagram-fonts.md](diagram-fonts.md), text measurement and box sizing must
remain deterministic and identical across Node, MCP, live canvas, and export.
Keeping all four advance tables (5.8 KB gzip total) synchronous in
`@coral-viz/render/fonts/metrics` guarantees exact layout before any `.woff2`
file finishes downloading. Browser raster exports and Playwright visual gates
continue awaiting `document.fonts` readiness for active faces.

### 3. PWA cache ownership and offline safety

Per [pwa-lifecycle.md](pwa-lifecycle.md), `coral-shell-<version>-<commit>` is
atomic and never shares ownership with Whisper. Phase 1 aligns implementation
with that boundary by excluding `ort-wasm-*.wasm` and `transformers.web-*.js`
from `self.__WB_MANIFEST`. Phase 2's `coral-assets-<version>-<commit>` runtime
cache enforces identical security invariants (GET only, same-origin, no
sensitive headers, exact URL equality) and cleans up superseded caches alongside
`coral-shell-` during `cleanupAfterBoot()`.

### 4. Node, SSR, and bundler portability

`@coral-viz/render` root must never require DOM globals or React. Phase 2's
`.woff2` URL map uses standard `new URL(..., import.meta.url)` (with an
explicit `fontUrls` override for custom hosts/SSR), and Phase 3's `./viewer`
avoids top-level DOM access so Node 24 imports stay safe.

### 5. Security and strict CSP

Externalized `.woff2` assets (Phase 2) and read-only embeds (Phase 3) require
zero `eval`, zero inline event handlers, and zero external font CDN calls.
Mode A embeds document clearly that raw SVG strings must originate from trusted
`prepareEmbedPayload()` output (or host sanitization).

### 6. Scaling for future features

Establishing the lazy registry and subpath architecture in Phase 2 ensures that
future additions—more diagram notations, Anemone v2 symbol glyphs, icon packs,
or a 0.3.0 Tree-sitter WASM runtime parser—scale as opt-in chunks rather than
inflating initial download size.

## Phase sequencing and exit gates

1. **Phase 1** ([Phase 1 design](payload-optimization-phase-1.md)):
   Highest ROI with lowest risk (~570 KB gzip off `index.js`, ~5.7 MB gzip off
   PWA install).
   - *Exit gate*: `index-*.js` <= 400 KB gzip; zero `elkjs` symbols in
     `index-*.js`; zero Whisper WASM/transformers in `sw.js` precache;
     `npm run api-compat` and `npm run verify` green.
2. **Phase 2** ([Phase 2 design](payload-optimization-phase-2.md)):
   Builds on Phase 1's `"sideEffects": false` and decoupled layout boundary.
   - *Exit gate*: `@coral-viz/render/core` <= 30 KB gzip with zero WOFF2 bytes;
     `index-*.js` <= 240 KB gzip; PWA shell precache <= 650 KB gzip;
     deterministic layout and offline SVG/HTML export parity verified.
3. **Phase 3** ([Phase 3 design](payload-optimization-phase-3.md)):
   Builds on Phase 2's `@coral-viz/render/core` and externalized `.woff2`
   assets.
   - *Exit gate*: `./viewer` <= 15 KB gzip; `./viewer-ir` <= 30 KB gzip; zero
     editor/ELK/parser download before explicit upgrade; accessibility, CSP,
     and Node-safety checks green.
