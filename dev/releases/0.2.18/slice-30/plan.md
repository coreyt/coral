# Coral 0.2.18 — Slice 30 Draft Plan: Editor Pane, Chrome & Default Zoom Overhaul (Step 1)

Status: **Draft Slice Plan (Part C)** — authored on branch `dev/0.2.18` in
`/mnt/data/worktrees/dev-0.2.18` against the `0.2.17` baseline (`f9e918ee`).
This plan implements **Step 1** of
[editor-stencil-palette-and-layout.md](../../../designs/editor-stencil-palette-and-layout.md)
in `@coral-viz/diagram-editor`, reclaiming canvas space immediately in
`0.2.18` and creating a clean layout runway for Slice 40 (`#3` deep-linked
examples), Slice 50 (`#7` starter `My Icons` packs), and `0.2.20` Step 2
(notation-scoped drag-and-drop stencil palette).

## 1. Scope & Non-Goals

### In Scope (Step 1 — `@coral-viz/diagram-editor`)

- Default-collapsed `BottomPanel` starting as a `30px` strip with a live
  error/warning badge on `Diagnostics` and auto-expand on tab or error action.
- Collapsible `EditorPane` (`Source`) defaulting to `26%` width
  (`minSize: 220`), toggled via header pill, `Ctrl/Cmd+B`, Command Palette,
  separator `Enter`, or drag-collapse, with persisted state in
  `coral.workspace.v1` via non-destructive migration.
- Merged `.coral-document-summary` inside the right side of the `BottomPanel`
  `30px` strip, handling narrow desktop widths (`800–1100px`) and enlarged text
  without clipping or dropping summary counts.
- Compact `44px` `AppHeader` (`AppHeader.tsx` + `visual-system.css`).
- Flicker-free post-mount / scene-ready initial `fitView` using
  `FIT_VIEW_OPTIONS = { padding: 0.08, maxZoom: 1.0 }`,
  `controlSafeFitPadding(canvasRect, overlays, 24)`, and `fitViewOnLoad`
  wiring, plus `100%` (`zoom: 1.0`) initialization for blank documents.

### Explicit Non-Goals (Deferred)

- **Notation-scoped stencil dock & drag-to-canvas placement (Step 2)** and
  **`<800px` / Firefox / Safari read-only gate (`#8a`)** stay in `0.2.20`.
- **Deep-linked URL example loading (`#3`)** and **Mermaid paste CTA** belong
  to Slice 40; **curated starter `My Icons` packs (`#7`)** belong to Slice 50.
- **No changes** to Coral source syntax, saved-source editions (`0.2.8`–`0.2.17`),
  `@coral-viz/language`, `@coral-viz/render`, `@coral-viz/browser` (`<= 816 KiB`
  gzip ceiling), `@coral-viz/viz`, or `@coral-viz/mcp-server`.

---

## 2. Slice Prep (Required Methodology)

### 2.1 Goals of Slice 30

1. **Maximize unobstructed diagram canvas on first paint:** Reclaim `+190px`
   from collapsing `BottomPanel` by default, `+34px` from trimming `AppHeader`
   (`50px -> 44px`) and eliminating the standalone `28px` summary bar, and
   `~102px` horizontally on `1280px` by narrowing `EditorPane` from `34%` to
   `26%` (with instant collapse to `0px` for visual-first inspection).
2. **Prevent overscaled or clipped initial diagrams:** Stop small `2–5` node
   diagrams from opening at `150–200%` zoom, keep initial nodes clear of
   `FloatingToolbar`, `MiniMap`, the top-right `Style` control, and any open
   `Properties` overlay, and open blank canvases at `100%` (`1.0`) scale.
3. **Preserve every editing, recovery, accessibility, and E2E contract:** Keep
   all keyboard workflows, ARIA live announcements, `TextEditor` diagnostics,
   and `e2e/support/sceneContract.ts` selectors intact across `800px`–`1440px`.

### 2.2 Proposed Local User Needs, Requirements & ACs (Temporary IDs)

Authoritative [user-needs.md](../../../requirements/user-needs.md) and
[system-requirements.md](../../../requirements/system-requirements.md) are NOT
edited directly in this draft; temporary `S30-*` IDs map to existing `UN-*` and
`REQ-*` owners for Slice 9/10 reconciliation or Slice 30 promotion.

#### Proposed User Needs (`S30-UN-*`)

- **`S30-UN-1` (Visual-First Canvas Budget — extends `UN-01`, `UN-02`, `UN-03`):**
  *Persona P1 (Diagram Author).* A first-time or returning author opening
  Coral on a `1024x768` or `1280x800` screen needs the diagram canvas to claim
  the clear majority of the viewport immediately while keeping source editing,
  document summary metadata, and diagnostics one click or shortcut away.
- **`S30-UN-2` (True-Scale Framing — extends `UN-01`, `UN-04`):**
  *Persona P1.* An author opening any diagram or starting a blank diagram needs
  small diagrams not to blow up past `100%`, large diagrams to fit clear of
  canvas overlays, and blank canvases to begin at `100%` scale.
- **`S30-UN-3` (Keyboard & Narrow-Viewport Operability — extends `UN-12`):**
  *Personas P1, P4.* Keyboard and compact-viewport (`800–1100px`) users need
  every pane toggle, bottom tab, resize separator, and status summary to stay
  focusable, reachable, and non-overlapping without horizontal page scroll.

#### Proposed Requirements (`S30-REQ-*`) & Acceptance Criteria (`S30-AC-*`)

