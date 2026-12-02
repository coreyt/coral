# Coral 0.2.18 — Prework Slice 1: Library & Dependabot Sweep

Status: **Analysis-Only Complete** — written against branch `dev/0.2.18` in
`/mnt/data/worktrees/dev-0.2.18` per [0.2.18 Release Plan](../plan.md). No
manifests, lockfiles, or workflows were modified.

## 1. Executive Summary

The workspace dependency graph is largely cohesive and pinned to exact versions
across root [package.json](../../../../package.json) and the seven workspaces,
but this sweep surfaced five actionable findings for Slice 9 HITL:

1. **`libavoided-js` version drift:** `@coral-viz/render` pins `0.1.3`, while
   `@coral-viz/viz` still pins `0.1.2`, creating a dual installation in
   `package-lock.json` and stale `0.1.2` notices in
   [packages/browser/THIRD_PARTY_NOTICES.md](../../../../packages/browser/THIRD_PARTY_NOTICES.md)
   and
   [packages/diagram-editor/THIRD_PARTY_NOTICES.md](../../../../packages/diagram-editor/THIRD_PARTY_NOTICES.md).
2. **Eleven remote `origin/dependabot/*` branches:** Three of the five GitHub
   Actions branches are already applied on `dev/0.2.18`; two minor Action bumps
   (`actions/setup-node` `v7.1.0`, `actions/setup-python` `v7.1.0`) remain pending
   and require lockstep updates to `APPROVED_ACTIONS` in
   [scripts/workflow-policy.mjs](../../../../scripts/workflow-policy.mjs). Four
   of the six npm rollup branches are superseded; the two latest rollups
   (`2d26b96c3c` dev, `3e0acad195` prod) carry medium-risk Playwright, RollDown,
   ELK, and `react-resizable-panels` bumps better evaluated carefully or
   postponed past `0.2.18`.
3. **Root `overrides` are justified and active:** All seven override blocks in
   root [package.json](../../../../package.json) (notably `vitepress` pinned to
   `vite@6.4.5` vs `vite@8.3.5` in `@coral-viz/diagram-editor` and `website/`)
   resolve real peer or transitive security constraints and should stay intact.
4. **`website/` fork-readiness gaps:**
   [website/package.json](../../../../website/package.json) has no
   `website/package-lock.json`, omits `@playwright/test` despite importing it in
   [website/tests/home.spec.mjs](../../../../website/tests/home.spec.mjs), uses
   caret ranges (`^0.2.17`, `^8.3.5`), and is not tracked by
   [.github/dependabot.yml](../../../../.github/dependabot.yml).
5. **Minor manifest hygiene:**
   [packages/tree-sitter-coral/package.json](../../../../packages/tree-sitter-coral/package.json)
   is the only workspace manifest missing `"engines": { "node": ">=24.19.0" }`,
   and `package-lock.json` hoists `@types/node@24.13.4` at root while nesting
   `@types/node@24.13.5` under all five TypeScript packages.

## 2. Workspace Manifests & Lockfile Audit

Root [package.json](../../../../package.json) (`version: 0.2.17`,
`packageManager: npm@12.0.2`, `engines.node: >=24.19.0`) declares seven
workspaces backed by lockfile v3
([package-lock.json](../../../../package-lock.json)). All published packages
remain at `0.2.17` until Slice 60's atomic `0.2.18` bump.

