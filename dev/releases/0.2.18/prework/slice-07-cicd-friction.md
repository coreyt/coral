# Prework Slice 7 — CI/CD & Release Friction Audit

Status: **Analysis-only** (audited `2026-12-02` on branch `dev/0.2.18` in
`/mnt/data/worktrees/dev-0.2.18` at `2171306c`, `6` commits ahead of
`origin/main` `f9e918ee`). No other files were modified.

## 1. Scope & Baseline Evidence Audited

Audited `0.2.17` closure evidence ([closure.md](../../0.2.17/closure.md),
[verification-summary.md](../../0.2.17/verification-summary.md), and `git log -n
15 origin/main`) alongside [ci-local.mjs](../../../../scripts/ci-local.mjs),
[ci-path-tier.mjs](../../../../scripts/ci-path-tier.mjs),
[online-delivery.mjs](../../../../scripts/online-delivery.mjs),
[release-guard.mjs](../../../../scripts/release-guard.mjs),
[renderer-candidate-config.mjs](../../../../scripts/renderer-candidate-config.mjs),
[dev/release-policy.json](../../../release-policy.json),
[eslint.config.mjs](../../../../eslint.config.mjs), and `.github/workflows/*.yml`.
Also checked live `dev/0.2.18` gates (`lint:md`, `check:docs`, `lint`,
`check:workflow-policy`, `test:release-version`, `test:release-closure`,
`check:gitleaks`, `test:gitleaks`) and coordinated baseline findings with
[slice-00-env-infra.md](slice-00-env-infra.md).

## 2. Concrete Friction Points Identified

### 2.1 `0.2.17` Late-Stage CI & Packaging Failures

Two late-stage failures surfaced after local verification passed during `0.2.17`
release promotion, forcing post-completion commits right before `v0.2.17`:

1. **Missing nested `@types/node` lockfile entry (`f77f94a0`):**
   - Root [package-lock.json](../../../../package-lock.json) hoists
     `node_modules/@types/node` at `24.13.4`, while all five TypeScript
     workspaces declaring Node types (`diagram-editor`, `language`, `mcp-server`,
     `render`, `viz`) pin `"@types/node": "24.13.5"` in `devDependencies`.
   - When `21e03ccf` added `"@types/node": "24.13.5"` to
     [packages/render/package.json](../../../../packages/render/package.json)
     for [tsconfig.cli.json](../../../../packages/render/tsconfig.cli.json),
     `packages/render/node_modules/@types/node` was omitted from
     `package-lock.json`. Local `npm run verify` passed against the existing
     working tree `node_modules/`, whereas clean-runner `npm ci` failed on
     GitHub Actions until `f77f94a0` manually inserted the 10-line nested
     lockfile block.
   - Neither [ci-local.mjs](../../../../scripts/ci-local.mjs) nor
     [release-version.test.mjs](../../../../scripts/release-version.test.mjs)
     checks that external workspace exact pins (such as `@types/node@24.13.5`)
     have matching hoisted or nested entries in `package-lock.json`.
2. **Installed-browser recursive schema counter bug (`795b1d36`):**
   - Commit `d71426d3` compacted the AoT schema validator in
     [standaloneSchema028.mjs](../../../../packages/browser/scripts/standaloneSchema028.mjs)
     to meet the `816 KiB` IIFE gzip budget (`827,554` B measured at `0.2.17`),
     sharing one module-global error count `_d` across `_ops` and `_as` loops.
     Nested sub-validators (such as `region-missing-items` followed by valid
     siblings) reset `_d = 0`, masking prior errors as `valid: true`, and `_in`
     matched values containing the `|` delimiter (`'message|fragment'`).
   - `npm run verify` ([ci-local.mjs](../../../../scripts/ci-local.mjs)) missed
     this because (a) `packages/browser/test/` had no unit test exercising
     `foldStandaloneSchema028` against `successorBrowserCases028` until `795b1d36`
     added [standaloneSchema.test.ts](../../../../packages/browser/test/standaloneSchema.test.ts),
     and (b) `ci-local.mjs` skips `npm run smoke:consumer` (`installed-renderer`
     driving [installed-browser-smoke.mjs](../../../../scripts/installed-browser-smoke.mjs)
     under strict CSP in Chromium), `test:e2e`, and
     `test:online-delivery:integration`.
