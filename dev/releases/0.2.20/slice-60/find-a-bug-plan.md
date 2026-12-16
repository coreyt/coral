# Coral 0.2.20 — Slice 60 Plan: Pre-Tag Almost-Escape Hunt

Status: **Approved — Ready for Hunt Execution** on branch
`dev/0.2.20` in `/mnt/data/worktrees/dev-0.2.20` (`HEAD` `89e94c7f`, post-Slice-50),
following `almost-escape-hunt` methodology.

## 1. Mined History & Trunk Risk Mapping (`v0.2.15`–`main`)

Inspecting tail pre-tag, early post-release, and recent trunk commits across
`v0.2.15`–`v0.2.18` (`git log --oneline v0.2.14..main`) and cumulative `0.2.20`
changes across `main..89e94c7f` surfaced four recurring defect-injection patterns
mapped onto every `0.2.20` surface (`language`, `render`, `browser`, `viz`,
`mcp-server`, `diagram-editor`, `website`):

| Mined Source | Recurring Defect Pattern | `0.2.20` Attack Surface |
| --- | --- | --- |
| `f14edd1f`, `f77f94a0`, `795b1d36` | **Clean-room / packaged-artifact isolation**: standalone scripts pulling dev-only dependencies, recursive schema validation regressions, locked dependency skew | Built `packages/render/dist/cli.js`, built MCP `coral_convert`, standalone `@coral-viz/browser` ESM/IIFE bundles, `smoke:consumer`, `verify-website.mjs` |
| `78b1c4cc`, `df2b0507`, `b7f257b7`, `1183f403`, `0533d60d`, `812d1a0d` | **Constrained-CPU timing, zoom & responsive state races**: editor interaction bugs, `2x` text scale overflow, panel collapse measurement drift, async race & lock handling | Slice 20 `.coral` FS Access (`saveTargetEpochRef`, `webdriver` guard, reserved Windows filenames), Slice 30 Stencil (`SequencePane`, nested `group` drop, source lock), Slice 40 `< 800px` `NarrowReadOnlyView0220` & `800px–1000px` `AppHeader` overflow |
| `426e8b0e`, `a0929904` | **Corpus/boundary escapes in routing & Parrotfish styling**: 180-degree collinear hairpins escaping small corpora until `test:route-robustness`, notation styling defects | Slice 50 `batchRouter0211` `240`-route & `160/320` cutoff cliffs, `uml-class` bypass, `coordinateSelfLoops0220`, `parallelContactClearance`, `parrotfishCore` short-cylinder & nested `children`-only fill, `@coral-viz/viz` `SequenceDiagram`, `textRenderer` `compact` profile |
| `d2acb26e`, `0533d60d` | **Mermaid transpiler edge inputs & website asset drift**: real-world Mermaid edge constructs, pre-release website example mismatch | Slice 20 `lossCategory.ts`, CLI `convert` `--strict`/`--flowchart-target`/`--state-target-edition`, MCP `coral_convert`, Slice 40/50 `verify:website` |

## 2. Adversarial & Stress Probe Matrix (Non-Vacuous, Built Artifacts)

All custom probe scripts and fixtures live strictly under `/tmp/coral-0220-hunt-*`
and are deleted before Slice 60 commit (no files written into `./e2e` or repo
packages during probing). Probes target adversarial boundaries, cutoff cliffs,
and 2-core constrained (`taskset -c 0,1`) timing against built `dist/` outputs.

### Category 1 — Built CLI, Built MCP Server & Consumer Artifacts

- **Probe 1.1 (Adversarial Built CLI Matrix — `/tmp/coral-0220-hunt-cli`):**
  Run `node packages/render/dist/cli.js` directly against crafted edge inputs
  across real CLI modes (`validate`, `convert`, `render --format svg|html|txt|ascii`):
  - Malformed/edge inputs: UTF-8 BOM, `0 B` empty `.coral` / `.mmd`, valid
    JSON `{}` missing GraphIR fields, truncated `.coral.json`, GraphIR `2.0.0`,
    `.coral.json` passed directly to `render` (`WORKSPACE_JSON_UNSUPPORTED_DIAGNOSTIC`),
    nonexistent input path, and invalid `--format bad` / `--style bad` /
    `--flowchart-target bad`.
  - Valid adversarial `convert` flags: `--flowchart-target block`,
    `--flowchart-target architecture`, `--edge-style-mode portable`, and
    `--state-target-edition 0.2.8` (both `--strict` and non-strict), verifying
    exact exit codes (`0` / `1` / `2`) and structured JSON/diagnostic envelopes.
- **Probe 1.2 (Built Consumer, Corpus & Fuzz Suites):**
  Run `npm run smoke:consumer`, `npm run test:inherited-consumers`,
  `npm run test:coral-corpus`, `npm run check:icons`, and
  `npm run test:fuzz:extended` (`128` generated inputs up to `512` chars across
  `1`–`4` nodes).
