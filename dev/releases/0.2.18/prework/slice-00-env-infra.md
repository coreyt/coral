# Prework Slice 0 — Environment & Project Infrastructure

Status: **Analysis-only** (audited `2026-12-02` on branch `dev/0.2.18` in
`/mnt/data/worktrees/dev-0.2.18`). No repository files outside this report were
modified.

## 1. Branch, Worktree & Two-Stage Promotion Contract

| Item | Observed State | Contract / Target |
| --- | --- | --- |
| Active branch | `dev/0.2.18` | `dev/0.2.18` (pre-candidate work) |
| Active HEAD SHA | `2171306ca28af9c2543592f9cb786a5450d6b107` | Baseline after Slice 20–60 drafts |
| `origin/main` SHA | `f9e918ee4dd124c35f3ff9d105d0f7ead81e0bab` | Released Coral `0.2.17` (`v0.2.17` -> `795b1d36`) |
| `origin/dev/0.2.18` SHA | `f9e918ee4dd124c35f3ff9d105d0f7ead81e0bab` | Local is **6 commits ahead** (unpushed) |
| Worktree path | `/mnt/data/worktrees/dev-0.2.18` | Compliant with `/mnt/data/worktrees/` policy |
| `release/0.2.18` ref | Absent locally and on `origin` | Created/aligned in Slice 60 |

### Commits Ahead of `origin/main` (`f9e918ee`)

`dev/0.2.18` currently holds **6 commits** ahead of `origin/main` (note:
[plan.md](../plan.md) line 114 cited 4 commits prior to `a9f93dbb` and
`2171306c`):

1. `85146ca3` — roadmap alignment for `0.2.18` through `0.2.26`
2. `5b53671c` — architecture diagram terminology cleanup
3. `53ed4260` — standalone Vite website V1 home page under `website/`
4. `baf64437` — early-market strategy and payload optimization design docs
5. `a9f93dbb` — reviewed `0.2.18` release/slice plan and prompt templates
6. `2171306c` — Pro-tier draft slice plans for Slices 20–60

### Two-Stage Promotion Path (`dev/0.2.18` -> `release/0.2.18`)

Pre-candidate work runs on `dev/0.2.18`. Slice 60 promotes/aligns
`refs/heads/release/0.2.18` before exact-SHA `final_candidate=true` CI. The
following infra touchpoints remain pinned to `0.2.17` until Slice 60:

- [dev/release-policy.json](../../../release-policy.json) (`ci.candidateRef`)
- [scripts/renderer-candidate-config.mjs](../../../../scripts/renderer-candidate-config.mjs)
  (and new `dev/releases/0.2.18/renderer-candidate.json`)
- [.github/workflows/ci.yml](../../../../.github/workflows/ci.yml)
  (`run-name` + 21 `RELEASE_VERSION: 0.2.17` env entries)
- [.github/workflows/publish.yml](../../../../.github/workflows/publish.yml)
  (6 hardcoded `*-0.2.17.tgz` publish commands)
- Downstream hardcoded version refs cataloged in `slice-07`
  (`scripts/pages-restore.mjs:11`, `candidate-artifacts.mjs`,
  `consumer-smoke.mjs`, `installed-renderer-runtime.mjs`)

## 2. Local Environment & Toolchain Verification

Host: Linux `x86_64` (Ubuntu 24.04 kernel `7.0.0-43-generic`), AMD Ryzen
Threadripper PRO 5945WX (24 logical CPUs / 12 cores), 62 GiB RAM.

