# Coral 0.2.20 — Slice 20 Status Record

Status: **Complete (Pro-Tier Code Review Approved)** — executed on branch
`dev/0.2.20` in `/mnt/data/worktrees/dev-0.2.20` above `fe740723`
([Slice 20 Plan](../slice-20/plan.md)).

## 1. Completed Scope

- **Plan Review & Lock (`0a0c95f6-5324-4ba1-9d16-48230d6d53a7`):**
  - Authored [slice-20/plan.md](../slice-20/plan.md), completed Max-tier
    adversarial plan review through `FIX-1` / `FIX-2` (`APPROVE`), and committed
    the approved plan at `fe740723`.
- **Workstream A — Primary `.coral` Save, FS Access Write-Back & Actions:**
  - Added pure helper module
    [fileSave0220.ts](../../../../packages/diagram-editor/src/fileSave0220.ts)
    and unit tests
    [fileSave0220.test.ts](../../../../packages/diagram-editor/test/fileSave0220.test.ts)
    implementing permission-aware File System Access API write-back
    (`showSaveFilePicker`, handle reuse without re-prompting, `writable.abort()`
    cleanup on write error, `AbortError` cancel preservation,
    `SecurityError`/stale-handle `.coral` Blob fallback, and `navigator.webdriver`
    detection), `deriveCoralFilename` (Windows reserved device-name protection
    and `'Untitled Diagram.coral'` filtering), and `buildCliRenderCommand`
    (`coral render --format svg --style <style> --theme <light|dark>[
    --direction <dir>] '<name>.coral' > '<stem>.svg'`).
  - Added backwards-compatible optional props and `data-coral-control` attributes
    to [FileControls.tsx](../../../../packages/viz/src/editor/FileControls.tsx),
    updated [AppHeader.tsx](../../../../packages/diagram-editor/src/components/AppHeader.tsx)
    and [visual-system.css](../../../../packages/diagram-editor/src/visual-system.css),
    and wired primary `.coral` Save (`Ctrl/Cmd+S`, header button, Command Palette
    `id: 'save'`), **Save As (.coral)**, **Save Workspace (.coral.json)**,
    **Copy CLI Render Command**, async `saveTargetEpochRef` / `documentKeyRef`
    race guards, handle reset funnels (`commitPreparedDocument`,
    `handleDslTypeChange`, `handleConvertMermaidToCoral`), and non-source-owned
    `.coral.json` retention in
    [useEditorController.ts](../../../../packages/diagram-editor/src/useEditorController.ts).
- **Workstream B — CLI `.coral.json` Refusal & Categorized `convert`:**
  - Updated [cliMain.ts](../../../../packages/render/src/cliMain.ts) to emit
    `coral.cli.workspace-json.unsupported` (exit `1`, empty stdout) for
    `.coral.json` workspace envelopes across `validate`, `render` (`svg`, `html`,
    `ascii`, `txt`), and `convert --from auto`, plus `[semantic]` / `[layout]`
    / `[cosmetic]` stderr reporting in `coral convert --from mermaid --to coral`
    with pure `.coral` stdout.
- **Workstream C — Categorized & Honest Mermaid Loss Accounting:**
  - Added shared 90-code categorizer
    [lossCategory.ts](../../../../packages/language/src/transpile/mermaid/lossCategory.ts)
    (`60` semantic, `5` layout, `25` cosmetic), additive types/exports in
    [types.ts](../../../../packages/language/src/transpile/mermaid/types.ts),
    [index.ts](../../../../packages/language/src/transpile/mermaid/index.ts),
    and [packages/language/src/index.ts](../../../../packages/language/src/index.ts),
    reused by
    [transpileMermaid0214.ts](../../../../packages/render/src/transpileMermaid0214.ts)
    and MCP `coral_convert`
    ([convert.ts](../../../../packages/mcp-server/src/tools/convert.ts)).
  - Updated
    [MermaidConversionBanner.tsx](../../../../packages/diagram-editor/src/components/MermaidConversionBanner.tsx),
    [BottomPanel.tsx](../../../../packages/diagram-editor/src/BottomPanel.tsx),
    and `openImport` sequence auto-conversion in `useEditorController.ts` to
    preserve `info` omissions and display categorized notes cleanly; added the
    dedicated 60-fixture corpus + 90-code suite in
    [mermaidCorpusLoss0220.test.ts](../../../../packages/language/test/mermaidCorpusLoss0220.test.ts).