3. **Runner & exact-SHA re-run amplification (`e173d73a`, `f9e918ee`):**
   - Earlier in `0.2.17`, `browser-smoke` and `e2e` had to move off self-hosted
     runners onto `ubuntu-latest` (`e173d73a`), making `performanceMeasured:
     false` mandatory in `final-candidate-proof.json`.
   - Because [ci-final-candidate.mjs](../../../../scripts/ci-final-candidate.mjs)
     and [release-final-candidate.mjs](../../../../scripts/release-final-candidate.mjs)
     bind one immutable `headSha` across all `15` jobs (`19` cells, up to `75`–
     `90` minute timeouts on `windows-product` and `e2e`), any late lockfile or
     browser fix invalidates the entire proof, while `closure.md` (`f9e918ee`)
     must land in a separate post-tag commit.

### 2.2 Current `lint:md` & `check:docs` Blockers on `dev/0.2.18`

Running `npm run verify` on `dev/0.2.18` currently fails immediately in
`sourceChecks()` ([ci.mjs](../../../../scripts/ci.mjs)) before any build or test
executes:

| Gate | Command / Script | Current Result on `dev/0.2.18` |
| --- | --- | --- |
| Markdown lint | `npm run lint:md` | **FAIL** — `469` errors across `6` files (`182` linted) |
| Docs structure | `scripts/check-docs-structure.mjs` | PASS (`56` pages, `24` features) |
| Docs code tests | `library-docs`, `contributor-docs`, `markdown-corpus`, `documentation-examples` | PASS (`38/38` tests) |
| Markdown links | `scripts/check-markdown-links.mjs` | **FAIL** — `105` broken relative links across `3` files |
| ESLint | `npm run lint` (`eslint .`) | PASS (`0` errors, `125` warnings; `website/` = `0`) |
| Workflow policy | `npm run check:workflow-policy` | PASS |
| Release suites | `test:release-version`, `test:release-closure` | PASS (`4/4` and `107/107`) |
| Secret scanning | `npm run check:gitleaks`, `npm run test:gitleaks` | PASS (`32.08 MB`, `0` leaks; `5/5`) |

Exact failing file breakdown observed on `dev/0.2.18`:

- **Markdown lint (`469` errors):**
  - [01-market-research-chasm-report.md](../../../designs/early-market-strategy/01-market-research-chasm-report.md):
    `115` (`MD009` x2, `MD013` x96, `MD033` `<br>` x16, `MD056` x1).
  - [02-gtm-channels-and-website-messaging.md](../../../designs/early-market-strategy/02-gtm-channels-and-website-messaging.md):
    `250` (`MD009` x24, `MD013` x191, `MD025` x2, `MD033` x31, `MD034` x2).
  - [03-website-mockup-evaluation-guide.md](../../../designs/early-market-strategy/03-website-mockup-evaluation-guide.md):
    `87` (`MD009` x2, `MD013` x80, `MD033` x4, `MD040` x1).
  - [04-top-10-missing-features-early-market.md](../../../designs/early-market-strategy/04-top-10-missing-features-early-market.md):
    `12` (`MD009` x2, `MD013` x10).
  - [06-handoff-website-0.2.18-and-wave1.md](../../../designs/early-market-strategy/06-handoff-website-0.2.18-and-wave1.md):
    `3` (`MD013` x3).
  - [website/README.md](../../../../website/README.md): `2` (`MD013` on lines `3`
    [126 chars] and `5` [230 chars]).
- **Broken relative links (`105` errors):**
  - `01-market-research-chasm-report.md` (`22`), `02-gtm-channels-and-website-messaging.md`
    (`20`), and `03-website-mockup-evaluation-guide.md` (`63`) sit three levels
    below repo root (`dev/designs/early-market-strategy/`), so `../../` links
    stop inside `dev/` instead of reaching repo root (`../../../`). Files `02`
    and `03` also link absent scratch/mockup paths (`./scratch/coral-assets/...`,
    `../../dev/coralsmol-training-pipeline.coral`, `./mockups/*.html`, and
    `./mockups/screenshots/*.png`).
- **Templates check:** Both `dev/templates/*.md` files
  ([release-slice-planning-prompt.md](../../../templates/release-slice-planning-prompt.md)
  and [slice-execution-prompt.md](../../../templates/slice-execution-prompt.md))
  and all `dev/releases/0.2.18/**/*.md` files currently pass `markdownlint-cli2`
  with `0` errors.

### 2.3 `website/` Integration & `build/site` Boundary Friction

