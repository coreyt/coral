# Coral 0.2.21 — Slice 30 Status Record

Status: **Complete & Approved (`AC-30.1`–`AC-30.7`)** — implemented and verified
on branch `dev/0.2.21` in `/mnt/data/worktrees/dev-0.2.21` above base SHA
`8e4096eefc952ff4137697c6598b4f461aeb4fbe` (Slice 20). All nine protected paths
remained `0 B` diff.

## 1. Completed Scope

- **`AC-30.1` (Shared `<defs>`, Live-Canvas Parity & `CoralEditor`):**
  - Exported `spatialSceneEffectDefs0221` (locked `-16%/-18%/132%/144%` shadow
    filter region, conditional filter emission, dot pattern descriptor) and
    mounted `<SpatialSceneEffectDefs0221>` in `SpatialSceneSvg028`, `CanvasPane`,
    and `CoralEditor` (`position: 'absolute'`, `background0214`, and
    `canvasPattern0216` `pitch -> gap` / `color` / `opacity`).
  - Added optional `parrotfish?: ParrotfishModelInput` on `SequenceDiagramProps`
    (preserving `theme?: SequenceTheme`); wired `renderStyle`, `theme`,
    `parrotfish`, `<SequenceDiagram>` dispatch, `settledScene028` cache key,
    `baseStyle`, and `renderTheme028` in `CoralEditor`.
  - Replaced hardcoded `10×10` in `EndpointMarkerDefinitions` with
    `markerSize028(definition.marker)`.
- **`AC-30.2` (Edge-Label Z-Order, WCAG Contrast & Luminance `isDark`):**
  - Deferred `edge-label`/`endpoint-label` parts after non-container nodes in
    `spatialPartManifest028` (`0 -> 1 -> 2 -> 3` `layerRank`) and emitted a
    trailing `<g data-coral-edge="${id}" data-coral-edge-layer="labels">` while
    keeping shafts in primary `<g data-coral-edge="${id}">`.
  - Brought light `hifi`/`MONO_LIGHT` `softInk` (`#57606a`), light `k8s` ink
    (`#2553c4`), light `containerStroke`/`containerLabelStroke`/`block`/
    `external` (`#708095`), dark `containerStroke` (`#5a6f91`), dark
    `containerLabelStroke` (`#64748b`), dark `sketch` `containerStroke`
    (`#78716c`), all `11` `ACCENT_RAW.dark.*.border` tokens, and light/dark
    Anemone sequence strokes to WCAG `>= 4.5:1` text / `>= 3.0:1` UI contrast.
  - Replaced brittle hex-prefix `isDark` in `sequence.ts` with WCAG relative
    luminance (`< 0.179`, unparseable/named returning `false`).
- **`AC-30.3` (48 Duotone Icons, Option A Clipart-to-Card & Infra Pills):**
  - Expanded `ICON_GLYPHS` from `12` to `48` cohesive `24×24` duotone paths.
  - Unified `accent`, `icon badge`, and `provider pill` gates behind
    `isAnemoneCardShape(rn, model.name === 'anemone')` for the `12`
    non-container bespoke clipart shapes (excluding `pipe`/`data-pipeline`,
    `classifier`, `artwork029`, and `cylinder`/`vpc.db`), with compact and
    horizontal `fitBox` layouts, `topAccentClearY` clearance, and
    `anemone-native-glyph-badge` text-overlap guarding.
- **`AC-30.4` (Tactile `@diagram sketch` & `lowfi` Organic Contours):**
  - Fixed `visualContour028` to switch on `installed.id` and added organic
    compass-anchor-preserving contours for `cloud`, `note`, `cylinder`,
    `hexagon`, `trapezoid`, `triangle`, `actor`, and rounded `rectangle`
    (`visualOverdraw028` rounded-rect check preserved `=== []`).
  - Decoupled `contourStyle` from typography/sizing so `@diagram sketch` under
    `anemone` (or `parrotfish: 'anemone'`) gets organic `'lowfi'` contours plus
    `#FAF8F4`/`#161513` paper while preserving `Coral Inter` typography.
- **`AC-30.5` (Structured `erd`/`uml-class` Cells & Mono Sequence Parity):**
  - Added pure `parrotfishCore.ts` Anemone `erd`/`uml-class` zebra row tints,
    `PK`/`FK`/`UK` pills, visibility colors, and right-aligned type tokens
    inside existing compartment bounds (`0` edits to `drawingPrimitives028.ts` or
    `svg/projectScene028.ts`).
  - Gated Anemone `uml-sequence` polish behind opt-in theme fields so all four
    monochrome `lowfi`/`hifi` × light/dark SHA-256 digests stayed byte-identical.
- **`AC-30.6` (Plain-Text Fidelity):**
  - Fixed `textRenderer/notations.ts` (`arch-actor`, `arch-external-system`,
    `data-`/`arch-`/`infra-` prefixes) and threaded `0.2.14+` edition catalog
    from `textRenderer/index.ts`.
  - Traversed `SequenceGraph.sourceTimeline028`/`recursiveFragments028` and flat
    GraphIR 3 `interaction.activations`, hoisting `activeFrames` so cross-scope
    `activation-end` unwinds outer frames cleanly.
  - Enabled `LEFT` horizontal compaction (with descending `LEFT`/`UP` sort and
    bent/fanout `shiftedLeftStart` corner guard) and separated
    `skipCompactLayout` from `text.geometry.ignored` diagnostics.

## 2. Independent Pro-Tier Adversarial Reviews

- **Design Review (`7b7e41ae-139f-4182-9ba9-cd3cee25e947`):** Initial
  `REQUEST_CHANGES` (`4 P1`, `7 P2`, `4 Nit`) -> `FIX-1` in
  [slice-30/plan.md](../slice-30/plan.md) -> **`APPROVE`** (applied `#708095`
  light `containerLabelStroke`/`containerStroke` WCAG note).
