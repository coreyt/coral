# Coral 0.2.18 Prework — Slice 3: Product Docs & Architecture CRUD Drafts

Status: **Analysis-Only Draft** on branch `dev/0.2.18` in
`/mnt/data/worktrees/dev-0.2.18`. Per [0.2.18 Release Plan](../plan.md), this
document records proposed **Create / Rename / Update / Delete (CRUD)** drafts
for User Needs, Requirements, Acceptance Criteria, Specifications-as-AC,
Engineering Constraints, Contributor Guidance, and Architecture using temporary
identifiers (`DRAFT-UN-*`, `DRAFT-REQ-*`, `DRAFT-AC-*`, `DRAFT-ARCH-*`) and
proposal IDs (`P3-01`–`P3-24`).

**Strict Policy:** No authoritative file (`dev/requirements.md`,
`dev/requirements/*`, `dev/ARCHITECTURE.md`, `CLAUDE.md`, or
[0.2.17 closure.md](../../0.2.17/closure.md)) is modified here. Authoritative
changes await **Slice 9** scoring and HITL approval before **Slice 10** or
feature-slice execution (**Slices 20–60**).

## 1. Executive Summary & Slice Allocation Matrix

Auditing authoritative product docs against shipped `0.2.10`–`0.2.17` code and
the five feature slice plans ([Slice 20](../slice-20/plan.md),
[Slice 30](../slice-30/plan.md), [Slice 40](../slice-40/plan.md),
[Slice 50](../slice-50/plan.md), [Slice 60](../slice-60/plan.md)) yields **24
proposals (`P3-01`–`P3-24`)**:

1. **Slice 10 (Approved Prework Baseline Reconciliation — `P3-01`–`P3-06`):**
   Reconciles stale `CLAUDE.md:14` (`0.2.17` payload-management carryover ->
   moved to `0.2.22` while keeping [0.2.17 closure](../../0.2.17/closure.md)
   immutable), clarifies the two-stage `dev/<version>` -> `release/<version>`
   branch contract in `CLAUDE.md` and `ENG-06`, and clears accumulated
   `0.2.9`–`0.2.17` baseline drift across `dev/requirements.md`,
   `system-requirements.md`, `user-needs.md`, `supported-diagram-types.md`,
   `migration-conversion.md`, and `dev/ARCHITECTURE.md` (including `0.2.14`
   `infrastructure` and Crow's Foot `erd`, `0.2.17` visual `uml-state`,
   deterministic Top-5 Mermaid transpilation, standalone `coral` CLI,
   hard-deprecated `0.2.8` character preview replaced by `renderText` across
   all 13 notations, and removal of a retired external architecture-framework
   label).
2. **Slice 20 (`P3-07`–`P3-10`):** Website V1 sub-routes, zero-CDN self-hosted
   WOFF2 fonts with SIL OFL 1.1 notices, narrow-viewport `<800px` read-only
   inspection, WCAG 2.1 AA smoke, and fork-ready monorepo decoupling.
3. **Slice 30 (`P3-11`–`P3-13`):** Editor Step 1 workspace chrome (`44px`
   header, default-collapsed `30px` bottom strip with diagnostics badge and
   merged summary, collapsible `26%` source pane with 8-to-9-key
   `coral.workspace.v1` migration) and scene-ready `fitView` (`maxZoom: 1.0`,
   `100%` blank-document scale).
4. **Slice 40 (`P3-14`–`P3-17`):** Canonical allowlisted deep links
   (`?example=<id>&catalog=<version>`, `?entry=mermaid-paste`), zero-loss
   `coral-diagram-recovery` arbitration, non-blocking `DeepLinkCue` (zero
   throwaway modal UI), and `15`-entry / `13`-notation catalog expansion.
5. **Slice 50 (`P3-18`–`P3-21`):** Curated permissive `My Icons` starter packs
   (`k8s-cncf`, `cloud-generic`, `platform-primitives`), build-time SVG
   admission, lazy editor-only chunking (`0` bytes in `@coral-viz/render` core
   and `<= 816 KiB` `@coral-viz/browser`), `0.2.14`/`0.2.17` symbol-placement
   preservation, and license/trademark hygiene.
6. **Slice 60 (`P3-22`–`P3-24`):** Cross-surface `0.2.18` capability truth,
   atomic `0.2.18` candidate identity, `@types/node@24.13.5` lockfile guard,
   two-checkpoint HITL kickoff/publication gate on `release/0.2.18`, and
   post-tag closure sync.

