# Coral 0.2.20 — Slice 40 Plan: Executable Website Samples, Grounded Copy & Lightweight #8a Gate

Status: **Approved — Ready for TDD Execution** on branch
`dev/0.2.20` in `/mnt/data/worktrees/dev-0.2.20` (`HEAD` `980f6804`), implementing
Slice 40 of the [0.2.20 Release Plan](../plan.md) after
[Slice 30 Status](../status/slice-30.md).

## 1. Purpose, Scope & Traceability

Slice 40 closes the remaining `0.2.18` website truthfulness findings, adds an
independent responsive `< 800px` read-only view for the web workbench, and
establishes the local desktop Firefox + WebKit `#8a` smoke gate without
altering the closed 16-job CI contract or Chrome-only support truth:

| Requirement / Target | Slice 40 Deliverable | Primary Verification |
| --- | --- | --- |
| `T1`, CLI sample generation | Generate and `coral validate` all `MERMAID_SAMPLES` via `website/scripts/generate-diagrams.mjs` (`spawnSync`, `CORAL_CLI_PATH` override + `@coral-viz/render` fallback), wire CLI-aware non-mutating `--check` / `--validate-only` into `scripts/verify-website.mjs`, and update `MERMAID_SAMPLES` / `mermaid-tabs.js` / `website/index.html` / `home.spec.mjs` to display real CLI `@diagram` output and diagnostics without `"0 loss"`. | `npm run verify:website` (candidate `CORAL_CLI_PATH` `--check` + Vite build + 5-route Chromium audit), standalone `--validate-only` |
| `REQ-H1`, grounded claims & `0.2.20` copy | Label Hero workbench as an interactive illustration linked to the live editor (preserving 0px toggle height); remove `"0 loss"`/`"zero loss"`; update `/compare/` (`Text-first OSS` + Mermaid Chart visual editor) and `/learn/spatial-intent/` with exact `0.2.14` 12-case benchmark editions, default layout settings, `NormalizedDiagram0211` scorer, and scope limits; update `/examples/` (`sync-website-catalog.mjs`-safe) and `/` tooling copy for Slice 30 Stencil Palette and primary `.coral` Save; keep zero banned architecture-framework acronyms and zero monorepo imports in `website/`. | `website/tests/home.spec.mjs`, `npm run verify:website`, `node scripts/sync-website-catalog.mjs --check`, banned-term grep |
| `#8a` `< 800px` responsive view | Extract `<DesktopAppView>` in `AppView.tsx` so `< 800px` (`max-width: 799px`) renders `<NarrowReadOnlyView0220>` independently of `.coral-app-shell { min-width: 800px }` and `Panel` `minSize`, keeping `< 800px` <-> `>= 800px` resizing intact, preserving `RecoveryBanner`, `DeepLinkCue` + focus restore, `MermaidConversionBanner` / modal guards, read-only preview (`SequenceDiagram` / safe SVG Blob `<img>`), copyable/downloadable `.coral` source, and desktop Chrome notice at `390x844` zero overflow. | `NarrowReadOnlyView0220.test.tsx`, `App.test.tsx`, `e2e/cross-browser-smoke0220.spec.ts` |
| `#8a`, `ENG-04`, cross-browser gate | Add `playwright.crossBrowser.config.ts`, `e2e/cross-browser-smoke0220.spec.ts`, and `npm run test:e2e:cross-browser` in root `package.json` for local / Slice 70 desktop **Firefox + WebKit** smoke checks, leaving `.github/workflows/ci.yml` (`16` jobs) and `playwright.config.ts` untouched and keeping `Firefox`/`Safari`/`Edge` `experimental` and `mobile` `unsupported`. | `npm run test:e2e:cross-browser`, Chromium smoke run, `npm run test:workflow-policy`, `npm run test:release-closure`, `npm run test:capability-truth` |

## 2. Workstream Designs & Architectural Contracts

### 2.1 Workstream A — CLI-Generated Website Samples & Freshness Gate

