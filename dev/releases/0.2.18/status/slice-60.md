# Coral 0.2.18 — Slice 60 Status: Release Hardening & Candidate Readiness

Status: **Complete — Coral 0.2.18 Published & Closed** — executed on
`dev/0.2.18`, promoted to `release/0.2.18` and `main` at
`f14edd1f40a8267353264662cc739710c76dfb75`, published after explicit HITL
authorization, and independently read back.

## 1. Delivered Scope (Phases 1–4)

1. **Cross-Surface Hardening & Fixes (Phase 1 & Phase 3):**
   - Fixed `website/embed/mcp/index.html:282` (`12-example` -> `15-example`).
   - Fixed genuine 180-degree collinear hairpin reversal and endpoint-interior
     border-hug in
     [batchRouter0211.ts](../../../../packages/render/src/layout/batchRouter0211.ts)
     surfaced by `test:route-robustness` (`aiml-flat-19`, `lowfi` `DOWN`),
     bringing `test:route-robustness` to `205/205` with exact
     `LAYOUT_CORPUS_0211` parity (`95.0565` mean, `0/40` Tier-1 failures).
   - Stabilized VitePress prefetch settlement (`waitUntil: 'networkidle'`) in
     [online-delivery.integration.test.mjs](../../../../scripts/online-delivery.integration.test.mjs)
     (`1/1` pass).
2. **Atomic `0.2.17 -> 0.2.18` Candidate Bump (Phase 2):**
   - Bumped root `package.json`, all `7` workspace manifests, surgical
     `package-lock.json` (`+19/-19`, preserving hoisted `@types/node@24.13.4`,
     all `5` nested TS workspace `@types/node@24.13.5`, `@graph-ir/core@0.2.4`,
     and `libavoided-js@0.1.3`), runtime constants, `WELCOME_SEEN_KEY`, and
     `catalog.json` (`runtimeVersion: "0.2.18"`).
   - Created [renderer-candidate.json](../renderer-candidate.json) and synced
     `renderer-candidate-config.mjs`, `dev/release-policy.json`, `.github/`
     workflows/templates, release/CI tests, `website/` colophon & catalog sync
     (keeping `website/package.json` on `@coral-viz/render@^0.2.17`
     pre-publish), `CHANGELOG.md` (`## 0.2.18`), `6` package READMEs, public
     docs, `PLAN.md`, `CLAUDE.md`, `dev/ARCHITECTURE.md`, and `dev/ROADMAP.md`.
3. **Full Local Gate Suite & Temp-Sandbox Tarball Parity (Phase 3):**
   - All local gates recorded in
     [verification-summary.md](../verification-summary.md) passed, including
     temp-sandbox `website/scripts/generate-diagrams.mjs` against packed
     `0.2.18` tarballs (`19/19` SVGs + `generated-text-fixtures.js`
     byte-identical).

## 2. Phase 4–6 Hosted CI, Publication & Closure

- **Hosted Exact-SHA CI (`final_candidate=true`):**
  [Run 47729809861](https://github.com/coreyt/coral/actions/runs/47729809861)
  (`16/16` closed jobs, `20/20` required cells + `final-candidate`, after
  fixing collapsed `BottomPanel` resize in `AppView.tsx`, font-independent
  E2E assertion in `slice30-layout-overhaul.spec.ts`, My Icons E2E timeouts,
  and zero-`node_modules` loading in `scripts/candidate-artifacts.mjs`).
- **HITL Publication Authorization:** Explicit owner approval received
  (`2026-12-06`).
- **Publication Workflows (all pinned to `f14edd1f40a8267353264662cc739710c76dfb75`):**
  - `main` fast-forwarded to `f14edd1f40a8267353264662cc739710c76dfb75`.
  - `publish.yml`:
    [Run 47740111419](https://github.com/coreyt/coral/actions/runs/47740111419)
    — all 6 packages published & verified on npmjs.org.
  - `pages.yml`:
    [Run 47741136916](https://github.com/coreyt/coral/actions/runs/47741136916)
    — production Pages deployed and verified (`version: "0.2.18"`).
  - `release.yml`:
    [Run 47741486380](https://github.com/coreyt/coral/actions/runs/47741486380)
    — immutable annotated tag `v0.2.18` and GitHub Release published.
- **Closure Record:** [closure.md](../closure.md) &
  [verification-summary.md](../verification-summary.md).
