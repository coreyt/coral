# Coral Tier 1: User Needs and Validation Acceptance Criteria

Tier 1 defines **why** Coral exists for real users and **how we validate** that
we built the right thing. Every User Need (`UN`) specifies a persona, operating
context, solution-neutral outcome, and Validation Acceptance Criteria (`VAC`).

**Core rules:**

1. Automated unit tests verify Tier 2 requirements (`VerAC`), never Tier 1
   validation (`VAC`). Each `VAC` requires recorded human or representative
   task evidence on the release candidate and never embeds runtime chunk or
   network interception checks (those belong in Tier 2 `VerAC`s).
2. Unless stated otherwise, the **Workaround Budget is 0**: switching notation,
   shortening realistic labels, flipping direction to avoid errors, or manually
   repairing generated routes disqualifies a `VAC` pass.
3. **Catch-Up Release policy for P4:** `UN-12` (Persona P4) is tracked
   continuously and validated during dedicated accessibility catch-up releases.
   P4 needs, derived `REQ-C3`, and `VAC-12.*` do **not** block regular feature
   releases.
4. **Field-Failure Regression Loop:** Whenever a real author hits a workaround
   in practice (such as the 2026-11-15 `coralsmol` pipeline failure), first
   identify which `VAC` failed to catch it and strengthen Tier 1 before writing
   new Tier 2 requirements.
5. **Target-Scoped `VAC` Policy:** `VAC`s (or sub-clauses) explicitly tagged
   **Target** on Primary personas (such as `VAC-06.2` and the `P5 Target`
   clause of `VAC-06.1`) track planned capabilities and do **not** block
   releases prior to their target slice; while unshipped, public capability
   docs MUST disclose their status honestly (`REQ-H1`).

## UN-01: Fast First Diagram and Honest Capability Discovery

- **Persona:** P1 (Diagram Author) | **Gate Class:** Primary
- **Need:** A first-time author needs to understand what Coral can and cannot
  do, open a working example that looks like its domain, and produce a modified
  diagram in minutes without creating an account or hitting surprise dead ends.
- **Decomposed Spec:**
  [supported-diagram-types.md](specs/supported-diagram-types.md)
- **Validation Acceptance Criteria:**
  - **VAC-01.1 (Zero-Account First Session):** A first-time author opens the
    hosted web app in desktop Chrome, opens a bundled example from any
    supported visual notation, modifies at least two nodes and one connection,
    and exports SVG within 5 minutes without external docs or an account.
    *Pass bar: completed within 5 minutes with valid exported SVG. Workaround
    budget: 0.*
  - **VAC-01.2 (Capability Honesty):** After inspecting Help, the capability
    matrix, and notation pickers, the author accurately answers: (a) whether
    Coral works offline (no), (b) where documents are stored (locally), (c)
    which notations are unsupported or disabled, and (d) which browsers and
    platforms carry support claims. *Pass bar: 4/4 accurate. Workaround
    budget: 0.*
  - **VAC-01.3 (Visual-First Workspace & True-Scale Startup):** Opening Coral
    on `1024x768` or `1280x800` gives the diagram canvas the clear majority of
    the viewport on first paint—`44px` header, default-collapsed `30px`
    `BottomPanel` strip (with live diagnostics counts and merged document
    summary), and a collapsible `26%` source pane (`Ctrl/Cmd+B`)—while framing
    initial diagrams at `<= 100%` zoom and blank documents at `100%`. *Pass
    bar: unobstructed canvas on first paint, 1-action source toggle and
    diagnostics expand, and true-scale startup zoom. Workaround budget: 0.*
  - **VAC-01.4 (Deep-Linked Example & Mermaid Paste Entry):** Following a
    shared `?example=<id>&catalog=1.0.0` link in a clean desktop Chrome profile
    opens the target example directly from the `15`-entry / `13`-notation
    catalog with a dismissible lightweight cue inside the canvas panel, while
    following the same link with unsaved local work settles recovery first
    without silent overwrite; following `?entry=mermaid-paste` opens the
    non-destructive Mermaid paste/convert flow directly. *Pass bar: clean-profile
    deep link opens directly with cue, unsaved work is never silently replaced,
    and Mermaid paste entry opens cleanly. Workaround budget: 0.*

