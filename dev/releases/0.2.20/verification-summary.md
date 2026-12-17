# Coral 0.2.20 — Verification Summary

Status: **Published & Closed (Coral 0.2.20)** — verified locally and across all
`16` hosted CI jobs / `20` required cells + `final-candidate`, published to
npm, promoted to GitHub Pages, sealed at immutable tag `v0.2.20`, and verified
post-publish in `website/` (`@coral-viz/render@^0.2.20`). See
[closure.md](closure.md).

Prior to publication, four test/harness files
(`scripts/example-catalog-browser.mjs`, `e2e/my-icons-starter-packs029.spec.ts`,
`e2e/user-symbol-interchange029.spec.ts`, and
`e2e/acceptance028-source-owned.spec.ts`) were aligned, owner HITL Release
Authorization (`2026-12-16`) enabled `"publicationAuthorized": true` in
[renderer-candidate.json](renderer-candidate.json), and `vite` was patched to
`8.3.7` / `6.4.6` for `GHSA-p4f5-76q4-ffq7` after initial `publish.yml` run
`49905353305` blocked cleanly in `verify` (`0` npm mutations). Post-publish,
[website/package.json](../../../website/package.json) bumped `@coral-viz/render`
from `^0.2.17` to `^0.2.20` and passed live npm parity without `CORAL_CLI_PATH`.

## 1. Local Release Gate Results

| Gate | Status | Counts & Key Metrics |
| :--- | :--- | :--- |
| Toolchain & workspace build | **PASS** | Node `26.8.2`, npm `12.0.2`; all `6` public packages + editor built (`packages/render/dist/cli.js --version` = `0.2.20`; editor identity `version: "0.2.20"`) |
| Browser IIFE & ESM size (`R-061 AC-4`) | **PASS** | `bundle.test.ts`: `22/22`; `gzip -9`: IIFE `825.5 KiB`, ESM `825.5 KiB` (`<= 900 KiB` cap); exact `2` bundled WOFF2 font faces |
| Lint, Markdown, links & docs | **PASS** | `eslint`: `0` errors (`125` warnings); `lint:md`: `0` issues; `check:docs`: `38/38` doc tests + structure/links; `test:capability-truth`: `16/16`; `test:canvas-creation-contract`: `3/3`; `check:icons`: `3732` checked / `3730` accepted / `2` refused; `check:browser-canary`: pass |
| Advisory fragment check (`audit:fragments`) | **ADVISORY (non-blocking)** | Per `docs/contribute/reference/testing.md`, non-blocking `knip` scan exits `1` on baseline workspace exclusions plus `3` `0.2.20` exported helper interfaces (`StencilDragPayload0220`, `CoralFileWritable`, `CoralSavePickerOptions`) |
| Secrets & dependency security | **PASS** | `check:gitleaks`: `0` leaks (`46.86 MB`); `test:gitleaks`: `5/5`; `audit:dependencies`: `0` high / `0` critical (`15` moderate across `840` total deps after patching `vite` to `8.3.7` / `6.4.6` for `GHSA-p4f5-76q4-ffq7`); `website` `npm audit --audit-level=high`: `0` high / `0` critical (`4` moderate) |
| Release & workflow contracts | **PASS** | `test:release-version`: `6/6`; `test:workflow-policy`: `17/17`; `check:workflow-policy`: pass; `test:release-controls`: `32/32`; `test:release-closure`: `109/109`; `node scripts/release-notes.mjs 0.2.20`: pass; `example-catalog.test.mjs` + `ci-workflow.test.mjs`: `24/24` |
| Language spec, corpus, API & fuzz | **PASS** | `test:language-spec`: `31/31`; `check:language-spec`: `50` fixtures / `220` GraphIR 3 + `358` candidate dispositions / `24` deltas; `test:coral-corpus`: `21/21`; `api-compat`: `62/62` + `16/16` + workspace `typecheck`; `check:graphir-adoption`: pass (`@graph-ir/core@0.2.4`); `test:fuzz`: pass (`0` failures); `test:route-robustness`: `205/205` |
| Standalone `website/` & tarball parity | **PASS** | `sync-website-catalog.mjs --check`: `15` examples / `13` notations / catalog `1.0.0`; `verify:website`: `19` SVGs + fixtures + Vite `8.3.7` build + 5-route `home.spec.mjs`; temp-sandbox `0.2.20` tarball install AND post-publish npm `@coral-viz/render@^0.2.20` install (`generate-diagrams.mjs --check` `19/19` SVGs + fixtures without `CORAL_CLI_PATH`) |
| Workspace unit & coverage gates | **PASS** | `@coral-viz/language`: `45/45` (`1,780`); `@coral-viz/render`: `143/143` (`3,209`); `@coral-viz/browser`: `22/22` (`386`); `@coral-viz/viz`: `51/51` (`927`, `87.82%` Stmts / `90.07%` Lines); `@coral-viz/mcp-server`: `23/23` (`457`, `90.04%` Stmts / `91.43%` Lines); `@coral-viz/diagram-editor`: `149/149` (`2,469` passed, `2` skipped in `test/App.test.tsx:2700` & `test/onDeviceModel/choices.test.ts`, `87.6%` Stmts / `90.33%` Lines) |
| Playwright E2E suite (`test:e2e`) | **PASS** | `318/318` Chromium tests passed (`4.4m`, `0` failed, `0` skipped) |
| Cross-browser `#8a` smoke (`test:e2e:cross-browser`) | **PASS** | `10/10` passed (`5` Firefox + `5` WebKit, `16.1s`; unsandboxed Firefox retry due to Linux user-namespace container sandbox `ENOSYS`) |
| Performance budgets (`test:performance`) | **PASS (with 3 expected skips)** | `language`: `12/12` (`2.90s`); `render`: `13/13` (`51.46s`); `viz`: `1/1` (`2.02s`, `p95=11.39ms`); `editor`: `1/1` (`130ms`, `8ms`); uncontended `test:e2e:performance`: `5` passed, `3` skipped sampled My Icons rounds requiring `CORAL_ICON_SAMPLES_029` (`5.0m`; `WAYPOINT_INPUT_TO_PAINT` `p95=28.40ms <= 45ms`) |
| Online delivery (pre-commit & integration) | **PASS** | `test:online-delivery`: `15/15`; `test:online-delivery:integration`: `1/1` uncontended (`139.8s`; `htmlPages=1015`, `files=1027`, `localLinks=49646`, `fragments=15577`) |
| Online delivery (clean-checkout gate) | **PASS (`3403aeba` verified)** | Verified `build:online && verify:online && clean:static` at product commit `3403aeba96ee883a9f559d0d9a4e0815375e9795` (plus earlier `07a36c8c` & `c15c1036`) |
| Consumer & native smokes | **PASS** | `smoke:native`: passed on `linux-x64`; `smoke:consumer`: passed on `linux-x64` |
| Frozen & published boundaries | **PASS** | `packages/render/src/symbols/*`: `0 B` diff; `@graph-ir/core@0.2.4` & `libavoided-js@0.1.3` unchanged; `website/package.json` updated post-publish to `@coral-viz/render@^0.2.20`; `renderer-candidate.json`: `publicationAuthorized: true` |

