# Coral 0.2.20 — Slice 20 Plan: Primary `.coral` Save, CLI `.coral.json` Diagnostics & Honest Loss Accounting

Status: **Approved — Ready for TDD Execution** on
branch `dev/0.2.20` in `/mnt/data/worktrees/dev-0.2.20` (`HEAD` `a8611eb8`),
implementing Slice 20 of [0.2.20 Release Plan](../plan.md) after
[Slice 10 Status](../status/slice-10.md).

## 1. Purpose, Scope & Traceability

Slice 20 delivers three foundational credibility fixes from
[07-mermaid-replacement-readiness.md](../../../designs/early-market-strategy/07-mermaid-replacement-readiness.md)
while keeping zero syntax changes and backwards-compatible public APIs:

| Requirement / Gap | Slice 20 Deliverable | Primary Verification |
| --- | --- | --- |
| `UN-13`, `REQ-F4`, `#2` bridge | Make **Save** (`Ctrl/Cmd+S` & header button) save raw `.coral` source for source-owned Coral diagrams via permission-aware File System Access API write-back in Chromium with automatic `.coral` Blob download fallback (`Firefox`, `Safari`, `navigator.webdriver`, permission errors); preserve `.coral.json` via **Save Workspace (.coral.json)** and keep non-source-owned documents saving `.coral.json`; add **Save As (.coral)** and **Copy CLI Render Command**. | Unit tests (`fileSave0220`, `useEditorController`, `App`, `AppHeader`, `FileControls`), `npm run api-compat`, migrated E2E suite (`31` modified files + `e2e/slice20-primary-coral-save.spec.ts`) |
| `T2`, `REQ-F4` CLI bridge | Refuse `.coral.json` workspace envelopes cleanly in `coral validate`, `coral render` (`svg`, `html`, `ascii`, `txt`), and `coral convert` (`--from auto`) with exit `1`, empty stdout, and `coral.cli.workspace-json.unsupported` guiding users to save raw `.coral` (`Ctrl/Cmd+S`). | `packages/render/test/cli.test.ts` |
| `UN-06`, `REQ-D3`, `T3` | Classify all `90` Mermaid transpiler and verifier diagnostic codes into `'semantic'`, `'layout'`, or `'cosmetic'` via a single shared mapping (`@coral-viz/language`), surface `semanticCount`, `layoutCount`, and `cosmeticCount` in `lossSummary`, show `info`, cosmetic, layout, and semantic notes in `MermaidConversionBanner`, editor announcements, `BottomPanel` Diagnostics, CLI `coral convert`, and MCP `coral_convert` without claiming `"0 loss"`, while keeping `lossSummary.lossy === (errorCount > 0 \|\| warningCount > 0)`. | `packages/language/test/{mermaidTranspile.test.ts,mermaidCorpusLoss0220.test.ts}`, `packages/render/test/mermaidTranspileVerify.test.ts`, `packages/diagram-editor/test/mermaidConvert.test.tsx`, `packages/mcp-server/test/convert.test.ts`, `e2e/slice20-primary-coral-save.spec.ts` |
| Docs & `capability-truth` parity | Update `get-started.md`, `save-open-and-recover.md`, `file-and-export-formats.md`, `export-a-diagram.md`, `keyboard-shortcuts.md`, `conversion-loss.md`, `convert-from-mermaid.md`, `conversion-support.md`, and `07-mermaid-replacement-readiness.md` while keeping `.coral.json`, `stored verbatim`, and `malformed source remains saveable` invariants intact. | `npm run lint:md`, `npm run check:docs`, `npm run test:capability-truth` |

### Out of Scope for Slice 20

- Syntax changes, grammar edits, or `0.2.8`–`0.2.17` symbol catalog digest
  changes (strictly prohibited).
- Drag-and-drop stencil palette Step 2 (`Slice 30`), website copy/sample
  regeneration/`#8a` cross-browser suite (`Slice 40`), renderer/layout polish
  (`Slice 50`), and version bump to `0.2.20` (`Slice 70`).
