# Coral 0.2.21 — Slice 30 Plan: Visual Craft, Live-Canvas Parity, WCAG Contrast & Plain-Text Fidelity

Status: **Approved & Complete** — branch `dev/0.2.21` in
`/mnt/data/worktrees/dev-0.2.21`, base SHA `8e4096ee` (following Slice 20
completion; post-Slice-20 browser baseline `825.7 KiB` gzip-9, `2` WOFF2 faces).
Ceremony Profile: **Full** per [plan.md](../plan.md).

## 1. Objective & Hard Guardrails

Bring Coral's visual rendering, live interactive canvas, accessibility contrast,
and plain-text fidelity to `>= 4.5/5.0` craft across all `13` notations — with
zero catalog digest changes and zero layout/routing geometry drift.

- **Hard Guardrail 1:** `0 B` diff under `packages/render/src/symbols/*`
  (Option B catalog cards happen in Slice `50`).
- **Hard Guardrail 2:** Zero frozen catalog digest drift across `0.2.8`–`0.2.17`
  (`catalogDigest028.test.ts` AND `edition0217StateVisual.test.ts` green).
- **Hard Guardrail 3:** Strictly additive public `@coral-viz/*` APIs
  (`npm run api-compat` green; preserve `SequenceDiagramProps.theme` as
  `SequenceTheme` object and `CoralEditorProps.renderStyle028`).
- **Hard Guardrail 4:** `@coral-viz/browser` gzip-9 IIFE & ESM strictly
  `<= 900 KiB` (**target `<= 855 KiB`**) with exact `2` bundled WOFF2 faces
  (`Coral Inter`, `Coral Lowfi Caveat`).
- **Hard Guardrail 5:** `parrotfishCore.ts` presentation transforms never mutate
  layout coordinates, port contacts, or edge routes (`0` `edge-text-crossing`).
- **Hard Guardrail 6:** Monochrome `lowfi` and `hifi` `uml-sequence` SVG output
  must remain **byte-identical** to the pre-Slice-30 baseline (captured before
  production edits).

## 2. Acceptance Criteria (`AC-30.1`–`AC-30.7`)

### `AC-30.1` — Shared `<defs>` Descriptors, Live-Canvas Parity & `CoralEditor` Modernization

1. `packages/render/src/svg/serialize.ts` (re-exported from `@coral-viz/render`)
   exports `spatialSceneEffectDefs0221(scene)` returning structured descriptor
   data for elevation shadow `<filter>`s (`anemone-shadow-sm`,
   `anemone-shadow-md`) and dot `<pattern>` (`anemone-dots`) from
   `PreparedSpatialScene028`:
   - Reconcile prior `-14%` vs `-16%` drift by locking both filters to the wider
     region `x="-16%" y="-18%" width="132%" height="144%"`.
   - Emit only filters actually referenced by `scene.parts`
     (`p.geometry.kind === 'stencil-path' && p.geometry.filterId === id`),
     matching `serialize.ts:1207`, with consistent `floodOpacity` formatting.
2. `packages/viz/src/components/SpatialSceneSvg028.tsx` exports
   `<SpatialSceneEffectDefs0221 scene={scene} namespace={domNamespace} />`
   consuming `spatialSceneEffectDefs0221` and uses it inside
   `SpatialSceneSvg028`.
3. `packages/diagram-editor/src/components/CanvasPane.tsx:1239–1249`:
   - Mounts `<SpatialSceneEffectDefs0221>` alongside
     `<SpatialSceneMarkerDefs028>` and `<SpatialSceneArtworkDefs029>` inside
     `<svg aria-hidden="true" width="0" height="0"
     style={{ position: 'absolute' }}>` so live-canvas
     `url(#...-anemone-shadow-sm/md)` references resolve (`0` dangling filter
     URLs).
   - Honors `scene028?.background0214` (e.g., `#FAF8F4` for `@diagram sketch`
     under `anemone`) on `<ReactFlow style={{ background: ... }}>` and maps
     `scene028?.canvasPattern0216` (`{ color, opacity, pitch }`) to
     `<Background gap={pitch} color={color} style={{ opacity }} />` (falling
     back to `theme.canvasBg` / `theme.gridColor`).