1. **[eslint.config.mjs](../../../../eslint.config.mjs) asymmetries & gaps:**
   - `eslint .` scans `website/` and currently passes (`0` errors). However,
     `ignores` omits `**/.vite/**`, `**/test-results/**`, and `**/blob-report/**`.
   - `tseslint.configs.recommended` enables `@typescript-eslint/no-unused-vars`
     as an **error** globally (no `argsIgnorePattern`), while lines `21`–`29`
     downgrade it to `['warn', { argsIgnorePattern: '^_' }]` **only** for
     `**/*.{ts,tsx}`. Plain `.js`/`.mjs` files in `website/` therefore fail
     `eslint .` on any unused variable or `_`-prefixed argument.
2. **[ci-local.mjs](../../../../scripts/ci-local.mjs), `.github/workflows/ci.yml`,
   and [ci-path-tier.mjs](../../../../scripts/ci-path-tier.mjs):**
   - `website/` has no `website/package-lock.json`, no `website/node_modules/`,
     and omits `@playwright/test` from
     [website/package.json](../../../../website/package.json) (Slice 0
     `P0-01`). Neither `ci-local.mjs` nor `ci.yml` builds or smoke-tests
     `website/`.
   - Adding a new job or `npm run ci:*`/`smoke:*` step to `ci.yml` is high
     ceremony: [workflow-policy.mjs](../../../../scripts/workflow-policy.mjs)
     locks `WORKFLOW_INVENTORY`, `CLOSED_JOBS`, `CI_OBLIGATIONS`, and step regexes
     in sync with [ci-final-candidate.mjs](../../../../scripts/ci-final-candidate.mjs),
     [release-policy.json](../../../release-policy.json), and
     [ci-workflow.test.mjs](../../../../scripts/ci-workflow.test.mjs).
   - `ci-path-tier.mjs` only reduces root `*.md` and passive `dev/releases/`
     records (`narrowPath`); edits to `website/**` trigger the full 15-job /
     19-cell matrix even though `ci.yml` runs zero `website/` build/smoke checks.
   - Pre-publish packaging tension: `website/package.json` pins
     `"@coral-viz/render": "^0.2.17"` for `generate-diagrams.mjs`; bumping it
     to `^0.2.18` before `0.2.18` reaches npmjs.org breaks standalone
     `cd website && npm ci` with `ETARGET`.
3. **[check-markdown-links.mjs](../../../../scripts/check-markdown-links.mjs)
   and [.markdownlint-cli2.jsonc](../../../../.markdownlint-cli2.jsonc):**
   - Both inspect every non-gitignored `.md` file (`git ls-files --cached
     --others --exclude-standard`). Beyond `website/README.md`, any
     `website/licenses/fonts-README.md` (and `website/public/licenses/` copy
     planned in Slice 20) will be linted for 80-char wrap, single H1, bare URLs,
     and valid relative links.
4. **[online-delivery.mjs](../../../../scripts/online-delivery.mjs) (`build/site`
   boundary) & git hygiene:**
   - `buildOnlineDelivery()` enforces `assertCleanSource` (`git status
     --porcelain --untracked-files=all`). Root `.gitignore` anchors
     `/test-results/`, `/playwright-report/`, and `/blob-report/` at repo root
     only, while `website/.gitignore` only ignores `node_modules/`, `dist/`, and
     `.vite/`. Any Playwright failure output inside `website/` will break
     `npm run build:online` and enter `check-markdown-links.mjs` / `eslint .`.
   - `online-delivery.mjs` `forbiddenRoots` (`packages`, `docs`, `scripts`,
     `.github`, `dev`, `tools`, `e2e`) does not yet include `'website'`, and
     [clean.mjs](../../../../scripts/clean.mjs) / root `npm run clean` does not
     remove `website/dist/`.
   - `website/examples/` and `build/site/examples/`
     ([example-catalog.mjs](../../../../scripts/example-catalog.mjs)) are
     intentionally separate, but there is no automated check verifying that
     `website/` deep-links stay valid against
     [catalog.json](../../../../packages/diagram-editor/src/example-sources/catalog.json)
     IDs (`catalog=1.0.0`, excluding retired `erd`) and editor query params.

### 2.4 `dev/0.2.18` vs `release/0.2.18`, Preflight, Gitleaks, Registry & Pages