## UN-02: Frictionless Text-First Authoring and Lossless Round-Tripping

- **Persona:** P1 (Diagram Author) | **Gate Class:** Primary
- **Need:** An author who writes and reviews diagrams as text needs predictable
  DSL authoring where Coral preserves exact source text, comments, and
  identifiers and never corrupts drafts on syntax errors or silent rewrites.
- **Validation Acceptance Criteria:**
  - **VAC-02.1 (Draft Survival Under Broken Edits):** While editing a 15+ node
    diagram containing comments, custom IDs, and explicit formatting, the
    author introduces a syntax error, saves the file, closes and reopens it,
    fixes the error from the in-app diagnostic alone, and confirms zero
    comments, unrelated lines, or IDs were lost. *Pass bar: 0 lost comments,
    unrelated lines, or IDs. Workaround budget: 0.*
  - **VAC-02.2 (Actionable Error Recovery):** Given 5 realistic authoring
    mistakes (invalid relation spelling, dangling edge target, malformed group,
    invalid coordinate, unknown symbol), a representative author locates and
    fixes each from Coral's error message and highlight alone without guessing
    which node or connector failed. *Pass bar: 5/5 fixed on first attempt.
    Workaround budget: 0.*

## UN-03: Direct Visual Editing That Preserves Authored Intent

- **Persona:** P1 (Diagram Author) | **Gate Class:** Primary
- **Need:** An author refining a diagram visually needs drag, connect,
  waypoint, and inspector edits to feel responsive, stay faithful to the
  underlying Coral text, undo/redo cleanly without visual surprises, and
  preserve deliberate visual corrections across subsequent human and AI-agent
  revisions.
- **Validation Acceptance Criteria:**
  - **VAC-03.1 (Mixed Text and Canvas Session):** An author alternates between
    text edits and canvas actions (moving/pinning nodes, Shift-constrained
    drag, creating valid connections, testing rejection of invalid ones,
    modifying properties in the inspector, running Reflow, and stepping
    Undo/Redo across mixed edits; GraphIR interchange documents additionally
    support canvas waypoint editing, while saved-source canvas waypoint
    gestures are tracked under `Target 0.2.26`). Authored geometry survives
    save/reopen and Undo restores exact text and canvas state. *Pass bar: 100%
    of supported mixed actions match source text, survive reopen, and reverse
    cleanly. Workaround budget: 0.*
  - **VAC-03.2 (Perceived Responsiveness):** On a realistic 50–100 node grouped
    diagram in desktop Chrome, the author performs 5 node drags, 3 waypoint
    adjustments (on supported waypoint surfaces), and 3 zoom/pan cycles. *Pass
    bar: all 11 gestures complete smoothly with 0 unintended selection drops, 0
    stale layout jumps, and no author-reported stutter. Workaround budget: 0.*
  - **VAC-03.3 (Combined Human and Agent Continuity — Target `0.2.24` /
    `0.2.26`):** On a 20-node architecture diagram, an engineer pins four
    services and adjusts three connector routes via saved-source canvas bends,
    saves `.coral`, lets an AI agent apply a semantic change via
    `coral_apply_plan` (adding a cache and updating two relationships), reopens
    the file, runs Reflow, and makes a second visual adjustment. *Pass bar: 0
    drift on unaffected pins, 100% survival of unaffected authored routes and
    unrelated source/comments, small understandable Git diff, and exact 1-step
    Undo. Workaround budget: 0.*

## UN-04: Scannable, Publication-Ready Visual Legibility and Layout Reliability

- **Persona:** P1 (Diagram Author) | **Gate Class:** Primary
- **Need:** An author needs to label diagram elements with realistic,
  descriptive text across any supported notation, grouping structure, and flow
  direction and get a compact, scannable, collision-free diagram whose symbols
  stay recognizable and whose connectors stay clear on canvas and export.