| ID | Traces To | Requirement Summary | Acceptance Criterion (`S30-AC-*`) |
| --- | --- | --- | --- |
| `S30-REQ-1` | `S30-UN-1` | `BottomPanel` defaults collapsed (`30px` strip), shows live error/warning count badge on `Diagnostics`, and auto-expands on tab activation or error action. | `S30-AC-1`: Clean start renders `BottomPanel` at `30px` (`bottomCollapsed: true`); badge displays live error/warning counts; clicking/activating any tab or error action expands `BottomPanel` without moving canvas nodes. |
| `S30-REQ-2` | `S30-UN-1`, `S30-UN-3` | `EditorPane` defaults to `26%` (`minSize: 220`, `maxSize: 520`), collapses cleanly via header toggle pill, `Ctrl/Cmd+B`, Command Palette, separator `Enter`, or drag, and isolates hidden controls from Tab order. | `S30-AC-2`: Default `sourceWidthPercent` is `26`; toggling via `Source` pill or `Ctrl/Cmd+B` collapses/restores width without losing source text or history; collapsed controls are unreachable by `Tab`; `Welcome -> Blank` ensures Source expands before focus. |
| `S30-REQ-3` | `S30-UN-1`, `REQ-C1` | `coral.workspace.v1` persists `sourceCollapsed` alongside existing layout fields and migrates legacy 8-key `v1` payloads non-destructively. | `S30-AC-3`: Fresh loads use `{ sourceWidthPercent: 26, bottomCollapsed: true, sourceCollapsed: false }`; valid 8-key `v1` payloads keep stored widths/collapse state with `sourceCollapsed: false`; invalid/extra keys still fall back safely. |
| `S30-REQ-4` | `S30-UN-1`, `S30-UN-3` | `AppHeader` compacts to `44px` (`min-height: 44px`, `>= 34px` targets), and `.coral-document-summary` merges into the right side of `BottomPanel`'s strip. | `S30-AC-4`: `AppHeader` height measures `44px` at `1x` scale; `.coral-document-summary` sits inside `BottomPanel`'s header strip, keeps full node/edge/notation DOM text, and never clips tabs at `800px`–`1440px` or `2x` text scale. |
| `S30-REQ-5` | `S30-UN-2`, `REQ-B4` | Post-mount / scene-ready initial `fitView` wires `fitViewOnLoad`, caps auto-fit at `maxZoom: 1.0`, applies `controlSafeFitPadding(..., 24)` (`padding: 0.08` fallback), and keeps interactive `Zoom in` uncapped (`<= 2.0`). | `S30-AC-5`: On startup and document open, initial fit executes once after layout/scene settle with `zoom <= 1.0` and all node centers clear of canvas overlays by `>= 24px`; manual `Zoom in` still scales past `100%`; subsequent source edits preserve camera. |
| `S30-REQ-6` | `S30-UN-2` | Blank documents (`nodes.length === 0`) initialize at `{ x: 0, y: 0, zoom: 1 }` (`100%` zoom), including after viewing a zoomed-out diagram. | `S30-AC-6`: Empty `.coral` documents and `Welcome -> Blank diagram` report `100%` in `[aria-label="Current zoom"]` regardless of prior document zoom. |
| `S30-REQ-7` | `S30-UN-3`, `REQ-C3` | Chrome compacting preserves header Tab reachability (`<= 12` Tabs from `Document name` to `DSL editor`), `2x` text enlargement operability, and zero CSS artwork leakage. | `S30-AC-7`: `e2e/editor.spec.ts`, `e2e/acceptance028-visual-accessibility.spec.ts`, `userSymbolStylesheetGuard029.test.ts`, and `e2e/support/sceneContract.ts` pass at `800x600`, `1024x768`, `1280x800`, and `1440x900`. |

### 2.3 Architecture Read & Fit Check

- **Shell / Coordinator Separation (`dev/ARCHITECTURE.md`, `R-037`):**
  [App.tsx](../../../../packages/diagram-editor/src/App.tsx) stays a thin
  `<= 500`-line wrapper calling `useEditorController()` and rendering
  `<AppView />`.
  [useEditorController.ts](../../../../packages/diagram-editor/src/useEditorController.ts)
  remains the single owner of workspace preferences, global shortcuts (`Ctrl/Cmd+B`),
  Command Palette commands, `Welcome -> Blank` flow, `documentKeyRef`, and
  `userPreferences.fitViewOnLoad`.
  [AppView.tsx](../../../../packages/diagram-editor/src/AppView.tsx) remains
  presentational, owning only `react-resizable-panels` imperative refs and
  ResizeObserver measurements.
- **Strict `coral.workspace.v1` Schema:**
  [workspacePreferences.ts](../../../../packages/diagram-editor/src/workspacePreferences.ts)
  currently rejects any `coral.workspace.v1` object whose `Object.keys()` does
  not match `WORKSPACE_PREFERENCE_KEYS` (`8` keys) exactly, and tests in
  `workspacePreferences.test.tsx` verify that `version: 2` or extra keys fall
  back to defaults. Existing E2E specs (`editor-interaction-regression.spec.ts`,
  `ai-deferral029.spec.ts`) seed 8-key `v1` payloads directly into
  `localStorage`. Keeping `version: 1` and `WORKSPACE_PREFERENCES_KEY =
  'coral.workspace.v1'` while adding `sourceCollapsed: boolean` via additive
  8-key -> 9-key migration in `validatedWorkspacePreferences` preserves
  existing user data and E2E fixtures cleanly.
