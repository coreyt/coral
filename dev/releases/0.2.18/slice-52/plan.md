# Coral 0.2.18 — Slice 52 Plan: Post-Feature Polish & Cross-Surface Craft

Status: **Finalized Slice Plan (Max-Tier Review Passed; FIX-1 Applied)** —
authored on `dev/0.2.18` in `/mnt/data/worktrees/dev-0.2.18` against `HEAD`
`8b2331da` (post-`0533d60d`), governed by the [0.2.18 Release Plan](../plan.md)
and [Slice Execution Prompt](../../../templates/slice-execution-prompt.md).
Ready for TDD implementation.

## 1. Header & Context

Slice 52 consolidates five high-leverage polish, parity, and terminology fixes
surfaced by the **Slices 30–50 adversarial review** after Slices 20, 30, 40, and
50 landed on `dev/0.2.18` ([slice-20.md](../status/slice-20.md),
[slice-30.md](../status/slice-30.md), [slice-40.md](../status/slice-40.md),
[slice-50.md](../status/slice-50.md)), clearing cross-surface drift before
Slice 60 candidate alignment (`S20/S40/S50 --> S52 --> S60`).

### Verified Baseline (`HEAD` `8b2331da`, post-`0533d60d`)

1. **`website/` catalog drift & missing generator/parity gate:**
   - [catalog.json](../../../../packages/diagram-editor/src/example-sources/catalog.json)
     owns `15` entries across all `13` active notations (including pinned
     `order-service.coral` at edition `0.2.14` plus `infrastructure`,
     `crows-foot-erd`, and `uml-state`).
   - Commit `0533d60d` manually added the `15` cards to `website/`, but there
     is still no generator (`scripts/sync-website-catalog.mjs`) or `--check`
     gate; [diagram-sources.js](../../../../website/src/data/diagram-sources.js)
     still mismatches `catalog.json` on `aiml` (`anemone` vs. `hifi`, stale
     description), `user-symbol` (`"Document-local @symbol gateway"` / `anemone`
     vs. `"Document-local gateway"` / `hifi`), and `10` other descriptions.
   - [website/examples/index.html](../../../../website/examples/index.html)
     (`line 81`) still says `<strong>Document-local @symbol gateway</strong>`,
     and [generate-diagrams.mjs](../../../../website/scripts/generate-diagrams.mjs)
     (`lines 74-86`) omits `--direction` (causing `example-bpmn.svg` to render
     `RIGHT` instead of `DOWN`, while `example-aiml.svg` and
     `example-user-symbol.svg` are in `anemone` instead of `hifi`).
2. **`MyIcons029` dark-mode preview gap (`previewSvgDataUrl029`):**
   - [MyIcons029.tsx](../../../../packages/diagram-editor/src/components/MyIcons029.tsx)
     (`lines 48-57`) currently rewrites `stroke="#..."` to `#edf1f4` when
     `dark && tint === 'stroke'`, leaving `tint === 'fill'` (`fill="#..."`)
     and `currentColor` SVG icons invisible on dark backgrounds (`#222` preview
     strip and dark-theme `#1e242b` list thumbnails).
3. **Keyboard, Command Palette & `<DeepLinkCue />` focus gaps:**
   - [useEditorController.ts](../../../../packages/diagram-editor/src/useEditorController.ts)
     exposes **My Icons** only in `overflowItems` (`lines 7681-7682`), omitting
     it from `commands` (`lines 7390-7452`, `Ctrl+K`), omits `myIconsOpen029`
     from `captureModalInvoker` (`lines 7056-7061`), and `MyIcons029Props` lacks
     `restoreFocusTo` handoff from `CommandPalette`.
   - [DeepLinkCue.tsx](../../../../packages/diagram-editor/src/components/DeepLinkCue.tsx)
     restores workspace focus on **Dismiss** click (`restoreWorkspaceFocus`),
     but lacks `Escape` key dismissal on the cue region and drops focus to
     `document.body` when **Convert to Editable Coral** unmounts the cue on
     clean conversion (`handleConvertMermaidToCoral`, `lines 5188-5277`).
   - `handleDslTypeChange` (`useEditorController.ts:5110-5181`) does not clear
     `deepLinkCue` when switching away from `'mermaid'` (leaving a stale
     Mermaid-paste cue mounted after switching to `'coral'`).
4. **Canvas viewport off-center after dismissing `<DeepLinkCue />`:**
   - [CanvasViewportController](../../../../packages/diagram-editor/src/components/CanvasPane.tsx)
     (`lines 440-486`) frames once per `documentKey` while
     `<DeepLinkCue />` reduces `.coral-canvas-stage` height; dismissing the cue
     expands `.coral-canvas-stage` vertically without re-fitting, leaving
     diagrams shifted downward even when the user never panned or zoomed.
5. **Non-frozen legacy terminology & capitalization cleanup:**
   - [diagramUtils.ts](../../../../packages/diagram-editor/src/hooks/diagramUtils.ts)
     (`line 717`) retains a stale `0.2.9` rendering-design filename comment, and
     [manifest.json](../../../../packages/diagram-editor/third_party/starter-icons/manifest.json)
     (`line 323`) spells `"coral does not bundle..."` with lowercase `coral`.
   - Commit `5b53671c` already reconciled
     [capability-matrix.json](../../../../scripts/fixtures/capability-matrix.json)
     (`notation-architecture`, shifted from `101,103` to `130,132` by Slice 40),
     [capability-truth.test.mjs](../../../../scripts/capability-truth.test.mjs)
     (`line 113`), and [dev/ROADMAP.md](../../../ROADMAP.md) (`line 294`); Slice
     52 verifies those sites stay clean while **strictly preserving** frozen
     [packages/render/src/symbols/architecture.ts](../../../../packages/render/src/symbols/architecture.ts)
     (`lines 161-214`, hashed into `0.2.14`/`0.2.17` SHA-256 catalog digests)
     and explicit refusal code `plantuml.c4.unsupported`.

### Explicit Non-Goals

- **No `0.2.17 -> 0.2.18` version or colophon bump:** Slice 60 owns the atomic
  candidate bump across manifests, `catalog.json` (`runtimeVersion`), and
  `website/` colophon (`Coral 0.2.17`).
- **No frozen catalog or language-syntax edits:** Leave
  [architecture.ts](../../../../packages/render/src/symbols/architecture.ts)
  (`lines 161-214`), saved-source editions (`0.2.8`–`0.2.17`),
  `@coral-viz/language` grammar/tint syntax (`'none' | 'stroke'`), and refusal
  codes (`plantuml.c4.unsupported`) untouched.
- **Zero dependency or bundle growth:** Add `0` npm packages and `0` bytes to
  `@coral-viz/browser` (`<= 900 KiB` gzip-9 ceiling) and `@coral-viz/render`.

---

## 2. Slice Prep

### 2.1 Goals of Slice 52

1. **Single-source `website/` catalog parity:** Derive `website/`'s catalog
   module, `ACTIVE_CATALOG_IDS`, card metadata, count/copy, and SVG previews
   directly from `catalog.json` + `example-sources/*.coral` via a root sync and
   `--check` gate while keeping `website/` standalone and fork-ready.