| Manifest | Version | `engines.node` | Key Runtime / Tooling Pins | Findings |
| --- | --- | --- | --- | --- |
| Root (`coral`, private) | `0.2.17` | `>=24.19.0` | `typescript@6.0.3`, `eslint@10.11.0`, `typescript-eslint@8.70.0`, `@playwright/test@1.63.0`, `knip@6.37.0`, `markdownlint-cli2@0.23.3`, `typedoc@0.28.20`, `vitepress@1.6.4`, `ajv@8.20.0`, `yaml@2.9.1` | 7 active `overrides` blocks; `allowScripts` limited to `esbuild`, `tree-sitter`, `tree-sitter-cli`, `tree-sitter-coral`. |
| `@coral-viz/language` | `0.2.17` | `>=24.19.0` | `@graph-ir/core@0.2.4`, opt `tree-sitter@0.25.1`, `@types/node@24.13.5`, `vitest@5.0.5` | Clean. Exact pins match lockfile. |
| `@coral-viz/render` | `0.2.17` | `>=24.19.0` | `@graph-ir/core@0.2.4`, `elkjs@0.12.0`, `libavoided-js@0.1.3`, `saxes@6.0.0`, `string-width@8.2.1`, `svgo@4.1.0` | Clean. Nested `libavoided-js@0.1.3` forced by `@coral-viz/viz` pinning `0.1.2`. |
| `@coral-viz/browser` | `0.2.17` | `>=24.19.0` | `@graph-ir/core@0.2.4`; dev `rolldown@1.2.7`, `jsdom@30.1.0`, `ajv@8.20.0`, `vitest@5.0.5` | `THIRD_PARTY_NOTICES.md` still cites `libavoided-js 0.1.2` (line 503). |
| `@coral-viz/viz` | `0.2.17` | `>=24.19.0` | `@graph-ir/core@0.2.4`, `@xyflow/system@0.0.82`, `elkjs@0.12.0`, `libavoided-js@0.1.2`; peers `react`/`react-dom` `^18.3.0 \|\| ^19.0.0`, `@xyflow/react` `^12.0.0` | **Drift:** `libavoided-js@0.1.2` mismatches `@coral-viz/render@0.1.3`. |
| `@coral-viz/diagram-editor` (private) | `0.2.17` | `>=24.19.0` | `@graph-ir/core@0.2.4`, `@huggingface/transformers@4.3.2`, `onnxruntime-web@1.31.0-dev.20260914-8d85527a0`, `@resvg/resvg-wasm@2.6.2`, `@xyflow/react@12.11.6`, `radix-ui@1.6.7`, `react`/`react-dom@19.3.0`, `react-resizable-panels@4.13.1`, dev `vite@8.3.5`, `@vitejs/plugin-react@6.1.1` | `THIRD_PARTY_NOTICES.md` still cites `libavoided-js 0.1.2` (line 12). |
| `@coral-viz/mcp-server` | `0.2.17` | `>=24.19.0` | `@graph-ir/core@0.2.4`, `@modelcontextprotocol/sdk@1.32.2`, `elkjs@0.12.0`, `zod@4.6.7` | Clean. Exact pins match lockfile. |
| `tree-sitter-coral` | `0.2.17` | **Missing** | `node-addon-api@8.9.2`, `node-gyp-build@4.8.4`; dev `tree-sitter-cli@0.27.0`, `prebuildify@6.0.1`; opt peer `tree-sitter@0.25.1` | Missing `"engines": { "node": ">=24.19.0" }` declared on all other packages. |
| `coral-website` (`website/`, private) | `0.1.0` | `>=24.19.0` | dev `@coral-viz/render@^0.2.17`, `vite@^8.3.5` | Standalone (outside root `workspaces`). Missing lockfile and `@playwright/test`. |

### Lockfile Duplication & Resolution Observations

Inspecting [package-lock.json](../../../../package-lock.json) confirms four
intentional or drift-induced multi-version entries:

- **`libavoided-js` (drift — fixable):** `node_modules/libavoided-js@0.1.2`
  (hoisted for `@coral-viz/viz`) coexists with
  `packages/render/node_modules/libavoided-js@0.1.3`. Aligning
  `@coral-viz/viz` to `0.1.3` collapses this to a single copy.
- **`@types/node` (lockfile nesting):** Root `node_modules/@types/node` resolves
  to `24.13.4` (transitive dev dependency), while all five TypeScript packages
  nest `packages/<pkg>/node_modules/@types/node@24.13.5`. Any lockfile
  regeneration must preserve `24.x` pins on every workspace package (see
  [Slice 60 Plan](../slice-60/plan.md)).
- **`vite` (intentional override):** Root `node_modules/vite@8.3.5` serves
  `@coral-viz/diagram-editor`, while `node_modules/vitepress/node_modules/vite`
  stays pinned to `6.4.5`.
- **`rolldown` and `ajv` (expected transitive splits):** `rolldown@1.2.7`
  (`@coral-viz/browser`) coexists with `vite/node_modules/rolldown@1.2.16`;
  `ajv@8.20.0` (root/`@graph-ir/core`/`@coral-viz/browser`) coexists with
  `eslint/node_modules/ajv@6.15.0`; `markdown-it@15.0.3` (`markdownlint-cli2`)
  coexists with `typedoc/node_modules/markdown-it@14.3.3`.