4. `packages/viz/src/components/SequenceDiagram.tsx` adds optional
   `parrotfish?: ParrotfishModelInput` on `SequenceDiagramProps` (preserving
   `theme?: SequenceTheme`, `themeMode?: 'light' | 'dark'`, `renderStyle028`,
   and `renderStyle0214`) and forwards `parrotfish` into
   `prepareSequenceScene028`.
5. `packages/viz/src/editor/CoralEditor.tsx`:
   - Keeps `renderStyle028?: RenderStyle028` intact (`api-compat`) and adds
     optional `renderStyle?: RenderStyleInput0214`, `theme?: 'light' | 'dark'`,
     and `parrotfish?: ParrotfishModelInput`.
   - Dispatches `<SequenceDiagram>` when `isSequenceRenderGraph(graph)` passing
     `renderStyle0214={renderStyle ?? renderStyle028}`, `themeMode={theme}`, and
     `parrotfish={parrotfish}`.
   - Updates `settledScene028` cache key (`lines 114–132`) to include
     `renderStyle`, `theme`, and `parrotfish`; passes `baseStyle` and
     `renderTheme028: theme` on `renderNodes` and `renderEdges`; adds
     `style={{ position: 'absolute' }}` on the `<svg>` defs wrapper; mounts
     `<SpatialSceneEffectDefs0221>`; honors `scene?.background0214` and
     `scene?.canvasPattern0216` (`pitch` -> `gap`, `color`, `opacity`).
6. `packages/viz/src/compatibility/EndpointMarkerDefinitions.tsx:36` imports
   `markerSize028` from `@coral-viz/render` and replaces hardcoded
   `markerWidth="10" markerHeight="10"` with
   `markerWidth={markerSize028(definition.marker)}` and
   `markerHeight={markerSize028(definition.marker)}`.

### `AC-30.2` — Edge-Label Z-Order, WCAG Contrast & Luminance `isDark`

1. **Edge-label z-order:**
   - Reorder `role === 'edge-label' || role === 'endpoint-label'` after
     non-container nodes in **both** `prepareSpatialScene028`
     (`svg/serialize.ts:1096`, preserving deferred label order through
     `parrotfishCore.ts`) and `serializePreparedSpatialScene028`
     (`svg/serialize.ts:1229–1266`).
   - Keep edge shafts and markers in the primary `<g data-coral-edge="${id}">`
     (preserving `batchRouterScale0220.test.ts:22` and
     `useEditorController.test.tsx:1818,7194,7228`), emit deferred edge labels
     in a trailing `<g data-coral-edge="${id}" data-coral-edge-layer="labels">`
     after non-container nodes, and verify `parrotfish0214.test.ts:119`
     (`serializedIds === scene.parts.map(p => p.id)`) stays green.