1. **`website/src/data/diagram-sources.js`:**
   - Keep pure Node-safe strings (zero `.svg` asset imports) and export
     `MERMAID_SAMPLE_INPUTS`:
     - `flowchart`: Mermaid `flowchart LR` snippet with
       `convertArgs: ['--flowchart-target', 'block', '--strict']` so
       `C[(Orders DB)]` preserves `cylinder` (`@diagram block`, `0 semantic, 0
       layout, 0 cosmetic`).
     - `sequence`, `erd`, and `state`: Mermaid snippets with
       `convertArgs: ['--strict']` (`uml-sequence`, `erd`, `uml-state`).
2. **`website/scripts/generate-diagrams.mjs`:**
   - Strictly validate CLI arguments: recognize `--check` and
     `--validate-only`, throw non-zero on unknown flags, and reject combining
     `--check` with `--validate-only`.
   - Resolve CLI path cleanly: check `process.env.CORAL_CLI_PATH` first
     (`resolve(process.cwd(), envPath)`), throwing immediately if the file does
     not exist; otherwise resolve `cli.js` from `@coral-viz/render`.
   - Replace `execFileSync` calls with `spawnSync(process.execPath, [cliPath,
     ...args], { input, encoding: 'utf8', maxBuffer: 20 * 1024 * 1024 })` so
     both `stdout` and `stderr` are captured cleanly. Extract `/^Conversion
     summary:\s*(.+)$/m` from `stderr` if emitted; if exit `status === 0` and
     `stderr.trim() === ''` (e.g., clean `--strict` `0.2.20` output or npm
     `0.2.17`/`0.2.18` CLI), record `diagnosticSummary: '0 semantic, 0 layout, 0
     cosmetic'`. Reject non-zero exits or unexpected diagnostics when `--strict`
     is requested.
   - Run `coral validate` on both all canonical diagram sources and EVERY
     converted `MERMAID_SAMPLE_INPUTS` `.coral` output.
   - Build in-memory contents for all SVGs (`svgTargets`),
     `website/src/data/generated-text-fixtures.js`, and
     `website/src/data/generated-mermaid-samples.js` (`{ input, output,
     notation, targetLabel, diagnosticSummary, command }`).
   - Mode semantics:
     - **Default (write mode):** remove `legacyDir` if present, ensure `outDir`,
       and write all SVGs and JS modules.
     - **`--check` (non-mutating full parity mode):** never call `rmSync`,
       `mkdirSync`, or `writeFileSync`; fail non-zero if `legacyDir` exists,
       unexpected files exist in `outDir` beyond `CATALOG_EXAMPLES` /
       non-catalog `svgTargets` (or fail if any non-directory file in `outDir`
       is not in the expected set of `svgTargets` files), or any committed SVG /
       `generated-text-fixtures.js` / `generated-mermaid-samples.js` differs
       from expected output.
     - **`--validate-only` (non-mutating pre-publish CI fallback):** never call
       `rmSync`, `mkdirSync`, or `writeFileSync`; run `coral validate` on all
       canonical sources + all committed `GENERATED_MERMAID_SAMPLES[key].output`
       strings, and verify `coral convert` exits `0` on `MERMAID_SAMPLE_INPUTS`
       without asserting SVG/ASCII byte equality against `0.2.18` (pre-publish
       until `0.2.20` publishes).
3. **`website/src/data/generated-mermaid-samples.js`, `samples.js`,
   `mermaid-tabs.js`, and `website/index.html`:**
   - Commit CLI-generated `website/src/data/generated-mermaid-samples.js` and
     consume it in `samples.js` (`MERMAID_SAMPLES`), passing through `input`,
     `output`, `targetLabel`, and `diagnosticSummary`.
   - In `website/index.html` Section 03 (`307-318`), replace `<span>Verified · 0
     loss</span>` with `<span id="mmd-status">CLI target: @diagram block · 0
     semantic, 0 layout, 0 cosmetic</span>`, initialize `#mmd-out` to the exact
     CLI-generated `flowchart` output, and update `#mmd-out` + `#mmd-status` on
     tab clicks in `mermaid-tabs.js`.