2. **Dark-mode SVG preview parity in `MyIcons029`:** Extend
   `previewSvgDataUrl029` to handle `tint === 'fill'` (`fill="#..."`) and
   `currentColor` icons legibly on dark surfaces (`#edf1f4`) while leaving
   canonical `light` previews byte-identical.
3. **Keyboard & focus craft:** Expose **My Icons** in Command Palette (`Ctrl+K`)
   with clean focus restoration, support `Escape` dismissal and post-conversion
   workspace focus restoration on `<DeepLinkCue />`, and clear
   `deepLinkCue` when leaving `'mermaid'` via `handleDslTypeChange`.
4. **One-shot cue-dismissal viewport re-fit:** Re-fit `CanvasPane` once when
   dismissing `<DeepLinkCue />` expands `.coral-canvas-stage` vertically
   prior to any user pan/zoom gesture, never hijacking user-moved cameras or
   blank-canvas `100%` zoom.
5. **Non-frozen legacy cleanup & capitalization fix:** Clean non-frozen legacy
   comment/notice drift (`diagramUtils.ts:717`, `manifest.json:323`, and verified
   capability/roadmap truth) while enforcing digest immutability on
   `architecture.ts:161-214` and refusal code `plantuml.c4.unsupported`.

### 2.2 Proposed Local User Needs, Requirements & Acceptance Criteria

All identifiers below are **temporary local IDs (`S52-UN-*`, `S52-REQ-*`,
`S52-AC-*`)** scoped to Slice 52, extending upstream `UN-01`, `UN-05`, `UN-08`,
`UN-12`, `REQ-A4`, `REQ-C3`, `REQ-D1`, `REQ-D2`, `REQ-H1`, and `REQ-WS1`. Any
durable verification-ledger or architecture-doc sync runs in Phase 5.

#### Temporary User Needs

- **`S52-UN-1` (Website Visitor & Fork Maintainer — P1, P2; extends `UN-01`,
  `UN-08`):** A developer browsing `coral.dev/examples/` sees all `15` active
  diagrams (`13` notations, pre-pinned `order-service`) matching `?example=`
  editor deep links, while maintainers can still fork `website/` standalone.
- **`S52-UN-2` (Dark-Mode & Keyboard Author — P1, P4; extends `UN-05`,
  `UN-12`):** An editor author working in dark theme or strictly from keyboard
  sees crisp `My Icons` fill/`currentColor` previews, invokes `My Icons` from
  `Ctrl+K`, dismisses `<DeepLinkCue />` with `Escape`, and keeps focus in
  the workspace after dismissing or converting Mermaid without stale cues.
- **`S52-UN-3` (Deep-Link Reader & Truthful Maintainer — P1, P2; extends
  `UN-01`, `UN-08`):** Dismissing `<DeepLinkCue />` centers the framed
  diagram neatly in the reclaimed canvas height unless the user already took
  manual camera control, and non-frozen repository text remains consistent
  without altering frozen `0.2.14`/`0.2.17` symbol digests.

#### Temporary Requirements

- **`S52-REQ-1` (Single-Source `website/` Catalog Generation & Fork Parity):**
  A root script (`scripts/sync-website-catalog.mjs`, supporting `--check`)
  MUST generate `website/`'s catalog data and CLI-rendered SVG previews directly
  from `loadExampleCatalog()` (`catalog.json` + `example-sources/*.coral`)
  into `website/src/data/generated-catalog.js`, `website/src/data/examples-data.js`,
  `website/src/assets/diagrams/example-*.svg`, and `website/examples/index.html`,
  while keeping zero `../../packages` or `../../dev` imports inside `website/`
  and keeping `website/scripts/generate-diagrams.mjs` runnable standalone.
  *(Traces to `S52-UN-1`, `REQ-D1`, `REQ-H1`.)*
- **`S52-REQ-2` (Dark-Mode `MyIcons029` Preview Parity):**
  `previewSvgDataUrl029` in `MyIcons029.tsx` MUST preserve `light` (`dark ===
  false`) `data:image/svg+xml,...` URLs byte-identical while rewriting dark
  (`dark === true`) previews for:
  1. `tint === 'stroke'`: concrete `stroke="#..."` and `currentColor` ->
     `#edf1f4` (preserving `none` and `url(...)`);
  2. `tint === 'fill'` (widened parameter type `SuccessorUserSymbol029['tint'] |
     'fill'`): concrete `fill="#..."` and `currentColor` -> `#edf1f4`
     (preserving `fill="none"` and `fill="url(...)"`);
  3. any `tint` with explicit `currentColor` (or root `<svg ... color="#...">`
     paired with `currentColor`): resolve `currentColor` to `#edf1f4` on dark
     previews inside isolated `<img>` documents. *(Traces to `S52-UN-2`,
  `REQ-D2`.)*
- **`S52-REQ-3` (Command Palette `My Icons`, Cue `Escape` & Focus Polish):**
  - `commands` in `useEditorController.ts` MUST include `{ id: 'my-icons', label:
    'My Icons', category: 'View', transfersFocus: true, ... }` with
    `restoreFocusTo` passed into `MyIcons029` -> `<CoralDialog />`.
  - `<DeepLinkCue />` MUST dismiss on `Escape` from any control inside
    its region and invoke `restoreWorkspaceFocus(sourceCollapsed)` (`DSL editor`
    when expanded, `.coral-source-toggle` when collapsed, `[aria-label="Diagram
    editor"]` fallback), without auto-stealing focus on mount.
  - Converting Mermaid cleanly from `<DeepLinkCue />` (when conversion
    commits and unmounts the cue rather than opening a refusal/loss-review
    banner) MUST restore workspace focus cleanly rather than dropping focus to
    `document.body`.
  - Leaving `'mermaid'` via `handleDslTypeChange` MUST clear `deepLinkCue` when
    active for `'mermaid-paste'`. *(Traces to `S52-UN-2`, `REQ-A4`, `REQ-C3`,
    `REQ-WS1`.)*
- **`S52-REQ-4` (One-Shot Canvas Re-Fit on Cue Dismissal):**
  `CanvasPane.tsx` MUST re-run `fitView` once (using `FIT_VIEW_OPTIONS` and
  `controlSafeFitPadding(..., 24)`) when dismissing the top
  `<DeepLinkCue />` expands `.coral-canvas-stage` / `.react-flow` vertically,
  **only if** all hold: `fitViewOnLoad === true`, `nodesLength > 0`, `!isLoading`,
  `updateStatus === null`, and the user has NOT yet panned, zoomed, or clicked
  toolbar Fit/Zoom controls for the current `documentKey`. *(Traces to
  `S52-UN-3`, `REQ-A4`, `REQ-WS1`.)*