2. **WCAG AA (`>= 4.5:1` text) & UI (`>= 3.0:1` meaningful borders/lines):**
   - Light `hifi` / `MONO_LIGHT` `softInk` (`visualStyle028.ts:44`,
     `parrotfishCore.ts:147`): `#858a8e` (`3.49:1`) -> `#57606a` (`6.39:1` on
     `#ffffff`, `6.11:1` on `#f8fafc`, `5.83:1` on `#f1f5f9`).
   - Light `k8s` accent ink (`parrotfishCore.ts:171`): `#326ce5` (`4.34:1` on
     `#f1f5f9`, `4.26:1` on `#eef2ff`) -> `#2553c4` (`6.16:1` on `#f1f5f9`,
     `6.03:1` on `#eef2ff`).
   - `ANEMONE_DARK_PALETTE_0214` (`parrotfishCore.ts:144`): raise
     `containerStroke` `#2d3b55` (`1.69:1` vs `#0b101b`) -> `#5a6f91` (`3.73:1`
     vs `#0b101b`, `3.12:1` vs `#192235`), and raise `containerLabelStroke`
     `#334155` (`1.84:1`) -> `#64748b` (`4.00:1`).
   - Dark container & node strokes: raise `ACCENT_RAW.dark.*.border` (all `11`
     currently `1.91–2.84:1` vs `#0b101b`), dark `block` (`#334155`, `1.84:1`),
     dark `external` (`#475569`, `2.51:1`), and dark `sketch` `containerStroke`
     (`#57534e`, `2.39:1` vs `#161513`) to `>= 3.0:1` against their canvas/fill.
   - Light `ANEMONE_LIGHT_PALETTE_0214.containerStroke` (`#cbd5e1`, `1.42:1` vs
     `#f8fafc`) and `block` stroke: raise to `#8393a7` (`>= 3.0:1` vs
     `#f8fafc` / `#f1f5f9`).
   - Anemone sequence strokes (`parrotfishCore.ts:569–586`):
     - Dark: `lifelineStroke` `#334155` (`1.84:1`) -> `#64748b` (`4.00:1`),
       `stroke`/`fragmentStroke`/`groupStroke` -> `>= 3.0:1` vs `#0b101b`/
       `#111827`, `noteStroke` -> `>= 3.0:1` vs `#282012`.
     - Light: `lifelineStroke` `#cbd5e1` (`1.42:1`) -> `#64748b` (`>= 4.5:1` vs
       `#f8fafc`), `stroke`/`fragmentStroke`/`groupStroke` -> `>= 3.0:1` vs
       `#f8fafc`/`#f1f5f9`, `noteStroke` `#fcd34d` (`1.39:1` vs `#fffbeb`) ->
       `#a16207` (`>= 3.0:1` vs `#fffbeb`).
   - Classify subtle inner dividers (`dividerColor`, `edgeLabelStroke`,
     `pillBorder`, `sketch.labelStroke`) explicitly as decorative non-essential
     chrome rather than primary `>= 3.0:1` UI boundaries.
   - Update hard-coded token assertions in `parrotfish0214.test.ts:464,637,639,
     655` (`#326ce5` -> `#2553c4`, dark `k8s` border `#1d4ed8` -> new `>= 3.0:1`
     token).
3. **Luminance `isDark` (`packages/render/src/sequence.ts:1053`):** Replace
   hex-prefix check (`startsWith('#1')`) with WCAG relative luminance
   (`relativeLuminance(bg) < 0.179`, parsing `#rgb`, `#rrggbb`, `rgb(...)`;
   unparseable/named strings return `false`, keeping `#ffffff` -> light
   `L=1.0`, `#1e1e1e` -> dark `L=0.013`).

### `AC-30.3` — 48 Duotone `ICON_GLYPHS`, Option A Clipart-to-Card & Native `infrastructure` Provider Pills

1. `packages/render/src/parrotfishCore.ts` expands `ICON_GLYPHS` from `12` to
   `48` cohesive `24×24` duotone icons covering all `13` notations (compact
   `{ d, filled: true }` + stroke paths, staying inside `<= 855 KiB` target).
2. Introduce a single `isAnemoneCardShape(rn)` helper in `parrotfishCore.ts`
   unifying lines `945` (accent bar), `961` (icon badge), and `1101` (provider
   pill) across the **exact `12` non-container bespoke clipart shapes** from
   `aiml.ts`, `data-engineering.ts`, and `infrastructure.ts`:
   `brain`, `cube`, `neural-net`, `chip`, `chat-bubble`, `shield`, `gear`,
   `funnel`, `warehouse`, `lake`, `wave`, and `dashboard` (**explicitly
   excluding** container `pipe` / `data-pipeline`, `classifier`, `artwork029`,
   and raw `cylinder` database nodes so `parrotfish0214.test.ts:783`
   `vpc.db` pill-exclusion stays green!).
3. Under `anemone`, render those `12` shapes as clean rounded elevated cards +
   duotone icon badges strictly inside `fitBox` without mutating layout
   coordinates, port contacts, or edge routes (`0` `edge-text-crossing`).
