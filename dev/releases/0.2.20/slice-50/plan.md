# Coral 0.2.20 — Slice 50 Plan: Core Diagram Craft Quick Wins

Status: **Approved — Ready for TDD Execution** on branch
`dev/0.2.20` in `/mnt/data/worktrees/dev-0.2.20` (`HEAD` `4e50aa5b`), implementing
Slice 50 of the [0.2.20 Release Plan](../plan.md) after
[Slice 40 Status](../status/slice-40.md).

## 1. Purpose, Scope & Hard Invariants

Slice 50 executes targeted, non-breaking quick wins across Visual Rendering Craft
and Layout, Routing & Plain-Text Craft (`REQ-B3`, `REQ-B5`, `REQ-E2`), while
tracking deeper syntax/clipart/validation follow-ups explicitly for **`0.2.21`**:

| Area | Hard Invariant / Budget | Primary Verification |
| --- | --- | --- |
| Symbol manifests & digests | **`0 B` diff** on `packages/render/src/symbols/architecture.ts` and all symbol catalog files; **`0`** frozen `0.2.8`–`0.2.17` catalog digest changes. | `git diff --stat packages/render/src/symbols`, `catalogDigest028.test.ts` |
| Public API & exports | Strict backwards-compatible additive changes only (optional fields on `SequenceTheme`, `ParrotfishSequenceTheme0215`, etc.); **`0`** API removals or widen/narrow breaks. | `npm run api-compat` |
| Browser payload & fonts | `@coral-viz/browser` gzip-9 IIFE & ESM strictly **`<= 900 KiB`** (guard growth `<= +15 KiB` over `818.2 KiB`) with exact **2** bundled WOFF2 font faces (`lowfi` / `hifi`). | `npm run test:run -w @coral-viz/browser -- test/bundle.test.ts` |
| Monochrome sequence parity | `lowfi` and `hifi` `@diagram uml-sequence` SVG and React primitives stay **100% byte-identical** to `4e50aa5b` baseline. | Dedicated byte-parity regression test in `packages/render/test/parrotfish0214.test.ts` & `packages/viz/test/SequenceDiagram.test.tsx` |
| Corpus quality & coverage | Existing `40`-case `LAYOUT_CORPUS_0211` keeps Tier-1 `0` hard defects and `>= 95.0` composite mean while expanding spatial + timeline coverage from `9` to **all `13` notations**. | `packages/render/test/layoutCorpus0211.test.ts` |
| Website parity & terms | Regenerate `website/` SVGs & text fixtures from built Slice 50 CLI and re-pass `npm run verify:website`; **`0`** banned architecture-framework acronym occurrences. | `npm run verify:website`, `sync-website-catalog.mjs --check`, banned-term grep |

## 2. Workstream Designs & Contracts

### 2.1 Workstream A — Visual Rendering Craft (Presentation Layer Only)

