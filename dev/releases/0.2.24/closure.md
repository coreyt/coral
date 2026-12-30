# Coral 0.2.24 release closure

Closed on 2026-12-30 after publication and independent readback.

The immutable tag `v0.2.24` (`8706dcf96af41e613ed12e16f3f9e7184b4660aa`)
resolves to product commit `66818d79c37a66916c8caee49f80c1c544ae1724`.

## Published surfaces

- All six npm packages are published at `0.2.24` via OIDC and verified via live
  `npm view`, clean-env `npx --yes --package=@coral-viz/render@0.2.24 -- coral
  guide architecture --edition 0.2.24 --json`, and clean-env `npx --yes
  --package=@coral-viz/mcp-server@0.2.24 -- coral-mcp` (`9` bounded tools over
  stdio): `@coral-viz/language`, `@coral-viz/render`, `@coral-viz/browser`,
  `@coral-viz/viz`, `@coral-viz/mcp-server`, and `tree-sitter-coral`.
- Production Pages (`https://coreyt.github.io/coral/` and `/coral/docs/`)
  responds `HTTP/2 200` and `version.json` reports `"version":"0.2.24"` at
  `"commit":"66818d79c37a66916c8caee49f80c1c544ae1724"`.
- The GitHub release (`v0.2.24`) is published (`draft: false`) and sealed
  (`immutable: true`), and its `release-evidence.json` asset matches the
  verified manifest digests.
- The official MCP Registry entry `io.github.coreyt/coral` is published at
  version `0.2.24` via GitHub Actions OIDC (`mcp-registry.yml`) and verified
  live (`active`, `isLatest: true`) against `registry.modelcontextprotocol.io`.

## Evidence

| Gate | Result |
| --- | --- |
| Build, tests, lint, Markdown lint, docs, capability truth | Passed (`9,824` unit tests across `471` test files; `0` lint/docs/MD issues) |
| API compatibility and language specification | Passed (`@graph-ir/core@0.2.5`, Language Spec `1.5.0`, additive edition `0.2.24`, `13` notations frozen, `0.2.8`–`0.2.21` digests untouched) |
| Final exact-commit clean-checkout verifier (`build:online && verify:online`) | Passed at `66818d79c37a66916c8caee49f80c1c544ae1724` (`1,298` HTML pages, `64,834` local links) |
| Security & secret scan (`check:gitleaks`, `audit:dependencies`) | Passed (`0` leaks; `0` high/critical advisories in root workspace and `website/`) |
| Standalone `website/` post-publish `@coral-viz/render@^0.2.24` parity | Passed (`19` SVGs + Vite `8.3.7` build + 5-route MPA smoke) |
| Browser payload budgets (`R-061 AC-4` / Slice 10 headroom recovery) | Passed (`./iife` `847.70 KiB <= 855 KiB`, `-3.06 KiB` vs `0.2.23`; `./iife-modern` `760.17 KiB <= 816 KiB`; `./viewer` `5.87 KiB <= 15 KiB`; eager ESM `252.02 KiB <= 280 KiB`; `2` WOFF2 faces in `./iife`; `0 B` from `didYouMean.js` and `@coral-viz/language/plan`) |
| Coverage floors (`unit` job, Linux) | Passed (`viz`: `88.33%` stmts, `90.60%` lines; `mcp-server`: `91.16%` stmts, `92.72%` lines; `diagram-editor`: `85.43%` stmts, `88.03%` lines) |
| Full Chromium & cross-browser correctness | Passed (`345/345` Chromium E2E + `10/10` cross-browser smoke) |
| Hosted final-candidate matrix (`21/21` jobs incl. `windows-product` & `final-candidate`) | Passed `21/21` on the first run at `66818d79c37a66916c8caee49f80c1c544ae1724` |
| npm, Pages, immutable GitHub release, and MCP Registry verification | Passed (four-for-four first-dispatch publication) |

- [Final-candidate CI](https://github.com/coreyt/coral/actions/runs/52793849892)
- [npm publication](https://github.com/coreyt/coral/actions/runs/52853078025)
- [Pages promotion](https://github.com/coreyt/coral/actions/runs/52854313504)
- [MCP Registry OIDC publication](https://github.com/coreyt/coral/actions/runs/52854340031)
- [GitHub release workflow](https://github.com/coreyt/coral/actions/runs/52854789440)
- [GitHub release](https://github.com/coreyt/coral/releases/tag/v0.2.24)

The candidate manifest SHA-256 is
`7805973080f33ec959c39feab890a3f325483c9d93a2a553ecc1e27cc69d8534`.
The release preflight SHA-256 is
`3987e727ffe54a656b08eed08a84438f3967fae25d49c75d4298ddcc74d42c27`.

## Completed scope

Slices 10 through 70 plus dual cross-model final review (`FIN-1`–`FIN-2`) are
complete: `@coral-viz/language/plan` shared mutation kernel (pure `coral-plan/1`
protocol, decoder, snapshot engine, semantic executor, byte-preserving source
splices, spatial solver, and structural diffing with `@graph-ir/core`-only DAG
and `0 B` browser impact) paired with `@coral-viz/render/plan-runtime` (lazy
ELK layout preview), pure source-in / source-out `coral_plan_snapshot` and
`coral_apply_plan` MCP tools (`7 -> 9` bounded tools, zero filesystem-mutation
tools, stale-revision `coral.plan.stale` rejection, and `T4-1`–`T4-5` + `T4-8`
human+agent merge parity), HITL-approved additive human-markup ergonomics
edition `@coralVersion "0.2.24"` (Language Spec `1.5.0`, concise node shorthand,
inferred-ID collision avoidance and derived-ID elision, anonymous
word-visibility and tight/omitted UML member visibility, unguarded `} else {`
in `uml-sequence`, new-file/CLI/generator defaults to `0.2.24` while keeping
unpinned `@diagram` on `0.2.8` and frozen `0.2.8`–`0.2.21` digests untouched,
plus zero-conflict `tree-sitter-coral` parity), `#9a` bidirectional
`Show in Diagram` / `Show in Source` navigation across `@coral-viz/viz` and
`@coral-viz/diagram-editor` (context menus, Inspector/Editor buttons, Command
Palette, `Alt+Shift+D`/`S`, overlay-safe reveal, and quiet-editing invariant),
`website/` `domutils@4.1.2` audit cleanup, `@coral-viz/browser` `./iife`
headroom reclamation (`850.76 KiB -> 847.70 KiB`), and pre-tag adversarial
defect hunting (`almost-escape-hunt`, [probe results](slice-70/probe-results.md)).