4. Enable `AWS`/`GCP`/`Azure`/`K8s` provider pills on all `isAnemoneCardShape`
   nodes (including native `infrastructure` non-cylinder nodes transformed to
   Anemone cards), placed clear of text, icon badges, and markers.

### `AC-30.4` — Tactile `@diagram sketch` under `anemone` & `lowfi` Organic Contours

1. `packages/render/src/visualStyle028.ts:181–275` (`visualContour028`):
   - Switch on `installed.id` instead of `shape === '...'` so passing a
     `ShapeDefinition` object works identically to a string ID.
   - Add deterministic compass-anchor-preserving organic hand-drawn contours for
     `cloud`, `note`, `cylinder`, `hexagon`, `trapezoid`, `triangle`, `actor`,
     and rounded `rectangle` (`cornerRadius > 0`), preserving exact catalog
     compass contacts and keeping `visualOverdraw028('rectangle', 'lowfi',
     { cornerRadius: 8 }) === []` (`visualStyle028.test.ts:32`).
2. Decouple `contourStyle?: RenderStyle028` from typography/sizing in
   `packages/render/src/svg/serialize.ts:984–1092` and
   `packages/render/src/renderScene028.ts:716–719` so `@diagram sketch` under
   `anemone` uses organic `'lowfi'` contours (and subtle uneven ink/dashes on
   sketch edges) alongside its existing `#FAF8F4` light / `#161513` dark paper
   and dot pattern — **without** switching typography to `Coral Lowfi Caveat`
   at `26px` or breaking fitted layout bounds.

### `AC-30.5` — Structured `erd`/`uml-class` Cell Sub-Runs & `uml-sequence` Anemone Polish

1. Implement `erd` and `uml-class` Anemone compartment styling **purely inside
   `parrotfishCore.ts`** using existing `ScenePartRecord028` primitives
   (`decoration-path` rects + `presentationOnly: true` `text` parts — zero
   changes to `TextRunPrimitive028`, `drawingPrimitives028.ts`,
   `svg/projectScene028.ts`, or `SpatialSceneSvg028.tsx`):
   - Subtle alternating zebra row tints.
   - Distinct `PK`/`FK`/`UK` badge pills (`erd`).
   - Visibility accent colors (`+`/`-`/`#`/`~` in `uml-class`).
   - Visually separated/right-aligned type tokens strictly inside existing
     compartment bounds (`0` overflow).
   - `lowfi` and `hifi` monochrome rendering remain completely unchanged.
2. In `packages/render/src/sequence.ts` and `parrotfishCore.ts`, gate all new
   Anemone `uml-sequence` polish (header/activation corner elevation, refined
   fragment/note styling, high-contrast lifelines) behind opt-in theme fields
   absent on monochrome themes (e.g., `theme.participantHeaderFill !== undefined`)
   so **`lowfi` and `hifi` sequence SVG output stay byte-identical** to
   pre-Slice-30 baseline.

### `AC-30.6` — Plain-Text Fidelity (`textRenderer`)

1. `packages/render/src/textRenderer/notations.ts` resolves
   `renderSymbolId(node, notation)` instead of switching solely on raw
   `node.type` (honoring explicit `[symbol: "..."]` overrides and aliases while
   falling back to `node.type`; note user-defined `local.*` symbols remain
   labeled boxes under `text.artwork.ignored` since `notationNode` takes no
   document catalog).
2. `packages/render/src/textRenderer/sequenceText.ts:11–19` handles both real
   data shapes cleanly (GraphIR 3 `GraphIR['interaction']` has no `regions`,
   nested `fragments`, or note-frame ancestry!):
   - When `graph` is a `SequenceGraph` carrying `sourceTimeline028` or
     `recursiveFragments028`, traverse those trees (nested fragments/operands,
     activations, regions, and note-frame ancestry).
   - When only GraphIR 3 `graph.interaction` is present, render flat
     `interaction.activations` spans alongside flat `fragments`/`notes`.
