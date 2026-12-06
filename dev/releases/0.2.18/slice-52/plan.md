# Coral 0.2.18 — Slice 52 Plan: Post-Feature Polish & Cross-Surface Craft

Status: **Draft Slice Plan (Pending Max-Tier Review Gate)** — authored on
`dev/0.2.18` in `/mnt/data/worktrees/dev-0.2.18` against post-Slice-50 `HEAD`
(`cd42f842`), governed by the [0.2.18 Release Plan](../plan.md) and
[Slice Execution Prompt](../../../templates/slice-execution-prompt.md). Do not
implement product changes until this plan passes its **Max-tier** plan and
design review gate.

## 1. Header & Context

Slice 52 consolidates five high-leverage polish, parity, and terminology fixes
surfaced by the **Slices 30–50 adversarial review** after Slices 20, 30, 40, and
50 landed on `dev/0.2.18` ([slice-20.md](../status/slice-20.md),
[slice-30.md](../status/slice-30.md), [slice-40.md](../status/slice-40.md),
[slice-50.md](../status/slice-50.md)), clearing cross-surface drift before
Slice 60 candidate alignment (`S20/S40/S50 --> S52 --> S60`).

### Verified Post-Slice-50 Baseline (`HEAD` `cd42f842`)

1. **`website/` catalog drift (`12` stale entries vs. `15` in `catalog.json`):**
   - [catalog.json](../../../../packages/diagram-editor/src/example-sources/catalog.json)
     now owns `15` entries across all `13` active notations (including updated
     pinned `order-service.coral` at edition `0.2.14` plus `infrastructure`,
     `crows-foot-erd`, and `uml-state`).
   - Meanwhile, [diagram-sources.js](../../../../website/src/data/diagram-sources.js)
     (`CATALOG_EXAMPLES`), [links.js](../../../../website/src/data/links.js)
     (`ACTIVE_CATALOG_IDS`),
     [examples-data.js](../../../../website/src/data/examples-data.js),
     [website/examples/index.html](../../../../website/examples/index.html),
     and [home.spec.mjs](../../../../website/tests/home.spec.mjs) still carry
     a hand-maintained `12`-entry snapshot with the stale unpinned
     `order-service` snippet (`@ (0, 90)`) and mismatched titles/styles (`aiml`
     `anemone` vs. `hifi`, `user-symbol` title/style).
2. **`MyIcons029` dark-mode preview gap (`previewSvgDataUrl029`):**
   - [MyIcons029.tsx](../../../../packages/diagram-editor/src/components/MyIcons029.tsx)
     (`lines 45-54`) currently rewrites `stroke="#..."` to `#edf1f4` when
     `dark && tint === 'stroke'`, leaving `tint === 'fill'` (`fill="#..."`)
     and `currentColor` SVG icons invisible on dark backgrounds (`#222` preview
     strip and dark-theme `#1e242b` list thumbnails).
3. **Keyboard, Command Palette & `<DeepLinkCue />` focus gaps:**
   - [useEditorController.ts](../../../../packages/diagram-editor/src/useEditorController.ts)
     exposes **My Icons** only in `overflowItems` (`line 7573`), omitting it
     from `commands` (`lines 7310-7372`, `Ctrl+K`), and `MyIcons029Props` lacks
     `restoreFocusTo` handoff from `CommandPalette`.
   - [DeepLinkCue.tsx](../../../../packages/diagram-editor/src/components/DeepLinkCue.tsx)
     restores workspace focus on **Dismiss** click (`restoreWorkspaceFocus`),
     but lacks `Escape` key dismissal on the cue region and drops focus to
     `document.body` when **Convert to Editable Coral** unmounts the cue on
     clean conversion (`handleConvertMermaidToCoral`, `line 5193`).
   - `handleDslTypeChange` (`useEditorController.ts:5041-5112`) does not clear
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
     imports, Node-safe for `website/scripts/generate-diagrams.mjs`) exporting
     `CATALOG_VERSION`, `ACTIVE_CATALOG_IDS`, and `CATALOG_EXAMPLES` (`id`,
     `notation`, `name`, `description`, `style`, `theme`, `direction`,
     `edition`, `flagship`, `code`).
   - Emit `website/src/data/examples-data.js` importing each generated
     `../assets/diagrams/example-<id>.svg` and mapping `EXAMPLE_CARDS`.
   - Re-export `ACTIVE_CATALOG_IDS` and `CATALOG_VERSION` in `website/src/data/links.js`
     from `./generated-catalog.js`, and re-export `CATALOG_EXAMPLES` in
     `website/src/data/diagram-sources.js` from `./generated-catalog.js`.
   - Render `website/src/assets/diagrams/example-<id>.svg` for all `15` entries
     with `--style <entry.preview.style> --theme light --direction
     <entry.preview.direction>` using `@coral-viz/render` CLI (matching
     `website/scripts/generate-diagrams.mjs`, which also passes `--direction`
     so standalone `npm run generate:diagrams` yields identical SVGs).
   - Sync `website/examples/index.html` count copy (`12` -> `15`, `"Document-local
     gateway"`) and `website/README.md` (`15` cards), and update
     `website/tests/home.spec.mjs` to import `ACTIVE_CATALOG_IDS` from
     `../src/data/links.js` (`assert.equal(cardCount, ACTIVE_CATALOG_IDS.length)`).
   - Register a parity check (`checkWebsiteCatalogParity()`) in
     `scripts/example-catalog.test.mjs` so CI (`CONTRACTS`) fails on any drift.