- **Decomposed Specs:**
  [independent-symbol-caption.md](specs/independent-symbol-caption.md),
  [diagram-rendering-quality.md](specs/diagram-rendering-quality.md)
- **Validation Acceptance Criteria:**
  - **VAC-04.1 (Realistic Multi-Domain Completion Trial):** A representative
    author completes three realistic diagrams—(1) the 8-node AI/ML training
    pipeline with 40–100 character model captions, (2) a grouped 12-node
    architecture diagram with parallel and back edges, and (3) a diagram mixing
    `0.2.10` outside-captioned glyphs (`actor`, `brain`, `funnel`,
    `neural-net`)—in both left-to-right (`RIGHT`) and top-to-bottom (`DOWN`)
    layouts, saves/reopens each, and exports SVG. *Pass bar: 6/6 renders
    succeed without shortening captions, switching notation, removing groups,
    changing direction to dodge errors, or manually repairing generated routes.
    Workaround budget: 0.*
  - **VAC-04.2 (Cold-Reader Comprehension and Visual Polish Check):** A
    reviewer who did not author the diagrams inspects true-font Chromium
    renders of the exported SVGs from `VAC-04.1`. Within 30 seconds per
    diagram, the reviewer identifies every symbol's role, reads every full
    caption and connector label clearly (zero text obscured by symbol artwork),
    traces flow order without lines crossing node bodies or captions, and
    confirms clean alignment, crisp orthogonal bends free of accidental
    diagonals or jagged/sawtooth micro-jogs, distinct connector spacing, and
    compact page fit without bloated icons. *Pass bar: 100% identification, 0
    unreadable/ambiguous labels, 0 line-through-body or line-through-caption
    complaints, 0 visual-polish blockers. Workaround budget: 0.*
  - **VAC-04.3 (Graceful Fallback Transparency):** If an adversarial dense
    graph forces a degraded generated route, the author still receives a
    rendered diagram accompanied by a `layout.route.degraded` diagnostic naming
    the exact failing connector ID and endpoints located to its source line,
    allowing the author to locate and address it without hitting an opaque
    blank error. *Pass bar: diagram renders and author locates the exact
    failing connector from the diagnostic on the first attempt. Workaround
    budget: 0.*
  - **VAC-04.4 (Bounded Initial Framing & Overlay Clearance):** Opening small
    (`2–5` node) or large diagrams never overscales initial automatic `fitView`
    past `100%`, clears canvas overlays (`FloatingToolbar`, `MiniMap`,
    `Properties`, `Style`), opens blank documents at `100%` scale, and
    preserves manual zoom/pan on subsequent source edits. *Pass bar: `<= 100%`
    initial fit with zero overlay overlap and `100%` blank-document scale.
    Workaround budget: 0.*

## UN-05: Domain-Accurate Notations and Self-Contained Custom Symbols

- **Persona:** P1 (Diagram Author) | **Gate Class:** Primary
- **Need:** An author working in a technical domain needs symbols, connectors,
  and ordering that match domain conventions, plus the ability to import custom
  SVG icons that travel self-contained inside saved Coral files.
- **Decomposed Spec:**
  [supported-diagram-types.md](specs/supported-diagram-types.md)
- **Validation Acceptance Criteria:**
  - **VAC-05.1 (Domain Idiom Fidelity):** Across all 13 active notations
    (`flowchart`, `bpmn`, `block`, `architecture`, `infrastructure`, `erd`
    Crow's Foot, `aiml`, `data-engineering`, `code`, `sketch`, `uml-class`,
    `uml-sequence`, and `uml-state` in edition `0.2.17`), an author builds one
    non-trivial diagram per domain using documented notation idioms and confirms
    symbols, arrowheads, and ordering match
    [supported-diagram-types.md](specs/supported-diagram-types.md). *Pass bar:
    13/13 domain diagrams match their declared idioms with 0 silent symbol
    substitutions. Workaround budget: 0.*
  - **VAC-05.2 (Portable Custom Icon & Starter Pack Round-Trip):** An author
    imports a custom SVG icon or installs icons from the curated offline
    starter icon packs in `My Icons`, assigns them to two nodes (including on
    an edition `0.2.14` or `0.2.17` document without downgrading its edition),
    saves the `.coral` file, opens that file in a clean browser profile with
    empty local storage, and exports SVG. Both nodes render identically with
    zero re-import steps and zero external network fetches. *Pass bar: both
    nodes match in canvas and SVG export in a clean profile with preserved
    edition. Workaround budget: 0.*