- **Selector & Layout Contracts:**
  - [sceneContract.ts](../../../../e2e/support/sceneContract.ts) and
    `largeDocumentContract.ts` query `page.locator('.coral-document-summary')`
    for `'350 nodes'` and `'350 edges'` and assume top/bottom chrome clearance
    (`rect.top >= 48 && rect.bottom <= innerHeight - 48`). Moving
    `.coral-document-summary` inside `BottomPanel`'s `30px` top strip keeps
    it always visible whether `BottomPanel` is collapsed or expanded, and
    reducing chrome height (`44px` top, `30px` bottom) stays comfortably within
    the `>= 48px` hit-test band.
  - [acceptance028-visual-accessibility.spec.ts](../../../../e2e/acceptance028-visual-accessibility.spec.ts)
    verifies `[role="tablist"][aria-label="Bottom panel tabs"]` visibility on
    load, manual ARIA tab activation (`End` then `Enter` on `Activity Log`),
    keyboard `Tab`/`Arrow` navigation, and `2x` text enlargement at `1024x768`.
  - [visual-system.css](../../../../packages/diagram-editor/src/visual-system.css)
    is scanned by `userSymbolStylesheetGuard029.test.ts` (`matchesArtwork029`)
    so no new selector may match SVG drawing tags without a `.coral-*` class
    or `[data-*]` scope.

### 2.4 Initial Design Draft

1. **Workspace Preferences (`workspacePreferences.ts`):**
   - Update `DEFAULT_WORKSPACE_PREFERENCES` to `sourceWidthPercent: 26`,
     `bottomCollapsed: true`, `sourceCollapsed: false`.
   - Add `'sourceCollapsed'` to `WORKSPACE_PREFERENCE_KEYS` (`9` keys total).
   - In `validatedWorkspacePreferences`: accept either the 9-key `v1` shape
     (`typeof value.sourceCollapsed === 'boolean'`) or a legacy exact 8-key
     `v1` shape (`sourceCollapsed` omitted -> normalized to `false`), while
     still rejecting any unknown keys, invalid types, or `version !== 1`.
   - Keep `saveWorkspacePreferences` emitting the full 9-key `v1` payload.
2. **Default-Collapsed `BottomPanel` & Merged Summary (`BottomPanel.tsx`, `AppView.tsx`):**
   - Render the `.coral-document-summary` element (`role="status"`) at the
     right edge (`margin-left: auto`) of `BottomPanel`'s header bar (which
     remains visible at `30px` height in both collapsed and expanded states).
   - Compute live error and warning counts on the `Diagnostics` tab from
     `diagnosticEntries` plus deduplicated blocking/warning `parseErrors`
     (passed via optional prop so syntax/layout issues stay visible even when
     `EditorPane` is collapsed). Display an explicit severity badge (`✗ N` /
     `⚠ M` or combined count pill with `aria-label` so state never relies on
     color alone). When counts are `0`, render plain `Diagnostics` text.
   - Auto-expand `BottomPanel` when: (a) clicking or pressing `Enter`/`Space`
     on any tab while `collapsed === true` (including the already-selected
     `Diagnostics` tab), or (b) activating an error action (`Check conformance`,
     `Ask AI about diagnostic`, `Fix source error`, or a new `"Show diagnostics"`
     action in `EditorPane` / Command Palette).
   - Remove the standalone `<div className="coral-document-summary">` below
     `<Group id="workspace-vertical">` in `AppView.tsx`.
3. **Collapsible `EditorPane` (`AppView.tsx`, `AppHeader.tsx`, `useEditorController.ts`):**
   - Add `sourceCollapsed` + `onToggleSource` to `useEditorController` (`header`
     and `editor` surfaces), `AppHeader` (`Source` toggle pill with
     `aria-pressed={!sourceCollapsed}`, class `coral-source-toggle`, always
     visible at `>= 800px`), and Command Palette (`Toggle Source Pane`,
     shortcut `Ctrl+B`, category `View`).
   - Register `Ctrl/Cmd+B` in `useEditorController`'s global `keydown` listener
     (skipping `AltGraph`, `isComposing`, `altKey`, `shiftKey`).
   - Update `<Panel id="source">` in `AppView.tsx` to:
     `collapsible`, `collapsedSize={0}`, `minSize={220}`, `maxSize={520}`,
     `defaultSize={sourceCollapsed ? '0%' : `${editorWidthPct}%`}` (matching
     `Group` `defaultLayout`), and wrap `EditorPane` content with
     `hidden={sourceCollapsed}` (or `inert` + `display: none`) so collapsed
     controls cannot trap or hijack `Tab` focus.
   - Manage focus cleanly: when collapsing while focus is inside
     `[aria-label="DSL editor region"]`, move focus to
     `[aria-label="Diagram editor"]` or the `Source` header toggle; in
     `handleWelcomeBlank`, ensure `setSourceCollapsed(false)` before focusing
     `DSL editor`.
4. **Compact `44px` `AppHeader` (`AppHeader.tsx`, `visual-system.css`):**
   - Update `.coral-app-header` in `visual-system.css` from `min-height: 50px`
     to `min-height: 44px` (retaining `height: auto !important` for `2x` text
     scale resilience) and update `AppHeader.tsx` inline style from
     `padding: '8px 16px'`, `height: '48px'` to `padding: '4px 12px'`,
     `minHeight: '44px'`. Keep `.coral-button` / `.coral-document-name` at
     `min-height: 34px` (`34 + 8 + 1px border = 43px -> 44px`).