2. **Opportunity 2 — Dark-mode SVG preview parity in `MyIcons029.tsx`:**
   - Widen `previewSvgDataUrl029` internally to accept `tint:
     SuccessorUserSymbol029['tint'] | 'fill'` (exported for direct unit testing
     or tested through `MyIcons029`).
   - When `!dark`, return `data:image/svg+xml,${encodeURIComponent(artworkText)}`
     unchanged.
   - When `dark`:
     - Replace explicit `currentColor` tokens (case-insensitive `\bcurrentColor\b`)
       with `#edf1f4` (or `#edf1f4` on `color="..."` attributes if `currentColor`
       appears).
     - If `tint === 'stroke'`, rewrite concrete `stroke="#..."` hex colors to
       `stroke="#edf1f4"` (leaving `stroke="none"` and `stroke="url(...)"` intact).
     - If `tint === 'fill'`, rewrite concrete `fill="#..."` hex colors to
       `fill="#edf1f4"` (leaving `fill="none"` and `fill="url(...)"` intact).
3. **Opportunity 3 — Keyboard & focus polish:**
   - In `useEditorController.ts`:
     - Extract `openMyIcons = useCallback((invoker?: HTMLElement | null) => {
       captureModalInvoker(invoker); setShowCommandPalette(false);
       setMyIconsOpen029(true); }, [captureModalInvoker])`, add `{ id:
       'my-icons', label: 'My Icons', category: 'View', transfersFocus: true,
       action: (context) => openMyIcons(context?.invoker) }` to `commands`, and
       pass `restoreFocusTo: modalInvokerRef.current` inside `myIcons` props.
     - In `handleDslTypeChange`, when `dslType === 'mermaid' && newType !==
       'mermaid'`, clear `deepLinkCue` (`setDeepLinkCue((cur) => cur?.kind ===
       'mermaid-paste' ? null : cur)`).
   - In `MyIcons029.tsx`: add optional `restoreFocusTo?: HTMLElement | null` and
     forward it to `<CoralDialog restoreFocusTo={restoreFocusTo} ... />`.
   - In `DeepLinkCue.tsx`: add `onKeyDown` on `<div role="region">` handling
     `Escape` (`preventDefault()`, `stopPropagation()`, `cue.onDismiss()`,
     `restoreWorkspaceFocus(sourceCollapsed)`), export `restoreWorkspaceFocus`,
     and track post-convert unmount focus restoration cleanly.
   - In `AppView.tsx`: track cue dismissal/conversion transitions so if
     `deepLinkCue` unmounts while focus was inside `.coral-notice--cue` (or fell
     to `document.body`) and no `[role="dialog"]` / refusal banner holds focus,
     `restoreWorkspaceFocus(editor.sourceCollapsed)` runs via microtask.
