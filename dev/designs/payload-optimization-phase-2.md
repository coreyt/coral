# Payload Optimization — Phase 2: Tiered Core, Externalized Fonts, and Lazy Feature Packs

Status: proposed design (Phase 2 of the
[payload optimization design note](payload-optimization-design-note.md))

## Scope and objectives

Phase 2 restructures `@coral-viz/render` and `@coral-viz/viz` into a minimal,
always-loaded **rendering core** plus **lazy-loaded feature packs** (fonts,
notations, symbol libraries, and optional waypoint routing). This removes the
remaining structural payload bottleneck—inlined WOFF2 font binaries and
monolithic symbol/notation registries—for both `diagram-editor` and external
library consumers.

Target payload after Phase 2 (building on
[Phase 1](payload-optimization-phase-1.md)):

| Surface | Post-Phase 1 gzip | Phase 2 target gzip | Notes |
| --- | ---: | ---: | --- |
| `@coral-viz/render` headless core | ~250 KB | **<= 30 KB** | Shapes + SVG serializer + all 4 font metric tables (5.8 KB gzip), zero WOFF2 bytes |
| `diagram-editor` `index-*.js` | ~380 KB | **<= 240 KB** | Core React Flow shell + active notation + metrics; `.woff2` loaded natively |
| Initial font network transfer | ~175 KB (in JS) | **~47 KB** (`.woff2`) | Only Coral Inter VF fetched initially; other families load on demand |
| PWA initial shell precache | ~1.0 MB | **<= 650 KB** | Shell + default Inter `.woff2` + `layout.worker.js` |

## Non-goals

- Breaking existing 0.2.x root imports (`@coral-viz/render`, `@coral-viz/viz`).
  Root barrels remain as compatibility facades until 0.3.0; all new subpaths
  and options are strictly additive.
- Altering deterministic text measurement semantics. Advance tables remain
  synchronous and bit-identical across Node, MCP, and browser
  ([diagram-fonts.md](diagram-fonts.md)).
- Read-only pre-laid-out embed viewer (covered in
  [Phase 3](payload-optimization-phase-3.md)).

## Architectural changes

### 1. Split font metrics from WOFF2 font binaries

Text measurement (`measureText`, `measureLine`, `computeNodeSize`,
`layoutNodeLabel`) reads only glyph advance tables (**21.7 KB raw / 5.8 KB
gzip** for all four families combined) and never touches WOFF2 bytes.

Split `scripts/generate-font-assets.py` output into three decoupled layers:

1. **Metrics and metadata module** (`@coral-viz/render/fonts/metrics`, ~6 KB
   gzip):
   - Generated file `packages/render/src/text/generated-font-metrics.ts`.
   - Exports `GENERATED_FONT_METRICS`, `FONT_METADATA`, `resolveFont`,
     `resolveDiagramFont`, `normalizeRenderFontSettings`, `fontMetrics`, and
     `DETERMINISTIC_TEXT_CSS`.
   - Contains **zero** WOFF2 binary or base64 data.
2. **Raw `.woff2` binary assets** (`@coral-viz/render/fonts/assets/*.woff2`):
   - Five static files emitted under `packages/render/dist/fonts/assets/` (and
     copied during build): `inter-vf.woff2` (47.1 KB),
     `source-serif-4-vf.woff2` (49.6 KB), `jetbrains-mono-vf.woff2` (39.5 KB),
     `comic-neue-400.woff2` (19.1 KB), and `comic-neue-700.woff2` (18.8 KB).
   - Export a small URL map helper (`@coral-viz/render/fonts/urls`) using
     standard `new URL('../fonts/assets/<file>.woff2', import.meta.url)` so
     Vite, Rollup, esbuild, webpack, and Node 24 resolve native asset URLs
     without bundler-specific syntax.
   - Update `DiagramFontFaces` in
     `packages/viz/src/components/DiagramFontFaces.tsx` to accept an optional
     `fontUrls` prop (keyed by `PortableFontId` with `{ w400, w700 }` URLs,
     defaulting to bundler-resolved `.woff2` URLs when in browser mode,
     falling back to registered data URIs in SSR/non-asset hosts). The browser
     fetches only the active family/weight natively and caches it via HTTP/SW.
