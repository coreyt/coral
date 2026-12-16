# Coral 0.2.20 — Slice 40 Status Record

Status: **Complete (Pro-Tier Code Review Approved)** — executed on branch
`dev/0.2.20` in `/mnt/data/worktrees/dev-0.2.20` above `39aa9637`
([Slice 40 Plan](../slice-40/plan.md)).

## 1. Completed Scope

- **Plan Review & Lock (`f9beda23-14e0-423d-89ef-44dec14482b3`):**
  - Authored [slice-40/plan.md](../slice-40/plan.md), resolved `2` P0, `4` P1,
    `2` P2, and `2` Nit findings through `FIX-1` (`APPROVE`), and committed the
    locked plan at `39aa9637`.
- **Workstream A — CLI-Generated Website Samples & Non-Mutating Verification:**
  - Added Node-safe `MERMAID_SAMPLE_INPUTS` (`flowchart` with
    `['--flowchart-target', 'block', '--strict']`, plus `sequence`, `erd`, and
    `state` with `['--strict']`) in
    [diagram-sources.js](../../../../website/src/data/diagram-sources.js).
  - Updated [generate-diagrams.mjs](../../../../website/scripts/generate-diagrams.mjs)
    with strict flag validation, `CORAL_CLI_PATH` resolution (`resolve` +
    existence check with `@coral-viz/render` fallback), `spawnSync` capture of
    stdout/stderr diagnostics, `--strict` checking (`0 semantic, 0 layout, 0
    cosmetic`), `coral validate` verification of all canonical and converted
    Mermaid snippets, generated
    [generated-mermaid-samples.js](../../../../website/src/data/generated-mermaid-samples.js),
    and non-mutating `--check` / `--validate-only` modes.
  - Wired pre-`chdir` `CORAL_CLI_PATH` resolution and pre-check `npm ci` order in
    [verify-website.mjs](../../../../scripts/verify-website.mjs) while keeping
    `website/package.json` (`^0.2.17`) and `website/package-lock.json` (`0.2.17`)
    untouched pre-publish.
  - Updated [samples.js](../../../../website/src/data/samples.js) and
    [mermaid-tabs.js](../../../../website/src/scripts/mermaid-tabs.js) to drive
    `#mmd-in`, `#mmd-out`, and `#mmd-status` from generated CLI outputs.
- **Workstream B — Grounded Website Copy & Interactive-Illustration Framing:**
  - Updated [website/index.html](../../../../website/index.html) to label
    `.paper-sheet` as an interactive illustration (`Interactive illustration
    (scripted preview) · Open live workbench`) without `.paper-sheet` toggle
    height jump, remove `"Verified · 0 loss"`, match initial `#mmd-out` /
    `#mmd-status` to `GENERATED_MERMAID_SAMPLES.flowchart`, and refresh Section
    02 copy for drag-and-drop **Stencil Palette** and primary `.coral` Save
    (`Ctrl/Cmd+S`).
  - Grounded [website/compare/index.html](../../../../website/compare/index.html)
    (`Text-first OSS (Mermaid Chart offers a paid visual editor)` plus exact
    `0.2.14` 12-case `NormalizedDiagram0211` tool editions, layout defaults,
    and scope limits),
    [website/learn/spatial-intent/index.html](../../../../website/learn/spatial-intent/index.html)
    (retaining `96.91/100`, `68.80`, `67.15`, `34.43`), and
    [website/examples/index.html](../../../../website/examples/index.html)
    (preserving `sync-website-catalog.mjs` copy bounds).
  - Updated [home.spec.mjs](../../../../website/tests/home.spec.mjs) to reject
    unqualified loss claims, assert Hero height stability and interactive
    illustration framing, validate initial + all 4 clicked Mermaid tabs against
    `GENERATED_MERMAID_SAMPLES`, and verify grounded benchmark / copy strings.
- **Workstream C — Independent `< 800px` Responsive View (`NarrowReadOnlyView0220`):**
  - Added safe `renderPreviewSvg` on `controller.canvas` in
    [useEditorController.ts](../../../../packages/diagram-editor/src/useEditorController.ts),
    extended `restoreWorkspaceFocus` in
    [DeepLinkCue.tsx](../../../../packages/diagram-editor/src/components/DeepLinkCue.tsx),
    extracted `<DesktopAppView>` in
    [AppView.tsx](../../../../packages/diagram-editor/src/AppView.tsx) with
    `matchMedia('(max-width: 799px)')` switching, and created
    [NarrowReadOnlyView0220.tsx](../../../../packages/diagram-editor/src/components/NarrowReadOnlyView0220.tsx)
    plus responsive styles in
    [visual-system.css](../../../../packages/diagram-editor/src/visual-system.css)
    and unit tests in
    [NarrowReadOnlyView0220.test.tsx](../../../../packages/diagram-editor/test/NarrowReadOnlyView0220.test.tsx).