- **`S52-REQ-5` (Non-Frozen Legacy Cleanup & Frozen Digest Preservation):**
  Clean non-frozen legacy comment/notice issues (`diagramUtils.ts:717` and
  `manifest.json:323` `"coral"` -> `"Coral"`), audit sibling non-frozen files
  (confirming `capability-matrix.json`, `capability-truth.test.mjs:113`, and
  `dev/ROADMAP.md:294` remain clean), and verify zero byte edits to frozen
  `packages/render/src/symbols/architecture.ts:161-214`, `0.2.14`/`0.2.17`
  catalog SHA-256 digests, and refusal code `plantuml.c4.unsupported`.
  *(Traces to `S52-UN-3`, `REQ-A1`, `REQ-H1`.)*

#### Temporary Acceptance Criteria

| ID | Verification Criterion | Traces To |
| --- | --- | --- |
| `S52-AC-1` | `node scripts/sync-website-catalog.mjs --check`, `scripts/example-catalog.test.mjs`, and `npm run verify:website` pass with all `15` catalog entries (`13` notations, pinned `order-service`), matching `?example=<id>&catalog=1.0.0` URLs, zero `../../packages` or `../../dev` strings in `website/`, and standalone `website/scripts/generate-diagrams.mjs` parity. | `S52-REQ-1` |
| `S52-AC-2` | `MyIcons029.test.tsx` proves `previewSvgDataUrl029` emits `#edf1f4` on dark previews for `tint: 'stroke'`, `tint: 'fill'`, and `currentColor` icons (leaving `none`/`url(...)` intact) while keeping all `light` preview `src` strings byte-identical for `my-icons-import-performance029.spec.ts`. | `S52-REQ-2` |
| `S52-AC-3` | Unit (`DeepLinkCue.test.tsx`, `useEditorController.test.tsx`, `App.test.tsx`) and Playwright (`slice40-deep-links.spec.ts`) tests verify: `Ctrl+K` -> `My Icons` opens and restores invoker focus on `Escape`; `Escape` inside `<DeepLinkCue />` dismisses and restores workspace focus; lossless cue **Convert to Editable Coral** moves focus out of unmounted cue to workspace (`DSL editor` / fallback) while refusal/loss-review keeps banner state; `handleDslTypeChange('coral')` from Mermaid paste clears `deepLinkCue`. | `S52-REQ-3` |
| `S52-AC-4` | `CanvasPane.test.tsx` and `slice40-deep-links.spec.ts` prove: dismissing `<DeepLinkCue />` when `!userInteracted` and `.react-flow` height grows triggers one `fitView` re-center (`maxZoom: 1.0`, `controlSafeFitPadding(..., 24)`); manual pan/zoom (`onMoveStart` with DOM event) or toolbar zoom/fit blocks automatic re-fit; blank documents (`nodes.length === 0`) and `fitViewOnLoad: false` stay at `zoom: 1`. | `S52-REQ-4` |
| `S52-AC-5` | `diagramUtils.ts:717` and `manifest.json:323` are cleaned, `git diff packages/render/src/symbols/architecture.ts` is empty, `edition0214Notations.test.ts` + `plantuml.test.ts` (`plantuml.c4.unsupported`) + `starter-icon-packs.test.mjs` + `build-starter-icon-packs.mjs --check` + `capability-truth.test.mjs` pass, and `@coral-viz/browser` stays `<= 900 KiB` (`0` B delta). | `S52-REQ-5` |

### 2.3 Architecture Read & Fit Check

Reading [dev/ARCHITECTURE.md](../../../ARCHITECTURE.md) and inspecting the live
files establishes five architectural boundaries:

1. **Fork-ready `website/` isolation (`home.spec.mjs:277-282`,
   `online-delivery.mjs:17`):** `website/` stays outside root `"workspaces"`
   and `forbiddenRoots` (`build/site/`). `home.spec.mjs` explicitly fails if any
   file under `website/` contains `../../packages` or `../../dev`. Therefore,
   `catalog.json` -> `website/` generation MUST be driven from a root script
   (`scripts/sync-website-catalog.mjs`) that writes self-contained JS + SVG
   files inside `website/src/`, allowing `website/scripts/generate-diagrams.mjs`
   to keep running standalone after `git subtree split --prefix=website`.
2. **Isolated `<img>` data-URI previews in `MyIcons029.tsx`:**
   [e2e/my-icons-import-performance029.spec.ts](../../../../e2e/my-icons-import-performance029.spec.ts)
   (`lines 50-51`) reads `<img alt="<name>, 24 pixels, light">` `src`, decodes
   the SVG payload, and renders it through `Coral.renderTo`. Keeping `<img>`
   elements intact and transforming **only** `dark === true` data URLs preserves
   that E2E contract and `tint: 'none' | 'stroke'` saved-source compatibility
   while cleanly supporting `'fill'` and `currentColor` previews.
3. **Controller complexity & coverage gate (`useEditorController.ts`,
   `vite.config.ts:63-68`):** `vite.config.ts` enforces `perFile: true`
   (`>= 80%` statements/lines/functions, `>= 75%` branches) on
   `useEditorController.ts`. Wiring `my-icons` into `commands`, clearing
   `deepLinkCue` on `handleDslTypeChange` when leaving `'mermaid'`, and passing
   `restoreFocusTo` add minimal branches that must have direct unit tests in
   `useEditorController.test.tsx`.
4. **Viewport framing & user-camera respect (`CanvasPane.tsx:440-486`):**
   `CanvasViewportController` already gates initial framing on `documentKey`,
   `viewportInitialized`, `!isLoading`, and `updateStatus === null`. Tracking
   `topCueVisible` (`AppView.tsx` passes `Boolean(controller.deepLinkCue)`),
   vertical `.react-flow` growth via `ResizeObserver`, and `onMoveStart` (`event
   !== null` in `@xyflow/system` `OnMoveStart`) keeps user camera ownership
   inviolate.
5. **Immutable `0.2.14` / `0.2.17` SHA-256 digests (`notations/index.ts:286`):**
   `snapshotFor0214` and `snapshotFor0217` hash `architectureSymbols` directly
   into catalog digests checked by `edition0214Notations.test.ts:39-43`. Any
   edit to `packages/render/src/symbols/architecture.ts:161-214` would break
   released `0.2.14`/`0.2.17` header digests and is strictly forbidden.

### 2.4 Initial Design Draft