1. **`packages/render/src/parrotfishCore.ts`:**
   - **Typed Container Chrome with `nestingDepth` Distinction (`line 264`):**
     - Check domain `symbolId` / `notationId` / `type` / `provider` BEFORE the
       plain `group` fallback so `infra-boundary`, `arch-system-boundary`,
       `arch-container-boundary`, `bpmn-pool`, `bpmn-lane`, and `sketch-group`
       (even when authored with `type === 'group'`) receive semantic fills and
       strokes, while plain generic `group` (`arch-container` / `block-group`
       without explicit boundary/provider role) still returns `undefined` so
       `palette.containerFill` (`#f1f5f9` in `parrotfish0214.test.ts:87`) holds.
     - Preserve `evaluatePreparedSceneQuality0214` `nestedGroupsDistinguished`
       (`diagramQuality0214.ts:126-129`) across **every** nested domain
       container family by deriving distinct `fill` ramps by `ctx.nestingDepth`
       (outer `nestingDepth === 0` vs nested `nestingDepth >= 1`):
       - `infrastructure` boundaries (`infra-boundary`, `vpc`, `subnet`, `az`,
         `region`, `account`, `cluster`, `vnet`, `cloud`, or explicit `provider`
         metadata): resolve `aws -> 'aws'`, `gcp -> 'gcp'`, `azure -> 'sky'`,
         `k8s -> 'k8s'`, `public -> 'emerald'`, `private -> 'sky'`, `cluster ->
         'indigo'`, `vpc/vnet -> 'sky'`; alternate depth fill (`soft` vs deeper
         tint), crisp `border` / `ink` stroke, subtype `strokeDasharray`, and
         contrast `textColor`.
       - `architecture` boundaries (`arch-system-boundary`,
         `arch-container-boundary`): distinct depth-tiered indigo/slate wash +
         dashed stroke (`systemBoundary` vs `containerBoundary`).
       - `bpmn` (`bpmn-pool`, `bpmn-lane`, `pool`, `lane`): solid borders
         (`strokeDasharray: ''`), depth-tiered slate washes (`nestingDepth`), and
         high-contrast container label ink (without post-layout `fontWeight`
         mutations so `measureText` stays exact).
       - `sketch` containers (`sketch-group`): depth-tiered warm paper washes
         (`#faf8f4` / `#f3eee4` light, `#1d1b18` / `#26231e` dark), crisp sepia
         borders, and `'8 5'` dash pattern.
   - **`k8s` Provider Support (`line 148, 329`):**
     - Add crisp `'k8s'` ramp to `ACCENT_RAW` / `AnemoneAccentKey` (light
       `eef2ff|326ce5|a5b4fc|f5f7ff`, dark `172554|60a5fa|1d4ed8|101b33`), keep
       `aws -> 'aws'`, `gcp -> 'gcp'`, `azure -> 'sky'`, and map
       `provider === 'k8s' || provider === 'kubernetes'` (plus keyword matches
       `/\b(k8s|kube|kubernetes|pod|eks|gke|aks)\b/`) cleanly to `'k8s'`.
   - **Fitted-Contour Icon Badges & Duotone Glyphs (`188-206, 696-722`):**
     - Replace single-stroke `ICON_PATHS` with duotone `ICON_GLYPHS` pairing a
       subtle filled accent path (`{ d, filled: true }`) with crisp foreground
       stroke geometry.
     - Relax line `697` using real shape IDs from `shapes/index.ts`
       (`rectangle`, `stadium`, `cylinder`, `note`) where `!rn?.glyph`,
       `!rn?.artwork029`, and `firstDivY === undefined`.
     - **Resolve true fitted contour (`stencilFit028` / `glyphBBox`)** for the
       owner node rather than using raw outer `part.bounds` (which includes
       external caption margins on `cylinder` and viewBox margins on
       `note`/`stadium`!):
       - Determine fitted box `[fitX, fitY, fitW, fitH]` from the outline/placed
         node geometry; use `insetX` appropriate per shape (`rectangle`: `8px`,
         `stadium`: `Math.max(10, Math.round(fitH * 0.25))`, `note`: `8px`,
         `cylinder`: `8px`), and for `cylinder`, start `y` strictly below its
         top `0.375` ellipse rim (`fitY + Math.ceil(fitH * 0.40)`).
       - **Never bypass overlap or frame clearance**: remove the
         `explicitSymbolOf` exemption on `clear` and reject badges colliding with
         any `nodeTextBoxes` (`overlaps(candidate, b, 4)`), any `symbol-marker`
         bounds (`markerBoxes` top-right at `x + layout.width - 22, y + 6`), or
         overflowing `[fitX, fitY, fitW, fitH]`.
   - **Compact Provider Badge Pills (`line 773+`):**
     - Restrict presentation-only provider pills cleanly to non-container cards
       whose outline `shapeId === 'rectangle'` (guaranteeing `inkBounds` +
       padding sits strictly inside `ownerNode.glyphBBox` for Tier-1
       `diagramQuality0211.ts:401-404`, avoiding `edge-text-crossing`), deduplicated
       with `addedProviderPills = new Set<string>()`.
     - When `properties.provider` resolves (`aws -> 'AWS'`, `gcp -> 'GCP'`,
       `azure -> 'Azure'`, `k8s`/`kubernetes -> 'K8s'`) and existing node text
       does not already include `[${tag}]`:
       - Measure text tightly with `measureText` using the node's resolved
         text part `fontFamily` at `fontSize = 9.5`, `fontWeight = 600`.
       - Place `part.bounds` tightly around `inkBounds` (`width = measured.width`,
         `height = ceil(fontSize * 1.2)`) near top-right (`rightMargin = 8 + padX`,
         `topMargin = topAccent + 6 + padY`) with `backgroundPadX = 4`,
         `backgroundPadY = 1`, ONLY if padded box (`width + 8`, `height + 2`)
         clears `part.bounds` width (`>= 96` & `height >= 44`), every entry in
         `nodeTextBoxes`, any `symbol-marker` box, and any injected
         `anemone-icon-badge`. Emit a full `SceneTextPart` (`anchor: 'start'`,
         `lineHeight: 1.2`, `fontFamily`, `fontSize: 9.5`, `fontWeight: 600`,
         `inkBounds`, `fill: ns.pillTextColor`, `background: ns.pillFill`,
         `backgroundStroke: ns.pillBorder`, `backgroundRadius: 4`,
         `backgroundPadX: 4`, `backgroundPadY: 1`, `presentationOnly: true`) so
         `SpatialSceneSvg028` and `projectScene028` render identically.
