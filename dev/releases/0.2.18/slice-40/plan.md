# Coral 0.2.18 — Slice 40: Deep-Linked Examples & Cue

Status: **Reconciled (Ready for Max-Tier Review)** — governed by the
[Coral 0.2.18 Release Plan](../plan.md) and
[Slice Execution Prompt](../../../templates/slice-execution-prompt.md). Reconciled
against post-Slice-10/20/30 `HEAD` (`c7aa34dc`). Do not implement product code
until this reconciled plan passes its **Max-tier** plan and design review gate.

## 1. Context & Ownership

- **GTM Alignment:** Delivers early-market item **`#3`** from
  [Top 10 Missing Features](../../../designs/early-market-strategy/04-top-10-missing-features-early-market.md)
  and
  [GTM Channels & Website Messaging](../../../designs/early-market-strategy/02-gtm-channels-and-website-messaging.md),
  removing first-click onboarding friction (`B = MAP`) from website, gallery,
  documentation, and launch CTAs.
- **Shared URL Contract Ownership:** `@coral-viz/diagram-editor`
  ([useEditorController.ts](../../../../packages/diagram-editor/src/useEditorController.ts)
  and
  [exampleCatalog.mjs](../../../../packages/diagram-editor/src/exampleCatalog.mjs))
  owns deep-link parsing, allowlist validation, startup recovery arbitration,
  and document admission. **Slice 20** (`website/` CTAs and `/examples/`
  links) and
  [example-catalog.mjs](../../../../scripts/example-catalog.mjs)
  (`build/site/examples/`) consume this canonical contract cleanly across
  production (`https://coreyt.github.io/coral/`) and local/CI Playwright
  verification.
- **Explicit Anti-Goal (No Throwaway Modal UI):** Slice 40 explicitly **skips**
  building any temporary "no shape toolbar" onboarding modal or throwaway help
  wizard, because Coral `0.2.20` (Step 2 of
  [editor-stencil-palette-and-layout.md](../../../designs/editor-stencil-palette-and-layout.md))
  delivers the real notation-scoped drag-and-drop stencil palette. Instead,
  safe deep links bypass `WelcomeDialog` and surface a **lightweight
  dismissible status cue**.

### 1.1 Post-Slice-10/20/30 Reconciliation (`HEAD` `c7aa34dc`)

Three foundational slices landed on `dev/0.2.18` after the initial Slice 40
draft was written:

1. **Slice 10 (`63f558d6` — Approved Prework & Green Baseline):**
   - Upgraded `elkjs@0.12.1` (owner-approved `2026-12-03` exemption raising the
     `@coral-viz/browser` gzip-9 IIFE ceiling from `816 KiB` to **`900 KiB`**;
     `818.2 KiB <= 900 KiB`), `react-resizable-panels@4.24.1`,
     `@xyflow/react@12.12.0`, `markdownlint-cli2@0.24.2`, and Playwright
     `1.65.0`.
   - Added
     [requirements-traceability.test.mjs](../../../../scripts/requirements-traceability.test.mjs)
     (`REQ_VERIFICATION_LEDGER`), enforcing that every active `UN-*` / `REQ-*`
     in `dev/requirements/` carries `VAC-*` / `VerAC-*` and maps to existing
     verification paths.
   - Reconciled
     [capability-matrix.json](../../../../scripts/fixtures/capability-matrix.json)
     to the `0.2.17` baseline (`my-icons` added under `boundaries`;
     `boundary-network`, `platform-voice-input`, and `notation-uml-sequence`
     updated), while intentionally keeping `notations` at **`10`** so Slice 40
     expands it to **`13`** alongside `catalog.json` (`12 -> 15`) per `P6-03`
     and `P4-17`.
   - Reconciled `dev/requirements/*` and [dev/ARCHITECTURE.md](../../../ARCHITECTURE.md)
     to `0.2.17`, leaving explicit Slice 40 transition notes at
     `dev/ARCHITECTURE.md:351–363`.
2. **Slice 20 (`8a6088d5` — Website V1 Sub-Routes & Fork-Ready MPA):**
   - Built all five `website/` routes (`/`, `/embed/mcp/`,
     `/learn/spatial-intent/`, `/compare/`, `/examples/`) with self-hosted WOFF2
     fonts and `website/tests/home.spec.mjs`.
   - [links.js](../../../../website/src/data/links.js) (`EDITOR_BASE_URL`
     reading `import.meta.env.VITE_CORAL_EDITOR_ORIGIN`,
     `CATALOG_VERSION = '1.0.0'`, `editorExampleUrl(id)`,
     `editorMermaidEntryUrl(sample)`),
     [site-links.js](../../../../website/src/scripts/site-links.js),
     [examples-gallery.js](../../../../website/src/scripts/examples-gallery.js),
     and [website/vite.config.js](../../../../website/vite.config.js)
     (`transformIndexHtml` rewriting `https://coreyt.github.io/coral/(?!docs/)`
     when `VITE_CORAL_EDITOR_ORIGIN` is set) **already implement** the live
     `?example=<id>&catalog=1.0.0` and `?entry=mermaid-paste` URL contract and
     `website/index.html` CTAs (`P6-10`'s `website/index.html` task is already
     done). Slice 40 must match that exact URL contract.
   - **Pragmatic `website/` `/examples/` boundary:** Because `website/` stays
     decoupled from `packages/*` (`@coral-viz/render@^0.2.17` in
     `website/package.json`), `website/` `/examples/` keeps its verified `12`
     cards (`ACTIVE_CATALOG_IDS` / `CATALOG_EXAMPLES` / `home.spec.mjs`) during
     Slice 40 and syncs cleanly to `15` entries alongside Slice 60's `0.2.18`
     colophon bump and diagram regeneration (`P5-11`, `P6-12`). Slice 40
     verifies the live `website/` (`VITE_CORAL_EDITOR_ORIGIN`) -> local editor
     handoff end-to-end without redundant SVG asset churn in `website/`.
3. **Slice 30 (`c7aa34dc` — Editor Chrome, Panes & Default Zoom Step 1):**
   - Compacted [AppHeader.tsx](../../../../packages/diagram-editor/src/components/AppHeader.tsx)
     and [visual-system.css](../../../../packages/diagram-editor/src/visual-system.css)
     to `44px` (`min-height: 44px`) with the `Source` toggle pill (`Ctrl/Cmd+B`),
     preserving the `<= 12`-Tab reachability budget from `Document name` to
     `DSL editor`.
   - Default-collapsed [BottomPanel.tsx](../../../../packages/diagram-editor/src/BottomPanel.tsx)
     as a `>= 30px` strip (`ResizeObserver`-tracked in `AppView.tsx`) with live
     severity badges, deduplicated `sourceDiagnostics`, and the merged
     `.coral-document-summary`.
   - Made `#source` collapsible (`26%` default, 9-key `coral.workspace.v1` in
     `workspacePreferences.ts`, `.coral-source-host[hidden]` isolating hidden
     controls from `Tab` focus).
   - Added `<CanvasViewportController />` in
     [CanvasPane.tsx](../../../../packages/diagram-editor/src/components/CanvasPane.tsx)
     (`documentKey`, `fitViewOnLoad`, `FIT_VIEW_OPTIONS = { padding: 0.08,
     maxZoom: 1.0 }`, and `controlSafeFitPadding(..., 24)` across all four
     canvas overlays including `[data-coral-canvas-overlay="style"]`).
   - Promoted `UN-01`, `UN-04`, `UN-12`, and `REQ-WS1` (`VerAC-WS1.1`–`WS1.4`)
     into `dev/requirements/` and registered `REQ-WS1` in
     `REQ_VERIFICATION_LEDGER`.
   - **Integration adjustments for Slice 40:**
     - Mount `<DeepLinkCue />` inside `<Panel id="canvas">` directly above
       `.coral-canvas-stage` (inside a flex-column `.coral-canvas-column`
       wrapper) rather than between `AppHeader` and `#workspace-vertical`. That
       keeps `DeepLinkCue` after `#source` in DOM order so `Document name` ->
       `DSL editor` remains `<= 12` Tabs (`11` Tabs on example deep links, `12`
       on `?entry=mermaid-paste`) even while the cue is visible, avoids any
       collision with `controlSafeFitPadding` or canvas overlays, preserves
       Slice 30's `44px` header and `30px` bottom strip, and keeps the cue
       visible even when `#source` is collapsed.
     - Correct `order-service.coral` for `0.2.14` `dlq queue` and pinned/unpinned
       reflow: pin `orders` at `(480, 180)` (`orders database as "Orders" @
       (480, 180) pinned`), drop `@ (480, 180)` from `worker` (`worker service
       as "Order worker"` so it reflows dynamically), add `@coralVersion "0.2.14"`
       (and `"sourceEdition": "0.2.14"` in `catalog.json`) so `dlq queue`
       resolves as `arch-queue` with `diagnostics: []` in `@coral-viz/browser`
       `render()`, and use valid `0.2.8`+ saved-source constraint syntax
       (`constraint keep_below: node dlq below node worker [gap: 40]`, verified
       against `candidate028.ts` / `spatialSource028.ts` `rectangleToken028(...,
       bare = false)`).
     - Include `P6-03` Slice 40 notation expansion (`notation-block`,
       `notation-infrastructure`, `notation-uml-state` in
       `scripts/fixtures/capability-matrix.json`; `` `notation-infrastructure` ``
       and `` `notation-uml-state` `` IDs in `docs/use/reference/capabilities.md`
       preserving `capability-truth.test.mjs:288,293,296`; `{#infrastructure}`
       anchor in `docs/use/reference/notations.md` for
       `capability-truth.test.mjs:133-135`; `scripts/capability-truth.test.mjs`
       `76,118,129,130,284` using `getAvailableNotations0217`, `13` notations,
       and `15` entries), plus `13`-notation compatibility in `diagram-editor`
       (`notationSemantics.ts`, `diagramUtils.ts:535`, `useEditorController.ts`).