- **Probe 1.3 (Built MCP Server `coral_convert` & `coral_render` Probe — `/tmp/coral-0220-hunt-mcp`):**
  Spawn or invoke built `packages/mcp-server/dist/` JSON-RPC tools over stdio:
  verify `coral_convert` `structuredContent.lossSummary`
  (`semanticCount`/`layoutCount`/`cosmeticCount`), per-diagnostic `lossCategory`,
  `strict: true` refusal behavior, and `coral_render` with `{ content,
  options: { style: "parrotfish" | "pf" | "anemone" | "ane", theme: "light" |
  "dark" } }` on `uml-state` & `uml-sequence` (verifying style styling tokens
  rather than silent `lowfi` fallback).

### Category 2 — 2-Core Constrained Editor, Breakpoints & Save Concurrency (`taskset -c 0,1`)

- **Probe 2.1 (2-Core Breakpoint, `NarrowReadOnlyView0220` & `AppHeader`):**
  Using Playwright config in `/tmp/coral-0220-hunt-e2e/playwright.config.mjs`
  (`--config` with `webServer.cwd` set to `/mnt/data/worktrees/dev-0.2.20` and
  importing repo `@playwright/test` directly by path without modifying `./e2e`)
  under `taskset -c 0,1`:
  - Resize dynamically `800px -> 799px -> 390px -> 900px (AppHeader overflow) ->
    800px` with active diagrams, `2x` text scale, deep link, and recovery
    banner: assert preserved authored source, preserved recovery/banner state,
    clean mutually exclusive swap between `<DesktopAppView>` and
    `<NarrowReadOnlyView0220>` (re-framing cleanly on return to `800px`, no
    custom pan/zoom camera oracle), `<NarrowReadOnlyView0220>` `Copy .coral`
    (with and without `navigator.clipboard`), `SequenceDiagram` narrow preview,
    `AppHeader` overflow `Load` action at `900px`, zero horizontal overflow, and
    zero `pageerror`s.
- **Probe 2.2 (2-Core Stencil Palette, Save Races & Notation Transitions):**
  Under `taskset -c 0,1`:
  - Stub `navigator.webdriver = false` (matching
    `e2e/slice20-primary-coral-save.spec.ts`) so `fileSave0220.ts` reaches
    mocked `showSaveFilePicker`; test delayed handle resolution racing with a
    document switch (`saveTargetEpochRef`), `AbortError`, permission denial
    fallback, reserved Windows filenames (`con`, `aux`, `lpt9`), and `.coral.json`
    -> `.coral` derivation (`deriveCoralFilename`/`buildCliRenderCommand`).
  - Exercise `SequencePane` stencil drop, nested `group` container drop,
    `Shift`-pinned drops interleaved with `Undo`/`Redo`, drop block while
    `unparsedUserTextRef` is locked (`Finish the current Coral source update`),
    and notation switches accepting `window.confirm` (`page.on('dialog', ...)`).
- **Probe 2.3 (Editor Robustness, Performance & Cross-Browser Gates):**
  Run `npm run test:e2e:robustness` (`playwright.robustness.config.ts`),
  `npm run test:e2e:cross-browser` (`firefox` + `webkit`, sandbox-first and
  retrying unsandboxed only if Firefox user-namespace creation fails),
  `taskset -c 0,1 npm run test:performance:editor` (400-node spatial resolver
  benchmark), and `npm run test:e2e:performance`.

### Category 3 — Layout Cliffs, Self-Loops, Parrotfish & `textRenderer` Boundaries (`taskset -c 0,1`)

- **Probe 3.1 (Route Robustness & Render Benchmarks Under 2 Cores):**
  Run `taskset -c 0,1 npm run test:route-robustness` and
  `taskset -c 0,1 npm run test:performance:render`.
- **Probe 3.2 (Exact Batch-Router Scaling Cliffs & `uml-class` Exclusion — `/tmp/coral-0220-hunt-layout`):**
  Import public built entrypoints `@coral-viz/render/layout` (`dist/layout/index.js`:
  `resolveSpatialLayout`), `@coral-viz/render/svg-layout` (`dist/svg/layout.js`:
  `layoutGraphForSvg`), and `@coral-viz/render` (`dist/index.js`) under
  `taskset -c 0,1` and test exact threshold pairs:
  - `(140 nodes, 240 edges)` vs `(140 nodes, 241 edges)` for Phases E3/E4 cutoff.
  - `(160 nodes, 320 edges)` vs `(161 nodes, 322 edges)` plus `uml-class` for
    the `batchRouter0211` enable/disable cliff (`parallelContactClearance` `12`
    vs `18`), asserting `< 15s` completion, identical repeat output, `0` `NaN`
    coordinates, and `0` `180`-degree collinear hairpin spikes.
