# Coral 0.2.18 — Slice 40: Deep-Linked Examples & Cue

Status: **Draft (Part C Slice Plan)** — governed by the
[Coral 0.2.18 Release Plan](../plan.md) and
[Slice Execution Prompt](../../../templates/slice-execution-prompt.md). Do not
implement product code until Slice 40 enters active execution and passes its
pre-implementation reconciliation and **Max-tier** review gates.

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
  (`build/site/examples/`) consume this canonical contract and configure editor
  origins cleanly across production (`https://coreyt.github.io/coral/`) and
  local/CI Playwright verification.
- **Explicit Anti-Goal (No Throwaway Modal UI):** Slice 40 explicitly **skips**
  building any temporary "no shape toolbar" onboarding modal or throwaway help
  wizard, because Coral `0.2.20` (Step 2 of
  [editor-stencil-palette-and-layout.md](../../../designs/editor-stencil-palette-and-layout.md))
  delivers the real notation-scoped drag-and-drop stencil palette. Instead,
  safe deep links bypass `WelcomeDialog` and surface a **lightweight
  dismissible status cue**.

---

## 2. Slice Prep (Required Methodology)

### 2.1 Goals of Slice 40

1. **Canonical Shareable URL Contract:** Standardize and validate
   `?example=<id>&catalog=<version>` and a 1-click **"Paste Mermaid -> Convert
   to Coral"** entry query (`?entry=mermaid-paste`, optionally paired with an
   allowlisted `&sample=<id>`) with strict fail-closed validation.
2. **Direct Landing When Safe:** Suppress `WelcomeDialog` on valid deep links
   whenever `hasRecoveryData` is `false`, opening visitors straight into the
   Slice 30 split workspace (`EditorPane` + `CanvasPane`) with zero extra modal
   clicks and zero spurious dirty/recovery state.
3. **Zero-Loss Recovery Arbitration:** Never overwrite, clear, or silently
   supersede `coral-diagram-recovery` when `hasRecoveryData` is `true`; keep
   recovery primary and let the author explicitly choose between restoring
   unsaved work and opening the requested example or Mermaid-paste mode.
