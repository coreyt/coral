# Coral 0.2.20 release closure

Closed on 2026-12-16 (2026-12-17 UTC) after publication and independent
readback.

The immutable tag `v0.2.20` (`a0c653d625289f2e30c548d6f1d7c8617031f4b2`)
resolves to product commit `3403aeba96ee883a9f559d0d9a4e0815375e9795`.

## Published surfaces

- All six npm packages are published at `0.2.20` and verified via live
  `npm view`: `@coral-viz/language`, `@coral-viz/render`,
  `@coral-viz/browser`, `@coral-viz/viz`, `@coral-viz/mcp-server`, and
  `tree-sitter-coral`.
- Production Pages (`https://coreyt.github.io/coral/`) responds `HTTP/2 200`
  and `version.json` reports `"version":"0.2.20"` at
  `"commit":"3403aeba96ee883a9f559d0d9a4e0815375e9795"`.
- The GitHub release (`v0.2.20`) is published (`draft: false`) and sealed
  (`immutable: true`), and its `release-evidence.json` asset matches the
  verified manifest digests.

## Evidence

| Gate | Result |
| --- | --- |
| Build, tests, lint, Markdown lint, docs, capability truth | Passed |
| API compatibility and language specification | Passed (`@graph-ir/core@0.2.4`, `libavoided-js@0.1.3`) |
| Final exact-commit clean-checkout verifier (`build:online && verify:online`) | Passed at `3403aeba96ee883a9f559d0d9a4e0815375e9795` |
| Security & dependency audit (`GHSA-p4f5-76q4-ffq7`) | Cleared (`vite@8.3.7` / `vitepress` `vite@6.4.6`; `0` high / `0` critical) |
| Standalone `website/` post-publish `@coral-viz/render@^0.2.20` parity | Passed (`19/19` SVGs + fixtures + Vite `8.3.7` + 5-route smoke) |
| Browser schema and bundle budget (`R-061 AC-4`) | Passed (`825.5 KiB <= 900 KiB`; `2` WOFF2 faces) |
| Full Chromium correctness (`test:e2e`) & cross-browser `#8a` | Passed (`318/318` Chromium; `10/10` Firefox + WebKit) |
| Controlled performance budgets (`test:performance`) | Passed (`waypoint p95 = 28.40ms <= 45ms`; `3` sampled My Icons rounds skipped without `CORAL_ICON_SAMPLES_029`) |
| Hosted final-candidate matrix (`16` jobs / `20` cells + `final-candidate`) | Passed (`21/21` job entries on `3403aeba96ee883a9f559d0d9a4e0815375e9795`) |
| npm, Pages, and immutable GitHub release verification | Passed |

- [Final-candidate CI](https://github.com/coreyt/coral/actions/runs/49910692171)
- [npm publication](https://github.com/coreyt/coral/actions/runs/49946809287)
- [Pages promotion](https://github.com/coreyt/coral/actions/runs/49948759766)
- [GitHub release workflow](https://github.com/coreyt/coral/actions/runs/49949232345)
- [GitHub release](https://github.com/coreyt/coral/releases/tag/v0.2.20)

The candidate manifest SHA-256 is
`07f386d16779f2dd132eca1be1e9504f4c333b040a46d62c446275b0998177da`.
The release preflight SHA-256 is
`bb7bb9d2f843d84d093399a72e162bc6bbcbea58c8c033592d05aeb450b241d9`.

Note: Prior `publish.yml` run `49905353305` on `c15c1036` blocked
pre-publication in `verify` when `GHSA-p4f5-76q4-ffq7` (`vite`) was
disclosed; zero packages were mutated, `vite` was patched to `8.3.7` / `6.4.6`,
and fresh CI run `49910692171` verified `3403aeba96ee883a9f559d0d9a4e0815375e9795`.

## Completed scope and `0.2.21` revisit boundary

Slices 10 through 70 are complete: primary `.coral` Save with FS Access
write-back and Blob fallback, CLI `.coral.json` diagnostics, honest Mermaid
loss accounting, notation-scoped drag-and-drop Stencil Palette (`StencilDock`),
executable CLI-generated website previews & grounded copy, `<800px`
`NarrowReadOnlyView0220` + local Firefox/WebKit `#8a` coverage, Slice 50 core
diagram craft quick wins (`anemone` Parrotfish washes, `k8s` provider badges,
sequence theme parity, `renderText` `direction` support, 13-notation corpus),
and Slice 60 self-loop routing fixes (`spatial.ts` & `batchRouter0211.ts`),
with frozen catalogs (`0.2.8`–`0.2.17`, `0 B` diff on
`packages/render/src/symbols/*`) preserved.

Mandatory `0.2.21` Core Diagram Craft Revisit Boundary remains active in
`dev/ROADMAP.md` ahead of `0.2.22`: edition-gated `POLYLINE`/`SPLINES`
defaults, clipart-over-text structural refactors, `uml-state` compartments,
`validation.rules`, `enum` literal bodies, and Slice 60's non-blocking
single-edge unconstrained `free` `samePort` relocation follow-up.