---

## 2. Slice Prep (Required Methodology)

### 2.1 Goals of Slice 40

1. **Canonical Shareable URL Contract:** Standardize and validate
   `?example=<id>&catalog=<version>` and a 1-click **"Paste Mermaid -> Convert
   to Coral"** entry query (`?entry=mermaid-paste`, optionally paired with an
   allowlisted `&sample=<id>`) with strict fail-closed validation matching
   Slice 20's live `website/` URL contract.
2. **Direct Landing When Safe:** Suppress `WelcomeDialog` on valid deep links
   whenever `hasRecoveryData` is `false`, opening visitors straight into the
   Slice 30 split workspace (`EditorPane` + `CanvasPane`) with zero extra modal
   clicks, bounded `<= 100%` initial `fitView`, and zero spurious
   dirty/recovery state.
3. **Zero-Loss Recovery Arbitration:** Never overwrite, clear, or silently
   supersede `coral-diagram-recovery` when `hasRecoveryData` is `true`; keep
   recovery primary and let the author explicitly choose between restoring
   unsaved work and opening the requested example or Mermaid-paste mode.
4. **Pre-Pinned Flagship Catalog & `P6-03` Notation Parity:** Upgrade the
   flagship `order-service` example with `@coralVersion "0.2.14"`, `@ (x, y)
   pinned` anchors (`client`, `api`, `orders` at `(480, 180)`), an unpinned
   `worker` node for visceral `Reflow` contrast, and a 3-line commented `dlq`
   extension snippet; expand the shared catalog (`12 -> 15` entries, `10 -> 13`
   notations) to admit `0.2.14` (`infrastructure`, Crow's Foot
   `crows-foot-erd`), `0.2.17` (visual `uml-state`), and `anemone` preview
   styling; and complete `P6-03` + `diagram-editor` `13`-notation truth and
   runtime compatibility.
5. **Lightweight Dismissible Status Cue:** Replace modal friction with a
   compact, accessible, non-focus-stealing status strip (`DeepLinkCue`) inside
   the canvas column that integrates cleanly with Slice 30's `44px` header,
   `30px` bottom strip, `controlSafeFitPadding`, and `<= 12`-Tab budget.
6. **Verified Website-to-Editor Handoff & Canary Stability:** Verify `website/`
   CTAs built with `VITE_CORAL_EDITOR_ORIGIN` against local Playwright editor
   preview end-to-end while keeping
   [slice40-guidance.spec.ts](../../../../e2e/slice40-guidance.spec.ts) green.

### 2.2 Proposed Local User Needs, Requirements & Acceptance Criteria

*Temporary `S40-*` IDs below map to Slice 9 (`D09`) proposals `P3-14`
(`UN-01`, `UN-06`, `UN-07`), `P3-15` (`REQ-A4` / `VerAC-A4.1`–`A4.3`), `P3-16`
(`REQ-D1`, `REQ-D3`, `migration-conversion.md`), and `P3-17`
(`dev/ARCHITECTURE.md`). Consistent with Slice 30's `REQ-WS1` promotion, Phase 4
promotes these authoritative updates into `dev/requirements/`,
`REQ_VERIFICATION_LEDGER` in `scripts/requirements-traceability.test.mjs`, and
`dev/ARCHITECTURE.md`.*

#### Proposed User Needs

- **`S40-UN-1` (Zero-Friction Deep-Link Activation — P1, maps to `UN-01`):** A
  first-time visitor following an example CTA from the website or docs lands
  directly on a working, pre-pinned diagram and readable source pane in one
  navigation, with a lightweight cue showing what to try next and zero login or
  modal barriers.
- **`S40-UN-2` (Zero-Loss Recovery Arbitration — P1, maps to `UN-07`):** A
  returning author with unsaved local recovery data who clicks a deep link
  never has their draft silently overwritten or discarded; they explicitly
  choose whether to restore their draft or open the linked entry.
- **`S40-UN-3` (1-Click Mermaid Migration Entry — P5, maps to `UN-06`):** A
  visitor arriving from Mermaid comparison surfaces enters Coral directly in
  Mermaid source mode with a clear 1-click path to deterministic, zero-LLM
  conversion and atomic Undo.

#### Proposed Requirements & Acceptance Criteria

- **`S40-REQ-1` (Canonical URL Schema & Allowlist Validation — `REQ-A4`):**
  - Parse `window.location.search` through one pure validator shared across
    editor startup, `exampleCatalog.mjs`, and `scripts/example-catalog.mjs`,
    matching Slice 20's `website/src/data/links.js` URL contract.
  - Accept only:
    1. `?example=<id>&catalog=<version>` validated by `resolveExample`;
    2. `?entry=mermaid-paste` with optional allowlisted `&sample=<id>`
       (`flowchart`, `sequence`, `erd`, `state`) or empty `''` buffer (`0` parse
       errors);
    3. optional existing dev flags (`controlled-provider=1`, `online=0.2.6`)
       left undisturbed.
  - Reject arbitrary inline DSL/JSON payloads in URLs (no `?dsl=`, `?code=`,
    `?source=`, `?graph=`, or hash-encoded arbitrary graphs) and fail closed on
    missing `catalog`, wrong `catalog`, unknown/retired `example`, conflicting
    `example` + `entry`, unknown `entry`, or unknown `sample`.
  - **`S40-AC-1.1`:** Valid `?example=<id>&catalog=<version>` resolves an exact
    catalog entry; `exampleHref` and `mermaidEntryHref` emit canonical query
    strings identical to `website/src/data/links.js`.
  - **`S40-AC-1.2`:** Valid `?entry=mermaid-paste` opens `dslType === 'mermaid'`
    with `Convert to Editable Coral` enabled and `EditorPane` expanded, making
    zero network or LLM calls.
  - **`S40-AC-1.3`:** Invalid, missing-version, or retired deep-link queries
    (including `example=erd&catalog=1.0.0`) produce a sanitized text refusal
    rendered via React text bindings (`0` raw HTML sinks) and leave current
    source, canvas, and `coral-diagram-recovery` untouched.
- **`S40-REQ-2` (Direct Open & Recovery-Conflict Safety — `REQ-A4`):**
  - Startup waits for `recoverySettled` before acting on any deep link.
  - When `recoverySettled && !hasRecoveryData` and the deep link is valid:
    suppress `WelcomeDialog`, replace startup content via the shared
    `commitPlannedOpen` / `commitPreparedDocument` transaction (which increments
    `documentKey` so `<CanvasViewportController />` frames the loaded diagram),
    keep `replacementNeedsConfirmationRef.current === false` so an unedited
    deep link never creates a dirty recovery snapshot, and leave
    `WELCOME_SEEN_KEY` unchanged unless `WelcomeDialog` itself is opened and
    closed.
  - When `recoverySettled && hasRecoveryData` and the deep link is valid: open
    `WelcomeDialog` with `Recover your work` focused first (`data-primary`),
    surface explicit **Open requested example** or **Open Mermaid paste** and
    **Discard recovery** actions, and keep
    `localStorage['coral-diagram-recovery']` byte-identical until the user
    explicitly recovers, discards, or edits.
  - **`S40-AC-2.1`:** Clean browser profile visiting
    `?example=order-service&catalog=1.0.0` renders `order-service` directly with
    `WelcomeDialog` closed (`0` dialogs), `coral-diagram-recovery` absent, and
    nodes fitted `<= 100%` clear of overlays under Slice 30 defaults.
  - **`S40-AC-2.2`:** Profile containing `coral-diagram-recovery` visiting
    `?example=order-service&catalog=1.0.0` or `?entry=mermaid-paste` opens
    `WelcomeDialog` focused on `Recover your work`, preserves recovery bytes
    verbatim if the user opens the link or cancels replacement, and restores
    the draft cleanly if the user chooses recovery.
