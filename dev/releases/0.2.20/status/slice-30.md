# Coral 0.2.20 — Slice 30 Status Record

Status: **Complete (Pro-Tier Code Review Approved)** — executed on branch
`dev/0.2.20` in `/mnt/data/worktrees/dev-0.2.20` above `d535b6bf`
([Slice 30 Plan](../slice-30/plan.md)).

## 1. Completed Scope

- **Plan Review & Lock (`df6881a7-0305-44f6-b091-8bb2334b971f`):**
  - Authored [slice-30/plan.md](../slice-30/plan.md), completed Max-tier
    adversarial plan review through `FIX-2` (`APPROVE`), and committed the
    approved plan at `d535b6bf`.
- **Workstream A — Unconditional Catalog, Pin-Aware Placement & StencilDock UI:**
  - Extended [authoringModel.ts](../../../../packages/diagram-editor/src/authoringModel.ts)
    to derive unconditional edition-aware stencil entries across `0.2.8`,
    `0.2.14`, and `0.2.17`, include `participant`/`actor` entries for
    `uml-sequence`, and preserve `My Icons` library and document `@symbol`
    entries (verified in
    [symbolPalette029.test.ts](../../../../packages/diagram-editor/test/symbolPalette029.test.ts)).
  - Added pin-aware placement and atomic 1-Undo insertion helpers in
    [sourceOwnedEdits028.ts](../../../../packages/diagram-editor/src/sourceOwnedEdits028.ts)
    (default `@ (x, y)` unpinned; `Shift`-drop / `Shift+click` / `Shift+Enter`
    appends `pinned`; top-level or `group`-only container fallback), verified in
    [sourceOwnedEdits028.test.ts](../../../../packages/diagram-editor/test/sourceOwnedEdits028.test.ts).
  - Implemented
    [StencilDock.tsx](../../../../packages/diagram-editor/src/components/StencilDock.tsx),
    layout/rail CSS in
    [visual-system.css](../../../../packages/diagram-editor/src/visual-system.css),
    and integrated `CORAL_STENCIL_MIME` (`application/x-coral-stencil`) drop
    handling, `SequencePane` drop/click parity, Command Palette toggle,
    Properties auto-collapse `< 1280px`, and shell file-drop isolation across
    [AppView.tsx](../../../../packages/diagram-editor/src/AppView.tsx),
    [CanvasPane.tsx](../../../../packages/diagram-editor/src/components/CanvasPane.tsx),
    [SequencePane.tsx](../../../../packages/diagram-editor/src/components/SequencePane.tsx),
    and [useEditorController.ts](../../../../packages/diagram-editor/src/useEditorController.ts).
  - Added unit and E2E suites in
    [StencilDock.test.tsx](../../../../packages/diagram-editor/test/StencilDock.test.tsx),
    [CanvasPaneDrop.test.tsx](../../../../packages/diagram-editor/test/CanvasPaneDrop.test.tsx),
    [useEditorController.test.tsx](../../../../packages/diagram-editor/test/useEditorController.test.tsx),
    and [e2e/slice30-stencil-palette.spec.ts](../../../../e2e/slice30-stencil-palette.spec.ts).
- **Workstream B — Docs, Design Authorities & Capability Contracts:**
  - Updated [place-and-edit-objects.md](../../../../docs/use/how-to/place-and-edit-objects.md),
    [get-started.md](../../../../docs/use/get-started.md),
    [interface-regions.md](../../../../docs/use/reference/interface-regions.md),
    [keyboard-shortcuts.md](../../../../docs/use/reference/keyboard-shortcuts.md),
    [capabilities.md](../../../../docs/use/reference/capabilities.md),
    [documentation-style.md](../../../documentation-style.md),
    [canvas-object-creation.md](../../../designs/canvas-object-creation.md),
    [editor-stencil-palette-and-layout.md](../../../designs/editor-stencil-palette-and-layout.md),
    [check-docs-structure.mjs](../../../../scripts/check-docs-structure.mjs),
    [canvas-creation-contract.test.mjs](../../../../scripts/canvas-creation-contract.test.mjs),
    and [capability-matrix.json](../../../../scripts/fixtures/capability-matrix.json)
    (`4` created files, `22` modified files prior to this status record).
- **Pro-Tier Adversarial Code Review (`4caf17c4-5faa-494f-a7c7-311cf1bfe8f9`):**
  - Initial review returned `REQUEST_CHANGES` (`2` P1, `2` P2, `5` Nits).
  - Applied `FIX-1`: cleared `unparsedUserTextRef.current` in `handleUndo` and
    `handleRedo` (`useEditorController.ts`), separated `sourceErrorsLocked` vs
    pending-update `stencilReadOnlyReason` messages, unified `SequencePane`
    sticky `Style` + `visible-update-status` container, synchronized
    `myIconsOpen` chevron with search auto-expand, added `event.repeat` guard
    in `StencilDock`, aligned `sceneError028` left inset in `CanvasPane`,
    updated `.coral-app-header` selector in `e2e/slice30-stencil-palette.spec.ts`,
    and added regression tests across `StencilDock.test.tsx`,
    `CanvasPane.test.tsx`, and `useEditorController.test.tsx`.
  - Independent Pro-tier re-review returned **`APPROVE`**.

## 2. Verification Evidence

| Check | Scope & Timing | Result |
| --- | --- | --- |
| Workspace build | `npm run build` (post-`FIX-1`) | **PASS** (exit `0`, all 6 packages + editor) |
| ESLint | `npm run lint` (post-`FIX-1`) | **PASS** (`0` errors, `125` pre-existing warnings) |
| API compat & types | `npm run api-compat` (post-`FIX-1`) | **PASS** (`62/62` API compat, `16/16` GraphIR adoption, full `typecheck`) |
| `@coral-viz/diagram-editor` tests | `npm run test:run -w @coral-viz/diagram-editor` (post-`FIX-1`) | **PASS** (`148/148` files, `2460` passed, `2` pre-existing skipped) |
| Browser payload | `npm run test:run -w @coral-viz/browser -- test/bundle.test.ts` (post-`FIX-1`) | **PASS** (`22/22`; `gzip -9: IIFE 818.2 KiB, ESM 818.2 KiB <= 900 KiB`, 2 WOFF2 faces) |
| Markdown, docs & contracts | `lint:md`, `check:docs`, `test:capability-truth`, `canvas-creation-contract.test.mjs` | **PASS** (`lint:md` re-verified with status record; `56` pages / `38` doc tests; `16/16` capability tests; `3/3` contract tests) |
| Playwright Chromium | Post-`FIX-1` `7`-spec run (`slice30-stencil-palette`, `slice30-layout-overhaul`, `acceptance028-visual-accessibility`, `my-icons029`, `slice20-primary-coral-save`, `slice94-update-arbitration`, `acceptance028-source-update-arbitration`) | **PASS** (`41/41`) |
| Protected paths & terms | `git diff packages/render packages/browser workspacePreferences.ts` + banned acronym grep | **PASS** (`0 B` diff, `0` banned matches) |

## 3. Next Step

Proceed to **Slice 40** (Executable Website Samples, Grounded Copy & Lightweight
`#8a` Gate): inspect the existing `website/` scripts/pages, `AppView.tsx`,
`visual-system.css`, and `capability-matrix.json`, author and Max-review
`dev/releases/0.2.20/slice-40/plan.md`, implement CLI-generated website samples,
grounded claims, `NarrowReadOnlyView0220`, and local desktop Firefox + WebKit
`test:e2e:cross-browser` checks.