## 3. Pending `origin/dependabot/*` Branches & Workflow Actions

### 3.1 Remote Dependabot Branches (`git branch -r | grep dependabot`)

Eleven remote Dependabot branches exist. Grouping is governed by
[.github/dependabot.yml](../../../../.github/dependabot.yml) (weekly npm groups
for `/` with semver-major ignores on `typescript` and `@types/node`, plus weekly
`github-actions` for `/`).

| Branch (`origin/dependabot/...`) | Date | Summary | Status vs `dev/0.2.18` |
| --- | --- | --- | --- |
| `github_actions/actions/checkout-7.0.1` | `2026-10-17` | `7.0.0 -> 7.0.1` (`3d3c42e5...`) | **Already applied** in workflows & policy; stale branch. |
| `github_actions/actions/download-artifact-8.0.2` | `2026-10-17` | `8.0.0 -> 8.0.2` (`9000827c...`) | **Already applied** in workflows & policy; stale branch. |
| `github_actions/actions/upload-artifact-7.0.2` | `2026-10-17` | `7.0.1 -> 7.0.2` (`cf430e03...`) | **Already applied** in workflows & policy; stale branch. |
| `github_actions/actions/setup-node-7.1.0` | `2026-11-01` | `7.0.0 -> 7.1.0` (`949feb24...`) | **Pending** (21 refs across 4 workflows; needs `workflow-policy.mjs` sync). |
| `github_actions/actions/setup-python-7.1.0` | `2026-10-26` | `7.0.0 -> 7.1.0` (`6d4fd22b...`) | **Pending** (3 refs in `ci.yml`; needs `workflow-policy.mjs` sync). |
| `npm_and_yarn/npm-compatible-development-bc0d973b76` | `2026-10-26` | 13 dev updates | **Superseded** by `57b0eb57bb` / `2d26b96c3c` (`vitest@5.0.5`, `vite@8.3.5` already on `HEAD`). |
| `npm_and_yarn/npm-compatible-development-57b0eb57bb` | `2026-11-02` | 10 dev updates | **Superseded** by `2d26b96c3c` except `jsdom` `30.1.0 -> 30.1.3`. |
| `npm_and_yarn/npm-compatible-development-2d26b96c3c` | `2026-11-09` | 12 dev updates | **Pending (latest dev):** `@playwright/test` `1.65.0`, `eslint` `10.14.0`, `knip` `6.44.1`, `markdownlint-cli2` `0.24.0`, `typescript-eslint` `8.72.1`, `@types/node` `24.19.2`, `vitest`/`@vitest/coverage-v8` `5.1.0`, `rolldown` `1.3.0`, `@vitejs/plugin-react` `6.2.1`, `vite` `8.3.6`, `tree-sitter-cli` `0.27.1`. |
| `npm_and_yarn/npm-compatible-production-9c7ab6a53c` | `2026-10-19` | 10 prod updates | **Superseded** (`@modelcontextprotocol/sdk@1.32.2`, `zod@4.6.7`, `@huggingface/transformers@4.3.2` already on `HEAD`). |
| `npm_and_yarn/npm-compatible-production-7140b3eb65` | `2026-11-02` | 9 prod updates | **Superseded** by `3e0acad195` except `string-width` `8.3.0`, `@xyflow/system` `0.0.83`, `@xyflow/react` `12.12.0`. |
| `npm_and_yarn/npm-compatible-production-3e0acad195` | `2026-11-23` | 6 prod updates | **Pending (latest prod):** `elkjs` `0.12.1`, `react`/`react-dom` `19.3.1`, `radix-ui` `1.8.1`, `react-resizable-panels` `4.24.1` (`@huggingface/transformers@4.3.2` already on `HEAD`). |

### 3.2 `.github/workflows/*.yml` Pinned Action Inventory

All five workflows (`ci.yml`, `pages.yml`, `pages-restore.yml`, `publish.yml`,
`release.yml`) pin full 40-character commit SHAs with exact `# vX.Y.Z` trailing
comments, enforced by `APPROVED_ACTIONS` in
[scripts/workflow-policy.mjs](../../../../scripts/workflow-policy.mjs)
(lines 23–31).

