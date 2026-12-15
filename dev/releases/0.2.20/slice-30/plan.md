# Coral 0.2.20 — Slice 30 Plan: Notation-Scoped Drag-and-Drop Stencil Palette V1

Status: **Approved — Ready for TDD Execution** on
branch `dev/0.2.20` in `/mnt/data/worktrees/dev-0.2.20` (`HEAD` `82881301`),
implementing Slice 30 of [0.2.20 Release Plan](../plan.md) after
[Slice 20 Status](../status/slice-20.md).

## 1. Purpose, Scope & Traceability

Slice 30 ships Step 2 of
[editor-stencil-palette-and-layout.md](../../../designs/editor-stencil-palette-and-layout.md):
a responsive, collapsible, edition-aware **Stencil Palette** (`StencilDock`)
supporting pointer drag-and-drop and keyboard placement across bundled
notation library symbols, document `@symbol` definitions, and imported `My
Icons` entries, without affecting Step 1 layout invariants (`bottomCollapsed:
true`, `sourceWidthPercent: 26`, `fitView`, `<= 900 KiB` browser payload, or
`0.2.8`–`0.2.17` frozen catalog digests).

| Requirement / Decision | Slice 30 Deliverable | Primary Verification |
| --- | --- | --- |
| Locked Decision #3 | Default drag-and-drop / click / keyboard symbol placement emits unpinned `@ (x, y)` source coordinates; `Shift`-drop / `Shift+click` / `Shift+Enter` appends `pinned` immediately after `)`. | `sourceOwnedEdits028`, `useEditorController`, `e2e/slice30-stencil-palette.spec.ts` |
| `UN-01`, `REQ-C1` | Forward `activeNotationEdition` into `getSourceSymbolPaletteEntries029`; deduplicate `'group'`; collapse `infrastructure` (`19` bundled symbols across `38` type words + `group`) and other notation aliases into canonical tiles with curated categories; keep `uml-sequence` scoped to `participant`/`actor`. | `authoringModel` / `symbolPalette029` / `StencilDock.test.tsx`, `useEditorController.test.tsx` |
| `UN-03`, `REQ-C2`, `REQ-D2` | Collapsible `<StencilDock>` inside `.coral-canvas-stage`, `CORAL_STENCIL_MIME` (`application/x-coral-stencil`) drop isolation from file opens, `CanvasPane` `screenToFlowPosition` + `SequencePane` drop, V1 top-level / `blockClose`-checked placement, atomic 1-Undo edit, keyboard parity without double-activation, accurate read-only cues. | `StencilDock.test.tsx`, `CanvasPane` tests, `e2e/slice30-stencil-palette.spec.ts`, `e2e/slice30-layout-overhaul.spec.ts`, `e2e/acceptance028-visual-accessibility.spec.ts` |
| `UN-05`, Contract & Docs | Update `place-and-edit-objects.md`, `interface-regions.md`, `keyboard-shortcuts.md`, `get-started.md`, `canvas-object-creation.md`, `editor-stencil-palette-and-layout.md`, `documentation-style.md`, `check-docs-structure.mjs`, `canvas-creation-contract.test.mjs`, and `capability-matrix.json` using verbatim UI names (`Stencil Palette`) and `notation library` / `symbol` prose. | `npm run lint:md`, `npm run check:docs`, `npm run test:capability-truth`, `node --test scripts/canvas-creation-contract.test.mjs` |
| Budgets & Core Craft lock | `0 B` diff in `packages/render/src/symbols/*` and all of `packages/render/**`, `0` syntax/grammar changes, `0 B` growth in `@coral-viz/browser` (`818.2 KiB <= 900 KiB`, 2 WOFF2 faces), exact `8`/`9`-key `coral.workspace.v1` contract untouched. | `npm run api-compat`, `@coral-viz/browser -- test/bundle.test.ts`, `workspacePreferences.test.ts` |

## 2. Workstream Designs & Contracts

### 2.1 Workstream A — Pin-Aware Atomic Placement & Edition-Aware Stencil Catalog

