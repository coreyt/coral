# Coral 0.2.18 — Slice 10 Plan: Approved Prework Execution & Green Baseline

Status: **Frozen (HITL-Approved `2026-12-03`, Max-Tier `PASS`)** — authored on
`dev/0.2.18` in `/mnt/data/worktrees/dev-0.2.18` (`HEAD` `a8e17a6b`, `7` commits
ahead of `origin/main` `f9e918ee`) per
[0.2.18 Release Plan](../plan.md) and locked owner HITL decisions (`2026-12-02`)
in [Slice 9 Synthesis](../prework/slice-09-synthesis.md).

## 1. Header & Locked HITL Scope Summary

**Slice 10** executes ONLY the HITL-approved prework from Slice 9 (`D01`–`D06`,
`D13`, and the minimal `website/` lockfile bootstrap from `P1-05`), clearing
pre-existing dependency, CI-policy, lint, broken-link, script-guard, and
`0.2.17`-baseline documentation debt on `dev/0.2.18` before **Slice 20** and
**Slice 30** begin.

### Locked Owner HITL Decisions (`2026-12-02`)

| Decision ID | Locked Choice | Scope Executed in Slice 10 | Handoff / Deferred Boundary |
| :---: | --- | --- | --- |
| `H1` | **Option B** | Add **16th required CI job (`website`)** in [ci.yml](../../../../.github/workflows/ci.yml), `CLOSED_JOBS` ([ci-final-candidate.mjs](../../../../scripts/ci-final-candidate.mjs), [ci-workflow.test.mjs](../../../../scripts/ci-workflow.test.mjs)), [release-policy.json](../../../release-policy.json), and [workflow-policy.mjs](../../../../scripts/workflow-policy.mjs); pull minimal `website/package.json` `@playwright/test` declaration + `website/package-lock.json` generation into Slice 10 so the 16th job passes on `dev/0.2.18`; harden `eslint.config.mjs`, `website/.gitignore`, `online-delivery.mjs` (`forbiddenRoots`); add root `npm run verify:website`. | Slice 20 adds the 4 sub-routes, Fontsource WOFF2 + OFL notices, `@axe-core/playwright`, Vite MPA inputs, and upgraded MPA/a11y smoke tests (refreshing `website/package-lock.json`). |
| `H2` | **Option A** | Fix `early-market-strategy/{01,02,04,06}` (incl. `.worktrees/` -> `/mnt/data/worktrees/`) and [website/README.md](../../../../website/README.md) in place; deprecate `03-website-mockup-evaluation-guide.md` in place (backtick `61` dead mockup links, fix `2` `../../` links, normalize lint, add status note); delete both `.ts.bak` backups while updating `anemone-v2-design-language.md:4-6`; remove dead `.markdownlint-cli2.jsonc` overrides (`release-0.2.4-closure.md`, `packages/mcp-server/README.md`, and `dev/ARCHITECTURE.md` once wrapped). | Keep `P2-10` R&D logs (`character-renderer-evidence/`, `04-adversarial-review-and-fix-log.md`, `anemone-v2/mockups/`) untouched (`D12`). |
| `H3` | **Option B** | Execute BOTH targeted hygiene (`P1-01` `viz` `libavoided-js` `0.1.3` + `THIRD_PARTY_NOTICES.md`, `P1-02` `setup-node`/`setup-python` `v7.1.0` + `workflow-policy.mjs`, `P1-07` `tree-sitter-coral` `engines.node`, `P1-08` live `audit:dependencies`) AND the **`20` distinct npm package bumps (`12` dev + `8` prod)** from the 18-package Dependabot PR pair (`P1-03`, `P1-04`, incl. `react-resizable-panels` `4.13.1->4.24.1` and `elkjs@0.12.1`) + superseded-chain deltas minus `@types/node` and already-applied `@huggingface/transformers`. | Preserve `@graph-ir/core@0.2.4`, `libavoided-js@0.1.3`, TS `6.0.3`, `@types/node` `24.13.5`, React `18.3/19`, root `overrides`; verify `@coral-viz/browser` stays `<= 816 KiB` gzip (`10,226 B` headroom) + `ELK_GLOBAL` rewrite + `diagram-editor` & `render` tests pass. |
| `H4` | **Option A** | Full `0.2.17` baseline sync across [CLAUDE.md](../../../../CLAUDE.md) (`:14` payload -> `0.2.22`, two-stage branches), `ENG-06`, [dev/README.md](../../../README.md), [README.md](../../../../README.md), [dev/ARCHITECTURE.md](../../../ARCHITECTURE.md) (`0.2.9->0.2.17`, `Plain-text and ASCII output`, `<= 80` wrap), `dev/requirements*` + `supported-diagram-types.md` + `migration-conversion.md`, `capability-matrix.json`, [dev/DOMAIN.md](../../../DOMAIN.md), [dev/ROADMAP.md](../../../ROADMAP.md), SDK `README.md`, and `docs/embed/`. | Published `0.2.17` pins/version strings and [0.2.17/closure.md](../../0.2.17/closure.md) stay untouched until Slice 60 candidate kickoff; `notation-block`/`infrastructure`/`uml-state` matrix entries land in Slice 40 (`P6-03`/`P4-17`). |
| `H5` & `B1` | **Option A / Approved** | Accept Chromium-only `0.2.18` (Firefox/Safari `#8a` stays `0.2.20`) and 3-OS CI; push `dev/0.2.18` to `origin` immediately after Slice 10 green baseline; standardize `VITE_CORAL_EDITOR_ORIGIN`; keep `Slice 8` idle; lock `D12` retentions; batch-approve Slices 20–60 (`D07`–`D11`). | Local `workers: 1` `npm run test:performance` executes in Slice 60. |

### Consolidated Package & Proposal Mapping