1. **Opportunity 1 — Single-source `website/` catalog sync & `--check` gate:**
   - Add `scripts/sync-website-catalog.mjs` importing `loadExampleCatalog()`
     from `scripts/example-catalog.mjs`.
   - Preserve flagship ordering (`order-service`, `aiml`, `uml-sequence`,
     `user-symbol`, followed by remaining `catalog.json` entries — `15` total)
     via an explicit `FLAGSHIP_WEBSITE_ORDER` list validated as a bijection
     against `catalog.entries`.
   - Emit `website/src/data/generated-catalog.js` (pure JS, zero `.svg`
     imports, Node-safe for `website/scripts/generate-diagrams.mjs` and
     `website/tests/home.spec.mjs`) exporting `CATALOG_VERSION`,
     `ACTIVE_CATALOG_IDS`, and `CATALOG_EXAMPLES` (`id`, `notation`, `name`,
     `description`, `style`, `theme`, `direction`, `edition:
     entry.sourceEdition ?? catalog.sourceEdition`, `flagship`, `code`).
   - Emit `website/src/data/examples-data.js` importing each generated
     `../assets/diagrams/example-<id>.svg` and mapping `EXAMPLE_CARDS`.
   - Re-export `ACTIVE_CATALOG_IDS` and `CATALOG_VERSION` in
     `website/src/data/links.js` from `./generated-catalog.js` (and guard
     `import.meta.env?.VITE_CORAL_EDITOR_ORIGIN` for Node safety), and
     re-export `CATALOG_EXAMPLES` in `website/src/data/diagram-sources.js` from
     `./generated-catalog.js`.
   - Render `website/src/assets/diagrams/example-<id>.svg` for all `15` entries
     with `--style <entry.preview.style> --theme light --direction
     <entry.preview.direction>` by invoking `packages/render/dist/cli.js`
     directly (so `CONTRACTS` CI runs cleanly where `website/node_modules` is
     absent), and update `website/scripts/generate-diagrams.mjs` to pass
     `--direction` (confirmed empirically `15/15` byte-identical with
     `@coral-viz/render@0.2.17`).
   - Apply bounded copy token sync/check in `website/examples/index.html`
     (including `15` count and `"Document-local gateway"`), verify
     `website/compare/index.html` matches `15`, sync `website/README.md`, and
     update `website/tests/home.spec.mjs` to import `ACTIVE_CATALOG_IDS` from
     Node-safe `../src/data/generated-catalog.js`, replacing hardcoded `15`
     assertions (`lines 509, 536`) with `ACTIVE_CATALOG_IDS.length`.
   - Register a parity check (`checkWebsiteCatalogParity()`) in
     `scripts/example-catalog.test.mjs` so CI (`CONTRACTS`) fails on any drift.
2. **Opportunity 2 — Dark-mode SVG preview parity in `MyIcons029.tsx`:**
   - Widen `previewSvgDataUrl029` internally to accept `tint:
     SuccessorUserSymbol029['tint'] | 'fill'` while keeping it **non-exported**
     (tested through `<MyIcons029>` component tests so `knip.json` `"vitest":
     false` stays clean).
   - When `!dark`, return `data:image/svg+xml,${encodeURIComponent(artworkText)}`
     unchanged.
   - When `dark`:
     - Replace explicit `currentColor` tokens (case-insensitive `\bcurrentColor\b`)
       with `#edf1f4`, using attribute-boundary / negative-lookbehind matching
       (`(?<![\w-])color=`) so `stop-color`, `flood-color`, and
       `lighting-color` are never corrupted.
     - If `tint === 'stroke'`, rewrite concrete `stroke` hex colors using
       attribute-boundary matching (`(?<![\w-])stroke=`) and inline `style="..."`
       `stroke:` declarations to `#edf1f4` (preserving `none` and `url(...)`).
     - If `tint === 'fill'`, rewrite concrete `fill` hex colors using
       attribute-boundary matching (`(?<![\w-])fill=`) and inline `style="..."`
       `fill:` declarations to `#edf1f4` (preserving `none` and `url(...)`).
3. **Opportunity 3 — Keyboard & focus polish:**
   - In `useEditorController.ts`:
     - Extract `openMyIcons = useCallback((invoker?: HTMLElement | null) => {
       captureModalInvoker(invoker); ... setMyIconsOpen029(true); }, [...])`
       enforcing dialog mutual exclusion with `myIconsOpen029`, update
       `captureModalInvoker` (`lines 7056-7061`) to include `myIconsOpen029`,
       wire `overflowItems` `'My Icons'` (`lines 7681-7682`) to call
       `openMyIcons()`, add `{ id: 'my-icons', label: 'My Icons', category:
       'View', transfersFocus: true, action: (context) =>
       openMyIcons(context?.invoker) }` to `commands` (`lines 7390-7452`) with
       `openMyIcons` in `commands` `useMemo` deps, and pass `restoreFocusTo:
       modalInvokerRef.current` inside `myIcons` props.
     - In `handleDslTypeChange` (`lines 5110-5181`), clear `deepLinkCue`
       (`setDeepLinkCue((cur) => cur?.kind === 'mermaid-paste' ? null : cur)`)
       **only** after all early-return refusal checks, alongside
       `setDslType(newType)`.
   - In `MyIcons029.tsx`: add optional `restoreFocusTo?: HTMLElement | null` and
     forward it to `<CoralDialog restoreFocusTo={restoreFocusTo} ... />`.
   - In `DeepLinkCue.tsx`: add `onKeyDown` on `<div role="region">` handling
     `Escape` (`preventDefault()`, `stopPropagation()`, `cue.onDismiss()`,
     `restoreWorkspaceFocus(sourceCollapsed)`), export `restoreWorkspaceFocus`,
     and track post-convert unmount focus restoration cleanly.
   - In `AppView.tsx`: guard cue-unmount focus restoration so
     `restoreWorkspaceFocus(editor.sourceCollapsed)` is called **only** when
     `deepLinkCue` transitions `non-null -> null` AND
     `(document.activeElement === null || document.activeElement ===
     document.body)` AND `!document.querySelector('[role="dialog"][aria-modal="true"]')`
     AND `!editor.mermaidConversion`.
4. **Opportunity 4 — Viewport re-centering after dismissing `<DeepLinkCue />`:**
   - Pass `topCueVisible={Boolean(controller.deepLinkCue)}` from `AppView.tsx` to
     `CanvasPane` (default `false` in `CanvasPaneProps`).
   - Inside `CanvasPane`: track `userViewportInteractedRef` via `useCallback`-
     wrapped `onMoveStart` (`event !== null`) and `FloatingToolbar`
     `onUserViewportInteraction` (preserving `CanvasPane.renderStability.test.tsx`).
   - Inside `CanvasViewportController`: attach a `ResizeObserver` to `.react-flow`
     (falling back gracefully when `ResizeObserver` is unavailable):
     - Reset `userViewportInteractedRef`, `recenteredAfterCueRef`,
       `cueDismissPendingRef`, and `prevTopCueVisibleRef` when `documentKey`
       changes **before** checking `topCueVisible` `true -> false` (preventing
       cross-document false positives).
     - Update `cueBaselineHeightRef` inside `ResizeObserver` whenever
       `topCueVisible === true` (after initial frame).
     - On `topCueVisible` `true -> false`, set `cueDismissPendingRef = true`;
       when `ResizeObserver` fires, ignore subpixel noise (`height >
       baselineHeight + 1`) and expire `cueDismissPendingRef = false` if
       `height <= baselineHeight + 1`.
     - When `cueDismissPendingRef.current && height > baselineHeight + 1 &&
       !userViewportInteractedRef.current && !recenteredAfterCueRef.current &&
       fitViewOnLoad && nodesLength > 0 && !isLoading && updateStatus === null`,
       call `fitView` once with
       `controlSafeFitPadding(flowRect, collectCanvasOverlayRects(flow), 24)` and
       `maxZoom: FIT_VIEW_OPTIONS.maxZoom`.
