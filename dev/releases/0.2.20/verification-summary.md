# Coral 0.2.20 — Verification Summary

Status: **HITL Publication Authorized (Pending Hosted Final-Candidate CI)** on
branch `dev/0.2.20` in `/mnt/data/worktrees/dev-0.2.20` (cut from `main`
`91603f86`). Explicit owner HITL Release Authorization (`2026-12-16`) set
`"publicationAuthorized": true` in
[renderer-candidate.json](renderer-candidate.json) after clean-checkout
verification on `07a36c8c94267f5cbf24da27ef378cb2ccc2cb5c`.

After the candidate version bump, build, unit, coverage, security, consumer,
and packed-tarball website checks passed cleanly, four test/harness files
(`scripts/example-catalog-browser.mjs`, `e2e/my-icons-starter-packs029.spec.ts`,
`e2e/user-symbol-interchange029.spec.ts`, and
`e2e/acceptance028-source-owned.spec.ts`) were aligned without modifying any
package source, manifest, lockfile, or frozen catalog file, followed by all
browser, online-delivery, performance, lint, canary, fuzz, release, and
documentation gates runnable pre-commit, and clean-checkout `build:online &&
verify:online && clean:static` at `07a36c8c94267f5cbf24da27ef378cb2ccc2cb5c`.
The authorized candidate commit runs the same clean-checkout gate before push.
After `publish.yml` run `49905353305` blocked pre-publication on newly
disclosed critical `vite` advisory `GHSA-p4f5-76q4-ffq7` (`0` packages mutated
on npm), `vite` was bumped to `8.3.7` (editor + `website/`) and `6.4.6`
(`vitepress` override), clearing `audit:dependencies` (`0` high / `0` critical)
and re-running build, browser payload, website, online-delivery, and release
gates before fresh `final-candidate` CI.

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
| Standalone `website/` & tarball parity | **PASS** | `sync-website-catalog.mjs --check`: `15` examples / `13` notations / catalog `1.0.0`; `verify:website`: `19` SVGs + fixtures + Vite `8.3.7` build + 5-route `home.spec.mjs`; temp-sandbox `0.2.20` tarball install (`@coral-viz/language` + `@coral-viz/render`): `generate-diagrams.mjs --check` passed `19/19` SVGs + fixtures without `CORAL_CLI_PATH` |
| Workspace unit & coverage gates | **PASS** | `@coral-viz/language`: `45/45` (`1,780`); `@coral-viz/render`: `143/143` (`3,209`); `@coral-viz/browser`: `22/22` (`386`); `@coral-viz/viz`: `51/51` (`927`, `87.82%` Stmts / `90.07%` Lines); `@coral-viz/mcp-server`: `23/23` (`457`, `90.04%` Stmts / `91.43%` Lines); `@coral-viz/diagram-editor`: `149/149` (`2,469` passed, `2` skipped in `test/App.test.tsx:2700` & `test/onDeviceModel/choices.test.ts`, `87.6%` Stmts / `90.33%` Lines) |
| Playwright E2E suite (`test:e2e`) | **PASS** | `318/318` Chromium tests passed (`4.4m`, `0` failed, `0` skipped) |
| Cross-browser `#8a` smoke (`test:e2e:cross-browser`) | **PASS** | `10/10` passed (`5` Firefox + `5` WebKit, `16.1s`; unsandboxed Firefox retry due to Linux user-namespace container sandbox `ENOSYS`) |
| Performance budgets (`test:performance`) | **PASS (with 3 expected skips)** | `language`: `12/12` (`2.90s`); `render`: `13/13` (`51.46s`); `viz`: `1/1` (`2.02s`, `p95=11.39ms`); `editor`: `1/1` (`130ms`, `8ms`); uncontended `test:e2e:performance`: `5` passed, `3` skipped sampled My Icons rounds requiring `CORAL_ICON_SAMPLES_029` (`5.0m`; `WAYPOINT_INPUT_TO_PAINT` `p95=28.40ms <= 45ms`) |
| Online delivery (pre-commit suite) | **PASS** | `test:online-delivery`: `15/15`; `test:online-delivery:integration`: `1/1` (`htmlPages=1015`, `files=1027`, `localLinks=49646`, `fragments=15577`) |
| Online delivery (clean-checkout gate) | **PASS (`07a36c8c` & `c15c1036` verified; re-run post-commit)** | Verified `build:online && verify:online && clean:static` at `07a36c8c` & `c15c1036`; re-runs on clean `HEAD` after `vite` `8.3.7` / `6.4.6` commit |
| Consumer & native smokes | **PASS** | `smoke:native`: passed on `linux-x64`; `smoke:consumer`: passed on `linux-x64` |
| Frozen & locked boundaries | **PASS** | `packages/render/src/symbols/*`: `0 B` diff; `@graph-ir/core@0.2.4` & `libavoided-js@0.1.3` unchanged; `website/package.json` holds `"@coral-viz/render": "^0.2.17"` pre-publish (`vite` bumped to `8.3.7` for `GHSA-p4f5-76q4-ffq7`); `renderer-candidate.json`: `publicationAuthorized: true` (owner-authorized `2026-12-16`) |

Note on `test:e2e:performance`: when `test:performance` first chained straight
from the vitest benchmarks into Playwright, test `8/8`
(`e2e/spatial-waypoint-performance029.spec.ts`) exceeded its `90s` timeout after
slow SVG calibration under load; running `spatial-waypoint-performance029.spec.ts`
solo passed in `5.6s` (`p95=28ms <= 45ms`), and running uncontended
`npm run test:e2e:performance` passed `5 passed, 3 skipped (5.0m)` with
`p95=28.40ms <= 45ms`.

## 2. Explicit `UNAVAILABLE / NOT RUN` Matrix

- `check:minimum-runtime` & `smoke:api-compat-consumers` against Node
  `24.19.0`: **UNAVAILABLE / NOT RUN** locally (workstation runs Node
  `26.8.2` / npm `12.0.2`; covered by hosted CI matrix).
- `test:e2e:on-device` (real mobile iOS/Android hardware): **UNAVAILABLE /
  NOT RUN** (no device hardware attached).
- Windows / macOS native platform builds (`ci:windows-risk`, `ci:windows-unit`,
  macOS ARM native & Chromium): **UNAVAILABLE / NOT RUN** locally (executed on
  `linux-x64`; covered by hosted `ci.yml`).
- Hosted GitHub Actions `final_candidate=true` (`16` jobs / `20` cells),
  `publish.yml`, `pages.yml`, `release.yml`, and external website repository
  fork: **PENDING / IN FLIGHT** following explicit HITL Release Authorization.

## 3. HITL Publication Authorization

- Owner granted explicit HITL Release Authorization on `2026-12-16`.
- [renderer-candidate.json](renderer-candidate.json) pins `"version": "0.2.20"`,
  `"candidateRef": "refs/heads/release/0.2.20"`, and
  `"publicationAuthorized": true`.
- `website/package.json` stays held at `"@coral-viz/render": "^0.2.17"` until
  live npm `@coral-viz/render@0.2.20` readback succeeds post-publish.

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
