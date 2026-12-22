# Coral 0.2.22 Release Retrospective

Recorded on 2026-12-22 after closing immutable release `v0.2.22`
([closure record](closure.md), product commit `f068abd3`, closure commit
`f9659d09`).

## 1. By the numbers

- **Scope shipped:** All 6 planned `0.2.22` items (Slices 10–70D) plus both
  phases of the `chore/importers` upgrade (Lane A and Lane B `IMP-11`–`IMP-16`),
  keeping total notations frozen at `13` and frozen saved-source editions
  (`0.2.8`–`0.2.21`) bit-identical.
- **Diff size:** `169` files changed (`+26,550` / `-1,881` lines) in product
  commit `f068abd3` (plus `9` post-publish closure files in `f9659d09`).
- **Verification:** `9,607` unit tests across 6 workspaces, `336/336` Chromium
  E2E, `10/10` Firefox/WebKit smoke, `1,125` API doc pages, `0` gitleaks
  findings, `0` high/critical audit advisories, and `21/21` green hosted CI
  jobs on run `50969493797`.
- **Hosted CI attempts to green:** `3` `final_candidate=true` runs
  (`50956949942` -> `50961601869` -> `50969493797`).
- **Published surfaces:** All 4 live and verified (6 npm packages via OIDC,
  production GitHub Pages, immutable `v0.2.22` GitHub Release, and official
  MCP Registry `io.github.coreyt/coral@0.2.22`).

## 2. What went well

- **Mod-10 slice decomposition with independent adversarial reviews:** Caught
  real security and correctness issues before merge — `@coral-viz/render`
  `"sideEffects"` declarations for `parrotfish.js`/`cli.js`, nested ShadowRoot
  XSS/CSS hardening in `./viewer`, `@vue/compiler-sfc` compatibility in
  VitePress (`<img data-uri>` + `v-pre`), and `action/runner.mjs` hardening
  (semver validation, `--ignore-scripts`, git `--end-of-options`, CSPRNG
  `GITHUB_OUTPUT` delimiters, and same-origin pagination).
- **Pre-tag real-artifact defect hunting (`almost-escape-hunt`):** Probes
  `P1`–`P4` ([probe results](slice-70/probe-results.md)) under `taskset -c 0,1`
  against built `dist/` artifacts caught and fixed `3` real defects unit tests
  missed: `D1` mixed-case ```` ```Coral ```` VitePress fence skip, `D2`
  incomplete anchor-diff overlay element/attribute sanitizer, and `D3`
  duplicate DOM IDs across multi-diagram VitePress base64 SVGs.
- **Planned pause point for two-phase `chore/importers` integration:** Pausing
  after Slice 70B let Lane A and Lane B (`IMP-11`–`IMP-16`) fast-forward
  cleanly, while Slice 70D re-verification caught cross-surface ripples
  (`scripts/coral-corpus-registry.json`, CLI `block-beta` fallback tests, and
  strict Playwright selectors).
- **Browser payload budgeting beat targets:** Retired the `900 KiB` exemption
  down to `./iife` `845.70 KiB <= 855 KiB`, beat the `816 KiB` baseline with
  slim `./iife-modern` (`757.97 KiB`), split eager ESM to `249.78 KiB <= 280
  KiB`, and shipped `./viewer` at `5.87 KiB <= 15 KiB`.
- **Immutable release automation (`publish.yml` -> `pages.yml` ->
  `release.yml`):** Ran green on the first dispatch once CI passed, preserving
  exact-SHA provenance and immutable sealing.
- **Proactive sibling-file audit on Windows fix:** Auditing remaining test
  suites after `bundle.test.ts` failed on Windows caught the identical
  `globSync` backslash bug in
  `packages/diagram-editor/test/starterPackIsolation.test.ts`, preventing a 4th
  CI round-trip.

## 3. What hurt and root causes

- **Three hosted CI cycles (~1.5 hours wall-clock) from Linux blind spots and
  one skipped local integration test:**
  - Run `50956949942` failed in `online-delivery` because new public subpath
    exports raised TypeDoc API inventory counts (`18` -> `24` entries / `21`
    modules) in `scripts/online-delivery.integration.test.mjs`, which had been
    deferred locally in Slice 70D.
  - Run `50956949942` also failed in `windows-product` because `C:\...` paths
    hit the URL scheme regex before the absolute-path check in
    `packages/render/src/markdown/core.ts`.
  - Run `50961601869` failed in `windows-product` because `node:fs`
    `globSync()` returns `\` separators on Windows in
    `packages/browser/test/bundle.test.ts`. Because `windows-product` runs in
    Stage 2 (~17.5 min), each Windows-only surprise costs ~25–30 minutes.
- **Short-lived `mcp-publisher` device-login token expiry:** Waiting for manual
  command approval between `mcp-publisher login github` and
  `mcp-publisher publish` expired the token and required a second login.
- **Monolithic pre-rebase feature commit (`133` files):** Batching Slices
  10–70B into one commit reduced `git bisect` and blame granularity relative to
  per-slice commits.
- **Sandbox boundary friction:** Worktree `.git` metadata under the primary
  repo required unsandboxed escalation for git writes, and offline sandboxing
  prevented local execution of `smoke:consumer`, `smoke:native`, and
  `verify-packed-language.mjs`.

## 4. Action items carried into 0.2.23

1. **Run `test:online-delivery:integration` locally before pushing
   `release/<version>`:** Runs offline against `build/site` and catches API
   inventory or delivery regressions in ~2 minutes instead of a full CI cycle.
2. **Add a Windows path-safety check to Slice 70 (`almost-escape-hunt`):**
   Audit new `globSync(`, `path.relative(`, and URL-scheme regexes across
   `packages/` and `scripts/` for `.replaceAll('\\', '/')` normalization and
   `C:\...` drive-letter ordering before pushing `release/<version>`.
3. **Commit at every green slice boundary (`Slice 10`, `Slice 20`, …):** Keep
   one atomic commit per verified slice rather than batching multiple slices.
4. **Automate MCP Registry publication via GitHub Actions OIDC:** Evaluate
   `mcp-publisher login github-oidc` inside `release.yml` (or a dedicated
   `mcp-registry.yml` workflow) to eliminate manual device-code logins and
   token-expiry races.
5. **Run the `0.2.22` uncoached usability cohort (`V1`/`V2`/`V4`) before
   locking `0.2.23` CLI/MCP ergonomics:** Execute `3–5` sessions with the
   [usability kit](usability/README.md) so real user friction directly shapes
   the short `coral` CLI, "did you mean" hints, and `coral_notation_guide`.