3. `packages/render/src/textRenderer/textScene.ts:25–30` and
   `packages/render/src/textRenderer/cellLayout.ts:10,18`:
   - Treat `LEFT` as horizontal (`direction === 'RIGHT' || direction === 'LEFT'`)
     and forward `LEFT` into ELK `defaults.direction` in `cellLayout.ts`.
   - Sort positioned siblings descending on `x` for `LEFT` (and descending on
     `y` for `UP`) to preserve authored reading order.
   - Update `packages/render/test/textRendererCraft0220.test.ts:32–46`
     explicitly to reflect `LEFT` horizontal compaction (keeping `DOWN`/`UP`
     vertical).
4. `packages/render/src/textRenderer/index.ts:35`: track a dedicated
   `skipCompactLayout` boolean separate from `diagnostics` so
   `textRenderer.test.ts:38` and `textRendererCraft0220.test.ts:25–29`
   (`text.geometry.ignored` under strict/non-direction layout) stay green while
   nodes carrying **only** `@ (x, y)` `node.position` still compact in comment
   mode (`dimensions`, `pinned`, `labelPlacement`, `route`, `constraint`,
   `arrangement`, and non-direction `layout` options still skip compaction).

### `AC-30.7` — Browser Payload Budget & Chromium True-Font Light/Dark PNG Rubric

1. `@coral-viz/browser` `test/bundle.test.ts` passes: gzip-9 IIFE & ESM
   `<= 900 KiB` (target `<= 855 KiB`), exact `2` WOFF2 faces.
2. Headless Chromium renders Light & Dark PNGs with true bundled fonts across
   all **`13` notations** under `anemone` (plus `sketch` and `uml-sequence`
   `lowfi`/`hifi` checks), scored `>= 4.5/5.0` mean against the
   `visual-communication-design` / `anemone-diagram-design` rubric (`0` Tier-1
   defects, `0` clipped labels, `0` dangling filters, `0`
   `edge-text-crossing`).

## 3. File Ownership & Blast Radius

| Package | Owned Files | Out of Scope |
| --- | --- | --- |
| `@coral-viz/render` | `src/index.ts`, `src/parrotfishCore.ts`, `src/visualStyle028.ts`, `src/renderScene028.ts`, `src/sequence.ts`, `src/svg/serialize.ts`, `src/textRenderer/{index,notations,sequenceText,textScene,cellLayout}.ts`, `test/*` | `src/symbols/*` (`0 B` diff), `src/notations/*`, `src/layout/*` (Slice `60`), `src/drawingPrimitives028.ts`, `src/svg/projectScene028.ts` |
| `@coral-viz/viz` | `src/components/SpatialSceneSvg028.tsx`, `src/components/SequenceDiagram.tsx`, `src/compatibility/EndpointMarkerDefinitions.tsx`, `src/editor/CoralEditor.tsx`, `test/*` | `ShapeRenderer.tsx`, `SymbolNode.tsx` (unchanged from Slice `20`) |
| `@coral-viz/diagram-editor` | `src/components/CanvasPane.tsx`, `test/*`, `e2e/slice30-visual-craft.spec.ts` | `catalog.json` (Slice `70`), `StencilDock.tsx` |

## 4. Key Pitfalls & Mitigations

1. **`EndpointMarkerDefinitions.tsx` path:** Lives at
   `packages/viz/src/compatibility/EndpointMarkerDefinitions.tsx`.
2. **`lowfi`/`hifi` `uml-sequence` byte-equality:** Capture baseline SVGs
   before editing `sequence.ts` or `parrotfishCore.ts`; guard all Anemone
   sequence styling behind opt-in theme properties absent on monochrome themes.
3. **Edge-label z-order vs SVG tests:** Reorder in both
   `prepareSpatialScene028` and `serializePreparedSpatialScene028`; keep shafts
   in primary `<g data-coral-edge="${id}">` and preserve
   `parrotfish0214.test.ts:119`.
