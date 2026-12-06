# Coral 0.2.18 — Slice 60 Status: Release Hardening & Candidate Readiness

Status: **Awaiting HITL Publication Authorization (Phase 5 STOP Gate)** —
executed on `dev/0.2.18` and promoted to `release/0.2.18` against finalized
[Slice 60 Plan](../slice-60/plan.md) (Max-tier reviewed, `FIX-1` applied at
`a46a4f7e`).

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

## 2. Explicit Phase 5 STOP Gate (Not Yet Executed)

No release tag (`v0.2.18`), `main` merge, npm publish, GitHub Pages deploy,
GitHub Release creation, or `closure.md` authoring has been executed. Those
Phase 5–6 actions await explicit owner authorization after hosted exact-SHA CI
verification on `refs/heads/release/0.2.18`.