5. **Post-Mount / Scene-Ready `fitView` & Blank `100%` Zoom (`CanvasPane.tsx`, `useEditorController.ts`):**
   - Wire `fitViewOnLoad: userPreferences.fitViewOnLoad` and
     `documentKey: documentKeyRef.current` from `useEditorController` into
     `canvas` props (`CanvasPaneProps`).
   - Update `FIT_VIEW_OPTIONS` to `{ padding: 0.08, maxZoom: 1.0 }`.
   - Remove the always-on `fitView` boolean prop on `<ReactFlow>` and pass
     `defaultViewport={{ x: 0, y: 0, zoom: 1 }}` instead (keeping `<ReactFlow>`
     interactive `maxZoom` at default `2` so manual `Zoom in` can exceed `100%`).
   - Add an inner `<CanvasViewportController />` inside `<ReactFlowProvider>`
     that watches `documentKey`, `isLoading`, `updateStatus`, `nodes.length`,
     `scene028`, `sceneError028`, and `fitViewOnLoad`: once per `documentKey`,
     after `!isLoading` and `updateStatus === null` and `onInit` +
     `requestAnimationFrame`, run:
     - If `nodes.length === 0`:
       `setViewport?.({ x: 0, y: 0, zoom: 1 }, { duration: 0 })`.
     - Else if `fitViewOnLoad`: measure `.react-flow` and visible overlays
       (`.coral-canvas-toolbar`, `.react-flow__minimap`,
       `[aria-label="Properties panel"]`, and top-right `Style` `<label>`),
       compute `controlSafeFitPadding(canvasRect, overlays, 24)` (falling back
       to `0.08` when `canvasRect.width === 0`), and call `fitView` with
       `{ padding, minZoom: MIN_CANVAS_ZOOM, maxZoom: 1.0, duration: 0 }`.
     - Else (`!fitViewOnLoad`):
       `setViewport?.({ x: 0, y: 0, zoom: 1 }, { duration: 0 })`.

### 2.5 Challenging Aspects & Research Findings

Web research (`react-resizable-panels` v4 imperative collapse & `@xyflow/react`
v12 async `fitView`) combined with direct inspection of installed
`react-resizable-panels@4.13.1` and `@xyflow/react@12.11.6` sources surfaced
five concrete traps:

1. **`react-resizable-panels` `setLayout` vs `collapse()` race & `0%` overwrite:**
   - **Research/Library Finding:** In `react-resizable-panels` v4, `Group`
     imperative `setLayout({ source: pct, canvas: 100 - pct })` immediately
     overrides a collapsed panel back to `pct`. Furthermore, dragging a
     `collapsible` panel's `Separator` past `collapsedThreshold` or pressing
     `Enter`/`Home` on the `Separator` fires `onLayoutChanged` with
     `meta.isUserInteraction === true` and `layout.source === 0`.
   - **Trap in `AppView.tsx`:** Currently `AppView.tsx` unconditionally runs
     `sourceGroupRef.current?.setLayout(...)` on `editorWidthPct` changes and
     unconditionally writes `workspace.onSourceWidthChange(layout.source)` on
     user interaction. Without guarding both, drag-collapsing would overwrite
     `sourceWidthPercent` with `0`, and `setLayout` would immediately force
     `#source` back open!
   - **Approach:** Follow `#bottom`'s proven pattern: in `#workspace-horizontal`
     `onLayoutChanged`, inspect `sourcePanelRef.current.isCollapsed()`, sync
     `sourceCollapsed` if changed, and call `workspace.onSourceWidthChange`
     ONLY when `!collapsed && layout.source > 0`. In the sync `useEffect`, call
     `sourcePanelRef.current?.collapse()` when `sourceCollapsed` is true, and
     only call `expand()` + `setLayout(...)` when `sourceCollapsed` is false.
2. **React Flow declarative `fitView` timing, async ELK, & double-jump flicker:**
   - **Research/Library Finding:** `@xyflow/react` initializes internal
     `fitViewQueued: true` once at store creation and resolves `fitViewport`
     with the static `fitViewOptions` prop inside `setNodes` or
     `updateNodeInternals`, then clears `fitViewQueued: false`. Subsequent
     prop-unchanged renders (`openFile`, Welcome examples, Blank diagram) never
     re-run declarative `fitView`; calling `fitView` immediately inside `onInit`
     runs before async ELK layout or overlay measurement, causing either a
     no-op on `nodes = []` or a two-step viewport jump when overlay insets
     apply later; and `fitViewport` returns early on `nodes.size === 0`, leaving
     stale zoom from a prior diagram active on a newly opened Blank diagram.
   - **Approach:** Drop the always-on `fitView` prop in favor of
     `defaultViewport={{ x: 0, y: 0, zoom: 1 }}` plus a one-shot
     `documentKey`-scoped `CanvasViewportController` effect scheduled via
     `requestAnimationFrame` only after `!isLoading && !updateStatus` and
     React Flow `onInit`.
3. **Mocked React Flow unit-test compatibility (`StoreContext`):**
   - **Repo Finding:** `App.test.tsx` and `CanvasPane.test.tsx` mock
     `ReactFlowProvider` as `({ children }) => <div>{children}</div>` and
     `useReactFlow` without `setViewport` or `viewportInitialized`. Calling
     `useNodesInitialized()` or `useStore()` from real `@xyflow/react` would
     throw `"not used zustand provider"` in unit tests.
   - **Approach:** Use `onInit` + `useReactFlow()` with optional chaining
     (`setViewport?.(...)`, `viewportInitialized !== false`) and `nodes` /
     `isLoading` / `scene028` props instead of `useStore` / `useNodesInitialized`.
