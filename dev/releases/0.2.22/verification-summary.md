# Coral 0.2.22 — Verification Summary

Status: **Pre-Candidate Local Verification Complete (Pending Hosted
`final_candidate=true` CI & Owner HITL Gate 2 Authorization)** — re-verified
locally in `/mnt/data/worktrees/dev-0.2.22` (`dev/0.2.22`, base commit
`680c48ec` combining Slices 10–70B, Lane A `345a20de`/`9478b89f`, and Lane B
`IMP-11`–`IMP-16` through `680c48ec`) on Linux `x86_64` (`Node 26.8.2`,
`npm 12.0.2`). `"publicationAuthorized": false` remains locked in
[renderer-candidate.json](renderer-candidate.json), and public published-release
banners remain on `0.2.21` pending explicit owner HITL Gate 2 authorization.

## 1. Local Verification Gate Results on `680c48ec` (PASS)

| Gate | Status | Counts & Key Metrics |
| :--- | :--- | :--- |
| Toolchain & workspace build | **PASS** | `check:toolchain`: Node `26.8.2`, npm `12.0.2`; `npm run build` (`build:public` + `@coral-viz/diagram-editor`): `packages/render/dist/cli.js --version` = `0.2.22`, editor identity commit `680c48ec2554b6d51b420190a56e56b359092036` |
| Clean online build & frozen verify (`build:online && verify:online`) | **PASS** | Verified cleanly on `680c48ec2554b6d51b420190a56e56b359092036` prior to summary edit (`Online delivery verified for 0.2.22 at 680c48ec2554b6d51b420190a56e56b359092036`, `1,125` API HTML pages in `build/site/docs/api`); `test:online-delivery`: `15/15` |
| Browser payload budgets (`bundle.test.ts`) | **PASS** | `28/28` (`build-output.test.ts`: `3/3`); `gzip -9`: `./iife` `866,000` B (`845.70 KiB <= 855 KiB`), `./iife-modern` `776,159` B (`757.97 KiB <= 816 KiB`), `./viewer` `6,013` B (`5.87 KiB <= 15 KiB`), ESM entry `18,328` B (`17.90 KiB`), transitive eager ESM graph `255,778` B (`249.78 KiB <= 280 KiB`); `2` WOFF2 faces in `./iife`, `0` runtime fetches |
| Lint, Markdown, links, docs & dogfood | **PASS** | `eslint`: `0` errors (`126` warnings); `lint:md`: `0` issues; `test:markdownlint`: `70/70`; `check:docs`: `56` pages, `24` features, `38/38` doc tests, links, `3/3` dogfooded diagrams; `check-dogfood-diagrams.mjs`: `3` targets / `3` verified `.coral` sources; `test:capability-truth`: `16/16` |
| Secrets, audit, workflow, release & action gates | **PASS** | `check:gitleaks`: `0` leaks (`141.96 MB` in `11s`); `test:gitleaks`: `5/5`; `audit:dependencies`: pass (`0` high, `0` critical, `15` moderate across `840` deps); `check:workflow-policy`: pass; `test:release-version`: `6/6`; `scriptTests('source')`: `281/281`; `coral-action-runner.test.mjs`: `9/9` |
| Language spec, corpus, API & fuzz | **PASS** | `api-compat`: `62/62` + `17/17` + workspace `typecheck` (`6/6`); `test:api-docs`: `12/12`; `scriptTests('contracts')`: `169/169`; `test:fuzz` (`0` failures); `check:language-spec` (`53` fixtures, `220` GraphIR 3 + `363` candidate dispositions, `24` deltas); `check:graphir-adoption` (`@graph-ir/core@0.2.5`); `test:coral-corpus`: `21/21` |
| Workspace unit & coverage gates (`6/6`) | **PASS** | `@coral-viz/language`: `50/50` (`1,858`); `@coral-viz/render`: `151/151` (`3,372`); `@coral-viz/browser`: `23/23` (`435`); `@coral-viz/viz`: `54/54` (`951`, `87.87%` Stmts / `81.99%` Branch / `88.15%` Funcs / `90.23%` Lines); `@coral-viz/mcp-server`: `24/24` (`502`, `91.02%` Stmts / `77.01%` Branch / `86.51%` Funcs / `92.99%` Lines); `@coral-viz/diagram-editor`: `152/152` (`2,489` passed, `2` skipped, `87.65%` Stmts / `80.92%` Branch / `86.84%` Funcs / `90.37%` Lines) |
| Native `tree-sitter-coral` (`nativeChecks`) | **PASS** | `node-gyp` build on `linux-x64`, `tree-sitter-test.mjs`: `12/12` (`100%`), `test:parity`: `136/136`, `verify-packed-tree-sitter.mjs`: `11` profiles, `16` keyed ends, `2` sequence extensions, raw artwork block |
| Playwright Chromium E2E (`test:e2e`) | **PASS** | `336/336` passed (`3.9m`, `0` failed, `0` skipped) |
| Cross-browser E2E (`test:e2e:cross-browser`) | **PASS** | `10/10` passed (`5/5` WebKit in `9.2s` + `5/5` Firefox on host in `10.6s`) |
| Standalone `website/` (`verify:website`) | **PASS** | Verified `19` SVGs + `generated-text-fixtures.js` + `generated-mermaid-samples.js` (`--check`) against `0.2.22` CLI (`packages/render/dist/cli.js`); Vite `8.3.7` build (`53` modules, `394ms`); 5-route `home.spec.mjs` MPA, zero-CDN, a11y, and interactive smoke passed |
| Slice 70 real-artifact defect hunt | **PASS** | Probes `P1`–`P4` passed after `D1`–`D3` TDD fixes; see [slice-70/probe-results.md](slice-70/probe-results.md) |