- **`S40-REQ-3` (Flagship Pre-Pinned & Multi-Edition Catalog + `P6-03` —
  `REQ-D1`, `REQ-H1`):**
  - Update `order-service.coral` with `@coralVersion "0.2.14"` (setting
    `"sourceEdition": "0.2.14"` in `catalog.json` so `dlq queue` resolves as
    `arch-queue` with `diagnostics: []` in `@coral-viz/browser` `render()`),
    `layout [direction: RIGHT]`, pre-pinned `client` `@ (0, 90) pinned`, `api`
    `@ (240, 90) pinned`, and `orders` `@ (480, 180) pinned`, unpinned `worker
    service as "Order worker"`, and the 3-line commented dead-letter queue
    snippet (`// dlq queue as "Dead-letter queue"`,
    `// deadletter = worker -> dlq [async] as "retry"`,
    `// constraint keep_below: node dlq below node worker [gap: 40]`); use
    `preview.style: 'anemone'` on `order-service` and `architecture`.
  - Expand `exampleCatalog.mjs` allowlists to admit `'0.2.14'` and `'0.2.17'`
    `sourceEdition` values, `'lowfi' | 'hifi' | 'anemone'` in `preview.style`,
    and flagship notations (`infrastructure`, Crow's Foot `erd` under ID
    `crows-foot-erd` so legacy Chen `erd` remains explicitly retired, and
    visual `uml-state`) using descriptive scenario titles (`"Cloud
    infrastructure"`, `"Order store schema"`, `"Order lifecycle state"`) that do
    not collide with `docs/use/reference/notations.md` table row names.
  - Keep saved-source editions `0.2.8`, `0.2.9`, `0.2.14`, and `0.2.17`
    immutable, and enable `13`-notation editor compatibility in
    `notationSemantics.ts`, `diagramUtils.ts:535`, and `useEditorController.ts`.
  - Complete `P6-03` Slice 40 notation parity across
    `scripts/fixtures/capability-matrix.json` (`notation-block`,
    `notation-infrastructure`, `notation-uml-state` with executable
    `surfaces[].evidence`), `docs/use/reference/capabilities.md` (adding
    `` `notation-infrastructure` `` and `` `notation-uml-state` `` rows while
    preserving `capability-truth.test.mjs:288,293,296` regex matches),
    `docs/use/reference/notations.md` (adding `{#infrastructure}` anchor),
    and `scripts/capability-truth.test.mjs` (`getAvailableNotations0217`).
  - **`S40-AC-3.1`:** `createExampleDocument` emits valid `DocumentSettings`
    (`renderStyle028` in `'lowfi' | 'hifi'`, plus `renderStyle0214: 'anemone'`
    when `preview.style === 'anemone'`, validated by `@coral-viz/viz`
    `validate.ts`).
  - **`S40-AC-3.2`:** `scripts/example-catalog.mjs`,
    [scripts/example-catalog.test.mjs](../../../../scripts/example-catalog.test.mjs),
    [scripts/capability-truth.test.mjs](../../../../scripts/capability-truth.test.mjs),
    and
    [exampleSources028.test.ts](../../../../packages/diagram-editor/test/exampleSources028.test.ts)
    pass with `0` error diagnostics and exact `15`-entry / `13`-notation
    counts.
- **`S40-REQ-4` (Lightweight Dismissible Status Cue — `REQ-A4`, `REQ-WS1`):**
  - Present a compact non-blocking cue (`DeepLinkCue`) inside `<Panel
    id="canvas">` above `.coral-canvas-stage` on direct deep-link or
    Mermaid-paste load, paired with a polite `role="status"` live announcement
    (`guidanceAnnouncement`) without stealing focus from the workspace.
  - Include concise context, one contextual action (`Reflow` for
    `order-service`, `Convert to Editable Coral` for `mermaid-paste`, or `Open
    Welcome and Examples`), and a keyboard-reachable `Dismiss` button that
    restores focus cleanly into the workspace when activated.
  - Preserve Slice 30's `<= 12`-Tab reachability from `Document name` to `DSL
    editor`, `44px` `AppHeader`, `30px` `BottomPanel`, and
    `controlSafeFitPadding` clearance.
  - Never auto-dismiss on a timer while interactive actions exist; clear
    automatically on manual dismissal, conversion completion, or opening/replacing
    another document.
  - **`S40-AC-4.1`:** Direct deep-link opening displays the cue without opening
    a modal or moving `document.activeElement` into a trap; `Document name` ->
    `DSL editor` remains reachable within `<= 12` `Tab` presses even while the
    cue is visible; clicking or pressing `Enter`/`Space` on `Dismiss` removes
    the cue and restores focus into the workspace (`DSL editor` when source is
    visible, else `.coral-source-toggle` or canvas).
- **`S40-REQ-5` (Website-to-Editor Handoff & Canary Preservation):**
  - Match Slice 20's live `VITE_CORAL_EDITOR_ORIGIN` + `?example=` /
    `?entry=mermaid-paste` contract in `website/`, keeping `website/`
    `/examples/` at `12` verified entries until Slice 60's colophon/asset bump.
  - **`S40-AC-5.1`:** Existing canary tests in
    [slice40-guidance.spec.ts](../../../../e2e/slice40-guidance.spec.ts),
    [slice30-layout-overhaul.spec.ts](../../../../e2e/slice30-layout-overhaul.spec.ts),
    and [editor.spec.ts](../../../../e2e/editor.spec.ts) pass unmodified, and
    new Playwright specs verify deep-link opening, pinned reflow, 1-click
    Mermaid-paste conversion (including uncollapsing collapsed `#source`),
    recovery conflict safety, and `website/` -> local editor handoff.

### 2.3 Architecture Read & Fit Check

Reading [dev/ARCHITECTURE.md](../../../ARCHITECTURE.md),
[editor-shell-state.md](../../../designs/editor-shell-state.md),
[onboarding-and-guidance.md](../../../designs/onboarding-and-guidance.md),
[useEditorController.ts](../../../../packages/diagram-editor/src/useEditorController.ts),
[AppView.tsx](../../../../packages/diagram-editor/src/AppView.tsx),
[CanvasPane.tsx](../../../../packages/diagram-editor/src/components/CanvasPane.tsx),
and [slice40-guidance.spec.ts](../../../../e2e/slice40-guidance.spec.ts)
confirms five critical architectural invariants on `HEAD` (`c7aa34dc`):

1. **Single Orchestration & Open Pipeline:** `useEditorController.ts` is the
   sole owner of `dsl`, `dslType`, `sourceGraphRef`, `editorRevision`,
   `planFileOpen` (`lines 1294–1430`), `commitPlannedOpen` (`lines 5923–5943`),
   `commitPreparedDocument` (`lines 5772–5882`), `openFile` (`lines
   5946–5965`), `useAutoRecovery` (`lines 2176–2178`), `sourceCollapsed` (`lines
   1584–1594`), and guidance state. Deep-link loading MUST execute through
   `openFile` / `commitPlannedOpen` (never introducing a parallel parser,
   store, or direct `setDsl` shortcut).
2. **Startup Layout Race, `documentKey` & Revision Cancellation:** On mount,
   `useEditorController.ts` initializes `dsl` with `startupSource`
   (`flowchart.coral`, `documentKeyRef.current === 0` at `line 2173`), while
   `useAutoRecovery` settles `recoverySettled` in its mount effect (`lines
   2183–2191`). When `recoverySettled` becomes `true` and a valid deep link
   replaces `startupSource`, `commitPreparedDocument` increments
   `documentKeyRef.current += 1` (`line 5788`), calls `revisions.beginSource()`
   (`line 5812`), cancels active gestures, and issues `'full'` layout — ensuring
   `editorRevision` rejects stale `startupSource` ELK replies and Slice 30's
   `<CanvasViewportController />` (`CanvasPane.tsx:440–486`) frames the loaded
   document once at `<= 100%` zoom clear of overlays.
3. **Auto-Save Guard (`replacementNeedsConfirmationRef`):** Auto-recovery
   snapshots only begin after `replacementNeedsConfirmationRef.current` becomes
   `true` (`line 6282`). `openFile` explicitly resets it to `false` (`line
   5953`) so opening a bundled or local document does not immediately mark an
   unedited file as unsaved recovery data. Direct deep-link startup MUST
   preserve that exact invariant.