1. **Pin-Aware Position & Atomic Placement Helpers
   (`packages/diagram-editor/src/sourceOwnedEdits028.ts`):**
   - Extend `setSourceOwnedNodePosition028(source, nodeId, position, options?)`
     with optional `options?: { pinned?: boolean }`:
     - Notice `CandidateNodeSyntax['position']` (`candidate028.ts:47`) records
       only `{ marker, x, y }`, **not** the closing `)` offset. Always scan
       forward in `source` from `authored.y.range.end.offset` past optional
       horizontal whitespace to find the exact closing `)` index `closeParen`
       (never splice inside `)`!).
     - After `closeParen`, inspect any immediate `[ \t]+pinned\b` token (ending
       at `pinEnd` before `{`, `//`, `/*`, newline, or EOF):
       - `options?.pinned === undefined`: keep existing `pinned` state intact
         and replace only `x`/`y` spans (preserving existing behavior).
       - `options?.pinned === true`: insert `' pinned'` right after
         `closeParen` when unpinned (retaining `{}` / `{` / comments), and set
         `pinned = true` before `canonicalJson` equivalence check.
       - `options?.pinned === false`: remove any existing `[ \t]+pinned\b`
         token right after `closeParen` and `delete expectedNode.pinned` when
         authored, or emit unpinned ` @ (x, y)` on unpositioned nodes (Locked
         Owner Decision #3).
   - Add pure helper `appendSourceOwnedNodeAtPosition0220(original, input,
     position?, options?)`:
     - Guard optional `input.parentId`: look up `syntax` in
       `parseInstalledDocument028(original).syntax.statements` AND semantic
       `parent = findNode(before.graph.nodes, input.parentId)`; keep `parentId`
       ONLY when `parent?.type === 'group' && syntax?.kind === 'node' &&
       Boolean(syntax.blockClose)` (and not inline brace), otherwise omit
       `parentId` so drops onto/near non-`group` containers (`vpc`, `boundary`,
       `composite`), brace-less `group` declarations, or leaf nodes fall back
       cleanly to top-level placement.
     - V1 canvas drops do **not** supply `parentId`: drops always emit top-level
       declarations using world flow `@ (x, y)` coordinates, avoiding
       world-vs-parent-local coordinate mismatch (`sourceOwnedEdits028.test.ts:11-24`).
       If an internal caller explicitly supplies a valid braced `parentId`, it
       is responsible for passing parent-local `position`.
     - Executes `appendSourceOwnedNode028` (including `prepareLocalSymbol029`
       for `My Icons` library `@symbol` + `@coralVersion "0.2.9"`) and, when
       `position` is defined and the projected graph has no `interaction`
       (non-`uml-sequence`), immediately calls
       `setSourceOwnedNodePosition028(draft, qualifiedId, position, options)`
       so `commitSourceEditWithResult029` commits **one atomic Undo/Redo step**.

2. **Edition-Aware, Deduplicated Catalog (`authoringModel.ts` +
   `useEditorController.ts`):**
   - **Forward `edition` to `documentCatalog029`:** Extend
     `getSourceSymbolPaletteEntries029` with optional
     `options?: { edition?: string; deduplicateSymbols?: boolean }`, forwarding
     `options?.edition` into `documentCatalog029(notation, definitions, edition)`
     (`authoringModel.ts:163`). Pass `activeNotationEdition` inside BOTH
     `symbolEntries029` (`7743`, plus `libraryCatalog` `7738`) and the new
     unconditional `stencilEntries0220` memo so `0.2.14` and `0.2.17`
     (`uml-state`, `architecture`, `block`, `erd`, etc.) resolve exact symbol
     names, shapes, and defaults instead of falling back to plain rectangles.
   - **Deduplicate bundled words & collapse aliases:**
     - Always deduplicate `words` (`Array.from(new Set(words))`), fixing
       `'group'` duplication in `sourceNodeWordsForEdition029` (`251`, since
       `approvedTypeWords0214Extra` / `0217` already include `'group'` on
       `block`, `architecture`, `sketch`, and `uml-state`).
     - In `stencilEntries0220` (`deduplicateSymbols: true`), collapse bundled
       type words resolving to the same `symbol.id` (such as `infrastructure`'s
       `38` type words + `'group'` -> **`19` canonical symbols**, and alias pairs
       like `waf`/`firewall`, `compute`/`vm`, `kubernetes`/`k8s`,
       `cloud`/`vpc`/`subnet`/`boundary` -> `infra-boundary`; `architecture`'s
       `actor`/`person`, `loadBalancer`/`gateway`, `boundary`/`group`; `block`'s
       `block`/`box`; `erd`'s `entity`/`table`; `uml-state`'s `composite`/
       `group`) into **one canonical tile per symbol** while merging all
       alias words into that entry's `search` index so typing `'vpc'` or `'k8s'`
       still matches! Disambiguate identical display names (specifically
       `arch-deployable` vs `arch-container` which both have `'Container'` ->
       present `'Container'` for `arch-container` vs `'Deployable (deployable)'`
       in UI without exposing forbidden acronyms).
   - **Zero methodology-acronym leaks & true `defaults`:**
     - Filter out the banned methodology tag inside `searchEntries029` (using a
       private tag-exclusion helper) and NEVER read or render
       `symbol.description` in `authoringModel` / `StencilDock`, keeping
       `packages/render/src/symbols/*` at `0 B` diff.
     - Carry `symbolDefaults?: ShapeDefaults` and `defaultSize` (`{ width:
       symbol.defaults?.width ?? shape.defaultSize.width, height:
       symbol.defaults?.height ?? shape.defaultSize.height }` for bundled;
       `user.outline` bounds for `@symbol`) onto `SymbolPaletteEntry029` so
       `<ShapeRenderer>` thumbnails (`strokeDasharray`, dimensions) and drop
       centering (`24x24` `uml-state` `initial`, `156x74` `arch-system`) match
       rendered nodes.
   - **Curated category buckets (in `authoringModel.ts`):**
     - Map dense notations using curated symbol-ID/tag buckets so **every**
       symbol belongs to at least one category plus `All`:
       - `infrastructure` (`19` symbols): `Compute` (`infra-compute`,
         `infra-container`, `infra-kubernetes`, `infra-function`, `infra-ml`),
         `Data` (`infra-database`, `infra-cache`, `infra-storage`,
         `infra-queue`), `Network` (`infra-users`, `infra-cdn`, `infra-dns`,
         `infra-gateway`, `infra-load-balancer`), `Security` (`infra-waf`,
         `infra-iam`), `Containers` (`infra-boundary`), `Observability & Notes`
         (`infra-monitoring`, `infra-note`).
       - `architecture` (`17` symbols): `Core` (`arch-service`, `arch-actor`,
         `arch-system`, `arch-external-system`, `arch-deployable`,
         `arch-component`, `arch-function`), `Data` (`arch-database`,
         `arch-storage`), `Containers` (`arch-container`,
         `arch-system-boundary`, `arch-container-boundary`), `Network`
         (`arch-load-balancer`, `arch-queue`, `arch-cdn`, `arch-external-api`),
         `Notes` (`arch-annotation`).
   - **Sequence diagram (`notation === 'uml-sequence'`) behavior:**
     - Expose ONLY bundled `participant` and `actor` tiles (`kind: 'bundled'`);
       never expose document `@symbol` or `My Icons` library tiles (honoring
       `MY_ICONS_SEQUENCE_REFUSAL`).

### 2.2 Workstream B — `StencilDock`, Responsive Layout & Drag-and-Drop

1. **Collapsible `StencilDock` UI (`packages/diagram-editor/src/components/StencilDock.tsx`,
   new, `AppView.tsx`, `CanvasPane.tsx`, `SequencePane.tsx`, `visual-system.css`):**
   - **Layout placement & responsiveness:**
     - Mount `<StencilDock>` inside `.coral-canvas-stage` (`display: flex;
       flex-direction: row`) BEFORE `<CanvasPane>` / `<SequencePane>`, keeping
       `#source` at `26%` across `800–1440px`, `.coral-app-header` at `44px`,
       `#bottom` at `30px`, and `workspacePreferences.ts` `8`/`9`-key schema
       untouched.
     - Use a live `window.matchMedia('(min-width: 1280px)')` listener (not
       mount-only width) for initial/auto default: expanded (`188px` docked
       flex column) at `>= 1280px`; collapsed by default at `< 1280px` (`800x600`,
       `1024x768`) to a `36px` left flex rail containing a compact icon-only
       toggle `<button aria-label="Show Stencil Palette">` (`<svg
       aria-hidden="true">` inside — zero padded text `<span>` so `2x` text
       scaling at `1024x768` leaves `scrollWidth === 1024`!).
     - When manually expanded at `< 1280px`, render `<StencilDock>` as a
       dismissible left drawer (`data-coral-canvas-overlay="symbols"`,
       `z-index: 35`, `Escape` / Close button) inside `.coral-canvas-stage`,
       include `[data-coral-canvas-overlay="symbols"]` in
       `collectCanvasOverlayRects` (`CanvasPane.tsx:54-64`), offset
       `SequencePane.tsx:37` `Style` & `CanvasPane.tsx:1043` `visible-update-status`
       left inset dynamically when floating dock is open `< 1280px`, and
       auto-collapse floating `< 1280px` drawer when `Properties panel` opens
       so canvas never shrinks below usable width at `800x600`.
   - **Exact Accessible & UI Names (`DS-UI-002` + `DS-TRM-001` aligned):**
     - Expanded region: `<aside role="region" aria-label="Stencil Palette"
       data-coral-canvas-overlay={floating ? 'symbols' : undefined}>` with
       collapse `<button aria-label="Hide Stencil Palette">` and search input
       `aria-label="Search symbols"` (matching `AuthoringDialog.tsx:362`).
     - Grouped section headings: **`Symbols`**, **`Document Symbols`**, and
       collapsible **`My Icons`**; category chips (`All`, plus notation-specific
       categories above). Never use unbolded UI terms banned by `DS-TRM-001`
       (`stencils`, `Shapes`) in user-visible labels!
     - Command Palette action: **`Toggle Stencil Palette`**
       (`id: 'toggle-stencil-palette'`, `category: 'View'`).
   - **Comprehensive `stencilReadOnlyReason` Cues (`useEditorController.ts`):**
     - Compute `stencilReadOnlyReason` cleanly covering ALL invalid/read-only
       states before falling through:
       1. AI mutation lock (`llmChat.isMutationPending`): `"Wait for the active
          AI change to finish before placing symbols."`
       2. Foreign Mermaid (`dslType === 'mermaid'`): `"Convert to Editable Coral
          to place symbols."`
       3. Foreign DOT / PlantUML (`dslType === 'dot' || dslType === 'plantuml'`):
          `"Edit DOT/PlantUML source or open a Coral diagram to place symbols."`
       4. GraphIR preview (`graphIRPreviewSourceRef.current === dsl`):
          `"GraphIR preview is read-only."`
       5. Missing `@diagram` header / pre-`0.2.8` / empty Coral (`dslType ===
          'coral' && !isAuthored028Source(dsl)`): `"Add a @diagram header to
          place symbols."`
       6. Error-locked or unparsed draft (`sourceErrorsLocked ||
          unparsedUserText !== null`): `"Fix source syntax errors to place
          symbols."`
       7. Edition limitation hint when `notation === 'uml-state' &&
          !editionAdmits0217(activeNotationEdition)` or `notation === 'erd' &&
          !editionAdmits0214(activeNotationEdition)`: show non-blocking edition
          notice (`"Edition 0.2.17 / 0.2.14 adds full visual symbols for this
          notation."`) while still allowing edition-valid `'group'`.
     - When `stencilReadOnlyReason` is non-null: render visible `role="status"`
       cue in the dock, set `aria-disabled="true"` and `draggable={false}` on
       tiles, and decline drag-over/drop.

2. **Isolated Drag-and-Drop (`CORAL_STENCIL_MIME`) & Keyboard Parity
   (`CanvasPane.tsx`, `SequencePane.tsx`, `useEditorController.ts`):**
   - Export `export const CORAL_STENCIL_MIME = 'application/x-coral-stencil';`
     with JSON payload `{ key, kind, typeWord?, symbol?, name, defaultSize }`.
   - **File-Drop Isolation (`useEditorController.ts`):** In
     `handleShellDragOver` (`6171`) and `handleShellDrop` (`6176`), normalize
     `[...(event.dataTransfer?.types ?? [])]` for `DOMStringList` parity: in
     `handleShellDrop`, call `event.preventDefault()` first then return early on
     `CORAL_STENCIL_MIME`; in `handleShellDragOver`, return early on
     `CORAL_STENCIL_MIME` so `shell` never resets `dropEffect = 'none'` or
     opens file errors. Note `handleShellDrop` delegates only `Files` to
     `openFileObject` (`6187`).
   - **`CanvasPane.tsx` Drop Projection (`ReactFlowProvider` Boundary):**
     - Mount a tiny inner component inside `<ReactFlowProvider>` (`1056`) that
       assigns `useReactFlow().screenToFlowPosition` to a shared ref accessed by
       the drop container `<div>` (`1055`).
     - On `onDragOver` / `onDrop`: match `[...(event.dataTransfer?.types ??
       [])].includes(CORAL_STENCIL_MIME)`. When disabled or invalid, omit
       `dropEffect = 'copy'`; when active, call `event.preventDefault()`,
       `event.stopPropagation()`, compute `screenToFlowPosition({ x:
       event.clientX, y: event.clientY }, { snapToGrid: false })`, subtract
       `defaultSize.width / 2` and `defaultSize.height / 2` rounded to integers,
       and call `onDropStencil(payload.key, { x, y }, { pinned: event.shiftKey })`.
   - **`SequencePane.tsx` Drop Handling:**
     - Handle `onDragOver` & `onDrop` for `CORAL_STENCIL_MIME` on `<section
       className="coral-sequence-pane">`, invoking `onDropStencil(payload.key)`
       without coordinates or pin (appends top-level `participant` / `actor`).
   - **Controller Insertion, `My Icons` Conflict & Keyboard Double-Fire Guard:**
     - `placeStencilFromPalette(entryKey, position?, options?)` (with optional
       `options?: { pinned?: boolean }`):
       - Looks up entry in `stencilEntries0220`, generates collision-free ID via
         `collectSuccessorNodeIds029` (supporting qualified ID checks), and sets
         default readable label (`entry.name`).
       - Handles `My Icons` `local.<id>` digest conflicts cleanly (comparing
         against `projected.graph.userSymbols029` like `myIcons.onPlace`
         `7775-7779`: if conflicting definition exists, announces `'Conflict:
         document already defines local.<id> with different artwork; update via
         My Icons dialog.'` cleanly instead of unhandled throw).
       - For non-sequence `position === undefined` (keyboard/click): computes a
         non-overlapping cascade coordinate scanning only **top-level** nodes
         (`!n.parentId`, defaulting fallback bounds to `120x60` when `measured`/
         `width`/`height` are missing) clear of existing top-level boxes.
       - Commits via single `commitSourceEditWithResult029` using
         `appendSourceOwnedNodeAtPosition0220`. For non-sequence diagrams, records
         `pendingSourceFocusRef` on the created node; for `uml-sequence`, updates
         `setSequenceSelection({ kind: 'participant', id, nodeId: id })` instead
         (keeping tile focus or accessible status announcement).
     - **Tile activation without `<button>` double-firing:**
       - Handle `Enter`/`Space` inside `onKeyDown`: call
         `event.preventDefault()` (preventing page scroll AND native button
         synthetic `click` in browsers), set `suppressNextClickRef`, clear it
         on `onKeyUp` and via microtask/timeout fallback, and call
         `onPlaceStencil(entry.key, undefined, { pinned: event.shiftKey })`.
       - Keep `onClick={(e) => ...}` for pointer clicks (preserving
         `e.shiftKey`), skipping only if `suppressNextClickRef` matched the
         just-handled keyboard activation, so neither browsers nor jsdom
         `fireEvent` ever double-insert a node!

### 2.3 Workstream C — Docs, Design Authorities & Contract Updates

Preserve `Properties panel` (`dev/docs-feature-map.json:8`), `Create Node`
(`dev/docs-feature-map.json:6`), `"stored verbatim"` / `"malformed source
remains saveable"` (`capability-truth.test.mjs`), `DS-TRM-001`, `DS-UI-002`, and
zero banned architecture acronym across all docs:

1. **`docs/use/how-to/place-and-edit-objects.md`:** Document BOTH dual paths:
   dragging a symbol from **Stencil Palette** onto the canvas (`Shift`-drag to
   lock coordinates as `pinned`, or `Enter`/`Space` on a symbol) AND **Command
   palette** > **Create Node** (`Ctrl/Command+Alt+N`), keeping **Properties
   panel** terminology intact.
2. **`docs/use/reference/interface-regions.md`**,
   **`docs/use/reference/keyboard-shortcuts.md`**, and
   **`docs/use/get-started.md`**: Keep **Command palette** > **Create Node**
   referenced (`docs-feature-map.json:6`), keep `**Blank diagram**` aligned with
   `GuidanceDialogs.tsx:73` where touched (`DS-UI-002`), and document
   **Stencil Palette** + **Toggle Stencil Palette**.
3. **`dev/designs/canvas-object-creation.md`:** Keep line `3` (`Status:
   accepted after independent Slice 35 design review`) verbatim and append `##
   Superseding Note (0.2.20 Slice 30)` recording shipped dual-mode creation
   (**Command palette** > **Create Node** + edition-aware **Stencil Palette**).
4. **`dev/designs/editor-stencil-palette-and-layout.md` (`lines 121-122`):**
   Record locked Owner Decision #3 (`@ (x, y)` default; `Shift`-drop `pinned`).
5. **`dev/documentation-style.md` (`line 186`):** Keep `notation library` /
   `symbol` for prose and update the `Note` column so shipped control names
   (**Command palette**, **Stencil Palette**) follow `DS-UI-002` cleanly.
6. **`scripts/check-docs-structure.mjs` (`105-112`)** &
   **`scripts/canvas-creation-contract.test.mjs`:** Update pre-`0.2.20` negative
   bans into positive dual-mode creation assertions (verifying both **Command
   palette** > **Create Node** + `Ctrl/Command+Alt+N` AND **Stencil Palette**
   symbol placement while preserving all style/terminology checks and line `46`
   status match).
7. **`scripts/fixtures/capability-matrix.json`**,
   **`docs/use/reference/capabilities.md`**, &
   **`scripts/capability-truth.test.mjs`:** Add `stencil-palette` under
   `boundaries` in `capability-matrix.json` bound verbatim to exact
   `test('...')` names in `e2e/slice30-stencil-palette.spec.ts`
   (`capability-truth.test.mjs:70`) and project `` `stencil-palette` `` in the
   capabilities table of `docs/use/reference/capabilities.md`
   (`capability-truth.test.mjs:107-112`), leaving the `0.2.18` version colophon
   untouched until Slice 70 with zero forbidden release/candidate wording
   (`239-250`).

## 3. Exact File Ownership & Blast Radius

| Package / Area | Files Modified / Created | Invariant / API Impact |
| --- | --- | --- |
| `@coral-viz/diagram-editor` | `src/{sourceOwnedEdits028.ts,authoringModel.ts,useEditorController.ts,AppView.tsx,visual-system.css}`, `src/components/{StencilDock.tsx(new),CanvasPane.tsx,SequencePane.tsx}`, `test/{sourceOwnedEdits028,authoringModel,symbolPalette029,StencilDock,useEditorController,App}*.test.*` | Additive internal helpers & UI; `packages/render/src/symbols/*` & `packages/render/**` `0 B` diff; `@coral-viz/browser` `0 B` diff; `coral.workspace.v1` unchanged |
| `docs/`, `dev/`, `scripts/` | `docs/use/{get-started.md,how-to/place-and-edit-objects.md,reference/{interface-regions,keyboard-shortcuts,capabilities}.md}`, `dev/{documentation-style.md,designs/{canvas-object-creation,editor-stencil-palette-and-layout}.md}`, `scripts/{check-docs-structure.mjs,canvas-creation-contract.test.mjs,fixtures/capability-matrix.json}`, `dev/releases/0.2.20/status/slice-30.md` | `lint:md` (`0` issues), `check:docs`, `test:capability-truth`, and `canvas-creation-contract.test.mjs` all green |
| `e2e/` | `e2e/slice30-stencil-palette.spec.ts(new)`, re-verified `e2e/{slice30-layout-overhaul,acceptance028-visual-accessibility,my-icons029,slice20-primary-coral-save}.spec.ts` | Playwright Chromium passes without layout/focus/fitView regressions |

## 4. TDD Execution Order & Verification Gate

1. **RED Phase:** Author failing tests first across `sourceOwnedEdits028`
   (closing `)` scan on `{ pinned: true | false | undefined }`, `canonicalJson`
   parity, `appendSourceOwnedNodeAtPosition0220`, brace-less/non-`group`
   fallback), `authoringModel` / `symbolPalette029` (forwarding `edition` for
   `0.2.14` / `0.2.17`, `'group'` deduplication, `19`-symbol `infrastructure`
   canonical collapse, alias search, curated categories, methodology tag
   exclusion, `defaults` size), `StencilDock.test.tsx` (search, category chips,
   `Space` single-activation guard + `Shift`, drag payload, read-only cues),
   `CanvasPane` drop coordinate centering, and `useEditorController.test.tsx`
   (`CORAL_STENCIL_MIME` shell isolation, 1-Undo transaction, `Shift`-drop
   `pinned`, `My Icons` digest conflict, `uml-sequence` `participant`/`actor` +
   `SequenceSelection`, foreign/headerless/locked cues). Observe RED failures.
2. **GREEN Phase:** Implement `sourceOwnedEdits028.ts`, `authoringModel.ts`,
   `StencilDock.tsx`, `CanvasPane.tsx`, `SequencePane.tsx`, `AppView.tsx`,
   `visual-system.css`, and `useEditorController.ts`.
3. **Docs, Design & Contract Update Phase:** Update `docs/`, `dev/`, and
   `scripts/` contracts + author `e2e/slice30-stencil-palette.spec.ts`.
4. **Full Verification Gate:**
   - `npm run build`
   - `npm test`
   - `npm run api-compat`
   - `npm run lint`
   - `npm run lint:md`
   - `npm run check:docs`
   - `npm run test:capability-truth`
   - `node --test scripts/canvas-creation-contract.test.mjs`
   - `npm run test:run -w @coral-viz/browser -- test/bundle.test.ts` (confirm
     `0 B` growth at `818.2 KiB <= 900 KiB` and exact 2 WOFF2 faces)
   - `git diff packages/render` (`0 B`)
   - Playwright Chromium across `e2e/slice30-stencil-palette.spec.ts`,
     `e2e/slice30-layout-overhaul.spec.ts`,
     `e2e/acceptance028-visual-accessibility.spec.ts`, `e2e/my-icons029.spec.ts`,
     and `e2e/slice20-primary-coral-save.spec.ts`.

## 5. Re-Plan Triggers

- Any change requiring `.coral` grammar edits or `0.2.8`–`0.2.17` digest
  modification.
- `e2e/slice30-layout-overhaul.spec.ts` or
  `e2e/acceptance028-visual-accessibility.spec.ts` fitView/2x-scale/width
  invariants failing in Chromium due to dock layout.
- Any verification step failing twice or Pro-tier review requiring `> 4` `FIX-n`
  cycles.