- **Probe 3.3 (Adversarial Self-Loop Contour & Protection Geometry — `/tmp/coral-0220-hunt-layout`):**
  Through public `@coral-viz/render/svg-layout` and `@coral-viz/render`, test
  self-loops on curved shapes (`diamond`, `ellipse`, `cylinder`),
  `uml-state-fork`, multiple self-loops on one node, cramped `14px` neighbors,
  self-loops on leaf nodes *inside* a container vs container-owned self-loops
  (respecting `isContainer` skip in `batchRouter0211.ts:3950`), named
  `sourcePort`/`targetPort`, and explicit `routeIntent`: assert orthogonal legs
  on auto leaf-node loops (`dx === 0 || dy === 0`), zero neighbor overlaps, and
  unchanged authored/named-port routes.
- **Probe 3.4 (Parrotfish, `SequenceDiagram` React & Compact `renderText`):**
  - Importing `@coral-viz/render` (`dist/index.js`) and `@coral-viz/viz`
    (`dist/index.js` under `jsdom` or Vitest): test 3-level `children`-only
    nested containers across `infrastructure` (with `k8s`), `architecture`,
    `bpmn`, `uml-state`, and `sketch`; test short `cylinder` / `rectangle` /
    `stadium` / `note` cards (`80x36`, `120x35`, `96x44`, wrapped long labels,
    explicit `[K8s]`, `symbol-marker`, duotone icon badges) verifying rim
    clearance (`>= 0.40`) and zero badge/pill/text collisions; test
    `SequenceDiagram` React component with custom `theme`, `dark` mode, and
    `parrotfish`/`pf` presets.
  - Test `renderText` with valid Coral `layout [direction: DOWN|UP|LEFT|RIGHT]`
    vs `layout [direction: DOWN, algorithm: layered]` using BOTH default
    `document` profile AND `{ profile: 'comment', density: 'compact' }` so
    `compactLayout` (`cellLayout.ts`) executes non-vacuously.

### Category 4 — Mermaid Honest Loss Accounting & Website End-to-End Parity

- **Probe 4.1 (Adversarial Mermaid Loss Taxonomy & Strict Exit Gates):**
  Run `node packages/render/dist/cli.js` against `10` tricky Mermaid inputs in
  `/tmp/coral-0220-hunt-mmd` (nested `subgraph`s, `classDef`/`style`/`click`,
  HTML `<br/>`, Unicode text, `uml-sequence` `par`/`critical`/`break`, ERD
  attributes, unsupported `gantt`/`pie`, `--flowchart-target block` vs
  `architecture`), asserting `--strict` exit refusal on loss, structured loss
  accounting, and `validate` acceptance on converted outputs.
- **Probe 4.2 (Full Website Parity & Runtime Benchmarks):**
  Run `CORAL_CLI_PATH=packages/render/dist/cli.js npm --prefix website run
  generate:diagrams` (asserting `0` git diff afterwards), `npm run
  verify:website`, `npm run test:performance:language`, `npm run
  test:performance:viz`, and `npm run test:online-delivery`.

## 3. Target Environment Matrix, Fix Gate & Invariants

| Environment / Target | Status & Execution Scope |
| --- | --- |
| Standard Linux (`Node v26.8.2`, `npm 12.0.2`) | **EXECUTED** (`CLI`, `MCP`, `render`, `browser`, `language`, `viz`, `diagram-editor`, `website`) |
| 2-core throttled (`taskset -c 0,1`) | **EXECUTED** (Probes `2.1`, `2.2`, `2.3`, `3.1`, `3.2`) |
| Headless Chromium (`Playwright`), Firefox & WebKit (`#8a`) | **EXECUTED** (`Probes 2.1–2.3`) |
| Native Windows / macOS runners | **UNAVAILABLE / NOT RUN** (Linux-only host; covered post-candidate in CI) |
| Node `v24.19.0` minimum-runtime `smoke:api-compat-consumers` | **UNAVAILABLE / NOT RUN** (`scripts/api-compat-consumers.mjs` requires `v24.19.0` host) |
| Native non-WebDriver OS FS Access picker & GPU `test:e2e:on-device` | **UNAVAILABLE / NOT RUN** (Chromium WebDriver host without hardware accelerator; FS Access flows probed via `navigator.webdriver = false` harness) |

- **Any confirmed defect:** Record reproduction in `/tmp/coral-0220-hunt-*` or
  regression test, follow TDD RED -> GREEN, re-verify impacted packages (plus
  `website/` if CLI/render changed), obtain Pro-tier (`research`, `Model:
  "pro"`) code review `APPROVE`, and record in `status/slice-60.md`.
- **Protected invariants (`0` exceptions):** `0` grammar breaks, `npm run
  api-compat` green, `0 B` diff on `packages/render/src/symbols/*`, `@coral-viz/browser`
  gzip-9 `<= 900 KiB` with exact `2` WOFF2 faces, and `0` banned acronym hits.