4. **Immutable Saved-Source Editions & Shared Catalog:** `0.2.8`, `0.2.9`,
   `0.2.14`, and `0.2.17` source contracts remain untouched.
   `exampleCatalog.mjs` is dependency-free (imported in both Node
   `scripts/example-catalog.mjs` and browser `exampleSources028.ts` /
   `useEditorController.ts`), `validate.ts` requires `renderStyle028` in
   `'lowfi' | 'hifi'` while allowing `'anemone'` on `renderStyle0214` (read by
   `useEditorController.ts:2228–2245`), and `scripts/example-catalog.mjs`
   enforces `catalog.runtimeVersion === package.json.version` (`0.2.17` until
   Slice 60 bumps all workspace packages to `0.2.18`).
5. **Canary, Slice 30 Chrome/Tab-Budget & Existing Contract Preservation:**
   [slice40-guidance.spec.ts](../../../../e2e/slice40-guidance.spec.ts),
   [slice30-layout-overhaul.spec.ts](../../../../e2e/slice30-layout-overhaul.spec.ts),
   and [editor.spec.ts](../../../../e2e/editor.spec.ts) (`lines 686–703`,
   `<= 12`-Tab reachability from `Document name` to `DSL editor`) must remain
   green untouched. Meanwhile,
   [example-catalog-browser.mjs](../../../../scripts/example-catalog-browser.mjs),
   [exampleSources028.test.ts](../../../../packages/diagram-editor/test/exampleSources028.test.ts),
   [scripts/example-catalog.test.mjs](../../../../scripts/example-catalog.test.mjs),
   [scripts/capability-truth.test.mjs](../../../../scripts/capability-truth.test.mjs),
   and
   [useEditorController.test.tsx](../../../../packages/diagram-editor/test/useEditorController.test.tsx)
   assert `0.2.9` / `12`-entry / `10`-notation / `'hifi'`-only expectations and
   must be updated in lockstep (keeping
   [examples.test.ts](../../../../packages/diagram-editor/test/examples.test.ts)`#L96`
   untouched on `getAvailableNotations028()` for historical `0.2.8` GraphIR
   fixtures).

### 2.4 Initial Design Draft

1. **Canonical Shareable URL Schema (`packages/diagram-editor/src/deepLink.ts`
   & `exampleCatalog.mjs`):**
   - Supported query params (matching `website/src/data/links.js`):
     - **Example deep link:** `?example=<id>&catalog=<version>` (resolved
       strictly through `resolveExample(exampleCatalog, catalog, example)`).
     - **Mermaid-paste entry:** `?entry=mermaid-paste` with optional
       `&sample=<sampleId>` where `sampleId` is strictly allowlisted
       (`'flowchart' | 'sequence' | 'erd' | 'state'`), seeding the matching
       starter Mermaid snippet from a small frozen map (or `''` empty string
       when `sample` is omitted so `?entry=mermaid-paste` lands with `0` parse
       errors per `parseEditorSource('', 'mermaid')` at `line 1203`) and setting
       `dslType = 'mermaid'`.
   - Validation rules:
     - Ignore unrelated params (`controlled-provider`, `online`) handled by
       their existing owners; reject simultaneous conflicting `example` +
       `entry`.
     - Reject missing/wrong `catalog`, unknown/retired `example`, unknown
       `entry`, unknown `sample`, or any disallowed raw-code param (`dsl`,
       `code`, `source`, `graph`) with a structured `{ kind: 'error', message }`
       result.
   - Link builder parity:
     - Keep `exampleHref` and add `mermaidEntryHref(sample?, editorPath =
       '../')` in `exampleCatalog.mjs` + `exampleCatalog.d.mts` (adding
       `readonly renderStyle0214?: string;` on `createExampleDocument`) so
       `scripts/example-catalog.mjs` and `website/src/data/links.js` produce
       identical query strings.
2. **Startup Arbitration & Recovery-Conflict Safety (`useEditorController.ts`
   & `GuidanceDialogs.tsx`):**
   - Replace `exampleLink` initialization (`lines 1542–1551`) with
     `parseStartupDeepLink(window.location.search, exampleCatalog)`.
   - After `recoverySettled` (`lines 2183–2191`):
     - **Invalid link:** Keep `startupSource`, open `WelcomeDialog` with
       `exampleLinkError` `role="alert"` (preserving `verifyInvalidLink` and
       `useEditorController.test.tsx` error behavior), never touch
       `coral-diagram-recovery`.
     - **Valid link + `hasRecoveryData === true`:** Keep `startupSource`, open
       `WelcomeDialog` focused on `Recover your work` (`data-primary`), display
       `Requested example` or `Requested Mermaid workspace` with explicit
       **Open requested example** / **Open Mermaid paste** button, and preserve
       `coral-diagram-recovery` until explicit Recover/Discard/Edit.
     - **Valid link + `!hasRecoveryData`:** Suppress `WelcomeDialog`
       (`setShowWelcome(false)`), commit the requested example (via shared
       `openExampleDocument(entry, { showCue: true })` calling `openFile`,
       keeping `replacementNeedsConfirmationRef.current = false`) or
       Mermaid-paste buffer (via `openMermaidPasteWorkspace(sample, { showCue:
       true })` using an explicit `mermaidPasteEntry: true` option on
       `planFileOpen` / `commitPlannedOpen` / `TextOpen` — or dedicated helper
       feeding `commitPreparedDocument` — that skips `openImport`'s
       `sequenceDiagram` auto-convert at `line 1391`, keeps `mermaidFileSource
       = false` at `line 5856` so the `Mermaid | Coral` segmented toggle stays
       active, calls `setSourceCollapsed(false)`, and keeps
       `replacementNeedsConfirmationRef.current = false`), activate
       `deepLinkCue`, and do NOT mutate `WELCOME_SEEN_KEY`.
   - Clear `deepLinkCue` automatically upon manual dismissal, Mermaid
     conversion completion (`handleConvertMermaidToCoral`), `handleApplyRecovery`
     (`line 6310`, across all recovery branches), or opening/replacing another
     document (`openFile`, `replaceDocument`, `handleWelcomeBlank`).
3. **Pre-Pinned Flagship Examples, Catalog, Editor Compatibility & `P6-03`:**
   - Update
     [order-service.coral](../../../../packages/diagram-editor/src/example-sources/order-service.coral)
     with `@coralVersion "0.2.14"`, `layout [direction: RIGHT]`, pre-pinned
     `client` `@ (0, 90) pinned`, `api` `@ (240, 90) pinned`, and `orders`
     `@ (480, 180) pinned`, unpinned `worker service as "Order worker"`, and
     the 3-line commented `dlq` snippet:
     ```coral
     // dlq queue as "Dead-letter queue"
     // deadletter = worker -> dlq [async] as "retry"
     // constraint keep_below: node dlq below node worker [gap: 40]
     ```
   - Add 3 authored `.coral` masters under
     `packages/diagram-editor/src/example-sources/`:
     - `infrastructure.coral` (`@diagram infrastructure`, `@coralVersion
       "0.2.14"`),
     - `crows-foot-erd.coral` (`@diagram erd`, `@coralVersion "0.2.14"`,
       keeping `id: "erd"` in `catalog.json`'s `retired` list as legacy Chen
       ERD so retired-URL checks stay valid),
     - `uml-state.coral` (`@diagram uml-state`, `@coralVersion "0.2.17"`).
   - Update `exampleCatalog.mjs` & `exampleCatalog.d.mts` (`13` notations,
     `sourceEdition` allowing `'0.2.8' | '0.2.9' | '0.2.14' | '0.2.17'`,
     `preview.style` allowing `'lowfi' | 'hifi' | 'anemone'`, and
     `createExampleDocument` emitting `renderStyle028: 'hifi', renderStyle0214:
     'anemone'` when `preview.style === 'anemone'`).
   - Update `catalog.json` (`15` entries across `13` notations, using
     `"sourceEdition": "0.2.14"` and `preview.style: 'anemone'` on
     `order-service`, `preview.style: 'anemone'` on `architecture`, and
     descriptive names `"Cloud infrastructure"`, `"Order store schema"`,
     `"Order lifecycle state"` to avoid `notations.md` table-row collisions)
     while keeping `runtimeVersion` synced with `package.json` (`0.2.17` until
     Slice 60).
   - Wire `13`-notation support in `@coral-viz/diagram-editor`: add `'uml-state'`
     to `NotationType` and `NOTATION_SEMANTICS` as `{ symbolTypes: {},
     typeSymbols: {} }` (matching `umlStateNotation.symbols === []` so
     `notationSemantics.test.ts:82` passes) in
     [notationSemantics.ts](../../../../packages/diagram-editor/src/notationSemantics.ts),
     widen [diagramUtils.ts](../../../../packages/diagram-editor/src/hooks/diagramUtils.ts)`#L535`
     (`edition === '0.2.14' || edition === '0.2.17'`), and use an edition-aware
     selector at `useEditorController.ts:2261,2810` (`0.2.17` ->
     `getAvailableNotations0217()`, `0.2.14` -> `getAvailableNotations0214()`,
     else `getAvailableNotations028()`, keeping `useEditorController.test.tsx:8867`
     green untouched).
   - Execute `P6-03` Slice 40 expansion: add `notation-block`,
     `notation-infrastructure`, and `notation-uml-state` with executable
     `surfaces[].evidence` bindings to `scripts/fixtures/capability-matrix.json`
     (`10 -> 13`), add `` `notation-infrastructure` `` and
     `` `notation-uml-state` `` IDs in `docs/use/reference/capabilities.md`
     (preserving `capability-truth.test.mjs:288,293,296` regexes), add
     `{#infrastructure}` in `docs/use/reference/notations.md`, and update
     `scripts/capability-truth.test.mjs:76,118,129,130,284`.
