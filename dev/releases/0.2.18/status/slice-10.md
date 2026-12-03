# Coral 0.2.18 — Slice 10 Status Record

Status: **Complete (Green Baseline Verified)** — executed on `dev/0.2.18` in
`/mnt/data/worktrees/dev-0.2.18` per frozen
[Slice 10 Plan](../slice-10/plan.md) and locked owner HITL decisions in
[Slice 9 Synthesis](../prework/slice-09-synthesis.md).

## 1. Completed Scope

- **Phase 1 (`D02` + `D13` — Dependencies & Lockfile Rollups, `H3=B`):**
  - Aligned `packages/viz/package.json` `libavoided-js` `0.1.2 -> 0.1.3` and
    updated `packages/{browser,diagram-editor}/THIRD_PARTY_NOTICES.md`.
  - Added `"engines": { "node": ">=24.19.0" }` to
    `packages/tree-sitter-coral/package.json`.
  - Applied `actions/setup-node@v7.1.0` and `actions/setup-python@v7.1.0` SHA
    bumps across `.github/workflows/{ci,pages,publish,release}.yml`, synced
    `scripts/workflow-policy.mjs` and `scripts/workflow-policy.test.mjs`, and
    refreshed stale `actions/checkout@v7.0.1` in `scripts/ci-workflow.test.mjs`.
  - Applied all `20` distinct npm dev/prod package updates (`P1-03`/`P1-04`),
    including `elkjs@0.12.1` (owner-approved `2026-12-03` exemption raising
    `@coral-viz/browser` IIFE ceiling to `900 KiB` across `bundle.test.ts`,
    `budgets-and-ceilings.md`, and `system-requirements.md`),
    `react-resizable-panels@4.24.1`, `@xyflow/system@0.0.83` (synced in
    `packages/viz/test/packageManifest.test.ts`), `markdownlint-cli2@0.24.2`,
    and `"cross-spawn": "7.1.2"` override clearing all `4` high/critical
    advisories while keeping CJS compatibility with `@modelcontextprotocol/sdk`
    and `eslint`.
  - Preserved `@types/node@24.13.5` nested across all `5` TS workspaces,
    `@graph-ir/core@0.2.4`, `libavoided-js@0.1.3`, `typescript@6.0.3`, React
    `18.3/19` peers, and all `7` existing root `overrides`.
  - Updated `.markdownlint-cli2.jsonc:18` `"frontMatter": "a^"` for
    `markdownlint@0.42.2` RE2JS compatibility and decoupled historical
    `0.2.8`/`0.2.9` waiver tests (`scripts/braces-risk.test.mjs`,
    `scripts/workspace-audit.test.mjs`) to use `approval.lockedNodes`.
- **Phase 2 (`D01` — Cruft, Lint & Link Cleanup, `H2=A`):**
  - Cleared all `469` repo-wide `markdownlint-cli2` errors and `105` broken
    links (`website/README.md`, `dev/designs/early-market-strategy/{01..06}`),
    deprecated `03-website-mockup-evaluation-guide.md` in place, deleted the
    two `.ts.bak` backups while updating `anemone-v2-design-language.md:4-6`,
    updated `P2-08` historical design headers, and removed dead overrides from
    `.markdownlint-cli2.jsonc`.
- **Phase 3 (`D03` + `P1-05` bootstrap — `website/` 16th CI Job, `H1=B`):**
  - Pinned `"@playwright/test": "1.65.0"` and `"vite": "8.3.6"` in
    `website/package.json` (retaining `"@coral-viz/render": "^0.2.17"`),
    generated `website/package-lock.json`, added `scripts/verify-website.mjs`
    (`npm run verify:website`), hardened `eslint.config.mjs`,
    `website/.gitignore`, and `scripts/online-delivery.mjs` (`forbiddenRoots`),
    and expanded `.github/workflows/ci.yml`, `dev/release-policy.json`,
    `scripts/ci-final-candidate.mjs` (`16` `CLOSED_JOBS`, `20`
    `REQUIRED_CELLS`), `scripts/workflow-policy.mjs`, and workflow test suites.
- **Phase 4 (`D04` — Verification & Release-Script Hardening):**
  - Added `minArtifactVersion` / `0.2.17+` predicates across
    `scripts/api-compat-lib.mjs`, `scripts/consumer-smoke.mjs` (all `14`
    gates), `scripts/candidate-artifacts.mjs`, and
    `scripts/installed-renderer-runtime.mjs`.
  - Expanded `scripts/release-version.test.mjs` with nearest-ancestor lockfile
    pin checks and root vs `website/` `@playwright/test` parity.
  - Added `scripts/ci-local.mjs --with-consumers` and
    `scripts/requirements-traceability.test.mjs` (`SCRIPT_SUITES.source`).
- **Phase 5 (`D05` + `D06` — `0.2.17` Baseline Docs & Architecture, `H4=A`):**
  - Synced `CLAUDE.md:14` (payload management moved to `0.2.22`), `ENG-06`
    two-stage `dev/<version>` -> `release/<version>` contract, `dev/README.md`,
    `README.md`, `dev/ROADMAP.md`, `dev/DOMAIN.md`, `dev/requirements*`,
    `dev/ARCHITECTURE.md` (`0.2.9 -> 0.2.17`, `<= 80` cols, override retired),
    `scripts/fixtures/capability-matrix.json`, and SDK READMEs / `docs/embed/`.
  - Preserved `packages/render/src/symbols/architecture.ts`,
    `dev/releases/0.2.17/closure.md`, and frozen `0.2.8`–`0.2.17` catalogs
    untouched.

## 2. Verification Evidence

| Gate | Command | Result |
| --- | --- | --- |
| Full local verify | `npm run verify` | **PASS** (exit `0`; toolchain, workflow-policy, eslint, `192`-file `lint:md` `0` issues, `70/70` `test:markdownlint`, `check:docs`, `audit:dependencies` `0` high/critical, `276/276` script tests, full build, all `6` workspace unit + coverage suites, `136/136` native grammar tests) |
| Website gate | `npm run verify:website` | **PASS** (`vite v8.3.6` build + all `7` Playwright smoke checks green) |
| MCP stdio & ESLint | `import('@modelcontextprotocol/sdk/client/stdio.js')` + `npx eslint --env-info` | **PASS** (`cross-spawn@7.1.2`) |
| Browser ceiling | `packages/browser/test/bundle.test.ts` (`elkjs@0.12.1`) | **PASS** (`818.2 KiB <= 900 KiB` owner exemption) |
| Pro-tier code review | Slice 10 review (`fd3cfdd6`) | **Resolved** (both blockers fixed and re-verified) |

## 3. Next Step

Hard baseline gate before **Slice 20** and **Slice 30** is satisfied. Slice 20
(`Website V1 Sub-Routes`) and Slice 30 (`Editor Step 1 Layout/Zoom`) are now
unblocked.