5. **Opportunity 5 — Non-frozen legacy cleanup & capitalization fix:**
   - Update `packages/diagram-editor/src/hooks/diagramUtils.ts:717` comment to
     neutral wording (`// ELK's input (0.2.9 Slice 60 user-symbol layout
     reservation design).`).
   - Update `packages/diagram-editor/third_party/starter-icons/manifest.json:323`
     capitalization (`"coral does not bundle..."` -> `"Coral does not
     bundle..."`).
   - Re-verify `scripts/fixtures/capability-matrix.json`,
     `scripts/capability-truth.test.mjs`, and `dev/ROADMAP.md` stay free of
     improper external framework labels, while keeping
     `packages/render/src/symbols/architecture.ts:161-214` and
     `plantuml.c4.unsupported` 100% untouched.

### 2.5 Challenging Aspects & Web-Research Findings

Targeted `search_web` checks during Slice Prep surfaced five concrete hazards:

1. **`currentColor` inside `<img src="data:image/svg+xml,...">` is isolated:**
   - *Web finding:* Browsers load `<img src="data:image/svg+xml,...">` in an
     isolated SVG document context where host CSS `color` never inherits; any
     unresolved `currentColor` falls back to black `#000000`, disappearing on
     dark thumbnails (`#1e242b`) and dark preview strips (`#222`).
   - *Mitigation:* Rewrite `currentColor` (and dark-theme concrete
     `stroke` / `fill` per `tint` via attribute-boundary / negative-lookbehind
     matching and `style="..."` handling, preserving `none`, `url(...)`, and
     `*-color` attributes) directly inside the SVG string when `dark === true`,
     while returning `light` (`dark === false`) URLs untouched so
     `e2e/my-icons-import-performance029.spec.ts` keeps canonical light SVGs.
2. **React Flow `ResizeObserver` `fitView` vs. user pan/zoom (`onMoveStart`):**
   - *Web finding:* Listening blindly to `ResizeObserver` height changes after
     `fitView` overrides user-panned viewports whenever `BottomPanel` collapses
     or the window resizes, whereas `@xyflow/react` `onMoveStart` passes
     `(event, viewport)` where DOM user gestures have `event !== null` and
     programmatic `fitView` / `setViewport` calls pass `event === null`.
   - *Mitigation:* Reset cue/interaction refs on `documentKey` change before
     checking `topCueVisible` `true -> false`, update `cueBaselineHeightRef`
     while `topCueVisible === true`, ignore `<= 1px` noise (`height >
     baselineHeight + 1`), expire `cueDismissPendingRef` on non-growing
     resizes, and wrap `onMoveStart` / `onUserViewportInteraction` in
     `useCallback`.
3. **Focus restoration on transient cue unmount vs. non-blocking mount:**
   - *Web finding:* Transient banners must never steal focus on mount (violating
     `DeepLinkCue.test.tsx:36` and `slice40-deep-links.spec.ts:106`), yet
     removing a focused button (`Dismiss`, `Escape`, or lossless `Convert to
     Editable Coral`) drops `document.activeElement` to `document.body` unless
     restored after unmount.
   - *Mitigation:* Handle `Escape` on `<DeepLinkCue />`'s `role="region"` and
     in `AppView.tsx` restore workspace focus only when `deepLinkCue`
     transitions `non-null -> null` AND `(document.activeElement === null ||
     document.activeElement === document.body)` AND
     `!document.querySelector('[role="dialog"][aria-modal="true"]')` AND
     `!editor.mermaidConversion`.
4. **Single-source `website/` generation without breaking `git subtree split`:**
   - *Hazard:* Any `../../packages` or `../../dev` import inside `website/`
     breaks standalone `git subtree split --prefix=website` builds and fails
     `website/tests/home.spec.mjs:281`. Also, `website/package.json` uses
     published `@coral-viz/render@^0.2.17` while monorepo sync runs against
     `packages/render/dist/cli.js` / `catalog.json` (and `CONTRACTS` CI has no
     `website/node_modules`).
   - *Mitigation:* Keep all monorepo reading inside `scripts/sync-website-catalog.mjs`
     (invoking `packages/render/dist/cli.js`), emit self-contained data/assets
     into `website/src/`, import `ACTIVE_CATALOG_IDS` in `home.spec.mjs` from
     Node-safe `generated-catalog.js`, and keep
     `website/scripts/generate-diagrams.mjs` reading `diagram-sources.js` with
     `--direction` (empirically `15/15` byte-identical with
     `@coral-viz/render@0.2.17`).
5. **Maintaining `useEditorController.ts` coverage & frozen `0.2.14` digests:**
   - *Hazard:* `vite.config.ts` enforces `perFile: true` (`80%`/`75%`) on
     `useEditorController.ts`, and `snapshotFor0214`/`0217` hashes
     `packages/render/src/symbols/architecture.ts` verbatim.
   - *Mitigation:* Keep controller deltas minimal and covered by explicit
     `useEditorController.test.tsx` cases; verify `git diff
     packages/render/src/symbols/architecture.ts` is empty and run
     `edition0214Notations.test.ts`.

### 2.6 Architectural-Fit Check & Revised Design Draft

Applying Section 2.3 and Section 2.5 yields four concrete refinements:

1. **Dual-mode SVG generation parity for `website/`:** Ensure
   `scripts/sync-website-catalog.mjs` invokes `packages/render/dist/cli.js`
   with `--style <preview.style> --theme light --direction <preview.direction>`
   (and update `website/scripts/generate-diagrams.mjs` identically using
   `entry.direction ?? 'RIGHT'`), verified empirically `15/15` byte-identical
   with `@coral-viz/render@0.2.17`, and enforce bounded copy tokens in
   `website/examples/index.html` plus `15`-entry parity in
   `website/compare/index.html`.
2. **Narrow dark-preview rewrite boundary in `MyIcons029.tsx`:** Keep
   `SuccessorUserSymbol029` language schema unchanged (`'none' | 'stroke'`),
   keep `previewSvgDataUrl029` non-exported (`knip.json` `"vitest": false`),
   accept `'fill'` internally (`SuccessorUserSymbol029['tint'] | 'fill'`), use
   attribute-boundary matching (`(?<![\w-])color=`, `(?<![\w-])stroke=`,
   `(?<![\w-])fill=`) + `style="..."` `fill:`/`stroke:` handling while
   preserving `none`, `url(...)`, and `*-color` attributes, and guard all
   rewrites strictly behind `if (!dark) return ...`.
3. **Cue-scoped focus restoration without breaking existing `DeepLinkCue` tests:**
   Keep `DeepLinkCue` accepting `(cue, sourceCollapsed)` unchanged, attach
   `onKeyDown` (`Escape`) on `.coral-notice--cue`, and in `AppView.tsx` call
   `restoreWorkspaceFocus(editor.sourceCollapsed)` only on `deepLinkCue`
   `non-null -> null` when `(document.activeElement === null ||
   document.activeElement === document.body)` AND
   `!document.querySelector('[role="dialog"][aria-modal="true"]')` AND
   `!editor.mermaidConversion`.