| ID | CRUD | Tier / Surface | Temporary IDs | Target Authoritative Files | Slice | Effort | Risk | Recommended Disposition |
| --- | --- | --- | --- | --- | --- | :---: | :---: | --- |
| `P3-01` | Delete, Update | Guidance, Tier 3 (`ENG-06`) | `DRAFT-REQ-ENG06`, `DRAFT-AC-ENG06.1` | `CLAUDE.md`, `engineering-constraints.md` (`0.2.17/closure.md` immutable) | `Slice 10` (prework; supersedes `slice-60/plan.md` duplicate), `Slice 60` (bump) | XS | Low | `include` |
| `P3-02` | Update | Tier 2 (`REQ-A1`, `REQ-D1`) | `DRAFT-REQ-A1`, `DRAFT-AC-A1.1` | `dev/requirements.md`, `system-requirements.md` | `Slice 10` | XS | Low | `include` |
| `P3-03` | Create, Update, Delete | Tier 1 (`UN-05`), Spec-as-AC | `DRAFT-UN-05`, `DRAFT-REQ-D1`, `DRAFT-AC-D1.1`, `DRAFT-AC-05.1` | `supported-diagram-types.md`, `user-needs.md` | `Slice 10` | S | Low | `include` |
| `P3-04` | Rename, Update, Delete | Tier 1 (`UN-10`), Tier 2 (`REQ-E2`), Spec | `DRAFT-UN-10`, `DRAFT-REQ-E2`, `DRAFT-AC-E2.1`–`E2.2`, `DRAFT-AC-10.1` | `user-needs.md`, `system-requirements.md`, `supported-diagram-types.md` | `Slice 10` | S | Low | `include` |
| `P3-05` | Update, Delete | Tier 1 (`UN-06`, `UN-09`), Tier 2 (`REQ-D3`, `REQ-F3`), Spec | `DRAFT-UN-06`, `DRAFT-UN-09`, `DRAFT-REQ-D3`, `DRAFT-REQ-F3`, `DRAFT-AC-D3.1`, `DRAFT-AC-F3.1` | `user-needs.md`, `system-requirements.md`, `migration-conversion.md` | `Slice 10` | S | Low | `include` |
| `P3-06` | Rename, Update, Delete | Architecture | `DRAFT-ARCH-01`, `DRAFT-ARCH-02`, `DRAFT-ARCH-03` | `dev/ARCHITECTURE.md` | `Slice 10` | M | Low | `include` |
| `P3-07` | Create | Tier 1 (`UN-13`, `VAC`) | `DRAFT-UN-13`, `DRAFT-AC-13.1`, `DRAFT-AC-13.2` | `dev/requirements.md`, `user-needs.md` | `Slice 20` | S | Low | `include` |
| `P3-08` | Create | Tier 2 (`REQ-H2`, `VerAC`) | `DRAFT-REQ-H2`, `DRAFT-AC-H2.1`–`H2.4` | `dev/requirements.md`, `system-requirements.md` | `Slice 20` | S | Low | `include` |
| `P3-09` | Update | Tier 3 (`ENG-01`, `ENG-03`, `ENG-05`), Spec | `DRAFT-REQ-ENG01`, `DRAFT-REQ-ENG03`, `DRAFT-REQ-ENG05`, `DRAFT-AC-BUDGET.1` | `engineering-constraints.md`, `budgets-and-ceilings.md` | `Slice 20` | XS | Low | `include` |
| `P3-10` | Create, Update | Architecture | `DRAFT-ARCH-04` | `dev/ARCHITECTURE.md` | `Slice 20` | S | Low | `include` |
| `P3-11` | Update | Tier 1 (`UN-01`, `UN-04`, `UN-12`) | `DRAFT-UN-01`, `DRAFT-UN-04`, `DRAFT-UN-12`, `DRAFT-AC-01.3`, `DRAFT-AC-04.4`, `DRAFT-AC-12.2` | `user-needs.md` | `Slice 30` | S | Low | `include` |
| `P3-12` | Create | Tier 2 (`DRAFT-REQ-WS1`, `VerAC`) | `DRAFT-REQ-WS1`, `DRAFT-AC-WS1.1`–`WS1.4` | `dev/requirements.md`, `system-requirements.md` | `Slice 30` | S | Medium | `include` |
| `P3-13` | Update | Architecture | `DRAFT-ARCH-05` | `dev/ARCHITECTURE.md` | `Slice 30` | S | Low | `include` |
| `P3-14` | Update | Tier 1 (`UN-01`, `UN-06`, `UN-07`, `UN-12`) | `DRAFT-UN-07`, `DRAFT-AC-01.4`, `DRAFT-AC-06.2`, `DRAFT-AC-07.2` | `user-needs.md` | `Slice 40` | S | Low | `include` |
| `P3-15` | Create, Delete | Tier 2 (`REQ-A4`, `VerAC`) | `DRAFT-REQ-A4`, `DRAFT-AC-A4.1`–`A4.3` | `dev/requirements.md`, `system-requirements.md` | `Slice 40` | S | Medium | `include` |
| `P3-16` | Update | Tier 2 (`REQ-D1`, `REQ-D3`), Spec | `DRAFT-AC-D1.2`, `DRAFT-AC-D3.2` | `system-requirements.md`, `migration-conversion.md` | `Slice 40` | XS | Low | `include` |
| `P3-17` | Update, Delete | Architecture | `DRAFT-ARCH-06` | `dev/ARCHITECTURE.md` | `Slice 40` | S | Low | `include` |
| `P3-18` | Update | Tier 1 (`UN-05`, `VAC`) | `DRAFT-AC-05.2` | `user-needs.md` | `Slice 50` | XS | Low | `include` |
| `P3-19` | Update | Tier 2 (`REQ-D2`, `REQ-F1`), Spec | `DRAFT-REQ-D2`, `DRAFT-REQ-F1`, `DRAFT-AC-D2.4`–`D2.6`, `DRAFT-AC-F1.3`, `DRAFT-AC-BUDGET.2` | `system-requirements.md`, `budgets-and-ceilings.md` | `Slice 50` | S | Medium | `include` |
| `P3-20` | Update | Tier 3 (`ENG-02`, `ENG-05`) | `DRAFT-REQ-ENG02`, `DRAFT-AC-ENG02.1`, `DRAFT-AC-ENG05.2` | `engineering-constraints.md` | `Slice 50` | XS | Low | `include` |
| `P3-21` | Update | Architecture | `DRAFT-ARCH-07` | `dev/ARCHITECTURE.md` | `Slice 50` | S | Low | `include` |
| `P3-22` | Update | Tier 1 (`UN-08`), Tier 2 (`REQ-H1`) | `DRAFT-UN-08`, `DRAFT-REQ-H1`, `DRAFT-AC-H1.2` | `user-needs.md`, `system-requirements.md` | `Slice 60` | XS | Low | `include` |
| `P3-23` | Update | Tier 3 (`ENG-01`–`ENG-03`, `ENG-06`) | `DRAFT-AC-ENG01.2`, `DRAFT-AC-ENG02.2`, `DRAFT-AC-ENG03.2`, `DRAFT-AC-ENG06.2` | `engineering-constraints.md` | `Slice 60` | S | Medium | `include` |
| `P3-24` | Rename, Update | Architecture, Guidance | `DRAFT-ARCH-08` | `dev/ARCHITECTURE.md`, `CLAUDE.md` | `Slice 60` | S | Low | `include` |

## 2. Governance, Immutability & Cross-Slice Findings

1. **Stale `CLAUDE.md:14` and `0.2.17/closure.md` Immutability:**
   [CLAUDE.md](../../../../CLAUDE.md) line 14 still reads *"including payload
   management carried from 0.2.17"*. Per owner decision (`2026-12-01`),
   [0.2.18 plan](../plan.md), [PLAN.md](../../../../PLAN.md), and
   [dev/ROADMAP.md](../../../ROADMAP.md) move purposeful browser payload
   measurement and code-splitting
   ([payload-optimization-design-note.md](../../../designs/payload-optimization-design-note.md))
   to **`0.2.22`** alongside `#5` while keeping the `816 KiB` (`835,584`-byte)
   gzip ceiling in `0.2.18`. `P3-01` deletes the stale `CLAUDE.md:14` phrase in
   **Slice 10** (superseding the duplicate carryover cleanup task previously
   listed in [slice-60/plan.md](../slice-60/plan.md)) while keeping
   [dev/releases/0.2.17/closure.md](../../0.2.17/closure.md) **strictly
   immutable**.
2. **Two-Stage `dev/0.2.18` -> `release/0.2.18` Branch Clarification (`CLAUDE.md`
   & `ENG-06`):**
   [CLAUDE.md](../../../../CLAUDE.md) lines 18–20 and
   [engineering-constraints.md](../../../requirements/engineering-constraints.md)
   (`ENG-06`, lines 87–89) state that active implementation belongs on
   `release/<version>`. In practice, `0.2.18` uses a two-stage model: prework
   and feature slices (`10`–`50`) land on `dev/0.2.18` in
   `/mnt/data/worktrees/dev-0.2.18` while manifests stay at `0.2.17`; Slice 60
   promotes/aligns `release/0.2.18` (`refs/heads/release/0.2.18`) for exact-SHA
   `final_candidate=true` CI before HITL `main` fast-forward. `P3-01` and
   `P3-23` codify this explicitly in `CLAUDE.md` and `ENG-06`.
3. **3-Tier Discipline Across Slice Plans:**
   Per [dev/requirements.md](../../../requirements.md) and
   [system-requirements.md](../../../requirements/system-requirements.md) Core
   Rules 1–2, internal file paths and build prescriptions stay in
   `dev/ARCHITECTURE.md`, and CI/lockfile/fork/license governance stays in
   Tier 3 `ENG-*`. Accordingly, slice-local items like `S20-UN-4` (forkability)
   and `S60-REQ-2`–`S60-REQ-4` route to Tier 3 `ENG-*` and `DRAFT-ARCH-*` rather
   than polluting Tier 1 user needs or Tier 2 system behavior.
4. **Env-Var Naming Conflict Between Slice 20 and Slice 40 (`Action Needed`):**
   [Slice 20](../slice-20/plan.md) specifies `VITE_CORAL_EDITOR_URL` for
   configuring deep-link targets in `website/src/data/links.js`, whereas
   [Slice 40](../slice-40/plan.md) specifies `VITE_CORAL_EDITOR_ORIGIN`.
   Slice 9 HITL / Slice 20 reconciliation must lock **one** canonical name
   (recommended: `VITE_CORAL_EDITOR_ORIGIN` or alias support) before Slice 20
   execution.