## UN-06: Non-Destructive Diagram Migration With Fidelity and Similarity Reporting

- **Persona:** P5 (Diagram Author Migrating to Coral), P3 (Automation Consumer)
  | **Gate Class:** Primary (Target clauses governed by Core Rule 5)
- **Need:** An author migrating existing diagrams from Mermaid, Graphviz/DOT,
  or PlantUML into Coral—either one diagram at a time in Desktop Chrome or in
  batches from the command line—needs non-destructive conversion to Coral with
  transparent accounting of any lost fidelity, a visual similarity score, and a
  side-by-side review report for batch runs.
- **Decomposed Spec:**
  [migration-conversion.md](specs/migration-conversion.md)
- **Validation Acceptance Criteria:**
  - **VAC-06.1 (Interactive Single-Diagram Migration — Desktop Chrome):**
    - *Shipped Baseline:* An author opens Mermaid (`.mmd` across Flowchart,
      Sequence, Class, ER, and State), `.dot`/`.gv`, and `.puml` diagrams one at
      a time in Chrome without modifying original files, inspects the rendered
      preview and exact plain-language fidelity loss list, converts Top-5
      Mermaid files or pasted headerless Mermaid into editable Coral via
      **Convert to Editable Coral** with pre-commit loss review and 1-step Undo,
      and confirms unsupported diagram kinds are refused clearly by name.
      *Pass bar: Top-5 Mermaid diagrams convert to editable Coral with complete
      loss review and 1-step Undo, and DOT/PlantUML files preview cleanly with
      zero original-file mutation. Workaround budget: 0.*
    - *Accurate Disclosure (`Target 0.2.20`):* Conversion review clearly
      distinguishes semantic changes, layout changes (such as dropped subgraph
      direction), and cosmetic/info omissions (such as dropped CSS directives)
      so zero undisclosed changes of meaning pass silently and no info-stripped
      conversion is labeled "0 loss." *Pass bar: 0 undisclosed changes of
      meaning, all omissions inspectable, and clean recovery via Undo.
      Workaround budget: 0.*
    - *P5 Target:* An author adopts each opened DOT or PlantUML file into an
      editable saved `.coral` draft in Chrome without altering the original file
      and reviews its similarity score and loss breakdown before saving.
      *Pass bar: DOT/PlantUML files adopt non-destructively with visible score
      and loss list. Workaround budget: 0.*
  - **VAC-06.2 (Batch CLI Migration and Side-by-Side Triage — P5 Target):**
    Given a directory of 10+ existing diagrams across Mermaid, DOT, and
    PlantUML (including same-stem files with different extensions), a migrating
    author runs a single non-destructive CLI batch command. Original source
    files remain untouched; Coral emits `.coral` outputs plus a side-by-side
    report showing every diagram's original vs. Coral preview, structural and
    visual similarity scores with triage bands, and exact fidelity-loss list so
    the author can triage which diagrams are ready as-is and which need manual
    follow-up. *Pass bar: 100% of discovered files accounted for, 0 original
    files modified, author triages all diagrams from the report alone.
    Workaround budget: 0.*

## UN-07: Local Document Ownership, Crash Recovery and Faithful Multi-Format Export

- **Persona:** P1 (Diagram Author) | **Gate Class:** Primary
- **Need:** An author needs full local ownership of their files (save, open,
  and crash recovery without cloud lock-in) and exports (SVG, PNG, JPEG,
  standalone HTML) that match the canvas faithfully on other machines.