2. **`packages/render/src/sequence.ts`, `parrotfishCore.ts`,
   `svg/serialize.ts`, and `packages/viz/src/components/SequenceDiagram.tsx`:**
   - **Additive `SequenceTheme` Extensions (`sequence.ts:996-1003, 1033-1218`):**
     Add ONLY **optional** fields to `SequenceTheme` and
     `ParrotfishSequenceTheme0215`:
     `participantHeaderFill?`, `participantStroke?`, `lifelineStroke?`,
     `activationFill?`, `activationStroke?`, `fragmentFill?`,
     `fragmentStroke?`, `fragmentTabFill?`, `groupFill?`, `groupStroke?`,
     `regionTints?`, `regionBadgeFill?`, `regionBadgeBorder?`, `noteStroke?`.
     Use `theme.<field> ?? existingDefault` inside `sequencePrimitives` so
     `lowfi` and `hifi` (which omit optional fields) remain **100% byte-identical**.
   - **`anemone` / `parrotfish` Theme Resolution (`serialize.ts:166-179`,
     `parrotfishCore.ts:411-437`):** Populate elevated semantic fields when
     `canonical === 'anemone'` or resolving `parrotfish` models in light/dark.
   - **Fix Theme Override Clobbering (`SequenceDiagram.tsx:48-65`):**
     Forward explicit `theme` directly (`theme` instead of overwriting
     `fill`/`stroke`/`text`/`edge` with `visual.paper`/`visual.ink`), keeping
     default behavior unchanged when `theme === undefined`. Add regression tests
     covering custom `theme` overrides, `renderStyle0214="anemone"`, and
     byte-identical `lowfi`/`hifi` SVG/DOM parity.

### 2.2 Workstream B — Layout, Routing & Plain-Text Craft

1. **`packages/render/src/textRenderer/index.ts` (`24, 44-45`),
   `textScene.ts` (`21`), `cellLayout.ts` (`7-17`), and `notations.ts` (`12-55`):**
   - **Pure `direction` Layout Hint Preservation:**
     - Thread `const direction = document.syntax.layoutOptions028?.direction ??
       graph.layoutOptions?.direction` into `render` (`index.ts`), `makeScene`
       (`textScene.ts:21`), and `compactLayout` (`cellLayout.ts`).
     - In `renderText`, when `s.kind === 'layout'`, inspect `s.options`: define
       `hasNonDirectionOption` when `s.options.algorithm`,
       `s.options.edgeRouting`, or non-empty `s.options.spacing` is set. Emit
       `text.geometry.ignored` ONLY if `hasNonDirectionOption` is true (or
       `s.kind` is `route` / `constraint` / `arrangement`).
     - Gate `compactLayout` (`cellLayout.ts:8-9`) cleanly so horizontal compaction
       ONLY executes when `direction === undefined || direction === 'RIGHT'`
       (leaving `DOWN`, `UP`, `LEFT` cleanly in vertical/directional bands rather
       than forcing them into hardcoded `direction: 'RIGHT'`).
   - **Aligned & Snapshot-Safe Labels in `notations.ts`:**
     - Match **actual** installed type words in `notations/index.ts:84-139`
       (never inventing ungrounded types):
       - `block`: keep `block` (`block-unit`) emitting `[block]` (preserving
         `textNotationCorpus.test.ts:9` snapshot), and for `cylinder`, `diamond`,
         `pill`/`circle`/`oval`, `note`/`callout`, format shape-aware labels while
         clearing `cue` so `[cylinder] [( x )]` never double-emits and setting
         `decision: node.type === 'diamond'` only when rendering diamond shape
         in compact mode (`!(decision && cfg.density === 'standard')` matching
         `flowchart`, preventing `< < x > >` double brackets). Never duplicate
         `[technology]` / `description` already emitted via `secondary`.
       - `aiml`: support installed type words (`model`, `llm`, `dataset`,
         `vectorStore`/`vectorDb`, `embedding`, `training`, `inference`,
         `featureStore`, `gpu`, `agent`, `prompt`, `guardrail`, `evaluator`,
         `retriever`/`rag`, `memory`, `tool`, `annotation`), keeping clean
         `[${node.type}]` (`[model]` snapshot-compatible) plus readable
         aliases (`[vector-store]`, `[rag]`) and metadata (`model`, `framework`,
         `metric`) in `secondary` when present.
       - `data-engineering`: support installed type words (`source`, `sink`,
         `transform`, `lake`, `warehouse`, `stream`, `batch`, `quality`,
         `schema`, `catalog`, `cdc`, `dashboard`, `pipeline`, `annotation`),
         keeping snapshot-safe `[transform]` + readable `secondary` metadata
         (`engine`, `format`, `schedule`).
       - `code`: support installed type words (`function`, `class`, `module`,
         `variable`, `type`, `namespace`, `external`, `comment`), keeping
         snapshot-safe `[function]` + optional `visibility`/`lang`/`language` in
         `secondary`.