4. **Collapsed `BottomPanel` strip crowding at `800–1100px` and `2x` text scale:**
   - **Repo Finding:** `acceptance028-visual-accessibility.spec.ts` scales all
     text to `2x` at `1024x768` and verifies `Activity Log` and header controls
     remain visible and clickable. A rigid `height: 30px; overflow: hidden` or
     non-shrinking `.coral-document-summary` would clip tabs or overflow `800px`.
   - **Approach:** Give `.coral-bottom-panel__header` `min-height: 30px`, keep
     `.coral-tab-list` `flex-shrink: 0`, style `.coral-document-summary` with
     `min-width: 0; flex: 0 1 auto; overflow: hidden; text-overflow: ellipsis;`
     and `white-space: nowrap` plus a full `title` attribute (keeping full
     text in the DOM for `sceneContract.ts` and screen readers), and allow
     `#bottom` collapsed height to adapt if enlarged font scale pushes strip
     height above `30px` (or ensure tab controls stay unclipped at `1x`).
5. **`AppHeader` 12-Tab focus reachability budget (`e2e/editor.spec.ts:686-703`):**
   - **Repo Finding:** `e2e/editor.spec.ts` asserts that pressing `Tab` `12`
     times from `Document name` reaches the `DSL editor` `<textarea>`.
     Currently `10` Tab stops sit between `Document name` and `DSL editor`.
     Adding the `Source` toggle pill brings it to `11` (`<= 12`), whereas
     adding two header buttons would break `editor.spec.ts`.
   - **Approach:** Place exactly one new focusable control (`Source` pill) in
     `AppHeader` (after `Preferences` / beside `Properties`, keeping it visible
     at `>= 800px`), preserving Tab reachability within `11` presses.

### 2.6 Architectural-Fit Check & Revised Design Draft

Re-checking the initial draft against the findings above yields four design
tightenings before implementation:

1. **Controller-Owned Collapse & Blank-Focus Synchronization:**
   `useEditorController` owns `sourceCollapsed` (synced to `workspaceStore`),
   handles `Ctrl/Cmd+B`, exposes `toggle-source` in Command Palette, and sets
   `sourceCollapsed: false` inside `handleWelcomeBlank` before queuing
   `focusSourceAfterWelcomeRef`. `AppView` mirrors `sourceCollapsed` onto
   `<Panel id="source">` and tracks `onLayoutChanged` transitions back into
   `workspaceStore` without touching `sourceWidthPercent` when collapsed.
2. **Error/Warning Badge Aggregation Across `parseErrors` + `diagnosticEntries`:**
   Because `EditorPane` can now collapse to `0px`, hiding its `status-bar`,
   `AppView` / `useEditorController` passes `diagnosticSummary` (blocking error
   count and warning count across `diagnosticEntries` and deduplicated
   `parseErrors`) into `BottomPanel`. `BottomPanel` renders:
   - Exact plain `'Diagnostics'` text when `errorCount`, `warningCount`, and
     `infoCount` are all `0` (matching `BottomPanel.test.tsx:242`).
   - A structured badge with accessible text when counts `> 0`, keeping
     `Diagnostics` as the leading tab name prefix so Playwright selectors
     `{ name: 'Diagnostics' }` and `{ name: /^Diagnostics/ }` keep matching.
   - Keyboard `Enter`/`Space` on a focused collapsed tab trigger (even if
     already active!) expands `BottomPanel` cleanly.
3. **Top-Right `Style` Control Included in Initial & Manual Fit Overlays:**
   `CanvasPane`'s `Style` `<label>` sits at `top: 8px, right: 8px` over the
   canvas. Give it a class/attribute (`data-coral-canvas-overlay="style"`) and
   include `[toolbar, minimap, properties, styleOverlay]` in both initial
   post-mount `fitToVisibleCanvas` (`margin = 24`, `maxZoom: 1.0`) and
   manual `Fit diagram to view` (`margin = 16`, uncapped `maxZoom` or `MIN_CANVAS_ZOOM`).
   On initial mount, if `canvasRect.width === 0` (unit tests), fall back to
   `FIT_VIEW_OPTIONS = { padding: 0.08, maxZoom: 1.0 }`.
4. **CSS Compliance with `userSymbolStylesheetGuard029.test.ts`:**
   All new rules in `visual-system.css` (`.coral-app-header`,
   `.coral-bottom-panel__bar`, `.coral-bottom-panel__badge`,
   `.coral-document-summary`, `.coral-source-toggle`) use `.coral-*` class
   selectors only — zero bare SVG/element selectors that could violate
   `matchesArtwork029`.

### 2.7 Prerequisite Work & Impacted Tests Surfaced for the Next Reviewer

During execution, the implementer/reviewer MUST update or verify these existing
files whose `0.2.17` assertions assume the old defaults:

- [workspacePreferences.test.tsx](../../../../packages/diagram-editor/test/workspacePreferences.test.tsx):
  update default assertions (`sourceWidthPercent: 26`, `bottomCollapsed: true`,
  `sourceCollapsed: false`), add 8-key -> 9-key legacy `v1` migration tests,
  and adjust `{ bottomCollapsed: false }` assertions against `changedPreferences()`.
- `packages/diagram-editor/test/useEditorController.test.tsx`: line `1880`
  currently asserts `onToggleDiagnostics()` flips `false -> true`; update to
  reflect `bottomCollapsed: true` starting default (`true -> false`), and add
  `Ctrl/Cmd+B` + `Welcome -> Blank` expand tests.
- [BottomPanel.test.tsx](../../../../packages/diagram-editor/test/BottomPanel.test.tsx):
  verify line `209` (`diagTab.textContent` with error/warning badge) and add
  tests for error/warning counts, `.coral-document-summary` slot, and
  keyboard/click auto-expand on collapsed active tab.
