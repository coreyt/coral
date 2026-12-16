# Coral 0.2.20 — Slice 50 Status Record

Status: **Complete (Pro-Tier Code Review Approved)** — executed on branch
`dev/0.2.20` in `/mnt/data/worktrees/dev-0.2.20` above `dc169fa5`
([Slice 50 Plan](../slice-50/plan.md)).

## 1. Completed Scope

- **Plan Review & Lock (`0111ff8b-5a1b-42ae-80b3-079b176789ca`):**
  - Authored [Slice 50 Plan](../slice-50/plan.md), resolved `3` P0, `4` P1,
    `2` P2, and `1` Nit findings (`FIX-1`, Max-tier `APPROVE`), and locked
    and committed it at `dc169fa5`.
- **Workstream A — Visual Rendering Craft (Presentation Layer Only):**
  - Updated [parrotfishCore.ts](../../../../packages/render/src/parrotfishCore.ts)
    with `resolveAnemoneContainer0220(ctx)` and `resolvedParentById` propagation
    so typed domain containers (`infrastructure`, `architecture`, `bpmn`,
    `uml-state`, `sketch`) receive depth-tiered washes by `nestingDepth` (for
    both `.parent` and `children`-only GraphIR trees) while plain generic
    `group` preserves `palette.containerFill` / `containerNestedFill`; added
    `'k8s'` provider accent ramp & keyword mapping; upgraded `ICON_PATHS` to
    duotone `ICON_GLYPHS`; computed fitted contours via `fittedOutlineBox0220`
    (`stencil-path` `geometry.transform` + `sceneNodeShape029(rn).viewBox`) with
    shape-aware insets (`cylinder` `>= 0.40` rim clearance, `stadium`, `note`,
    `rectangle`), zero `explicitSymbolOf` collision exemption, and
    `presentationOnly` provider badge pills (`AWS`, `GCP`, `Azure`, `K8s`)
    gated strictly to clear `rectangle` cards (`width >= 96`, `height >= 44`).
  - Added `14` optional elevated semantic fields to `SequenceTheme` /
    `ParrotfishSequenceTheme0215` in
    [sequence.ts](../../../../packages/render/src/sequence.ts) and wired
    `anemone` resolution in
    [serialize.ts](../../../../packages/render/src/svg/serialize.ts) with
    `lowfi` and `hifi` SVG/parts byte-identical parity preserved.
  - Fixed theme override clobbering in
    [SequenceDiagram.tsx](../../../../packages/viz/src/components/SequenceDiagram.tsx)
    and verified custom themes, `renderStyle0214="anemone"`, `lowfi`/`hifi`
    parity, and all `14` sequence tokens + `children`-only containers in
    [parrotfish0214.test.ts](../../../../packages/render/test/parrotfish0214.test.ts)
    and
    [SequenceDiagram.test.tsx](../../../../packages/viz/test/SequenceDiagram.test.tsx).
- **Workstream B — Layout, Routing & Plain-Text Craft:**
  - Threaded optional `direction?: LayoutDirection` through
    [textRenderer/index.ts](../../../../packages/render/src/textRenderer/index.ts),
    [textScene.ts](../../../../packages/render/src/textRenderer/textScene.ts),
    and
    [cellLayout.ts](../../../../packages/render/src/textRenderer/cellLayout.ts)
    so pure `layout [direction: ...]` suppresses `text.geometry.ignored` and
    horizontal `compactLayout` runs only for `RIGHT` or `undefined`.
  - Aligned shape-aware labels and secondary metadata across `block`, `aiml`,
    `data-engineering`, and `code` in
    [notations.ts](../../../../packages/render/src/textRenderer/notations.ts)
    without breaking `textNotationCorpus.test.ts` snapshots, verified in
    [textRendererCraft0220.test.ts](../../../../packages/render/test/textRendererCraft0220.test.ts).
  - Added `SpatialIndex0211` (`128px` grid + overflow bucket + active
    `overrideMap` checks), static obstacle caching (`buildStaticNodeCache0211`),
    and `coordinateSelfLoops0220` orthogonal clearance via `contourContact` in
    [batchRouter0211.ts](../../../../packages/render/src/layout/batchRouter0211.ts),
    raised batch-router caps to `rects.size <= 160 && edges.length <= 320`
    (`Phases E3/E4 <= 240`) with `parallelContactClearance` set cleanly
    (`batchRouted ? 12 : 18`) in
    [spatial.ts](../../../../packages/render/src/layout/spatial.ts), and
    added
    [batchRouterScale0220.test.ts](../../../../packages/render/test/batchRouterScale0220.test.ts).
  - Expanded
    [layoutCorpus0211.ts](../../../../packages/render/test/fixtures/layoutCorpus0211.ts)
    and
    [layoutCorpus0211.test.ts](../../../../packages/render/test/layoutCorpus0211.test.ts)
    from `9` to all `13` supported notations (`infrastructure`, `erd`,
    `uml-state` added; `SEQUENCE_CORPUS_0220` covering `uml-sequence`).