- **Validation Acceptance Criteria:**
  - **VAC-07.1 (Reload and Crash Recovery):** Mid-edit with unsaved changes,
    the author reloads or closes/reopens the browser tab, receives a clear
    recovery prompt, and restores exact unsaved text and accepted geometry with
    zero silent overwrites. *Pass bar: 100% text and geometry recovery via
    explicit prompt. Workaround budget: 0.*
  - **VAC-07.2 (Cross-Machine Export Fidelity):** Exported SVG, PNG, JPEG, and
    standalone HTML files of a styled diagram with captioned glyphs open on a
    separate viewer/machine with matching wrapping, fonts, glyphs, opaque
    backgrounds (for JPEG/themed exports), and routes with no external network
    fetches required. *Pass bar: 4/4 export formats match canvas visually with
    zero missing fonts or black-alpha artifacts. Workaround budget: 0.*

## UN-08: Zero-Framework Web Embedding and Reusable React Integration

- **Persona:** P2 (Web & React Embedder) | **Gate Class:** Primary
- **Need:** A developer embedding Coral needs to render Coral source in plain
  HTML pages without React, or integrate editable Coral components into a React
  18/19 app using clean, documented, backward-compatible npm packages.
- **Validation Acceptance Criteria:**
  - **VAC-08.1 (Plain Web Embed Trial):** Following only `Embed Coral` docs, a
    developer embeds `@coral-viz/browser` (ESM, IIFE, or custom element) in a
    plain HTML page with 3 diagrams including 1 syntax error. *Pass bar: valid
    diagrams render cleanly and the invalid one surfaces an isolated diagnostic
    within 15 minutes. Workaround budget: 0 undocumented hacks.*
  - **VAC-08.2 (React Host Integration Trial):** Following only `Embed Coral`
    docs, a developer installs packed packages into a clean React 18.3 or 19
    app, wires bidirectional editing, and upgrades across a `0.2.x` patch
    without breaking types or runtime behavior. *Pass bar: clean build,
    working bidirectional edit round-trip, and zero breaking changes across
    patch upgrade. Workaround budget: 0.*

## UN-09: Scriptable Automation, MCP Tooling and Portable Semantic Interchange

- **Persona:** P3 (Automation & Terminal Consumer) | **Gate Class:** Primary
- **Need:** A developer or AI-agent builder needs deterministic headless tools
  (standalone `coral` CLI, MCP server, library APIs, GraphIR JSON) to validate,
  convert, lay out, render, and perform preservation-first semantic edits on
  diagrams reliably without a browser or repository-indexing coupling.
- **Decomposed Spec:**
  [migration-conversion.md](specs/migration-conversion.md)
- **Validation Acceptance Criteria:**
  - **VAC-09.1 (Headless CLI, MCP & GraphIR Workflow):** Using standalone
    `coral` (`validate`, `render`, `convert`) and `coral-mcp` over stdio
    (`coral_validate`, `coral_convert`, `coral_layout`, `coral_render` for
    SVG/HTML/`txt`/`ascii`), an operator or agent validates Coral source, fixes
    a reported diagnostic, transpiles Top-5 Mermaid source, lays out a grouped
    graph, exports SVG and plain text, and round-trips portable semantics
    through GraphIR JSON with structured diagnostics at every step. *Pass bar:
    full validate -> fix -> convert -> layout -> SVG/text -> GraphIR round-trip
    completes headlessly with 0 browser steps. Workaround budget: 0.*
  - **VAC-09.2 (Preservation-First MCP Semantic Edits — Target `0.2.24`):** An
    AI agent uses `coral_apply_plan` over stdio to modify an existing pinned
    architecture diagram (adding a node and updating relationships) and also
    submits a stale-revision or conflicting plan. *Pass bar: targeted spans
    update cleanly with 0 unrelated byte, comment, pin, or authored-route
    changes; stale/conflicting plans refuse atomically with located diagnostics.
    Workaround budget: 0.*

## UN-10: Readable Plain-Text, Paginated Document, and Code-Comment Diagramming

- **Persona:** P3 (Automation & Terminal Consumer), P1 (Diagram Author) |
  **Gate Class:** Primary