4. **Pre-Pinned Flagship Catalog & Edition Coverage:** Upgrade the flagship
   `order-service` example with `@ (x, y) pinned` anchors, an unpinned node for
   visceral `Reflow` contrast, and a 3-line commented extension snippet; expand
   the shared catalog to admit `0.2.14` (`infrastructure`, Crow's Foot `erd`)
   and `0.2.17` (visual `uml-state`) examples and `anemone` preview styling.
5. **Lightweight Dismissible Status Cue:** Replace modal friction with a
   compact, accessible, non-focus-stealing status strip explaining what opened
   and offering one direct next action plus keyboard-operable dismissal.
6. **Configurable Website-to-Editor Origin & Canary Stability:** Allow
   `website/` CTAs to target local/ephemeral editor preview origins in
   local/CI Playwright runs via `VITE_CORAL_EDITOR_ORIGIN`, while keeping
   [slice40-guidance.spec.ts](../../../../e2e/slice40-guidance.spec.ts) green.

### 2.2 Proposed Local User Needs, Requirements & Acceptance Criteria

*Temporary Slice 40 IDs below remain local until Slice 60 / authoritative
requirements reconciliation.*

#### Proposed User Needs

- **`S40-UN-1` (Zero-Friction Deep-Link Activation — P1):** A first-time
  visitor following an example CTA from the website or docs lands directly on a
  working, pre-pinned diagram and readable source pane in one navigation, with a
  lightweight cue showing what to try next and zero login or modal barriers.
- **`S40-UN-2` (Zero-Loss Recovery Arbitration — P1):** A returning author with
  unsaved local recovery data who clicks a deep link never has their draft
  silently overwritten or discarded; they explicitly choose whether to restore
  their draft or open the linked entry.
- **`S40-UN-3` (1-Click Mermaid Migration Entry — P5):** A visitor arriving from
  Mermaid comparison surfaces enters Coral directly in Mermaid source mode with
  a clear 1-click path to deterministic, zero-LLM conversion and atomic Undo.

#### Proposed Requirements & Acceptance Criteria

- **`S40-REQ-1` (Canonical URL Schema & Allowlist Validation):**
  - Parse `window.location.search` through one pure validator shared across
    editor startup, `exampleCatalog.mjs`, and `website/` link builders.
  - Accept only:
    1. `?example=<id>&catalog=<version>` validated by `resolveExample`;
    2. `?entry=mermaid-paste` with optional allowlisted `&sample=<id>`
       (`flowchart`, `sequence`, `erd`, `state`) or empty/starter buffer;
    3. optional existing dev flags (`controlled-provider=1`, `online=0.2.6`)
       left undisturbed.
  - Reject arbitrary inline DSL/JSON payloads in URLs (no `?dsl=`, `?code=`, or
    hash-encoded arbitrary graphs) and fail closed on missing `catalog`, wrong
    `catalog`, unknown/retired `example`, unknown `entry`, or unknown `sample`.
  - **`S40-AC-1.1`:** Valid `?example=<id>&catalog=<version>` resolves an exact
    catalog entry; `exampleHref` emits canonical query strings against any
    configured editor path or origin.
  - **`S40-AC-1.2`:** Valid `?entry=mermaid-paste` opens `dslType === 'mermaid'`
    with `Convert to Editable Coral` enabled and `EditorPane` expanded, making
    zero network or LLM calls.
  - **`S40-AC-1.3`:** Invalid, missing-version, or retired deep-link queries
    (including `example=erd&catalog=1.0.0`) produce a sanitized text refusal
    rendered via React text bindings (`0` raw HTML sinks) and leave current
    source, canvas, and `coral-diagram-recovery` untouched.
- **`S40-REQ-2` (Direct Open & Recovery-Conflict Safety):**
  - Startup waits for `recoverySettled` before acting on any deep link.
  - When `recoverySettled && !hasRecoveryData` and the deep link is valid:
    suppress `WelcomeDialog`, replace startup content via the shared
    `commitPlannedOpen` / `commitPreparedDocument` transaction, keep
    `replacementNeedsConfirmationRef.current === false` so an unedited deep link
    never creates a dirty recovery snapshot, and leave `WELCOME_SEEN_KEY`
    unchanged unless `WelcomeDialog` itself is opened and closed.
  - When `recoverySettled && hasRecoveryData` and the deep link is valid: open
    `WelcomeDialog` with `Recover your work` focused first (`data-primary`),
    surface explicit **Open requested example** or **Open Mermaid paste** and
    **Discard recovery** actions, and keep
    `localStorage['coral-diagram-recovery']` byte-identical until the user
    explicitly recovers, discards, or edits.
  - **`S40-AC-2.1`:** Clean browser profile visiting
    `?example=order-service&catalog=1.0.0` renders `order-service` directly with
    `WelcomeDialog` closed (`0` dialogs), `coral-diagram-recovery` absent, and
    nodes fitted under Slice 30 defaults.
  - **`S40-AC-2.2`:** Profile containing `coral-diagram-recovery` visiting
    `?example=order-service&catalog=1.0.0` or `?entry=mermaid-paste` opens
    `WelcomeDialog` focused on `Recover your work`, preserves recovery bytes
    verbatim if the user opens the link or cancels replacement, and restores
    the draft cleanly if the user chooses recovery.
- **`S40-REQ-3` (Flagship Pre-Pinned & Multi-Edition Catalog):**
  - Update `order-service.coral` in canonical `0.2.8` syntax so core nodes carry
    `@ (x, y) pinned`, `worker` stays unpinned, and a 3-line commented-out
    dead-letter queue snippet uses valid `SPEC.md` `constraint` syntax; set its
    catalog style appropriately (`anemone` or `hifi`, verified across render and
    editor).
  - Expand `exampleCatalog.mjs` allowlists to admit `0.2.14` and `0.2.17`
    `sourceEdition` values, `'anemone'` in `preview.style`, and flagship
    notations (`infrastructure`, Crow's Foot `erd` under ID `crows-foot-erd` so
    legacy Chen `erd` remains explicitly retired, and visual `uml-state`).
  - Keep saved-source editions `0.2.8`, `0.2.9`, `0.2.14`, and `0.2.17`
    immutable.
  - **`S40-AC-3.1`:** `createExampleDocument` emits valid `DocumentSettings`
    (`renderStyle028` in `'lowfi' | 'hifi'` plus `renderStyle0214: 'anemone'`
    when `preview.style === 'anemone'`).
  - **`S40-AC-3.2`:** `scripts/example-catalog.mjs`,
    [scripts/example-catalog.test.mjs](../../../../scripts/example-catalog.test.mjs),
    [scripts/capability-truth.test.mjs](../../../../scripts/capability-truth.test.mjs),
    and
    [exampleSources028.test.ts](../../../../packages/diagram-editor/test/exampleSources028.test.ts)
    pass with `0` error diagnostics and exact catalog/notation counts.
- **`S40-REQ-4` (Lightweight Dismissible Status Cue):**
  - Present a compact non-blocking cue (`DeepLinkCue`) on direct deep-link or
    Mermaid-paste load, paired with a polite `role="status"` live announcement
    (`guidanceAnnouncement`) without stealing focus from the workspace.
  - Include concise context, one contextual action (`Reflow layout` for
    `order-service`, `Convert to Editable Coral` for `mermaid-paste`, or `Open
    Welcome and Examples` link), and a keyboard-reachable **Dismiss** button.
  - Never auto-dismiss on a timer while interactive actions exist; clear
    automatically on manual dismissal, conversion completion, or opening another
    document.
  - **`S40-AC-4.1`:** Direct deep-link opening displays the cue without opening
    a modal or moving `document.activeElement` into a trap; clicking or pressing
    `Enter`/`Space` on `Dismiss` removes the cue and keeps focus usable.
- **`S40-REQ-5` (Configurable Website Editor Origin & Canary Preservation):**
  - Expose configurable editor base URL (`VITE_CORAL_EDITOR_ORIGIN`, defaulting
    to `https://coreyt.github.io/coral/`) in `website/` link generation so local
    and CI Playwright runs verify real `website/` -> local editor deep-link and
    Mermaid-paste handoffs without touching production defaults.
  - **`S40-AC-5.1`:** Existing canary tests in
    [slice40-guidance.spec.ts](../../../../e2e/slice40-guidance.spec.ts) pass
    unmodified, and new Playwright specs verify deep-link opening, pinned
    reflow, 1-click Mermaid-paste conversion, recovery conflict safety, and
    website CTA handoff against a local editor origin.

### 2.3 Architecture Read & Fit Check

Reading [dev/ARCHITECTURE.md](../../../ARCHITECTURE.md),
[editor-shell-state.md](../../../designs/editor-shell-state.md),
[onboarding-and-guidance.md](../../../designs/onboarding-and-guidance.md),
[useEditorController.ts](../../../../packages/diagram-editor/src/useEditorController.ts),
and [slice40-guidance.spec.ts](../../../../e2e/slice40-guidance.spec.ts)
confirms five critical architectural invariants:

1. **Single Orchestration & Open Pipeline:** `useEditorController.ts` is the
   sole owner of `dsl`, `dslType`, `sourceGraphRef`, `editorRevision`,
   `planFileOpen`, `commitPlannedOpen`, `prepareDocumentReplacement`,
   `commitPreparedDocument`, `useAutoRecovery`, and guidance state. Deep-link
   loading MUST execute through `planFileOpen` / `commitPlannedOpen` (never
   introducing a parallel parser, store, or direct `setDsl` shortcut).
2. **Startup Layout Race & Revision Cancellation:** On mount,
   `useEditorController.ts` initializes `dsl` with `startupSource`
   (`flowchart.coral`) and starts an initial `updateDiagram` effect (`lines
   6059-6063`), while `useAutoRecovery` settles `isSettled` in its mount
   effect. When `recoverySettled` becomes `true` and a valid deep link replaces
   `startupSource`, `commitPreparedDocument` increments `documentKeyRef`, calls
   `revisions.beginSource()`, cancels active gestures, and issues `'full'`
   layout — ensuring `editorRevision` rejects any stale `startupSource` ELK
   reply cleanly.
3. **Auto-Save Guard (`replacementNeedsConfirmationRef`):** Auto-recovery
   snapshots only begin after `replacementNeedsConfirmationRef.current` becomes
   `true` (`line 6209`). `openFile` explicitly resets it to `false` (`line
   5880`) so opening a bundled or local document does not immediately mark an
   unedited file as unsaved recovery data. Direct deep-link startup MUST
   preserve that exact invariant.
4. **Immutable Saved-Source Editions & Shared Catalog:** `0.2.8`, `0.2.9`,
   `0.2.14`, and `0.2.17` source contracts remain untouched.
   `exampleCatalog.mjs` is dependency-free (imported in both Node
   `scripts/example-catalog.mjs` and browser `exampleSources028.ts` /
   `useEditorController.ts`), and `scripts/example-catalog.mjs` enforces
   `catalog.runtimeVersion === package.json.version` (`0.2.17` until Slice 60
   bumps all workspace packages to `0.2.18`).
5. **Canary & Existing Contract Preservation:**
   [slice40-guidance.spec.ts](../../../../e2e/slice40-guidance.spec.ts) tests
   `Blank diagram`, source-dock sizing, opening/saving/reopening the 10 `0.2.8`
   Welcome examples, and `Help`/`About` dialogs. Meanwhile,
   [example-catalog-browser.mjs](../../../../scripts/example-catalog-browser.mjs)
   and
   [useEditorController.test.tsx](../../../../packages/diagram-editor/test/useEditorController.test.tsx)
   currently assert the old `0.2.9` rule (opening `WelcomeDialog` even when
   `hasRecoveryData === false`). Reconciling those tests explicitly with the new
   direct-open contract is required for a clean fit.

### 2.4 Initial Design Draft

1. **Canonical Shareable URL Schema (`packages/diagram-editor/src/deepLink.ts`
   & `exampleCatalog.mjs`):**
   - Supported query params:
     - **Example deep link:** `?example=<id>&catalog=<version>` (resolved
       strictly through `resolveExample(exampleCatalog, catalog, example)`).
     - **Mermaid-paste entry:** `?entry=mermaid-paste` with optional
       `&sample=<sampleId>` where `sampleId` is strictly allowlisted
       (`'flowchart' | 'sequence' | 'erd' | 'state'`), seeding the matching
       starter Mermaid snippet from a small frozen map (or blank Mermaid header
       comment when `sample` is omitted) and setting `dslType = 'mermaid'`.
   - Validation rules:
     - Ignore unrelated params (`controlled-provider`, `online`) handled by
       their existing owners; reject simultaneous conflicting `example` +
       `entry`.
     - Reject missing/wrong `catalog`, unknown/retired `example`, unknown
       `entry`, unknown `sample`, or any disallowed raw-code param (`dsl`,
       `code`, `source`, `graph`) with a structured `{ kind: 'error', message }`
       result.
   - Link builder & configurable origin:
     - Extend `exampleHref` and add `mermaidEntryHref(baseUrl, sample?)` in
       `exampleCatalog.mjs` (or a small shared URL helper) so `website/` and
       `scripts/example-catalog.mjs` construct identical URLs.
     - In `website/`, read `import.meta.env.VITE_CORAL_EDITOR_ORIGIN` (default
       `'https://coreyt.github.io/coral/'`), normalizing trailing `/` before
       appending `?example=...` or `?entry=mermaid-paste`.
2. **Startup Arbitration & Recovery-Conflict Safety (`useEditorController.ts`
   & `GuidanceDialogs.tsx`):**
   - Replace `exampleLink` initialization with `parseStartupDeepLink(
     window.location.search, exampleCatalog)`.
   - After `recoverySettled`:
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
       (`setShowWelcome(false)`), commit the requested example (via
       `openFile` / `commitPlannedOpen` using `createExampleDocument`) or
       Mermaid-paste buffer (ensuring `workspaceStore.update({ sourceCollapsed:
       false })` / visible `EditorPane` from Slice 30 if collapsed), keep
       `replacementNeedsConfirmationRef.current = false`, and activate
       `deepLinkCue`.
3. **Pre-Pinned Flagship Examples & Catalog Updates:**
   - Update
     [order-service.coral](../../../../packages/diagram-editor/src/example-sources/order-service.coral)
     to pre-pin `client`, `api`, and `orders` (`@ (x, y) pinned`), keep `worker`
     unpinned, use valid `SPEC.md` `layout [direction: RIGHT]`, and include
     the 3-line commented `dlq` snippet (`// constraint keep_below: dlq below
     worker [gap: 40]`).
   - Add 3 new authored `.coral` masters under
     `packages/diagram-editor/src/example-sources/`:
     - `infrastructure.coral` (`@diagram infrastructure`, `@coralVersion
       "0.2.14"`),
     - `crows-foot-erd.coral` (`@diagram erd`, `@coralVersion "0.2.14"`,
       keeping `id: "erd"` in `catalog.json`'s `retired` list as legacy Chen
       ERD so retired-URL checks stay valid),
     - `uml-state.coral` (`@diagram uml-state`, `@coralVersion "0.2.17"`).
   - Update `exampleCatalog.mjs` (`notations`, `sourceEdition` allowing
     `'0.2.8' | '0.2.9' | '0.2.14' | '0.2.17'`, `preview.style` allowing
     `'lowfi' | 'hifi' | 'anemone'`, and `createExampleDocument` mapping
     `'anemone'` to `renderStyle028: 'hifi'` + `renderStyle0214: 'anemone'`).
   - Update `catalog.json` (`15` entries across `13` notations, using
     `preview.style: 'anemone'` on `order-service` and `architecture`) and keep
     `runtimeVersion` synced with `package.json` (`0.2.17` until Slice 60).
4. **Lightweight Dismissible Status Cue (`DeepLinkCue.tsx` & `AppView.tsx`):**
   - Render a slim dismissible bar in `AppView.tsx` between `AppHeader` and
     `workspace-vertical` (mirroring `RecoveryBanner`'s `.coral-notice` layout
     so canvas height adjusts naturally and Slice 30's `fitView` and
     `FloatingToolbar` are never occluded even when `EditorPane` is collapsed).
   - Display concise context (`Opened "An order, from request to storage" —
     uncomment the dead-letter queue lines and click Reflow to see pinned nodes
     hold` or `Mermaid paste mode — paste Mermaid below and click Convert to
     Editable Coral`), one contextual button (`Reflow` or `Convert to Editable
     Coral` when applicable), and a `Dismiss` button (`aria-label="Dismiss
     notice"`).
   - Announce via `guidanceAnnouncement` (`role="status"` `aria-live="polite"`);
     do not steal focus and do not set an auto-dismiss timer.

### 2.5 Challenging Aspects & Web Research Findings

Targeted `search_web` research identified four concrete engineering challenges
and proven mitigations:

1. **URL State Security, XSS & Parser DoS Prevention (OWASP Input Validation &
   Web Frontend Security patterns):**
   - *Challenge:* Client-side deep-link URLs are fully user-controlled inputs.
     Accepting arbitrary raw source (`?dsl=...`) creates URL-length truncation
     bugs across browsers/proxies, `Referer` leaks, oversized-payload parser
     stalls, and DOM-XSS risks if error text is rendered unsafely.
   - *Research-backed approach:* Enforce strict **allowlist validation** (regex
     identities, exact `catalogVersion` equality, closed `entry` and `sample`
     enums) rather than blocklists; reject disallowed params cleanly; render all
     refusal messages purely through React text interpolation (zero
     `innerHTML`, zero dynamic location redirects).
2. **Unsaved `localStorage` Draft vs. Deep-Link Conflict UX ("Never Overwrite"
   & Zero Cross-Contamination):**
   - *Challenge:* Generic `localStorage` recovery (`coral-diagram-recovery`)
     collides with incoming `?example=` / `?entry=` URLs. Auto-loading over
     recovery silently destroys work; auto-restoring recovery into a deep link
     contaminates context; auto-saving an untouched deep link creates false
     recovery prompts on the next reload.
   - *Research-backed approach:* Halt automatic deep-link replacement whenever
     `hasRecoveryData === true`; present a clear conflict choice prioritizing
     draft recovery (`Recover your work` focused first) while keeping
     `coral-diagram-recovery` byte-identical across non-destructive choices;
     require explicit edit intent (`replacementNeedsConfirmationRef = false` on
     load) before writing `coral-diagram-recovery` on untouched deep links.
3. **Accessible Non-Blocking Status Cues (WAI-ARIA APG & WCAG 2.2 SC 4.1.3 /
   SC 2.2.1):**
   - *Challenge:* A lightweight onboarding cue must inform both sighted and
     screen-reader visitors without reproducing the throwaway-modal failure or
     stealing focus from the editor/canvas. Auto-dismissing timers on cues with
     action buttons (`Reflow`, `Convert to Editable Coral`, `Dismiss`) violate
     WCAG 2.2 timing accessibility.
   - *Research-backed approach:* Keep a persistent pre-mounted `role="status"`
     (`aria-live="polite"`) announcer (`guidanceAnnouncement` in `AppView.tsx`)
     for assistive speech without moving focus; render the visual `DeepLinkCue`
     as a non-modal dismissible strip with manual `Dismiss`, full keyboard
     reachability, `prefers-reduced-motion` compliance, and zero auto-dismiss
     timers.
4. **Reconciling Existing Tests & Cross-Package Edition Gates:**
   - *Challenge:* Updating `order-service.coral` (`pinned`) and expanding
     `catalog.json` (`12` -> `15` entries, `10` -> `13` notations, `'anemone'`
     style) directly affects assertions in
     [exampleSources028.test.ts](../../../../packages/diagram-editor/test/exampleSources028.test.ts),
     [example-catalog.test.mjs](../../../../scripts/example-catalog.test.mjs),
     [capability-truth.test.mjs](../../../../scripts/capability-truth.test.mjs),
     and
     [example-catalog-browser.mjs](../../../../scripts/example-catalog-browser.mjs),
     while changing direct deep-link behavior affects
     [useEditorController.test.tsx](../../../../packages/diagram-editor/test/useEditorController.test.tsx).
   - *Mitigation:* Map every affected assertion in the blast-radius matrix and
     verify every new `.coral` source through `parseInstalledDocument028`,
     `projectInstalledSourceToSuccessor028`, and `@coral-viz/browser` `render`
     during Phase 1.

### 2.6 Architectural-Fit Check & Revised Design Draft

Re-checking the initial draft against the codebase and research yields four
refinements baked into the revised design:

1. **Mermaid-Paste Entry Should Uncollapse `EditorPane`:** Slice 30 makes
   `EditorPane` collapsible (`sourceCollapsed` in `coral.workspace.v1`). If a
   returning user collapsed the source pane in an earlier session and then
   clicks `?entry=mermaid-paste`, `useEditorController` must uncollapse
   `EditorPane` on that deep-link load so the Mermaid input and **Convert to
   Editable Coral** button are immediately visible.
2. **Mermaid-Paste Sample Integrity:** Keep `MermaidConversionBanner`
   deterministic and zero-LLM; when `?entry=mermaid-paste&sample=<id>` loads an
   allowlisted sample (`flowchart`, `sequence`, `erd`, `state`), keep
   `dslType === 'mermaid'` (do NOT auto-convert `sequenceDiagram` on deep-link
   entry, unlike `.mmd` file open in `planFileOpen:1391`, so the user
   experiences the explicit 1-click **Convert to Editable Coral** flow and
   loss review/1-step Undo uniformly across all samples!).
3. **`DeepLinkCue` Placement & Coverage Discipline:** Placing `DeepLinkCue` in
   `AppView.tsx`'s vertical shell flex column avoids any overlap with
   `CanvasPane` overlays, `Style` dropdown, or `FloatingToolbar`, and keeps
   `CanvasPane` unaware of URL/onboarding state. Extracting pure URL parsing to
   `deepLink.ts` and UI to `DeepLinkCue.tsx` preserves
   `useEditorController.ts`'s strict per-file coverage floor (`80/80/80/75` in
   `vite.config.ts`).
