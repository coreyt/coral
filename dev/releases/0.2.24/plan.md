# Coral 0.2.24 Release Plan

Status: **Gate 1 & HITL Source-Notation approved (`2026-12-29`)**, executing on
`dev/0.2.24` in `/mnt/data/worktrees/dev-0.2.24` from published baseline
`0.2.23` (`v0.2.23` / `d75ef026`, `origin/main` at `ffc4279a`).

## Scope & Hard Guardrails

- **Notation count frozen at `13`** (no new diagram types); **6 published npm
  packages** unchanged (`@coral-viz/language`, `@coral-viz/render`,
  `@coral-viz/browser`, `@coral-viz/viz`, `@coral-viz/mcp-server`,
  `tree-sitter-coral`).
- **Strict one-way package DAG:** `@coral-viz/language` (including additive
  `./plan`) depends **only** on `@graph-ir/core` with zero render, ELK, React,
  or DOM runtime dependencies.
- **Frozen saved-source compatibility:** Editions `0.2.8`, `0.2.9`, `0.2.14`,
  `0.2.17`, and `0.2.21` keep `100%` backward compatibility and immutable
  SHA-256 catalog digests.
- **Browser payload budgets preserved:** `./iife <= 855 KiB` (reclaimed toward
  `<= 848 KiB`), `./iife-modern <= 816 KiB`, eager split ESM `<= 280 KiB`,
  `./viewer <= 15 KiB`, `<= 2` WOFF2 faces in `./iife`, `0` runtime fetches in
  IIFE, and **`0 B`** added by `@coral-viz/language/plan`.
- **Usability check:** `dev/releases/0.2.22/usability/recording-sheets.md` has
  `0` recorded sessions; proceeding directly with HITL-approved `0.2.24`
  syntax.

## Approved Gate 1 & HITL Decisions

1. **Additive `@coralVersion "0.2.24"` human-markup edition (Language Spec
   `1.5.0`, HITL approved):**
   - Concise node shorthand when identifier matches type (`vpc` instead of
     `vpc vpc`, preserving `coral.syntax.legacy-node.unsupported` and
     catalog/vocabulary typo checks).
   - Optional/inferred binding IDs with collision avoidance (`edge-N`,
     `activation-N`, `fragment-N`, `note-N`, `region-N`, `group-N`), elided
     unreferenced derived IDs in `0.2.24` canonical writers/transpilers, and
     anonymous word-visibility `uml-class` members (`public attribute ...`,
     `private operation ...`).
   - Unguarded fallback `} else {` in `uml-sequence` `alt` fragments, plus
     optional spacing and omitted visibility (default `public`) on compact
     `uml-class` attributes and operations.
   - Unpinned `@diagram` files remain on `0.2.8` for `100%` frozen
     compatibility; new-file, editor, autocomplete, transpiler, and MCP
     `coral_generate` defaults move to `@coralVersion "0.2.24"`.
   - `HEADER_MANIFEST_028['0.2.24']` clones `0.2.21` catalogs and immutable
     SHA-256 digests verbatim.
2. **Shared mutation kernel & MCP (`#4`, `T4`):** Promote pure `coral-plan/1`
   into `@coral-viz/language/plan` and render bindings into
   `@coral-viz/render/plan-runtime`; expose pure source-in/source-out
   `coral_plan_snapshot` and `coral_apply_plan` in `@coral-viz/mcp-server`
   (`9` bounded tools total, zero filesystem-mutation tools).
3. **Browser headroom reclamation:** Stub `didYouMean.js` at browser Rolldown
   build time (`packages/browser/scripts/build.mjs`), keeping full hint
   behavior across language, render, CLI, MCP, and editor, while enforcing
   `0 B` inclusion for `didYouMean.js` and `@coral-viz/language/plan`.
4. **Bidirectional navigation (`#9a`):** Explicit click-to-jump / context-menu /
   command-palette / keyboard `Show in Diagram` and `Show in Source` while
   keeping normal source typing and caret movement completely quiet.

## Mod-10 Slice Plan (`Full` release profile)

| Slice | Scope | Commit Target |
| --- | --- | --- |
| **Slice 10** | Resolve `2` high transitive `domutils` advisories in `website/` lockfile, reclaim `@coral-viz/browser` `./iife` headroom (`<= 848 KiB`) with `0 B` guards for `didYouMean.js` and `@coral-viz/language/plan`, and record `dev/releases/0.2.24/plan.md`. | Atomic commit 1 |
| **Slice 20** | Promote `sha256Hex028` + pure `coral-plan/1` into `@coral-viz/language/plan`, add `@coral-viz/render/plan-runtime` (all 13 notations + `previewGeometry`), and rewire `@coral-viz/diagram-editor` with zero duplicated logic and frozen `flowchart-plan-v1` parity. | Atomic commit 2 |
| **Slice 30** | Expose `coral_plan_snapshot` and `coral_apply_plan` in `@coral-viz/mcp-server` over stdio (`7 -> 9` tools), unlock `T4-1`–`T4-5` + `T4-8` (`git merge-file`), and align `README.md`, `server.json`, docs, `library-docs`, `capability-truth`, and `consumer-smoke`. | Atomic commit 3 |
| **Slice 40** | Implement HITL-approved `@coralVersion "0.2.24"` parser, printers, transpilers, defaults, `SPEC.md` (`1.5.0`), `grammar-028.ebnf`, `tree-sitter-coral` + `spec/tree-sitter-028` mirror, and `scripts/coral-corpus-registry.json` entries. | Atomic commit 4 |
| **Slice 50** | Implement `#9a` bidirectional `Show in Diagram` / `Show in Source` in `@coral-viz/viz` and `@coral-viz/diagram-editor` (nested groups, edges, sequence items, overlay-safe reveal, accessible menus/shortcuts) with unit + Playwright E2E tests. | Atomic commit 5 |
| **Slice 60** | Atomic `0.2.24` version bump across manifests, `server.ts`, `server.json`, `exampleCatalog.mjs`, and `action/`; run full local Pre-Push CI Parity Gate (`ci:packages`, `ci:source`, `ci:contracts`, `ci:windows-risk`, `test:coral-corpus`, `build:online && verify:online`, `test:online-delivery:integration`, `check:docs`, `test:capability-truth`, `verify:website`, coverage, E2E). | Atomic commit 6 |
| **Slice 70** | Run `almost-escape-hunt` (mine `0.2.21`–`0.2.23`, Windows/macOS path safety + graceful `sock.end()` audit, `taskset -c 0,1` stress & fuzz probes), fix verified defects via TDD, and pass dual cross-model `FIN-n` review before Gate 2. | Atomic commit 7 |