- **`D02` + `D13` (`P1-01`, `P1-02`, `P1-03`, `P1-04`, `P1-07`, `P1-08`,
  `P4-09`):** Dependency rollups, GitHub Actions `v7.1.0`, notices, lockfile
  pins, and dependency audit.
- **`D01` (`P2-01`–`P2-04`, `P2-06`–`P2-08`, `P5-01`, `P7-01`):** Clears `469`
  `lint:md` errors, `105` broken relative links, `.ts.bak` backups, and stale
  design/override cruft.
- **`D03` + `P1-05` bootstrap (`P0-01`, `P0-05`, `P7-04`):** `website/` lockfile
  bootstrap, ESLint/gitignore/online-delivery boundary guards, `verify:website`,
  16th `website` CI job, and `origin/dev/0.2.18` push.
- **`D04` (`P5-02`, `P7-02`, `P7-03`, `P7-05`):** Traceability test, lockfile
  pin verification, `--with-consumers` local guard, and `0.2.17+` release-script
  predicates.
- **`D05` + `D06` (`P2-05`, `P2-11`, `P3-01`–`P3-06`, `P4-01`–`P4-03`, `P4-10`,
  `P6-01`–`P6-07`):** Authoritative `0.2.17` baseline sync across program,
  requirements, architecture (`<= 80` col wrap), domain, capability matrix, and
  SDK docs.

---

## 2. Ordered Execution Phases

Execute Phases `1`–`6` strictly in sequence so toolchain bumps (`markdownlint-cli2`,
`eslint`, `@playwright/test`, `elkjs`, `react-resizable-panels`) settle before
Phase `2` lint/link cleanup and Phase `3`–`6` verification.

### Phase 1: Dependencies, Actions, Notices & Lockfile Rollups (`D02` + `D13`)

1. **Apply targeted manifest hygiene (`P1-01`, `P1-07`, `P4-09`):**
   - [packages/viz/package.json](../../../../packages/viz/package.json): bump
     `"libavoided-js": "0.1.2"` -> `"0.1.3"` to eliminate dual lockfile installs
     against `@coral-viz/render`.
   - [packages/tree-sitter-coral/package.json](../../../../packages/tree-sitter-coral/package.json):
     add `"engines": { "node": ">=24.19.0" }`.
2. **Apply GitHub Actions `v7.1.0` bumps (`P1-02`):**
   - Bump `actions/setup-node` `v7.0.0 -> v7.1.0`
     (`820762786026740c76f36085b0efc47a31fe5020` ->
     `949feb2413d6458794dcd2491c4babbbce0c15c1`, `21` refs across
     `.github/workflows/{ci,pages,publish,release}.yml`).
   - Bump `actions/setup-python` `v7.0.0 -> v7.1.0`
     (`5fda3b95a4ea91299a34e894583c3862153e4b97` ->
     `6d4fd22b20465ccc0f7354476588e8df7c9ca0e0`, `3` refs in
     [ci.yml](../../../../.github/workflows/ci.yml)).
   - Update `APPROVED_ACTIONS` in
     [scripts/workflow-policy.mjs](../../../../scripts/workflow-policy.mjs)
     (`lines 25, 28`), refresh stale `actions/checkout@v7.0.0` alongside
     `setup-node@v7.1.0` / `setup-python@v7.1.0` in
     [scripts/ci-workflow.test.mjs](../../../../scripts/ci-workflow.test.mjs)
     (`lines 278–279`) so the equivalence mutation test stops no-oping, and
     update `scripts/workflow-policy.test.mjs` (`lines 57, 185–186`).
3. **Apply `20` distinct npm package bumps (`12` dev + `8` prod from the
   18-package Dependabot PR pair + superseded deltas minus `@types/node` and
   already-applied `@huggingface/transformers`) (`P1-03`, `P1-04`, `H3`
   Option B) while preserving intentional pins:**
   - **Dev rollup (`2d26b96c3c` + `57b0eb57bb` `jsdom` delta; EXCLUDING
     `@types/node` `24.13.5 -> 24.19.2`):**
     - Root [package.json](../../../../package.json): `@playwright/test`
       `1.63.0 -> 1.65.0`, `eslint` `10.11.0 -> 10.14.0`, `knip`
       `6.37.0 -> 6.44.1`, `markdownlint-cli2` `0.23.3 -> 0.24.0`,
       `typescript-eslint` `8.70.0 -> 8.72.1`.
     - `packages/{language,render,browser,viz,diagram-editor,mcp-server}/package.json`:
       `vitest` `5.0.5 -> 5.1.0`, `@vitest/coverage-v8` `5.0.5 -> 5.1.0`.
     - [packages/browser/package.json](../../../../packages/browser/package.json):
       `rolldown` `1.2.7 -> 1.3.0`, `jsdom` `30.1.0 -> 30.1.3`.
     - [packages/viz/package.json](../../../../packages/viz/package.json):
       `jsdom` `30.1.0 -> 30.1.3`.
     - [packages/diagram-editor/package.json](../../../../packages/diagram-editor/package.json):
       `@vitejs/plugin-react` `6.1.1 -> 6.2.1`, `vite` `8.3.5 -> 8.3.6` (keeping
       root `vitepress.vite@6.4.5` override intact), `jsdom` `30.1.0 -> 30.1.3`.
     - [packages/tree-sitter-coral/package.json](../../../../packages/tree-sitter-coral/package.json):
       `tree-sitter-cli` `0.27.0 -> 0.27.1`.
   - **Prod rollup (`3e0acad195` + `7140b3eb65` delta):**
     - `packages/{render,viz,mcp-server}/package.json`: `elkjs` `0.12.0 -> 0.12.1`.
     - [packages/render/package.json](../../../../packages/render/package.json):
       `string-width` `8.2.1 -> 8.3.0`.
     - [packages/viz/package.json](../../../../packages/viz/package.json):
       `@xyflow/system` `0.0.82 -> 0.0.83` (`dependencies`), `react`
       `19.3.0 -> 19.3.1`, `react-dom` `19.3.0 -> 19.3.1`, `@xyflow/react`
       `12.11.6 -> 12.12.0` (`devDependencies`; keep peer ranges
       `^18.3.0 || ^19.0.0` and `^12.0.0`).
     - [packages/diagram-editor/package.json](../../../../packages/diagram-editor/package.json):
       `radix-ui` `1.6.7 -> 1.8.1`, `react` `19.3.0 -> 19.3.1`, `react-dom`
       `19.3.0 -> 19.3.1`, `react-resizable-panels` `4.13.1 -> 4.24.1`,
       `@xyflow/react` `12.11.6 -> 12.12.0` (keep `@huggingface/transformers`
       `4.3.2` and `onnxruntime-web` `1.31.0-dev.20260914-8d85527a0`).