4. **Canonical `order-service.coral` Syntax Verification:** Replace strategy
   pseudo-syntax (`node dlq below node worker`) with exact
   [SPEC.md](../../../../packages/language/SPEC.md) syntax (`constraint
   keep_below: dlq below worker [gap: 40]` and `layout [direction: RIGHT]`),
   verified both commented and uncommented.

### 2.7 Prerequisite Work Surfaced for Next Reviewer

1. **Slice 30 Prerequisite (`slice-30/plan.md`):** Editor Step 1 layout and
   zoom overhaul (default-collapsed `BottomPanel`, collapsible `26%`
   `EditorPane`, `44px` `AppHeader`, post-mount `fitView` with `maxZoom: 1.0`
   and `controlSafeFitPadding`) should land before Slice 40 execution so
   deep-linked diagrams and `DeepLinkCue` layout are verified against the real
   `0.2.18` viewport budget.
2. **Slice 20 Coordination (`slice-20/plan.md`):** Align `website/` CTAs
   (`index.html`, `/examples/`, `/compare/`, `/learn/spatial-intent/`) with
   `exampleHref` / `?entry=mermaid-paste` and wire `VITE_CORAL_EDITOR_ORIGIN`
   in `website/`.
3. **Slice 60 Coordination:** Bump `catalog.json` / `exampleCatalog.mjs`
   `runtimeVersion` and `WELCOME_SEEN_KEY` (`0.2.17` -> `0.2.18`) atomically
   with `package.json` and `release-version.test.mjs` in Slice 60.