Note on `test:e2e:performance`: when `test:performance` first chained straight
from the vitest benchmarks into Playwright, test `8/8`
(`e2e/spatial-waypoint-performance029.spec.ts`) exceeded its `90s` timeout after
slow SVG calibration under load; running `spatial-waypoint-performance029.spec.ts`
solo passed in `5.6s` (`p95=28ms <= 45ms`), and running uncontended
`npm run test:e2e:performance` passed `5 passed, 3 skipped (5.0m)` with
`p95=28.40ms <= 45ms`. Similarly, `test:online-delivery:integration` hit `180s`
during directory cleanup on one chained run after `verifyIntegratedApi` passed,
and passed cleanly in `139.8s` uncontended.

## 2. Hosted Final-Candidate Evidence & Published Closure

- **Product Commit SHA:** `3403aeba96ee883a9f559d0d9a4e0815375e9795`
- **Immutable Tag:** `v0.2.20` (`a0c653d625289f2e30c548d6f1d7c8617031f4b2`)
- **Final-Candidate CI (`16` jobs / `20` cells + `final-candidate`, `21/21`):**
  [Run 49910692171](https://github.com/coreyt/coral/actions/runs/49910692171)
- **npm Publication (`6` packages + SLSA provenance + live `npm view`):**
  [Run 49946809287](https://github.com/coreyt/coral/actions/runs/49946809287)
- **GitHub Pages Promotion (`https://coreyt.github.io/coral/`, `HTTP/2 200`):**
  [Run 49948759766](https://github.com/coreyt/coral/actions/runs/49948759766)
- **GitHub Release (`immutable: true`, `draft: false`):**
  [Run 49949232345](https://github.com/coreyt/coral/actions/runs/49949232345)
  / [v0.2.20](https://github.com/coreyt/coral/releases/tag/v0.2.20)
- **Candidate Manifest SHA-256:**
  `07f386d16779f2dd132eca1be1e9504f4c333b040a46d62c446275b0998177da`
- **Release Preflight SHA-256:**
  `bb7bb9d2f843d84d093399a72e162bc6bbcbea58c8c033592d05aeb450b241d9`
- **Closure Record:** [closure.md](closure.md)

## 3. Explicit Local `UNAVAILABLE / NOT RUN` Matrix

- `test:e2e:on-device` (real mobile iOS/Android hardware): **UNAVAILABLE /
  NOT RUN** locally (no device hardware attached).
- External website repository fork: **NOT RUN** (not requested).
- Node `24.19.0`, Windows, and macOS checks ran in hosted GitHub Actions CI
  ([Run 49910692171](https://github.com/coreyt/coral/actions/runs/49910692171))
  after local Linux x86_64 verification on Node `26.8.2` / npm `12.0.2`.

## 4. Mandatory `0.2.21` Core Diagram Craft Revisit Boundary

The broader Core Diagram Craft upgrades deferred from `0.2.20` remain
explicitly scheduled for `0.2.21` ahead of `0.2.22`:

- Edition-gated `POLYLINE`/`SPLINES` routing defaults (`0.2.8`–`0.2.17` frozen)
- Clipart-over-text structural refactors across core symbols
- `uml-state` classifier compartments, `validation.rules`, and `enum` literal
  bodies
- Slice 60 Pro-tier reviewer's non-blocking follow-up on single-edge
  unconstrained `free` `samePort` relocation away from ELK-blocked/labeled
  sides
