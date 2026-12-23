# Coral 0.2.23 Release Plan

Status: **Gate 1 approved (`2026-12-22`)**, executing on `dev/0.2.23` in
`/mnt/data/worktrees/dev-0.2.23` from published baseline `0.2.22` (`v0.2.22` /
`f068abd3`, `origin/main` at `9cfc8ffe`).

## Scope & Hard Guardrails

- **Notation count frozen at `13`** (no new diagram types); **6 published npm
  packages** unchanged (`@coral-viz/language`, `@coral-viz/render`,
  `@coral-viz/browser`, `@coral-viz/viz`, `@coral-viz/mcp-server`,
  `tree-sitter-coral`).
- **No new Coral markup syntax or `@coralVersion` edition**; frozen saved-source
  editions (`0.2.8`, `0.2.9`, `0.2.14`, `0.2.17`, `0.2.21`) keep `100%`
  backward compatibility and immutable SHA-256 catalog digests.
- **Browser payload budgets preserved:** `./iife <= 855 KiB`,
  `./iife-modern <= 816 KiB`, eager split ESM `<= 280 KiB`, `./viewer <= 15 KiB`,
  `<= 2` WOFF2 faces in `./iife`, `0` runtime fetches in IIFE, and **`0 B`**
  added by `coral serve`.
- **Usability check:** `dev/releases/0.2.22/usability/recording-sheets.md` has
  no executed sessions recorded yet; no session findings to fold in.

## Approved Gate 1 Decisions

1. **`coral serve` packaging (`#10`):** Self-contained server-rendered offline
   workbench inside `@coral-viz/render`'s CLI-only boundary (`0 B` browser
   impact, `0` new deps, `0` new packages).
2. **Editor autocomplete ergonomics:** Configurable hybrid — `Ctrl+Space` plus
   quiet contextual popup (`[`, `symbol:`, or `2+` chars at line start; `Escape`
   dismisses; no surprise `Enter` hijack) with a Preferences toggle to disable
   auto-open while keeping `Ctrl+Space`.
3. **`coral_generate` structured contract:** Optional structured `spec`
   (`{ nodes, edges, groups? }`) alongside tightened `description` heuristics
   (`100%` backward-compatible; `@coralVersion "0.2.21"` default + explicit
   `edition` overrides preserved).
4. **Editor deep link:** Hash `#coral=v1.<deflate-raw-base64url>` (`8 KiB`
   encoded cap, `64 KiB` streaming inflate cap, preserves OWASP rejection of
   `?source=`/`?dsl=`/`#dsl=`, respects `recoverySettled` arbitration).
5. **MCP Registry OIDC automation:** Dedicated
   `.github/workflows/mcp-registry.yml` using `mcp-publisher login github-oidc`,
   preserving `release.yml`'s `contents: write`-only isolation and registered in
   `scripts/workflow-policy.mjs`.

## Mod-10 Slice Plan (`Standard` profile + `Full` Slice 70)

| Slice | Scope | Commit Target |
| --- | --- | --- |
| **Slice 10** | Front-load `domutils`/`svgo` high audit resolution; add edition-aware `notationRegistry.getVocabulary` + `getNotationVocabulary` in `@coral-viz/render`; wire `notationSemantics.ts` catalog layer onto it. | Atomic commit 1 |
| **Slice 20** | Actionable "did you mean" hints for unknown relations, symbols/variants, and near-miss node types across parser, render, CLI, MCP, and editor (preserving open/generic types and frozen digests). | Atomic commit 2 |
| **Slice 30** | Notation-aware configurable hybrid editor autocomplete in `@coral-viz/viz` + `@coral-viz/diagram-editor` (with Preferences auto-open toggle) + unit & Chromium E2E tests. | Atomic commit 3 |
| **Slice 40** | Concise `coral` CLI polish (`render` format inference/short flags/`--direction` for `txt`), `coral guide <notation>`, `coral from-mermaid`, and `#coral=v1.` Mermaid-in -> Anemone-out editor deep link + `"Copy share link"`. | Atomic commit 4 |
| **Slice 50** | Local offline `coral serve` workbench (`#10`): loopback-only, `Host`/token CSRF guards, directory jail, in-process `@coral-viz/render` preview, SSE live reload, ETag `409 Conflict` save, local completions, strict CSP (`0` external requests), real-browser Playwright E2E. | Atomic commit 5 |
| **Slice 60** | `@coral-viz/mcp-server` hygiene (`anemone` default + compact/`outputPath`/`txt`, `coral_generate` structured `spec` + tightened heuristics, opt-in `repair` via `repairCoralDsl` keeping 7-tool inventory), `.github/workflows/mcp-registry.yml`, docs & `0.2.23` version alignment. | Atomic commit 6 |
| **Slice 70** | Pre-tag `almost-escape-hunt` probes (`taskset -c 0,1`), Windows path-safety audit (`globSync`, `path.relative`, `C:\...` drive-letter ordering), local `test:online-delivery:integration`, and full release qualification ahead of Gate 2. | Atomic commit 7 |