5. **Pre-Existing Baseline Drift (`0.2.9`–`0.2.17`):**
   [dev/ARCHITECTURE.md](../../../ARCHITECTURE.md) still carries the `0.2.9`
   header/status and describes the hard-deprecated `0.2.8` character preview;
   [supported-diagram-types.md](../../../requirements/specs/supported-diagram-types.md)
   omits `0.2.14` `infrastructure`, marks `erd` disabled and `uml-state`
   character-only, marks 5 visual profiles text-unsupported, and retains a
   retired external architecture-framework term (`5b53671c` cleanup gap); and
   [migration-conversion.md](../../../requirements/specs/migration-conversion.md)
   omits `0.2.17`'s Top-5 deterministic Mermaid-to-Coral transpiler. All of
   this baseline debt allocates cleanly to **Slice 10**.

## 3. Tier 1 User Needs & Validation AC CRUD Drafts

### `P3-03` / `P3-18`: `DRAFT-UN-05` — Domain-Accurate Notations & Starter Icon Packs (`UN-05`)

- **Target File:** [user-needs.md](../../../requirements/user-needs.md)
- **CRUD & Allocation:**
  - **Update (`Slice 10` — `DRAFT-AC-05.1`):** Reconcile `VAC-05.1` domain
    idiom checklist from 7 profiles to the shipped 13-notation set (`0.2.14`
    `infrastructure` and Crow's Foot `erd`, `0.2.17` visual/hierarchical
    `uml-state`) and remove the obsolete pre-0.2.14 `ENG-06` hyphenated
    relation gating note.
  - **Update (`Slice 50` — `DRAFT-AC-05.2`):** Extend `UN-05` need text and add
    `VAC-05.3` (*Curated Starter Icon Pack Import & Clean-Profile Portability*,
    covering `S50-UN-1` and `S50-UN-2`):

```markdown
- **VAC-05.3 (Curated Starter Icon Packs & Portability — Slice 50):** An author
  opens More -> My Icons in Desktop Chrome, imports one curated permissive
  starter pack (`k8s-cncf`, `cloud-generic`, or `platform-primitives`) in one
  action, places an icon into both a `0.2.8`/`0.2.9` diagram and a `0.2.14`
  `infrastructure` diagram, reloads to verify browser library persistence, saves
  the `.coral` file, opens it in a fresh browser profile with empty storage, and
  exports SVG with identical geometry and visible license/trademark notices.
  *Pass bar: 1-click import, clean-profile reopen, and SVG export succeed with
  0 manual SVG edits and 0 lost attributions. Workaround budget: 0.*
```

### `P3-04`: `DRAFT-UN-10` — Rename & Update Plain-Text Diagramming (`UN-10`)

- **Target File:** [user-needs.md](../../../requirements/user-needs.md)
- **CRUD & Allocation:** **Rename + Update (`Slice 10` — `DRAFT-UN-10`,
  `DRAFT-AC-10.1`)**.
- **Draft Change:** Rename `UN-10` from *"Readable Plain-Text and Terminal
  Diagramming"* to **`UN-10: Readable Plain-Text, Paginated Document, and
  Code-Comment Diagramming`**. Update need and `VAC-10.1` (`13/13` notations via
  `0.2.17` `renderText` across CLI, MCP, browser, editor, and `@coral-viz/render`):
  regulated US Letter (`72x55`) and A4 (`72x60`) ASCII documents with `\f` page
  breaks and paired `[-> p.M:K]` / `[p.N:K ->]` continuation markers, compact
  `utf8-box`/`ascii` source-code comments (`//`, `#`, `--`, `/* */`, `<!-- -->`)
  clearing closing delimiters, and opt-in `monotrue-v1` atomic ASCII fallback.

### `P3-07`: `DRAFT-UN-13` — Create Website Discovery & Mobile Inspection (`UN-13`)

- **Target File:** [dev/requirements.md](../../../requirements.md),
  [user-needs.md](../../../requirements/user-needs.md)
- **CRUD & Allocation:** **Create (`Slice 20` — `DRAFT-UN-13`,
  `DRAFT-AC-13.1`, `DRAFT-AC-13.2`)**, covering `S20-UN-1`, `S20-UN-2`, and
  `S20-UN-3`.

```markdown
## UN-13: Public Technical Discovery, Zero-CDN Showcase, and Mobile Inspection

- **Persona:** P1, P2, P3, P5 | **Gate Class:** Primary (Slice 20)
- **Need:** Engineers evaluating Coral from technical communities, MCP
  registries, or comparison searches need focused, self-hosted static pages
  that prove spatial-intent pins, CLI/MCP workflows, honest tradeoffs, and
  working examples without third-party font tracking, login gates, or broken
  narrow-viewport layouts.
- **Validation Acceptance Criteria:**
  - **VAC-13.1 (`DRAFT-AC-13.1` — 60-Second Channel Verification):** Cold readers
    landing on `/learn/spatial-intent/`, `/embed/mcp/`, `/compare/`, and
    `/examples/` accurately identify (a) Apache-2.0 local-first core vs. opt-in
    LFM v1.0 `coralsmol` boundaries, (b) truthful `0.2.17` capabilities (13
    notations, Top-5 deterministic Mermaid transpiler, `renderText`, 7-tool
    `coral-mcp`), and (c) an immediate CLI command or deep-linked example in
    under 60 seconds with 0 external font CDN beacons. *Workaround budget: 0.*
  - **VAC-13.2 (`DRAFT-AC-13.2` — Narrow-Viewport Read-Only Inspection):** At
    `390x844`, a visitor reads every section, switches interactive output/tool
    tabs, inspects rendered SVGs and copyable `.coral` source on `/examples/`,
    and sees the `>= 800x600` desktop Chrome workbench notice with zero
    horizontal overflow. *Workaround budget: 0.*
```

### `P3-11` / `P3-14`: Updates to `UN-01`, `UN-04`, `UN-06`, `UN-07`, `UN-12`

- **Target File:** [user-needs.md](../../../requirements/user-needs.md)
- **`Slice 30` Updates (`P3-11`):**
  - `DRAFT-UN-01` / `DRAFT-AC-01.3` (`S30-UN-1`, `S30-UN-2`): Extend `UN-01`
    for visual-first initial canvas allocation on `1024x768`/`1280x800`
    (collapsed diagnostics strip, collapsible `26%` source pane, `44px`
    header) and true-scale `<= 100%` startup zoom (`100%` for blank documents).
  - `DRAFT-UN-04` / `DRAFT-AC-04.4` (`S30-UN-2`): Extend `UN-04` so initial
    automatic framing avoids overscaling `2–5` node diagrams past `100%` and
    clears canvas controls (`FloatingToolbar`, `MiniMap`, `Properties`, `Style`).
  - `DRAFT-UN-12` / `DRAFT-AC-12.2` (`S30-UN-3`): Extend `UN-12` Catch-Up
    keyboard tracking for `Ctrl/Cmd+B` source toggle, Tab isolation of
    collapsed Source controls, keyboard tab auto-expansion of collapsed
    `BottomPanel`, and `2x` text scale at `1024x768`.