4. **Update third-party notices for bundled/editor dependencies:**
   - [packages/browser/THIRD_PARTY_NOTICES.md](../../../../packages/browser/THIRD_PARTY_NOTICES.md):
     update `## elkjs 0.12.0` -> `## elkjs 0.12.1` (`line 7`) and
     `## libavoided-js 0.1.2` -> `## libavoided-js 0.1.3` (`line 503`).
   - [packages/diagram-editor/THIRD_PARTY_NOTICES.md](../../../../packages/diagram-editor/THIRD_PARTY_NOTICES.md):
     update `radix-ui` `1.6.7 -> 1.8.1` (`line 5`), `react-resizable-panels`
     `4.13.1 -> 4.24.1` (`line 6`), and `## libavoided-js 0.1.2` ->
     `## libavoided-js 0.1.3` (`line 12`).
5. **Regenerate `package-lock.json` & run immediate rollup verification:**
   - Run `npm run check:toolchain` (must confirm `Node 26.8.2`, `npm 12.0.2`),
     regenerate `package-lock.json` (`npm install`), and verify `git diff
     package-lock.json` retains: (a) `@types/node@24.13.5` across all 5 TS
     workspaces (`language`, `render`, `browser` N/A, `viz`, `diagram-editor`,
     `mcp-server` — specifically `packages/render/node_modules/@types/node`),
     (b) single `libavoided-js@0.1.3` entry, (c) `@graph-ir/core@0.2.4`,
     `typescript@6.0.3`, and all `7` root `overrides` intact.
   - Run `npx playwright install chromium` so local Chromium binary matches
     `@playwright/test@1.65.0`.
   - Execute immediate rollup checks (`P1-08`, `H3`):
     - `npm run audit:dependencies` (`highOrCritical: 0`)
     - `npm run build` + `npm run test:run -w @coral-viz/browser` (assert
       `coral-browser.iife.js` gzip-9 `<= 835,584` B / `816 KiB` with
       `10,226 B` headroom from `825,358` B, assert ESM `<=` IIFE, and verify
       `packages/browser/scripts/build.mjs` `lines 184–188` `ELK_GLOBAL`
       transform rewrite passes on `elkjs@0.12.1` + `rolldown@1.3.0`)
     - `npm run test:run -w @coral-viz/render` + `npm run test:run -w
       @coral-viz/viz` + `npm run test:run -w @coral-viz/diagram-editor` +
       `npm run typecheck` (confirm `react-resizable-panels@4.24.1`,
       `radix-ui@1.8.1`, `elkjs@0.12.1`, `string-width@8.3.0`, and `vitest@5.1.0`
       pass).
   - **Operator follow-up note (`P1-02`):** Close stale remote Dependabot
     branches/PRs once Slice 10 merges to `dev/0.2.18`.

### Phase 2: Cruft, Markdown Lint & Broken Link Cleanup (`D01`, `H2` Option A)

1. **Fix `website/README.md` (`P2-01`):** Wrap lines `3` and `5` to `<= 80`
   chars in [website/README.md](../../../../website/README.md).
2. **Fix strategy docs in place (`P2-02`, `P2-03`, `P6-07`, `P7-01`):**
   - `dev/designs/early-market-strategy/01-market-research-chasm-report.md`,
     `02-gtm-channels-and-website-messaging.md`, and
     `04-top-10-missing-features-early-market.md`: clear all `377`
     `markdownlint-cli2` errors (`MD013`, `MD033` `<br>`, `MD009`, `MD025`,
     `MD034`, `MD056`) and all `42` broken links (`40` `../../` -> `../../../`,
     `2` dangling `./scratch/coral-assets/order-service.coral` converted to
     backticked path spans).
   - `dev/designs/early-market-strategy/06-handoff-website-0.2.18-and-wave1.md`:
     wrap the `3` `MD013` violations, replace `.worktrees/` paths (`lines 6, 10`)
     with `/mnt/data/worktrees/`, and align line `55` colophon note to `0.2.18`.
3. **Deprecate `03-website-mockup-evaluation-guide.md` in place (`P2-04`, `H2`
   Option A):**
   - Add an explicit `Status: Historical / Superseded (pre-0.2.18)` banner,
     convert the `61` dead `./mockups/...` links into backticked historical path
     references, fix the `2` wrong-depth `../../` links to `../../../`, and
     resolve all `87` `markdownlint-cli2` errors (`MD013`, `MD033`, `MD009`,
     `MD040`).
4. **Remove `.ts.bak` backups & update design headers (`P2-07`, `P2-08`):**
   - Delete `dev/designs/anemone-v2/backups/parrotfishCore.v1-0214.ts.bak` and
     `dev/designs/anemone-v2/backups/visualStyle028.v1-0214.ts.bak`, while
     simultaneously updating `dev/designs/anemone-v2/anemone-v2-design-language.md`
     lines `4`–`6` to plain-text / git-history references (keep
     `anemone-v2-tokens.json` and `anemone-v2/mockups/` intact).
   - Update status headers in `dev/designs/node-26-upgrade.md`,
     `dev/designs/proposed-coral-dsl-spatial-intent.md`, and
     `dev/designs/proposed-graphir-changes-for-coral.md` to historical/superseded
     in place.