4. **Lightweight Dismissible Status Cue (`DeepLinkCue.tsx` & `AppView.tsx`):**
   - Render `<DeepLinkCue />` inside `<Panel id="canvas">` in `AppView.tsx`,
     above `.coral-canvas-stage` inside a flex-column `.coral-canvas-column`
     wrapper. In `visual-system.css:70`, remove `.coral-canvas-stage` from the
     `height: 100%` rule, define `.coral-canvas-column { display: flex;
     flex-direction: column; height: 100%; min-width: 0; min-height: 0;
     overflow: hidden; }`, and set `.coral-canvas-stage { flex: 1 1 0; height:
     auto; }` (all `.coral-*`-scoped per `userSymbolStylesheetGuard029.test.ts`).
   - Display concise context (`Opened "An order, from request to storage" —
     uncomment the dead-letter queue lines and click Reflow to see pinned nodes
     hold` or `Mermaid paste mode — paste Mermaid in the editor and click
     Convert to Editable Coral`), one contextual button (`Reflow` or `Convert
     to Editable Coral` or `Open Welcome and Examples`), and `Dismiss`
     (`aria-label="Dismiss notice"`).
   - Announce via `guidanceAnnouncement` (`role="status"` `aria-live="polite"`);
     do not steal focus on mount, do not set an auto-dismiss timer, and move
     focus cleanly to `[aria-label="DSL editor"]` (when source is visible) or
     `.coral-source-toggle` / `[aria-label="Diagram editor"]` when `Dismiss` is
     activated.

### 2.5 Challenging Aspects & Web Research Findings

Targeted `search_web` research and Slice 10–30 verification identified five
concrete engineering challenges and mitigations:

1. **URL State Security, XSS & Parser DoS Prevention (OWASP Input Validation):**
   - *Challenge:* Client-side deep-link URLs are fully user-controlled inputs.
     Accepting arbitrary raw source (`?dsl=...`) creates URL-length truncation
     bugs, `Referer` leaks, oversized-payload parser stalls, and DOM-XSS risks
     if error text is rendered unsafely.
   - *Mitigation:* Enforce strict **allowlist validation** (regex identities,
     exact `catalogVersion` equality, closed `entry` and `sample` enums); reject
     disallowed params cleanly; render all refusal messages purely through
     React text interpolation (`0` `innerHTML` sinks, `0` dynamic redirects).
2. **Unsaved `localStorage` Draft vs. Deep-Link Conflict UX ("Never Overwrite"
   & Zero Cross-Contamination):**
   - *Challenge:* Generic `localStorage` recovery (`coral-diagram-recovery`)
     collides with incoming `?example=` / `?entry=` URLs. Auto-loading over
     recovery destroys drafts; auto-saving an untouched deep link creates false
     recovery prompts on reload.
   - *Mitigation:* Gate startup on `recoverySettled`; whenever `hasRecoveryData`
     is `true`, open `WelcomeDialog` focused on `Recover your work` while
     keeping `coral-diagram-recovery` byte-identical across non-destructive
     choices; keep `replacementNeedsConfirmationRef.current = false` on clean
     deep-link loads (`line 5953`, checked at `line 6282`).
3. **Accessible Non-Blocking Status Cues & `12`-Tab / `controlSafeFitPadding`
   Preservation (WAI-ARIA APG & WCAG 2.2 SC 4.1.3 / SC 2.2.1):**
   - *Challenge:* Placing `DeepLinkCue` above `#workspace-vertical` adds 2 Tab
     stops between `Document name` and `DSL editor`, exceeding Slice 30's
     `<= 12`-Tab budget (`e2e/editor.spec.ts:691`) whenever the cue is visible;
     placing it inside `.react-flow` risks colliding with `controlSafeFitPadding`
     or `Style` / `FloatingToolbar` overlays; auto-dismiss timers on interactive
     cues violate WCAG 2.2 SC 2.2.1; and unmounting a focused `Dismiss` button
     drops focus to `<body>`.
   - *Mitigation:* Place `DeepLinkCue` inside `<Panel id="canvas">` above
     `.coral-canvas-stage` (preserving `11`–`12` Tab order to `DSL editor`,
     zero overlap with `.react-flow` / `controlSafeFitPadding`, and visibility
     when `#source` is collapsed); keep `guidanceAnnouncement` polite; use zero
     auto-dismiss timers; and restore focus cleanly on `Dismiss`.
4. **Saved-Source `0.2.8` Constraint Syntax & `renderStyle0214` Schema Rules:**
   - *Challenge:* `spatialSource028.ts:parseConstraint028` calls
     `rectangleToken028(..., bare = false)`, requiring typed `node` / `group`
     / `edge` keywords (`node dlq below node worker`) rather than bare GraphIR
     interchange shorthand (`dlq below worker`). Similarly, `validate.ts:101-109`
     rejects `'anemone'` inside `settings.renderStyle028` (requiring `'hifi'` +
     `renderStyle0214: 'anemone'`).
   - *Mitigation:* Verify `order-service.coral` both commented and uncommented
     through `parseInstalledDocument028`,
     `projectInstalledSourceToSuccessor028`, and `@coral-viz/browser` `render`,
     and emit `{ renderStyle028: 'hifi', renderStyle0214: 'anemone' }` in
     `createExampleDocument`.
5. **Reconciling Existing Tests, Cross-Package Edition Gates & `P6-03`:**
   - *Challenge:* Upgrading `order-service.coral`, expanding `catalog.json`
     (`12 -> 15` entries, `10 -> 13` notations, `'anemone'` style), and
     changing clean deep-link startup affect `exampleSources028.test.ts`,
     `example-catalog.test.mjs`, `capability-truth.test.mjs`,
     `example-catalog-browser.mjs`, and `useEditorController.test.tsx`.
   - *Mitigation:* Update every affected assertion in lockstep and verify
     `requirements-traceability.test.mjs` and `capability-truth.test.mjs` with
     executable evidence bindings.

### 2.6 Architectural-Fit Check & Revised Design Draft

Re-checking the design against `HEAD` (`c7aa34dc`) locks in four verified design
decisions:

1. **Mermaid-Paste Entry Uncollapses Slice 30 `#source` & Empty Buffer:**
   `useEditorController` owns `setSourceCollapsed(false)` (`line 1587`, already
   used by `handleWelcomeBlank` at `line 6978`). When `?entry=mermaid-paste`
   opens cleanly, `openMermaidPasteWorkspace` calls `setSourceCollapsed(false)`
   and seeds `''` when `sample` is omitted (`parseEditorSource('', 'mermaid')`
   at `line 1203` produces `0` parse errors) so the Mermaid input and
   **Convert to Editable Coral** button are immediately visible and error-free.
2. **Mermaid-Paste Sample Integrity:** Pass an explicit `mermaidPasteEntry: true`
   flag through `planFileOpen` / `commitPlannedOpen` / `TextOpen` (or dedicated
   helper feeding `commitPreparedDocument`) so `openImport` skips `sequenceDiagram`
   auto-conversion (`line 1391`) and `commitPreparedDocument` keeps
   `mermaidFileSource = false` (`line 5856`) across all allowlisted samples
   (`flowchart`, `sequence`, `erd`, `state`), keeping `dslType === 'mermaid'`,
   the `Mermaid | Coral` segmented toggle active, and 1-click **Convert to
   Editable Coral** + loss review + 1-step Undo uniform.