| Action | Current Pinned SHA | Version Tag | Workflow Refs | Pending Update |
| --- | --- | --- | :---: | --- |
| `actions/checkout` | `3d3c42e5aac5ba805825da76410c181273ba90b1` | `v7.0.1` | 24 | None (matches branch) |
| `actions/setup-node` | `820762786026740c76f36085b0efc47a31fe5020` | `v7.0.0` | 21 | `v7.1.0` (`949feb2413d6458794dcd2491c4babbbce0c15c1`) |
| `actions/download-artifact` | `9000827ccba6bdab643e8b6fd33ac0654aef8333` | `v8.0.2` | 30 | None (matches branch) |
| `actions/upload-artifact` | `cf430e030ddbb5b0abf93d22962f4752f3646cd9` | `v7.0.2` | 4 | None (matches branch) |
| `actions/setup-python` | `5fda3b95a4ea91299a34e894583c3862153e4b97` | `v7.0.0` | 3 | `v7.1.0` (`6d4fd22b20465ccc0f7354476588e8df7c9ca0e0`) |
| `actions/upload-pages-artifact` | `fc324d3547104276b827a68afc52ff2a11cc49c9` | `v5.0.0` | 1 | None |
| `actions/deploy-pages` | `368f82528645a54fb793d4d04e342629a3f51346` | `v5.0.1` | 2 | None |

## 4. Root `overrides` Audit

Root [package.json](../../../../package.json) (lines 112–131) defines seven
`overrides` blocks (8 rows in table below due to nested `vitepress` entries).
Every entry has an active consumer in `package-lock.json`:

| Override Entry | Pinned Version | Direct Consumer | Rationale & Exit Criterion |
| --- | --- | --- | --- |
| `vitepress.vite` | `6.4.5` | `vitepress@1.6.4` | VitePress 1.x requires Vite 5/6 and breaks under `vite@8.3.5` (used by `@coral-viz/diagram-editor` and `website/`). Keep until VitePress 2.x GA supports Vite 8. |
| `vitepress.@docsearch/css` & `@docsearch/js` | `5.1.0` | `vitepress@1.6.4` | Replaces `vitepress`'s default `@docsearch/js@3.8.2` to clear transitive audit advisories. Keep until VitePress 2.x ships DocSearch v5+. |
| `ajv` (top-level) | `8.20.0` | `@graph-ir/core`, `@coral-viz/browser`, `@modelcontextprotocol/sdk`, `ajv-formats` | Pins AJV v8 floor across all JSON Schema validators for audit compliance (`ENG-05`). |
| `eslint.ajv` | `6.15.0` | `eslint@10.11.0` | ESLint requires AJV v6 (`^6.14.0`); scoped override prevents top-level `ajv@8.20.0` from breaking ESLint while pinning a clean v6 patch. |
| `adm-zip` | `0.6.1` | `onnxruntime-node` | Security floor above `^0.6.0` for transitive dependency of `@huggingface/transformers`. |
| `sharp` | `0.35.5` | `@huggingface/transformers` | Security/native-binary floor above `^0.35.4`. |
| `markdownlint-cli2.smol-toml` & `markdown-it` | `1.9.1`, `15.0.3` | `markdownlint-cli2@0.23.3` | Security/compatibility floor above `smol-toml@1.8.0` and `markdown-it@15.0.1`. |
| `micromark-extension-math.katex` | `0.18.2` | `markdownlint` -> `micromark-extension-math@3.1.0` | Security floor above `katex@^0.16.0` for `ENG-05` audit hygiene. |

## 5. `website/package.json` Fork-Readiness Gaps

[website/package.json](../../../../website/package.json) is intentionally kept
outside root `workspaces` so `website/` can be split into its own repository
via `git subtree split --prefix=website` in `0.2.20`. Current gaps:

1. **Missing `website/package-lock.json`:** Neither `website/package-lock.json`
   nor `website/node_modules/` exists. A standalone fork cannot run `npm ci`
   reproducibly.
2. **Undeclared `@playwright/test` dependency:**
   [website/tests/home.spec.mjs](../../../../website/tests/home.spec.mjs)
   imports `{ chromium } from '@playwright/test'` on line 6, but
   [website/package.json](../../../../website/package.json) only lists
   `@coral-viz/render` and `vite` in `devDependencies`. Today `npm run
   test:smoke` only works because Node resolves `@playwright/test` upward into
   the monorepo root `node_modules/`.
