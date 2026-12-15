# Coral `0.2.18` / `0.2.20` Plan: Editor Pane/Zoom Overhaul & Stencil Palette

Status: Split across **Coral `0.2.18` (Step 1)** and **Coral `0.2.20` (Step 2)**
(updated `2026-11-28` on `dev/0.2.18` following `0.2.17` release closure).

## 1. Objective

Deliver a spacious, visual-first editing experience in
`@coral-viz/diagram-editor` across two cleanly sequenced even releases:

1. **Step 1 (`0.2.18`) — Editor Pane, Chrome & Default Zoom Overhaul:** Reclaim
   canvas space immediately alongside the in-repo website bootstrap, deep-linked
   examples (`#3`), and starter `My Icons` packs (`#7`) by collapsing the bottom
   panel by default, making the DSL source pane collapsible and narrower,
   merging redundant bottom chrome, and recalibrating initial `fitView` padding
   and zoom caps.
2. **Step 2 (`0.2.20`) — Notation-Scoped Drag-and-Drop Stencil Palette (V1):**
   Add a collapsible, keyboard-accessible stencil dock scoped to the active
   diagram notation (including `0.2.8`, `0.2.14`, and `0.2.17` editions plus
   `0.2.18`'s `My Icons` starter packs and document `@symbol` entries)
   supporting drag-to-canvas placement with atomic `@ (x, y)` authoring and
   click/keyboard insertion parity ahead of the `0.2.20` forked website
   technical preview (with the primary `Show HN` launch anchored at `0.2.26`).

## 2. Step 1: Pane Sizes, Chrome & Default Zoom Overhaul

### 2.1 Current Space Bottlenecks (Audited on `0.2.17`)

- `BottomPanel` opens expanded by default (`bottomCollapsed: false`,
  `bottomHeightPx: 220` in
  [workspacePreferences.ts](../../packages/diagram-editor/src/workspacePreferences.ts)).
  Combined with `AppHeader` (`50px`), `.coral-document-summary` (`28px`), and
  the horizontal splitter (`7px`), fixed vertical chrome consumes `305px` (~38%
  of a `1280x800` viewport).
- `EditorPane` (Source) defaults to `sourceWidthPercent: 34` (`435px` on
  `1280px`) and is not collapsible in
  [AppView.tsx](../../packages/diagram-editor/src/AppView.tsx). Adding a left
  stencil rail without making Source collapsible would leave `< 300px` of
  unobstructed canvas when the `320px` Properties overlay opens.
- Initial `fitView` in
  [CanvasPane.tsx](../../packages/diagram-editor/src/components/CanvasPane.tsx)
  uses `FIT_VIEW_OPTIONS = { padding: 0.2 }` (20% margin per side = 40% lost on
  each axis), does not apply `controlSafeFitPadding` on load, and has no
  `maxZoom` cap (allowing small diagrams to scale up to `200%`).

### 2.2 Planned Changes (Step 1)

1. **Default-collapsed bottom panel (`bottomCollapsed: true`):** Start at the
   `30px` tab strip with a live error/warning count badge on the `Diagnostics`
   tab; auto-expand when the user clicks a tab or activates an error action.
   Reclaims `+190px` of vertical canvas height on load.
2. **Collapsible, slimmer Source pane:** Make `Panel id="source"` collapsible
   (header toggle pill and `Ctrl/Cmd+B` shortcut), reduce default
   `sourceWidthPercent` from `34` to `26` (`minSize: 220`), and persist the
   collapsed state in workspace preferences (version bump or additive field
   migration in `workspacePreferences.ts`).
3. **Recalibrated initial `fitView` & viewport defaults:**
   - Update `FIT_VIEW_OPTIONS` from `{ padding: 0.2 }` to
     `{ padding: 0.08, maxZoom: 1.0 }`.
   - Apply `controlSafeFitPadding(canvasRect, overlays, 24)` on initial
     document load (matching the manual Fit control in
     [fitInsets.ts](../../packages/diagram-editor/src/fitInsets.ts)).
   - Initialize blank documents (`nodes.length === 0`) at `zoom: 1.0` so the
     first dropped stencil renders at true `100%` scale.
4. **Compact chrome:** Merge `.coral-document-summary`
   (`Coral DSL · N nodes · M edges · notation`) onto the right side of the
   `30px` collapsed `BottomPanel` tab strip and trim `AppHeader` height from
   `50px` to `44px` (`+34px` additional vertical canvas space).

### 2.3 Target Canvas Area Budget

| Viewport & mode | `0.2.17` baseline (`W x H`) | `0.2.20` target (`W x H`) | Gain |
| --- | --- | --- | --- |
| `1280x800` (Source + Stencils open, Bottom collapsed) | `838 x 495` (no stencils) | `742 x 719` | +29% area |
| `1280x800` (Visual mode: Source collapsed, Stencils open) | Unavailable | `1077 x 719` | +87% area |
| `1440x900` (Source + Stencils open, Bottom collapsed) | `943 x 595` (no stencils) | `862 x 819` | +26% area |
| `1024x768` (Narrow: tabbed Source/Stencils rail) | `669 x 463` | `757 x 687` | +68% area |

## 3. Step 2: Notation-Scoped Drag-and-Drop Stencil Palette (V1)

### 3.1 Existing Foundations to Reuse

- Palette entries and whole-tag search: `SymbolPaletteEntry029`,
  `getSourceSymbolPaletteEntries029`, and `searchSymbolPaletteEntries029` in
  [authoringModel.ts](../../packages/diagram-editor/src/authoringModel.ts).
- Vector thumbnails: `ShapeRenderer` and `UserSymbolArtwork029` (already used
  in
  [AuthoringDialog.tsx](../../packages/diagram-editor/src/AuthoringDialog.tsx)).
- Byte-preserving edits & projection: `appendSourceOwnedNode028` and
  `setSourceOwnedNodePosition028` in
  [sourceOwnedEdits028.ts](../../packages/diagram-editor/src/sourceOwnedEdits028.ts),
  plus React Flow `screenToFlowPosition` in `CanvasPane.tsx`.

### 3.2 Planned Changes (Step 2)

1. **Edition-aware stencil catalog:** Update `sourceNodeWords028` in
   [useEditorController.ts](../../packages/diagram-editor/src/useEditorController.ts)
   to resolve approved type words across `0.2.8`, `0.2.14`
   (`approvedNotationTypeWords0214`), and `0.2.17`
   (`approvedNotationTypeWords0217`) so `@diagram architecture`,
   `@diagram infrastructure` (25 cloud primitives with category filtering),
   `@diagram erd`, expanded `@diagram block`, and visual `@diagram uml-state`
   expose their complete stencil sets alongside `My Icons` and document
   `@symbol` definitions.
2. **Responsive collapsible stencil dock:**
   - **Wide viewports (`>= 1280px`):** Collapsible `188-200px` left rail beside
     the canvas (2-column icon + short label grid, sticky search input,
     category chips for dense notations, collapsible `My Icons` section),
     collapsing to a `36px` rail toggle or `+ Shapes` edge button.
   - **Narrow viewports (`800-1279px`):** Unified tabbed left sidebar
     (`[Source | Stencils]`) or dismissible canvas-left drawer so canvas width
     stays `>= 520px`.
3. **Atomic drag-and-drop & keyboard insertion parity:**
   - Dragging a stencil onto `CanvasPane` uses a dedicated MIME payload
     (`application/x-coral-stencil`) or pointer-drag overlay isolated from the
     shell's file-drop handler (`handleShellDrop` in `useEditorController.ts`).
   - Dropping computes `screenToFlowPosition(dropPoint)` offset by half the
     stencil's `defaultSize` (centered on cursor) and executes
     `appendSourceOwnedNode028` + `setSourceOwnedNodePosition028` in **one
     atomic `commitSourceEdit029` transaction** (one Undo/Redo step).
   - **Locked Decision (Owner Decision #3):** `@ (x, y)` by default, with
     `Shift`-drop (or `Shift+Enter` / `Shift+Space` / `Shift`-click) appending
     `pinned`.
   - Clicking or pressing `Enter`/`Space` on any stencil tile inserts the node
     without requiring a pointer drag, preserving full keyboard operability.
4. **Special diagram & read-only states:**
   - `uml-sequence` (`SequencePane`): show `participant` and `actor` stencils
     with click/drop-to-append semantics.
   - Read-only foreign imports (`mermaid`, `dot`, `plantuml`) and
     `sourceErrorsLocked`: disable stencil tiles with a clear inline cue
     ("Convert to Editable Coral" or "Fix syntax errors to place stencils").
5. **Documentation & capability truth updates:**
   - Update
     [place-and-edit-objects.md](../../docs/use/how-to/place-and-edit-objects.md)
     (replacing the statement that Coral ships no notation palette or
     drag-to-create interaction) and `scripts/fixtures/capability-matrix.json`
     so `check:docs` and `test:capability-truth` remain aligned.

### 3.3 Explicit Follow-Up Scope (Post-V1)

- Dropping directly inside non-`group` containers (architecture `boundary`, cloud
  `vpc`/`subnet`/`cluster`, `uml-state` `composite`) requires generalizing the
  `parent.type === 'group'` guard in `sourceOwnedEdits028.ts` and computing
  parent-local coordinates; track as V2 polish if not folded into `0.2.20`.

## 4. Acceptance Criteria & Verification

- **AC-1 (Canvas area & defaults):** Clean startup opens with `BottomPanel`
  collapsed (`30px`), Source pane collapsible at `26%`, initial `fitView`
  respecting `padding: 0.08`, `maxZoom: 1.0`, and `controlSafeFitPadding`, and
  blank documents opening at `100%` zoom.
- **AC-2 (Edition-aware catalog):** Switching across `architecture`,
  `infrastructure`, `erd`, `flowchart`, `uml-state` (`0.2.17`), `uml-class`,
  `uml-sequence`, and `My Icons` shows exact edition-valid stencils with search
  filtering.
- **AC-3 (Atomic drag-drop & Undo):** Dragging any bundled or `My Icons`
  stencil onto the canvas inserts the exact Coral declaration with `@ (x, y)`
  at the projected drop center in one Undo step, without triggering file-open
  drop handling.
- **AC-4 (Keyboard & accessibility parity):** Full keyboard navigation and
  `Enter`/`Space` insertion work across the stencil dock; `uml-sequence`,
  foreign imports, and syntax-locked documents behave safely.
- **AC-5 (Workspace gates):** `npm run build`, `npm test`, `npm run lint`,
  `npm run lint:md`, `npm run check:docs`, `npm run test:capability-truth`, and
  Playwright editor layout/drag-drop specs pass on `0.2.20`.