4. **Defensive `ResizeObserver` + `onMoveStart` wiring in `CanvasPane.tsx`:**
   Guard `typeof ResizeObserver !== 'undefined'` in `CanvasViewportController`,
   reset cue/interaction refs on `documentKey` change before checking
   `topCueVisible` `true -> false`, update `cueBaselineHeightRef` while
   `topCueVisible === true`, require `height > baselineHeight + 1` (expiring
   `cueDismissPendingRef` otherwise), and wrap `onMoveStart` (`event !== null`)
   and `onUserViewportInteraction` in `useCallback` to preserve
   `CanvasPane.renderStability.test.tsx`.

### 2.7 Review Gate Confirmations (`FIX-1` Resolved)

The **Max-tier** plan/design review confirmed and resolved all findings:

1. **Baseline & `website/` parity on `HEAD` (`8b2331da`, post-`0533d60d`):**
   Reconciled the post-`0533d60d` drift (missing generator/`--check` gate,
   `aiml`/`user-symbol` + `10` description mismatches, `index.html:81` stale
   heading, missing `--direction` in `generate-diagrams.mjs`, Node-safe
   `generated-catalog.js` import in `home.spec.mjs`, `edition` fallback, and
   `packages/render/dist/cli.js` invocation for `CONTRACTS` CI).
2. **`MyIcons029` regex & `knip` hygiene:** Locked attribute-boundary
   negative-lookbehind matching (`(?<![\w-])color=`, `stroke=`, `fill=`) +
   `style="..."` handling and non-exported `previewSvgDataUrl029` tested via
   `<MyIcons029>`.
3. **Controller, focus & viewport invariants:** Locked `overflowItems` ->
   `openMyIcons()`, `captureModalInvoker` + mutual exclusion with
   `myIconsOpen029`, `handleDslTypeChange` post-refusal cue clear, exact
   `AppView.tsx` focus guard, and `CanvasViewportController` `documentKey`
   reset ordering, `> +1px` threshold, and `useCallback` stability.
4. **Scope of Opportunity 5 & `@coral-viz/render@0.2.17`:** Confirmed
   `capability-matrix.json`, `capability-truth.test.mjs:113`, and
   `dev/ROADMAP.md:294` remain clean, `@coral-viz/render@0.2.17` is empirically
   `15/15` byte-identical with `--direction`, and
   `packages/render/src/symbols/architecture.ts:161-214` +
   `plantuml.c4.unsupported` stay untouched.

---

## 3. Full Actionable Slice Plan

### 3.1 Pre-Implementation Reconciliation & Plan/Design Review Gate

Follow [slice-execution-prompt.md](../../../templates/slice-execution-prompt.md):

1. **Reconciled baseline:** Checked `HEAD` (`8b2331da`, post-`0533d60d`) across
   `website/`, `packages/diagram-editor/`, `packages/render/`,
   `packages/language/`, `scripts/`, and `dev/`.
2. **Max-tier Plan & Design Review Gate (Passed; `FIX-1` Applied):** Completed
   the **Max-tier** critical plan and design review and applied all `FIX-1`
   findings above prior to product edits.

### 3.2 Ordered TDD (RED/GREEN) Implementation Phases

#### Phase 1: Single-Source `website/` Catalog Generation & Parity Gate

- **Target files:**
  - `scripts/sync-website-catalog.mjs` (new)
  - [scripts/example-catalog.test.mjs](../../../../scripts/example-catalog.test.mjs)
  - `website/src/data/generated-catalog.js` (new generated module)
  - [website/src/data/diagram-sources.js](../../../../website/src/data/diagram-sources.js)
  - [website/src/data/links.js](../../../../website/src/data/links.js)
  - [website/src/data/examples-data.js](../../../../website/src/data/examples-data.js)
  - [website/scripts/generate-diagrams.mjs](../../../../website/scripts/generate-diagrams.mjs)
  - `website/src/assets/diagrams/example-*.svg` (`15` generated SVGs)
  - [website/examples/index.html](../../../../website/examples/index.html)
  - [website/tests/home.spec.mjs](../../../../website/tests/home.spec.mjs)
  - [website/README.md](../../../../website/README.md)
- **RED:**
  - Add parity assertions in `scripts/example-catalog.test.mjs` verifying
    `sync-website-catalog.mjs --check` matches `catalog.json` + `*.coral`
    (`15` entries, `13` notations, pre-pinned `order-service`, exact
    `ACTIVE_CATALOG_IDS`, `edition`, descriptions/styles/directions, bounded
    `website/examples/index.html` copy tokens + `website/compare/index.html`
    `15` check, matching SVGs, and `0` `../../packages` or `../../dev` strings
    in `website/`). Confirm RED failure against `HEAD` `8b2331da` (no
    generator/`--check` gate, `aiml`/`user-symbol` + `10` description
    mismatches, `website/examples/index.html:81` stale `@symbol` heading,
    missing `--direction` causing `example-bpmn.svg` `RIGHT` vs. `DOWN`, and
    `anemone` vs. `hifi` SVGs for `aiml` / `user-symbol`).
- **GREEN:**
  - Implement `scripts/sync-website-catalog.mjs` (`--check` + sync) reading
    `loadExampleCatalog()`, emitting `website/src/data/generated-catalog.js`
    (with `edition: entry.sourceEdition ?? catalog.sourceEdition`) and
    `website/src/data/examples-data.js`, rendering `example-*.svg` via
    `packages/render/dist/cli.js` (`--style` + `--theme light` + `--direction`,
    working in `CONTRACTS` CI without `website/node_modules`), re-exporting
    `ACTIVE_CATALOG_IDS` in `website/src/data/links.js` (guarding
    `import.meta.env?.VITE_CORAL_EDITOR_ORIGIN`) and `CATALOG_EXAMPLES` in
    `website/src/data/diagram-sources.js`, updating
    `website/scripts/generate-diagrams.mjs` to pass `--direction` (confirmed
    `15/15` byte-identical with `@coral-viz/render@0.2.17`), syncing bounded
    copy tokens in `website/examples/index.html` (and verifying
    `website/compare/index.html` matches `15`) + `website/README.md`, and
    wiring `website/tests/home.spec.mjs` to import `ACTIVE_CATALOG_IDS` from
    Node-safe `../src/data/generated-catalog.js`, replacing hardcoded `15`
    assertions (`lines 509, 536`) with `ACTIVE_CATALOG_IDS.length`.
  - Confirm `node --test scripts/example-catalog.test.mjs` and `npm run
    verify:website` turn GREEN.

#### Phase 2: Dark-Mode SVG Preview Parity in `MyIcons029`

- **Target files:**
  - [MyIcons029.tsx](../../../../packages/diagram-editor/src/components/MyIcons029.tsx)
  - [MyIcons029.test.tsx](../../../../packages/diagram-editor/test/components/MyIcons029.test.tsx)
