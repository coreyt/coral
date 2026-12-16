# Coral 0.2.20 — Slice 70 Status: Release Hardening & Candidate Verification

Status: **Complete (Candidate Ready — Pre-HITL STOP Gate)** — executed on
branch `dev/0.2.20` in `/mnt/data/worktrees/dev-0.2.20` above `9e8d7f11`
([0.2.20 Release Plan](../plan.md),
[Verification Summary](../verification-summary.md)).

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
- **Full gate execution:** all observed pre-commit counts, skips (`2` skipped in
  `@coral-viz/diagram-editor` `test:run`; `3` sampled My Icons rounds skipped
  in `test:e2e:performance`), the post-commit clean-checkout
  `build:online && verify:online && clean:static` requirement, and
  `UNAVAILABLE / NOT RUN` cells are recorded in
  [Verification Summary](../verification-summary.md).
- **Protected `0 B` diffs confirmed:** `packages/render/src/symbols/*`,
  `website/package.json`, and `website/package-lock.json` all show `0 B` diff;
  `@coral-viz/browser` payload remains `825.5 KiB` IIFE / ESM (`<= 900 KiB`)
  with the exact `2` bundled WOFF2 faces.

## 3. Independent Candidate Audit & Pre-HITL Boundary

- **Pro-Tier Candidate Auditor (`5c691364-cba0-4981-b505-146227dd6f8f`):**
  returned **`Verdict: APPROVE`** after `FIX-1` updated
  [Verification Summary](../verification-summary.md) and this status record to
  separate pre-commit `online-delivery` passes (`15/15` + `1/1`) from the
  clean-checkout post-commit `build:online && verify:online && clean:static`
  gate (`0` blocking issues; `2` non-blocking `[Nit]` observations recorded).
- **Pre-HITL Lock:** `release/0.2.20`, `main`, `v0.2.20`, GitHub Actions
  workflows, npm/Pages/GitHub Release dispatch, and any external website fork
  remain untouched pending explicit owner HITL Release Authorization.
- **`0.2.21` Core Diagram Craft Revisit Boundary:** preserved in `dev/ROADMAP.md`,
  [0.2.20 Release Plan](../plan.md),
  [Slice 60 Status](slice-60.md), and
  [Verification Summary](../verification-summary.md).