3. **Caret ranges vs exact pins:** `website/package.json` uses `"^0.2.17"` for
   `@coral-viz/render` and `"^8.3.5"` for `vite`. Exact version pins apply to
   tooling and fonts (`@playwright/test`, `@axe-core/playwright`, `vite`,
   `@fontsource-variable/*`) to match monorepo determinism and prevent
   unexpected drift during fork testing, while keeping
   `"@coral-viz/render": "^0.2.17"` pre-publish per `P3-09`/`P7-06`/
   [slice-60/plan.md](../slice-60/plan.md) prevents pre-publish `npm ci`
   `ETARGET` failure before `0.2.18` is published.
4. **Dependabot coverage:**
   [.github/dependabot.yml](../../../../.github/dependabot.yml) monitors only
   `directory: /`. Once `website/package-lock.json` is committed in Slice 20,
   either add a `/website` entry or explicitly defer it to the `0.2.20`
   standalone repository fork.

Note: Slice 20 ([slice-20/plan.md](../slice-20/plan.md)) already scopes adding
`@playwright/test`, accessibility tooling, and `website/package-lock.json`.
Slice 9 HITL should confirm Slice 20 remains the single owner so Slice 10 does
not duplicate lockfile work.

## 6. Intentional Pins & Rationales

Every intentional version pin in Coral `0.2.18` is governed by
[engineering-constraints.md](../../../requirements/engineering-constraints.md)
(`ENG-01`–`ENG-06`) and
[dev/release-policy.json](../../../../dev/release-policy.json):

| Component / Package | Pinned Version | Rationale & Governance Reference |
| --- | --- | --- |
| Node.js (release) / npm | `26.8.2` / `12.0.2` | Exact release-build and candidate-packing toolchain enforced by [scripts/check-toolchain.mjs](../../../../scripts/check-toolchain.mjs) and `ENG-01`. |
| Node.js (minimum runtime) | `24.19.0` | Minimum supported consumer runtime (`engines.node: >=24.19.0`), verified separately in CI (`minimum-runtime` and `react-consumers` jobs, `ENG-01`). |
| TypeScript | `6.0.3` | Exact compiler version across root and all 5 TypeScript workspaces; semver-major updates ignored in `.github/dependabot.yml` to preserve `.d.ts` stability (`ENG-01`). |
| `@types/node` | `24.x` (`24.13.5`) | Held on Node 24 major line (semver-major ignored in `.github/dependabot.yml`) so published `.d.ts` files never leak Node 26-only globals to Node `24.19.0` consumers (`ENG-01`). |
| `@graph-ir/core` | `0.2.4` | Co-maintained canonical IR schema/validator package; exact provenance, registry integrity, and lockfile hashes enforced by `check:graphir-adoption` (`ENG-02`, `ENG-06`). |
| `libavoided-js` | `0.1.3` | Co-maintained orthogonal obstacle-avoiding router bundled in `@coral-viz/render` and `@coral-viz/browser`; pinned to preserve deterministic routing corpus scores (`96.91/100`). (`@coral-viz/viz` drift at `0.1.2` flagged in `P1-01`.) |
| React / React DOM peer matrix | `^18.3.0 \|\| ^19.0.0` (dev `19.3.0`) | `@coral-viz/viz` supports both React 18.3 and React 19 consumers, verified by separate `viz-react-18` and `viz-react-19` CI consumer cells (`ENG-04`). |
| `@xyflow/react` peer | `^12.0.0` (dev `12.11.6`) | Public peer range for `@coral-viz/viz` consumers while workspace dev/editor pins exact `12.11.6`. |
| `onnxruntime-web` | `1.31.0-dev.20260914-8d85527a0` | Exact prerelease required by `@huggingface/transformers@4.3.2` for local opt-in `coralsmol` inference in `@coral-viz/diagram-editor`. |
| `tree-sitter` | `0.25.1` | Exact optional dependency (`@coral-viz/language`) and optional peer (`tree-sitter-coral`) matching native ABI and generated grammar parity tests. |
| `vitepress` `vite` override | `6.4.5` | Isolates `vitepress@1.6.4` docs build from `vite@8.3.5` used by `@coral-viz/diagram-editor` and `website/`. |
| `gitleaks` | `8.30.1` | Pinned in [dev/release-policy.json](../../../../dev/release-policy.json) and CI secret-scanning job (`ENG-05`). |

## 7. Action Proposals for Slice 9 HITL

Each proposal is scoped for Slice 9 scoring (`understood`, `risk`, `effort`,
`disposition`) and Slice 10 vs later-slice allocation.