1. **Fragile manual `0.2.17` -> `0.2.18` fan-out & silent failure traps:**
   Moving to `0.2.18` requires coordinated updates across **17+** non-package
   config/script/test files alongside the 8 manifests and `package-lock.json`:
   - **Late `release.yml` / restore trap:**
     [pages-restore.mjs](../../../../scripts/pages-restore.mjs) line `11`
     (`supportedRestoreVersions`) hardcodes `'0.2.17'` as the newest version.
     Both `release.yml` (`github-release-guard.mjs` -> `inspectPagesTar` &
     `validateSourceEvidence`) and `pages-restore.yml` fail if `'0.2.18'` is
     omitted — and `release.yml` executes *after* `publish.yml` and `pages.yml`
     have already mutated npm and Pages.
   - **Silent tarball check bypass:**
     [candidate-artifacts.mjs](../../../../scripts/candidate-artifacts.mjs) lines
     `93` and `123` hardcode `['0.2.8', ..., '0.2.17']`; omitting `'0.2.18'`
     silently skips `validatePackedPackage028` export/inventory checks.
   - **Silent consumer/MCP downgrade:**
     [consumer-smoke.mjs](../../../../scripts/consumer-smoke.mjs) lines `163`,
     `227`, `506`, `518` and
     [installed-renderer-runtime.mjs](../../../../scripts/installed-renderer-runtime.mjs)
     line `150` check exact `'0.2.17'` membership or equality; missing
     `'0.2.18'` switches `source028` back to `0.2.6` or reverts MCP assertions to
     pre-transpiler error expectations.
   - **Incomplete version test guard:**
     [release-version.test.mjs](../../../../scripts/release-version.test.mjs)
     checks internal `@coral-viz/*` pins and 4 runtime strings, but does **not**
     verify `CLI_VERSION` in
     [cliMain.ts](../../../../packages/render/src/cliMain.ts),
     `runtimeVersion` in
     [exampleCatalog.mjs](../../../../packages/diagram-editor/src/exampleCatalog.mjs)
     / `catalog.json`, `pages-restore.mjs`, `candidate-artifacts.mjs`,
     `installed-renderer-runtime.mjs`, or `consumer-smoke.mjs` lines
     `227`/`506`/`518`.
2. **Branch, candidate-config & publication-auth coupling:**
   - `dev/0.2.18` is `6` commits ahead of `origin/dev/0.2.18` (remote CI has not
     run on `dev/0.2.18` yet, and `plan.md:114` still notes `4`), and
     `release/0.2.18` does not exist yet.
   - [renderer-candidate-config.mjs](../../../../scripts/renderer-candidate-config.mjs),
     [dev/release-policy.json](../../../release-policy.json) (`ci.candidateRef`),
     [ci.yml](../../../../.github/workflows/ci.yml) (`run-name` + `21`
     `RELEASE_VERSION` env entries), and
     [publish.yml](../../../../.github/workflows/publish.yml) (`6` `*-0.2.17.tgz`
     filenames) all enforce `0.2.17` via `workflow-policy.mjs` and
     `renderer-candidate-config.test.mjs` until Slice 60 flips them atomically.
   - `publish.yml` checks out `ref: ${{ inputs.commit }}` and calls
     [release-guard.mjs](../../../../scripts/release-guard.mjs) `--publish`,
     requiring `publicationAuthorized: true` in `renderer-candidate.json`
     *inside the CI-verified commit*. Combined with
     `renderer-candidate-config.test.mjs` asserting `publicationAuthorized ===
     true` during `ci:source`, `0.2.18` must obtain owner kickoff approval
     before sealing `release/0.2.18` for `final_candidate=true` CI, then keep
     `closure.md` in a post-tag commit (`f9e918ee` pattern).
3. **Preflight, gitleaks, registry & Pages operational seams:**
   - [github-auth-preflight.mjs](../../../../scripts/github-auth-preflight.mjs)
     checks GitHub rulesets/protection/tag readiness (`gh auth status`), but does
     not verify npm Trusted Publisher (OIDC) readiness or `dev/0.2.18` ->
     `release/0.2.18` remote SHA alignment before dispatching CI.
   - `ci.yml` `source-checks` compiles `gitleaks@v8.30.1` via `go install` per
     run (which leaves `gitleaks version` unset so
     [gitleaks.test.mjs](../../../../scripts/gitleaks.test.mjs) falls back to
     `go version -m`), and skips 4/5 tests locally when `GITLEAKS_BIN` is absent.
     In Slice 20, `website/package-lock.json` and Fontsource assets must be
     checked with `npm run check:gitleaks` before push.
   - [release-registry.mjs](../../../../scripts/release-registry.mjs) `verify`
     hardcodes `react@19.2.8` (slightly older than root `19.3.0`) and polls up
     to 15 min; [pages.yml](../../../../.github/workflows/pages.yml) blocks
     `deploy` on `registry` verification, so `publish.yml` must fully propagate
     before `pages.yml` and `release.yml` can succeed.

## 3. Pragmatic Low-Ceremony Proposals (`P7-01` – `P7-06`)

