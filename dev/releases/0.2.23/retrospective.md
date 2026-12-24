# Coral 0.2.23 Release Retrospective

Recorded on 2026-12-24 after closing immutable release `v0.2.23`
([closure record](closure.md), product commit `d75ef026`, tag SHA `ccef2a86`).

## 1. By the numbers

- **Scope shipped:** All 5 planned `0.2.23` items (Slices 10–70 plus dual
  cross-model `FIN-1`–`FIN-2` hardening), keeping total notations frozen at
  `13`, published npm packages at `6`, and frozen saved-source editions
  (`0.2.8`–`0.2.21`) bit-identical.
- **Diff size:** `140` files changed (`+14,321` / `-594` lines) across `12`
  atomic commits from `9cfc8ffe` to `d75ef026`.
- **Verification:** `9,746` passing unit tests across `462` test files in 6
  workspaces, `318/318` Chromium E2E, `25/25` cross-browser smoke, `0`
  gitleaks findings, `0` high/critical audit advisories at candidate CI, and
  `21/21` green hosted CI jobs on run `51424935981`.
- **Hosted CI attempts to green:** `3` `final_candidate=true` runs
  (`51415591930` -> `51419766502` -> `51424935981`).
- **Published surfaces:** All 4 live and verified on the first workflow
  dispatch (6 npm packages via OIDC, production GitHub Pages, immutable
  `v0.2.23` GitHub Release, and automated GitHub OIDC MCP Registry
  `io.github.coreyt/coral@0.2.23`).

## 2. What went well

- **All five `0.2.22` retrospective carry-forwards paid off immediately:**
  - Per-slice atomic commits (`Slice 10` through `Slice 70`, `FIN-1`, Gate 2)
    kept `git log`, reviews, and bisect boundaries crisp.
  - Local `test:online-delivery:integration` caught API inventory updates
    before pushing `release/0.2.23` (`0` `online-delivery` CI failures).
  - The Slice 70 Windows path-safety audit (`P1`–`P5`,
    [probe results](slice-70/probe-results.md)) caught and fixed `4` real
    cross-platform defects (`D1` NTFS ADS & trailing dot/space segments, `D2`
    macOS `/var` -> `/private/var` symlinked `tmpdir()`, `D3` Windows junction
    symlink test, `D4` Windows reserved device names `CON`/`NUL`/`COM1` and
    short-write loop) before touching hosted CI (`macos-15` native smoke and
    path checks passed on the first run!).
  - Dedicated `.github/workflows/mcp-registry.yml` using `mcp-publisher
    login github-oidc` published `io.github.coreyt/coral@0.2.23` in `25 s` on
    the first try with zero manual device-code logins or expiry races.
- **Dual independent cross-model final review (`FIN-1` -> `FIN-2`):** Two
  independent full-release reviewers caught `10` subtle issues before tagging
  (including `action.yml`/`action/runner.mjs` `0.2.23` pin drift, `coral serve`
  canonical `realPath` lock and truncate-after-write semantics, SSE auth token
  enforcement, `.ascii` `--out` format inference, `RenderTextOptions.direction`
  wiring, and `uml-sequence` spec relations/groups), and added a permanent
  `release-version.test.mjs` guard preventing `action/` version drift in future
  releases.
- **Zero-regression browser budgets:** Shipping `coral serve` in
  `@coral-viz/render` added `0 B` to `@coral-viz/browser` (`./iife` `850.76 KiB
  <= 855 KiB`, `./iife-modern` `763.26 KiB <= 816 KiB`, `./viewer` `5.87 KiB <=
  15 KiB`, eager ESM `255.40 KiB <= 280 KiB`).
- **Four-for-four first-dispatch publication:** `publish.yml` (`51455814621`),
  `pages.yml` (`51468227833`), `mcp-registry.yml` (`51468275144`), and
  `release.yml` (`51645464257`) all succeeded on the first attempt.

## 3. What hurt and root causes

- **Two avoidable hosted CI round-trips before `51424935981`:**
  - Run `51415591930` failed `contracts`/`windows-risk` because three embedded
    Coral test snippets added in `packages/diagram-editor/test/parsers.test.ts`
    (Slice 20) were not registered in `scripts/coral-corpus-registry.json`.
    Local qualification ran `verify` and `test:online-delivery:integration` but
    omitted `npm run test:coral-corpus` (`ci:contracts`).
  - Run `51419766502` passed `19/20` jobs and failed only `windows-product` on
    a single test (`cliServe.test.ts` `413` `> 2 MiB` body cap) because
    `res.once('finish', () => sock.destroy())` triggers an immediate TCP `RST`
    on Windows Winsock before the HTTP client drains the `413` response headers
    when a large body is still in flight.
- **Browser `./iife` headroom is down to `4.24 KiB` (`850.76 / 855 KiB`):**
  Adding vocabulary hint metadata inside shared parser/render code grew `./iife`
  by `+5.06 KiB` from `0.2.22`'s `845.70 KiB`. Future releases touching
  `@coral-viz/language` or `@coral-viz/render` must watch `./iife` closely or
  keep hint tables lazy/tree-shakeable for browser bundles.
- **Post-publication npm advisory drift:** `audit:dependencies` passed with `0`
  high/critical advisories during candidate CI, while `release.yml`'s
  non-blocking post-publication registry audit noted `2` newly reported high
  advisories in transitive dependencies (`website/` `npm install` reflected
  the same). Refreshing lockfile overrides early in `0.2.24` Slice 10 will keep
  `audit:dependencies` clean.
- **Uncoached usability cohort still pending:** `dev/releases/0.2.22/usability/`
  had no recorded `V1`/`V2`/`V4` sessions yet when `0.2.23` shipped; running
  `3–5` uncoached sessions remains important before locking `0.2.24` human-markup
  ergonomics.

## 4. Action items carried into 0.2.24

1. **Run `npm run ci:source` and `npm run test:coral-corpus` locally before
   pushing `release/<version>`:** Catches unregistered embedded Coral fixtures
   and contract drift in seconds instead of a hosted CI cycle.
2. **Audit Node HTTP server error teardown for Windows Winsock safety:** When
   rejecting large/invalid requests (such as `413`), prefer graceful
   `sock.end()` with an unref'd `destroy()` fallback over immediate
   `sock.destroy()` so Windows clients reliably receive the HTTP status before
   socket close.
3. **Track `@coral-viz/browser` `./iife` headroom (`4.24 KiB` remaining):**
   Measure `./iife` delta on every slice touching `@coral-viz/language` or
   `@coral-viz/render`, and keep `0.2.24` `coral-plan/1` mutation-kernel code
   tree-shaken out of `./iife` / `./iife-modern` bundles.
4. **Refresh transitive audit overrides in `0.2.24` Slice 10:** Inspect and
   clear the `2` high advisories flagged in `release.yml`'s post-publication
   audit note right at the start of `0.2.24`.
5. **Run `3–5` uncoached `V1`/`V2`/`V4` sessions before freezing `0.2.24`
   human-markup syntax:** Use the [usability kit](../0.2.22/usability/README.md)
   so real human authoring friction informs `0.2.24`'s additive human-markup
   ergonomics edition.
