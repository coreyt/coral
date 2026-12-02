# Payload Optimization — Phase 3: Ultra-Light Read-Only Embed Viewer

Status: proposed design (Phase 3 of the
[payload optimization design note](payload-optimization-design-note.md))

## Scope and objectives

Phase 3 delivers an ultra-lightweight, read-only embed viewer for documentation
sites, technical blogs, dashboards, and third-party web pages. Diagrams are
pre-laid-out at build time (or server/MCP side) so viewers render immediately
with minimal bytes and only lazy-load the full interactive editor on explicit
user action.

Target payload for Phase 3 (building on
[Phase 2](payload-optimization-phase-2.md)):

| Surface | Target gzip | Includes | Excludes |
| --- | ---: | --- | --- |
| Mode A: Pre-rendered SVG + thin hydrator (`@coral-viz/render/viewer`) | **<= 15 KB** | Pan/zoom, fit-to-view, keyboard navigation, theme toggle, node/edge focus & metadata readout | React, React Flow, ELK, `@coral-viz/language`, `libavoided-js`, Radix UI, Whisper |
| Mode B: Pre-laid-out GraphIR + core SVG renderer (`@coral-viz/render/viewer-ir`) | **<= 30 KB** | `@coral-viz/render/core` shapes + SVG serializer + font metrics + thin hydrator | ELK, React Flow, parser, unused notations, inlined WOFF2 binaries |
| Progressive "Open in Editor" upgrade | Lazy-loaded | Dynamically imports editor bundle (`@coral-viz/viz` + `layout.worker.js` + `@coral-viz/language`) on explicit click | Zero bytes on initial view |

## Non-goals

- Replacing `@coral-viz/viz` (React Flow) for interactive authoring. Phase 3 is
  a read-only viewer with an optional handoff to the interactive editor.
- Running ELK layout on the main thread during initial embed paint. Embeds
  consume pre-computed `ResolvedLayout` or pre-rendered SVG.
- Adding hosting services, cloud storage, or repository indexing.

## Architectural changes

### 1. Versioned embed payload contract (`CoralEmbedPayload`)

Define a self-describing handoff payload in
`packages/render/src/viewer/types.ts`, produced at build time (CLI, VitePress
plugin, or MCP server) and consumed by the thin viewer:

```ts
export interface CoralEmbedPayload {
  readonly schemaVersion: '1.0';
  /** Mode A: pre-rendered deterministic SVG string. */
  readonly svg?: string;
  /** Mode B: authored GraphIR paired with verified ResolvedLayout. */
  readonly graph?: GraphIR;
  readonly resolvedLayout?: ResolvedLayout;
  /** Notation IDs and portable font families referenced by this diagram. */
  readonly notations: readonly string[];
  readonly fonts: readonly PortableFontId[];
  /** Optional Coral DSL source for Copy DSL or Open in Editor handoff. */
  readonly source?: string;
  readonly theme?: 'light' | 'dark' | 'auto';
  readonly title?: string;
  readonly description?: string;
}
```

- **Mode A (Pre-rendered SVG)**: Build/server runs `resolveSpatialLayout` +
  `renderSvg` with `fontMode: 'external'` (emitting `@font-face` rules that
  point to shared `.woff2` URLs instead of inlining 47 KB base64 into every
  diagram on a page). The browser displays SVG immediately and hydrates
  pan/zoom/focus with <= 15 KB gzip of zero-dependency TypeScript.
- **Mode B (Pre-laid-out GraphIR + `ResolvedLayout`)**: Build/server runs
  layout once and ships authored GraphIR plus verified resolved geometry. The
  client serializes SVG on the fly via `@coral-viz/render/core` (~25 KB gzip),
  enabling live theme switching, dynamic highlight states, or custom host
  theming without re-running ELK.

### 2. Zero-framework thin hydrator (`@coral-viz/render/viewer`)

Implement a framework-agnostic DOM controller with zero React or React Flow
dependency:

```ts
export interface CoralViewerOptions {
  theme?: 'light' | 'dark' | 'auto';
  fontUrls?: Partial<Record<PortableFontId, { w400: string; w700: string }>>;
  initialZoom?: number;
  minZoom?: number;
  maxZoom?: number;
  onSelect?: (target: { kind: 'node' | 'edge'; id: string } | null) => void;
  editorLoader?: () => Promise<CoralEditorHandoff>;
  editorUrl?: string;
}

export interface CoralViewerInstance {
  fitView(): void;
  zoomIn(): void;
  zoomOut(): void;
  setTheme(theme: 'light' | 'dark' | 'auto'): void;
  openEditor(): Promise<void>;
  destroy(): void;
}

export function mountCoralViewer(
  container: HTMLElement,
  payload: CoralEmbedPayload,
  options?: CoralViewerOptions,
): CoralViewerInstance;
```

Key behaviors:

- **Viewport controls**: Pointer drag pan, wheel/pinch zoom anchored at cursor,
  fit-to-view reset, and accessible keyboard controls (`+`, `-`, `0`, arrow
  keys).
- **Read-only inspection**: Clicking or tab-focusing a node/edge highlights its
  incident connections and announces label/type metadata in an `aria-live`
  status region (or invokes `onSelect` for host UI).
- **Theme synchronization**: Supports `light`, `dark`, and `auto`
  (`prefers-color-scheme`) via CSS custom properties on the SVG root (Mode A)
  or fast re-serialization (Mode B).
