# Coral 0.2.20 — Slice 70 Status: Release Hardening & Candidate Closure

Status: **Complete — Coral 0.2.20 Published & Closed** — executed on branch
`dev/0.2.20`, promoted to `release/0.2.20` and `main` at
`3403aeba96ee883a9f559d0d9a4e0815375e9795`, published after explicit HITL
authorization, verified post-publish in `website/` (`@coral-viz/render@^0.2.20`),
and closed in [closure.md](../closure.md) &
[Verification Summary](../verification-summary.md).

## 1. Delivered Slice 70 Scope

1. **Atomic `0.2.18 -> 0.2.20` Release Candidate Bump:**
   - Bumped root `package.json`, all `7` workspace `package.json` manifests,
     and surgical workspace entries in `package-lock.json` (preserving
     `@graph-ir/core@0.2.4`, `libavoided-js@0.1.3`, and `@types/node`
     `24.13.5` pins).
   - Bumped runtime constants in `packages/browser/src/version.ts`,
     `packages/render/src/cliMain.ts`, `packages/mcp-server/src/server.ts`,
     `packages/diagram-editor/src/guidanceContent.ts`,
     `packages/diagram-editor/src/useEditorController.ts`,
     `packages/diagram-editor/src/exampleCatalog.mjs`, and
     `packages/diagram-editor/src/example-sources/catalog.json`
     (`runtimeVersion: "0.2.20"`).
   - Created [renderer-candidate.json](../renderer-candidate.json) with
     `"publicationAuthorized": false`, updated `dev/release-policy.json`,
     `.github/ISSUE_TEMPLATE/bug_report.yml`, `.github/workflows/ci.yml`
     (keeping the closed 16-job inventory intact),
     `.github/workflows/publish.yml`, release/CI policy tests, and
     `bundle.test.ts`.
   - Updated `CHANGELOG.md` (exact `## 0.2.20` heading verified via
     `node scripts/release-notes.mjs 0.2.20`), `README.md`, `CLAUDE.md`,
     `PLAN.md`, `dev/README.md`, `dev/ARCHITECTURE.md`, `dev/ROADMAP.md`,
     all `6` package READMEs, active `docs/` references, `website/` colophons,
     and `website/tests/home.spec.mjs` while holding `website/package.json`
     (`"@coral-viz/render": "^0.2.17"`) and `website/package-lock.json` at
     `0 B` diff pre-publish (`ETARGET` guard).
2. **Test & Verification Harness Alignment (`4` Surgical Fixes):**
   - [example-catalog-browser.mjs](../../../../scripts/example-catalog-browser.mjs):
     aligned `verifyHappyPath` and `verifyUserSymbolCopy` with Slice 20
     primary `.coral` `Control+s` download behavior and `More actions` ->
     `Save Workspace (.coral.json)` workspace export, plus `.coral` &
     `.coral.json` reopen verification.
   - [my-icons-starter-packs029.spec.ts](../../../../e2e/my-icons-starter-packs029.spec.ts)
     (`lines 79, 86, 128, 149, 163`) and
     [user-symbol-interchange029.spec.ts](../../../../e2e/user-symbol-interchange029.spec.ts)
     (`lines 23, 37, 67`): scoped `[data-coral-artwork="..."] use` assertions
     to `.react-flow__node` so the open-by-default Slice 30 `StencilDock`
     thumbnail `<use>` element is not double-counted as a second canvas node.
   - [acceptance028-source-owned.spec.ts](../../../../e2e/acceptance028-source-owned.spec.ts)
     (`lines 433-442`): settled editor state and retried `midPoint()` /
     `dblclick` until the connector label textbox appears under 4-worker load.

## 2. Final Verification Highlights

- **Packed-tarball website parity (`/tmp/coral-0220-pack-verify`, cleaned):**
  installing packed `0.2.20` tarballs into an isolated copy of `website/`
  passed `node scripts/generate-diagrams.mjs --check` without
  `CORAL_CLI_PATH` across `19/19` SVGs + generated text and Mermaid fixtures.
- **Full gate execution:** all observed local counts, skips (`2` skipped in
  `@coral-viz/diagram-editor` `test:run`; `3` sampled My Icons rounds skipped
  in `test:e2e:performance`), the clean-checkout
  `build:online && verify:online && clean:static` pass on
  `3403aeba96ee883a9f559d0d9a4e0815375e9795`, hosted evidence, and
  `UNAVAILABLE / NOT RUN` cells are recorded in
  [Verification Summary](../verification-summary.md).
- **Protected `0 B` diffs confirmed:** `packages/render/src/symbols/*` shows
  `0 B` diff; `@coral-viz/browser` payload remains `825.5 KiB` IIFE / ESM
  (`<= 900 KiB`) with the exact `2` bundled WOFF2 faces. Post-publish,
  `website/package.json` bumped `@coral-viz/render` to `^0.2.20` and passed
  `generate-diagrams.mjs --check`, `verify:website`, and `test:release-version`
  against live npm packages.

## 3. Independent Audit, Hosted CI & Publication Closure

- **Pro-Tier Candidate Auditor (`5c691364-cba0-4981-b505-146227dd6f8f`):**
  returned **`Verdict: APPROVE`** after `FIX-1` updated
  [Verification Summary](../verification-summary.md) and this status record (`0`
  blocking issues; `2` non-blocking `[Nit]` observations recorded).
- **HITL Authorization & `GHSA-p4f5-76q4-ffq7` Remediation:** owner granted
  explicit HITL Release Authorization (`2026-12-16`, `c15c1036`). Initial
  `publish.yml` run
  [49905353305](https://github.com/coreyt/coral/actions/runs/49905353305)
  blocked cleanly in `verify` when critical `vite` advisory
  `GHSA-p4f5-76q4-ffq7` appeared (`0` npm mutations); bumped `vite` to
  `8.3.7` / `6.4.6` at `3403aeba96ee883a9f559d0d9a4e0815375e9795` (`0` high /
  `0` critical).
- **Hosted CI & Publication Workflows (`3403aeba96ee883a9f559d0d9a4e0815375e9795`):**
  - Final-Candidate CI (`16` jobs / `20` cells + aggregate):
    [Run 49910692171](https://github.com/coreyt/coral/actions/runs/49910692171)
  - npm Publication (`6` packages + SLSA provenance + live `npm view`):
    [Run 49946809287](https://github.com/coreyt/coral/actions/runs/49946809287)
  - Pages Promotion (`https://coreyt.github.io/coral/`, `HTTP/2 200`):
    [Run 49948759766](https://github.com/coreyt/coral/actions/runs/49948759766)
  - Immutable GitHub Release (`v0.2.20`, `immutable: true`):
    [Run 49949232345](https://github.com/coreyt/coral/actions/runs/49949232345)
    / [v0.2.20](https://github.com/coreyt/coral/releases/tag/v0.2.20)
- **Closure & `0.2.21` Revisit Boundary:** sealed in
  [closure.md](../closure.md); mandatory `0.2.21` Core Diagram Craft Revisit
  Boundary remains active in `dev/ROADMAP.md`,
  [0.2.20 Release Plan](../plan.md),
  [Slice 60 Status](slice-60.md), and
  [Verification Summary](../verification-summary.md).