- **Workstream C — Website Regeneration & Pro-Tier Review (`ca662056-1444-456b-bd01-e944ce86015a`):**
  - Initial review returned `REQUEST_CHANGES` for `1` P2 (`resolvedParentById`
    omitted on `parrotfishCore.ts:905` container fallback) and `3` Nits;
    resolved in `FIX-1` (`parrotfishCore.ts:905`, complete 14-token sequence
    and `children`-only assertions in `parrotfish0214.test.ts`, and removal of
    `packages/diagram-editor/test-results/`) and re-reviewed to **`APPROVE`**.
- **Explicit `0.2.21` Revisit Boundary:**
  - Deeper syntax, custom clipart/artwork, and validation enhancements stay
    explicitly deferred to `0.2.21` per
    [0.2.20 Release Plan](../plan.md) and [ROADMAP.md](../../../ROADMAP.md)
    (`0` grammar breaks, `0` frozen catalog digest edits, `0` symbol file diffs).

## 2. Verification Evidence (Post-Final-Edit)

| Check | Scope & Timing | Result |
| --- | --- | --- |
| Workspace build | `npm run build` (post-`FIX-1`) | **PASS** (all public packages + `@coral-viz/diagram-editor`, exit `0`) |
| `@coral-viz/render` | `npm run test:run -w @coral-viz/render` | **PASS** (`143/143` files, `3202/3202` tests passed; `parrotfish0214.test.ts` `17/17`, `layoutCorpus0211.test.ts` `50/50` across all `13` notations, `catalogDigest028.test.ts` `10/10`) |
| `@coral-viz/browser` | `npm run test:run -w @coral-viz/browser` & `test/bundle.test.ts` | **PASS** (`22/22` files, `386/386` tests; `bundle.test.ts` `22/22`: gzip-9 IIFE `823.3 KiB`, ESM `823.3 KiB`, `+5.1 KiB <= +15 KiB` & `<= 900 KiB`, exact `2` WOFF2 faces) |
| `@coral-viz/viz` | `npm run test:run -w @coral-viz/viz` | **PASS** (`51/51` files, `927/927` tests, including `SequenceDiagram.test.tsx` `20/20`) |
| `@coral-viz/language` | `npm run test:run -w @coral-viz/language` | **PASS** (`45/45` files, `1780/1780` tests) |
| `@coral-viz/mcp-server` | `npm run test:run -w @coral-viz/mcp-server` | **PASS** (`23/23` files, `457/457` tests) |
| `@coral-viz/diagram-editor` | `npm run test:run -w @coral-viz/diagram-editor` | **PASS** (`149/149` files, `2469` passed, `2` pre-existing skipped) |
| Website regen & verify | `CORAL_CLI_PATH=packages/render/dist/cli.js npm --prefix website run generate:diagrams` + `verify:website` + `sync-website-catalog.mjs --check` | **PASS** (`19` SVGs + JS fixtures verified, `53` modules built, `website/dist` 5-route MPA smoke passed, `15` catalog examples / `13` notations) |
| API compat, lint & policy | `api-compat`, `lint`, `test:capability-truth` | **PASS** (`62/62` + `16/16` + workspace `typecheck`, `0` lint errors, `16/16` capability truth) |
| Chromium Playwright | `slice30-stencil-palette`, `acceptance028-visual-accessibility`, `slice80-browser-package`, `cross-browser-smoke0220` | **PASS** (`34/34` passed in `21.7s`) |
| Docs & markdown lint | `lint:md` & `check:docs` (with `status/slice-50.md`) | **PASS** (verified alongside Slice 50 closure) |
| Protected paths & banned terms | `git diff --stat` on `packages/render/src/symbols`, `.github/workflows/ci.yml`, `playwright.config.ts` + non-SVG banned-term `rg` | **PASS** (`0 B` diff on protected paths, `0` matches) |

## 3. Next Step

Proceed sequentially to **Slice 60 (`almost-escape-hunt`)**: mine tail pre-tag and
early post-release fixes across `v0.2.14`–`v0.2.18` plus `main..HEAD`, author
and Max-review `dev/releases/0.2.20/slice-60/find-a-bug-plan.md`, execute
non-vacuous adversarial and 2-core (`taskset -c 0,1`) stress probes against
built artifacts, and fix any verified defects before Slice 70 release closure.