- **`Slice 10` + `Slice 40` Updates (`P3-05`, `P3-14`):**
  - `DRAFT-UN-01` / `DRAFT-AC-01.4` (`Slice 40`, `S40-UN-1`): Add `VAC-01.3`
    confirming a clean-profile visitor clicking `?example=order-service&catalog=1.0.0`
    lands directly in the split workspace (no `WelcomeDialog`, no throwaway
    no-toolbar modal) with a non-blocking dismissible cue, then uncomments the
    `dlq` constraint and runs `Reflow` with pinned nodes holding position.
  - `DRAFT-UN-06` / `DRAFT-AC-06.1` (`Slice 10`) & `DRAFT-AC-06.2` (`Slice 40`,
    `S40-UN-3`): In Slice 10, move `0.2.17` deterministic Top-5 Mermaid-to-Coral
    transpilation (Flowchart, Sequence, Class, ER, State) from `P5 Target`
    framing into *Shipped Baseline* inside `VAC-06.1` (while keeping DOT/PlantUML
    Chrome adoption and batch CLI + similarity scoring as `P5 Target`). In
    Slice 40, extend `VAC-06.1` for 1-click `?entry=mermaid-paste` onboarding.
  - `DRAFT-UN-07` / `DRAFT-AC-07.2` (`Slice 40`, `S40-UN-2`): Extend
    `VAC-07.1` so visiting an example or Mermaid-paste deep link while dirty
    recovery data exists (`coral-diagram-recovery`) prompts recovery first and
    preserves draft bytes verbatim until explicit user action; unedited deep
    links never generate spurious recovery snapshots.
- **`Slice 10` / `Slice 60` Updates (`P3-05`, `P3-22`):**
  - `DRAFT-UN-08` (`Slice 60`) & `DRAFT-UN-09` (`Slice 10`): Update `UN-09`
    (`VAC-09.1`) to reflect standalone `coral` CLI (`validate`, `render`,
    `convert`) alongside `coral-mcp` (`coral_convert` Mermaid transpilation,
    `renderText` outputs); confirm `0.2.18` packed/published `UN-08` parity in
    Slice 60.

## 4. Tier 2 System Requirements, Spec-as-AC & Verification AC Drafts

### `P3-02`: `DRAFT-REQ-A1` — Independent Editions Update (`REQ-A1`, `Slice 10`)

- **Target Files:** [dev/requirements.md](../../../requirements.md),
  [system-requirements.md](../../../requirements/system-requirements.md)
- **CRUD & Allocation:** **Update (`Slice 10` — `DRAFT-REQ-A1`,
  `DRAFT-AC-A1.1`)**.
- **Draft Delta:** Replace `"saved-source editions (0.2.8, 0.2.9)"` in
  `dev/requirements.md:34` and `REQ-A1` (`system-requirements.md:31`) with
  `"saved-source editions (0.2.8, 0.2.9, 0.2.14, 0.2.17)"` under normative
  Language Specification `1.3.0`. Update `dev/requirements.md:93-96` specs index
  to note `supported-diagram-types.md` covers all `13` notations across visual
  and `0.2.17` `renderText` surfaces.

### `P3-03` & `P3-16`: `DRAFT-REQ-D1` & `supported-diagram-types.md` (`Slice 10`, `Slice 40`)

- **Target Files:**
  [supported-diagram-types.md](../../../requirements/specs/supported-diagram-types.md),
  [system-requirements.md](../../../requirements/system-requirements.md) (`REQ-D1`)
- **CRUD & Allocation:** **Create row + Update + Delete (`Slice 10`)**;
  **Update (`Slice 40`)**.
- **`Slice 10` Changes (`P3-03` — `DRAFT-REQ-D1`, `DRAFT-AC-D1.1`):**
  - **Create** matrix row for **`infrastructure`** (`0.2.14`, built-in
    Apache-2.0 geometric glyphs, `[provider]` tag, `My Icons` compatible,
    visual + plain-text supported).
  - **Update** `block` (`0.2.14` 10 freeform shapes + `[style]`),
    `architecture` (`0.2.14` structured nodes/boundaries + `technology`/
    `description`), `erd` (`0.2.14` Crow's Foot `erd` supported visually and in
    plain text; Chen ERD disabled in `0.2.8` and retired in `0.2.14` via
    `coral.erd.chen.retired`), and `uml-state` (`0.2.17` visual/hierarchical
    `uml-state@1.1.0` supported across canvas/SVG/browser/plain-text; `0.2.8`
    remains character-only).
  - **Delete** stale `"Not supported (refuses explicitly)"` plain-text cells on
    `architecture`, `aiml`, `data-engineering`, `code`, `sketch`, `uml-state`,
    and `erd` (all `13` notations supported by `renderText`).
  - **Delete** the retired external 4-tier architecture-framework name from
    `supported-diagram-types.md` lines 19 and 42 per commit `5b53671c`
    terminology rules (retain *"No external architecture-framework semantics"*).
- **`Slice 40` Changes (`P3-16` — `DRAFT-AC-D1.2`):**
  - Update `VerAC-D1.1` (`REQ-D1`) to cover the `15`-entry / `13`-notation
    shared example catalog (`infrastructure` `0.2.14`, `crows-foot-erd` `0.2.14`,
    `uml-state` `0.2.17`, `'anemone'` `preview.style`, pre-pinned
    `order-service.coral` with valid commented `SPEC.md` `constraint`), keeping
    legacy Chen `erd` retired.

### `P3-04`: `DRAFT-REQ-E2` — Rename & Replace Plain-Text Output (`REQ-E2`, `Slice 10`)

- **Target Files:**
  [system-requirements.md](../../../requirements/system-requirements.md),
  [supported-diagram-types.md](../../../requirements/specs/supported-diagram-types.md)
- **CRUD & Allocation:** **Rename + Update + Delete (`Slice 10` —
  `DRAFT-REQ-E2`, `DRAFT-AC-E2.1`, `DRAFT-AC-E2.2`)**.
- **Draft Changes:**
  - **Rename** `REQ-E2` to **`Plain-Text and ASCII Output (Document, Comment,
    and Controlled MonoTrue)`** and rename `supported-diagram-types.md:14`
    column to **`Plain-Text Surfaces (Document / Comment / MonoTrue)`**.
  - **Update** `REQ-E2`, `VerAC-E2.1`, and `VerAC-E2.2` to specify the `0.2.17`
    `renderText` contract across all `13` notations and `5` surfaces
    (`@coral-viz/render`, `coral` CLI, MCP `coral_render`, `@coral-viz/browser`,
    `@coral-viz/diagram-editor`): `profile: 'document'` (`72x55` Letter /
    `72x60` A4, `\f` breaks, non-splitting boxes, bijective `[-> p.M:K]` /
    `[p.N:K ->]` markers, 7-bit ASCII purity), `profile: 'comment'` (`utf8-box`
    default, comment-prefix width budgeting, closing-delimiter neutralization
    for `*/` and `-->`), `monotrue-v1` atomic ASCII fallback, 4-stage overflow
    ladder (`text.width.unfit`), and labelled-box handling for `@symbol`
    (`text.artwork.ignored`, opt-in `--strict` refusal).
  - **Delete** stale `0.2.8` character-preview active-target obligations and
    `character.symbol.local-fallback` family refusal rules from `REQ-E2` and
    `supported-diagram-types.md:36-41` (the `0.2.8` character preview APIs stay
    hard-deprecated until `0.3.0`).

### `P3-05` & `P3-16`: `DRAFT-REQ-D3`, `DRAFT-REQ-F3` & `migration-conversion.md` (`Slice 10`, `Slice 40`)

- **Target Files:**
  [system-requirements.md](../../../requirements/system-requirements.md) (`REQ-D3`,
  `REQ-F3`),
  [migration-conversion.md](../../../requirements/specs/migration-conversion.md)
- **CRUD & Allocation:** **Update + Delete (`Slice 10`)**; **Update
  (`Slice 40`)**.