4. **`scripts/verify-website.mjs`:**
   - Keep `website/package.json` and `website/package-lock.json` untouched on
     `^0.2.17` / `0.2.17` pre-publish (`ETARGET` guard).
   - Resolve `explicitCli = process.env.CORAL_CLI_PATH?.trim()`; if set, resolve
     from `process.cwd()` first (`resolve(process.cwd(), explicitCli)`), verify
     it exists on disk (throwing immediately if missing), and mark `hasCandidate
     = true`. Otherwise check `join(repositoryRoot,
     'packages/render/dist/cli.js')` for local built candidate CLI.
   - Always ensure `website/` dependencies are installed FIRST (`if (forceInstall
     || !isWebsiteLockfileInstalled(websiteDir)) runNpm(['ci'], websiteDir);`)
     so `@coral-viz/render` exists before `--validate-only` runs on clean
     clones.
   - Run `generate-diagrams.mjs --check` with resolved `CORAL_CLI_PATH` in `env`
     when `candidateCli` exists; otherwise run `generate-diagrams.mjs
     --validate-only` (CI standalone `website` job prior to `0.2.20` publish).
   - Run `npm run build` and `npm run test:smoke` in `websiteDir`.

### 2.2 Workstream B — Grounded Copy, Hero Illustration Label & Audit Alignment

1. **Hero Interactive Illustration Label & Feature Copy (`website/index.html`):**
   - Add an explicit interactive-illustration caption + live-editor link in the
     Hero `.paper-sheet` header (`Interactive illustration (scripted preview) ·
     ` + `<a href="..." data-editor-example="order-service">Open live
     workbench</a>`), structured cleanly with layout-stable wrapping / fixed
     meta slot so toggling `#demo-toggle-btn` (`+ Add dead-letter queue` <->
     `Reset`) keeps `hBefore === hAfter` (`home.spec.mjs:344-348`). Keep existing
     `data-editor-example="order-service"` links (`>= 2`).
   - Update Hero/Section 02 `.tracks` (`website/index.html:237-277`) copy to
     reference drag-and-drop **Stencil Palette** authoring and primary `.coral`
     Save (`Ctrl/Cmd+S`) cleanly alongside standalone CLI & MCP tools.
2. **Grounded Benchmark & Competitor Copy (`website/compare/index.html`,
   `website/learn/spatial-intent/index.html`, `website/examples/index.html`):**
   - **`website/compare/index.html`:**
     - Update the summary matrix `Mermaid` `"Primary editing model"` cell (`87`)
       from `Text only` to `Text-first OSS (Mermaid Chart offers a paid visual
       editor)`.
     - Update `Coral vs. Mermaid` proof text (`134-142`) to name the exact
       `0.2.14` 12-case internal routing suite (`bm01`–`bm12` across Flowchart,
       Block, Architecture, Cloud Infrastructure [AWS/GCP/Azure], and Crow's Foot
       ERD), exact tool configurations (`Coral 0.2.14` `anemone`/`hifi` with
       ELK + `libavoided-js`; `Mermaid` default browser auto-layout; `Graphviz
       DOT` `dot -Tsvg` default; `PlantUML 1.2026.10` architecture/cloud/IE
       defaults), Chromium DOM scorer (`NormalizedDiagram0211`), and scope
       limits (12-case internal suite, default auto-layout settings without
       manual tuning, excludes sequence/class/state).
     - Keep `Browse 15 examples` verbatim (`sync-website-catalog.mjs:305`).
   - **`website/learn/spatial-intent/index.html`:**
     - Update Section 02 intro & scorecard notes (`122-167`) with the exact
       tool editions (`Coral 0.2.14` `anemone`/`hifi` + ELK + `libavoided-js`,
       `Graphviz DOT` `dot -Tsvg`, `PlantUML 1.2026.10`, `Mermaid` default
       layout), `NormalizedDiagram0211` Chromium DOM scoring rubric, and
       12-case scope limits while retaining `96.91/100`, `68.80`, `67.15`, and
       `34.43` verbatim.
   - **`website/examples/index.html`:**
     - Keep `All 15 entries across 13 notations match Coral&rsquo;s active
       catalog (<code>catalog=1.0.0</code>).` intact at line `89`
       (`sync-website-catalog.mjs:184`), updating the trailing sentence to note
       the dual-mode **Stencil Palette**, `.coral` text, Command Palette
       (`Ctrl/Cmd+Alt+N`), and primary `.coral` Save (`Ctrl/Cmd+S`).
   - **Strict terminology hygiene:** Never copy legacy framework tokens such
     as `C4Context`, `C4Container`, or `C4-PlantUML` from
     `dev/releases/0.2.14/slice-70/competitor-comparison-report.md` into
     `website/` (refer simply to **architecture** diagrams). Zero
     `../../packages` or `../../dev` relative imports. (`website/README.md`
     stays untouched, preserving `sync-website-catalog.mjs:312`.)