- [AppHeader.test.tsx](../../../../packages/diagram-editor/test/components/AppHeader.test.tsx):
  add tests for `Source` toggle pill (`sourceCollapsed`, `onToggleSource`) while
  preserving `responsiveItems` exact list (`Load`, `Command palette`, `Help`,
  `About Coral`, `Preferences`, `Hide Properties`).
- [App.test.tsx](../../../../packages/diagram-editor/test/App.test.tsx):
  verify `shell layout` characterization with `BottomPanel` starting collapsed,
  `Source` collapsing cleanly, and `.coral-document-summary` inside bottom strip.
- [CanvasPane.test.tsx](../../../../packages/diagram-editor/test/components/CanvasPane.test.tsx):
  verify `useReactFlow` mocks work without `setViewport`/`viewportInitialized`
  and add tests for `FIT_VIEW_OPTIONS`, `controlSafeFitPadding(..., 24)`,
  `maxZoom: 1.0`, `fitViewOnLoad: false`, and blank-document `100%` zoom.
- Existing E2E suite checks (verify green, no regressions):
  `e2e/editor.spec.ts` (`12`-Tab reachability),
  `e2e/acceptance028-visual-accessibility.spec.ts` (collapsed `BottomPanel` +
  `2x` text scale at `1024x768`), `e2e/acceptance028-conformance-preference.spec.ts`,
  `e2e/interchange-gestures029.spec.ts`, `e2e/slice55-open.spec.ts`,
  `e2e/slice40-guidance.spec.ts`, `e2e/renderer028-fit.spec.ts`,
  `e2e/editor-interaction-regression.spec.ts` (8-key `v1` payload),
  `e2e/ai-deferral029.spec.ts` (8-key `v1` payload), and
  `e2e/support/sceneContract.ts`.

---

## 3. Full Actionable Slice Plan

### Phase 0 — Pre-Implementation Reconciliation & Review Gate

1. Reconcile this draft plan against `dev/0.2.18` HEAD (confirming any Slice 10
   or Slice 20 commits on the branch) and check `npm run test:run -w @coral-viz/diagram-editor`
   baseline.
2. Run a **Max-tier** critical plan and design review subagent against this
   plan (`1` `FIX-1` cycle allowed). Address any findings before writing product
   code.
3. Commit finalized plan updates if requested by release governance.

### Phase 1 — Workspace Preferences & Controller State (TDD RED -> GREEN)

**Target files:**
- `packages/diagram-editor/src/workspacePreferences.ts`
- `packages/diagram-editor/src/useEditorController.ts`
- `packages/diagram-editor/test/workspacePreferences.test.tsx`
- `packages/diagram-editor/test/useEditorController.test.tsx`

**Steps:**
1. **RED:** Update `workspacePreferences.test.tsx` with failing assertions for
   `sourceWidthPercent: 26`, `bottomCollapsed: true`, `sourceCollapsed: false`,
   non-destructive 8-key legacy `v1` migration, invalid `sourceCollapsed`
   rejection, and unknown-key rejection. Add tests in `useEditorController.test.tsx`
   for `sourceCollapsed`, `Ctrl/Cmd+B`, Command Palette `toggle-source`,
   `Welcome -> Blank` auto-expanding collapsed Source, `canvas.documentKey`,
   and `canvas.fitViewOnLoad`.
2. **GREEN (`workspacePreferences.ts`):**
   - Add `readonly sourceCollapsed: boolean;` to `WorkspacePreferences`.
   - Set `DEFAULT_WORKSPACE_PREFERENCES` (`sourceWidthPercent: 26`,
     `bottomCollapsed: true`, `sourceCollapsed: false`).
   - Update `WORKSPACE_PREFERENCE_KEYS` and `validatedWorkspacePreferences` to
     accept exact 9-key `v1` payloads and migrate exact 8-key `v1` payloads by
     defaulting `sourceCollapsed: false`.
3. **GREEN (`useEditorController.ts`):**
   - Expose `sourceCollapsed`, `onToggleSource`, and `onSourceCollapsedChange`
     through `header`, `editor`, and `workspace`.
   - Wire `Ctrl/Cmd+B` (`!e.altKey && !e.shiftKey && e.key.toLowerCase() ===
     'b'`) in `handleKeyDown` and add `toggle-source` to `commands` (`Ctrl+B`,
     `View`).
   - In `handleWelcomeBlank`, set
     `workspaceStore.update({ sourceCollapsed: false })` before queuing
     `focusSourceAfterWelcomeRef`.
   - Pass `documentKey: documentKeyRef.current`,
     `fitViewOnLoad: userPreferences.fitViewOnLoad`, and
     `diagnosticSummary` (error/warning counts across `diagnosticEntries` +
     `parseErrors`) to view props.
4. Run targeted unit tests (`test/workspacePreferences.test.tsx`,
   `test/useEditorController.test.tsx`, and `test/aiDeferral029.test.ts`) via
   `npm run test:run -w @coral-viz/diagram-editor`.

### Phase 2 — Compact Chrome: `44px` `AppHeader`, Collapsed `BottomPanel` & Collapsible `EditorPane` (TDD RED -> GREEN)

**Target files:**
- `packages/diagram-editor/src/components/AppHeader.tsx`
- `packages/diagram-editor/src/BottomPanel.tsx`
- `packages/diagram-editor/src/components/EditorPane.tsx`
- `packages/diagram-editor/src/AppView.tsx`
- `packages/diagram-editor/src/visual-system.css`
- `packages/diagram-editor/test/components/AppHeader.test.tsx`
- `packages/diagram-editor/test/BottomPanel.test.tsx`
- `packages/diagram-editor/test/App.test.tsx`