4. **Opportunity 4 — Viewport re-centering after dismissing `<DeepLinkCue />`:**
   - Pass `topCueVisible={Boolean(controller.deepLinkCue)}` from `AppView.tsx` to
     `CanvasPane` (default `false` in `CanvasPaneProps`).
   - Inside `CanvasPane`: track `userViewportInteractedRef` (set `true` on
     `ReactFlow` `onMoveStart={(event) => { if (event !== null) ... }}` and on
     `FloatingToolbar` zoom/fit button clicks; reset `false` when `documentKey`
     changes).
   - Inside `CanvasViewportController`: attach a `ResizeObserver` to `.react-flow`
     (falling back gracefully when `ResizeObserver` is unavailable), record the
     height at initial frame (`framedHeightRef`), and when `topCueVisible` has
     transitioned from `true` to `false` AND `.react-flow` height increased
     (`height > framedHeightRef.current`) AND `!userViewportInteractedRef.current`
     AND `!recenteredAfterCueRef.current` AND `fitViewOnLoad && nodesLength > 0
     && !isLoading && updateStatus === null`, call `fitView` once with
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
     `stroke="#..."` / `fill="#..."` per `tint`, while preserving `none` and
     `url(...)`) directly inside the SVG string when `dark === true`, while
     returning `light` (`dark === false`) URLs untouched so
     `e2e/my-icons-import-performance029.spec.ts` keeps canonical light SVGs.
2. **React Flow `ResizeObserver` `fitView` vs. user pan/zoom (`onMoveStart`):**
   - *Web finding:* Listening blindly to `ResizeObserver` height changes after
     `fitView` overrides user-panned viewports whenever `BottomPanel` collapses
     or the window resizes, whereas `@xyflow/react` `onMoveStart` passes
     `(event, viewport)` where DOM user gestures have `event !== null` and
     programmatic `fitView` / `setViewport` calls pass `event === null`.
   - *Mitigation:* Gate one-shot re-fit strictly on `topCueVisible` `true ->
     false` + vertical `.react-flow` expansion + `!userViewportInteractedRef`
     (set on `onMoveStart` with `event !== null` and toolbar zoom/fit actions),
     resetting per `documentKey`.
3. **Focus restoration on transient cue unmount vs. non-blocking mount:**
   - *Web finding:* Transient banners must never steal focus on mount (violating
     `DeepLinkCue.test.tsx:36` and `slice40-deep-links.spec.ts:106`), yet
     removing a focused button (`Dismiss`, `Escape`, or lossless `Convert to
     Editable Coral`) drops `document.activeElement` to `document.body` unless
     restored after unmount.
   - *Mitigation:* Handle `Escape` on `<DeepLinkCue />`'s `role="region"` and
     restore workspace focus whenever `<DeepLinkCue />` unmounts while
     focus was inside it or fell to `document.body` (skipping restoration if a
     modal dialog or `MermaidConversionBanner` took focus or stays mounted).
4. **Single-source `website/` generation without breaking `git subtree split`:**
   - *Hazard:* Any `../../packages` or `../../dev` import inside `website/`
     breaks standalone `git subtree split --prefix=website` builds and fails
     `website/tests/home.spec.mjs:281`. Also, `website/package.json` uses
     published `@coral-viz/render@^0.2.17` while monorepo sync runs against
     `packages/render/dist/cli.js` / `catalog.json`.
   - *Mitigation:* Keep all monorepo reading inside `scripts/sync-website-catalog.mjs`,
     emit self-contained data/assets into `website/src/`, and keep
     `website/scripts/generate-diagrams.mjs` reading `website/src/data/diagram-sources.js`
     so both monorepo `--check` parity and standalone `website/` regeneration
     work identically.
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
   `scripts/sync-website-catalog.mjs` passes `--direction <preview.direction>`
   alongside `--style <preview.style> --theme light` via `@coral-viz/render`
   CLI (and update `website/scripts/generate-diagrams.mjs` identically using
   `entry.direction ?? 'RIGHT'`), so running `npm run generate:diagrams` inside
   `website/` produces the exact same SVGs as `scripts/sync-website-catalog.mjs
   --check`.