- **Workstream D — Lightweight `#8a` Cross-Browser Smoke Gate:**
  - Added [playwright.crossBrowser.config.ts](../../../../playwright.crossBrowser.config.ts),
    [e2e/cross-browser-smoke0220.spec.ts](../../../../e2e/cross-browser-smoke0220.spec.ts),
    and `"test:e2e:cross-browser"` in
    [package.json](../../../../package.json) for desktop Firefox + WebKit
    authoring and `390x844` read-only smoke verification, keeping `.github/`
    (`16` jobs), `playwright.config.ts`, and Chrome-only capability truth
    untouched.
- **Pro-Tier Adversarial Code Review (`bb160889-1b80-4779-ac24-7c98be2abdb5`):**
  - Reviewed all `15` modified and `5` created files; returned **`APPROVE`**
    (`0` P0/P1/P2; `1` non-blocking Nit on hypothetical non-`--strict` sample
    stderr fallback).

## 2. Verification Evidence

| Check | Scope & Timing | Result |
| --- | --- | --- |
| Candidate CLI diagram generation | `CORAL_CLI_PATH=packages/render/dist/cli.js npm --prefix website run generate:diagrams` | **PASS** (`22` validations, `4` Mermaid conversions `@diagram` `block`/`uml-sequence`/`erd`/`uml-state` with `0 semantic, 0 layout, 0 cosmetic`, `19` SVGs + text & Mermaid modules generated) |
| Unified website verification | `npm run verify:website` (post all Slice 40 edits) | **PASS** (`--check` parity on `19` SVGs + fixtures + Mermaid samples, Vite build `53` modules, `website/dist` 5-route MPA / zero-CDN / `390x844` / axe Chromium smoke) |
| Fallback & negative CLI checks | `--validate-only` (without `CORAL_CLI_PATH`) + `sync-website-catalog.mjs --check` + `example-catalog.test.mjs` + invalid flag / missing CLI probes | **PASS** (`--validate-only` exit `0`; `15` catalog examples / `4/4` tests pass; all `4` negative probes exit `1`) |
| Editor build & unit suites | `build -w @coral-viz/diagram-editor` + full `test:run -w @coral-viz/diagram-editor` | **PASS** (`149/149` files, `2469` passed, `2` pre-existing skipped; `NarrowReadOnlyView0220.test.tsx` `9/9`) |
| Cross-browser `#8a` smoke | `npm run test:e2e:cross-browser` (`firefox` + `webkit`, unsandboxed for Firefox userns) | **PASS** (`10/10` in `16.9s`, zero retries/skips) |
| Chromium Playwright suite | `cross-browser-smoke0220`, `slice30-layout-overhaul`, `slice30-stencil-palette`, `slice20-primary-coral-save`, `slice40-deep-links` | **PASS** (`36/36` across `5` specs; `cross-browser-smoke0220` `5/5`) |
| ESLint, API compat & policies | `lint`, `api-compat`, `test:workflow-policy`, `test:release-closure`, `test:capability-truth` | **PASS** (`0` lint errors, `62/62` + `16/16` + `typecheck`, `17/17` policy, `16/16` capability truth, release-closure exit `0`) |
| Docs, markdown & browser payload | `lint:md` (re-verified with status record), `check:docs`, `@coral-viz/browser -- test/bundle.test.ts` | **PASS** (`lint:md` `0` issues; `56` pages / `38` doc tests; `22/22` bundle tests at `818.2 KiB <= 900 KiB`, 2 WOFF2 faces) |
| Protected paths & banned terms | `git diff --stat` on `packages/render`, `packages/browser`, `docs/`, `capability-matrix.json`, `playwright.config.ts`, `ci.yml`, `website/package*`, `website/README.md` + grep `\bC4\b` & `(?:0\|zero)[- ]loss` | **PASS** (`0 B` protected diff, `0` banned matches) |

## 3. Next Step

Proceed sequentially to **Slice 50** (Core Diagram Craft Quick Wins with explicit
`0.2.21` follow-up boundary): inspect `parrotfishCore.ts`, `SequenceDiagram.tsx`,
`sequence.ts`, `textRenderer/index.ts`, `spatial.ts`, `batchRouter0211.ts`, and
`layoutCorpus0211.test.ts`, author and Max-review `dev/releases/0.2.20/slice-50/plan.md`,
implement presentation and routing/text quick wins within bundle and `api-compat`
invariants, regenerate `website/` SVG assets, and re-verify `verify:website`.
