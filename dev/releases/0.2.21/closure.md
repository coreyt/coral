# Coral 0.2.21 release closure

Closed on 2026-12-21 after publication and independent readback.

The immutable tag `v0.2.21` (`51bb93c71b1cdf21a30f4b2dfb48a99c6e588f19`)
resolves to product commit `5c22a7258db006d7e230c08a4a1d8b92c1c0ebeb`.

## Published surfaces

- All six npm packages are published at `0.2.21` and verified via live
  `npm view`: `@coral-viz/language`, `@coral-viz/render`,
  `@coral-viz/browser`, `@coral-viz/viz`, `@coral-viz/mcp-server`, and
  `tree-sitter-coral`.
- Production Pages (`https://coreyt.github.io/coral/`) responds `HTTP/2 200`
  and `version.json` reports `"version":"0.2.21"` at
  `"commit":"5c22a7258db006d7e230c08a4a1d8b92c1c0ebeb"`.
- The GitHub release (`v0.2.21`) is published (`draft: false`) and sealed
  (`immutable: true`), and its `release-evidence.json` asset matches the
  verified manifest digests.
- The official MCP Registry entry `io.github.coreyt/coral` is published at
  version `0.2.21` via `mcp-publisher 1.8.41` and verified live against
  `registry.modelcontextprotocol.io`.

## Evidence

| Gate | Result |
| --- | --- |
| Build, tests, lint, Markdown lint, docs, capability truth | Passed |
| API compatibility and language specification | Passed (`@graph-ir/core@0.2.5`, Language Spec `1.4.0`) |
| Final exact-commit clean-checkout verifier (`build:online && verify:online`) | Passed at `5c22a7258db006d7e230c08a4a1d8b92c1c0ebeb` |
| Security & secret scan (`check:gitleaks`) | Passed (`0` leaks across `48.87 MB`) |
| Standalone `website/` post-publish `@coral-viz/render@^0.2.21` parity | Passed (`19` SVGs + Vite build + 5-route smoke) |
| Browser schema and bundle budget (`R-061 AC-4`) | Passed (`844.42 KiB <= 900 KiB`; `2` WOFF2 faces) |
| Coverage floors (`unit` job, Linux) | Passed (`mcp-server`: `90.89%` stmts, `76.47%` branch, `86.14%` funcs, `92.84%` lines; `diagram-editor`: `151/151` files) |
| Full Chromium correctness (`e2e` job) | Passed (`311/311` Chromium) |
| Controlled performance budgets (`test:performance`) | Passed (solo run; `3` sampled My Icons rounds skipped without `CORAL_ICON_SAMPLES_029`) |
| Hosted final-candidate matrix (`21/21` jobs incl. `final-candidate`) | Passed on `5c22a7258db006d7e230c08a4a1d8b92c1c0ebeb` |
| npm, Pages, immutable GitHub release, and MCP Registry verification | Passed |

- [Final-candidate CI](https://github.com/coreyt/coral/actions/runs/50823714101)
- [npm publication](https://github.com/coreyt/coral/actions/runs/50833538033)
- [Pages promotion](https://github.com/coreyt/coral/actions/runs/50836037535)
- [GitHub release workflow](https://github.com/coreyt/coral/actions/runs/50836701983)
- [GitHub release](https://github.com/coreyt/coral/releases/tag/v0.2.21)

The candidate manifest SHA-256 is
`ed3701603cde4c046ffb5022a7ec6d5b67a969de88a2e2b40671f440aac60e34`.
The release preflight SHA-256 is
`94c684b8ff9bddb8db0c083cc9cf81345275cee45a45f6bf1e2320fefc99b6d4`.

Note: Prior final-candidate CI run `50813401305` on `bd28da51` failed in
`unit` (`@coral-viz/mcp-server` coverage floors) and `e2e` (deferred
`[data-coral-scene-edge-labels]` selectors in `acceptance028-surface-matrix`
and `editor.spec.ts`). Fixing those tests also caught and fixed invalid
`infrastructure` relation mappings (`http`/`event` to `sync`/`async`) in
`packages/mcp-server/src/tools/generate.ts`, and fresh CI run `50823714101`
verified `5c22a7258db006d7e230c08a4a1d8b92c1c0ebeb` (`21/21` jobs green).

## Completed scope

Slices 10 through 90 are complete: published `@graph-ir/core@0.2.5` adoption,
Track 1 anti-forking backbone and visual craft (digest isolation, unified
symbol/container/relation resolution, live-canvas `<defs>` and Anemone parity,
4-layer paint order with deferred edge labels, WCAG fixes, duotone glyphs,
declarative `layoutPolicies`, `POLYLINE`/`SPLINES` routing, 12-notation
corpora, `textRenderer` parity, `repairCoralDsl`, `SPEC.md` `1.4.0` and
`tree-sitter-coral` sync), Track 2 additive `@coralVersion "0.2.21"` edition
(`provider: "k8s"`, UML `enum` literals/modifiers/generics, `uml-state@1.2.0`
behaviors/pseudostates/regions, `lost`/`found` sequence dots, optional ERD
column comments, clipart-to-card modernization, `validation.rules` and strict
Crow's Foot conformance), MCP Registry metadata (`io.github.coreyt/coral`),
container `contentBoundary028` padding and caption-overlap escalation fixes,
and `coral_generate` `infrastructure` relation mapping remediation.