| ID | Target Slice | Concrete Fix & Verification | Effort | Risk | Recommended Disposition |
| --- | :---: | --- | :---: | :---: | --- |
| `P7-01` | **Slice 10** | Fix all `469` `lint:md` errors (`website/README.md` lines `3` & `5`; `dev/designs/early-market-strategy/*.md`) and all `105` broken `../../` / missing links in `01`–`03` (fix depth to `../../../`; replace dead scratch/mockup links with plain paths or code spans) so `npm run lint:md` and `npm run check:docs` pass with `0` errors. Coordinate directly with `P6-07` (`06-handoff-website-0.2.18-and-wave1.md` `.worktrees/` + colophon fixes) and `P2-04` (`03-website-mockup-evaluation-guide.md` disposition) so Slice 10 executes cleanly without conflicting with `P2-03`. | S | Low | Accept (Slice 10) |
| `P7-02` | **Slice 10** | Prevent `f77f94a0` lockfile drift: add an offline assertion in `release-version.test.mjs` (or `SCRIPT_SUITES.source`) verifying every workspace `dependencies`/`devDependencies` exact pin (`@types/node`, `@graph-ir/core`, `@coral-viz/*`) resolves in `package-lock.json` (`<ws>/node_modules/<pkg>` or hoisted `node_modules/<pkg>`). In Slice 60, regenerate `package-lock.json` strictly under Node `26.8.2` / npm `12.0.2` and confirm clean `npm ci`. | XS | Low | Accept (Slice 10) |
| `P7-03` | **Slice 10** | Prevent `795b1d36`-style browser escapes: keep `standaloneSchema.test.ts` mandatory in `@coral-viz/browser` `test:run`, add an optional `--with-consumers` flag (or documented pre-promotion gate in `ci-local.mjs` output) running `npm run smoke:consumer -- --cases=installed-renderer` + `npm run test:e2e` before pushing candidate commits without slowing routine `npm run verify`. | XS | Low | Accept (Slice 10) |
| `P7-04` | **Slice 10** | Harden `website/` repo boundaries: ignore `**/.vite/**`, `**/test-results/**`, and `**/blob-report/**` in `eslint.config.mjs`; align JS `no-unused-vars` (`argsIgnorePattern: '^_'`) or verify clean `.js`/`.mjs` rules; ignore `test-results/`, `playwright-report/`, `blob-report/` in `website/.gitignore`; add `'website'` to `online-delivery.mjs` `forbiddenRoots`; add a root `verify:website` npm script (leaving `ci.yml`'s closed 15-job proof graph untouched); and note `website/licenses/*.md` `lint:md` compliance for Slice 20. | S | Low | Accept (Slice 10) |
| `P7-05` | **Slice 10** | Eliminate silent `0.2.18` release traps early: update `candidate-artifacts.mjs` (`>= 0.2.8` / helper), `consumer-smoke.mjs` (`0.2.17+` feature predicates instead of `=== '0.2.17'`), and `installed-renderer-runtime.mjs` (`>= 0.2.17` predicate) while keeping `0.2.8`–`0.2.15` gates exact; expand `release-version.test.mjs` to assert `CLI_VERSION`, `exampleCatalog.mjs` / `catalog.json` `runtimeVersion`, `pages-restore.mjs` `supportedRestoreVersions`, `candidate-artifacts.mjs`, `installed-renderer-runtime.mjs`, and `consumer-smoke.mjs` coverage for the active `RELEASE` version. | S | Medium | Accept (Slice 10) |
| `P7-06` | **Slice 60** | Execute clean two-stage `dev/0.2.18` -> `release/0.2.18` promotion: push `dev/0.2.18` after Slice 10 green baseline; at Slice 60 kickoff HITL, atomically update manifests, `package-lock.json`, `dev/releases/0.2.18/renderer-candidate.json`, `renderer-candidate-config.mjs`, `dev/release-policy.json`, `ci.yml` (`21` lines + title), `publish.yml` (`6` tarballs), `pages-restore.mjs`, `release-version.test.mjs`, runtime strings, docs, and `website/` colophon; verify `generate-diagrams.mjs` in a temp sandbox against packed `0.2.18` tarballs while keeping `website/package.json` on `^0.2.17` pre-publish; run `check:github-auth-preflight`, exact-SHA `final_candidate=true` CI, `publish.yml` -> `pages.yml` -> `release.yml`, and land `closure.md` + optional `website/` `^0.2.18` lockfile bump post-tag. | M | High | Accept (Slice 60) |