2. **Narrow dark-preview rewrite boundary in `MyIcons029.tsx`:** Keep
   `SuccessorUserSymbol029` language schema unchanged (`'none' | 'stroke'`),
   accept `'fill'` at the preview helper boundary (`SuccessorUserSymbol029['tint']
   | 'fill'`), preserve `stroke="none"`, `fill="none"`, and `url(...)` paints,
   and guard `currentColor` resolution (`\bcurrentColor\b` + root `<svg
   color="...">` when `currentColor` is present) strictly behind `if (!dark)
   return ...`.
3. **Cue-scoped focus restoration without breaking existing `DeepLinkCue` tests:**
   Keep `DeepLinkCue` accepting `(cue, sourceCollapsed)` unchanged, attach
   `onKeyDown` (`Escape`) on `.coral-notice--cue`, and track focus-in-cue state
   so both `Escape` / `Dismiss` AND cue-triggered lossless `Convert to Editable
   Coral` restore focus via `restoreWorkspaceFocus(sourceCollapsed)` while
   leaving `WelcomeDialog` / `MermaidConversionBanner` focus flows undisturbed.
4. **Defensive `ResizeObserver` + `onMoveStart` wiring in `CanvasPane.tsx`:**
   Guard `typeof ResizeObserver !== 'undefined'` in `CanvasViewportController`
   so jsdom unit tests and browsers both work cleanly; expose `onMoveStart`
   through `ReactFlow` props in `CanvasPane.tsx` without disturbing existing
   `FIT_VIEW_OPTIONS` or `CanvasPane.renderStability.test.tsx` memoization.

### 2.7 Prerequisite Work & Confirmations for Review Gate

Before entering Phase 1 implementation, the **Max-tier** plan/design review
confirms:

1. **Scope of Opportunity 5 on `HEAD` (`cd42f842`):** Confirm that
   `capability-matrix.json`, `capability-truth.test.mjs:113`, and
   `dev/ROADMAP.md:294` were already reconciled by commit `5b53671c` (and
   verified clean), leaving `diagramUtils.ts:717` and `manifest.json:323`
   capitalization as the active edits alongside strict freeze verification on
   `packages/render/src/symbols/architecture.ts:161-214` and
   `plantuml.c4.unsupported`.
2. **Sibling `0.2.9` rendering-criterion comments:** Confirm whether sibling
   `0.2.9` Slice 60 rendering-design comments outside `diagramUtils.ts:717`
   (e.g., `packages/render` internal comments and `userSymbol*.test.ts*`) remain
   intentional internal `0.2.9` criterion identifiers per
   [slice-06-stale-docs.md](../prework/slice-06-stale-docs.md) (`line 218`)
   while `diagramUtils.ts:717` is neutralized.
3. **`website/` `package.json` `@coral-viz/render@^0.2.17`:** Confirm that
   `0.2.17` `@coral-viz/render` CLI cleanly validates and renders all `15`
   `catalog.json` entries (including `0.2.14` `infrastructure`, `crows-foot-erd`,
   `order-service`, `anemone`, and `0.2.17` `uml-state`) during standalone
   `website/` `generate:diagrams` without bumping `website/` to `0.2.18`
   (deferred to Slice 60).
4. **Playwright E2E stability:** Confirm `e2e/slice40-deep-links.spec.ts` and
   `website/tests/home.spec.mjs` cover the new `15`-card gallery, cue `Escape` /
   post-convert focus, and cue-dismissal viewport re-fit.

---

## 3. Full Actionable Slice Plan

### 3.1 Pre-Implementation Reconciliation & Plan/Design Review Gate

Follow [slice-execution-prompt.md](../../../templates/slice-execution-prompt.md):

1. **Reconciled baseline:** Checked `HEAD` (`cd42f842`) across `website/`,
   `packages/diagram-editor/`, `packages/render/`, `packages/language/`,
   `scripts/`, and `dev/`.
2. **Max-tier Plan & Design Review Gate:** Invoke a **Max-tier** subagent to
   critically review this plan and design (fork-ready `website/` sync, dark
   preview `fill` / `currentColor` safety, `Ctrl+K` `My Icons` + cue focus,
   cue-dismissal `fitView` gating, and frozen digest / refusal isolation). Fix
   valid findings in at most **one `FIX-1` cycle**, re-verify, and commit plan
   updates before product edits.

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
  - [website/src/scripts/examples-gallery.js](../../../../website/src/scripts/examples-gallery.js)
  - `website/src/assets/diagrams/example-*.svg` (`15` generated SVGs)
  - [website/examples/index.html](../../../../website/examples/index.html)
  - [website/tests/home.spec.mjs](../../../../website/tests/home.spec.mjs)
  - [website/README.md](../../../../website/README.md)