3. **Per-family data-URI modules** (`@coral-viz/render/fonts/sans`,
   `.../fonts/serif`, `.../fonts/mono`, `.../fonts/handwritten`):
   - Each module exports its family's base64 data URI(s) for self-contained
     SVG/HTML export (where external URLs cannot be assumed).
   - Introduce an in-memory font-data registry plus async loader in
     `packages/render/src/text/font-data-registry.ts`:

   ```ts
   export type FontDataLoader = (
     id: PortableFontId,
     weight: EffectiveFontWeight,
   ) => Promise<string>;

   export function registerFontData(
     id: PortableFontId,
     data: { data400: string; data700: string },
   ): void;

   export function loadPortableFontData(
     id: PortableFontId,
     weight: EffectiveFontWeight,
   ): Promise<string>;
   ```

   - Add `renderSvgAsync(graph, options)` and `renderHtmlAsync(graph, options)`
     which inspect which `(id, weight)` pairs the diagram references, call
     `loadPortableFontData` only for those faces, and delegate to synchronous
     `renderSvg` / `renderHtml`.
   - Root `@coral-viz/render` pre-registers all four families so existing
     synchronous `renderSvg()` callers in Node/MCP and 0.2.x consumers work
     with zero code changes.
   - Isolate `LEGACY_INTER_FONT_DATA` (`legacy-inter.js`, 23.4 KB gzip) so it
     is exported only from the root compatibility barrel, never imported by
     `@coral-viz/render/core`.

### 2. Tiered `@coral-viz/render` subpath exports

Additive `exports` entries in `packages/render/package.json`:

```json
{
  "exports": {
    ".": { "import": "./dist/index.js", "types": "./dist/index.d.ts" },
    "./core": { "import": "./dist/core.js", "types": "./dist/core.d.ts" },
    "./fonts/metrics": { "import": "./dist/text/metrics-entry.js", "types": "./dist/text/metrics-entry.d.ts" },
    "./fonts/urls": { "import": "./dist/text/font-urls.js", "types": "./dist/text/font-urls.d.ts" },
    "./fonts/sans": { "import": "./dist/text/fonts-sans.js", "types": "./dist/text/fonts-sans.d.ts" },
    "./fonts/serif": { "import": "./dist/text/fonts-serif.js", "types": "./dist/text/fonts-serif.d.ts" },
    "./fonts/mono": { "import": "./dist/text/fonts-mono.js", "types": "./dist/text/fonts-mono.d.ts" },
    "./fonts/handwritten": { "import": "./dist/text/fonts-handwritten.js", "types": "./dist/text/fonts-handwritten.d.ts" },
    "./fonts/assets/*": "./dist/fonts/assets/*",
    "./notations/manifest": { "import": "./dist/notations/manifest.js", "types": "./dist/notations/manifest.d.ts" },
    "./notations/*": { "import": "./dist/notations/*.js", "types": "./dist/notations/*.d.ts" },
    "./symbols/*": { "import": "./dist/symbols/*.js", "types": "./dist/symbols/*.d.ts" },
    "./layout": { "import": "./dist/layout/index.js", "types": "./dist/layout/index.d.ts" },
    "./layout/spatial": { "import": "./dist/layout/spatial-entry.js", "types": "./dist/layout/spatial-entry.d.ts" },
    "./layout/elk": { "import": "./dist/layout/engine.js", "types": "./dist/layout/engine.d.ts" }
  }
}
```

### 3. Lazy notation and symbol registry architecture