- **RED:**
  - Add `<MyIcons029>` component tests in `MyIcons029.test.tsx` (keeping
    `previewSvgDataUrl029` non-exported so `knip.json` `"vitest": false` stays
    clean) covering: (a) `tint: 'fill'` icons with `fill="#1c2530"` and inline
    `style="fill:#1c2530"` rewriting to `#edf1f4` on dark previews/thumbnails
    while preserving `fill="none"`, `fill="url(...)"`, and `stop-color` /
    `flood-color` / `lighting-color`; (b) icons using `stroke="currentColor"`
    or `fill="currentColor"` (including ancestor `color="#..."`) and
    `style="stroke:#..."` resolving to `#edf1f4` on dark previews/thumbnails;
    and (c) canonical `light` preview `src` remaining byte-identical across all
    `tint` modes. Confirm RED failure.
- **GREEN:**
  - Update non-exported `previewSvgDataUrl029` (`MyIcons029.tsx:48-57`) to
    apply dark-background rewrites using attribute-boundary / negative-lookbehind
    matching (`(?<![\w-])color=`, `(?<![\w-])stroke=`, `(?<![\w-])fill=`) plus
    `style="..."` `fill:`/`stroke:` handling (preserving `none`, `url(...)`,
    and `*-color` attributes) strictly when `dark === true`, preserving `light`
    previews unchanged. Verify `MyIcons029.test.tsx` passes.

#### Phase 3: Keyboard, Command Palette & `<DeepLinkCue />` Focus Polish

- **Target files:**
  - [useEditorController.ts](../../../../packages/diagram-editor/src/useEditorController.ts)
  - [MyIcons029.tsx](../../../../packages/diagram-editor/src/components/MyIcons029.tsx)
  - [DeepLinkCue.tsx](../../../../packages/diagram-editor/src/components/DeepLinkCue.tsx)
  - [AppView.tsx](../../../../packages/diagram-editor/src/AppView.tsx)
  - [DeepLinkCue.test.tsx](../../../../packages/diagram-editor/test/components/DeepLinkCue.test.tsx)
  - [useEditorController.test.tsx](../../../../packages/diagram-editor/test/useEditorController.test.tsx)
  - [App.test.tsx](../../../../packages/diagram-editor/test/App.test.tsx)
  - [slice40-deep-links.spec.ts](../../../../e2e/slice40-deep-links.spec.ts)
  - [keyboard-shortcuts.md](../../../../docs/use/reference/keyboard-shortcuts.md)
- **RED:**
  - Add unit/integration tests covering:
    1. `useEditorController.test.tsx`: `commands` `'my-icons'` action (`View`,
       `transfersFocus: true`), `overflowItems` `'My Icons'` invoking
       `openMyIcons()`, `captureModalInvoker` including `myIconsOpen029` (plus
       dialog mutual exclusion), and `handleDslTypeChange` clearing
       `mermaid-paste` cue on accepted switch while preserving `example` cue
       (and preserving cue on refused switch).
    2. Opening `My Icons` from Command Palette restores focus to the prior
       invoker on `Escape` / close.
    3. Pressing `Escape` inside `<DeepLinkCue />` calls `onDismiss` and
       restores workspace focus (`DSL editor` or `.coral-source-toggle`).
    4. Activating **Convert to Editable Coral** from `<DeepLinkCue />` on
       clean conversion restores workspace focus instead of leaving focus on
       `document.body`, while refusal / loss-review (`editor.mermaidConversion`)
       or an open modal (`[role="dialog"][aria-modal="true"]`) suppresses focus
       stealing.
  - Confirm RED failure.
- **GREEN:**
  - Implement `openMyIcons` with dialog mutual exclusion for `myIconsOpen029`,
    wire `overflowItems` `'My Icons'` (`lines 7681-7682`) to `openMyIcons()`,
    update `captureModalInvoker` (`lines 7056-7061`) to include
    `myIconsOpen029`, add `'my-icons'` to `commands` (`lines 7390-7452`) with
    `openMyIcons` in `commands` `useMemo` deps, forward `restoreFocusTo` into
    `MyIcons029` -> `CoralDialog`, clear `deepLinkCue` (`cur?.kind ===
    'mermaid-paste' ? null : cur`) in `handleDslTypeChange` (`lines 5110-5181`)
    **only** after all early-return refusal checks alongside
    `setDslType(newType)`, add `Escape` handling on `<DeepLinkCue />`, and add
    the exact `AppView.tsx` cue-unmount focus restoration guard (`deepLinkCue`
    `non-null -> null` AND `(document.activeElement === null ||
    document.activeElement === document.body)` AND
    `!document.querySelector('[role="dialog"][aria-modal="true"]')` AND
    `!editor.mermaidConversion`). Update
    `docs/use/reference/keyboard-shortcuts.md`; confirm all tests pass and
    `useEditorController.ts` coverage thresholds hold.

#### Phase 4: One-Shot Viewport Re-Centering on `<DeepLinkCue />` Dismissal

- **Target files:**
  - [CanvasPane.tsx](../../../../packages/diagram-editor/src/components/CanvasPane.tsx)
  - [AppView.tsx](../../../../packages/diagram-editor/src/AppView.tsx)
  - [CanvasPane.test.tsx](../../../../packages/diagram-editor/test/components/CanvasPane.test.tsx)
  - [slice40-deep-links.spec.ts](../../../../e2e/slice40-deep-links.spec.ts)
- **RED:**
  - Add unit tests in `CanvasPane.test.tsx` and E2E assertions in
    `slice40-deep-links.spec.ts`:
    1. Dismissing `topCueVisible` (`true -> false`) when `.react-flow` height
       increases by `> 1px` (`height > baselineHeight + 1`) before any user
       pan/zoom calls `fitView` once with `controlSafeFitPadding(..., 24)` and
       `maxZoom: 1.0`.
    2. Firing `onMoveStart` with a non-null DOM event (or clicking toolbar
       Zoom/Fit) before dismissing `topCueVisible` prevents auto re-fit;
       subpixel (`<= 1px`) or non-growing resizes expire `cueDismissPendingRef`
       without re-fitting; cross-document `documentKey` changes reset cue refs
       before checking `topCueVisible` `true -> false`.
    3. Blank documents (`nodes.length === 0`) and `fitViewOnLoad: false` stay at
       `{ x: 0, y: 0, zoom: 1 }` and never call `fitView` on cue dismissal;
       `CanvasPane.renderStability.test.tsx` remains green.
  - Confirm RED failure.
- **GREEN:**
  - Wire `topCueVisible={Boolean(controller.deepLinkCue)}` from `AppView.tsx` to
    `CanvasPane`, wrap `onMoveStart` (`event !== null`) and `FloatingToolbar`
    `onUserViewportInteraction` in `useCallback`, and in
    `CanvasViewportController` reset `userViewportInteractedRef`,
    `recenteredAfterCueRef`, `cueDismissPendingRef`, and `prevTopCueVisibleRef`
    when `documentKey` changes **before** checking `topCueVisible`
    `true -> false`, update `cueBaselineHeightRef` inside `ResizeObserver`
    whenever `topCueVisible === true` (after initial frame), require
    `height > baselineHeight + 1`, and expire `cueDismissPendingRef = false` if
    post-dismissal `ResizeObserver` fires with `height <= baselineHeight + 1`.
    Confirm tests turn GREEN.