- **RED:**
  - Add parity assertions in `scripts/example-catalog.test.mjs` verifying
    `sync-website-catalog.mjs --check` matches `catalog.json` + `*.coral`
    (`15` entries, `13` notations, pre-pinned `order-service`, exact
    `ACTIVE_CATALOG_IDS`, matching SVGs, and `0` `../../packages` or `../../dev`
    strings in `website/`). Confirm RED failure against current `12`-entry
    `website/`.
- **GREEN:**
  - Implement `scripts/sync-website-catalog.mjs` (`--check` + sync) reading
    `loadExampleCatalog()`, generating `website/src/data/generated-catalog.js`,
    `website/src/data/examples-data.js`, and `example-*.svg` via
    `@coral-viz/render` CLI (`--style` + `--theme light` + `--direction`),
    re-exporting `ACTIVE_CATALOG_IDS` in `website/src/data/links.js` and
    `CATALOG_EXAMPLES` in `website/src/data/diagram-sources.js`, updating
    `website/scripts/generate-diagrams.mjs` to pass `--direction`, updating
    `website/examples/index.html` (`15` examples, `"Document-local gateway"`) +
    `website/README.md`, and wiring `website/tests/home.spec.mjs` to
    `ACTIVE_CATALOG_IDS` from `../src/data/links.js`.
  - Confirm `node --test scripts/example-catalog.test.mjs` and `npm run
    verify:website` turn GREEN.

#### Phase 2: Dark-Mode SVG Preview Parity in `MyIcons029`

- **Target files:**
  - [MyIcons029.tsx](../../../../packages/diagram-editor/src/components/MyIcons029.tsx)
  - [MyIcons029.test.tsx](../../../../packages/diagram-editor/test/components/MyIcons029.test.tsx)
- **RED:**
  - Add component tests in `MyIcons029.test.tsx` covering: (a) `tint: 'fill'`
    icons with `fill="#1c2530"` rewriting to `fill="#edf1f4"` on dark
    previews/list thumbnails while preserving `fill="none"` and `fill="url(...)"`;
    (b) icons using `stroke="currentColor"` or `fill="currentColor"` (including
    ancestor `color="#..."`) resolving to `#edf1f4` on dark previews/thumbnails;
    and (c) canonical `light` preview `src` remaining byte-identical across all
    `tint` modes. Confirm RED failure.
- **GREEN:**
  - Update `previewSvgDataUrl029` in `MyIcons029.tsx` to apply dark-background
    rewrites (`tint === 'stroke'`, `tint === 'fill'`, and `currentColor` / root
    `color` overrides to `#edf1f4`) strictly when `dark === true`, preserving
    `light` previews unchanged. Verify `MyIcons029.test.tsx` passes.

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
    1. `commands` contains `id: 'my-icons'` (`View`, `transfersFocus: true`),
       and opening `My Icons` from Command Palette restores focus to the prior
       invoker on `Escape` / close.
    2. Pressing `Escape` inside `<DeepLinkCue />` calls `onDismiss` and
       restores workspace focus (`DSL editor` or `.coral-source-toggle`).
    3. Activating **Convert to Editable Coral** from `<DeepLinkCue />` on
       clean conversion restores workspace focus instead of leaving focus on
       `document.body`, while refusal / loss-review keeps focus clean.
    4. Calling `handleDslTypeChange('coral')` from `?entry=mermaid-paste` clears
       `deepLinkCue`.
  - Confirm RED failure.
- **GREEN:**
  - Implement `openMyIcons`, `my-icons` command palette item, `restoreFocusTo`
    wiring into `MyIcons029` -> `CoralDialog`, `deepLinkCue` clearing on
    `handleDslTypeChange` away from `'mermaid'`, `Escape` handling on
    `<DeepLinkCue />`, and cue-unmount workspace focus restoration; update
    `docs/use/reference/keyboard-shortcuts.md` palette table; confirm all tests
    pass and `useEditorController.ts` coverage thresholds hold.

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
       increases before any user pan/zoom calls `fitView` once with
       `controlSafeFitPadding(..., 24)` and `maxZoom: 1.0`.
    2. Firing `onMoveStart` with a non-null DOM event (or clicking toolbar
       Zoom/Fit) before dismissing `topCueVisible` prevents auto re-fit.
    3. Blank documents (`nodes.length === 0`) and `fitViewOnLoad: false` stay at
       `{ x: 0, y: 0, zoom: 1 }` and never call `fitView` on cue dismissal.
  - Confirm RED failure.
