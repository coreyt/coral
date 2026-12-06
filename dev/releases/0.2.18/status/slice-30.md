# Coral 0.2.18 — Slice 30 Status Record

Status: **Complete (Verified)** — executed on `dev/0.2.18` in
`/mnt/data/worktrees/dev-0.2.18` per frozen
[Slice 30 Plan](../slice-30/plan.md) and
[Slice 10 Status](slice-10.md).

## 1. Completed Scope

- **Workspace Preferences & Controller State (`Phase 1`):**
  - Updated
    [workspacePreferences.ts](../../../../packages/diagram-editor/src/workspacePreferences.ts)
    defaults to `sourceWidthPercent: 26`, `bottomCollapsed: true`, and
    `sourceCollapsed: false` with additive 8-to-9-key `coral.workspace.v1`
    migration preserving legacy payloads while rejecting invalid or unknown
    keys.
  - Updated
    [useEditorController.ts](../../../../packages/diagram-editor/src/useEditorController.ts)
    to own `sourceCollapsed`, `onToggleSource`, `onSourceCollapsedChange`,
    global `Ctrl/Cmd+B` shortcut and Command Palette `toggle-source`,
    idempotent `onExpandDiagnostics`, stale-closure-safe
    `setDiagnosticsCollapsed`, `Welcome -> Blank` source auto-expand,
    deduplicated `sourceDiagnostics`, `documentKey`, and `fitViewOnLoad`.
- **Compact Chrome, Collapsed Bottom Strip & Collapsible Source (`Phase 2`):**
  - Compacted [AppHeader.tsx](../../../../packages/diagram-editor/src/components/AppHeader.tsx)
    and [visual-system.css](../../../../packages/diagram-editor/src/visual-system.css)
    to `44px` (`min-height: 44px`, `flex-wrap: wrap`) with the `Source` toggle
    pill while preserving the `<= 12`-Tab reachability budget and `matchesArtwork029`
    CSS scoping.
  - Updated [BottomPanel.tsx](../../../../packages/diagram-editor/src/BottomPanel.tsx)
    to start collapsed as a `>= 30px` strip with live severity badges
    (`✗ N` / `⚠ M`), deduplicated source/layout diagnostics, idempotent tab
    expand, and the merged `.coral-document-summary`.
  - Updated [AppView.tsx](../../../../packages/diagram-editor/src/AppView.tsx)
    and [EditorPane.tsx](../../../../packages/diagram-editor/src/components/EditorPane.tsx)
    to wrap `<EditorPane />` in `.coral-source-host[hidden]` (preventing Tab
    traps on collapse), observe `.coral-bottom-panel__bar` via `ResizeObserver`
    for dynamic `collapsedBottomPx >= 30`, and guard `#workspace-horizontal`
    `onLayoutChanged` and keyboard resize against overwriting
    `sourceWidthPercent` with `0`.
- **Post-Mount / Scene-Ready `fitView` & Blank `100%` Zoom (`Phase 3`):**
  - Updated [CanvasPane.tsx](../../../../packages/diagram-editor/src/components/CanvasPane.tsx)
    with `FIT_VIEW_OPTIONS = { padding: 0.08, maxZoom: 1.0 }`, shared 4-overlay
    `controlSafeFitPadding` including `[data-coral-canvas-overlay="style"]`,
    `defaultViewport={{ x: 0, y: 0, zoom: 1 }}`, and
    `<CanvasViewportController />` performing one-shot `documentKey`-scoped
    `requestAnimationFrame` framing (`zoom: 1` for blank documents or
    `fitViewOnLoad: false`, uncapped manual `Zoom in`).
- **E2E Coverage & Docs Promotion (`Phase 4`):**
  - Added
    [e2e/slice30-layout-overhaul.spec.ts](../../../../e2e/slice30-layout-overhaul.spec.ts)
    covering `800x600`, `1024x768`, `1280x800`, and `1440x900` viewports,
    light/dark themes, 8-key migration, focus safety, badge auto-expand, and
    initial/blank zoom contracts.
  - Updated [dev/ARCHITECTURE.md](../../../ARCHITECTURE.md) (`P4-05`, `<= 80`
    cols) and user reference docs
    [interface-regions.md](../../../../docs/use/reference/interface-regions.md),
    [keyboard-shortcuts.md](../../../../docs/use/reference/keyboard-shortcuts.md),
    and [preferences.md](../../../../docs/use/reference/preferences.md).
  - Promoted `P3-11` (`UN-01`, `UN-04`, `UN-12` in
    [user-needs.md](../../../requirements/user-needs.md)) and `P3-12`
    (`REQ-WS1` / `VerAC-WS1` in
    [system-requirements.md](../../../requirements/system-requirements.md) and
    [dev/requirements.md](../../../requirements.md), registered in
    `REQ_VERIFICATION_LEDGER` in
    [requirements-traceability.test.mjs](../../../../scripts/requirements-traceability.test.mjs)).

## 2. Verification Evidence

| Gate | Command / Scope | Result |
| --- | --- | --- |
| Editor build | `npm run build -w @coral-viz/diagram-editor` | **PASS** |
| Workspace typecheck | `npm run typecheck -w @coral-viz/diagram-editor` | **PASS** (`0` TS errors) |
| Unit + coverage | `npm run test:coverage -w @coral-viz/diagram-editor` | **PASS** (`139/139` files, `2,308` tests, `86.84%` Stmts) |
| Playwright E2E | `12` specs (incl. `slice30-layout-overhaul.spec.ts`) | **PASS** (`66/66` tests green) |
| ESLint | `npm run lint` | **PASS** (`0` errors) |
| Markdown lint | `npm run lint:md` | **PASS** (`0` issues repo-wide) |
| Docs & links | `npm run check:docs` + `node scripts/check-markdown-links.mjs` | **PASS** (`0` errors) |
| Requirements traceability | `node --test scripts/requirements-traceability.test.mjs` | **PASS** (`3/3` tests green) |
| Pro-tier code review | Full Slice 30 diff audit (`packages/diagram-editor`, `e2e/`, `dev/`, `docs/`, `scripts/`) | **PASS** |

## 3. Handoff Notes

- Zero changes to `@coral-viz/language`, `@coral-viz/render`,
  `@coral-viz/browser`, `@coral-viz/viz`, or `@coral-viz/mcp-server`.
- Step 1 layout and framing runway is ready for Slice 40 (deep-linked examples
  and Mermaid paste entry) and Slice 50 (starter `My Icons` packs).