Today `packages/render/src/symbols/index.ts` and
`packages/render/src/notations/index.ts` eagerly import all 8 symbol libraries
and 8 notation definitions (~21 KB gzip). That cost grows linearly as Coral
adds notations, Anemone v2 symbol glyphs, and icon libraries.

Introduce an extensible registry in `@coral-viz/render/core`:

```ts
export interface NotationManifestEntry {
  readonly id: string;
  readonly name: string;
  readonly nodeTypes: readonly string[];
}

export interface LazyRegistryController {
  registerSymbolLibrary(library: SymbolLibrary): void;
  registerNotation(notation: NotationDefinition): void;
  ensureNotation(id: string): Promise<void>;
  hasLoadedNotation(id: string): boolean;
}
```

- **Static manifest** (`@coral-viz/render/notations/manifest`, ~1 KB gzip):
  Exports `NOTATION_MANIFEST` containing IDs, display names, and known node
  types so the editor's notation selector and DSL validator work without
  loading all 8 notation modules.
- **Deduplicated async loader**: `ensureNotation(id)` uses a static switch of
  dynamic `import()` calls (so Vite/Rollup emit one clean chunk per notation),
  deduplicates concurrent requests with an in-flight
  `Map<string, Promise<void>>`, and registers the loaded library and notation
  into the shared maps.
- **Synchronous rendering preserved**: Once a notation is registered (via
  `ensureNotation` in browsers or pre-registration by the root facade in
  Node/MCP), `getSymbol()`, `getNotation()`, `validateDiagram()`, and
  `renderSvg()` remain synchronous.
- **Editor startup**: `diagram-editor` preloads only the active document's
  notation (default `architecture`) and calls `ensureNotation(id)` before
  switching notations or opening a document referencing another notation.

### 4. Lazy `libavoided-js` routing in `@coral-viz/viz`

`packages/viz/src/waypoints/router.ts` statically imports `routeEdges` from
`libavoided-js`.

- Keep `packages/viz/src/waypoints/operations.ts` free of `libavoided-js`.
- Add a cached dynamic loader inside `packages/viz/src/waypoints/router.ts`:

```ts
let libavoidPromise: Promise<typeof import('libavoided-js')> | undefined;

function loadLibavoid() {
  libavoidPromise ??= import('libavoided-js');
  return libavoidPromise;
}
```

- Because `routeWithWaypoints` is already `async`, migrating it to
  `const { routeEdges } = await loadLibavoid()` requires zero signature change
  for callers.

### 5. Two-tier PWA cache alignment

Extend Phase 1's PWA policy in `scripts/pwa-build.mjs` and
`packages/diagram-editor/pwa/sw.js`:

- **Core shell precache** (`coral-shell-<version>-<commit>`): HTML, manifest,
  icons, core JS/CSS, `inter-vf.woff2` (default sans font), default
  `architecture` notation/symbol chunk, and `layout.worker.js`.
- **On-demand same-origin asset cache** (`coral-assets-<version>-<commit>`):
  Caches secondary `.woff2` fonts (`serif`, `mono`, `handwritten`), non-default
  notation/symbol chunks, non-Coral importers, and lazy dialog/AI chunks on
  first fetch.
  - Strictly enforces the same `sw.js` security boundary: GET only, same-origin
    only, no sensitive headers, exact path pattern under `/coral/assets/`, and
    exact response URL equality before caching.
  - Deleted alongside superseded `coral-shell-` caches during
    `cleanupAfterBoot()` once all tabs have booted the target identity.
- **Whisper cache**: Remains isolated under Whisper's own cache ownership.

## Edge cases and failure handling

- **Offline switch to an uncached font or notation**:
  - *Font*: Metrics are already in core, so node sizing and layout remain exact;
    the browser falls back to the system metric-compatible family until online,
    and the editor surfaces a non-blocking offline notice.
  - *Notation*: `ensureNotation(id)` rejects with a typed `NotationLoadError`;
    the editor keeps the previous notation active and reports that the
    requested notation requires a network connection for first load.