## 2. Slice 70C–70D Integration Summary (Lane A + Lane B)

Lane A (`d8caff2b`, `b9a40ec8`, `345a20de`, `9478b89f`) and Lane B
(`17b4b33f`–`680c48ec`, implementing `IMP-11`–`IMP-16`) are integrated cleanly
on `dev/0.2.22` with zero weakened assertions or thresholds:

1. **Lane A integration (`9478b89f` atop `345a20de`):** Registered
   `dev/diagrams/*.coral` (`dev-diagrams`) and
   `examples/repo-publishing/diagrams/*.coral` (`repo-publishing-examples`) in
   `scripts/coral-corpus-registry.json`, aligned CLI Mermaid refusal tests in
   `packages/render/test/cli.test.ts`, and aligned PlantUML sequence tests in
   `packages/diagram-editor/test/useEditorController.test.tsx` and
   `e2e/acceptance028-foreign-source.spec.ts`.
2. **Lane B integration (`17b4b33f`–`680c48ec`, `IMP-11`–`IMP-16`):** Added
   Mermaid architecture macro and `architecture-beta` editable Coral
   transpilation (`IMP-11`, `IMP-13`), Mermaid v11.3+ expanded node shapes,
   edge IDs, and inline links (`IMP-12`), typed `stateBehaviors0221` and
   `uml-state` 1.2.0 pseudostates (`IMP-14`), DOT/PlantUML/Structurizr editable
   Coral transpilers and closure (`IMP-15`, `IMP-16`), corpus loss-category
   coverage (`fb555d25`), and restored `mermaid.line.unparsed` plus `block-beta`
   GraphIR 3 CLI fallback (`680c48ec`).
3. **Slice 70D full offline re-verification on `680c48ec`:** Re-ran the full
   local build, clean `build:online && verify:online`, lint, docs, corpus,
   language-spec, API-compat, gitleaks, all `6/6` workspace unit/coverage
   suites (`+1` test file / `+9` tests in `@coral-viz/language`), native
   `tree-sitter-coral` checks, standalone `website/` verification, Chromium
   `336/336` E2E, and WebKit `5/5` smoke with zero regressions.

## 3. Explicit `UNAVAILABLE / NOT RUN` Matrix

None of the items below are counted as PASS above; remaining cross-platform and
hosted gates must pass in `final_candidate=true` CI on
`refs/heads/release/0.2.22` before publication:

| Gate / Target | Status | Reason |
| :--- | :--- | :--- |
| `scripts/verify-packed-language.mjs` (inside `npm run verify`) | **UNAVAILABLE / NOT RUN** | Blocked in offline sandbox (`npm install @graph-ir/core@0.2.5` -> `ENOTFOUND registry.npmjs.org`); verified in hosted CI |
| `npm run smoke:consumer` & `npm run smoke:native` | **UNAVAILABLE / NOT RUN** | Blocked in offline sandbox (both allocate an isolated empty `/tmp` npm cache and install registry peers from `registry.npmjs.org`); requires network access or hosted CI |
| `npm run test:online-delivery:integration` & `npm run test:performance` | **NOT RUN** | Deferred to post-commit clean-checkout verification and hosted CI |
| `npm run test:e2e:on-device` | **UNAVAILABLE / NOT RUN** | No physical mobile iOS/Android test device attached to local Linux host |
| Windows x64 (`win32`) & macOS arm64 (`darwin`) | **UNAVAILABLE / NOT RUN** | Linux `x86_64` local host only; covered by hosted `final_candidate=true` CI matrix |
| Minimum-runtime `Node v24.19.0` (`smoke:api-compat-consumers`) | **UNAVAILABLE / NOT RUN** | Local host runs `Node 26.8.2`; verified in hosted CI matrix |
| Hosted `21`-cell `final_candidate=true` CI on `refs/heads/release/0.2.22` | **NOT RUN** | Pending commit, candidate branch promotion, and hosted GitHub Actions execution |
| Live npm, GitHub Pages, immutable tag `v0.2.22`, GitHub Release & MCP Registry | **NOT RUN (LOCKED)** | Blocked on explicit owner HITL Gate 2 release authorization (`publicationAuthorized: false`) |