4. **Option A clipart-to-card (`0 B` in `symbols/*`):** Transform only the `12`
   non-container bespoke shapes inside `fitBox`, excluding `pipe`, `classifier`,
   `artwork029`, and `cylinder` (`vpc.db` test lock).
5. **Existing test updates enumerated explicitly:**
   `parrotfish0214.test.ts:464,637,639,655` (WCAG contrast token updates) and
   `textRendererCraft0220.test.ts:32–46` (`LEFT` horizontal compaction).
6. **Zero symbol-file churn:** `git diff --stat -- packages/render/src/symbols/`
   must be empty (`0 B`).

## 5. TDD RED -> GREEN Test Matrix, E2E & Visual Rubric

1. **Baseline capture before edits:** Record pre-Slice-30 `lowfi` and `hifi`
   `uml-sequence` SVG strings/SHA-256 digests in the new test fixture.
2. **RED tests first (observed failing before production edits):**
   - Programmatic WCAG contrast tests (`>= 4.5:1` text, `>= 3.0:1` UI borders/
     lifelines across all light/dark palettes, accents, and sequence strokes) +
     luminance `isDark` (incl. unparseable/named fallback returning `false`).
   - `spatialSceneEffectDefs0221` (wider `-16/-18/132/144`, conditional filter
     emission) + `SpatialSceneEffectDefs0221` + `CanvasPane` `<defs>`/`background0214`/
     `canvasPattern0216` (`pitch` -> `gap`) + `CoralEditor` `renderStyle`/`theme`/
     `parrotfish`/`<SequenceDiagram>` + `EndpointMarkerDefinitions`
     `markerSize028`.
   - Edge-label z-order above non-container nodes in both `scene.parts` and
     serialized SVG (while shafts stay in primary `<g data-coral-edge>`).
   - `48` duotone `ICON_GLYPHS` count/validity, Option A `12`-shape
     clipart-to-card (excluding `pipe`/`data-pipeline` & `vpc.db` cylinder), and
     native `infrastructure` provider pills (`0` `edge-text-crossing`).
   - `visualContour028` `lowfi` organic contours (string AND `ShapeDefinition`
     input) preserving compass anchors + `@diagram sketch` under `anemone`
     organic contours + `#FAF8F4` paper (preserving `Coral Inter` typography).
   - Pure `parrotfishCore.ts` `erd`/`uml-class` Anemone cell sub-runs (`PK`/`FK`/
     `UK` pills, visibility colors, zebra bands, right-aligned type tokens) +
     `lowfi`/`hifi` `uml-sequence` byte-equality test.
   - `textRenderer` tests (`renderSymbolId`, `SequenceGraph` `sourceTimeline028`/
     `recursiveFragments028` + flat GraphIR 3 `interaction.activations`, `LEFT`
     horizontal & descending order, `@ (x, y)`-only `compactLayout` with
     `text.geometry.ignored` preserved).
3. **GREEN & Workspace Gates (all exit `0`):**
   - `npm run build`
   - `npm run api-compat`
   - `npm run test:run -w @coral-viz/render` (incl. `catalogDigest028.test.ts` +
     `edition0217StateVisual.test.ts` + Slice 30 tests)
   - `npm run test:run -w @coral-viz/viz`
   - `npm run test:run -w @coral-viz/diagram-editor`
   - `npm run test:run -w @coral-viz/browser -- test/bundle.test.ts`
     (`<= 855 KiB` target / `<= 900 KiB` cap, `2` WOFF2 faces)
   - `git diff --stat -- packages/render/src/symbols/` -> empty (`0 B`)
4. **Playwright E2E & Chromium True-Font Light/Dark PNG Rubric:**
   - `e2e/slice30-visual-craft.spec.ts`: live-canvas `url(#...)` filter
     resolution (`0` dangling IDs), `#FAF8F4` sketch background in live editor,
     `EndpointMarkerDefinitions` marker sizing.
   - Render `26` true-font Light & Dark PNGs (`13` notations under `anemone`)
     into session scratch dir, inspect visually, and record per-notation rubric
     scores (`>= 4.5/5.0` mean, `0` Tier-1 defects).