4. **User Documentation Sync:** Update
   [start-from-an-example.md](../../../../docs/use/how-to/start-from-an-example.md)
   and
   [convert-from-mermaid.md](../../../../docs/use/how-to/convert-from-mermaid.md)
   so `docs/use/` reflects direct deep-link opening when clean,
   recovery-conflict preservation, and 1-click Mermaid-paste entry
   (`scripts/capability-truth.test.mjs` safe).

---

## 3. Full Actionable Slice Plan

### 3.1 Pre-Implementation Reconciliation & Review Gate

1. **Reconcile Draft Plan:** Inspect `git log` / worktree after Slices 20 and
   30 merge on `dev/0.2.18`. Verify exact file changes in `AppView.tsx`,
   `workspacePreferences.ts`, `CanvasPane.tsx`, and `website/`. Update
   `S40-UN-*`, `S40-REQ-*`, `S40-AC-*`, and Phase 1–4 targets if Slice 20/30
   shifted prop names or routes.
2. **Max-tier Critical Plan & Design Review:** Spawn a **Max-tier** subagent to
   critically review the reconciled `slice-40/plan.md` (covering URL allowlist
   security, recovery arbitration, `renderStyle0214` serialization, and Slice
   30 layout compatibility). Apply fixes in at most **one `FIX-1` cycle** and
   re-verify before writing implementation code.