**Steps:**
1. **RED:** Write failing component tests for:
   - `AppHeader` `Source` toggle pill (`aria-pressed`, `onToggleSource`,
     `44px` height class/styles, preserved `More` responsive items).
   - `BottomPanel` live error/warning count badge (`Diagnostics` text at `0`,
     explicit count + accessible label at `> 0`), `Enter`/`Space` auto-expand
     on collapsed active tab, and `.coral-document-summary` slot in the strip.
   - `App` characterization (`BottomPanel` starts collapsed with tabs + summary
     visible; toggling Source collapses `#source` without overwriting
     `sourceWidthPercent` with `0` and hides collapsed controls from Tab order).
2. **GREEN (`AppHeader.tsx` + `visual-system.css`):**
   - Set `.coral-app-header` `min-height: 44px` (`height: auto !important`),
     compact padding (`4px 12px`), and render `.coral-source-toggle` pill
     (`Source`, `aria-pressed={!sourceCollapsed}`, `title="Toggle Source Pane (Ctrl+B)"`).
3. **GREEN (`BottomPanel.tsx` + `visual-system.css`):**
   - Accept optional `documentSummary?: ReactNode` and
     `diagnosticCounts?: { errors: number; warnings: number; notes?: number }`
     (defaulting from `diagnosticEntries` when omitted).
   - Style the top bar (`.coral-bottom-panel__bar`) at `min-height: 30px`,
     render the severity badge inside the `Diagnostics` tab trigger, handle
     `onKeyDown` `Enter`/`Space` when `collapsed` so activating the already
     selected tab expands the panel, and place `documentSummary` at the right
     side (`min-width: 0; flex: 0 1 auto; overflow: hidden;
     text-overflow: ellipsis; white-space: nowrap;`).
   - Add responsive `@media (max-width: 1100px)` rules so the strip handles
     `800–1100px` and `2x` text scale cleanly without hiding `Diagnostics` /
     `Activity Log` tabs or stripping `.coral-document-summary` text from DOM.
4. **GREEN (`AppView.tsx` + `EditorPane.tsx`):**
   - Move `<div role="status" className="coral-document-summary">` from the
     bottom of `AppView.tsx` into `BottomPanel`'s `documentSummary` prop.
   - Update `<Panel id="source">` to `collapsible`, `collapsedSize={0}`,
     `minSize={220}`, `maxSize={520}`, `defaultSize={sourceCollapsed ? '0%' : `${editorWidthPct}%`}`.
   - Guard `#workspace-horizontal` `onLayoutChanged`, `resizePanelFromKeyboard`,
     and the sync `useEffect` so collapsing never corrupts `sourceWidthPercent`
     and `setLayout` never overrides `sourceCollapsed === true`.
   - Apply `hidden={sourceCollapsed}` (plus focus handoff to `Diagram editor`
     if focus was inside `DSL editor region` on collapse) so collapsed Source
     never captures `Tab`.
5. Run unit tests including `userSymbolStylesheetGuard029.test.ts` and
   `App.boundary.test.ts`.

### Phase 3 — Post-Mount / Scene-Ready `fitView`, `controlSafeFitPadding` & `100%` Blank Zoom (TDD RED -> GREEN)

**Target files:**
- `packages/diagram-editor/src/components/CanvasPane.tsx`
- `packages/diagram-editor/src/fitInsets.ts`
- `packages/diagram-editor/test/components/CanvasPane.test.tsx`
- `packages/diagram-editor/test/fitInsets.test.ts`

**Steps:**
1. **RED:** Write failing tests in `CanvasPane.test.tsx` and `fitInsets.test.ts`:
   - `FIT_VIEW_OPTIONS` equals `{ padding: 0.08, maxZoom: 1.0 }`.
   - Initial mount waits until `!isLoading` and `updateStatus === null`, then
     calls `fitView` with `controlSafeFitPadding(..., 24)` (or `0.08` fallback)
     and `maxZoom: 1.0` once per `documentKey`.
   - Blank document (`nodes.length === 0`, `!isLoading`, `!updateStatus`)
     calls `setViewport({ x: 0, y: 0, zoom: 1 }, { duration: 0 })`.
   - `fitViewOnLoad: false` skips `fitView` and sets `{ x: 0, y: 0, zoom: 1 }`.
   - Subsequent node/source updates with the same `documentKey` do NOT re-run
     initial `fitView`.
2. **GREEN (`CanvasPane.tsx`):**
   - Add `documentKey?: number` and `fitViewOnLoad?: boolean` (`default true`)
     to `CanvasPaneProps`.
   - Mark the top-right `Style` `<label>` with `data-coral-canvas-overlay="style"`
     and share an overlay-rect collector covering `.coral-canvas-toolbar`,
     `.react-flow__minimap`, `[aria-label="Properties panel"]`, and
     `[data-coral-canvas-overlay="style"]`.
   - Update `FIT_VIEW_OPTIONS` to `{ padding: 0.08, maxZoom: 1.0 }`.
   - Pass `defaultViewport={{ x: 0, y: 0, zoom: 1 }}` (no always-on `fitView`
     prop) and mount `<CanvasViewportController />` inside `<ReactFlowProvider>`
     using `onInit` + `useReactFlow()` (optional-chained) +
     `requestAnimationFrame` cleanup so initial framing happens in one paint
     without flicker and never caps manual `Zoom in`.
3. Run targeted canvas tests (`test/components/CanvasPane.test.tsx`,
   `test/components/CanvasPane.renderStability.test.tsx`, and
   `test/fitInsets.test.ts`) via `npm run test:run -w @coral-viz/diagram-editor`.

### Phase 4 — Playwright E2E Layout, Interaction & Accessibility Specs