5. **Clean `.markdownlint-cli2.jsonc` overrides (`P2-06`):**
   - Remove the dead `dev/designs/release-0.2.4-closure.md` override block
     (`lines 134–140`) and the already-clean `packages/mcp-server/README.md`
     entry (`line 104`) from
     [.markdownlint-cli2.jsonc](../../../../.markdownlint-cli2.jsonc), while
     explicitly retaining `.markdownlint-cli2.jsonc:128` for
     `dev/designs/node-26-upgrade.md` (and removing `dev/ARCHITECTURE.md` at
     `line 106` in Phase 5 once wrapped).
   - Verify `npm run lint:md` (`markdownlint-cli2@0.24.0`),
     `npm run test:markdownlint`, and `node scripts/check-markdown-links.mjs`
     all report `0` errors.

### Phase 3: `website/` Boundaries, Bootstrap Lockfile & 16th CI Job (`D03` + `P1-05` Bootstrap, `H1` Option B)

1. **Minimal `website/` lockfile bootstrap (`H1` Option B):**
   - Update [website/package.json](../../../../website/package.json) to declare
     `"@playwright/test": "1.65.0"` in `devDependencies` (matching root pinned
     `@playwright/test`) and pin `"vite": "8.3.6"` (replacing `"^8.3.5"` to
     match `packages/diagram-editor/package.json`), while keeping
     `"@coral-viz/render": "^0.2.17"` pre-publish and leaving Fontsource
     WOFF2, `@axe-core/playwright`, Vite MPA inputs, and 5-route smoke
     upgrades to Slice 20.
   - Generate `website/package-lock.json` cleanly under `Node 26.8.2` / `npm
     12.0.2` (`cd website && npm install`), confirming zero `file:` or monorepo
     links, and verify `cd website && npm ci && npm run build && npm run
     test:smoke` passes on `/`.
2. **Harden repository boundaries & add `verify:website` (`P7-04`):**
   - [eslint.config.mjs](../../../../eslint.config.mjs): add `'**/.vite/**'`,
     `'**/test-results/**'`, and `'**/blob-report/**'` to `ignores`, and align
     plain JS/MJS `no-unused-vars` (`argsIgnorePattern: '^_'`) or confirm
     clean `eslint .` across `website/**/*.{js,mjs}`.
   - `website/.gitignore`: ignore `test-results/`, `playwright-report/`, and
     `blob-report/` alongside `node_modules/`, `dist/`, and `.vite/`.
   - [scripts/online-delivery.mjs](../../../../scripts/online-delivery.mjs):
     add `'website'` to `forbiddenRoots` (`line 17`) and add coverage in
     `scripts/online-delivery.test.mjs`.
   - Create `scripts/verify-website.mjs` importing **only** `node:*`
     built-ins and `./npm-command.mjs` (zero root `node_modules` imports,
     since the CI `website` job skips root `npm ci`); check equality between
     `website/node_modules/.package-lock.json` and
     `website/package-lock.json` (installing via `npm ci` when missing,
     mismatched, or on `--install`), then run `npm run build` and `npm run
     test:smoke` inside `website/`, wired as `"verify:website": "node
     scripts/verify-website.mjs"` in root
     [package.json](../../../../package.json).