- **`Slice 10` Changes (`P3-05` — `DRAFT-REQ-D3`, `DRAFT-REQ-F3`,
  `DRAFT-AC-D3.1`, `DRAFT-AC-F3.1`):**
  - **Update + Delete (`migration-conversion.md` & `REQ-D3`):** Record
    `0.2.17` **Shipped Baseline** deterministic zero-LLM 5-stage Mermaid-to-Coral
    transpiler (`transpileMermaidToCoral` / `transpileAndVerifyMermaidToCoral`,
    `coral convert`, MCP `coral_convert`, editor **Convert to Editable Coral**
    with pre-commit loss review and 1-step Undo) across Flowchart, Sequence,
    Class, ER, and **State** (new row; defaults to `0.2.17` visual `uml-state`
    with `0.2.8` opt-in). Delete obsolete notes claiming Mermaid ER cardinality
    mapping is deferred on the roadmap or Mermaid Class has no Coral writer.
    Keep DOT/PlantUML interactive Chrome adoption, CLI batch migration,
    similarity scoring, safe sandboxing, and side-by-side reports tagged
    `P5 Target (Planned)`.
  - **Update (`REQ-F3` / `VerAC-F3.1`):** Document standalone `coral` CLI
    (`bin.coral` on `@coral-viz/render`: `validate`, `render`, `convert`) and
    `coral_convert` Mermaid transpilation alongside `coral_render` `txt`/`ascii`
    profiles.
- **`Slice 40` Changes (`P3-16` — `DRAFT-AC-D3.2`):**
  - Add `?entry=mermaid-paste` (and optional allowlisted `&sample=`) to
    `REQ-D3` and `migration-conversion.md`: opens `dslType === 'mermaid'` with
    `EditorPane` expanded, makes zero network/LLM calls, and preserves explicit
    1-click **Convert to Editable Coral** with loss review and 1-step Undo across
    all samples.

### `P3-08`: `DRAFT-REQ-H2` — Create Standalone Fork-Ready Website Contract (`Slice 20`)

- **Target Files:** [dev/requirements.md](../../../requirements.md),
  [system-requirements.md](../../../requirements/system-requirements.md)
- **CRUD & Allocation:** **Create (`Slice 20` — `DRAFT-REQ-H2`,
  `DRAFT-AC-H2.1`–`DRAFT-AC-H2.4`)**, tracing to `DRAFT-UN-13`, `UN-01`,
  `UN-08`, `UN-09`.

```markdown
### REQ-H2: Fork-Ready Static Showcase, Zero-CDN Assets, and Channel Truth

- **Traces to:** `UN-13`, `UN-01`, `UN-08`, `UN-09` | **Gate:** Primary (Slice 20)
- **Requirement:** Coral's standalone static showcase serves `/`, `/embed/mcp/`,
  `/learn/spatial-intent/`, `/compare/`, and `/examples/` with relative MPA
  portability, self-hosted WOFF2 typography, truthful `0.2.17+` capability and
  terminology claims, WCAG 2.1 AA compliance across desktop and `<800px`
  read-only viewports, configurable catalog deep-links, and zero dependency on
  monorepo workspace internals or online editor delivery.
- **Verification ACs:**
  - **`DRAFT-AC-H2.1` (Five-Route MPA & Configurable Editor Links):** Static
    build emits all 5 HTML entries with `base: './'` path integrity and
    trailing-slash directory routing; every editor CTA emits canonical
    `?example=<id>&catalog=<version>` or Mermaid-paste URLs resolved from one
    configurable origin setting (reconcile `VITE_CORAL_EDITOR_URL` vs.
    `VITE_CORAL_EDITOR_ORIGIN` before Slice 20 execution).
  - **`DRAFT-AC-H2.2` (Zero-CDN Self-Hosted Typography):** All 5 routes render
    `Plus Jakarta Sans`, `Lora` (upright + italic), `Inter`, and `JetBrains
    Mono` from self-hosted `.woff2` files with bundled SIL OFL 1.1 notices,
    `0` `>= 400` responses, and `0` third-party/CDN network requests.
  - **`DRAFT-AC-H2.3` (Sub-Route Content & Terminology Truth):** `/embed/mcp/`
    matches 5-node Stage 2/3 parity without red deletion styling on kept pins,
    exercises all 7 MCP tools, and separates Apache-2.0 from opt-in LFM v1.0;
    `/learn/spatial-intent/` matches truth table, `96.91/100` benchmark,
    penetration refusal, and real `renderText` output switching; `/compare/`
    contains zero banned competitor/negative phrases and zero retired external
    architecture-framework labels; `/examples/` links active `catalog.json` IDs
    only (zero retired `erd` links).
  - **`DRAFT-AC-H2.4` (Accessibility, Narrow Viewport & Fork Isolation):**
    `@axe-core/playwright` WCAG 2.1 AA reports `0` violations and zero
    horizontal overflow at `1440x960` and `390x844` across all 5 routes; isolated
    install (`npm ci`), diagram build, and smoke pass outside the monorepo root
    with `0` imports from monorepo packages or `dev/` and `0` changes to
    online-delivery outputs.
```

### `P3-12`: `DRAFT-REQ-WS1` — Create Editor Workspace Chrome & Framing (`Slice 30`)

- **Target Files:** [dev/requirements.md](../../../requirements.md),
  [system-requirements.md](../../../requirements/system-requirements.md)
- **CRUD & Allocation:** **Create (`Slice 30` — `DRAFT-REQ-WS1`,
  `DRAFT-AC-WS1.1`–`DRAFT-AC-WS1.4`, assigning next Domain C ID at promotion)**,
  tracing to `UN-01`, `UN-02`, `UN-03`, `UN-04`, `UN-12`.

```markdown
### DRAFT-REQ-WS1: Compact Workspace Chrome, Collapsible Panes, and Bounded Initial Framing

- **Traces to:** `UN-01`, `UN-02`, `UN-03`, `UN-04`, `UN-12` | **Gate:** Primary (Slice 30)
- **Requirement:** The editor workspace maximizes unobstructed canvas space on
  first paint via a default-collapsed bottom strip with live diagnostic counts,
  a compact header, a collapsible source pane with non-destructive preference
  migration, and one-shot scene-ready initial framing capped at `100%` zoom.
- **Verification ACs:**
  - **`DRAFT-AC-WS1.1` (Collapsed Bottom Strip, Badge & Header Chrome):** Initial
    load collapses the bottom panel to a `30px` min-height strip displaying live
    error/warning counts on `Diagnostics`, hosts `.coral-document-summary` inside
    the strip without clipping across `800px`–`1440px` or `2x` text scale,
    auto-expands on tab activation or error action, and renders the app header
    at `44px` min-height (`>= 34px` hit targets).
  - **`DRAFT-AC-WS1.2` (Collapsible Source Pane & Preference Migration):** Source
    pane defaults to `26%` (`minSize: 220`, `maxSize: 520`), toggles via header
    control, `Ctrl/Cmd+B`, Command Palette, separator `Enter`, or drag-collapse
    (never overwriting `sourceWidthPercent` with `0`), isolates collapsed
    controls from `Tab` focus with clean focus handoff, expands on
    `Welcome -> Blank`, and migrates legacy 8-key `coral.workspace.v1` payloads
    non-destructively to 9 keys (`sourceCollapsed: false`) while rejecting invalid
    keys or schema versions.
  - **`DRAFT-AC-WS1.3` (Focus Budget, Text Scale & Artwork CSS Isolation):**
    `Document name` to `DSL editor` remains reachable within `<= 12` `Tab`
    presses; `2x` text scale at `1024x768` stays operable; new `.coral-*` CSS
    selectors never match bare SVG drawing elements.
  - **`DRAFT-AC-WS1.4` (Scene-Ready Initial Fit & `100%` Blank Scale):** Once
    per opened document after load and layout settle, initial fit clears
    floating toolbar, minimap, properties overlay, and style control (`24px`
    margin, `0.08` fallback) capped at `maxZoom: 1.0`; blank documents
    (`nodes.length === 0`) and `fitViewOnLoad: false` open at `{ x: 0, y: 0,
    zoom: 1 }` (`100%`) even after zoomed-out diagrams; manual `Zoom in` stays
    uncapped (`<= 2.0`), and subsequent source edits preserve camera state.
```