3. **`DeepLinkCue` Canvas-Column Placement & Coverage Discipline:** Placing
   `DeepLinkCue` inside `<Panel id="canvas">` inside `.coral-canvas-column`
   above `.coral-canvas-stage` (removing `.coral-canvas-stage` from
   `visual-system.css:70`'s `height: 100%` rule in favor of `flex: 1 1 0;
   height: auto;`) preserves `<= 12`-Tab reachability (`11`–`12` Tabs from
   `Document name` to `DSL editor`), avoids `controlSafeFitPadding` and overlay
   collisions, keeps `44px` `AppHeader` and `30px` `BottomPanel` exact, and
   keeps `CanvasPane` / `SequencePane` unaware of URL state. Extracting pure
   parsing to `deepLink.ts` and UI to `DeepLinkCue.tsx` protects
   `useEditorController.ts`'s strict per-file coverage floor (`80/80/80/75` in
   `vite.config.ts`). All new CSS rules in `visual-system.css` stay
   `.coral-*`-scoped per `userSymbolStylesheetGuard029.test.ts`.
4. **Canonical `order-service.coral` Syntax Verification:** Pin `orders` at
   `(480, 180)`, keep `worker` unpinned, and set `@coralVersion "0.2.14"` with
   `layout [direction: RIGHT]` and `constraint keep_below: node dlq below node
   worker [gap: 40]` (verified against `candidate028.ts` and
   `spatialSource028.ts`), ensuring `dlq queue` resolves as `arch-queue` and
   `@coral-viz/browser` `render()` passes with `diagnostics: []` both commented
   and uncommented.

### 2.7 Prerequisite Status & Downstream Coordination

1. **Slice 30 (`c7aa34dc` — Completed):** Editor Step 1 layout and framing
   overhaul (`44px` `AppHeader`, default-collapsed `30px` `BottomPanel`,
   collapsible `26%` `#source`, `<CanvasViewportController />` with `maxZoom:
   1.0` and `controlSafeFitPadding`, `REQ-WS1`) is landed on `dev/0.2.18`.
2. **Slice 20 (`8a6088d5` — Completed):** `website/` five-route MPA,
   `VITE_CORAL_EDITOR_ORIGIN`, `?example=<id>&catalog=1.0.0`, and
   `?entry=mermaid-paste` CTAs are landed on `dev/0.2.18`.
3. **Slice 60 Coordination:** Bump `catalog.json` / `exampleCatalog.mjs`
   `runtimeVersion` and `WELCOME_SEEN_KEY` (`0.2.17 -> 0.2.18`) atomically with
   `package.json`, `release-version.test.mjs`, and `website/` `/examples/`
   `12 -> 15` + colophon sync in Slice 60 (`P5-11`, `P6-12`).
4. **Authoritative Requirements, Architecture & Use Docs Sync (Phase 4):**
   Promote `P3-14` (`UN-01`, `UN-06`, `UN-07`), `P3-15` (`REQ-A4` +
   `REQ_VERIFICATION_LEDGER`), `P3-16` (`REQ-D1`, `REQ-D3`,
   `migration-conversion.md`), `P3-17` / `P4-06` (`dev/ARCHITECTURE.md`), and
   `P6-10` (`docs/use/how-to/start-from-an-example.md`,
   `convert-from-mermaid.md`, `conversion-support.md`, `dev/docs-feature-map.json`)
   while preserving `capability-truth.test.mjs` phrase checks (`matching
   catalog edition`, `[example gallery](https://coreyt.github.io/coral/examples/)`,
   and file-import Mermaid assertions).

---

## 3. Full Actionable Slice Plan

### 3.1 Pre-Implementation Reconciliation & Review Gate

1. **Reconcile Draft Plan (Done):** Reconciled against `HEAD` `c7aa34dc`
   (Slices 10, 20, 30) above.
2. **Max-tier Critical Plan & Design Review:** Spawn a **Max-tier** subagent to
   critically review this reconciled `slice-40/plan.md` (covering URL allowlist
   security, recovery arbitration, `renderStyle0214` serialization, `order-service`
   constraint syntax, `DeepLinkCue` `<= 12`-Tab / `controlSafeFitPadding`
   integration, and `P6-03` parity). Apply fixes in at most **one `FIX-1`
   cycle** and re-verify before implementing product code.

### 3.2 Ordered TDD (RED / GREEN) Implementation Phases

#### Phase 1: Canonical URL Contract, Flagship Catalog & `P6-03` Truth

- **Target Files:**
  - `packages/diagram-editor/src/deepLink.ts` (new pure URL parser/types)
  - [exampleCatalog.mjs](../../../../packages/diagram-editor/src/exampleCatalog.mjs)
    &
    [exampleCatalog.d.mts](../../../../packages/diagram-editor/src/exampleCatalog.d.mts)
    (`renderStyle0214?: string` on `createExampleDocument`, `mermaidEntryHref`)
  - [catalog.json](../../../../packages/diagram-editor/src/example-sources/catalog.json)
    &
    [exampleSources028.ts](../../../../packages/diagram-editor/src/exampleSources028.ts)
  - [order-service.coral](../../../../packages/diagram-editor/src/example-sources/order-service.coral)
    plus new `infrastructure.coral`, `crows-foot-erd.coral`, `uml-state.coral`
  - [notationSemantics.ts](../../../../packages/diagram-editor/src/notationSemantics.ts)
    (add `'uml-state'` with `{ symbolTypes: {}, typeSymbols: {} }`),
    [diagramUtils.ts](../../../../packages/diagram-editor/src/hooks/diagramUtils.ts)`#L535`
    (`edition === '0.2.14' || edition === '0.2.17'`),
    [useEditorController.ts](../../../../packages/diagram-editor/src/useEditorController.ts)`#L2261`
    & `#L2810` (edition-aware `getAvailableNotations0217/0214/028()`, keeping
    `examples.test.ts:96` and `useEditorController.test.tsx:8867` untouched)
  - [capability-matrix.json](../../../../scripts/fixtures/capability-matrix.json),
    [capabilities.md](../../../../docs/use/reference/capabilities.md),
    [notations.md](../../../../docs/use/reference/notations.md)
  - Tests: `packages/diagram-editor/test/deepLink.test.ts` (new),
    [exampleCatalog.test.ts](../../../../packages/diagram-editor/test/exampleCatalog.test.ts),
    [exampleSources028.test.ts](../../../../packages/diagram-editor/test/exampleSources028.test.ts),
    [scripts/example-catalog.test.mjs](../../../../scripts/example-catalog.test.mjs),
    [scripts/capability-truth.test.mjs](../../../../scripts/capability-truth.test.mjs)
- **URL Validation Matrix:**

| Query Input | Validation Outcome | Startup Behavior |
| --- | --- | --- |
| No `example`, `catalog`, `entry`, `sample` | `{ kind: 'none' }` | Normal `startupSource` + Welcome check |
| `?example=<id>&catalog=1.0.0` (known active ID) | `{ kind: 'example', entry }` | Direct load if `!hasRecoveryData`; conflict prompt if `hasRecoveryData` |
| `?entry=mermaid-paste` (optional allowlisted `sample`) | `{ kind: 'mermaid-paste', sampleId, source }` | Direct Mermaid mode (`''` if no `sample`) if `!hasRecoveryData`; conflict prompt if `hasRecoveryData` |
| `?example=erd&catalog=1.0.0` (retired ID) | `{ kind: 'error', message }` | Keep `startupSource` & recovery intact; show `role="alert"` |
| Missing/wrong `catalog`, unknown `example`/`entry`/`sample`, `example` + `entry` conflict, raw `?dsl=`/`?code=`/`?source=`/`?graph=` | `{ kind: 'error', message }` | Keep `startupSource` & recovery intact; show `role="alert"` |

- **RED Step:** Add failing tests in `deepLink.test.ts`,
  `exampleCatalog.test.ts`, `exampleSources028.test.ts`,
  `scripts/example-catalog.test.mjs`, and `scripts/capability-truth.test.mjs`
  covering:
  - allowlisted `?entry=mermaid-paste` (defaulting to `''` when `sample` is
    omitted) & `?sample=` parsing + malformed/raw-DSL rejection, and
    `mermaidEntryHref` parity with `website/src/data/links.js`;
  - `0.2.14`/`0.2.17` `sourceEdition` and `'anemone'` `preview.style` support in
    `createExampleDocument` (`renderStyle028: 'hifi'`, `renderStyle0214:
    'anemone'`), updating `scripts/example-catalog.test.mjs:34` to verify
    `renderStyle028 === 'hifi'` and `renderStyle0214 === 'anemone'` for
    `'anemone'` entries;
  - pre-pinned `order-service.coral` (`@coralVersion "0.2.14"`, `pinned: true`
    on `client`, `api`, `orders` at `(480, 180)`, unpinned `worker` without
    coordinates, `layout [direction: RIGHT]`, and zero diagnostics in
    `projectInstalledSourceToSuccessor028` and `@coral-viz/browser` `render()`
    both commented and uncommented with `dlq queue` + `constraint keep_below:
    node dlq below node worker [gap: 40]`);
  - `exampleSources028.test.ts` updates (`line 9` `getAvailableNotations0217()`,
    `line 19` `uml-state` `profile.id === 'uml-state'`, and `lines 51-67`
    updated `order-service` positions/pins);
  - `15` catalog entries across `13` notations (`getAvailableNotations0217()`),
    keeping `erd` retired for legacy Chen while adding `crows-foot-erd`
    (`"Order store schema"`), `infrastructure` (`"Cloud infrastructure"`), and
    `uml-state` (`"Order lifecycle state"`);
  - `P6-03` `capability-matrix.json` (`13` notations incl. `notation-block`,
    `notation-infrastructure`, `notation-uml-state` bound to live `.test.ts`
    `caseId`s), `` `notation-infrastructure` `` / `` `notation-uml-state` ``
    in `capabilities.md` (preserving `capability-truth.test.mjs:288,293,296`),
    `{#infrastructure}` in `notations.md`, and `capability-truth.test.mjs:76,
    118,129,130,284`.
- **GREEN Step:** Implement `deepLink.ts`, update `exampleCatalog.mjs` /
  `exampleCatalog.d.mts`, update `notationSemantics.ts`, `diagramUtils.ts:535`,
  and `useEditorController.ts:2261,2810`, update `order-service.coral`, author
  the three edition-pinned `.coral` files, update `catalog.json` and
  `exampleSources028.ts`, update `capability-matrix.json` / `capabilities.md` /
  `notations.md`, and align test assertions across `packages/diagram-editor/test/`
  and `scripts/`.

#### Phase 2: Controller Startup, Recovery Arbitration & Mermaid-Paste Entry

- **Target Files:**
  - [useEditorController.ts](../../../../packages/diagram-editor/src/useEditorController.ts)
  - [GuidanceDialogs.tsx](../../../../packages/diagram-editor/src/GuidanceDialogs.tsx)
  - Tests:
    [useEditorController.test.tsx](../../../../packages/diagram-editor/test/useEditorController.test.tsx),
    [GuidanceDialogs.test.tsx](../../../../packages/diagram-editor/test/GuidanceDialogs.test.tsx)
- **Startup State Transitions (on `recoverySettled`):**
  1. Compute `deepLink` once at mount via `useState(() =>
     parseStartupDeepLink(window.location.search, exampleCatalog))`.
  2. When `recoverySettled && !startupGuidancePresentedRef.current`:
     - Mark `startupGuidancePresentedRef.current = true`.
     - If `deepLink.kind === 'error'` -> open `WelcomeDialog` with
       `exampleLinkError` visible, preserve `startupSource`.
     - Else if `hasRecoveryData` -> open `WelcomeDialog` with `hasRecovery:
       true`, `Recover your work` primary, and explicit `linkedExample` /
       `linkedMermaidPaste` action (`Open requested example` / `Open Mermaid
       paste`); leave `coral-diagram-recovery` untouched.
     - Else if `deepLink.kind === 'example'` -> suppress `WelcomeDialog`,
       call shared helper `openExampleDocument(entry, { showCue: true })`
       (using `openFile`, keeping `replacementNeedsConfirmationRef.current =
       false`, setting `deepLinkCue`), do NOT mutate `WELCOME_SEEN_KEY`.
     - Else if `deepLink.kind === 'mermaid-paste'` -> suppress `WelcomeDialog`,
       call `openMermaidPasteWorkspace(sample, { showCue: true })` using
       `mermaidPasteEntry: true` in `planFileOpen` / `commitPlannedOpen` /
       `TextOpen` (skipping `openImport` `sequenceDiagram` auto-convert at `line
       1391`, keeping `mermaidFileSource = false` at `line 5856` so the
       `Mermaid | Coral` toggle stays active, seeding `''` with `0` parse
       errors when `sample` is omitted, calling `setSourceCollapsed(false)`, and
       keeping `replacementNeedsConfirmationRef.current = false`), setting
       `deepLinkCue`.
     - Else -> existing behavior (open `WelcomeDialog` if
       `localStorage.getItem(WELCOME_SEEN_KEY) !== 'true'`).
- **RED Step:** Add/update tests in `useEditorController.test.tsx` (including
  `line 726` `renderStyle0214: 'anemone'` expectation on `'anemone'` catalog
  examples) and `GuidanceDialogs.test.tsx` proving:
  - direct load of `?example=order-service&catalog=1.0.0` when
    `!hasRecoveryData` (`welcome.isOpen === false`, `deepLinkCue !== null`,
    `localStorage['coral-diagram-recovery'] === null`, `documentKey` increments,
    `anemone` style active, `WELCOME_SEEN_KEY` untouched);
  - direct load of `?entry=mermaid-paste` (empty `''` with `0` parse errors)
    and `?entry=mermaid-paste&sample=sequence` / `flowchart` (even with initial
    `sourceCollapsed: true`: uncollapses source pane, skips `sequenceDiagram`
    auto-convert, keeps `dslType === 'mermaid'` and `Mermaid | Coral` toggle
    active, `Convert to Editable Coral` converts with `0` fetch calls, clears
    cue, 1-step Undo restores Mermaid input);
  - recovery-conflict safety when `hasRecoveryData === true` (prompts recovery
    first, preserves `coral-diagram-recovery`, honors confirm cancellation);
  - invalid/retired queries never mutate `startupSource` or recovery;
  - `deepLinkCue` clears automatically on manual dismiss, `handleApplyRecovery`
    (`line 6310` across all branches), `openFile`, `replaceDocument`,
    `handleWelcomeBlank`, and `handleConvertMermaidToCoral`.
- **GREEN Step:** Implement startup state transitions, paste-entry flags, and
  cue cleanup in `useEditorController.ts` and `WelcomeDialog` conflict props in
  `GuidanceDialogs.tsx`.

#### Phase 3: Lightweight Dismissible Status Cue (Slice 30 Layout-Safe)

- **Target Files:**
  - `packages/diagram-editor/src/components/DeepLinkCue.tsx` (new)
  - [AppView.tsx](../../../../packages/diagram-editor/src/AppView.tsx)
  - [visual-system.css](../../../../packages/diagram-editor/src/visual-system.css)
  - Tests: `packages/diagram-editor/test/components/DeepLinkCue.test.tsx` (new),
    [App.test.tsx](../../../../packages/diagram-editor/test/App.test.tsx),
    [userSymbolStylesheetGuard029.test.ts](../../../../packages/diagram-editor/test/userSymbolStylesheetGuard029.test.ts)
- **RED Step:** Add component & App integration tests verifying:
  - cue renders inside `#canvas` above `.coral-canvas-stage` (inside
    `.coral-canvas-column`, with `.coral-canvas-stage` removed from
    `visual-system.css:70`'s `height: 100%` rule and set to `flex: 1 1 0;
    height: auto;`) using `.coral-notice` / `.coral-notice--cue` styling,
    concise context, one contextual action button (`Reflow` or `Convert to
    Editable Coral` or `Open Welcome and Examples`), and `Dismiss`;
  - cue never steals `document.activeElement` on mount;
  - `guidanceAnnouncement` updates politely (`role="status"`);
  - dismissing removes the cue cleanly with no modal backdrop, zero auto-dismiss
    timers, and clean focus restoration (`DSL editor` when visible, else
    `.coral-source-toggle` or canvas).
- **GREEN Step:** Build `DeepLinkCue.tsx`, update `visual-system.css:68-71`
  (`.coral-canvas-column`, `.coral-canvas-stage`, and `.coral-notice--cue`,
  passing `userSymbolStylesheetGuard029.test.ts`), and wire controller
  `deepLinkCue` props inside `<Panel id="canvas">` in `AppView.tsx`.

#### Phase 4: Online Gallery, Authoritative Docs & E2E Verification

- **Target Files:**
  - [scripts/example-catalog.mjs](../../../../scripts/example-catalog.mjs) &
    [scripts/example-catalog-browser.mjs](../../../../scripts/example-catalog-browser.mjs)
  - [user-needs.md](../../../requirements/user-needs.md),
    [system-requirements.md](../../../requirements/system-requirements.md),
    [dev/requirements.md](../../../requirements.md),
    [migration-conversion.md](../../../requirements/specs/migration-conversion.md),
    [dev/ARCHITECTURE.md](../../../ARCHITECTURE.md),
    [scripts/requirements-traceability.test.mjs](../../../../scripts/requirements-traceability.test.mjs)
  - [start-from-an-example.md](../../../../docs/use/how-to/start-from-an-example.md),
    [convert-from-mermaid.md](../../../../docs/use/how-to/convert-from-mermaid.md),
    [conversion-support.md](../../../../docs/use/reference/conversion-support.md),
    [dev/docs-feature-map.json](../../../docs-feature-map.json)
  - `e2e/slice40-deep-links.spec.ts` (new Playwright spec)
- **RED Step:**
  - Update `scripts/example-catalog-browser.mjs` happy-path and user-symbol
    scenarios to assert direct open (`WelcomeDialog` absent, `DeepLinkCue`
    visible & dismissible, `order-service` `'anemone'` style) while keeping
    `verifyInvalidLink` and `verifyCancellation` strict.
  - Extend `scripts/requirements-traceability.test.mjs` expectations for
    `REQ-A4` (`VerAC-A4.1`–`A4.3`) in `REQ_VERIFICATION_LEDGER`.
  - Author `e2e/slice40-deep-links.spec.ts` verifying:
    1. `?example=order-service&catalog=1.0.0` direct load (`0` dialogs,
       collapsed `BottomPanel`, `<= 100%` `fitView` clear of all 4 overlays and
       `DeepLinkCue`) -> uncomment `dlq` lines -> `Reflow` -> verify
       `client`/`api`/`orders` keep exact pinned coordinates while `worker` and
       `dlq` reflow dynamically;
    2. `?entry=mermaid-paste` (empty buffer, `0` parse errors) and
       `?entry=mermaid-paste&sample=sequence` / `flowchart` (with prior
       `sourceCollapsed: true` in `coral.workspace.v1`, confirming `EditorPane`
       uncollapses and `sequenceDiagram` stays Mermaid before click) -> 1-click
       `Convert to Editable Coral` -> editable Coral (`0` network/LLM calls) +
       1-step Undo back to Mermaid;
    3. `hasRecoveryData` conflict -> `WelcomeDialog` opens focused on `Recover
       your work`, preserves `coral-diagram-recovery` bytes, and restores cleanly;
    4. invalid/retired links (`?example=erd&catalog=1.0.0`,
       `?entry=mermaid-paste&sample=evil`, `?example=order-service&dsl=evil`)
       refuse safely without mutation;
    5. `<= 12`-Tab reachability (`Document name` -> `DSL editor`) holds even
       with `DeepLinkCue` visible, and `DeepLinkCue` keyboard `Dismiss`
       (`Enter`/`Space`) removes the cue without focus loss or focus theft;
    6. `website/` build (`VITE_CORAL_EDITOR_ORIGIN=http://127.0.0.1:4173/coral/`)
       -> clicking live `/examples/` / `/` CTAs opens real local editor
       deep-link and Mermaid-paste sessions end-to-end.
- **GREEN Step:** Update `scripts/example-catalog.mjs:65-67` stale static HTML
  copy (`direct-open`, `0.2.14`/`0.2.17`, `crows-foot-erd`) and
  `scripts/example-catalog-browser.mjs`, promote `P3-14`–`P3-17` / `P4-06` /
  `P6-10` into `dev/requirements*`, `dev/ARCHITECTURE.md`, and `docs/use/`
  (preserving `capability-truth.test.mjs`-checked sentences), and verify all
  unit, contract, traceability, gallery, website, and Playwright specs pass.

### 3.3 Blast-Radius Check & Pro-Tier Code Review

- **Blast-Radius Audit Targets:**
  - `packages/diagram-editor/vite.config.ts` per-file coverage floor (`80/80/
    80/75` on `src/useEditorController.ts` and `src/editorRevision.ts`);
  - [e2e/slice40-guidance.spec.ts](../../../../e2e/slice40-guidance.spec.ts),
    [e2e/slice30-layout-overhaul.spec.ts](../../../../e2e/slice30-layout-overhaul.spec.ts),
    and [e2e/editor.spec.ts](../../../../e2e/editor.spec.ts) (`<= 12`-Tab budget
    must pass untouched);
  - [e2e/slice55-open.spec.ts](../../../../e2e/slice55-open.spec.ts) &
    [e2e/text-export0217.spec.ts](../../../../e2e/text-export0217.spec.ts);
  - [userSymbolStylesheetGuard029.test.ts](../../../../packages/diagram-editor/test/userSymbolStylesheetGuard029.test.ts)
    (new CSS rules in `visual-system.css` stay `.coral-*`-scoped);
  - [scripts/online-delivery.integration.test.mjs](../../../../scripts/online-delivery.integration.test.mjs)
    (reproducible `build/site/examples/` generation & browser gallery check);
  - [scripts/requirements-traceability.test.mjs](../../../../scripts/requirements-traceability.test.mjs),
    [scripts/release-version.test.mjs](../../../../scripts/release-version.test.mjs),
    and
    [scripts/offline-retirement.test.mjs](../../../../scripts/offline-retirement.test.mjs)
    (keep `coral-welcome-seen:0.2.17` intact until Slice 60, and keep
    `@coral-viz/browser` well below Slice 10's `900 KiB` IIFE ceiling).
- **Pro-tier Code Review:** Invoke a **Pro-tier** subagent to inspect the full
  Slice 40 diff for security (XSS/allowlist), recovery non-destruction,
  no-auto-save on unedited deep links, Slice 30 layout/`12`-Tab/`controlSafeFitPadding`
  compatibility, `P6-03` evidence truth, and zero throwaway modal UI.

### 3.4 Standard-Tier Verification Matrix

Execute all checks via a **Standard-tier** verification subagent after final
edits (zero skipped or relaxed assertions):

| Check | Command | Expected Scope & Pass Bar |
| --- | --- | --- |
| Editor unit & coverage gate | `npm run test:coverage:gate` | `100%` tests pass; `useEditorController.ts` & overall `>= 80/80/80/75` |
| Shared catalog contract | `node --test scripts/example-catalog.test.mjs` | `0` failures across all `15` entries, `anemone` style, invalid/retired rejections |
| Traceability, capability truth & docs | `node --test scripts/requirements-traceability.test.mjs && npm run test:capability-truth && npm run check:docs && npm run lint:md` | `0` broken links, `0` lint issues, `13`-notation/`15`-entry parity, `REQ-A4` ledger valid |
| Typecheck, lint & build | `npm run typecheck && npm run lint && npm run build` | Clean TS `6.0.3`, ESLint, and Vite builds |
| Browser E2E canary, layout & Slice 40 | `npx playwright test e2e/slice40-guidance.spec.ts e2e/slice30-layout-overhaul.spec.ts e2e/editor.spec.ts e2e/slice40-deep-links.spec.ts e2e/slice55-open.spec.ts e2e/text-export0217.spec.ts` | `0` retries, all Chromium journeys green |
| Full online site integration | `npm run test:online-delivery && npm run test:online-delivery:integration` | Reproducible `build/site/examples/`, updated browser gallery checks green |
| Website CTA integration smoke | `cd website && VITE_CORAL_EDITOR_ORIGIN=http://127.0.0.1:4173/coral/ npm run build && npm run test:smoke` | Website links resolve to local editor deep-link & Mermaid-paste flows cleanly |

### 3.5 Risks, Rollback & Exit Criteria

- **Key Risks & Mitigations:**
  1. *Silent recovery overwrite or false dirty snapshot on deep-link load:*
     Mitigated by gating startup strictly on `recoverySettled &&
     !hasRecoveryData` and keeping `replacementNeedsConfirmationRef = false`.
  2. *`DeepLinkCue` violating Slice 30 `12`-Tab budget or canvas framing:*
     Mitigated by placing `<DeepLinkCue />` inside `<Panel id="canvas">` above
     `.coral-canvas-stage` (after `#source` in DOM order, outside `.react-flow`
     so `controlSafeFitPadding` stays untouched) and restoring focus on
     `Dismiss`.
  3. *Catalog/edition validation or `P6-03` drift:* Mitigated by keeping
     `exampleCatalog.mjs` the single validator for browser and Node
     `scripts/example-catalog.mjs`, verifying `order-service.coral` via
     `parseInstalledDocument028`, and keeping `runtimeVersion` aligned with
     `package.json` until Slice 60.
- **Rollback:** All changes stay confined to `@coral-viz/diagram-editor`,
  `scripts/example-catalog*`, `scripts/capability-truth.test.mjs`,
  `scripts/fixtures/capability-matrix.json`,
  `scripts/requirements-traceability.test.mjs`, `dev/requirements*`,
  `dev/ARCHITECTURE.md`, `dev/docs-feature-map.json`, `docs/use/`, and `e2e/`
  (zero public package API or grammar changes). Reverting Slice 40 restores
  `WelcomeDialog`-first deep-link selection cleanly.
- **Durable Status Record:** Record execution commits, verification outputs,
  and any follow-up notes in `dev/releases/0.2.18/status/slice-40.md`.
- **Exit Criteria:**
  1. Reconciled plan passed **Max-tier** review (`<= 1` `FIX-1` cycle).
  2. Every `S40-AC-*` criterion implemented via TDD and verified by passing
     tests in Section 3.4.
  3. **Pro-tier** code review and **Standard-tier** verification sign off with
     zero unresolved findings.
  4. `dev/releases/0.2.18/status/slice-40.md` written and all Slice 40 changes
     committed cleanly on `dev/0.2.18`.