- **Workstream D — Documentation & Test Migration:**
  - Updated `8` `docs/use/` pages and
    [07-mermaid-replacement-readiness.md](../../../designs/early-market-strategy/07-mermaid-replacement-readiness.md).
  - Updated `App.test.tsx`, `BottomPanel.test.tsx`, `useEditorController.test.tsx`,
    `e2e/support/user-journey.ts`, `30` existing E2E specs, and added
    [e2e/slice20-primary-coral-save.spec.ts](../../../../e2e/slice20-primary-coral-save.spec.ts)
    (`5` created files, `62` modified files total prior to this status record).
- **Pro-Tier Adversarial Code Review (`793b134e-9b2a-4476-a07e-c7be4d552f76`):**
  - Initial review returned `REQUEST_CHANGES` (`0` P0, `0` P1, `2` P2:
    `saveTargetEpochRef` race guard in `handleDslTypeChange` and 2 unused local
    imports; `2` Nits: `writable.abort()` cleanup and dot-only filename guard).
  - Applied `FIX-1` + regression tests and passed all post-edit checks; reviewer
    returned **`APPROVE`**.

## 2. Verification Evidence

| Check | Scope & Timing | Result |
| --- | --- | --- |
| Workspace build | `npm run build` (post-`FIX-1`) | **PASS** (exit `0`, all 6 packages + editor) |
| ESLint | `npm run lint` (post-`FIX-1`) | **PASS** (`0` errors, `125` pre-existing warnings; `0` Slice 20 warnings) |
| API compat & types | `npm run api-compat` (post-`FIX-1`) | **PASS** (`62/62` API compat, `16/16` GraphIR adoption, full `typecheck`) |
| `@coral-viz/language` tests | `npm run test:run -w @coral-viz/language` (post-`FIX-1`) | **PASS** (`45/45` files, `1780/1780` tests) |
| `@coral-viz/diagram-editor` tests | `npm run test:run -w @coral-viz/diagram-editor` (post-`FIX-1`) | **PASS** (`146/146` files, `2439` passed, `2` pre-existing skipped) |
| Remaining workspaces | `render`, `browser`, `viz`, `mcp-server`, `tree-sitter-coral` (`FIX-1` untouched in those 5) | **PASS** (`render 3173`, `browser 386`, `viz 923`, `mcp-server 457`, `tree-sitter-coral 136`) |
| Browser payload | `npm run test:run -w @coral-viz/browser -- test/bundle.test.ts` (post-`FIX-1`) | **PASS** (`22/22`; `gzip -9: IIFE 818.2 KiB, ESM 818.2 KiB <= 900 KiB`, 2 WOFF2 faces) |
| Markdown, docs & truth | `lint:md`, `check:docs`, `test:capability-truth` | **PASS** (`211` files `0` issues; `56` pages / `38` doc tests; `16/16` capability tests) |
| Playwright Chromium | Pre-`FIX-1` `32`-spec run + post-`FIX-1` `5`-spec targeted run (`slice20`, `slice55`, `slice94`, `source-update-arbitration`, `slice30-online-delivery`) | **PASS** (`231/231` pre-`FIX-1`; `20/20` targeted post-`FIX-1`) |
| Frozen catalog & terms | `git diff packages/render/src/symbols/architecture.ts` + banned acronym check | **PASS** (`0 B` catalog diff, `0` banned matches) |

## 3. Next Step

Proceed sequentially to **Slice 30** (Notation-Scoped Drag-and-Drop Stencil
Palette V1 — Step 2): inspect targeted canvas/doc contract files, author
`dev/releases/0.2.20/slice-30/plan.md`, complete Max-tier review, execute TDD
implementation + verification, complete Pro-tier review, commit Slice 30, and
hand back at the Slice 30 midpoint checkpoint.