| Check | Required | Observed Local | Status |
| --- | --- | --- | --- |
| Node.js (release) | `26.8.2` | `v26.8.2` | PASS |
| npm | `12.0.2` | `12.0.2` | PASS |
| `npm run check:toolchain` | exit `0` | exit `0` (`Node 26.8.2, npm 12.0.2`) | PASS |
| TypeScript (`tsc -v`) | `6.0.3` | `Version 6.0.3` | PASS |
| Node.js (min consumer) | `24.19.0` | Installed via nvm (`~/.nvm/versions/node/v24.19.0`); `npm 12.0.2`; `check:minimum-runtime` exits `0` under nvm PATH (exits `1` under default `26.8.2` shell as expected) | PASS (nvm) |
| `gitleaks` binary | `8.30.1` | `/home/coreyt/.local/bin/gitleaks` (`go1.24.0` installed); `npm run test:gitleaks` passed `5/5` (`0` skipped), verifying Go module `v8.30.1` | PASS |
| Playwright Chromium | `@playwright/test` `1.63.0` (`chromium-1243`) | `/home/coreyt/.cache/ms-playwright/chromium-1243/chrome-linux64/chrome` present and executable | PASS |
| Playwright Firefox / WebKit | `firefox-1543` / `webkit-2359` | Missing exact revisions (`firefox-1555/1572` and `webkit-2370/2388` cached instead) | GAP |
| `website/` Vite & Playwright | Standalone `package-lock.json` + local `node_modules` + declared `@playwright/test` | No `website/package-lock.json`, no `website/node_modules/`, `@playwright/test` undeclared in [website/package.json](../../../../website/package.json); `vite@8.3.5` and `@playwright/test` only resolve via monorepo parent `node_modules/` | GAP |
| Auxiliary CLIs | `gh`, `go` | `gh 2.45.0`, `go 1.24.0`, `docker` present | PASS |

## 3. CI Workflows, Release Policy & Platform Coverage

### Workflows Audited (`.github/workflows/*.yml`)

All five workflows run exclusively on **GitHub-hosted runners** (zero
self-hosted runners) with SHA-pinned third-party Actions:

- [.github/workflows/ci.yml](../../../../.github/workflows/ci.yml): 16 jobs —
  `classify`, `source-checks` (installs `gitleaks@v8.30.1` via `go install`),
  `candidate-packages`, `candidate-site`, `windows-risk`, `contracts`,
  `consumers` (Node `26.8.2` + `24.19.0`), `baseline-consumer` (Node
  `24.19.0`), `react-consumers` (React `18` & `19` on Node `24.19.0`),
  `native-smoke` (`ubuntu-latest`, `macos-15`, `windows-latest`),
  `browser-smoke`, `unit`, `windows-product`, `e2e`, `online-delivery`, and
  `final-candidate`.
- [.github/workflows/pages.yml](../../../../.github/workflows/pages.yml) &
  [.github/workflows/pages-restore.yml](../../../../.github/workflows/pages-restore.yml):
  `ubuntu-latest`; promote/restore frozen `candidate-site` payloads verified
  against `final-candidate-proof.json` and npm registry readback.
- [.github/workflows/publish.yml](../../../../.github/workflows/publish.yml):
  `ubuntu-latest`; token-free `verify` -> OIDC `publish` -> post-publish
  `registry` verification across the 6 published packages.
- [.github/workflows/release.yml](../../../../.github/workflows/release.yml):
  `ubuntu-latest`; verifies candidate, npm, and Pages evidence before tagging
  and creating an immutable GitHub release.
- **Missing CI coverage:** No job or step in `ci.yml` installs, builds, lints,
  or runs Playwright smoke tests for `website/`. No CI job runs
  `npm run test:performance`.

### Release Policy Alignment (`dev/release-policy.json`)

[dev/release-policy.json](../../../release-policy.json) (`schemaVersion: 3`)
aligns with `ci.yml`: 15 `requiredChecks` plus `final-candidate` aggregate,
`releaseRuntime` (`26.8.2`/`12.0.2`), `minimumRuntimeControl`
(`24.19.0`/`12.0.2`), `gitleaks` (`8.30.1`), and `pages`
(`https://coreyt.github.io/coral/`). Its `expectedPackages` lists the 6
published packages (`@coral-viz/language`, `@coral-viz/render`,
`@coral-viz/browser`, `@coral-viz/viz`, `@coral-viz/mcp-server`,
`tree-sitter-coral`), while root [package.json](../../../../package.json) adds
private `@coral-viz/diagram-editor` as the 7th workspace.

### Platform, Browser & Compute Coverage Matrix