3. **`website/tests/home.spec.mjs`:**
   - Import `GENERATED_MERMAID_SAMPLES` from
     `../src/data/generated-mermaid-samples.js`.
   - Reject `/\b(?:0|zero)[- ]loss\b/i` in **both** static `websiteSourceFiles`
     scanning (`263-268`) and runtime `runAuditChecks` (`180-183`) across all 5
     routes (allowing `"no silent data loss"` on `/embed/mcp/`).
   - Verify Hero **Interactive illustration** text and `#demo-toggle-btn`
     zero height jump (`hBefore === hAfter`).
   - Verify initial `#mmd-out` + `#mmd-status` match
     `GENERATED_MERMAID_SAMPLES.flowchart` before clicking tabs, and after
     clicking each `[data-mmd]` tab (`flowchart`, `sequence`, `erd`, `state`),
     assert `#mmd-out` equals `GENERATED_MERMAID_SAMPLES[key].output`
     (containing `@diagram`), `#mmd-status` matches `diagnosticSummary`, and
     the output passes clean structure.
   - Verify `/compare/` (`Mermaid Chart`, `0.2.14`, `PlantUML 1.2026.10`,
     `Graphviz DOT`, `NormalizedDiagram0211`, 12-case scope),
     `/learn/spatial-intent/` (`96.91/100`, `68.80`, `67.15`, `34.43`,
     `0.2.14`, `PlantUML 1.2026.10`, `NormalizedDiagram0211`, 12-case scope),
     and `/examples/` (`Stencil Palette`) copy invariants.

### 2.3 Workstream C — Independent `< 800px` Responsive Read-Only View (`NarrowReadOnlyView0220`)

1. **Responsive Shell Separation (`packages/diagram-editor/src/AppView.tsx` &
   `useEditorController.ts`):**
   - Expose `renderPreviewSvg: () => string | null` on `controller.canvas`
     (`useEditorController.ts`), returning `null` unless `!isLoading`,
     `revisions.currentExportDiagnostic() === null`,
     `!sourceErrorsLockedRef.current`, `unparsedUserTextRef.current === null`,
     `!canvasScene028.error`, and `nodes.length > 0`, and wrapping
     `currentSvg()` in a defensive `try/catch` returning `null` without mutating
     editor state.
   - Refactor `AppView.tsx` so top-level `AppView` tracks `narrowViewport` via
     `window.matchMedia('(max-width: 799px)')` (`useState` + `change` listener,
     defaulting cleanly to `false` when unavailable) and renders
     `<NarrowReadOnlyView0220 controller={controller} />` when `narrowViewport`
     is true, or `<DesktopAppView controller={controller} />` when false. Moving
     desktop `sourceGroupRef`, `sourcePanelRef`, `bottomPanelRef`,
     `bottomHostRef`, `canvasStageRef`, and their `useEffect(..., [])` observers
     inside `<DesktopAppView>` guarantees clean mount/re-mount when transitioning
     between `< 800px` and `>= 800px`.
2. **Focus Restoration (`packages/diagram-editor/src/components/DeepLinkCue.tsx`):**
   - Extend `restoreWorkspaceFocus` with a final fallback targeting
     `.coral-narrow-readonly [data-coral-narrow-focus]` (or the read-only
     `.coral-narrow-readonly__source` block) so pressing `Escape` or clicking
     `Dismiss` on `DeepLinkCue` at `< 800px` restores focus inside the view
     rather than dropping to `document.body`.