**Target files:**
- New spec `e2e/slice30-layout-overhaul.spec.ts`
- Verify existing `e2e/*.spec.ts` against built `@coral-viz/diagram-editor`

**Steps:**
1. Author `e2e/slice30-layout-overhaul.spec.ts` covering:
   - Startup defaults at `1280x800`, `1440x900`, `1024x768`, and `800x600`:
     `AppHeader` height `44px`, `BottomPanel` collapsed at `30px` (`tabpanel`
     hidden), `.coral-document-summary` inside bottom strip without horizontal
     page overflow or clipped tabs, and `EditorPane` width at `26%` (clamped
     to `>= 220px` at `800x600`).
   - Collapsing/expanding `EditorPane` via `Source` header pill, `Ctrl+B`,
     Command Palette, and separator `Enter`, verifying persistence across reload,
     non-destructive migration of a seeded 8-key `coral.workspace.v1` payload,
     Tab focus exclusion while collapsed, and `Welcome -> Blank` auto-expand.
   - `BottomPanel` live error/warning badge updates on syntax/edge errors and
     auto-expand on tab click, keyboard `Enter`, and error actions.
   - Initial `fitView` capped at `<= 100%` on the startup `5`-node diagram,
     `100%` zoom on `Blank diagram` (even after viewing a zoomed-out `20`-node
     diagram), `Zoom in` exceeding `100%`, `fitViewOnLoad: false` preference,
     and zero node/overlay intersection across light and dark themes.
2. Build `@coral-viz/diagram-editor` (`npm run build -w @coral-viz/diagram-editor`)
   and execute Playwright specs.

### Phase 5 — Blast-Radius Check, Code Review & Verification Matrix

1. **Pro-tier** code review subagent audits the full diff across
   `packages/diagram-editor` and `e2e/` for architecture boundary adherence,
   focus safety, preference migration edge cases, and React Flow stability.
2. **Standard-tier** verification subagent runs the complete verification
   matrix below after the final edit.
3. Confirm `packages/render` and `packages/browser` have zero modified bytes
   (`<= 816 KiB` browser ceiling preserved).

| Check | Command | Pass Criterion |
| --- | --- | --- |
| Editor unit suite | `npm run test:run -w @coral-viz/diagram-editor` | `100%` pass, `0` skipped |
| Workspace typecheck | `npm run typecheck -w @coral-viz/diagram-editor` | `0` TS errors |
| ESLint | `npm run lint` | `0` errors |
| Editor build | `npm run build -w @coral-viz/diagram-editor` | Clean Vite build |
| Slice 30 E2E matrix | `npx playwright test e2e/slice30-layout-overhaul.spec.ts` | All viewports (`800x600`–`1440x900`) & themes pass |
| Regression E2E suite | `npx playwright test e2e/acceptance028-visual-accessibility.spec.ts e2e/editor.spec.ts e2e/renderer028-fit.spec.ts e2e/slice40-guidance.spec.ts e2e/slice55-open.spec.ts e2e/acceptance028-conformance-preference.spec.ts e2e/interchange-gestures029.spec.ts e2e/editor-interaction-regression.spec.ts e2e/ai-deferral029.spec.ts e2e/acceptance028-startup-source.spec.ts e2e/acceptance028-empty-source.spec.ts` | `100%` pass (`0` regressions) |
| Scene contract | `npx playwright test e2e/slice028-scene-performance.spec.ts` | `.coral-document-summary` & drag/zoom contract pass |
| Docs & Markdown lint | `npm run lint:md && node scripts/check-markdown-links.mjs` | `0` errors |

---

## 4. Risks, Rollback & Durable Closure

### Risks & Mitigations

- **Risk:** `react-resizable-panels` v4 imperative `setLayout` overrides
  `collapse()` or drag-collapse saves `sourceWidthPercent: 0`.
  **Mitigation:** Unit-test and E2E-test drag-collapse -> reload -> expand
  round-trip and `AppView` `onLayoutChanged` guards explicitly.
- **Risk:** `2x` text scaling (`acceptance028-visual-accessibility.spec.ts`)
  clips `AppHeader` buttons or `BottomPanel` tabs when height is tightened.
  **Mitigation:** Use `min-height: 44px` (`height: auto !important`) on
  `.coral-app-header` and `min-height: 30px` on `.coral-bottom-panel__bar`
  with non-shrinking `.coral-tab-list`.
- **Risk:** Initial `fitView` fires before async ELK finishes or re-fires on
  normal typing, stealing the user's pan/zoom.
  **Mitigation:** Key one-shot framing strictly on `documentKey` +
  `!isLoading && !updateStatus`, verified by E2E source-edit camera invariance.

### Rollback

All Slice 30 changes sit strictly inside `@coral-viz/diagram-editor` and `e2e/`
with zero public package, language edition, or GraphIR schema impact. Legacy
`coral.workspace.v1` payloads remain backward-compatible, so reverting Slice 30
commits restores prior layout behavior cleanly without corrupting stored
preferences or user documents.

### Durable Status Record & Exit Criteria

- Write execution evidence, exact test outputs, and viewport/zoom measurements
  to `dev/releases/0.2.18/status/slice-30.md`.
- **Exit Criteria:**
  1. **Max-tier** plan/design review passed (`<= 1` `FIX-1` cycle).
  2. **Pro-tier** code review passed with zero unresolved findings.
  3. **Standard-tier** verification matrix (`unit`, `typecheck`, `lint`, `build`,
     E2E suite across `800x600`, `1024x768`, `1280x800`, `1440x900`, `lint:md`,
     link check) passes cleanly after final edit.
  4. `dev/releases/0.2.18/status/slice-30.md` written and verified.
