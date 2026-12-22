# Coral 0.2.22 — Verification Summary

Status: **Pre-Candidate Local Verification Complete (Pending Commit, Clean
Online Build & Hosted `final_candidate=true` CI)** — verified locally in
`/mnt/data/worktrees/dev-0.2.22` (`dev/0.2.22`, base commit `345a20de` atop
integrated Slices 10–70B and `chore/importers`) on Linux `x86_64` (`Node
26.8.2`, `npm 12.0.2`). `"publicationAuthorized": false` remains locked in
[renderer-candidate.json](renderer-candidate.json), and public published-release
banners remain on `0.2.21` pending explicit owner HITL Gate 2 authorization.

## 1. Local Verification Gate Results (PASS)

| Gate | Status | Counts & Key Metrics |
| :--- | :--- | :--- |
| Toolchain & workspace build | **PASS** | `check:toolchain`: Node `26.8.2`, npm `12.0.2`; `npm run build` (`build:public` + `@coral-viz/diagram-editor`): `packages/render/dist/cli.js --version` = `0.2.22`, editor identity commit `345a20de8fa9188c2b77f582e1c7d41a088cf798` |
| Browser payload budgets (`bundle.test.ts`) | **PASS** | `28/28`; `gzip -9`: `./iife` `866,000` B (`845.70 KiB <= 855 KiB`), `./iife-modern` `776,159` B (`757.97 KiB <= 816 KiB`), `./viewer` `6,013` B (`5.87 KiB <= 15 KiB`), ESM entry `18,328` B (`17.90 KiB`), transitive eager ESM graph `255,778` B (`249.78 KiB <= 280 KiB`); `2` WOFF2 faces in `./iife`, `0` runtime fetches |
| Lint, Markdown, links, docs & dogfood | **PASS** | `eslint`: `0` errors (`126` warnings); `lint:md`: `0` issues; `test:markdownlint`: `70/70`; `check:docs`: `56` pages, `24` features, `38/38` doc tests, links, `3/3` dogfooded diagrams; `check-dogfood-diagrams.mjs`: `3` targets / `3` verified `.coral` sources; `test:capability-truth`: `16/16`; `docs:build`: `24` public entries, `1,120` API HTML pages, VitePress build `4.22s` |
| Secrets, workflow, release & action gates | **PASS** | `check:gitleaks`: `0` leaks (`101.84 MB` in `6.93s`); `test:gitleaks`: `5/5`; `check:workflow-policy`: pass; `test:release-version`: `6/6`; `scriptTests('source')`: `281/281` across all `26` source/release/policy suites; `coral-action-runner.test.mjs`: `9/9` |
| Language spec, corpus, API & fuzz | **PASS** | `contractChecks()`: `typecheck` across all `6` workspaces, `169/169` contract script tests, `test:fuzz` (`0` failures), `check:language-spec` (`53` fixtures, `220` GraphIR 3 + `363` candidate dispositions, `24` deltas), `check:graphir-adoption` (`@graph-ir/core@0.2.5`); `test:coral-corpus`: `21/21`; `api-compat`: `62/62` + `17/17` + workspace `typecheck`; `test:api-docs`: `12/12` |
| Workspace unit & coverage gates (`6/6`) | **PASS** | `@coral-viz/language`: `49/49` (`1,849`); `@coral-viz/render`: `151/151` (`3,372`); `@coral-viz/browser`: `23/23` (`435`); `@coral-viz/viz`: `54/54` (`951`, `87.87%` Stmts / `81.99%` Branch / `88.15%` Funcs / `90.23%` Lines); `@coral-viz/mcp-server`: `24/24` (`502`, `91.02%` Stmts / `77.01%` Branch / `86.51%` Funcs / `92.99%` Lines); `@coral-viz/diagram-editor`: `152/152` (`2,489` passed, `2` skipped, `87.64%` Stmts / `80.92%` Branch / `86.81%` Funcs / `90.37%` Lines) |
| Native `tree-sitter-coral` (`nativeChecks`) | **PASS** | `node-gyp` build on `linux-x64`, `tree-sitter-test.mjs`: `12/12` (`100%`), `test:parity`: `136/136`, `verify-packed-tree-sitter.mjs`: `11` profiles, `16` keyed ends, `2` sequence extensions, raw artwork block |
| Playwright Chromium E2E (`test:e2e`) | **PASS** | `336/336` passed (`4.0m`, `0` failed, `0` skipped) |
| Cross-browser WebKit smoke | **PASS (WebKit subset)** | `5/5` WebKit tests passed inside sandbox (Firefox `5/5` blocked by Linux container user-namespace sandbox `ENOSYS`; see Section 3) |
| Standalone `website/` (`verify:website`) | **PASS** | Installed `62` locked packages from local cache; verified `19` SVGs + `generated-text-fixtures.js` + `generated-mermaid-samples.js` (`--check`) against `0.2.22` CLI (`packages/render/dist/cli.js`); Vite `8.3.7` build (`53` modules, `124ms`); 5-route `home.spec.mjs` MPA/a11y/zero-CDN smoke passed |
| Online delivery unit suite | **PASS** | `test:online-delivery`: `15/15` passed |
| Slice 70 real-artifact defect hunt | **PASS** | Probes `P1`–`P4` passed after `D1`–`D3` TDD fixes; see [slice-70/probe-results.md](slice-70/probe-results.md) |