3. **`packages/diagram-editor/src/components/NarrowReadOnlyView0220.tsx` &
   `visual-system.css`:**
   - Render `.coral-narrow-readonly` (`data-coral-theme={themeName}`) without
     `.coral-app-shell { min-width: 800px; min-height: 600px }` or desktop
     `Panel`/`Group` constraints, overriding `[data-coral-theme] { width: 100vw;
     height: 100vh; }` cleanly (`width: 100%; min-height: 100%; height: auto`
     or `100%` scrollable flex container with `overflow-y: auto; overflow-x:
     hidden`).
   - Preserve live `role="status"` announcements, `DiagramFontFaces`,
     `rasterExportError`, `!welcome.isOpen && OpenFailureList`,
     `RecoveryBanner` (wrapped cleanly at narrow widths via `.coral-narrow-readonly
     .coral-notice { flex-wrap: wrap; max-width: 100%; }`), `DeepLinkCue`,
     `MermaidConversionBanner` (when triggered via `?entry=mermaid-paste`), and
     modals (`WelcomeDialog`, `HelpDialog`, `AboutDialog`).
   - Render header (`documentName`, `notation`, Save button using
     `header.saveTitle` / `header.onSaveClick`, and `Help` trigger marked with
     `data-coral-narrow-focus`), explicit desktop-editing boundary banner
     (`data-coral-narrow-notice`), and read-only diagram preview:
     - For `sequence`: `<style>{caveatFontCss028()}</style>` + `<SequenceDiagram>`
       receiving `graph`, `themeMode`, `fontSettings`,
       `renderStyle028={baseRenderStyle028(sequence.renderStyle028)}`, and
       `renderStyle0214={sequence.renderStyle028}` (omitting `theme`,
       `selected`, `onSelect`).
     - For spatial / GraphIR diagrams: build Blob `objectUrl` in `useEffect`
       from `canvas.renderPreviewSvg()` (recomputing on `dsl`, `nodes`, `edges`,
       `isLoading`, `sceneError028`, `renderStyle028`, `themeName`; guarding
       `typeof URL.createObjectURL === 'function'` and revoking previous object
       URLs on update/unmount) and render `<img src={previewUrl} ... />`
       constrained cleanly via `max-width: 100%; height: auto; display: block`,
       with clear loading/error/empty fallback text when `null`.
   - Render scrollable read-only `.coral` `<pre>` source (`overflow-x: auto`)
     with a `Copy .coral` button that writes to `navigator.clipboard?.writeText`
     safely and announces success/unavailability via live status without throwing.
   - Add unit tests in
     `packages/diagram-editor/test/NarrowReadOnlyView0220.test.tsx`.

### 2.4 Workstream D — Lightweight `#8a` Cross-Browser Gate & Capability Truth

1. **`playwright.crossBrowser.config.ts` & `package.json`:**
   - Create `playwright.crossBrowser.config.ts` completely separate from
     `playwright.config.ts`:
     - `port = process.env.CORAL_E2E_PORT ?? '4174'`,
       `origin` built from loopback `127.0.0.1` and `port`
     - `testDir: './e2e'`, `testMatch: ['cross-browser-smoke0220.spec.ts']`
     - `workers: 2`, `retries: 0`, `forbidOnly: !!process.env.CI`
     - `use`: set `baseURL: origin` and `coral-welcome-seen:${version}` storage
       state
     - `projects`: `firefox` (`Desktop Firefox`) and `webkit`
       (`Desktop Safari`)
     - `webServer`: preview `@coral-viz/diagram-editor` on `127.0.0.1` / `port`
       (`--strictPort`), checking `${origin}/coral/` with
       `reuseExistingServer: !process.env.CI && !process.env.CORAL_E2E_PORT`,
       `timeout: 120_000`
   - Add `"test:e2e:cross-browser": "playwright test --config
     playwright.crossBrowser.config.ts"` in root `package.json`.
   - Leave `playwright.config.ts` and `.github/workflows/ci.yml` (`16` jobs)
     untouched.
2. **`e2e/cross-browser-smoke0220.spec.ts`:**
   - Runs cleanly in Firefox, WebKit, and Chromium (full phase) with ZERO
     `test.skip`:
     1. Clean launch renders diagram nodes with zero `pageerror`s.
     2. Edit `@diagram architecture` source, place a node via **Stencil Palette**
        (verifying drag/drop or accessible tile placement works cleanly across
        Firefox & WebKit), and verify 1-step Undo/Redo (`Redo` / `Undo` UI
        buttons alongside keyboard shortcut verification) restores exact source.
     3. Primary `Save` triggers `.coral` download fallback containing exact
        authored source bytes.
     4. Narrow `< 800px` (`390x844`) verifies two clean scenarios (honoring
        `useEditorController` startup recovery precedence):
        - Clean `?example=order-service&catalog=1.0.0` shows `DeepLinkCue`,
          desktop Chrome notice, rendered preview, copyable `.coral` source, and
          `scrollWidth <= innerWidth` (including `Dismiss` focus check).
        - Seeded local recovery (`localStorage` `'coral-diagram-recovery'`) +
          reload displays `RecoveryBanner` cleanly at `390x844` without
          horizontal overflow or button clipping.