| Dimension | Local Access | GitHub-Hosted CI | Coverage Gap / Notes |
| --- | --- | --- | --- |
| `linux-x64` | Workstation (24 CPUs) | `ubuntu-latest` (full matrix) | Full coverage |
| `linux-arm64` | None | None | No arm64 Linux coverage |
| `darwin-arm64` | None | `macos-15` (`native-smoke` only) | No macOS unit or browser/E2E |
| `darwin-x64` | None | None | No Intel macOS coverage |
| `win32-x64` | None | `windows-latest` (`windows-risk`, `native-smoke` + JS consumers, `windows-product`) | No Windows browser/E2E |
| `win32-arm64` | None | None | No arm64 Windows coverage |
| Chromium | `chromium-1243` (OK) | `ubuntu-latest` (`playwright install --with-deps chromium`) | Covered; only browser in [playwright.config.ts](../../../../playwright.config.ts) |
| Firefox | `firefox-1543` missing | None | Deferred to `0.2.20` (`#8a`) |
| Safari / WebKit | `webkit-2359` missing; no macOS | None | Deferred to `0.2.20` (`#8a`) |
| Controlled perf host | Shared dev workstation | None (shared cloud VMs; not in CI) | [playwright.performance.config.ts](../../../../playwright.performance.config.ts) runs locally (`workers: 1`) |

## 4. Slice 9 Blockers & Proposals

| ID | Category | Finding & Impact | Proposed Slice 9 Decision | Effort | Risk (Included / Postponed) | Recommended Disposition |
| --- | --- | --- | --- | :---: | --- | --- |
| `P0-01` | **Blocker** (`website/` tooling & CI) | `website/` has no `package-lock.json`, no local `node_modules/`, and omits `@playwright/test` (silently borrowing root `node_modules/`), and `ci.yml` never builds or smoke-tests `website/`. Fork portability and CI regression protection are unverified. | Confirm Slice 20 (`P1-05`) cleanly owns adding `@playwright/test` + `website/package-lock.json`, and decide whether `verify:website` runs inside an existing job or as a new `ci.yml` job against `CLOSED_JOBS` (`15` jobs / `dev/release-policy.json`). | S | Low / High (unverified fork portability and CI regression protection) | `include` |
| `P0-02` | Proposal (Browser coverage) | Chromium is the only browser configured in `playwright.config.ts` and installed in CI; local cache lacks Playwright `1.63.0` Firefox (`1543`) and WebKit (`2359`), and no local macOS/Safari host exists. | Confirm Chromium-only coverage as accepted for `0.2.18` (Firefox/Safari `#8a` deferred to `0.2.20`) and log browser-matrix enablement for `0.2.20` prework. | XS | Low / Low (Firefox/Safari `#8a` already scoped to `0.2.20`) | `postpone` |
| `P0-03` | Proposal (Perf compute) | No dedicated controlled performance machine or self-hosted runner exists; `test:performance` is excluded from GitHub-hosted CI and runs on the shared local Linux workstation. | Confirm Slice 60 `npm run test:performance` runs locally under single-worker (`workers: 1`) quiet-host discipline and document host specs in `verification-summary.md`. | XS | Low / Medium (undocumented host variance in release evidence) | `include` |
| `P0-04` | Proposal (OS / arch matrix) | No CI or local coverage for `linux-arm64`, `darwin-x64`, `win32-arm64`, or macOS/Windows E2E; `macos-15` runs `native-smoke` only. | Confirm existing 3-OS matrix (`ubuntu-latest`, `macos-15`, `windows-latest`) remains sufficient for `0.2.18` with no new runner additions. | XS | Low / Low (existing 3-OS matrix covers `0.2.18` targets) | `postpone` |
| `P0-05` | Proposal (Branch sync) | Local `dev/0.2.18` (`2171306c`) is 6 commits ahead of `origin/dev/0.2.18` (`f9e918ee`), so remote CI has not run on `0.2.18` yet, and `plan.md:114` still cites 4 commits. | Push `dev/0.2.18` after Slice 10 baseline verification to exercise remote CI early; note updated commit count in Slice 9 synthesis. | XS | Low / Medium (delayed remote CI signal on `dev/0.2.18`) | `include` |
| `P0-06` | Proposal (Release refs) | `release/0.2.18` does not exist yet; `dev/release-policy.json`, `scripts/renderer-candidate-config.mjs`, `ci.yml`, `publish.yml`, and `slice-07` downstream scripts still reference `0.2.17`. | Keep `0.2.17` pins immutable until Slice 60; verify all 4 files plus `dev/releases/0.2.18/renderer-candidate.json` and `slice-07` script refs are tracked in Slice 60's promotion checklist. | XS | None / High (missed version ref blocks Slice 60 candidate) | `include` |