### 3.2 Ordered TDD (RED / GREEN) Implementation Phases

#### Phase 1: Canonical URL Contract & Flagship Catalog Upgrade

- **Target Files:**
  - `packages/diagram-editor/src/deepLink.ts` (new pure URL parser/types)
  - [exampleCatalog.mjs](../../../../packages/diagram-editor/src/exampleCatalog.mjs)
    &
    [exampleCatalog.d.mts](../../../../packages/diagram-editor/src/exampleCatalog.d.mts)
  - [catalog.json](../../../../packages/diagram-editor/src/example-sources/catalog.json)
    &
    [exampleSources028.ts](../../../../packages/diagram-editor/src/exampleSources028.ts)
  - [order-service.coral](../../../../packages/diagram-editor/src/example-sources/order-service.coral)
    plus new `infrastructure.coral`, `crows-foot-erd.coral`, `uml-state.coral`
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
| `?entry=mermaid-paste` (optional allowlisted `sample`) | `{ kind: 'mermaid-paste', sampleId, source }` | Direct Mermaid mode if `!hasRecoveryData`; conflict prompt if `hasRecoveryData` |
| `?example=erd&catalog=1.0.0` (retired ID) | `{ kind: 'error', message }` | Keep `startupSource` & recovery intact; show `role="alert"` |
| Missing/wrong `catalog`, unknown `example`/`entry`/`sample`, `example` + `entry` conflict, raw `?dsl=`/`?code=` | `{ kind: 'error', message }` | Keep `startupSource` & recovery intact; show `role="alert"` |