3. **Add the 16th CI job (`website`) in lockstep across policy & workflow files
   (`H1` Option B):**
   - [scripts/ci-final-candidate.mjs](../../../../scripts/ci-final-candidate.mjs):
     add `'website'` to `FULL_MATRIX_JOBS` (moving `CLOSED_JOBS` `15 -> 16`,
     `REQUIRED_CELLS` `19 -> 20`, and `ci.yml` total jobs `16 -> 17` including
     `final-candidate`).
   - [dev/release-policy.json](../../../release-policy.json): add `"website"` to
     `requiredChecks` (`16` checks).
   - [scripts/workflow-policy.mjs](../../../../scripts/workflow-policy.mjs):
     add `{ id: 'website verification', run: 'npm run verify:website',
     phase: 'early', runner: 'ubuntu-latest' }` to `CI_OBLIGATIONS`; in
     `validateCiWorkflow`, resolve the host job dynamically via
     `hosts.get('website verification')` (without hardcoding job name
     `website`), assert `step.step['working-directory'] === 'website'` on
     both `npm ci` and `npx playwright install --with-deps chromium`,
     assert Chromium install precedes `npm run verify:website`, and enforce
     root vs `website/package.json` `@playwright/test` exact-version parity.
   - [.github/workflows/ci.yml](../../../../.github/workflows/ci.yml): add the
     `website` job (`needs: classify`, `if: needs.classify.outputs.full-matrix
     == 'true'`, `runs-on: ubuntu-latest`, `timeout-minutes: 30`, pinned
     `actions/checkout@v7.0.1`, `actions/setup-node@v7.1.0` with `26.8.2` and
     `package-manager-cache: false`, `npm install --global npm@12.0.2`,
     `npm run check:toolchain`, `npm ci` with `working-directory: website`,
     `npx playwright install --with-deps chromium` with `working-directory:
     website`, and `npm run verify:website`); add `- website` to `needs:` on
     late jobs (`unit`, `windows-product`, `e2e`, `online-delivery`) and
     place `- website` before `- unit` in `final-candidate.needs` (preserving
     [scripts/ci-workflow.test.mjs](../../../../scripts/ci-workflow.test.mjs)
     `line 171`'s `'      - online-delivery\n    # Reads back'` pattern).
   - Update `scripts/ci-final-candidate.test.mjs` (`lines 33–37`),
     [scripts/ci-workflow.test.mjs](../../../../scripts/ci-workflow.test.mjs),
     and `scripts/workflow-policy.test.mjs` with positive and mutation-rejection
     tests for the `website` job.
   - Verify `npm run check:workflow-policy`, `npm run test:workflow-policy`,
     `npm run test:release-closure`, `npm run lint`, and `npm run verify:website`.

### Phase 4: Verification, Traceability & Release-Script Hardening (`D04`)

1. **Lockfile exact-pin & Playwright parity assertion (`P7-02`):**
   - Update `scripts/release-version.test.mjs` to verify offline that every
     workspace exact pin (`@types/node@24.13.5`, `@graph-ir/core@0.2.4`,
     `libavoided-js@0.1.3`, `@coral-viz/*`) resolves in `package-lock.json`
     using nearest-ancestor lookup: check
     `packages/<ws>/node_modules/<pkg>` **before** hoisted
     `node_modules/<pkg>` (root hoists `@types/node@24.13.4` while all `5`
     TypeScript workspaces nest `24.13.5`), and enforce root vs
     `website/package.json` `@playwright/test` exact-version parity
     (alongside
     [scripts/workflow-policy.mjs](../../../../scripts/workflow-policy.mjs)).
2. **`0.2.17+` release-script predicates & test expansion (`P7-05`):**
   - Replace exact `'0.2.17'` / fixed-list version checks with explicit
     `0.2.17+` / `minArtifactVersion` predicates (preserving `0.2.8`–`0.2.15`
     gates unchanged) across `scripts/candidate-artifacts.mjs` (`lines 93,
     123`), `scripts/installed-renderer-runtime.mjs` (`line 150`),
     `scripts/consumer-smoke.mjs` (`lines 163, 227, 266, 278, 286, 294, 304,
     317, 335, 337, 367, 506, 518, 624`), `scripts/api-compat-lib.mjs`
     (`line 124`, `consumerCaseApplies`), and `scripts/api-compat.test.mjs`.
   - Update `scripts/release-version.test.mjs` (`lines 59–112`, replacing
     static `artifactVersions` and `source028` array regexes at `:61–70,
     :86–96, :104` with assertions over the new `0.2.17+` /
     `consumerCaseApplies` helpers) and cover `CLI_VERSION`
     (`packages/render/src/cliMain.ts`),
     `packages/diagram-editor/src/exampleCatalog.mjs` +
     `packages/diagram-editor/src/example-sources/catalog.json`
     `runtimeVersion`, `pages-restore.mjs` (`supportedRestoreVersions`),
     `candidate-artifacts.mjs`, `installed-renderer-runtime.mjs`, and
     `consumer-smoke.mjs` for active `RELEASE`.
3. **Consumer & schema local verification guard (`P7-03`):**
   - Confirm `packages/browser/test/standaloneSchema.test.ts` stays mandatory
     in `@coral-viz/browser` `test:run`, and add an optional `--with-consumers`
     flag to `scripts/ci-local.mjs` running `npm run smoke:consumer`
     (`installed-renderer`) + `npm run test:e2e`.
4. **Automated `REQ`/`VerAC` traceability ledger (`P5-02`):**
   - Reconcile `S20..S60` crosswalk mappings from
     [Slice 9 Synthesis](../prework/slice-09-synthesis.md) and create
     `scripts/requirements-traceability.test.mjs` (registered in
     `SCRIPT_SUITES.source` in `scripts/ci-suites.mjs`) asserting every active
     `REQ-*` / `VerAC-*` in `dev/requirements/system-requirements.md` maps to
     live test/spec paths.

### Phase 5: Product Docs, Requirements & `dev/ARCHITECTURE.md` Baseline Sync (`D05` + `D06`, `H4` Option A)

1. **Program & contributor guidance (`P2-05`, `P2-11`, `P3-01`, `P6-01`, `P6-02`,
   `P6-04`, `P6-07`):**
   - [CLAUDE.md](../../../../CLAUDE.md) (`lines 11–20`): delete stale
     `0.2.17` payload-management carryover (allocated to `0.2.22`, keeping
     `816 KiB` ceiling), list immutable editions `0.2.8`, `0.2.9`, `0.2.14`,
     `0.2.17`, and codify two-stage `dev/<version>` (`/mnt/data/worktrees/`) ->
     `release/<version>` branches (leaving [0.2.17/closure.md](../../0.2.17/closure.md)
     immutable and retaining `0.2.17` package version until Slice 60).
   - `dev/requirements/engineering-constraints.md` (`ENG-06`, `lines 87–89`):
     update to record two-stage `dev/<version>` -> `release/<version>` promotion
     and HITL-gated `main` fast-forward.
   - [dev/README.md](../../../README.md) (`line 3`): replace `0.2.12` with
     `PLAN.md` delegation + link to [0.2.18/plan.md](../plan.md).
   - [README.md](../../../../README.md) (`lines 14–15, 83–84, 106–107`): update
     to `13` built-in notations, plain-text/ASCII export, standalone `coral` CLI
     on `@coral-viz/render`, and editions `0.2.8`, `0.2.9`, `0.2.14`, `0.2.17`.
   - [dev/ROADMAP.md](../../../ROADMAP.md) (`lines 354–438, 531–560`): point
     `:433-438` to committed `dev/designs/early-market-strategy/` files, keep
     `:531-534` aligned with `0.2.22` payload management, and reconcile stale
     `0.2.10`–`0.2.12` and post-`0.2.5` sections as completed/historical.
2. **Tier 1 / Tier 2 requirements & specs (`P3-02`–`P3-05`, `P6-06`):**
   - [dev/requirements.md](../../../requirements.md) &
     [system-requirements.md](../../../requirements/system-requirements.md):
     update `REQ-A1` (`0.2.8, 0.2.9, 0.2.14, 0.2.17` editions, `13` notations);
     rename/update `REQ-E2` to `Plain-Text and ASCII Output (Document, Comment,
     and Controlled MonoTrue)` for `0.2.17` `renderText` across `13` notations
     and `5` surfaces (dropping obsolete `0.2.8` active-target obligations);
     update `REQ-D3` and `REQ-F3` for Top-5 Mermaid transpiler, `coral` CLI,
     and `coral_convert`.
   - [user-needs.md](../../../requirements/user-needs.md): update `UN-05`
     (`VAC-05.1` to `13` notations, drop pre-`0.2.14` hyphenated-relation note),
     `UN-06` (`VAC-06.1` Top-5 Mermaid transpiler as *Shipped Baseline*),
     `UN-09` (`coral` CLI), and rename/update `UN-10` to `Readable Plain-Text,
     Paginated Document, and Code-Comment Diagramming`.
   - [supported-diagram-types.md](../../../requirements/specs/supported-diagram-types.md):
     add `infrastructure` (`0.2.14`), update `block`, `architecture`, `erd`
     (Crow's Foot), and `uml-state` (`0.2.17` visual + `0.2.8` char-only),
     rename column to `Plain-Text Surfaces (Document / Comment / MonoTrue)`
     across all `13` notations, drop obsolete `0.2.8` fallback-refusal rules,
     and replace the retired external architecture-framework label (`lines 19,
     42`) while preserving explicit external-scope disclaimers (`REQ-H1`).
   - [migration-conversion.md](../../../requirements/specs/migration-conversion.md):
     update Flowchart/Class/Sequence/ER and add State (`0.2.17` visual
     `uml-state` default) for deterministic `0.2.17` Mermaid transpiler while
     retaining DOT/PlantUML interactive adoption, batch CLI, similarity scoring,
     sandboxing, and batch reports under `P5 Target (Planned)`.
3. **`dev/ARCHITECTURE.md` `0.2.17` baseline & `<= 80` wrap (`P3-06`,
   `P4-01`–`P4-03`):**
   - Update title/status from `0.2.9` (`eb66a7f`) to **`0.2.17` published
     baseline** (ahead of `0.2.18`), Language Spec `1.3.0`, `13` notations,
     `parrotfish`/`anemone` (`parrotfishClassic.ts` tree-shaken from
     `@coral-viz/browser`), `@coral-viz/render` `bin.coral`, browser
     `renderText`, Top-5 Mermaid transpiler, and shipped opt-in `coralsmol`.
   - Rename `## Character and ASCII output` (`line 144`) -> `## Plain-text and
     ASCII output`; replace retired `0.2.8` `renderInstalledCharacterPreview028`
     text with `packages/render/src/textRenderer/` across all `13` notations.
   - Wrap all lines `<= 80` chars and remove `dev/ARCHITECTURE.md` from
     [.markdownlint-cli2.jsonc](../../../../.markdownlint-cli2.jsonc) (`line 106`).
4. **Terminology, capability matrix & SDK / `docs/embed/` sync (`P6-03`,
   `P6-05`, `P6-06`):**
   - [dev/DOMAIN.md](../../../DOMAIN.md) (`lines 99, 474, 699, 731`) and
     `dev/designs/text-renderer-spec.md` (`line 148`): remove the retired
     external architecture-framework label per `.agents/rules/diagram-terminology.md`;
     keep `packages/render/src/symbols/architecture.ts` (`lines 161–214`)
     untouched — `snapshotFor0214`/`snapshotFor0217` hash full
     `SymbolDefinition` `description` and `tags` into
     `HEADER_MANIFEST_028['0.2.14'/'0.2.17']`, enforced by
     `catalogDigest028.test.ts`.
   - `scripts/fixtures/capability-matrix.json` & `docs/use/reference/capabilities.md`:
     align `boundary-network` (`:44-45`) with `capabilities.md:17` while keeping
     valid `evidence`, update `platform-voice-input` (`:160`), update
     `notation-uml-sequence` (`:141-142`), and add `my-icons` under
     `boundaries` with executable evidence (retaining the `10` baseline
     `notations` count in `capability-truth.test.mjs` until Slice 40 expands
     `catalog.json` `10 -> 13`).
   - `packages/{language,browser,tree-sitter-coral}/README.md`,
     `docs/embed/reference/{language-api,render-api,tree-sitter}.md`, and
     `docs/embed/how-to/render-in-a-browser.md`: sync to
     `0.2.8`/`0.2.9`/`0.2.14`/`0.2.17` editions, `transpileMermaidToCoral`,
     browser `renderText`/`anemone`, and `render-api.md` `13`-profile table
     (keeping `packages/language/README.md` matching
     `scripts/library-docs.test.mjs` `line 31` via an additive `, 0.2.14,
     and 0.2.17` suffix, keeping the `## Character output` anchor in
     `docs/embed/reference/render-api.md` `line 43` referenced by
     `capabilities.md:41`, and preserving `0.2.17` package versions until
     Slice 60).

### Phase 6: Full Green Baseline Verification & `dev/0.2.18` Push Gate (`P0-05`, `P1-08`, `P5-01`, `H5`)

Run **Pro-tier** code review, resolve all findings, then execute the full
**Standard-tier** verification gate on the clean final edit before committing
`dev/releases/0.2.18/status/slice-10.md` and pushing `dev/0.2.18` to `origin`:

1. **Full local gate suite (Node `26.8.2` / npm `12.0.2`):**
   - `npm run check:toolchain`
   - `npm run check:workflow-policy` && `npm run test:workflow-policy`
   - `npm run lint` (`0` errors)
   - `npm run lint:md` (`0` errors across all repo Markdown) && `npm run test:markdownlint`
   - `npm run check:docs` (`0` broken links across `check-markdown-links.mjs`)
   - `npm run test:capability-truth` && `npm run test:library-docs`
   - `npm run test:release-version` && `npm run test:release-closure`
   - `npm run audit:dependencies` (`highOrCritical: 0`)
   - `npm run check:gitleaks` && `npm run test:gitleaks` (`0` skipped)
   - `npm run build` && `npm run test:run -w @coral-viz/browser` (`<= 816 KiB`
     gzip-9; record exact byte count)
   - `npm run verify` (`ci-local.mjs`) && `npm run verify:website`
   - `npm run test:e2e` (Chromium `1.65.0`)
2. **Minimum-runtime check (Node `24.19.0`):** `npm run check:minimum-runtime`
   under nvm `v24.19.0`.
3. **Status record & `origin/dev/0.2.18` push:**
   - Record all observed pass/fail outputs and metrics in
     `dev/releases/0.2.18/status/slice-10.md` and commit cleanly on
     `dev/0.2.18` **before** pushing `dev/0.2.18` (or trigger
     `workflow_dispatch` on the pushed commit), because `ci-path-tier.mjs`
     classifies a status-only tip diff as `tier=docs-release-records` (`14`
     skipped jobs) instead of the full `16`-job (`20`-cell) CI matrix.
   - Push `dev/0.2.18` to `origin` (`P0-05`, `H5` Option A) and confirm the
     hosted 16-job (`20`-cell) `Coral CI` workflow passes on `origin/dev/0.2.18`
     before starting Slice 20 or Slice 30.

---

## 3. Exact Files, Guardrails, Risks & Rollback

### Exact File Inventory Modified / Created in Slice 10

| Phase | Target Files |
| :---: | --- |
| `1` | `package.json`, `package-lock.json`, `packages/{language,render,browser,viz,diagram-editor,mcp-server,tree-sitter-coral}/package.json`, `packages/{browser,diagram-editor}/THIRD_PARTY_NOTICES.md`, `.github/workflows/{ci,pages,publish,release}.yml`, `scripts/workflow-policy.mjs`, `scripts/workflow-policy.test.mjs`, `scripts/ci-workflow.test.mjs` |
| `2` | `website/README.md`, `dev/designs/early-market-strategy/{01,02,03,04,06}*.md`, delete `dev/designs/anemone-v2/backups/*.ts.bak`, `dev/designs/anemone-v2/anemone-v2-design-language.md`, `dev/designs/{node-26-upgrade,proposed-coral-dsl-spatial-intent,proposed-graphir-changes-for-coral}.md`, `.markdownlint-cli2.jsonc` |
| `3` | `website/package.json`, `website/package-lock.json`, `website/.gitignore`, `eslint.config.mjs`, `scripts/online-delivery.mjs`, `scripts/online-delivery.test.mjs`, `scripts/verify-website.mjs` (new), `package.json`, `.github/workflows/ci.yml`, `dev/release-policy.json`, `scripts/ci-final-candidate.mjs`, `scripts/ci-final-candidate.test.mjs`, `scripts/workflow-policy.mjs`, `scripts/workflow-policy.test.mjs`, `scripts/ci-workflow.test.mjs` |
| `4` | `scripts/release-version.test.mjs`, `scripts/candidate-artifacts.mjs`, `scripts/consumer-smoke.mjs`, `scripts/installed-renderer-runtime.mjs`, `scripts/api-compat-lib.mjs`, `scripts/api-compat.test.mjs`, `scripts/ci-local.mjs`, `scripts/ci-suites.mjs`, `scripts/requirements-traceability.test.mjs` (new) |
| `5` | `CLAUDE.md`, `dev/README.md`, `README.md`, `dev/ROADMAP.md`, `dev/ARCHITECTURE.md`, `.markdownlint-cli2.jsonc` (remove `dev/ARCHITECTURE.md` line), `dev/DOMAIN.md`, `dev/designs/text-renderer-spec.md`, `dev/requirements.md`, `dev/requirements/{user-needs,system-requirements,engineering-constraints}.md`, `dev/requirements/specs/{supported-diagram-types,migration-conversion}.md`, `scripts/fixtures/capability-matrix.json`, `docs/use/reference/capabilities.md`, `packages/{language,browser,tree-sitter-coral}/README.md`, `docs/embed/{how-to/render-in-a-browser,reference/language-api,reference/render-api,reference/tree-sitter}.md` |
| `6` | `dev/releases/0.2.18/status/slice-10.md` (new status record) |

### Hard Guardrails (Non-Negotiable Invariants)

- **`@coral-viz/browser` payload ceiling:** `coral-browser.iife.js` MUST stay
  `<= 816 KiB` (`835,584` B) at gzip level 9 (`esm <= iife`) after `elkjs@0.12.1`
  and `rolldown@1.3.0`.
- **Intentional pins preserved (`H3`):** Keep `@graph-ir/core@0.2.4`,
  `libavoided-js@0.1.3`, `typescript@6.0.3`, `@types/node@24.13.5` (explicitly
  excluding `24.19.2`), React `^18.3.0 || ^19.0.0` peer range, `vitepress`
  `vite@6.4.5` override, and all `7` root `overrides`.
- **Immutable editions & release records:** Do NOT alter `0.2.8`–`0.2.17` frozen
  saved-source catalogs (`HEADER_MANIFEST_028`, `uml-state@1.1.0`),
  `packages/render/src/symbols/architecture.ts` (`0.2.14` catalog digest
  source), `SPEC.md` `1.3.0`, [0.2.17/closure.md](../../0.2.17/closure.md), or
  `0.2.17` package versions (until Slice 60).
- **Terminology & `D12` retentions:** Zero retired external
  architecture-framework labels in active docs; preserve `P2-10` logs/mockups,
  `dev/templates/`, `crosswalk.md`, `docs/`, and `D12` items untouched.
- **No `website/` pollution:** Keep `website/` out of root `"workspaces"` and
  out of `build/site/` (`online-delivery.mjs` `forbiddenRoots` includes
  `'website'`), and keep `@coral-viz/render` at `^0.2.17` pre-publish.

### Risks & Rollback Strategy

- **Rollup regressions (`elkjs@0.12.1`, `react-resizable-panels@4.24.1`,
  `rolldown@1.3.0`, `@playwright/test@1.65.0`):** Mitigated by Phase 1
  immediate test execution (`bundle.test.ts`, `@coral-viz/render`, `@coral-viz/viz`,
  `@coral-viz/diagram-editor`) and Chromium `1.65.0` reinstall before proceeding
  to Phases 2–6. Any unresolvable regression in `P1-03`/`P1-04` isolates cleanly
  by pinning that single package while keeping the rest of the commit intact.
- **16th CI job lockstep breakage:** Updating `ci-final-candidate.mjs`,
  `dev/release-policy.json`, `workflow-policy.mjs`, `ci.yml`, and all three
  workflow policy/proof test suites in one atomic commit prevents partial CI
  validation failures; reverting Phase 3's commit restores the prior 15-job
  graph cleanly.
- **`capability-truth.test.mjs` notation count (`10` vs `13`):** Keep the
  `notations` array in `capability-matrix.json` at `10` entries in Slice 10 so
  `capability-truth.test.mjs` stays green until Slice 40 (`P4-17`) expands
  `catalog.json` to `13` notations (`15` entries).

---

## 4. Capability-Tier Execution & Review Governance

Per [0.2.18 Release Plan](../plan.md) and
[slice-execution-prompt.md](../../../templates/slice-execution-prompt.md), all
subagent work routes exclusively through native harness subagents (never via
external orchestration tools):

1. **Plan Review Gate (Pre-Execution):** Dispatch a **Max-tier** subagent to
   critically review this `slice-10/plan.md` (up to `4` `FIX-n` cycles per
   [release-slice-planning-prompt.md](../../../templates/release-slice-planning-prompt.md)),
   then obtain owner HITL freeze before Phase 1 execution begins.
2. **Implementation (**Standard-tier**):** Execute Phases `1`–`5` via
   **Standard-tier** workers using TDD (`RED`/`GREEN`) for all script, policy,
   and test additions (`verify-website`, `workflow-policy`, `release-version`,
   `requirements-traceability`, `online-delivery`, `ci-local`).
3. **Code Review (**Pro-tier**):** Dispatch a **Pro-tier** subagent to audit the
   complete Slice 10 diff across manifests, `package-lock.json`, CI workflows,
   scripts, notices, `dev/requirements*`, and `dev/ARCHITECTURE.md`.
4. **Verification (**Standard-tier**):** Dispatch a **Standard-tier** subagent
   after the final edit to execute every Phase 6 check without skipped/relaxed
   assertions and author `dev/releases/0.2.18/status/slice-10.md`.

---

## 5. Binary Exit Criteria (Hard Gate Before Slice 20)

All items below MUST pass after the final Slice 10 edit before Slice 20 or Slice
30 starts:

- [ ] **Plan Frozen:** `Max-tier` review passed (`<= 4` `FIX-n` cycles) and
  owner HITL froze `dev/releases/0.2.18/slice-10/plan.md`.
- [ ] **Dependencies & Rollups Green:** `P1-01`, `P1-02`, `P1-03`, `P1-04`,
  `P1-07`, and `P4-09` (`20` distinct npm package bumps) applied;
  `@types/node@24.13.5`, `@graph-ir/core@0.2.4`, `libavoided-js@0.1.3`,
  `TS 6.0.3`, React `18.3/19`, and `7` root `overrides` verified in
  `package-lock.json`; `npm run audit:dependencies` passes (`highOrCritical:
  0`); `@coral-viz/browser` IIFE gzip-9 `<= 835,584` B (`esm <= iife`) with
  `ELK_GLOBAL` rewrite passing; `@coral-viz/render`, `@coral-viz/viz`, and
  `@coral-viz/diagram-editor` unit/typecheck suites pass.
- [ ] **Markdown Lint & Links Zero:** `npm run lint:md` (`0` errors),
  `npm run test:markdownlint`, and `node scripts/check-markdown-links.mjs` (`0`
  errors) pass repo-wide; dead `.markdownlint-cli2.jsonc` and `.ts.bak`
  artifacts removed.
- [ ] **16th `website` CI Job & Boundaries Green:** `website/package.json`
  (`@playwright/test@1.65.0`, `vite@8.3.6`) + `website/package-lock.json`
  committed; `eslint.config.mjs`, `website/.gitignore`, and
  `online-delivery.mjs` (`forbiddenRoots`) hardened; `npm run
  check:workflow-policy`, `npm run test:workflow-policy`, `npm run
  test:release-closure`, `npm run lint`, and `npm run verify:website` pass.
- [ ] **Hardening & Traceability Green:** `npm run test:release-version`,
  `npm run test:api-compat`,
  `node --test scripts/requirements-traceability.test.mjs`, and `npm run
  verify` (`ci-local.mjs`, incl. `standaloneSchema.test.ts`) pass with `0`
  skips; root vs `website/` `@playwright/test` parity enforced.
- [ ] **Baseline Docs & Terminology Synced:** `CLAUDE.md`, `ENG-06`,
  `dev/README.md`, `README.md`, `dev/ROADMAP.md`, `dev/ARCHITECTURE.md`
  (`<= 80` cols), `dev/DOMAIN.md`, `dev/requirements*`,
  `capability-matrix.json`, and SDK `README.md`/`docs/embed/` updated to
  `0.2.17` baseline truth (`architecture.ts` untouched, zero retired external
  architecture-framework labels); `npm run check:docs`, `npm run
  test:capability-truth`, and `npm run test:library-docs` pass.
- [ ] **Full Baseline & Remote CI Green:** `npm run test:e2e`,
  `npm run check:gitleaks`, `npm run test:gitleaks` (`0` skipped), Node
  `24.19.0` `npm run check:minimum-runtime`, **Pro-tier** review,
  `dev/releases/0.2.18/status/slice-10.md` committed prior to push (or
  `workflow_dispatch` dispatched), and `dev/0.2.18` pushed to `origin` with
  the hosted 16-job (`20`-cell) `Coral CI` workflow green.