2. **`packages/render/src/layout/spatial.ts` (`5241-5242`) &
   `packages/render/src/layout/batchRouter0211.ts` (`224-275, 757, 2932,
   3061, 3208-3360`):**
   - **Spatial-Grid Neighbor Lookup, Obstacle Cache & Raised Caps:**
     - Add `SpatialIndex0211` (cell size `128px`) indexing sibling `routePts`
       bounding boxes (plus large-box overflow bucket to avoid giant container /
       span blow-ups), padding all bounding queries by `>= 12px` (`1.5px`
       obstacle pad, `3.5px` collinear tol, `11px` endpoint corridor), and
       explicitly checking active `overrideMap` swaps (Moves 1 & 2 at
       `3208-3360`) without reading stale `overrideMap.keys()`.
     - Pre-cache static per-node frames and caption boxes once at the top of
       `coordinateBatchRoutes0211` (excluding `edge.source`, `edge.target`, and
       ancestors via fast check) so `collectObstaclesFor` (`224-275`) stops
       rescanning all `rects` per candidate edge check.
     - Raise `spatial.ts:5242` from `rects.size <= 80 && edges.length <= 160`
       to `rects.size <= 160 && edges.length <= 320`, and Phases E3/E4 in
       `batchRouter0211.ts:2932, 3061` from `120` to `240` routes (remaining safely
       below R-026 `349`-node budgets verified in `performance.test.ts:94-100`).
   - **Dedicated Self-Loop (`edge.source === edge.target`) Orthogonal Clearance:**
     - Keep `editable(edge)` excluding self-loops from multi-node Phase A–E
       corridor swaps, and add `coordinateSelfLoops0220(ctx, routeGrid)` before
       returning from `coordinateBatchRoutes0211`:
       - Skip any self-loop with `edge.routeIntent`, `edge.labelPlacement`,
         named `edge.sourcePort` / `edge.targetPort`, or `ctx.isFixedPort(...)`,
         and preserve interior-escape routes (`userSymbolLayout029.test.ts:135`).
       - Inspect if the current self-loop intersects neighbors/captions/
         containers (`pathHitsObstacles`), re-enters `srcFrame`
         (`pathReentersEndNodes`), or has collinear overlap with sibling edges.
       - Synthesize orthogonal outer-perimeter loop candidates around
         `info.frame` preferring non-caption faces first (`EAST->NORTH`,
         `WEST->NORTH`, `NORTH->EAST`, `SOUTH->WEST`), querying
         `ctx.contourContact(nodeId, side, along)` **before** building the outer
         corner points `[p0, corner1, corner2, corner3, pTarget]` (so
         contour-snapped coordinates on `diamond`/`ellipse`/`fork` bars never
         tilt diagonally), validating clearance (`validateRouteSections` safe)
         and choosing the shortest clean route.
3. **`packages/render/test/fixtures/layoutCorpus0211.ts` &
   `layoutCorpus0211.test.ts`:**
   - Widen `notation` union type in `fixtures/layoutCorpus0211.ts:7-16` to include
     `'infrastructure' | 'erd' | 'uml-state'` and add well-formed `>= 5` node /
     `>= 5` edge fixtures for all 3 missing spatial notations:
     - `infrastructure`: includes `@coralVersion "0.2.14"` (with VPC/subnet &
       provider tags).
     - `erd`: includes `@coralVersion "0.2.14"` (mandatory since `erd` is
       disabled in `0.2.8`).
     - `uml-state`: includes `@coralVersion "0.2.17"`.
   - Update `layoutCorpus0211.test.ts:7, 13` from `9` -> `12` spatial notations
     (retaining Tier-1 `pass: true`, `intraGroupAlignmentMaxPx <= 1`, and mean
     `>= 95.0`) and add explicit `SEQUENCE_CORPUS_0220` tested via
     `prepareSequenceScene028` across `'hifi'` and `'anemone'` (light/dark),
     asserting the combined union covers all **`13` supported notations**.