3. **Capability Truth Preservation:**
   - `platform-firefox`, `platform-safari`, `platform-edge`, and
     `platform-accessibility` remain `experimental` and `platform-mobile`
     remains `unsupported` across `scripts/fixtures/capability-matrix.json` and
     `docs/use/reference/browser-support.md`.

## 3. File Blast Radius & Protection Invariants

| Scope | Files |
| --- | --- |
| **Created** | `dev/releases/0.2.20/slice-40/plan.md`, `website/src/data/generated-mermaid-samples.js`, `packages/diagram-editor/src/components/NarrowReadOnlyView0220.tsx`, `packages/diagram-editor/test/NarrowReadOnlyView0220.test.tsx`, `playwright.crossBrowser.config.ts`, `e2e/cross-browser-smoke0220.spec.ts` |
| **Modified** | `website/src/data/{diagram-sources.js,samples.js}`, `website/scripts/generate-diagrams.mjs`, `website/src/scripts/mermaid-tabs.js`, `website/{index.html,compare/index.html,learn/spatial-intent/index.html,examples/index.html}`, `website/tests/home.spec.mjs`, `scripts/verify-website.mjs`, `packages/diagram-editor/src/{AppView.tsx,useEditorController.ts,visual-system.css,components/DeepLinkCue.tsx}`, `package.json` |
| **Protected / Untouched** | `.github/workflows/ci.yml` (`16` jobs), `playwright.config.ts`, `website/package.json` & `website/package-lock.json` (`^0.2.17` / `0.2.17` held pre-publish), `website/README.md`, `scripts/fixtures/capability-matrix.json`, `docs/use/reference/browser-support.md`, `packages/render/src/symbols/architecture.ts`, all `0.2.8`–`0.2.17` frozen catalog digests, `packages/browser` payload (`<= 900 KiB`, 2 WOFF2 faces), public `@coral-viz/*` API (`api-compat` 0 removals) |

## 4. Verification Matrix (Post-Implementation)

1. `npm --prefix /mnt/data/worktrees/dev-0.2.20 run build`
2. Regenerate website samples:
   `CORAL_CLI_PATH=/mnt/data/worktrees/dev-0.2.20/packages/render/dist/cli.js
   npm --prefix /mnt/data/worktrees/dev-0.2.20/website run generate:diagrams`
3. `npm --prefix /mnt/data/worktrees/dev-0.2.20 run verify:website` (runs
   `--check` with candidate `cli.js`, Vite build, and Playwright 5-route MPA /
   zero-CDN / 390×844 / axe audit)
4. Standalone fallback check (`node website/scripts/generate-diagrams.mjs
   --validate-only` without `CORAL_CLI_PATH`, plus negative missing-`CORAL_CLI_PATH`
   error check)
5. `npm --prefix /mnt/data/worktrees/dev-0.2.20 run test:e2e:cross-browser`
   (desktop Firefox + WebKit `#8a` smoke)
6. Run Chromium regression suite:
   `npm --prefix /mnt/data/worktrees/dev-0.2.20 run test:e2e --
   --project=chromium e2e/cross-browser-smoke0220.spec.ts
   e2e/slice30-layout-overhaul.spec.ts e2e/slice30-stencil-palette.spec.ts
   e2e/slice20-primary-coral-save.spec.ts`
7. `npm --prefix /mnt/data/worktrees/dev-0.2.20 run test:run -w @coral-viz/diagram-editor`
8. Run workspace quality gates: `lint`, `api-compat`, `test:workflow-policy`,
   `test:release-closure`, `test:capability-truth`, `check:docs`, `lint:md`,
   `node scripts/sync-website-catalog.mjs --check`, and `test:run -w
   @coral-viz/browser -- test/bundle.test.ts`
9. Banned terminology grep (retired architecture-framework acronym) on diff
   (`:!dev/releases/0.2.20`) and all `website/` source files (`0` matches).