### `P3-15`: `DRAFT-REQ-A4` — Create Deep-Link Startup & Recovery Arbitration (`Slice 40`)

- **Target Files:** [dev/requirements.md](../../../requirements.md),
  [system-requirements.md](../../../requirements/system-requirements.md)
- **CRUD & Allocation:** **Create (`Slice 40` — `DRAFT-REQ-A4`,
  `DRAFT-AC-A4.1`–`DRAFT-AC-A4.3`)**; **Delete** the legacy `WelcomeDialog`-mandatory
  rule on clean deep links. Traces to `UN-01`, `UN-06`, `UN-07`, `UN-12`.

```markdown
### REQ-A4: Allowlisted Deep-Link Startup, Zero-Loss Recovery, and Status Cue

- **Traces to:** `UN-01`, `UN-06`, `UN-07`, `UN-12` | **Gate:** Primary (Slice 40)
- **Requirement:** Editor startup validates deep-link URLs against strict
  catalog and entry allowlists, opens directly without modal friction when no
  unsaved recovery draft exists, prioritizes draft recovery without silent
  overwrite when recovery exists, and presents a non-blocking dismissible cue.
- **Verification ACs:**
  - **`DRAFT-AC-A4.1` (Fail-Closed Allowlist Validation):** Only valid
    `?example=<id>&catalog=<version>` or `?entry=mermaid-paste` (with optional
    allowlisted `&sample=flowchart|sequence|erd|state`) queries admit startup
    activation; raw inline graph params (`dsl`, `code`, `source`, `graph`),
    conflicting params, missing/wrong `catalog`, and retired/unknown IDs
    (including `example=erd&catalog=1.0.0`) fail closed via React text-only
    error alerts (`0` raw HTML sinks) with `0` source or recovery mutation.
  - **`DRAFT-AC-A4.2` (Recovery-Settled Arbitration & Clean Dirty-Flag):**
    Deep-link resolution waits for `recoverySettled`: when `!hasRecoveryData`,
    startup suppresses `WelcomeDialog`, commits the linked example or Mermaid
    workspace (expanding collapsed `EditorPane` for `mermaid-paste`), keeps
    `replacementNeedsConfirmation = false` (creating `0` dirty recovery
    entries on unedited views), and leaves `WELCOME_SEEN_KEY` unchanged; when
    `hasRecoveryData`, startup opens `WelcomeDialog` focused on `Recover your
    work` with explicit open/discard controls while preserving
    `coral-diagram-recovery` byte-identically across non-destructive choices.
  - **`DRAFT-AC-A4.3` (Lightweight Dismissible Cue & Canary Stability):** Direct
    deep links display a non-modal cue strip with polite `role="status"` live
    announcement, one contextual action (`Reflow` or `Convert to Editable
    Coral`), keyboard `Dismiss`, `0` focus theft, and `0` auto-dismiss timers
    (zero throwaway no-toolbar modal UI); baseline guidance journeys stay green.
```

### `P3-19`: `DRAFT-REQ-D2` & `DRAFT-REQ-F1` — Starter Icon Packs & Ceilings (`Slice 50`)

- **Target Files:**
  [system-requirements.md](../../../requirements/system-requirements.md) (`REQ-D2`,
  `REQ-F1`),
  [budgets-and-ceilings.md](../../../requirements/specs/budgets-and-ceilings.md)
- **CRUD & Allocation:** **Update (`Slice 50` — `DRAFT-AC-D2.4`–`D2.6`,
  `DRAFT-AC-F1.3`, `DRAFT-AC-BUDGET.2`)**.
- **Draft Changes:**
  - **`DRAFT-AC-D2.4` (`REQ-D2` Build Pipeline & Stencil Readiness):** Curated
    starter packs (`k8s-cncf`, `cloud-generic`, `platform-primitives`) build
    deterministically as `coral.my-icons` v1 JSON bundles where every icon
    passes `admitSvgArtwork029`, `prepareSvgIconImport029`,
    `checkSvgIconBounds029` (`<= 1%` overhang), and `iconRecord029`, preserves
    `source`/`license`/`tint`/`outline`/`tags`, and resolves cleanly in `0.2.20`
    symbol-palette search helpers.
  - **`DRAFT-AC-D2.5` (`REQ-D2` 1-Click Idempotent & Bounded Import UX):**
    `My Icons` supports 1-click pack import with silent skip on matching `id` +
    `digest`, explicit overwrite confirmation on modified-`digest` collisions,
    pack/category filtering when stored icons exceed `100`, abort/revision
    safety on closing mid-load (`REQ-C1`), and actionable `16 MiB` IndexedDB
    quota errors instead of silent transaction aborts.
  - **`DRAFT-AC-D2.6` (`REQ-D2` Multi-Edition Placement Parity):** Placing
    `local.*` user symbols or editing port fields preserves existing
    `@coralVersion "0.2.14"` (`infrastructure`, `architecture`, `erd`) and
    `"0.2.17"` (`uml-state`) documents without edition-downgrade errors, while
    auto-pinning `0.2.8` documents to `0.2.9`.
  - **`DRAFT-AC-F1.3` (`REQ-F1` Zero Core/Browser Bloat & Lazy Chunking):**
    Starter pack JSONs load exclusively on demand via dynamic `import()` inside
    `@coral-viz/diagram-editor`, adding `0` bytes to `@coral-viz/render` core,
    `@coral-viz/language`, `@coral-viz/browser` (`<= 816 KiB` / `835,584` B
    gzip-9 ceiling unchanged), and editor startup `assets/index-*.js` chunks.
  - **`DRAFT-AC-BUDGET.2` (`budgets-and-ceilings.md`):** Add `My Icons` pack
    and store ceilings: `<= 256` entries per bundle, `<= 4 MiB` artwork UTF-8
    per bundle, `<= 5 MiB` JSON bundle size, `16 MiB` (`16,777,216` B) IndexedDB
    store ceiling, `<= 100` shapes / `<= 3,000` ops / `<= 128 KiB` per icon SVG,
    and target curated pack budget `<= 45` icons (`< 250 KiB` JSON) per pack.

### `P3-22`: `DRAFT-REQ-H1` — `0.2.18` Cross-Surface Capability Truth (`Slice 60`)

- **Target File:**
  [system-requirements.md](../../../requirements/system-requirements.md) (`REQ-H1`)
- **CRUD & Allocation:** **Update (`Slice 60` — `DRAFT-AC-H1.2`)**.
- **Draft Addition:** Add `VerAC-H1.2` verifying `0.2.18` cross-surface E2E
  parity across `website/` CTAs -> Slice 30 layout/zoom -> Slice 40 deep links &
  recovery -> Slice 50 `My Icons` save/reopen, plus synchronized `docs/use/`,
  `docs/embed/`, `capability-matrix.json`, and `website/` colophon at `0.2.18`
  with zero pre-release wording (`check:docs`, `test:capability-truth`,
  `test:library-docs`).

## 5. Tier 3 Engineering Constraints & Contributor Guidance Drafts

### `P3-01`: `CLAUDE.md:14` & `ENG-06` Two-Stage Branch Reconciliation (`Slice 10`, `Slice 60`)

- **Target Files:** [CLAUDE.md](../../../../CLAUDE.md),
  [engineering-constraints.md](../../../requirements/engineering-constraints.md)
  (`ENG-06`). **Immutable:** [0.2.17 closure.md](../../0.2.17/closure.md).