### 2.3 Workstream C — Website Regeneration & Multi-Package Verification

1. Run `npm --prefix /mnt/data/worktrees/dev-0.2.20 run build`.
2. Regenerate `website/` SVGs, `website/src/data/generated-text-fixtures.js`
   (updated `spatialCommentFlowchart` from compact layout preservation), and
   `website/src/data/generated-mermaid-samples.js` via built Slice 50 CLI:
   `CORAL_CLI_PATH=/mnt/data/worktrees/dev-0.2.20/packages/render/dist/cli.js
   npm --prefix /mnt/data/worktrees/dev-0.2.20/website run generate:diagrams`
3. Run `npm --prefix /mnt/data/worktrees/dev-0.2.20 run verify:website` and
   `node /mnt/data/worktrees/dev-0.2.20/scripts/sync-website-catalog.mjs --check`.
4. Run full unit & contract verification across all workspaces (`render`,
   `browser` including `test/bundle.test.ts`, `viz`, `diagram-editor`,
   `language`, `mcp-server`, `lint`, `api-compat`, `check:docs`, `lint:md`,
   `test:capability-truth`, targeted Chromium Playwright specs).
5. Preserve and link the explicit **`0.2.21` revisit boundary** noted in
   [0.2.20 Release Plan](../plan.md) and [ROADMAP.md](../../../ROADMAP.md).

## 3. File Blast Radius & Protection Invariants

| Scope | Files |
| --- | --- |
| **Created** | `dev/releases/0.2.20/slice-50/plan.md`, focused unit tests in `packages/render/test/` (`textRendererCraft0220.test.ts`, `batchRouterScale0220.test.ts`) if separated from existing test files |
| **Modified** | `packages/render/src/{parrotfishCore.ts,sequence.ts,svg/serialize.ts,textRenderer/index.ts,textRenderer/textScene.ts,textRenderer/cellLayout.ts,textRenderer/notations.ts,layout/spatial.ts,layout/batchRouter0211.ts}`, `packages/viz/src/components/SequenceDiagram.tsx`, `packages/render/test/{parrotfish0214.test.ts,textRenderer.test.ts,layoutCorpus0211.test.ts,fixtures/layoutCorpus0211.ts}`, `packages/viz/test/SequenceDiagram.test.tsx`, `website/src/assets/diagrams/*.svg`, `website/src/data/generated-text-fixtures.js` (regenerated via CLI) |
| **Protected / Untouched** | `packages/render/src/symbols/*` (`architecture.ts` `0 B` diff), all `0.2.8`–`0.2.17` frozen catalog digests, `.coral` syntax/grammar in `@coral-viz/language`, `@coral-viz/browser` payload (`<= 900 KiB`, growth `<= +15 KiB`, exact 2 WOFF2 faces), `lowfi`/`hifi` sequence SVG bytes, `.github/workflows/ci.yml`, `playwright.config.ts` |

## 4. Verification Matrix (Post-Implementation)

1. `npm --prefix /mnt/data/worktrees/dev-0.2.20 run build`
2. Regenerate website assets:
   `CORAL_CLI_PATH=/mnt/data/worktrees/dev-0.2.20/packages/render/dist/cli.js
   npm --prefix /mnt/data/worktrees/dev-0.2.20/website run generate:diagrams`
3. `npm --prefix /mnt/data/worktrees/dev-0.2.20 run verify:website`
4. `node /mnt/data/worktrees/dev-0.2.20/scripts/sync-website-catalog.mjs --check`
5. `npm --prefix /mnt/data/worktrees/dev-0.2.20 run test:run -w @coral-viz/render`
   (including `catalogDigest028.test.ts`, `layoutCorpus0211.test.ts` 13/13,
   `parrotfish0214.test.ts` byte-identical `lowfi`/`hifi` sequence check)
6. `npm --prefix /mnt/data/worktrees/dev-0.2.20 run test:run -w @coral-viz/browser`
   (including `test/bundle.test.ts`: `<= 900 KiB`, growth `<= +15 KiB`, 2 fonts)
7. Run tests in `@coral-viz/viz`, `@coral-viz/language`, `@coral-viz/mcp-server`,
   and `@coral-viz/diagram-editor`
8. Run `npm run lint`, `npm run api-compat`, `npm run check:docs`,
   `npm run lint:md`, `npm run test:capability-truth`, and Chromium Playwright
   (`slice30-stencil-palette`, `acceptance028-visual-accessibility`,
   `slice80-browser-package`, `cross-browser-smoke0220`)
9. Protected path diff check (`packages/render/src/symbols`) and banned
   architecture-framework acronym grep (`0` matches).