- **Need:** An engineer writing regulated `.txt` filings, source-code comments,
  RFCs, commit messages, or LLM prompts needs accurate paginated ASCII
  documents, compact UTF-8/ASCII comment diagrams, and opt-in controlled
  MonoTrue output across all 13 diagram notations.
- **Decomposed Spec:**
  [supported-diagram-types.md](specs/supported-diagram-types.md)
- **Validation Acceptance Criteria:**
  - **VAC-10.1 (Paginated Document, Comment & MonoTrue Check):** Render diagrams
    across all 13 notations via `renderText` (CLI, MCP, browser, editor, and
    `@coral-viz/render`) into (a) regulated US Letter (`72x55`) and A4 (`72x60`)
    ASCII documents with `\f` page breaks, non-splitting boxes, and paired
    `[-> p.M:K]` / `[p.N:K ->]` continuation markers, and (b) compact
    `utf8-box`/`ascii` source-code comments (`//`, `#`, `--`, `/* */`,
    `<!-- -->`) clearing closing delimiters. A human reader traces all nodes,
    labels, edge directions, and off-page continuations accurately; requesting
    `monotrue-v1` without the exact host capability falls back atomically to
    clean ASCII with zero garbled glyphs. *Pass bar: 13/13 notations traced
    accurately with 0 garbled fallback characters and 0 closing-delimiter
    collisions. Workaround budget: 0.*

## UN-11: Private, Opt-In, Human-Reviewed On-Device AI Editing

- **Persona:** P1 (Diagram Author — opt-in power user) | **Gate Class:**
  Primary (0.2.10 opt-in experimental feature)
- **Need:** An author opting into experimental local AI editing on a flowchart
  needs clear consent before any large download, certainty that diagrams never
  leave the browser, and an explicit human review step before any suggestion
  changes the document.
- **Validation Acceptance Criteria:**
  - **VAC-11.1 (Informed Consent and Clean Removal):** Before opt-in, the
    author confirms the AI tab is absent from the editor workspace. When opting
    in via Preferences, the author reads the pre-download disclosures and
    accurately answers 6 comprehension questions from the UI alone—download
    size, model host, on-device privacy, 1–4 edit scope, ~1.2 GB memory
    footprint, and the LFM Open License v1.0 commercial-use limitation (opening
    the bundled offline license text in one activation)—then completes download
    and verifies clean disable/removal. *Pass bar: 6/6 comprehension questions
    accurate, clean enable and remove completed. Workaround budget: 0.*
  - **VAC-11.2 (Trustworthy Review-Apply-Undo Loop):** On an open flowchart,
    the author runs 3 short English requests (a structural edit, a spatial
    edit, and an ambiguous or out-of-scope request). The author inspects the
    computed change list and preview (with removals text-marked), applies one
    change and reverses it in a single Undo step, discards another, and
    confirms the out-of-scope request is refused clearly with zero unreviewed
    edits to the document. *Pass bar: 3/3 requests behave predictably with 0
    unreviewed live document mutations and exact 1-step Undo. Workaround
    budget: 0.*

## UN-12: Complete Keyboard Operability and Honest Accessibility Semantics

- **Persona:** P4 (Keyboard / Accessibility-First Author) | **Gate Class:**
  **Secondary — Catch-Up Release (`Target 0.2.26`, Non-Blocking Prior)**
- **Release Gating Note:** `UN-12`, its derived `REQ-C3`, and `VAC-12.*` are
  maintained continuously so accessibility debt stays visible and structured,
  and are formally validated in the scheduled **`0.2.26`** accessibility
  catch-up release (`#8b`, covering keyboard-only workflows, Microsoft Edge,
  and NVDA/VoiceOver verification). They do **not** block `0.2.22`–`0.2.24`.
- **Need:** An author working without a mouse needs to create, select, connect,
  edit, review, undo, and export diagrams entirely via keyboard with
  predictable focus management and clear status announcements.
