# Coral 0.2.22 release closure

Closed on 2026-12-22 after publication and independent readback.

The immutable tag `v0.2.22` (`4a02f1a7478d11f676a90ec64118a652f86b4dff`)
resolves to product commit `f068abd3c6a1fb9769778d58fef00a0e2ab30aa5`.

## Published surfaces

- All six npm packages are published at `0.2.22` and verified via live
  `npm view`: `@coral-viz/language`, `@coral-viz/render`,
  `@coral-viz/browser`, `@coral-viz/viz`, `@coral-viz/mcp-server`, and
  `tree-sitter-coral`.
- Production Pages (`https://coreyt.github.io/coral/`) responds `HTTP/2 200`
  and `version.json` reports `"version":"0.2.22"` at
  `"commit":"f068abd3c6a1fb9769778d58fef00a0e2ab30aa5"`.
- The GitHub release (`v0.2.22`) is published (`draft: false`) and sealed
  (`immutable: true`), and its `release-evidence.json` asset matches the
  verified manifest digests.
- The official MCP Registry entry `io.github.coreyt/coral` is published at
  version `0.2.22` via `mcp-publisher 1.8.41` and verified live (`active`,
  `isLatest: true`) against `registry.modelcontextprotocol.io`.

## Evidence

| Gate | Result |
| --- | --- |
| Build, tests, lint, Markdown lint, docs, capability truth | Passed |
| API compatibility and language specification | Passed (`@graph-ir/core@0.2.5`, Language Spec `1.4.0`, `13` notations frozen) |
| Final exact-commit clean-checkout verifier (`build:online && verify:online`) | Passed at `f068abd3c6a1fb9769778d58fef00a0e2ab30aa5` (`1,125` API HTML pages) |
| Security & secret scan (`check:gitleaks`, `audit:dependencies`) | Passed (`0` leaks; `0` high/critical advisories) |
| Standalone `website/` post-publish `@coral-viz/render@^0.2.22` parity | Passed (`19` SVGs + Vite `8.3.7` build + 5-route MPA smoke) |
| Browser payload budgets (`R-061 AC-4` / Slice 30) | Passed (`./iife` `845.70 KiB <= 855 KiB`, `./iife-modern` `757.97 KiB <= 816 KiB`, `./viewer` `5.87 KiB <= 15 KiB`, eager ESM `249.78 KiB <= 280 KiB`; `2` WOFF2 faces in `./iife`) |
| Coverage floors (`unit` job, Linux) | Passed (`viz`: `87.87%` stmts, `81.99%` branch; `mcp-server`: `91.02%` stmts, `77.01%` branch; `diagram-editor`: `152/152` files, `87.65%` stmts, `80.92%` branch) |
| Full Chromium & cross-browser correctness | Passed (`336/336` Chromium + `10/10` Firefox/WebKit smoke) |
| Hosted final-candidate matrix (`21/21` jobs incl. `windows-product` & `final-candidate`) | Passed on `f068abd3c6a1fb9769778d58fef00a0e2ab30aa5` |
| npm, Pages, immutable GitHub release, and MCP Registry verification | Passed |

- [Final-candidate CI](https://github.com/coreyt/coral/actions/runs/50969493797)
- [npm publication](https://github.com/coreyt/coral/actions/runs/50982223732)
- [Pages promotion](https://github.com/coreyt/coral/actions/runs/50983484749)
- [GitHub release workflow](https://github.com/coreyt/coral/actions/runs/50983938444)
- [GitHub release](https://github.com/coreyt/coral/releases/tag/v0.2.22)

The candidate manifest SHA-256 is
`99994b22bbdbb63732b07bdbf002c0a359fe03e721c0339dca8e33e559fa8ea2`.
The release preflight SHA-256 is
`e97d68496592dfc9657656e8fb8d2e945fa4d82bce772042ce18ec90cd14ef81`.

Note: Prior final-candidate CI run `50956949942` on `4b64d3a0` caught API
inventory counts (`24`/`21`) in `scripts/online-delivery.integration.test.mjs`
and Windows drive-letter path ordering in
`packages/render/src/markdown/core.ts` (fixed in `4d288ad5`). Run `50961601869`
on `4d288ad5` passed `19/20` product jobs and caught Windows `globSync`
backslash path separators in `packages/browser/test/bundle.test.ts`; fixing
that and `packages/diagram-editor/test/starterPackIsolation.test.ts` in
`f068abd3` yielded a clean `21/21` pass on run `50969493797`.

## Completed scope

Slices 10 through 70D are complete: official composite Render GitHub Action
(`action.yml` + `action/runner.mjs`), `coral publish`, `coral diff`, and
`coral render --out` CLI commands, pure-XML (`saxes`) anchor-aligned SVG diff
engine (`@coral-viz/render/diff`), zero-extra-dependency Markdown/docs plugins
(`@coral-viz/render/remark`, `/vitepress`, `/astro`), public example layout
(`examples/repo-publishing/`) and internal dogfooding (`dev/diagrams/`,
`docs/figures/`), `@coral-viz/browser` payload attribution and lazy code
splitting (`./iife <= 855 KiB`, `./iife-modern <= 816 KiB`, `./viewer <= 15 KiB`,
eager ESM `<= 280 KiB`), shared mutation-kernel promotion design
(`dev/designs/shared-mutation-kernel.md`) and joint human+agent acceptance
fixtures, GraphIR `4.0.0` optional-`profile` hardening across
`@coral-viz/mcp-server` and `@coral-viz/render`, `@coralVersion "0.2.21"`
new-file scaffolding with single-line unpinned/under-pinned fix diagnostics,
uncoached human usability cohort kit (`dev/releases/0.2.22/usability/`),
pre-tag adversarial hardening (`almost-escape-hunt`), and upgraded foreign
diagram importers and deterministic editable `.coral` transpilers (Graphviz
DOT, PlantUML, Structurizr, and Mermaid v11.3+ / `architecture-beta`).
