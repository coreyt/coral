# Coral 0.2.23 release closure

Closed on 2026-12-24 after publication and independent readback.

The immutable tag `v0.2.23` (`ccef2a867946ba9e0bb6114189fe8f8b8275a6a9`)
resolves to product commit `d75ef0262379491d495f63dd10c980c203041cac`.

## Published surfaces

- All six npm packages are published at `0.2.23` via OIDC and verified via live
  `npm view` plus clean `npx --yes --package=@coral-viz/render@0.2.23 -- coral
  guide architecture`: `@coral-viz/language`, `@coral-viz/render`,
  `@coral-viz/browser`, `@coral-viz/viz`, `@coral-viz/mcp-server`, and
  `tree-sitter-coral`.
- Production Pages (`https://coreyt.github.io/coral/`) responds `HTTP/2 200`
  and `version.json` reports `"version":"0.2.23"` at
  `"commit":"d75ef0262379491d495f63dd10c980c203041cac"`.
- The GitHub release (`v0.2.23`) is published (`draft: false`) and sealed
  (`immutable: true`), and its `release-evidence.json` asset matches the
  verified manifest digests.
- The official MCP Registry entry `io.github.coreyt/coral` is published at
  version `0.2.23` via GitHub Actions OIDC (`mcp-registry.yml` with pinned
  `mcp-publisher v1.8.41`) and verified live (`active`, `isLatest: true`)
  against `registry.modelcontextprotocol.io`.

## Evidence

| Gate | Result |
| --- | --- |
| Build, tests, lint, Markdown lint, docs, capability truth | Passed (`9,746` unit tests across `462` test files) |
| API compatibility and language specification | Passed (`@graph-ir/core@0.2.5`, Language Spec `1.4.0`, `13` notations frozen, `0.2.8`–`0.2.21` digests untouched) |
| Final exact-commit clean-checkout verifier (`build:online && verify:online`) | Passed at `d75ef0262379491d495f63dd10c980c203041cac` |
| Security & secret scan (`check:gitleaks`, `audit:dependencies`) | Passed (`0` leaks; `0` high/critical advisories at candidate CI) |
| Standalone `website/` post-publish `@coral-viz/render@^0.2.23` parity | Passed (`19` SVGs + Vite `8.3.7` build + 5-route MPA smoke) |
| Browser payload budgets (`R-061 AC-4` / Slice 30) | Passed (`./iife` `850.76 KiB <= 855 KiB`, `./iife-modern` `763.26 KiB <= 816 KiB`, `./viewer` `5.87 KiB <= 15 KiB`, eager ESM `255.40 KiB <= 280 KiB`; `2` WOFF2 faces in `./iife`, `0 B` added by `coral serve`) |
| Coverage floors (`unit` job, Linux) | Passed (`viz`: `88.24%` stmts, `82.45%` branch; `mcp-server`: `90.98%` stmts, `77.61%` branch; `diagram-editor`: `153/153` files, `87.49%` stmts, `80.82%` branch) |
| Full Chromium & cross-browser correctness | Passed (`318/318` Chromium E2E + `25/25` cross-browser smoke) |
| Hosted final-candidate matrix (`21/21` jobs incl. `windows-product` & `final-candidate`) | Passed on `d75ef0262379491d495f63dd10c980c203041cac` |
| npm, Pages, immutable GitHub release, and MCP Registry verification | Passed |

- [Final-candidate CI](https://github.com/coreyt/coral/actions/runs/51424935981)
- [npm publication](https://github.com/coreyt/coral/actions/runs/51455814621)
- [Pages promotion](https://github.com/coreyt/coral/actions/runs/51468227833)
- [GitHub release workflow](https://github.com/coreyt/coral/actions/runs/51645464257)
- [MCP Registry OIDC publication](https://github.com/coreyt/coral/actions/runs/51468275144)
- [GitHub release](https://github.com/coreyt/coral/releases/tag/v0.2.23)

The candidate manifest SHA-256 is
`34c6cd9bddf2b14612f50b6984b140041443fc78f27175af713e9f89ea5daab0`.
The release preflight SHA-256 is
`100d1e42c8c9109b34e3f7ebdbe1aa5b63d2d8bf45bc9d65639a2acad0789255`.

Note: Prior final-candidate CI run `51415591930` on `98f92c12` caught three
newly added Slice 20 embedded Coral fixtures in
`packages/diagram-editor/test/parsers.test.ts` that were unregistered in
`scripts/coral-corpus-registry.json` (fixed in `45c5a369`). Run `51419766502`
on `45c5a369` passed `19/20` product jobs and caught a Windows Winsock TCP
`ECONNRESET` during the `413` `> 2 MiB` body-limit test in
`packages/render/test/cliServe.test.ts`; replacing immediate `sock.destroy()`
with graceful `sock.end()` plus a `500 ms` unref'd `destroy()` fallback in
`d75ef026` yielded a clean `21/21` pass on run `51424935981`.

## Completed scope

Slices 10 through 70 plus dual cross-model final review (`FIN-1`–`FIN-2`) are
complete: edition-aware `notationRegistry.getVocabulary` /
`getNotationVocabulary` API, actionable `"Did you mean"` diagnostics across
`@coral-viz/language`, `@coral-viz/render`, CLI, `@coral-viz/mcp-server`, and
editor, configurable hybrid notation-aware editor autocomplete (`Ctrl+Space`
plus quiet contextual popup with Preferences toggle), concise `coral` CLI
polish (`-f`/`-s`/`-t`/`-d`/`-o`, `--out` format inference, `coral guide
<notation>`, `coral from-mermaid`), `#coral=v1.` deflate-raw base64url editor
deep links (`8 KiB` encoded / `64 KiB` streaming-inflate caps) and `"Copy share
link"`, local offline `coral serve` workbench (`#10`, loopback-only with Host
and per-session CSRF token guards, canonical path jail, SSE live reload, ETag
`409 Conflict` safe save, strict CSP with `0` external requests, and `0 B`
browser bundle impact), `@coral-viz/mcp-server` hygiene (`anemone` default +
`compact`/`outputPath`/`txt`, structured `spec` + tightened `description` on
`coral_generate`, opt-in `repairCoralDsl`), dedicated GitHub Actions OIDC MCP
Registry automation (`.github/workflows/mcp-registry.yml` +
`scripts/mcp-registry.mjs`), and pre-tag adversarial defect hunting
(`almost-escape-hunt`, [probe results](slice-70/probe-results.md)).