- **RED Step:** Add failing tests in `deepLink.test.ts`,
  `exampleCatalog.test.ts`, `exampleSources028.test.ts`,
  `scripts/example-catalog.test.mjs`, and `scripts/capability-truth.test.mjs`
  covering:
  - allowlisted `?entry=mermaid-paste` & `?sample=` parsing + malformed/raw-DSL
    rejection;
  - `0.2.14`/`0.2.17` `sourceEdition` and `'anemone'` `preview.style` support in
    `createExampleDocument` (`renderStyle028: 'hifi'`, `renderStyle0214:
    'anemone'`);
  - pre-pinned `order-service.coral` (`pinned: true` on `client`, `api`,
    `orders`; unpinned `worker`; valid parse when `dlq` lines are uncommented);
  - `15` catalog entries (`13` notations, keeping `erd` retired for legacy
    Chen while adding `crows-foot-erd`).
- **GREEN Step:** Implement `deepLink.ts`, update `exampleCatalog.mjs` /
  `exampleCatalog.d.mts`, update `order-service.coral`, author the three
  edition-pinned `.coral` files, update `catalog.json` and
  `exampleSources028.ts`, and update test assertions in `scripts/` and
  `packages/diagram-editor/test/`.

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
       call `openMermaidPasteWorkspace(sample, { showCue: true })` via
       `commitPlannedOpen` (with `dslType = 'mermaid'`, `mermaidFileSource =
       false` so format switcher & `Convert to Editable Coral` stay active,
       `sourceCollapsed: false` if Slice 30 added collapse state, and
       `replacementNeedsConfirmationRef.current = false`), setting
       `deepLinkCue`.
     - Else -> existing behavior (open `WelcomeDialog` if
       `localStorage.getItem(WELCOME_SEEN_KEY) !== 'true'`).