## 2. Slice 70C Integration Findings & Fixes

Three integration mismatches uncovered against the fast-forwarded
`chore/importers` commits (`d8caff2b`, `b9a40ec8`, plus follow-up test commit
`345a20de`) and newly added `0.2.22` publishing `.coral` examples were resolved
cleanly without weakening any assertion or threshold:

1. **Corpus registration (`scripts/coral-corpus-registry.json`):** Registered
   `dev/diagrams/*.coral` (`dev-diagrams`) and
   `examples/repo-publishing/diagrams/*.coral` (`repo-publishing-examples`) with
   `"mode": "installed-028"`. `docs/figures/publishing-workflow.coral` was
   already covered by `docs-figures` (`"mode": "excluded"`). Re-ran
   `npm run build` and `npm run test:coral-corpus` (`21/21` PASS).
2. **CLI Mermaid non-Top-5 fallback & refusal parity
   (`packages/render/test/cli.test.ts`):** Commit `d8caff2b` refused Mermaid
   `timeline` (no native Coral notation) and commit `345a20de` aligned
   `packages/mcp-server/test/convert.test.ts` to test `architecture-beta`
   GraphIR 3 fallback plus `timeline` refusal, while the mirror test in
   `packages/render/test/cli.test.ts` still expected `timeline` exit `0`.
   Updated `cli.test.ts` to assert both `architecture-beta` GraphIR `3.0.0`
   fallback (exit `0`) and `timeline` refusal (exit `1`, empty stdout); full
   `@coral-viz/render` suite passed (`151/151` files, `3,372/3,372`).
3. **PlantUML sequence upgrade alignment
   (`packages/diagram-editor/test/useEditorController.test.tsx`,
   `e2e/acceptance028-foreign-source.spec.ts`):** Commit `b9a40ec8` (`IMP-06`)
   upgraded `@startuml\nA -> B : hi\n@enduml` from a generic spatial graph
   (lowercased node IDs `a`/`b`) into a proper UML sequence interaction graph
   (case-preserving participant IDs `A`/`B` rendered on `SequencePane` with
   `data-coral-sequence-participant`). Updated the spatial canvas-move
   resistance test in `useEditorController.test.tsx` to use a spatial PlantUML
   component diagram (`component A`, `component B`, `A --> B : hi`) and updated
   `e2e/acceptance028-foreign-source.spec.ts` to assert
   `[data-coral-sequence-participant="A"]` and exported IDs `A`/`B` for
   `messages.puml`. Re-ran full `@coral-viz/diagram-editor` coverage (`152/152`)
   and full Chromium `test:e2e` (`336/336`).

## 3. Explicit `UNAVAILABLE / NOT RUN` Matrix

None of the items below are counted as PASS above; each must be satisfied by a
clean-checkout/networked host run or hosted `final_candidate=true` CI on
`refs/heads/release/0.2.22` before publication:

| Gate / Target | Status | Reason |
| :--- | :--- | :--- |
| `npm run audit:dependencies` (inside `npm run verify`) | **UNAVAILABLE / NOT RUN** | Blocked in offline sandbox (`ENOTFOUND registry.npmjs.org`); requires network access or hosted CI |
| `scripts/verify-packed-language.mjs` (inside `npm run verify`) | **UNAVAILABLE / NOT RUN** | Blocked in offline sandbox (`npm install @graph-ir/core@0.2.5` -> `ENOTFOUND registry.npmjs.org`); requires network access or hosted CI |
| `npm run smoke:consumer` & `npm run smoke:native` | **UNAVAILABLE / NOT RUN** | Blocked in offline sandbox (both allocate an isolated empty `/tmp` npm cache and install registry peers from `registry.npmjs.org`); requires network access or hosted CI |
| `npm run test:e2e:cross-browser` (Firefox `5` tests) | **UNAVAILABLE / NOT RUN** | Blocked inside Linux container sandbox (`CanCreateUserNamespace() clone() failure: ENOSYS`); WebKit (`5/5`) passed locally; Firefox requires unsandboxed host or hosted CI |
| `npm run build:online && npm run verify:online` | **NOT RUN (dirty working tree)** | Intentionally fails closed until Slice 70C edits are committed (`Online delivery requires a clean source checkout`); run immediately after commit |
| `npm run test:online-delivery:integration` & `npm run test:performance` | **NOT RUN** | Deferred to post-commit clean-checkout verification and hosted CI |
| `npm run test:e2e:on-device` | **UNAVAILABLE / NOT RUN** | No physical mobile iOS/Android test device attached to local Linux host |
| Windows x64 (`win32`) & macOS arm64 (`darwin`) | **UNAVAILABLE / NOT RUN** | Linux `x86_64` local host only; covered by hosted `final_candidate=true` CI matrix |
| Minimum-runtime `Node v24.19.0` (`smoke:api-compat-consumers`) | **UNAVAILABLE / NOT RUN** | Local host runs `Node 26.8.2`; verified in hosted CI matrix |
| Hosted `21`-cell `final_candidate=true` CI on `refs/heads/release/0.2.22` | **NOT RUN** | Pending commit, candidate branch promotion, and hosted GitHub Actions execution |
| Live npm, GitHub Pages, immutable tag `v0.2.22`, GitHub Release & MCP Registry | **NOT RUN (LOCKED)** | Blocked on explicit owner HITL Gate 2 release authorization (`publicationAuthorized: false`) |