- **GREEN:**
  - Wire `topCueVisible={Boolean(controller.deepLinkCue)}` from `AppView.tsx` to
    `CanvasPane`, track `userViewportInteractedRef` via `onMoveStart` (`event
    !== null`) and toolbar zoom/fit clicks (reset per `documentKey`), and add
    guarded `ResizeObserver` + `topCueVisible` one-shot re-fit in
    `CanvasViewportController`. Confirm tests turn GREEN.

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
| Editor unit & `useEditorController` coverage | `MyIcons029`, `DeepLinkCue`, `CanvasPane`, `useEditorController`, `App` pass; `useEditorController.ts` `>= 80%` / `75%` per-file coverage | `npm run test:coverage -w @coral-viz/diagram-editor` |
| Frozen digests, starter packs & refusal codes | `0.2.14`/`0.2.17` digests, `plantuml.c4.unsupported`, `build-starter-icon-packs.mjs --check`, and `@coral-viz/browser` `<= 900 KiB` pass | `npm test -w @coral-viz/language && npm test -w @coral-viz/render && npm test -w @coral-viz/browser && node scripts/build-starter-icon-packs.mjs --check && node --test scripts/starter-icon-packs.test.mjs` |
| E2E Playwright journeys | Deep links (`order-service`, `mermaid-paste`, `Escape`, post-convert focus, cue-dismissal viewport re-fit), `My Icons`, and Step 1 layout pass | `npx playwright test e2e/slice40-deep-links.spec.ts e2e/slice30-layout-overhaul.spec.ts e2e/my-icons029.spec.ts e2e/my-icons-starter-packs029.spec.ts` |
| Lint, Markdown, links & truth | Zero ESLint, markdownlint (`<= 80` cols), link, docs, or capability-truth errors | `npm run lint && npm run lint:md && node scripts/check-markdown-links.mjs && npm run check:docs && npm run test:capability-truth` |

### 3.4 Risks, Rollback, Status Record & Exit Criteria

- **Risks & Mitigations:**
  - *`@coral-viz/render@^0.2.17` vs. monorepo CLI SVG diff:* `website/`
    standalone `generate:diagrams` uses `@coral-viz/render@^0.2.17` while
    monorepo sync reads `packages/render`. Mitigation: pin shared `--style`,
    `--theme light`, and `--direction` CLI flags in both scripts and test
    standalone `website/scripts/generate-diagrams.mjs`.
  - *`ResizeObserver` firing spuriously on unrelated pane toggles:* Collapsing
    `BottomPanel` also expands `.coral-canvas-stage`. Mitigation: gate one-shot
    re-fit strictly on `topCueVisible` `true -> false` paired with height
    growth before any `onMoveStart` DOM interaction.
  - *Focus restoration fighting dialog or banner flows:* Restoring focus
    blindly on `deepLinkCue` clearing could steal focus from `WelcomeDialog` or
    `OpenFile`. Mitigation: restore focus only when `<DeepLinkCue />`
    handled `Escape`/`Dismiss` or unmounted directly from focus inside the cue /
    `document.body` without an open `[role="dialog"]`.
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
  1. This draft plan passes **Max-tier** critical plan and design review (at
     most one `FIX-1` cycle) prior to implementation.
  2. All five TDD phases (`S52-AC-1`–`S52-AC-5`), **Pro-tier** code review, and
     **Standard-tier** verification matrix pass cleanly.
  3. `packages/render/src/symbols/architecture.ts:161-214`,
     `plantuml.c4.unsupported`, `@coral-viz/browser` (`<= 900 KiB`), and
     `website/`'s fork boundary remain completely intact.
  4. `dev/releases/0.2.18/status/slice-52.md` is written and committed cleanly.