- **Code & Verification Review (`e60f131d-6c8b-499f-bccc-7f3601512e69`):**
  Initial `REQUEST_CHANGES` (`0 P1`, `3 P2`, plus Nits) -> `FIX-1` resolved
  `P2-1` (`notations.ts` IDs/prefixes + `0.2.14` catalog threading), `P2-2`
  (`cellLayout.ts` `LEFT` fanout corner), `P2-3` (`isAnemoneCardShape`
  `model.name === 'anemone'` guard), `Nit-4` (`activeFrames` hoist), `Nit-5`
  (light `containerLabelStroke` `#708095`), and `Nit-6` (`compactClipartCard`
  `height >= 44`, `parrotfish: 'anemone'` sketch contours) -> **`APPROVE`**.

## 3. Verification Evidence

| Check | Command | Observed Result |
| --- | --- | --- |
| Workspace build | `npm run build` | **PASS** (exit `0`, all `6` packages) |
| API & GraphIR compat | `npm run api-compat` | **PASS** (exit `0`; `api-compat` `62/62`, `graphir-adoption` `16/16`, `typecheck` `6/6`) |
| Render tests & digests | `test:run -w @coral-viz/render` | **PASS** (exit `0`; `145/145` files, `3242/3242`; `slice30VisualCraft` `23/23`, `catalogDigest028` `10/10`, `edition0217StateVisual` `6/6`, `renderScene028` `71/71`, `svg` `50/50`, `userSymbolLabelRegression029` `36/36`, `parrotfish0214` `17/17`, `textRendererCraft0220` `11/11`) |
| Viz tests | `test:run -w @coral-viz/viz` | **PASS** (exit `0`; `53/53` files, `942/942`) |
| Diagram editor tests | `test:run -w @coral-viz/diagram-editor` | **PASS** (exit `0`; `151/151` files, `2478` passed, `2` skipped) |
| Browser payload | `test:run -w @coral-viz/browser -- test/bundle.test.ts` | **PASS** (exit `0`; `22/22`; gzip-9 IIFE `831.4 KiB`, ESM `831.4 KiB` <= `855 KiB` target, `2` WOFF2 faces) |
| Playwright E2E | `playwright test e2e/slice30-visual-craft.spec.ts` | **PASS** (exit `0`; `3/3` in `5.9s`, `0` dangling filters, `#FAF8F4` sketch canvas, `14×14` markers) |
| Protected paths | `git diff --stat` (`9` protected paths) | **PASS** (`0 B` diff across all `9` paths) |
| Banned terms | Banned architecture acronym `rg` scan | **PASS** (`0` hits in diff `+` lines & new files) |

### Byte-Identical `lowfi`/`hifi` `uml-sequence` SHA-256 Digests

- `lowfi light`: `70209cd7d4ae6b8ddfa3125c494ef5a8f18ae34aad155837b5d9c4c6ba38474c`
- `lowfi dark`: `a3636f0c48e80136c836b931ce4044a650a1c05dd35b96c3cc518cc21bb91e9c`
- `hifi light`: `b602ca7654baa3e25aaa84a9620484ada3d8a8ceace42c356530a0bdf6b9ec4f`
- `hifi dark`: `0ac4558b9245fb0c1cae77991ec46ed8bf739b34a02a8c3c71a373fafee309ca`

### Re-Baselines Verified Before Update

- `userSymbolLabelRegression029.test.ts`: `14/36` unchanged; `12/22` edge-label
  fixtures matched exact prior SHA-256 byte-for-byte after moving
  `data-coral-edge-layer="labels"` back into `<g data-coral-edge>`; `8/22`
  differed solely on `lowfi` organic rounded-rect curves; `2/22`
  (`architecture-ports`) combined both plus organic cylinder curves.
- `svg.test.ts:277` asserts exact `hifi` path plus organic `lowfi` contour;
  `nodeLabelPlacement028.test.ts:37` uses `toBeCloseTo(..., 10)` for `4e-14`
  IEEE-754 ULP shift under `lowfi` cylinder bounds.

### Chromium True-Font Light/Dark PNG Rubric (`26` PNGs, Mean `4.62/5.0`)

All `26` renders (`13` notations × Light/Dark under `anemone`): `dangling: 0`,
`edgeTextCrossings: 0`, `tier1Issues: 0`, `loadedFonts: ["Coral Inter"]`.
Scores: `architecture` `4.8`, `infrastructure` `4.8`, `flowchart` `4.8`,
`uml-class` `4.7`, `uml-state` `4.7`, `uml-sequence` `4.7`, `data-engineering`
`4.7`, `block` `4.6`, `code` `4.6`, `sketch` `4.6`, `bpmn` `4.5`, `erd` `4.4`
(short-edge `0..*` halo near `places` pill — layout Slice `60`), `aiml` `4.4`
(hexagon interior sparse — Slice `50` Option B).

## 4. Non-Blocking Follow-Ups & Next Rotation Checkpoint

- Minor non-blocking notes: `visualContour028` `<= 0.22px` drift on non-cardinal
  `note`/`triangle` anchors, `uml-state-composite` light `#94a3b8` stroke,
  `mkSubText` font ascent metrics, and activations opened inside a fragment
  frame in `sequenceText.ts`.
- **Mandatory session rotation checkpoint reached (post-Slice-30).** Next
  prerequisite before locking **Slice 40**: coordinate `@graph-ir/core@0.2.5`
  (owner-approved Spike S2 **Option B** — optional `label?: string` on
  `lost`/`found` + typed `uml-state` behavior contract in GraphIR 4).