| ID | Proposal | Scope / Files | Recommended Disposition | Suggested Owner | Effort | Risk (if Included / if Postponed) |
| --- | --- | --- | --- | --- | :---: | --- |
| `P1-01` | Align `@coral-viz/viz` `libavoided-js` from `0.1.2` to `0.1.3`, refresh `package-lock.json`, and update `THIRD_PARTY_NOTICES.md` (`browser`, `diagram-editor`) from `0.1.2` to `0.1.3`. | `packages/viz/package.json`, `package-lock.json`, `packages/{browser,diagram-editor}/THIRD_PARTY_NOTICES.md` | **include** | Slice 10 | XS | Low / Medium (dual lockfile copy & stale `ENG-05` license notice) |
| `P1-02` | Apply pending minor GitHub Actions bumps (`actions/setup-node` `v7.0.0 -> v7.1.0`, `actions/setup-python` `v7.0.0 -> v7.1.0`) with lockstep `APPROVED_ACTIONS` update in `scripts/workflow-policy.mjs`; close 3 already-applied Action Dependabot branches on GitHub. | `.github/workflows/{ci,pages,publish,release}.yml`, `scripts/workflow-policy.mjs` | **include** | Slice 10 | XS | Low / Low (keeps CI runners current; clears 5 Action branches) |
| `P1-03` | Evaluate latest `npm-compatible-development` rollup (`2d26b96c3c`, 12 updates) + `jsdom@30.1.3`; close superseded `bc0d973b76` and `57b0eb57bb`. | Root & workspace `package.json`, `package-lock.json` | **postpone** (to `0.2.20`, unless `P1-08` flags an advisory) | Post-`0.2.18` | M | Medium (`@playwright/test@1.65.0` binary churn, `rolldown@1.3.0` IIFE ceiling, `markdownlint-cli2@0.24.0` rules) / Low |
| `P1-04` | Evaluate latest `npm-compatible-production` rollup (`3e0acad195`, 6 updates) + `7140b3eb65` delta (`string-width`, `@xyflow/*`); close superseded `9c7ab6a53c` and `7140b3eb65`. | `packages/{render,viz,diagram-editor}/package.json`, `package-lock.json` | **postpone** (to `0.2.20`, unless `P1-08` flags an advisory) | Post-`0.2.18` | M | Medium (`react-resizable-panels` `4.13.1 -> 4.24.1` ahead of Slice 30 layout overhaul; `elkjs@0.12.1` layout snapshot & bundle-ceiling drift) / Low |
| `P1-05` | Confirm Slice 20 ownership of `website/package.json` fork-readiness (`@playwright/test` declaration, exact version pins for tooling/fonts — `@playwright/test`, `@axe-core/playwright`, `vite`, `@fontsource-variable/*` — while keeping `"@coral-viz/render": "^0.2.17"` pre-publish per `P3-09`/`P7-06`/`slice-60/plan.md` to prevent pre-publish `npm ci` `ETARGET` failure, plus `website/package-lock.json`) and decide whether to add `/website` to `.github/dependabot.yml` or defer to `0.2.20` fork. | `website/package.json`, `website/package-lock.json`, optional `.github/dependabot.yml` | **include** (in Slice 20; defer Dependabot `/website` to `0.2.20` fork) | Slice 20 | S | Low / High (blocks standalone fork `npm ci` and `test:smoke`) |
| `P1-06` | Retain all 7 root `overrides` (`vitepress` `vite@6.4.5` vs `vite@8.3.5`, `eslint` `ajv@6.15.0`, and 5 transitive security floors) with documented VitePress 2.x exit criterion. | Root `package.json` (no edit) | **include** (retain as-is) | Slice 9 record | XS | None / High (removing breaks `docs:build` or `audit:dependencies`) |
| `P1-07` | Add `"engines": { "node": ">=24.19.0" }` to `packages/tree-sitter-coral/package.json` for `ENG-01` manifest consistency across all 6 published packages. | `packages/tree-sitter-coral/package.json` | **include** | Slice 10 | XS | None / Low (metadata inconsistency) |
| `P1-08` | Run live `npm run audit:dependencies` in Slice 10 after approved manifest edits to confirm zero unresolved high/critical advisories (`ENG-05`) before Slice 20 starts. | Slice 10 verification gate | **include** | Slice 10 | XS | Low / High (could block Slice 60 publication late) |