- **RED Step:** Add/update tests in `useEditorController.test.tsx` and
  `GuidanceDialogs.test.tsx` proving:
  - direct load of `?example=order-service&catalog=1.0.0` when
    `!hasRecoveryData` (`welcome.isOpen === false`, `deepLinkCue !== null`,
    `localStorage['coral-diagram-recovery'] === null`, `anemone` style active);
  - direct load of `?entry=mermaid-paste&sample=flowchart` (`dslType ===
    'mermaid'`, `Convert to Editable Coral` converts with `0` fetch calls,
    1-step Undo restores Mermaid input);
  - recovery-conflict safety when `hasRecoveryData === true` (prompts recovery
    first, preserves `coral-diagram-recovery`, honors confirm cancellation);
  - invalid/retired queries never mutate `startupSource` or recovery.
- **GREEN Step:** Implement the startup state transitions in
  `useEditorController.ts` and `WelcomeDialog` conflict props in
  `GuidanceDialogs.tsx`.

#### Phase 3: Lightweight Dismissible Status Cue

- **Target Files:**
  - `packages/diagram-editor/src/components/DeepLinkCue.tsx` (new)
  - [AppView.tsx](../../../../packages/diagram-editor/src/AppView.tsx)
  - [visual-system.css](../../../../packages/diagram-editor/src/visual-system.css)
  - Tests: `packages/diagram-editor/test/components/DeepLinkCue.test.tsx` (new),
    [App.test.tsx](../../../../packages/diagram-editor/test/App.test.tsx)
- **RED Step:** Add component & App integration tests verifying:
  - cue renders with `.coral-notice` styling, concise message, contextual
    action button (`Reflow` or `Convert to Editable Coral`), and `Dismiss`
    button;
  - cue never steals `document.activeElement` on mount;
  - `guidanceAnnouncement` updates politely (`role="status"`);
  - dismissing or replacing the document removes the cue cleanly with no modal
    backdrop and no auto-dismiss timer.
- **GREEN Step:** Build `DeepLinkCue.tsx`, add `.coral-notice--cue` CSS token
  styles in `visual-system.css`, and wire controller cue props in `AppView.tsx`.

#### Phase 4: Configurable Website Origin, Gallery Alignment & Docs

- **Target Files:**
  - `website/` URL helper + CTA wiring (Slice 20 alignment) & `website/tests/`
  - [scripts/example-catalog.mjs](../../../../scripts/example-catalog.mjs) &
    [scripts/example-catalog-browser.mjs](../../../../scripts/example-catalog-browser.mjs)
  - [start-from-an-example.md](../../../../docs/use/how-to/start-from-an-example.md)
    &
    [convert-from-mermaid.md](../../../../docs/use/how-to/convert-from-mermaid.md)
  - `e2e/slice40-deep-links.spec.ts` (new Playwright spec)
- **RED Step:**
  - Update `scripts/example-catalog-browser.mjs` happy-path and user-symbol
    scenarios to assert direct open (`WelcomeDialog` absent, cue visible &
    dismissible) while keeping `verifyInvalidLink` and `verifyCancellation`
    strict.
  - Author `e2e/slice40-deep-links.spec.ts` testing:
    1. `?example=order-service&catalog=1.0.0` direct load -> uncomment `dlq`
       lines -> `Reflow` -> verify `client`/`api`/`orders` keep exact pinned
       coordinates while `worker`/`dlq` reflow cleanly;
    2. `?entry=mermaid-paste&sample=flowchart` -> 1-click `Convert to Editable
       Coral` -> editable `@diagram flowchart` + 1-step Undo back to Mermaid;
    3. `hasRecoveryData` conflict -> `WelcomeDialog` opens focused on `Recover
       your work`, preserves recovery, and restores cleanly;
    4. invalid/retired links (`?example=erd&catalog=1.0.0`,
       `?entry=mermaid-paste&sample=evil`) refuse safely without mutation;
    5. cue dismissal via keyboard (`Tab` -> `Enter`/`Space`) + zero focus
       theft;
    6. `website/` build with `VITE_CORAL_EDITOR_ORIGIN` pointing at local
       Playwright editor preview opens live deep-linked and Mermaid-paste
       sessions end-to-end.