- **Concurrent `ensureNotation` calls**: Deduplicated by an in-flight promise
  map; failed fetches evict the rejected promise so retries succeed once back
  online.
- **Self-contained SVG export when secondary font is not yet loaded**:
  `renderSvgAsync` loads the needed per-family data-URI chunk; if offline and
  uncached, export fails visibly and aborts the download (matching
  [diagram-fonts.md](diagram-fonts.md) failure policy).
- **SSR / non-bundler environments**: `DiagramFontFaces` accepts explicit
  `fontUrls` or falls back to registered data URIs when `import.meta.url`
  asset rewriting is unavailable.

## File-by-file change inventory

| File | Change summary |
| --- | --- |
| `scripts/generate-font-assets.py` | Emit `generated-font-metrics.ts`, raw `.woff2` files, and per-family data-URI modules |
| `packages/render/src/text/font-data-registry.ts` | New lazy font-data registry and `loadPortableFontData()` |
| `packages/render/src/text/metrics-entry.ts` | Pure metrics/resolution export with zero WOFF2 bytes |
| `packages/render/src/text/font-urls.ts` | Standard `new URL(..., import.meta.url)` `.woff2` asset URL map |
| `packages/render/src/svg/serialize.ts`, `html/serialize.ts` | Add `renderSvgAsync` / `renderHtmlAsync` and optional `fontDataResolver` |
| `packages/render/src/notations/manifest.ts` | Static notation metadata manifest |
| `packages/render/src/core.ts` | New headless core entrypoint (shapes, metrics, SVG/HTML, extensible registries) |
| `packages/render/src/index.ts` | Compatibility facade pre-registering all fonts/notations + `legacy-inter` |
| `packages/render/package.json` | Add tiered subpath exports and include `dist/fonts/assets` in `files` |
| `packages/viz/src/components/DiagramFontFaces.tsx` | Emit native `.woff2` `@font-face` URLs with SSR/fallback support |
| `packages/viz/src/waypoints/router.ts` | Lazy `import('libavoided-js')` on first route call |
| `packages/diagram-editor/src/**` | Migrate to `@coral-viz/render/core`, `ensureNotation()`, and `renderSvgAsync()` |
| `scripts/pwa-build.mjs`, `packages/diagram-editor/pwa/sw.js` | Add `coral-assets-` on-demand runtime cache + coordinated `cleanupAfterBoot()` |

## Verification and acceptance criteria

1. **Headless core budget**: Bundling `@coral-viz/render/core` +
   `@coral-viz/render/symbols/architecture` measures <= 30 KB gzip with zero
   `.woff2` or `data:font/woff2` bytes.
2. **Editor & PWA budgets**: `index-*.js` <= 240 KB gzip; PWA shell precache
   <= 650 KB gzip; initial font transfer <= 50 KB (`inter-vf.woff2`).
3. **Deterministic layout parity**: `measureText` and `computeNodeSize` produce
   byte-identical results across `@coral-viz/render/fonts/metrics` and root
   `@coral-viz/render`; Playwright font-readiness tests confirm native `.woff2`
   loading with zero layout shift.
4. **Export parity**: `renderSvgAsync` and `renderHtmlAsync` embed only the
   active diagram's font faces and render identically offline.
5. **Compatibility & Node 24 consumer smoke**: `npm run api-compat`,
   `npm run smoke:consumer`, and `npm run verify` pass with zero regressions.

## Rollback and risk mitigation

- Root `@coral-viz/render` and `@coral-viz/viz` remain complete compatibility
  facades, so external consumers opt in to granular subpaths at their own pace.
- `scripts/generate-font-assets.py` preserves exact Fontsource 5.3.0 pins,
  SHA-256 digests, and OFL-1.1 license files under
  `packages/render/third_party/`.