- **CRUD & Allocation:** **Delete + Update (`Slice 10`)**; **Update (`Slice 60`)**.
  Executing the `CLAUDE.md:14` carryover cleanup in **Slice 10** supersedes the
  duplicate carryover task previously listed in
  [slice-60/plan.md](../slice-60/plan.md).
- **Draft Replacement (`CLAUDE.md:11-20` in `Slice 10`):**

```markdown
Coral **0.2.17 is released and closed**. Its
[closure record](dev/releases/0.2.17/closure.md) contains publication evidence
and remains immutable. The active pre-candidate planning and feature target is
**0.2.18** ([plan](dev/releases/0.2.18/plan.md)); browser payload measurement
and code-splitting moved to **0.2.22** while `0.2.18` keeps the `816 KiB`
browser ceiling. Package version `0.2.17` identifies the published baseline until
Slice 60 candidate kickoff. Language Specification 1.3.0 and saved-source
editions `0.2.8`, `0.2.9`, `0.2.14`, and `0.2.17` are immutable.

Published releases are immutable. Coral uses a two-stage release branch flow:
pre-candidate development runs on `dev/<version>` in
`/mnt/data/worktrees/dev-<version>`, and candidate hardening promotes/aligns
`release/<version>` (`refs/heads/release/<version>`) for exact-SHA final CI.
Keep work off `main`, and verify the active branch with
`git branch --show-current`.
```

- **Draft Replacement (`ENG-06` in `Slice 10`):** Update
  `engineering-constraints.md:87-89` (`Immutable Published Releases`) to record
  the two-stage `dev/<version>` -> `release/<version>` promotion path and
  confirm `main` receives only fast-forward promotion after HITL authorization.

### `P3-09` & `P3-20` & `P3-23`: `ENG-01`, `ENG-02`, `ENG-03`, `ENG-05`, `ENG-06` (`Slices 20, 50, 60`)

- **Slice 20 (`P3-09` — `DRAFT-REQ-ENG01`, `ENG03`, `ENG05`):**
  - `ENG-01`: Declare `website/` an independent standalone package outside root
    `workspaces` with its own `website/package-lock.json` (`^0.2.17`
    `@coral-viz/render` pin pre-publish so `website/` installs offline/standalone).
  - `ENG-03`: Require standalone `website/` `npm run build` + `test:smoke`
    (MPA routing, `0` external requests, WCAG 2.1 AA, desktop + `<800px`) and
    root `eslint .` over `website/`.
  - `ENG-05`: Require bundled SIL OFL 1.1 texts and notice manifest for
    self-hosted Fontsource fonts (`website/licenses/`, `website/public/licenses/`).
- **Slice 50 (`P3-20` — `DRAFT-AC-ENG02.1`, `DRAFT-AC-ENG05.2`):**
  - `ENG-02`: Require pinned offline upstream snapshots + `upstream-manifest.json`
    for deterministic starter icon pack regeneration (`0` network during build).
  - `ENG-05`: Enforce permissive-only starter packs (`Apache-2.0`, `CC-BY-4.0`,
    `ISC`, `MIT`, `CC0`), Linux Foundation/Kubernetes trademark disclaimers in
    `MyIcons029`, `THIRD_PARTY_NOTICES.md`, `AboutDialog`, and `online-delivery.mjs`
    `licenses/`, and hard exclusion of proprietary vendor cloud brand packs.
- **Slice 60 (`P3-23` — `DRAFT-AC-ENG01.2`, `ENG02.2`, `ENG03.2`, `ENG06.2`):**
  - `ENG-01`: Atomic `0.2.18` bump across all 8 workspace/root manifests,
    `package-lock.json` (verifying nested `packages/render/node_modules/@types/node`
    at `24.13.5` survives Node `26.8.2` / `24.19.0`), runtime version constants,
    `catalog.json` `runtimeVersion`, `website/` colophon (`0.2.18`, while testing
    `generate-diagrams.mjs` in a temp sandbox against packed `0.2.18` tarballs
    before post-publish `website/package.json` bump), `renderer-candidate.json`,
    `release-policy.json`, and `.github/workflows/{ci,publish}.yml`, keeping
    `0.2.8`–`0.2.17` (`uml-state@1.1.0`) digests immutable.
  - `ENG-02` & `ENG-06`: Enforce two-checkpoint HITL governance: **Candidate
    Kickoff Authorization** (`publicationAuthorized: true` + `release/0.2.18`
    SHA before `final_candidate=true` CI of `15` closed jobs / `19` required
    cells) and **Publication Authorization** (before `main` fast-forward,
    `publish.yml`/`pages.yml`/`release.yml`, independent readback, and post-tag
    `closure.md` commit preserving tagged SHA immutability).
  - `ENG-03`: Require full `0.2.18` gate matrix (`check:toolchain`, `build`,
    `verify`, `test:e2e`, `test:coverage:gate`, `api-compat`, `test:gitleaks`,
    `test:route-robustness`, `build:online`, `test:online-delivery:integration`,
    `smoke:consumer` on Node `26.8.2` + `24.19.0`, `check:minimum-runtime`,
    `test:release-version`, `test:release-closure`, `website/` build + smoke,
    `<= 816 KiB` browser IIFE, and controlled `test:performance` or explicit
    `NOT MEASURED`).

## 6. Architecture CRUD Drafts (`DRAFT-ARCH-*`)

Target document: [dev/ARCHITECTURE.md](../../../ARCHITECTURE.md) (plus closure
sync in [CLAUDE.md](../../../../CLAUDE.md)).

- **`DRAFT-ARCH-01` (`P3-06` — Update, `Slice 10`):** Update
  `dev/ARCHITECTURE.md` title/status (`0.2.9` -> **`0.2.17` published
  baseline** ahead of `0.2.18`) and delete stale `eb66a7f` / `0.2.9` Slice 30
  scaffolding. Add `0.2.14` (`infrastructure`, Crow's Foot `erd`, expanded
  `block`/`architecture`, `anemone`/`parrotfish`) and `0.2.17` (visual
  `uml-state@1.1.0`, Top-5 Mermaid transpiler, standalone `coral` CLI on
  `@coral-viz/render`, shipped opt-in `coralsmol` under On-device editing).
- **`DRAFT-ARCH-02` (`P3-06` — Rename + Delete + Replace, `Slice 10`):** Rename
  `## Character and ASCII output` (`dev/ARCHITECTURE.md:144`) to **`##
  Plain-text and ASCII output`**; delete obsolete `0.2.8`
  `renderInstalledCharacterPreview028` / `experiment/character-028-integration`
  / character-only `uml-state` active architecture text; replace with `0.2.17`
  `packages/render/src/textRenderer/` (`textScene`, `orderHints`, `cellLayout`,
  `sequenceText`, `paginate`, `charsets`, `commentWrap`, `verifyTextOutput`)
  serving all `13` notations across `5` surfaces.
- **`DRAFT-ARCH-03` (`P3-06` — Update, `Slice 10`):** Update Package boundaries
  (`dev/ARCHITECTURE.md:48-75`) to reflect `@coral-viz/render` `cli.ts`
  (`bin.coral`), `parrotfishClassic.ts` tree-shaken from `@coral-viz/browser`,
  and `renderText` export on `@coral-viz/browser`.
- **`DRAFT-ARCH-04` (`P3-10` — Create, `Slice 20`):** Add **`## Standalone
  website surface`** documenting `website/` outside root `"workspaces"`
  (isolating Vite 8 from VitePress Vite 6), Vite MPA `base: './'` +
  Vite-imported `src/assets/diagrams/`, build-time SVG/ASCII generation via
  `@coral-viz/render` CLI (zero client WASM/ELK bundle), self-hosted WOFF2/OFL
  assets, zero `packages/*` or `dev/` imports, and clean coexistence with
  `scripts/online-delivery.mjs` (`build/site/examples/`).