#### Phase 5: Non-Frozen Legacy Cleanup, Capitalization & Docs/Ledger Sync

- **Target files:**
  - [diagramUtils.ts](../../../../packages/diagram-editor/src/hooks/diagramUtils.ts)
    (`line 717`)
  - [manifest.json](../../../../packages/diagram-editor/third_party/starter-icons/manifest.json)
    (`line 323`)
  - [dev/ARCHITECTURE.md](../../../ARCHITECTURE.md) (update standalone website
    catalog sync note if needed, wrapped `<= 80` cols)
- **RED & GREEN:**
  - Clean `diagramUtils.ts:717` comment and capitalize `"Coral"` in
    `manifest.json:323`.
  - Verify `node scripts/build-starter-icon-packs.mjs --check`,
    `node --test scripts/starter-icon-packs.test.mjs`,
    `npm run test:capability-truth`, `npm test -w @coral-viz/language`
    (`plantuml.c4.unsupported` preserved), and `npm test -w @coral-viz/render`
    (`edition0214Notations.test.ts` frozen digests intact), confirming zero diff
    in `packages/render/src/symbols/architecture.ts`.

### 3.3 Blast-Radius Check, Code Review & Verification Matrix

1. **Blast-Radius Check:**
   - `packages/render/src/symbols/architecture.ts`: **Zero bytes changed**
     (`git diff --exit-code packages/render/src/symbols/architecture.ts`).
   - `@coral-viz/language` & `@coral-viz/browser`: **Zero source changes**;
     `@coral-viz/browser` stays `<= 900 KiB` gzip-9 (`0`-byte delta).
   - `website/`: Zero `../../packages` or `../../dev` strings; excluded from
     root `"workspaces"` and `online-delivery.mjs` `forbiddenRoots`.
2. **Pro-Tier Code Review:** Run a **Pro-tier** code review subagent over the
   complete Slice 52 diff (focusing on `website/` fork isolation, SVG rewrite
   safety, keyboard focus restoration edge cases, `CanvasPane` `onMoveStart`
   gating, `useEditorController.ts` coverage, and frozen digest isolation).
3. **Standard-Tier Verification Matrix:** Run all checks via a **Standard-tier**
   subagent after the final edit:

| Check | Scope & Pass Criterion | Command |
| --- | --- | --- |
| Build & typecheck | Clean build + `0` TS errors across workspaces | `npm run check:toolchain && npm run build && npm run typecheck` |
| Website catalog parity & smoke | `15` entries / `13` notations synced; standalone `website/` build, 5-route MPA, zero-CDN, fork guard, and WCAG 2.1 AA pass | `node scripts/sync-website-catalog.mjs --check && node --test scripts/example-catalog.test.mjs && npm run verify:website` |
| Editor unit & `useEditorController` coverage | `MyIcons029`, `DeepLinkCue`, `CanvasPane`, `useEditorController`, `App` pass; `useEditorController.ts` `>= 80%` / `75%` per-file coverage | `npm run test:coverage -w @coral-viz/diagram-editor -- --maxWorkers=2` |
| Frozen digests, starter packs & refusal codes | `0.2.14`/`0.2.17` digests, `plantuml.c4.unsupported`, `build-starter-icon-packs.mjs --check`, and `@coral-viz/browser` `<= 900 KiB` pass | `npm test -w @coral-viz/language && npm test -w @coral-viz/render && npm test -w @coral-viz/browser && node scripts/build-starter-icon-packs.mjs --check && node --test scripts/starter-icon-packs.test.mjs` |
| E2E Playwright journeys | Deep links (`order-service`, `mermaid-paste`, `Escape`, post-convert focus, cue-dismissal viewport re-fit), `My Icons`, and Step 1 layout pass | `npx playwright test e2e/slice40-deep-links.spec.ts e2e/slice30-layout-overhaul.spec.ts e2e/my-icons029.spec.ts e2e/my-icons-starter-packs029.spec.ts` |
| Lint, Markdown, links & truth | Zero ESLint, markdownlint (`<= 80` cols), link, docs, or capability-truth errors | `npm run lint && npm run lint:md && node scripts/check-markdown-links.mjs && npm run check:docs && npm run test:capability-truth` |

### 3.4 Risks, Rollback, Status Record & Exit Criteria

- **Risks & Mitigations:**
  - *`@coral-viz/render@^0.2.17` vs. monorepo CLI SVG diff:* `website/`
    standalone `generate:diagrams` uses `@coral-viz/render@^0.2.17` while
    monorepo sync invokes `packages/render/dist/cli.js`. Mitigation: pin shared
    `--style`, `--theme light`, and `--direction` CLI flags in both scripts
    (verified empirically `15/15` byte-identical).
  - *`ResizeObserver` firing spuriously on unrelated pane toggles:* Collapsing
    `BottomPanel` also expands `.coral-canvas-stage`. Mitigation: reset cue
    refs on `documentKey` change before checking `topCueVisible` `true ->
    false`, require `height > baselineHeight + 1`, expire
    `cueDismissPendingRef` on non-growing resizes, and gate on
    `!userViewportInteractedRef`.
  - *Focus restoration fighting dialog or banner flows:* Restoring focus
    blindly on `deepLinkCue` clearing could steal focus from `WelcomeDialog` or
    `OpenFile`. Mitigation: restore focus only on `deepLinkCue` `non-null ->
    null` when `(document.activeElement === null || document.activeElement ===
    document.body)` AND `!document.querySelector('[role="dialog"][aria-modal="true"]')`
    AND `!editor.mermaidConversion`.
- **Rollback Plan:** Every change is isolated to `scripts/sync-website-catalog.mjs`,
  `website/src/data/*`, `MyIcons029.tsx`, `DeepLinkCue.tsx`, `CanvasPane.tsx`,
  `useEditorController.ts`, `AppView.tsx`, `diagramUtils.ts:717`, and
  `manifest.json:323`. Reverting the Slice 52 commit cleanly restores pre-slice
  behavior with zero storage migrations or frozen-digest impact.
- **Durable Status Record:** Write `dev/releases/0.2.18/status/slice-52.md`
  upon completion recording exact test counts, coverage figures, `--check`
  parity output, `git diff` verification on `architecture.ts`, and Pro-tier
  review outcome.
- **Exit Criteria:**
  1. Max-tier critical plan and design review passed with `FIX-1` applied.
  2. All five TDD phases (`S52-AC-1`–`S52-AC-5`), **Pro-tier** code review, and
     **Standard-tier** verification matrix pass cleanly.
  3. `packages/render/src/symbols/architecture.ts:161-214`,
     `plantuml.c4.unsupported`, `@coral-viz/browser` (`<= 900 KiB`), and
     `website/`'s fork boundary remain completely intact.
  4. `dev/releases/0.2.18/status/slice-52.md` is written and committed cleanly.