- **Page-level font deduplication**: Injects at most one `@font-face` style
  block per document for the union of `payload.fonts` across all mounted
  viewers on the page, so embedding 10 diagrams downloads `inter-vf.woff2`
  (47 KB) exactly once.
- **Optional custom element wrapper**: Expose an opt-in
  `defineCoralDiagramElement()` helper registering `<coral-diagram>` without
  side-effecting module load (preserving `"sideEffects": false`).

### 3. Progressive upgrade to interactive editing

When `editorLoader` or `editorUrl` is configured:

1. Initial page load downloads **only** the thin viewer (<= 15–30 KB gzip) and
   the active `.woff2` font(s).
2. Clicking **Edit** (or calling `viewer.openEditor()`) either:
   - Dynamically invokes `editorLoader()`, mounts the full interactive editor
     in place, and transfers `payload.source` (or `payload.graph`),
     `payload.resolvedLayout`, and current pan/zoom viewport coordinates; or
   - Navigates to `editorUrl` (for example `/coral/`) with the diagram payload.
3. If `editorLoader()` fails (network offline or chunk error), the viewer
   remains interactive in read-only mode and displays a non-destructive error
   message.

### 4. Build-time preparation helper (`@coral-viz/render/embed`)

Expose a Node-safe helper `prepareEmbedPayload(graph, options)` built on
`@coral-viz/render/layout` and `@coral-viz/render/core`:

- Runs `resolveSpatialLayout` once and validates `canPublishResolvedLayout`.
- Supports `mode: 'svg' | 'ir'` and `embedFonts: 'external' | 'inline'`
  (defaulting to `'external'` for multi-diagram sites, with `'inline'` for
  single-file standalone embeds where `.woff2` hosting is unavailable).
- Produces deterministic, diff-friendly JSON suitable for VitePress build
  plugins, static-site generators, and MCP responses.

## Edge cases and failure handling

- **Non-DOM / SSR imports**: Importing `@coral-viz/render/viewer` in Node 24
  must not touch `window`, `document`, or `HTMLElement` at module evaluation
  time; DOM access occurs strictly inside `mountCoralViewer()` and
  `defineCoralDiagramElement()`.
- **Strict CSP environments**: Zero `eval`, zero inline event handlers, zero
  third-party font CDN requests. All styles use CSS custom properties or a
  single optional `nonce`-aware stylesheet injection.
- **Missing or invalid payload**: `mountCoralViewer` validates `schemaVersion`
  and verifies that either `svg` (Mode A) or `graph` + `resolvedLayout` (Mode
  B) is present, throwing a typed `EmbedPayloadError` on malformed input.
- **SVG sanitization boundary**: Mode A assumes trusted build-time SVG from
  `prepareEmbedPayload`; documentation must explicitly note that untrusted
  third-party SVG strings must not be passed raw without host sanitization.

## File-by-file change inventory

| File | Change summary |
| --- | --- |
| `packages/render/src/viewer/types.ts` | `CoralEmbedPayload`, `CoralViewerOptions`, `CoralViewerInstance` |
| `packages/render/src/viewer/panZoom.ts` | Zero-dependency pointer, wheel/pinch, and keyboard viewport controller |
| `packages/render/src/viewer/fonts.ts` | Document-level deduplicated `.woff2` `@font-face` injector |
| `packages/render/src/viewer/mount.ts` | `mountCoralViewer` (Mode A) and `defineCoralDiagramElement` |
| `packages/render/src/viewer/mount-ir.ts` | Mode B wrapper composing `@coral-viz/render/core` + `mountCoralViewer` |
| `packages/render/src/viewer/prepare.ts` | Build-time Node helper `prepareEmbedPayload()` |
| `packages/render/package.json` | Add `./viewer`, `./viewer-ir`, and `./embed` subpath exports |

## Verification and acceptance criteria

1. **Bundle size gate**:
   - Bundling `@coral-viz/render/viewer` (Mode A) measures <= 15 KB gzip.
   - Bundling `@coral-viz/render/viewer-ir` (Mode B) measures <= 30 KB gzip.
   - Neither bundle contains `react`, `@xyflow`, `elkjs`, or base64 WOFF2 data.
2. **Visual and accessibility parity**:
   - Mode A and Mode B SVG geometry match `diagram-editor` export for the same
     GraphIR and `ResolvedLayout`.
   - Keyboard pan/zoom/fit (`+`, `-`, `0`, arrows), focus rings, `role="img"`,
     and `<title>` / `<desc>` semantics pass Playwright checks.
3. **Progressive upgrade test**:
   - Playwright network trace confirms zero editor/ELK/parser requests on
     initial embed render, and verifies on-demand loading plus viewport
     handoff when `openEditor()` is invoked.
4. **Node-safety and compatibility gates**:
   - Importing `@coral-viz/render/viewer` and `@coral-viz/render/embed` in Node
     24 succeeds without DOM globals; `npm run api-compat` and `npm run verify`
     pass.

## Rollback and risk mitigation

- Phase 3 is 100% additive (`./viewer`, `./viewer-ir`, `./embed`). Deferring or
  removing it has zero effect on Phase 1, Phase 2, `diagram-editor`, or
  existing package consumers.
- Hosts that cannot serve external `.woff2` files can pass
  `embedFonts: 'inline'` to `prepareEmbedPayload`, trading ~47 KB per unique
  font family for zero-asset single-file portability.