- **GREEN Step:** Update `website/` origin helper/CTAs,
  `scripts/example-catalog-browser.mjs`, and `docs/use/` how-to pages until
  all unit, contract, gallery, and Playwright specs pass.

### 3.3 Blast-Radius Check & Pro-Tier Code Review

- **Blast-Radius Audit Targets:**
  - `packages/diagram-editor/vite.config.ts` per-file coverage floor (`80/80/
    80/75` on `src/useEditorController.ts` and `src/editorRevision.ts`);
  - [e2e/slice40-guidance.spec.ts](../../../../e2e/slice40-guidance.spec.ts)
    (canary must pass untouched);
  - [e2e/slice55-open.spec.ts](../../../../e2e/slice55-open.spec.ts) &
    [e2e/text-export0217.spec.ts](../../../../e2e/text-export0217.spec.ts);
  - [scripts/online-delivery.integration.test.mjs](../../../../scripts/online-delivery.integration.test.mjs)
    (reproducible `build/site/examples/` generation & browser gallery check);
  - [scripts/release-version.test.mjs](../../../../scripts/release-version.test.mjs)
    &
    [scripts/offline-retirement.test.mjs](../../../../scripts/offline-retirement.test.mjs)
    (keep `coral-welcome-seen:0.2.17` intact until Slice 60).
- **Pro-tier Code Review:** Invoke a **Pro-tier** subagent to inspect the full
  Slice 40 diff for security (XSS/allowlist), recovery non-destruction,
  no-auto-save on unedited deep links, Slice 30 layout fit, and zero
  throwaway modal UI.

### 3.4 Standard-Tier Verification Matrix

Execute all checks via a **Standard-tier** verification subagent after final
edits (zero skipped or relaxed assertions):

| Check | Command | Expected Scope & Pass Bar |
| --- | --- | --- |
| Editor unit & coverage gate | `npm run test:coverage:gate` | `100%` tests pass; `useEditorController.ts` & overall `>= 80/75/80/80` |
| Shared catalog contract | `node --test scripts/example-catalog.test.mjs` | `0` failures across all `15` entries, `anemone` style, invalid/retired rejections |
| Capability truth & docs | `npm run test:capability-truth && npm run check:docs && npm run lint:md` | `0` broken links, `0` lint issues, exact notation/example alignment |
| Typecheck, lint & build | `npm run typecheck && npm run lint && npm run build` | Clean TS `6.0.3`, ESLint, and Vite builds |
| Browser E2E canary & Slice 40 | `npx playwright test e2e/slice40-guidance.spec.ts e2e/slice40-deep-links.spec.ts e2e/slice55-open.spec.ts e2e/text-export0217.spec.ts` | `0` retries, all Chromium journeys green |
| Full online site integration | `npm run test:online-delivery && npm run test:online-delivery:integration` | Reproducible `build/site/examples/`, updated browser gallery checks green |
| Website CTA integration smoke | `cd website && VITE_CORAL_EDITOR_ORIGIN=http://127.0.0.1:4173/coral/ npm run build && npm run test:smoke` | Website links resolve to local editor deep-link & Mermaid-paste flows cleanly |

### 3.5 Risks, Rollback & Exit Criteria

- **Key Risks & Mitigations:**
  1. *Silent recovery overwrite or false dirty snapshot on deep-link load:*
     Mitigated by gating startup strictly on `recoverySettled &&
     !hasRecoveryData` and keeping `replacementNeedsConfirmationRef = false`.
  2. *Website-to-editor test coupling:* Mitigated by `VITE_CORAL_EDITOR_ORIGIN`
     build-time override defaulting cleanly to `https://coreyt.github.io/coral/`
     with zero monorepo runtime imports inside `website/`.
  3. *Catalog/edition validation drift:* Mitigated by keeping
     `exampleCatalog.mjs` the single validator for both browser and Node
     `scripts/example-catalog.mjs` and keeping `runtimeVersion` aligned with
     `package.json` until Slice 60.
- **Rollback:** All changes stay confined to `@coral-viz/diagram-editor`,
  `scripts/example-catalog*`, `scripts/capability-truth.test.mjs`, `docs/use/`,
  `website/`, and `e2e/` (zero public package API or grammar changes).
  Reverting Slice 40 restores `WelcomeDialog`-first deep-link selection cleanly.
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