- **Validation Acceptance Criteria:**
  - **VAC-12.1 (Mouse-Unplugged Authoring Session — Catch-Up Gate):** Without
    using a pointer, an author opens Coral, creates two nodes, connects them,
    edits labels/properties, triggers Reflow, inspects diagnostics, saves,
    exports SVG, and (when enabled) completes an on-device AI review/apply/undo
    cycle without focus traps or lost focus. Screen-reader compatibility stays
    explicitly labeled experimental until tested with target assistive
    technologies. *Pass bar: full end-to-end session completed with 0 pointer
    events and 0 focus traps. Workaround budget: 0.*
  - **VAC-12.2 (Workspace Pane Toggles & Enlarged-Text Operability — Catch-Up
    Gate):** Via keyboard alone, an author toggles the collapsible source pane
    with `Ctrl/Cmd+B` (confirming collapsed source controls leave `Tab` order
    cleanly and focus hands off safely), auto-expands the collapsed
    `BottomPanel` via tab activation, reaches the DSL editor within the header
    `Tab` budget, and operates header and bottom controls at `2x` text scale on
    `1024x768` without clipping or horizontal overflow. *Pass bar: 0 focus
    traps, 0 clipped tabs, and 0 pointer events. Workaround budget: 0.*

## UN-13: Portable Source Ownership and Browser-to-Git Handoff

- **Persona:** P1 (Diagram Author), P3 (Automation & Terminal Consumer) |
  **Gate Class:** Primary (`Target 0.2.20`, governed by Core Rule 5)
- **Need:** An author working in the browser editor needs to save plain
  `.coral` source directly, commit it to Git, reopen it cleanly, and validate
  or render it with the installed `coral` CLI without manual JSON extraction or
  guesswork about matching visual settings.
- **Validation Acceptance Criteria:**
  - **VAC-13.1 (Direct Browser-to-CLI `.coral` Handoff — Target `0.2.20`):**
    After authoring or converting a diagram in the editor, an engineer presses
    **Save** (`Ctrl/Cmd+S`) to save raw `.coral` source (retaining **Save
    Workspace** for `.coral.json`), optionally copies the matching CLI command
    via **Copy CLI Render Command**, commits the `.coral` file, reopens it in a
    clean browser profile, and runs installed `coral validate` and `coral
    render` directly on the saved file. Supplying a `.coral.json` workspace to
    the CLI yields an actionable diagnostic naming the `.coral` workflow. *Pass
    bar: 0 manual JSON extraction or copy/paste workarounds, byte-exact source
    round-trip, and matching editor/CLI output under equivalent flags.
    Workaround budget: 0.*

## UN-14: Reviewable Changes and Subsequent Maintenance

- **Persona:** P6 (Reviewer & Subsequent Maintainer) | **Gate Class:** Primary
  (`Target 0.2.22`, governed by Core Rule 5)
- **Need:** An engineer reviewing a pull request or inheriting a diagram they
  did not author needs to read the rendered change directly in the repository
  without installing Coral, confirm the published output is current, and make
  the next edit cleanly without the original author's help.
- **Validation Acceptance Criteria:**
  - **VAC-14.1 (Cold-Reader PR Review and Second-Contributor Edit — Target
    `0.2.22`):** Given only a pull request containing a `.coral` source diff,
    linked generated SVG (with alt text and source link), and PR visual diff, a
    second engineer identifies the changed dependency and traces success and
    failure paths at publication size without installing Coral. They then
    modify one service in `.coral`, run the documented local render/check
    command, resolve an intentionally stale SVG failure, and explain the
    resulting diff. *Pass bar: accurate PR review within 60 seconds, stale
    output caught cleanly, and follow-up edit completed without author
    assistance. Workaround budget: 0.*

## Validation Evidence Record Template

Release status files record executed Tier 1 validation separately from Tier 2
automated test runs using this structure:

```markdown
- **VAC ID:** VAC-04.1
- **Candidate Commit:** <exact git SHA>
- **Validator / Author:** <name or role, distinct from implementer where possible>
- **Artifacts:** <links to inputs, screenshots, exported SVGs, or batch reports>
- **Workarounds Required:** <0, or explicit list>
- **Outcome:** Pass | Fail | Deferred (with owner decision)
- **Follow-Up:** <new VAC or REQ if a gap was uncovered>
```