- Changing `lossSummary.lossy` to trigger blocking review on pure `info`
  normalizations (existing tests in `mermaidTranspile.test.ts:601` and
  `mermaidConvert.test.tsx:266` require
  `lossy === (errorCount > 0 || warningCount > 0)`).

## 2. Workstream Designs & Contracts

### 2.1 Workstream A — Primary `.coral` Save, FS Access Write-Back & Action Wiring

1. **Pure Save & Command Helpers (`packages/diagram-editor/src/fileSave0220.ts`,
   new):**
   - Define `CoralFileHandle`
     (`createWritable(): Promise<FileSystemWritableFileStream>`) and an optional
     `CoralSaveHostBridge` (`showSaveFilePicker`, `isWebDriver`, `downloadBlob`,
     `writeClipboardText`) so behavior is deterministic in jsdom unit tests
     and headless Playwright.
   - **`deriveCoralFilename(documentName: string,
     openedFileName?: string | null): string`:**
     - If `openedFileName` is non-empty, NOT synthetic `'Untitled Diagram.coral'`
       (from `handleWelcomeBlank` `useEditorController.ts:7096`), and ends in
       `.coral` (case-insensitive), preserve its sanitized basename; otherwise
       sanitize `documentName || 'diagram'` with the same `downloadStem`
       Windows reserved-device protection (`con`, `prn`, `aux`, `nul`, `com1`–
       `com9`, `lpt1`–`lpt9` -> `diagram-<stem>` per
       `useEditorController.ts:267-270`) and append `.coral`. Strip control
       characters and path separators.
   - **`saveCoralSourceFile(text: string, suggestedFilename: string,
     options): Promise<CoralSaveOutcome>`:**
     - **Existing handle path (`activeFileHandle !== null` and `!forcePicker`):**
       write via `activeFileHandle.createWritable()`, `write(text)`, `close()`.
       - On success, return
         `{ saved: true, method: 'fs-write', handle: activeFileHandle }`.
       - On `AbortError`, cancel cleanly
         (`{ saved: false, cancelled: true, handle: activeFileHandle }`), NO
         Blob download, NO `markSaved()`.
       - On stale handle failure (`NotAllowedError`, `SecurityError`, or IO
         error), clear the stale handle (`handle: null`) and fall back to a
         `.coral` Blob download with `method: 'blob-fallback'` and
         `fallbackReason: 'handle-error'`.
     - **Picker eligibility (Locked Owner Decision #4):** eligible iff
       `typeof bridge.showSaveFilePicker === 'function' && !bridge.isWebDriver()`.
       - Note: Playwright Chromium exposes `window.showSaveFilePicker` even in
         headless runs, so checking `!navigator.webdriver` guarantees headless
         Playwright tests fall back to deterministic
         `<a download="<stem>.coral">` Blob downloads unless a test explicitly
         installs a mock `showSaveFilePicker` override.
       - Call `showSaveFilePicker` with `suggestedName: suggestedFilename` and
         `.coral` (`text/plain`) filter, then write and close, returning
         `{ saved: true, method: 'fs-picker', handle, filename }`.
       - On `AbortError`: cancel cleanly
         (`{ saved: false, cancelled: true, handle: prevHandle }`), NO Blob
         download, NO `markSaved()`.
       - On `SecurityError`, `NotAllowedError`, or stream error: automatically
         fall back to `.coral` Blob download (`text/plain;charset=utf-8`),
         returning `{ saved: true, method: 'blob-fallback', handle: null }`.
     - **Non-FS-Access path (Firefox, Safari, headless Chromium default):**
       trigger `<a download="${suggestedFilename}">` Blob
       (`text/plain;charset=utf-8`), returning
       `{ saved: true, method: 'blob', handle: null, filename }`.
   - **`buildCliRenderCommand({ filename, style, theme, direction }): string`:**
     - Normalize `filename` to `.coral` and derive `${stem}.svg` (stripping
       `\r`, `\n`, and control characters).
     - Emit valid `cliMain.ts` flags (`--format svg --style <style> --theme
       <theme>` plus optional `--direction <dir>` when set) with POSIX safe
       single-quoting (`'foo'\''bar.coral'`):

       ```sh
       coral render --format svg --style <style> --theme <theme>[ --direction <dir>] '<name>.coral' > '<stem>.svg'
       ```

2. **Source-Owned Eligibility, Async Races & Handle Lifecycle
   (`packages/diagram-editor/src/useEditorController.ts`):**
   - **Primary `.coral` save predicate:**
     - `isSourceOwnedCoral = dslType === 'coral'` when
       `graphIRPreviewSourceRef.current === null`.
     - Covers normal `.coral` buffers, blank `.coral` diagrams, pinned
       coordinates, malformed Coral drafts, and documents with conformance
       warnings — reading **latest `dslRef.current`** so queued source updates
       are never stale (`acceptance028-source-update-arbitration.spec.ts`).
     - Excludes `.mmd`, `.dot`, `.puml` foreign documents AND `.coral.json`
       `graph-ir` previews: clicking **Save** on those documents continues
       calling existing workspace `.coral.json` download (`handleSaveDownload`),
       never writing raw `.coral` or touching foreign handles.
   - **Single funnel for `activeFileHandleRef` & `activeSourceFilenameRef`:**
     - Initialize `activeFileHandleRef = useRef<CoralFileHandle | null>(null)`
       and `activeSourceFilenameRef = useRef<string | null>(null)`.
     - Funnel reset cleanly inside `commitPreparedDocument`
       (`useEditorController.ts:5880-5982`, covering `openFile`,
       `replaceDocument` / `header.onLoad`, `handleApplyRecovery`,
       `handleWelcomeBlank`, `openExampleDocument`, `openMermaidPasteWorkspace`,
       and deep-link startup), `handleDslTypeChange` (`5110`), and
       `handleConvertMermaidToCoral` (`5189`). Never reset in `discardRecovery`
       (`7660`, since dismissing recovery keeps the current document).
     - Record opened `.coral` basename in `activeSourceFilenameRef` only for
       true `.coral` buffers (not `'Untitled Diagram.coral'` or `.coral.json`),
       and clear `activeSourceFilenameRef.current = null` inside
       `onDocumentNameChange` (`7664`) so user renames immediately flow into
       **Save** / **Save As** filenames.
   - **Async Save Race Guard & Persistence Side Effects:**
     - Guard `handlePrimarySave` / `handleSaveAsCoral` against overlapping
       async writes (`saveInFlightRef.current`).
     - Capture `savedKey = documentKeyRef.current` and
       `snapshotText = dslRef.current` BEFORE `await saveCoralSourceFile(...)`.
       Use `documentForPersistence('save')` ONLY for announcement classification
       or invoke persistence side effects (`markSaved()`,
       `replacementNeedsConfirmationRef.current = false`, and
       `clearCurrentTranscript()`, plus draft announcements `6493-6497`)
       **exclusively** after `outcome.saved === true`.
     - If `documentKeyRef.current !== savedKey` upon resume (user switched
       documents while OS picker was open), discard `outcome.handle` cleanly
       and do NOT call `markSaved()` or overwrite `activeFileHandleRef`.
     - Only update `markSaved()`, `replacementNeedsConfirmationRef.current =
       false`, and `clearCurrentTranscript()` when
       `documentKeyRef.current === savedKey && dslRef.current === snapshotText`
       so newer edits typed while a picker was open stay marked dirty.

3. **Backwards-Compatible Header, Overflow Menu & Command Palette
   (`FileControls.tsx`, `AppHeader.tsx`, `visual-system.css`,
   `useEditorController.ts`):**
   - `packages/viz/src/editor/FileControls.tsx` (strictly additive public API):
     - Add optional `onSaveClick?: () => void | Promise<void>`,
       `saveLabel?: string`, and `saveTitle?: string`.
     - Update line `209` `canSave` to
       `Boolean(document || onGetDocument || onSaveClick)`.
     - Add `data-coral-control="save"` on Save `<button>` and
       `data-coral-control="load"` on Load `<button>`. Keep accessible button
       name `'Save'` (`saveLabel ?? 'Save'`) and dynamically set `title` via
       `saveTitle` (`Save raw .coral source (Ctrl+S)` for source-owned Coral,
       `Save diagram as .coral.json file (Ctrl+S)` otherwise).
   - `packages/diagram-editor/src/components/AppHeader.tsx`:
     - Replace
       `fileControlsHostRef.current?.querySelectorAll('button')[1]?.click()`
       (`line 69`) with `[data-coral-control="load"]`.
     - Thread optional `onSaveClick?: () => void | Promise<void>` and
       `saveTitle?: string` from `AppHeaderProps` onto `<FileControls>`. Keep
       `onSave: () => CoralDocument` intact for `@coral-viz/viz` and
       `useEditorController.test.tsx`.
   - `packages/diagram-editor/src/visual-system.css`:
     - Update lines `138` and `189` to match `[data-coral-control="save"]` /
       `[data-coral-control="load"]`.
   - `packages/diagram-editor/src/useEditorController.ts`:
     - Wire header `onSaveClick`, `Ctrl/Cmd+S`, and Command Palette `id: 'save'`
       (`'Save Document'`, keeping `'save'` in label for `App.test.tsx:1306`) to
       `handlePrimarySave`. Keep `header.onSave = handleHeaderSaveDocument`
       synchronously returning `CoralDocument`.
     - Expose three actions in BOTH `overflowItems` (**More actions**) and
       `commandPaletteCommands`, kept clickable across formats (avoiding
       `CommandPalette.tsx:55` hiding `disabled` commands and keeping
       `AppHeaderProps['overflowItems']` backwards-compatible):
       1. **`Save As (.coral)`** (`id: 'save-as-coral'`): for
          `isSourceOwnedCoral`, always prompts `showSaveFilePicker`
          (`forcePicker: true`) or downloads `<stem>.coral`; for foreign or
          GraphIR-preview documents, announces `'Save As (.coral) requires
          editable Coral DSL source. Use Save Workspace (.coral.json) instead.'`
          without downloading.
       2. **`Save Workspace (.coral.json)`** (`id: 'save-workspace'`): always
          runs `handleSaveDownload` across all formats, downloading full
          `.coral.json` workspace state and marking saved.
       3. **`Copy CLI Render Command`** (`id: 'copy-cli-render-command'`):
          writes `buildCliRenderCommand({ filename, style: renderStyle0214,
          theme: theme === lightTheme ? 'light' : 'dark', direction:
          documentSettingsRef.current.layout?.direction })` (using `'light' |
          'dark'`, never the `Theme` object) to clipboard with status
          announcement (`"Copied CLI render command for <name>.coral."`).

### 2.2 Workstream B — CLI `.coral.json` Refusal Diagnostic (`T2`)

- **Target:** `packages/render/src/cliMain.ts` (`validateSavedCoralSource`,
  `handleValidateCommand`, `handleRenderCommand`, `handleConvertCommand`).
- **Real supported `cliMain.ts` formats:** `validate`, `render` (`svg`, `html`,
  `ascii`, `txt`), and `convert` (`--from auto|coral|mermaid|dot|plantuml`,
  `--to coral|json`).
- **Behavior:**
  - Inside `validateSavedCoralSource` (`203`) AND immediately after `const
    source = input.text;` (`line 384`, **before** line `385`'s `ascii`/`txt`
    branch and line `399`'s `parseInstalledDocument028`), call
    `detectFormat(source)`.
  - When `detection.format === 'coral-document'`, return exit code `1` with
    zero stdout output and emit:

    ```text
    error [coral.cli.workspace-json.unsupported] (1:1): Workspace JSON (.coral.json) files contain editor state, not raw .coral source. Save or copy raw .coral source from the editor (Ctrl/Cmd+S) before running coral validate, coral render, or coral convert.
    ```

  - Covers file paths (`.coral.json` or `.json` workspace envelopes) and
    `--stdin` across `coral validate`, `coral render` (`svg`, `html`, `ascii`,
    `txt`), and `coral convert --from auto`.

### 2.3 Workstream C — Categorized & Honest Mermaid Loss Accounting (`T3`, `REQ-D3`)

1. **Single Authoritative Loss Categorizer
   (`packages/language/src/transpile/mermaid/lossCategory.ts` + `types.ts` +
   `index.ts`):**
   - `types.ts`:
     - Export `export type TranspileLossCategory = 'semantic' | 'layout' | 'cosmetic';`.
     - Add optional `readonly lossCategory?: TranspileLossCategory;` to
       `TranspileDiagnostic`.
     - Add optional `readonly semanticCount?: number;`,
       `readonly layoutCount?: number;`, and
       `readonly cosmeticCount?: number;` to `TranspileLossSummary`
       (backwards-compatible additive fields; synthetic fixtures lacking counts
       remain valid).
   - `lossCategory.ts`:
     - Map all **`90`** distinct literal diagnostic codes emitted across
       `lexer.ts`, `preprocess.ts`, `index.ts`, `parsers/*`, `lower/*`, and
       `packages/render/src/transpileMermaid0214.ts` (`60` semantic, `5` layout,
       `25` cosmetic — explicitly covering both
       `mermaid.input.nesting-exceeded` and `parsers/er.ts:361`
       `mermaid.input.nesting.exceeded`) inside
       `MERMAID_LOSS_CATEGORY_BY_CODE`:
       - **`semantic` (`60` codes):** omitted or degraded constructs, types,
         statements, guards, activations, unsupported/unrecognized diagrams,
         self-check/strict refusals, size/nesting caps, reparented subgraphs,
         class/ER sanitizations/defaults/degradations, and Edition `0.2.8`
         diagram-level visual unavailability (`coral.uml-state.visual-unavailable`,
         because UML state diagrams lose visual diagram projection under `0.2.8`
         profile).
       - **`layout` (`5` codes):** `mermaid.flowchart.subgraph-direction.dropped`,
         `mermaid.flowchart.edge-length.clamped`,
         `mermaid.state.direction.dropped`,
         `mermaid.sequence.note-side.degraded`,
         `coral.uml-state.character-bounds.exceeded`.
       - **`cosmetic` (`25` codes):** visual shapes, colors, edge styles,
         normalized IDs/arrows/whitespace, frontmatter/metadata/init directives,
         and edge-style fallback (`coral.edge-style.visual-unavailable`).
     - Export `classifyTranspileLossCategory(code: string)` returning
       `TranspileLossCategory` and `recomputeTranspileLossSummary(diagnostics)`
       returning `TranspileLossSummary`.
     - Attach `lossCategory` onto every emitted `TranspileDiagnostic` in
       `transpileMermaidToCoral` (`index.ts`) and `transpileAndVerifyMermaidToCoral`
       (`transpileMermaid0214.ts`), sharing `recomputeTranspileLossSummary`.
     - Preserve `lossSummary.lossy === (errorCount > 0 || warningCount > 0)`.
   - Re-export `TranspileLossCategory`, `classifyTranspileLossCategory`, and
     `recomputeTranspileLossSummary` from `packages/language/src/index.ts`.

2. **Honest Loss Reporting Across Editor, CLI & MCP
   (`MermaidConversionBanner.tsx`, `BottomPanel.tsx`, `useEditorController.ts`,
   `cliMain.ts`, `convert.ts`):**
   - `packages/diagram-editor/src/components/MermaidConversionBanner.tsx`:
     - Switch `groupDiagnostics(conversion.result.diagnostics, true)` so **all**
       co-occurring `error`, `warning`, AND `info` diagnostics render inside
       categorized sections (**Semantic**, **Layout**, **Cosmetic**), using
       `classifyTranspileLossCategory(item.code)` when `lossCategory` is absent.
     - Surface explicit category counts (`semantic`, `layout`, `cosmetic`) in
       the banner headline and summary alongside `warningCount`/`errorCount`
       when `lossy === true`; never claim `"0 loss"`.
   - `packages/diagram-editor/src/useEditorController.ts` &
     `packages/diagram-editor/src/BottomPanel.tsx`:
     - Preserve `info` diagnostics in **both** `handleConvertMermaidToCoral`
       (`5189`) and `openImport` sequence auto-conversion (`1447-1461`, appending
       mapped `convertedSequence.diagnostics` to `sourceDiagnostics`), and
       announce categorized counts (`semantic`, `layout`, `cosmetic`) cleanly.
     - Update `BottomPanel.tsx` `SeverityIcon` (`155` & `678`: render `'ℹ'`
       with `theme.textMuted` when `entry.severity === 'info'`) and keep line
       `520`'s info-only badge `' (${infoCount})'` intact (`BottomPanel.test.tsx:214-227`),
       pushing `` `ℹ ${infoCount}` `` into `badgeParts` (`412-415`) ONLY when
       `(errorCount > 0 || warningCount > 0) && infoCount > 0` so mixed
       diagnostics still surface `ℹ N`.
   - `packages/render/src/cliMain.ts` (`handleConvertCommand` `--from mermaid
     --to coral`):
     - When `semanticCount + layoutCount + cosmeticCount > 0` (even if
       `lossSummary.lossy === false`), write categorized summary and `[semantic]`
       / `[layout]` / `[cosmetic]` diagnostics to `stderr` while keeping
       `stdout` strictly valid `.coral` source. Never report `"0 loss"` when any
       category count is non-zero.
   - `packages/mcp-server/src/tools/convert.ts` (`coral_convert`):
     - Expose enriched `lossSummary` (`semanticCount`, `layoutCount`,
       `cosmeticCount`), attach `lossCategory` onto returned diagnostic entries,
       and include categorized loss summary text (falling back cleanly on
       minimal mocked test objects lacking optional counts).

### 2.4 Workstream D — Documentation & Test Migration

- **Documentation Updates (preserving `check-docs-structure.mjs`,
  `capability-truth.test.mjs`, & `dev/docs-feature-map.json`):**
  - `docs/use/get-started.md`: Step 4 updates primary **Save** to raw `.coral`
    and notes **More actions** > **Save Workspace (.coral.json)**.
  - `docs/use/how-to/save-open-and-recover.md`: documents **Save** (`Ctrl/Cmd+S`
    -> raw `.coral`), **Save As (.coral)**, **Save Workspace (.coral.json)**,
    **Copy CLI Render Command**, and non-source-owned `.coral.json` retention.
  - `docs/use/reference/file-and-export-formats.md`: preserves single scope
    sentence + table (`check-docs-structure.mjs:70-76`), `.coral.json`, `stored
    verbatim`, and `malformed source remains saveable`.
  - `docs/use/how-to/export-a-diagram.md` &
    `docs/use/reference/keyboard-shortcuts.md`: align save/workspace copy and
    command palette labels (`Save Document`, `Save As (.coral)`, `Save
    Workspace (.coral.json)`, `Copy CLI Render Command`).
  - `docs/use/explain/conversion-loss.md`,
    `docs/use/how-to/convert-from-mermaid.md`, &
    `docs/use/reference/conversion-support.md`: document categorized
    `semantic` / `layout` / `cosmetic` reporting.
  - `dev/designs/early-market-strategy/07-mermaid-replacement-readiness.md`:
    reflect Slice 20 delivery status (preserving architecture diagram
    terminology).
- **Unit, Corpus & E2E Test Migration (`31` modified E2E files + `1` new):**
  - **Dedicated 60-diagram corpus test (`packages/language/test/mermaidCorpusLoss0220.test.ts`):**
    create 60 representative Mermaid test fixtures (12 per family across
    Flowchart, Sequence, Class, ER, State — covering clean, `info`-only
    normalizations, layout-lossy, cosmetic-lossy, and semantic-lossy cases) +
    exhaustive `90`-code classification test guaranteeing zero fallback misses
    and exact `semanticCount + layoutCount + cosmeticCount === diagnostics.length`.
  - **`packages/diagram-editor/test/App.test.tsx`:** note `App.test.tsx:15-17`
    mocks `startupSource` to `legacyStartupSource` (`mermaid`), so lines `635`
    (Mermaid), `745` (`graph-ir`), and `817` (`graph-ir`) remain `.coral.json`
    downloads; migrate both line `916` (recovered `dslType: 'coral'`) to save
    via **More actions** > **Save Workspace (.coral.json)** AND lines
    `2473-2480` (`Ctrl+s` on `@diagram architecture` loaded via
    `loadEditableCoralSource` -> assert raw `.coral` text matches `changed`,
    plus **Save Workspace (.coral.json)** check); add unit tests for primary
    `.coral` save, FS Access handle reuse/cancel/fallback, **Save As (.coral)**,
    **Save Workspace (.coral.json)**, and **Copy CLI Render Command**
    (`--format svg --style ... --theme ...`).
  - **`e2e/support/user-journey.ts` & `.coral` extension preservation:**
    - Add `saveWorkspace(page)` (opens **More actions** -> **Save Workspace
      (.coral.json)** and parses JSON) and `saveSourceCoral(page)` (clicks
      **Save** / `Ctrl/Cmd+S`, preserves `download.suggestedFilename()` with
      `.coral` extension via `download.saveAs(...)` or `{ name, mimeType:
      'text/plain', buffer }` so `detect.ts:75-95` never mis-sniffs empty or
      headerless `.coral` buffers on reopen!).
    - Migrate all `25` `saveDocument` spec callers (`acceptance028-{...}`,
      `interchange-gestures029`, `my-icons-starter-packs029`,
      `renderer028-{...}`, `slice93-finding-closure`, `user-symbol-interchange029`)
      to `saveWorkspace(page)` where persisted JSON state (`content`,
      `settings`, `graphIR`) is asserted, plus representative `saveSourceCoral`
      assertions.
    - Migrate all direct `Ctrl+S` / `Save`-button JSON-parsing specs on
      source-owned Coral: `e2e/slice55-open.spec.ts:41-46,68-75` (keeping
      GraphIR recovery `103-108` as `.coral.json`),
      `e2e/slice40-guidance.spec.ts:73-99`,
      `e2e/editor.spec.ts:307-344,540-560`,
      `e2e/slice94-update-arbitration.spec.ts:83-89,153,184`, and
      `e2e/acceptance028-source-update-arbitration.spec.ts:68-72,145-149` (saving
      raw `.coral` verbatim and preserving `.coral` filename when reopening with
      `openSavedDocument`; `e2e/slice30-online-delivery.spec.ts:98` stays
      green).
    - Add dedicated `e2e/slice20-primary-coral-save.spec.ts` covering headless
      Chromium `.coral` Blob download, mocked `window.showSaveFilePicker` reuse
      / handle reset / `AbortError` / `SecurityError` fallback, **Save As
      (.coral)**, **Save Workspace (.coral.json)**, **Copy CLI Render
      Command**, non-source-owned `.coral.json` retention, and `BottomPanel` /
      `MermaidConversionBanner` honest loss display.

## 3. Exact File Ownership & Blast Radius

| Package / Area | Files Modified / Created | Public API / Invariant Impact |
| --- | --- | --- |
| `@coral-viz/language` | `src/transpile/mermaid/{types.ts,lossCategory.ts(new),index.ts}`, `src/index.ts`, `test/{mermaidTranspile.test.ts,mermaidCorpusLoss0220.test.ts(new)}` | Additive optional fields & exports only; zero grammar/digest changes; 90-code & 60-fixture corpus tests |
| `@coral-viz/viz` | `src/editor/FileControls.tsx` | Strictly additive optional props & `data-coral-control` attrs; unchanged default behavior when omitted |
| `@coral-viz/render` | `src/{cliMain.ts,transpileMermaid0214.ts}`, `test/{cli.test.ts,mermaidTranspileVerify.test.ts}` | CLI `.coral.json` diagnostic across `validate`/`render`/`convert` + categorized `convert` stderr |
| `@coral-viz/mcp-server` | `src/tools/convert.ts`, `test/convert.test.ts` | Additive `semanticCount`/`layoutCount`/`cosmeticCount` & `lossCategory` exposure in `coral_convert` |
| `@coral-viz/diagram-editor` | `src/{fileSave0220.ts(new),useEditorController.ts,BottomPanel.tsx,visual-system.css}`, `src/components/{AppHeader.tsx,MermaidConversionBanner.tsx}`, `test/{fileSave0220.test.ts(new),mermaidConvert.test.tsx,useEditorController.test.tsx,App.test.tsx,components/AppHeader.test.tsx}` | Primary `.coral` save + FS Access / Blob fallback + race/handle reset + honest banner/diagnostics; `@coral-viz/browser` bundle `0 B` impact |
| `docs/` & `dev/` | `docs/use/{get-started.md,how-to/{save-open-and-recover,export-a-diagram,convert-from-mermaid}.md,reference/{file-and-export-formats,keyboard-shortcuts,conversion-support}.md,explain/conversion-loss.md}`, `dev/designs/early-market-strategy/07-mermaid-replacement-readiness.md`, `dev/releases/0.2.20/status/slice-20.md` | Passes `lint:md`, `check:docs`, `test:capability-truth`, and architecture terminology rule |
| `e2e/` | `e2e/support/user-journey.ts`, `30` migrated `.spec.ts` files (`31` total modified), `e2e/slice20-primary-coral-save.spec.ts(new)` | Passes all migrated & new Playwright specs under Chromium |

## 4. TDD Execution Order & Verification Gate

1. **RED Phase:** Author failing tests first across `@coral-viz/language`
   (`90`-code classification + `60`-fixture corpus `mermaidCorpusLoss0220.test.ts`),
   `@coral-viz/render` (`coral validate`/`coral render`/`coral convert`
   `.coral.json` exit `1` + `coral.cli.workspace-json.unsupported`),
   `@coral-viz/mcp-server` (`coral_convert`), and `@coral-viz/diagram-editor`
   (`fileSave0220` FS Access/WebDriver/AbortError/SecurityError/CLI command flags,
   `AppHeader`, `MermaidConversionBanner`/`BottomPanel`, controller `.coral`
   save & race/handle guards). Observe RED failures.
2. **GREEN Phase:** Implement `lossCategory.ts` + `@coral-viz/language` updates,
   `cliMain.ts` + `transpileMermaid0214.ts`, `mcp-server/src/tools/convert.ts`,
   `FileControls.tsx` + `fileSave0220.ts` + `AppHeader.tsx` +
   `visual-system.css` + `MermaidConversionBanner.tsx` + `BottomPanel.tsx` +
   `useEditorController.ts`.
3. **Docs & E2E Migration Phase:** Update all `9` doc/design files + migrate
   `31` existing E2E files + add `e2e/slice20-primary-coral-save.spec.ts` +
   update `App.test.tsx:916,2473-2480`.
4. **Full Verification Gate:**
   - `npm run build`
   - `npm test`
   - `npm run api-compat`
   - `npm run lint`
   - `npm run lint:md`
   - `npm run check:docs`
   - `npm run test:capability-truth`
   - `npm run test:run -w @coral-viz/browser -- test/bundle.test.ts` (confirm
     `<= 900 KiB` and exact 2 WOFF2 faces)
   - Targeted Playwright E2E suite covering
     `e2e/slice20-primary-coral-save.spec.ts`, `e2e/slice55-open.spec.ts`,
     `e2e/slice40-guidance.spec.ts`, `e2e/editor.spec.ts`,
     `e2e/slice94-update-arbitration.spec.ts`,
     `e2e/acceptance028-source-update-arbitration.spec.ts`,
     `e2e/slice30-online-delivery.spec.ts`, and all `25` migrated
     `saveDocument`/`saveWorkspace` specs.

## 5. Re-Plan Triggers

- Any change requiring `.coral` grammar edits or `0.2.8`–`0.2.17` digest
  modification.
- `npm run api-compat` failure on `@coral-viz/language`, `@coral-viz/viz`,
  `@coral-viz/render`, or `@coral-viz/mcp-server`.
- Unexpected side-effect on non-source-owned `.coral.json` saves or
  `saveDocument` migration exposing a deeper state bug.
- Any verification step failing twice or Pro-tier review requiring `> 4` `FIX-n`
  cycles.