- **`DRAFT-ARCH-05` (`P3-13` — Update, `Slice 30`):** Update **Editor assembly
  and publication** (`dev/ARCHITECTURE.md:181-209`) for Step 1 chrome and
  framing: `useEditorController.ts` ownership of `sourceCollapsed`, `Ctrl/Cmd+B`,
  `diagnosticSummary` aggregation, `documentKeyRef`, and `fitViewOnLoad`;
  `workspacePreferences.ts` strict 9-key `coral.workspace.v1` schema with
  8-to-9-key migration; `AppView.tsx` collapsible `#source` guards +
  `.coral-document-summary` inside `BottomPanel`; `<CanvasViewportController />`
  one-shot framing in `CanvasPane.tsx`; and `.coral-*` stylesheet artwork guards.
- **`DRAFT-ARCH-06` (`P3-17` — Update + Delete, `Slice 40`):** Update **Editor
  assembly** and **Shared example catalog** (`dev/ARCHITECTURE.md:291-314`):
  delete the outdated `0.2.9` rule (*"A website handoff selects a Welcome
  action"*); document `deepLink.ts` allowlist validation and `recoverySettled`
  arbitration (`!hasRecoveryData` -> direct `commitPlannedOpen` + non-modal
  `DeepLinkCue.tsx` in `AppView.tsx`; `hasRecoveryData` -> recovery-first
  `WelcomeDialog` conflict prompt); and document `15`-entry / `13`-notation
  `catalog.json` admitting `0.2.14`/`0.2.17` editions and `'anemone'` style.
- **`DRAFT-ARCH-07` (`P3-21` — Update, `Slice 50`):** Update **Package
  boundaries** and **Editor assembly** for `starterPacks/` dynamic-`import()`
  lazy chunks isolated to `@coral-viz/diagram-editor`, offline pinned
  `third_party/starter-icons/` -> `convert-cloud-icons.mjs` +
  `build-starter-icon-packs.mjs` build-time SVG sanitization, typed `16 MiB`
  quota errors in `createMyIconStore029`, and `sourceOwnedEdits028.ts`
  `!editionAdmitsUserSymbols029` edition guard preserving `@coral-viz/language`
  untouched.
- **`DRAFT-ARCH-08` (`P3-24` — Rename + Update, `Slice 60`):** Update
  `dev/ARCHITECTURE.md` baseline heading and **Delivery, limits and release
  evidence** (`dev/ARCHITECTURE.md:254-290`) to **`0.2.18`**, recording
  two-stage `dev/0.2.18` -> `release/0.2.18` SHA promotion, `publicationAuthorized`
  tag/publish binding, standalone `website/` verification alongside
  `online-delivery.mjs`, and `0.2.18` closure updates in `CLAUDE.md` (keeping
  [0.2.17 closure.md](../../0.2.17/closure.md) immutable).

## 7. Slice-by-Slice Rollout & Traceability Checklists

### Rollout by Target Slice

- **Slice 10 (Approved Prework):** Apply `P3-01` (`CLAUDE.md:14` + `ENG-06`
  two-stage branches), `P3-02` (`REQ-A1`), `P3-03` (`supported-diagram-types.md`
  and `UN-05`), `P3-04` (`UN-10` / `REQ-E2` rename to `renderText`), `P3-05`
  (`REQ-D3` / `migration-conversion.md` / `REQ-F3` for `0.2.17` transpiler &
  CLI), and `P3-06` (`dev/ARCHITECTURE.md` `0.2.17` baseline & plain-text
  rename/replace).
- **Slice 20:** Promote `P3-07` (`DRAFT-UN-13`), `P3-08` (`DRAFT-REQ-H2`),
  `P3-09` (`ENG-01`/`03`/`05` + `budgets-and-ceilings.md`), and `P3-10`
  (`DRAFT-ARCH-04`), locking one canonical editor-origin env var name with Slice
  40.
- **Slice 30:** Promote `P3-11` (`UN-01`/`04`/`12`), `P3-12` (`DRAFT-REQ-WS1`),
  and `P3-13` (`DRAFT-ARCH-05`).
- **Slice 40:** Promote `P3-14` (`UN-01`/`06`/`07`/`12`), `P3-15`
  (`DRAFT-REQ-A4`), `P3-16` (`REQ-D1`/`D3` + `migration-conversion.md`), and
  `P3-17` (`DRAFT-ARCH-06`).
- **Slice 50:** Promote `P3-18` (`UN-05`), `P3-19` (`REQ-D2`, `REQ-F1`,
  `budgets-and-ceilings.md`), `P3-20` (`ENG-02`/`05`), and `P3-21`
  (`DRAFT-ARCH-07`).
- **Slice 60:** Promote `P3-22` (`REQ-H1` + `UN-08`), `P3-23`
  (`ENG-01`/`02`/`03`/`06`), and `P3-24` (`DRAFT-ARCH-08` + `CLAUDE.md`
  `0.2.18` closure), then verify `npm run lint:md` and `npm run check:docs`.

### Feature-Plan Temporary ID Crosswalk (`S20`–`S60` -> `P3-*`)

| Slice Plan IDs | Mapped Proposals | Target Draft IDs | Target Slice |
| --- | --- | --- | --- |
| `S20-UN-1`–`S20-UN-3`, `S20-VAC-1`–`S20-VAC-2` | `P3-07` | `DRAFT-UN-13`, `DRAFT-AC-13.1`–`13.2` | `Slice 20` |
| `S20-UN-4`, `S20-REQ-1`–`S20-REQ-6`, `S20-AC-1`–`S20-AC-11` | `P3-08`, `P3-09`, `P3-10` | `DRAFT-REQ-H2`, `DRAFT-AC-H2.1`–`H2.4`, `DRAFT-REQ-ENG01`/`03`/`05`, `DRAFT-ARCH-04` | `Slice 20` |
| `S30-UN-1`–`S30-UN-3`, `S30-REQ-1`–`S30-REQ-7`, `S30-AC-1`–`S30-AC-7` | `P3-11`, `P3-12`, `P3-13` | `DRAFT-UN-01`/`04`/`12`, `DRAFT-REQ-WS1`, `DRAFT-AC-WS1.1`–`WS1.4`, `DRAFT-ARCH-05` | `Slice 30` |
| `S40-UN-1`–`S40-UN-3`, `S40-REQ-1`–`S40-REQ-5`, `S40-AC-1.1`–`S40-AC-5.1` | `P3-14`, `P3-15`, `P3-16`, `P3-17` | `DRAFT-REQ-A4`, `DRAFT-AC-A4.1`–`A4.3`, `DRAFT-AC-D1.2`, `DRAFT-AC-D3.2`, `DRAFT-ARCH-06` | `Slice 40` |
| `S50-UN-1`–`S50-UN-2`, `S50-REQ-1`–`S50-REQ-5`, `S50-AC-1`–`S50-AC-6` | `P3-18`, `P3-19`, `P3-20`, `P3-21` | `DRAFT-AC-05.2`, `DRAFT-AC-D2.4`–`D2.6`, `DRAFT-AC-F1.3`, `DRAFT-AC-BUDGET.2`, `DRAFT-ARCH-07` | `Slice 50` |
| `S60-UN-1`–`S60-UN-2`, `S60-REQ-1`–`S60-REQ-4`, `S60-AC-1`–`S60-AC-4` | `P3-22`, `P3-23`, `P3-24` | `DRAFT-AC-H1.2`, `DRAFT-AC-ENG01.2`/`02.2`/`03.2`/`06.2`, `DRAFT-ARCH-08` | `Slice 60` |
