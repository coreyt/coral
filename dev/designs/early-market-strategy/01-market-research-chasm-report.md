# Coral Market Research, Competitive Category Analysis & *Crossing the Chasm* Strategy

**Prepared by:** Downstream Marketing & Developer Market Research
(`@market-researcher`)
**Product Baseline:** **Coral `0.2.15`** (`origin/main` `78b1c4cc`;
`Language Specification 1.3.0`, saved-source editions `0.2.8`, `0.2.9`, and
`0.2.14`)
**License:** Apache-2.0 (core workbench & six public npm packages; experimental
`coralsmol` browser model separately licensed under LFM Open License v1.0)

> [!IMPORTANT]
> **Executive Thesis:** Technical diagramming is split across a painful false
> binary. **Visual canvases** (Excalidraw, draw.io, Miro, Lucidchart) give
> humans spatial control at the cost of unreadable Git diffs, manual
> pixel-pushing, and SaaS lock-in. **Code-as-Diagram compilers** (Mermaid,
> PlantUML, Graphviz, D2) give developers Git-friendly text at the cost of
> brittle auto-layout explosions, terrible connector routing, and zero ability
> to nudge a box without breaking text-as-source-of-truth—compounded today by
> LLMs hallucinating syntax or rewriting entire files to add one node.
>
> **Coral's Wedge:** Coral occupies a genuine structural whitespace as an
> **Apache-2.0, local-first, co-primary text + canvas diagramming workbench and
> embeddable engine** where authored text and direct spatial manipulation update
> *one* deterministic document, manual coordinates/pins/constraints survive
> automatic ELK reflow, connector routing is obstacle-verified rather than
> silently broken, and AI/MCP edits operate through bounded, preservation-first
> semantic plans rather than destructive rewrites. To win, Coral must ruthlessly
> target **Innovators** and **Early Adopters** across its `0.2.x`–`0.3.x` arc
> and reject premature enterprise distractions.

---

## 1. Canonical Product Marketing Context (Shared Brain for Stage 2 & Stage 3)

Downstream positioning, launch copy, and channel execution must never outrun
shipped code. Every claim below is anchored to Coral's actual repository state
in [README.md](../../../README.md), [CHANGELOG.md](../../../CHANGELOG.md),
[ROADMAP.md](../../../dev/ROADMAP.md),
[SPEC.md](../../../packages/language/SPEC.md), and
[capabilities.md](../../../docs/use/reference/capabilities.md).

### 1.1 Category & One-Sentence Definition
- **Category Frame:** Local-first hybrid diagramming workbench & deterministic
  diagram-as-code engine (with native React, browser, Tree-sitter, and MCP
  packages).
- **Canonical One-Liner:** Coral is an open-source (Apache-2.0), zero-account
  diagram workbench and TypeScript ecosystem where clean DSL text and direct
  canvas actions edit one shared source of truth—preserving manual node
  positions, pins, and spatial constraints across deterministic auto-layout and
  AI/MCP edits.

### 1.2 Shipped Mechanism $\rightarrow$ Concrete Developer Outcome $\rightarrow$ Falsifiable Proof

| Differentiator | Shipped Mechanism | Concrete Developer Outcome | Falsifiable Proof Artifact |
| :--- | :--- | :--- | :--- |
| **1. Co-Primary Text + Canvas Ownership** | Resizable DSL source pane, React Flow canvas, and contextual Properties overlay edit a single saved `@diagram` document (`0.2.8`/`0.2.9` editions) with byte-preserving formatting and revision-owned Undo/Redo. | Edit bulk structure in text, drag key anchor nodes on canvas, and inspect clean Git diffs—without maintaining two competing files or enduring `.drawio` XML / `.excalidraw` JSON diff noise. | [coral-visual-system.md](../../../dev/designs/coral-visual-system.md#L10-L47), [why-coral.md](../../../docs/use/explain/why-coral.md#L6-L10), [SPEC.md](../../../packages/language/SPEC.md#L57-L67) |
| **2. Spatial Intent Survives Reflow** | Saved DSL distinguishes omitted positions (auto-layout) from authored `@ (x, y)`, `pinned`, `label <side> offset <n>`, `constraint` (`above`/`below`/`left of`/`right of`, group insets), `arrange row/column`, and named `route edge` waypoint blocks. | Adding one node and running **Reflow Layout** never blows up carefully arranged architecture anchors; computed-only coordinates stay in view state instead of polluting source text. | [grammar-028.ebnf](../../../packages/language/spec/grammar-028.ebnf#L133-L195), [lay-out-and-reflow.md](../../../docs/use/how-to/lay-out-and-reflow.md#L19-L21) |
| **3. Verified Obstacle-Aware Orthogonal Routing & Modeled Presentation** | Shared ELK + `libavoided-js` batch obstacle-aware router across editor, `@coral-viz/render`, and `@coral-viz/mcp-server`, plus `0.2.14`'s `parrotfish` (`anemone`) modeled presentation renderer alongside monochrome `hifi`, captioned-glyph contour exits, `1.5x` spacing retries (`layout.route.retried`), and explicit refusal if an authored route penetrates a node. | `0.2.14` achieves **`95.06 / 100`** across the 40-diagram layout corpus (`40/40` Tier-1 pass) and **`96.91 / 100`** (`12/12` Tier-1 pass, `0` hard defects) on the 12-case competitor benchmark vs. Graphviz `68.80` (`13` defects), PlantUML `67.15` (`14` defects), and Mermaid `34.43` (`89` defects). | `origin/main` `CHANGELOG.md` (`0.2.14`–`0.2.15`), `dev/releases/0.2.14/slice-70/competitor-comparison-report.md` |
| **4. Preservation-First AI & Deterministic MCP** | `coral-plan/1` operation pipeline stages semantic diffs, preserves unrelated source bytes, pins unedited canvas nodes ("kept in place"), and applies as 1 Undo step. `@coral-viz/mcp-server` (`coral-mcp`, published on npm) exposes 7 deterministic stdio tools (`coral_generate`, `coral_validate`, `coral_convert`, `coral_layout`, `coral_render`, `coral_explain`, `coral_check_conformance`). | Coding agents (Claude Code, Cursor, custom MCP hosts) validate, lay out, check notation conformance, and render SVGs deterministically—eliminating blind Mermaid syntax hallucinations and destructive full-file rewrites. | `origin/main` `packages/mcp-server/package.json`, `docs/embed/reference/mcp-server.md` |
| **5. Multi-Notation Vocabularies + Architecture/Cloud/Crow's Foot ERD + Custom SVGs** | Edition `0.2.14` ships expanded `@diagram architecture` (`person`, `system`, `container`, `component`, boundaries, `technology:`/`description:`), dedicated cloud `@diagram infrastructure` (`aws`/`azure`/`gcp`/`generic` + `scripts/convert-cloud-icons.mjs`), revived Crow's Foot `@diagram erd` (`columns { pk/fk/uk/null }`, `\|\|--o{`), expanded `@diagram block`, plus `0.2.8` notations (`flowchart`, `bpmn`, `code`, `aiml`, `data-engineering`, `sketch`, `uml-class`, `uml-sequence`), `0.2.9` `@symbol` / **My Icons** portable SVGs, and 6-family ASCII / MonoTrue output. | Teams author architecture, cloud infrastructure, ERD, sequence, and AI/ML diagrams cleanly in Git with zero boilerplate imports, custom self-contained SVG icons, and identical shadow-isolated web/SVG/React/ASCII rendering. | `origin/main` `CHANGELOG.md` (`0.2.14`), `docs/use/reference/notations.md` |
| **6. Zero-Account Local-First Workbench & Modular Apache-2.0 npm SDK** | Online-hosted browser workbench stores documents, recovery state, and icon libraries locally with zero login or telemetry (`0.2.15` persists drag placement for unpositioned objects and starts Properties closed); 6 modular packages (`language`, `render`, `browser`, `viz`, `mcp-server`, `tree-sitter-coral`) are published on public npm under Apache-2.0. | Security-conscious engineers try Coral in `<5 seconds` with zero signup wall, keep proprietary system topology off third-party SaaS servers, and install packages directly via `npm install @graph-ir/core @coral-viz/...` under permissive Apache-2.0 licensing. | `origin/main` `README.md`, `CHANGELOG.md` (`0.2.12`, `0.2.15`) |

### 1.3 Competitive Alternatives Frame (Including the Status Quo)
Per April Dunford's positioning discipline, Coral does not compete in a
vacuum—it competes against four entrenched habits:
1. **The Status Quo ("The Two-Tool Franken-Workflow"):** Engineers draft quick
   Mermaid blocks in Markdown/GitHub PRs until ~12–15 nodes, hit an unfixable
   Dagre layout tangle, rage-quit into Excalidraw or draw.io to drag boxes
   manually, export a static PNG into the repo, and never update the diagram
   again ("diagram rot").
2. **Pure Text-to-Diagram Compilers (Mermaid, D2 + TALA, PlantUML,
   Graphviz/DOT):** Git-native text, but either zero manual geometry control
   (Mermaid OSS, PlantUML, Graphviz) or stochastic multi-seed layout shifts and
   no open-source co-primary visual workbench (D2 after D2 Studio's shutdown).
3. **Domain-Locked Architecture-as-Code Tools (LikeC4, Structurizr, IcePanel):**
   Strong for hierarchical C4 system catalogs, but locked to C4-style
   architecture views (no BPMN, UML Sequence/Class, Flowchart, AI/ML, or Data
   Engineering notations) and either split coordinates into sidecar
   `.likec4.snap` / workspace JSON files or lock multi-editor modeling behind
   $40–$80/editor/mo SaaS tiers.
4. **Visual Canvases & AI SaaS Workbenches (Excalidraw+, draw.io, Eraser.io,
   Miro, Lucidchart):** High visual freedom, but break Git code review
   (compressed XML or volatile JSON), charge $10–$90/seat/mo for team/AI
   workflows (Eraser Business is $45–$60/member/mo), or upload proprietary
   architecture prompts to vendor clouds.

### 1.4 Honest Boundaries & Non-Claims ("Red-Line Honesty Ledger")

> [!WARNING]
> **Mandatory Constraint for All Downstream Messaging:** Engineers test
> boundaries first. Claiming any capability in the right-hand column below will
> trigger immediate technical distrust and bounce Innovators and Early Adopters
> permanently.

| Domain | What Coral Actually Ships (`0.2.15`) | Explicit Boundary / What Coral Does **NOT** Ship Today |
| :--- | :--- | :--- |
| **Hosting, Offline & Collaboration** | Online-hosted web workbench (`coreyt.github.io/coral/`) with local browser/file storage, crash recovery, and zero accounts/telemetry. | **No** cloud accounts, shared team workspaces, or real-time multiplayer cursors (`dev/designs/collaboration-hosting.md` is designed, not built). **No** installable offline PWA mode or downloadable app ZIP (`sw.js` retires the old `0.2.5` worker). |
| **Foreign Format Conversion** | **Released `0.2.17` (`f9e918ee`)** ships the deterministic zero-LLM **Mermaid $\rightarrow$ editable Coral transpiler** across all Top 5 families—Flowchart, Sequence, Class, ER, and visual State (`60/60` corpus render pass)—with pre-commit loss review and atomic Undo across Editor, `coral` CLI, and `coral_convert` MCP. PlantUML and DOT open/parse with explicit loss diagnostics. | **No** deterministic PlantUML/DOT-to-editable-Coral writer yet (`mcp.coral028.writer.unavailable`), and Mermaid diagram families outside the Top 5 remain detect/refuse-with-diagnostics. |
| **Canvas Editing UX** | Select, drag to author `@ (x, y)` (in `0.2.15`+, dragging previously unpositioned objects persists coordinates cleanly), Pin/Release position, drag external label offset handles, connect compatible ports (`onConnect`), edit Properties (closed by default), and **Command Palette** (`Ctrl/Cmd+Alt+N` / `Create Edge` / `Reflow Layout`). | **No** docked drag-and-drop shape palette yet (Step 1 pane/chrome/zoom overhaul ships in **`0.2.18`**; Step 2 collapsible notation-scoped stencil palette ships in **`0.2.20`**). **No** canvas drag gestures for edge waypoints on saved `@diagram` Coral source yet (saved routes edit via `route edge` in DSL; canvas bend drag slated for **`0.2.26`**). Full visual editing of recursive UML sequences is separate. |
| **Notations & Standards** | Edition `0.2.14` expands `@diagram architecture`, dedicated cloud `@diagram infrastructure` (`aws`/`azure`/`gcp`/`generic` geometric glyphs + `convert-cloud-icons.mjs`), revived Crow's Foot `@diagram erd`, expanded `@diagram block`, and `parrotfish`/`anemone` styling—on top of `0.2.8` (`flowchart`, `bpmn`, `code`, `aiml`, `data-engineering`, `sketch`, `uml-class`, `uml-sequence`), `0.2.9` `@symbol` / **My Icons**, and 6-family ASCII/MonoTrue. **`0.2.17` candidate** adds Edition `0.2.17` visual hierarchical `@diagram uml-state` (`uml-state@1.1.0`) and Anemone v2 / Parrotfish classic styling. | **Not supported:** multi-zoom relational architecture workspace drill-down like LikeC4/Structurizr (Coral's architecture diagrams are single-document), pre-bundled proprietary AWS/GCP/Azure trademark SVGs (convert locally via `convert-cloud-icons.mjs` + My Icons), legacy Chen ERD (explicitly retired via `coral.erd.chen.retired`), UI wireframes, and **no claim of full external ISO/OMG UML or BPMN conformance**. *(Doc reconciliation for `capabilities.md` & `notations.md` ships in **`0.2.17`**.)* |
| **Exports & Typography** | Verified SVG, PNG, JPEG, HTML (with isolated shadow roots), GraphIR export, and ASCII/MonoTrue character rendering. | **PDF export is postponed by decision** (users print via HTML export stylesheet). Non-Latin graphic label measurement may mis-size and requires visual inspection. |
| **On-Device AI (`coralsmol`) & MCP** | Public npm `@coral-viz/mcp-server` (`coral-mcp`) exposes 7 deterministic stdio tools (`coral_generate` is heuristic, not an LLM). Experimental browser `coralsmol` model (opt-in ~219 MB WebGPU download) proposes `1–4` staged edits via `coral-plan/1`. | `coral-plan/1` is currently editor-private (MCP `coral_apply_plan` slated for **`0.2.22`**). `coralsmol` is **alpha-level**, restricted to **flowcharts with 5 node types**, uses ~`1.2 GB` RAM, and uses the **LFM Open License v1.0** (excludes commercial orgs $\ge\$10\text{M}$ annual revenue; **not** Apache-2.0 and **not** in any npm package). Composer voice input is unsupported. |
| **Platform & Ecosystem** | Chrome desktop (`>= 800x600`, wide `1440x900`); all 6 packages published on public npm supporting Linux x64, Windows x64, macOS arm64 on Node.js `>= 24.19.0`, React `18.3`/`19`, `@xyflow/react` `12`. Standalone `coral` CLI (`bin.coral` on `@coral-viz/render`) ships in **`0.2.17`**. | Mobile browsers unsupported (`R-050`). Edge, Safari, Firefox, and NVDA/VoiceOver screen readers are experimental/untested. **No** VS Code/JetBrains extensions, **no** codebase auto-indexing, and `tree-sitter-coral` requires Python + C/C++ build tools. |

---

## 2. The Broad Diagramming Software Market

### 2.1 Market Size, Growth Trajectory & Macro Tailwinds
Across current industry trackers (Research and Markets, Business Research
Insights, DataIntelo, Premier Market Insights, 2025–2026), the diagramming
landscape spans two concentric rings:
- **Core Diagramming Software Market:** Valued at **$1.1B–$1.8B in 2025–2026**,
  projected to reach **$1.8B–$3.6B+ by 2030** at a steady **10.5%–11.2% CAGR**.
- **Broader Visual Collaboration & Whiteboarding Suite Market** (inclusive of
  Miro, FigJam, Lucid Suite, Microsoft Visio): Valued at **$3.8B–$6.0B+ in
  2025–2026**, scaling at double-digit growth through 2030, with North America
  representing ~38%–40% of global spend.

Three structural shifts are reshaping technical diagramming inside that spend:
1. **Rising System & AI Pipeline Topology Complexity:** Microservices,
   event-driven data meshes, and multi-agent AI/RAG pipelines have multiplied
   the number of architecture, sequence, and data-flow diagrams engineering
   teams must maintain.
2. **Docs-as-Code & Git-Centric Engineering Culture:** RFCs, Architecture
   Decision Records (ADRs), and runbooks have migrated out of Word/SharePoint
   into Git-backed Markdown, VitePress, Astro, Docusaurus, Backstage, and
   Notion—making binary/SaaS-trapped diagrams second-class citizens.
3. **Agentic Coding Workflows (MCP, Claude Code, Cursor):** Developers
   increasingly ask AI coding agents to draft, explain, and update system
   diagrams alongside code changes—exposing how poorly pixel-only canvases and
   brittle legacy DSLs handle machine-generated edits.

### 2.2 Market Segmentation, Real Pricing & Traction

| Segment | Representative Tools | Traction / Market Footprint | Current Pricing & Licensing | Core Strength | Structural Weakness for Engineers |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **1. Enterprise Visual Collaboration Suites** | **Miro**, **Lucidchart** (Lucid Suite), **FigJam** (Figma) | Dominant Fortune 500 footprint; tens of millions of enterprise knowledge workers | **Miro:** $8 Starter / $20 Business / Custom Enterprise (min 30 seats); **Lucidchart:** $9 Indiv / $10 Team / Custom Enterprise; **FigJam:** $5 Collab seat; $16 Pro / $55 Org / $90 Enterprise Full Figma seat | Frictionless multiplayer workshops, sticky-note ideation, SSO/SCIM, Jira/Confluence embeds | **Pixel-pushing labor & SaaS lock-in:** Diagrams live in proprietary clouds, rot immediately after meetings, and penalize growing orgs with per-seat taxes. |
| **2. Lightweight & OSS Visual Canvases** | **Excalidraw** (+ Excalidraw+), **draw.io / diagrams.net**, **Whimsical** | **Excalidraw:** ~136k GitHub stars (late 2026); **draw.io:** 64k+ GitHub stars | **Excalidraw:** MIT core; Plus is $6/yr-mo ($7 monthly); **draw.io:** Apache-2.0 free core; paid Confluence/Jira >10 users; **Whimsical:** ~$10–$20/editor/mo | Instant zero-ceremony drawing; beloved hand-drawn aesthetic (Excalidraw); massive stencil depth & offline desktop app (draw.io) | **Unreviewable Git serialization:** `.drawio` defaults to deflate-compressed XML; `.excalidraw` JSON churns coordinates/nonces on tiny drags; one-way Mermaid import loses text round-tripping. |
| **3. Engineering & AI-Native SaaS Modelers** | **Eraser.io**, **IcePanel** | Strong startup & mid-market architecture mindshare | **Eraser:** Free (3 files, 3 AI credits) $\rightarrow$ **$45/member/mo** annual ($60 monthly) Business; **IcePanel:** Free (1 editor, 100 objects) $\rightarrow$ **$40 Growth / $80 Scale** per editor/mo | **Eraser:** Clean engineering aesthetic, DiagramGPT, Eraserbot Git sync, MCP.; **IcePanel:** Multi-zoom C4 relational model & message overlays. | **Steep paywalls & cloud lock-in:** $480–$960/editor/year seat costs; strict free-tier caps (3 files / 1 editor); proprietary DSL/model databases; cloud AI data-governance friction. |
| **4. Code-as-Diagram Compilers** | **Mermaid**, **D2 (+ TALA)**, **PlantUML**, **LikeC4**, **Structurizr**, **Graphviz** | **Mermaid:** 85k–90k+ stars; **Python `diagrams`:** ~40k+ stars; **D2:** ~25.9k stars; **PlantUML:** 13k+ stars; **LikeC4:** ~6.1k+ stars | Mostly OSS (MIT / MPL-2.0 / Apache-2.0 / GPL-MIT) + SaaS layers (**Mermaid Chart:** $7–$10+/mo; **Structurizr Server:** £300–£2,400/mo) | Text lives in Git PRs; fast initial authoring; zero manual alignment for small graphs; CI renderable | **Layout fragility & loss of spatial control:** Minor edits scramble entire topologies; ugly orthogonal routing; either zero direct canvas editing or split layout snapshot files. |

### 2.3 Five Structural Pain Points Driving Developer Dissatisfaction

1. **Diagram Rot ("Write Once, Abandon Forever"):** Because updating a visual
   diagram in Lucidchart, Miro, or Excalidraw requires finding the original
   workspace link, manually shifting 15 downstream boxes to insert one new
   service, re-routing crossed arrows, and re-exporting a PNG, engineers skip
   updating diagrams during code PRs. Within two quarters, architecture docs
   actively mislead new hires and incident responders.
2. **The Git Diff & Serialization Nightmare:** Teams that check `.drawio` or
   `.excalidraw` files into Git discover that moving one box by 4 pixels
   produces hundreds of lines of opaque XML attribute diffs or volatile JSON
   coordinate/timestamp (`versionNonce`) churn—making pull-request review
   impossible without custom image-diff CI pipelines.
3. **The False Binary Between Auto-Layout Chaos and Pixel-Pushing Drudgery:**
   Developers do *not* want to manually align 40 boxes pixel-by-pixel—nor do
   they want Dagre or Graphviz to flip their entire architecture upside down
   because they added one cache edge. They want **90% automatic layout + 10%
   surgical manual pinning that sticks**.
4. **SaaS Seat-Tax & Cloud Security Friction:** Charging $45–$80/editor/month
   (Eraser, IcePanel) or requiring 30-seat Enterprise contracts for SSO (Miro)
   creates massive procurement friction. Worse, staff engineers in fintech,
   defense, healthcare, and core infrastructure are often barred by InfoSec from
   pasting internal system topologies into cloud-hosted AI SaaS tools.
5. **"AI-Slop" Diagrams That Cannot Be Precisely Maintained:** Generative
   "Prompt-to-Diagram" demos look magical on day one and fail on day two. When
   asked to *"add a dead-letter queue below the payment worker,"* LLMs either
   hallucinate invalid Mermaid tokens, regenerate the entire diagram from
   scratch with completely new node IDs and scrambled positions, or output dense
   visual spaghetti where connectors slice straight through labels and boxes.

---

## 3. Deep Dive: The Code-as-Diagram (Diagrams-as-Code) Market

### 3.1 Comprehensive Ecosystem Map (12 Tools Analyzed)

| Tool | GitHub / Traction | License & Business Model | Primary Positioning | Strengths | Recurring Developer Complaints & Failure Modes |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Mermaid** & **Mermaid Chart** | `85k–90k+` stars; de facto Markdown standard | Core: **MIT**.; Commercial: **Mermaid Chart Inc.** ($7.5M seed from OCV, Sequoia, M12); Free (3 diagrams) $\rightarrow$ **$7–$10+/user/mo** SaaS + Enterprise | Ubiquitous client-side Markdown diagramming + commercial Visual Editor / AI / MCP SaaS | Native rendering in GitHub, GitLab, Notion, Obsidian; zero install in docs; broad chart variety | **Catastrophic Dagre layout degradation >12 nodes**; overlapping edge labels; inability to nudge a node in standard Markdown without hacky invisible links (`~~~`); commercial Visual Editor "manual/whiteboard mode" decouples from portable Markdown coordinates; frequent **LLM syntax hallucinations** across breaking syntax versions. |
| **D2** & **TALA** (Terrastruct) | `~25.9k` stars (`d2lang/d2`); `~304` stars (`terrastruct/TALA`) | **MPL-2.0** (both D2 and TALA!).; *Crucial 2025/2026 shift:* Terrastruct **open-sourced TALA** (formerly ~$240/yr proprietary) in D2 `v0.9.0+`, **shut down paid D2 Studio SaaS**, and moved D2 under Hack Club fiscal sponsorship | Modern declarative text-to-diagram CLI compiler with architecture-grade auto-layout (TALA) | Clean modern typography; TALA produces far better orthogonal architecture layouts than Dagre/DOT and supports `top`/`left` locking | **Stochastic layout jitter:** TALA evaluates multiple random seeds, so minor text edits can still trigger abrupt layout shifts; **D2 Studio shutdown** left no first-party co-primary visual workbench (relying on CLI + VS Code preview); written in Go (heavy WASM bundle in browsers vs native TS/ESM); copyleft **MPL-2.0** license vs Apache-2.0. |
| **PlantUML** | `13k+` stars; massive legacy enterprise footprint | Multi-licensed (**GPL-3.0** default; **MIT**, **Apache-2.0**, **LGPL**, **EPL** variants); free OSS + ad/sponsor ecosystem | Comprehensive text-based UML, sequence, C4-PlantUML, and component compiler | Deepest formal UML/sequence semantics; battle-tested IDE plugins; deterministic sequence charts | **2005-era default aesthetics**; arcane `skinparam` styling tax; requires **Java + Graphviz** binaries in local/CI environments; non-sequence component diagrams suffer severe Graphviz spaghetti requiring `[hidden]` arrow hacks; zero direct canvas manipulation. |
| **Graphviz / DOT** | Foundational UNIX/AT&T graph engine | **EPL-1.0** (Open Source) | Mathematical batch graph layout compiler (`dot`, `neato`, `fdp`) | Scales to thousands of nodes; foundational engine underneath PlantUML & Python `diagrams` | **Zero interactive GUI**; notoriously finicky rank/spline heuristics that stretch diagrams into unreadable ribbons; forces ugly `rank=same` and `style=invis` hacks; dated raw SVG styling. |
| **Structurizr** | `~560+` stars on core DSL repo; wide Docker (`Lite`) enterprise use | Dual model: OSS DSL/Lite + Commercial On-Prem/Cloud Server (**~£300–£2,400/mo** by user tier) | Reference **C4 Model** (System $\rightarrow$ Container $\rightarrow$ Component $\rightarrow$ Code) workspace tool by Simon Brown | Enforces model reuse (define system once, project multiple C4 views); strong enterprise architecture rigor | **Strictly locked to C4 hierarchy** (useless for general flowcharts, BPMN, AI/ML pipelines, ERDs); awkward manual layout persistence stored in separate workspace JSON blobs that easily drift from `.dsl` files; commercial server paywall for multi-workspace teams. |
| **LikeC4** | `~6.1k+` stars; fastest-growing C4 alternative | **100% MIT Open Source** (no paid gates) | Reactive Architecture-as-Code DSL with interactive web views, VS Code live extension, React embeds, and MCP server | Polished modern interactive UI; drill-down zoom views; first-class VS Code + Vite + React DX; manual layout saved to `.likec4/<view>.likec4.snap` | **Domain-locked to hierarchical C4-style system models**—not a general multi-notation diagramming workbench (no BPMN, UML Class/Sequence fragments, general flowcharts, or document-local custom SVG port geometry); coordinates live in sidecar `.snap` files rather than unified inline `@ (x, y)` / `constraint` / `arrange` spatial prose. |
| **Kroki** | Popular polyglot rendering gateway (`yuzutech/kroki`) | **MIT / MPL-2.0**; free OSS + self-hosted Docker | Unified HTTP API rendering 20+ text diagram languages (`Mermaid`, `PlantUML`, `D2`, `Pikchr`, `DOT`, etc.) | Single integration endpoint for docs platforms (GitLab, Obsidian, Asciidoctor) | **Pure stateless batch renderer:** Fixes *none* of the underlying layout, routing, or editing flaws of its 20+ guest languages; sending proprietary diagrams to public `kroki.io` raises InfoSec concerns, forcing multi-container Docker self-hosting. |
| **Python `diagrams`** (`mingrammer`) | `~40k+` stars | **Apache-2.0** | Python library scripting cloud architecture diagrams with official AWS/GCP/Azure/K8s icons | Beloved by cloud/DevOps engineers who already write Python; rich vendor icon library | **Static batch script, not an editor:** Requires Python + Graphviz host binaries; zero interactive canvas; Graphviz layout breaks down on dense bi-directional microservice meshes; cannot round-trip visual tweaks back into Python code. |
| **Pikchr** | Core C in SQLite Fossil + JS/WASM ports | **0BSD** (Zero-Clause BSD / Public Domain heritage) | PIC-inspired relative-positioning markup for Markdown technical docs (by SQLite creator D. Richard Hipp) | Deterministic, dependency-free C/WASM engine; expressive relative prose (`box "API"; arrow; cylinder "DB"`) | **No automatic graph layout or obstacle router:** Every direction, distance, and bend must be programmed manually in PIC math; painful to refactor dense topologies; zero visual canvas manipulation. |
| **Pintora** | Niche TS/JS library (`hikerpig/pintora`) | **MIT** | Extensible browser/Node text-to-diagram renderer inspired by Mermaid & PlantUML | Clean JS-native Sequence, ERD, Component, and Mindmap rendering without Java; Obsidian/VS Code plugins | Small ecosystem momentum; pure one-way auto-layout with **no manual coordinate pinning**, **no bidirectional canvas**, and limited layout robustness on large graphs. |
| **Eraser DSL** | Proprietary SaaS engine inside `eraser.io` | **Proprietary closed-source SaaS** ($0 for 3 files $\rightarrow$ $45–$60/user/mo) | Opinionated fast DSL for cloud architecture, sequence, flowcharts & ERDs paired with DiagramGPT + Canvas | Clean out-of-the-box visual polish; tight AI prompt + codebase sync + MCP workflow | **100% vendor lock-in:** Closed specification, proprietary cloud runtime, aggressive 3-file free limit, and $540–$720/year per-seat cost; if you leave Eraser, your DSL files have no open-source compiler or embeddable SDK. |
| **Typst (`CeTZ` / `Fletcher`) & LaTeX `TikZ`** | Academic & technical publishing standard | Open Source (**Apache-2.0 / MIT / LPPL**) | Turing-complete programmatic vector graphics & arrow/commutative diagram packages inside document typesetters | Publication-perfect typography & math; blazing-fast Rust live preview in Typst (`CeTZ`/`Fletcher`) vs slow TeX macros (`TikZ`) | **"The Coordinate Programming Tax":** Zero direct-manipulation GUI; complex routing requires manual coordinate math or dropping from `Fletcher` down into raw `CeTZ` primitives; built for PDF papers, not interactive web apps, React embeds, or MCP agent workflows. |

### 3.2 The Seven Visceral Frustrations Developers Complain About Most

Across Hacker News, Reddit (`r/programming`, `r/softwarearchitecture`), and
GitHub issue trackers, developer frustration with existing Code-as-Diagram tools
crystallizes into seven specific failure patterns:

1. **The "One-Edge Explosion" (Uncontrollable Auto-Layout):** You spend 40
   minutes coaxing a 20-node Mermaid or Graphviz diagram into a readable
   left-to-right mental model. You add *one* audit-log arrow from Service A to
   Service D, and the Sugiyama/Dagre ranker swaps two subgraphs, flips vertical
   ordering, and ruins the visual story you built for your design review.
2. **Inability to Nudge a Box Without Abandoning Text-as-Source-of-Truth:**
   Sometimes a human simply knows that `Auth Service` belongs at the top-left
   and `Postgres` belongs at the bottom-right. In Mermaid, PlantUML, and
   Graphviz, you cannot drag a node 40px right and have that intent cleanly
   recorded in the text DSL. Exporting to Excalidraw or Figma severs the link to
   the DSL permanently.
3. **Connector Spaghetti, Node Penetration & Overlapping Labels:** Auto-routers
   routinely draw diagonal or orthogonal lines straight through adjacent boxes,
   stack parallel edge labels on top of each other, or balloon icon stencils to
   absurd dimensions when captions exceed 30 characters—silently shipping broken
   graphics instead of detecting collisions and retrying or warning.
4. **Blind Pull-Request Diffs:** Text DSLs make *input* diffs readable (`+ api
   -> cache`), but because auto-layout engines are globally unstable (or seeded
   stochastically like TALA), reviewers cannot tell from a 1-line Git diff
   whether the rendered diagram stayed clean or turned into spaghetti.
5. **Visual Embarrassment in Executive / Principal Reviews:** Default PlantUML
   looks like 2005 Java enterpriseware; default Graphviz looks like a 1998 Bell
   Labs paper; default Mermaid boxes look generic and cramped compared to
   Excalidraw, Whimsical, or Eraser. Senior engineers redraw their text diagrams
   in Figma or Excalidraw right before an important architecture review so they
   don't look sloppy.
6. **LLM Syntax Hallucinations & Destructive Full-File Rewrites:** LLMs
   routinely mix Mermaid `flowchart` vs legacy `graph` rules, fail to escape
   parentheses/quotes inside brackets (`A[Order (Async)]` crashes Mermaid),
   invent fake PlantUML `skinparam` keys, and—worst of all—**rewrite the entire
   150-line file** when asked for a 2-node edit, silently dropping comments,
   styling, or unrelated edges.
7. **Commercial Bait-and-Switch or Cloud SaaS Lock-In:** Developers felt burned
   by commercial SaaS gating (e.g., Mermaid Chart's 3-diagram free limit on its
   Visual Editor; Eraser's 3-file paywall at $45/mo; Structurizr's commercial
   server tiers; Terrastruct's historical $240/yr TALA lock-in before its
   eventual open-sourcing and D2 Studio shutdown). Engineers strongly prefer
   permissive **Apache-2.0 / MIT** local-first tools whose core grammar and
   layout engine can never be rug-pulled.

---

## 4. Where Coral Fits: Competitive Matrix & Category Whitespace

### 4.1 The Structural Positioning Map

```mermaid
flowchart TD
    subgraph Q1["Pure Auto-Layout Compilers (Text-Only, Brittle Spatial Control)"]
        M["Mermaid OSS (MIT)<br/>Ubiquitous Markdown, brittle Dagre layout"]
        P["PlantUML / Graphviz<br/>Deep legacy notations, Java/DOT friction"]
        D2["D2 + TALA (MPL-2.0)<br/>Great auto-layout, stochastic jitter, D2 Studio shut down"]
    end

    subgraph Q2["CORAL'S WHITESPACE WEDGE (Co-Primary Text + Canvas, Deterministic, OSS)"]
        CORAL["CORAL 0.2.x (Apache-2.0)<br/>• Co-primary DSL + React Flow Canvas<br/>• @ (x, y) / pinned / constraints survive Reflow<br/>• Verified obstacle routing + explicit refusal<br/>• Preservation-first AI plans + 7-tool MCP<br/>• 10 notations + local SVG @symbol + ASCII"]
    end

    subgraph Q3["Domain-Locked or Closed Hybrid SaaS"]
        LC4["LikeC4 (MIT)<br/>Great UX + MCP + .snap layout, but C4-only"]
        ER["Eraser.io ($45-$60/mo)<br/>AI + DSL + Canvas, but closed SaaS & 3-file cap"]
        MC["Mermaid Chart SaaS ($7-$10+/mo)<br/>Hosted Visual Editor, SaaS workspace lock-in"]
    end

    subgraph Q4["Pure Visual Canvases (Spatial Freedom, Broken Git Diffs)"]
        EX["Excalidraw (MIT / $6 Plus)<br/>Beloved sketch canvas, noisy JSON, 1-way Mermaid"]
        DR["draw.io / diagrams.net (Apache-2.0)<br/>Rich stencils & offline, unreadable XML diffs"]
        MI["Miro / Lucidchart / FigJam ($8-$90/mo)<br/>Multiplayer whiteboards, severe diagram rot"]
    end

    Q1 -->|"Developers demand spatial pinning & visual editing"| Q2
    Q4 -->|"Developers demand clean Git diffs & deterministic AI/MCP"| Q2
    Q3 -->|"Developers demand multi-notation Apache-2.0 local ownership"| Q2
```

### 4.2 Head-to-Head Capability Matrix Across the Key Contenders

| Capability Dimension | **Coral (`0.2.9`/`0.2.10`)** | **Mermaid (OSS + Chart SaaS)** | **D2 + TALA (`v0.9+`)** | **LikeC4** | **Excalidraw** | **draw.io** | **Eraser.io** |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Core License** | **Apache-2.0** (core & 6 npm pkgs) | MIT (core) / Proprietary SaaS | MPL-2.0 (Go) | MIT (TS) | MIT (core) / SaaS | Apache-2.0 | Proprietary SaaS |
| **Zero-Account Local-First Web Workbench** | **Yes** (browser/file local, zero telemetry) | Live editor (OSS); Visual Editor gated in SaaS | Playground only (D2 Studio shut down) | Playground / local VS Code | **Yes** (OSS web) | **Yes** (web & desktop) | **No** (account + 3-file free cap) |
| **Co-Primary Bidirectional Text + Canvas** | **Yes** (single `@diagram` source of truth) | **Partial** (paid/SaaS Visual Editor; whiteboard mode splits) | **No** (text CLI/VS Code preview; manual `top`/`left` in text) | **Yes** (via VS Code / Studio `.likec4.snap` files) | **No** (1-way Mermaid $\rightarrow$ JSON canvas) | **No** (XML/CSV import, canvas master) | **Partial** (DSL + canvas in closed cloud) |
| **Inline DSL Spatial Pinning & Constraints** | **Yes** (`@ (x, y)`, `pinned`, `constraint`, `arrange`, `route edge`) | **No** (portable Markdown has no pinning) | **Partial** (`top`/`left` coords; no relational constraints) | **Sidecar** (`.likec4.snap` snapshot files) | N/A (all raw JSON coords) | N/A (all raw XML coords) | **No** (auto-layout DSL + separate canvas) |
| **Manual Tweaks Survive Auto-Reflow** | **Yes** (deterministic ELK + pin/constraint preservation) | **No** | **Partial** (hybrid TALA, but unpinned nodes shift stochastically) | **Yes** (in snapshot views) | **No** (re-importing Mermaid overwrites) | **No** | **Limited** |
| **Obstacle-Verified Routing & Refusal Diagnostics** | **Yes** (`0.2.10` retries, contour exits, named penetration errors) | **No** (silent overlaps & label collisions) | Good TALA routing, no formal conformance/refusal contract | Good interactive C4 routing | Manual / basic elbow arrows | Manual / basic orthogonal | Proprietary auto-layout |
| **Notation Breadth** | **10 visual notations** + custom SVG `@symbol` + 6 ASCII families | Broad charts (Flow, Seq, Class, Gantt, State, etc.) | General boxes, SQL tables, UML Class, Sequence | **C4 / Architecture only** | Freeform shapes & community libraries | Massive (UML, BPMN, AWS, electrical) | Cloud Arch, Seq, ERD, Flowchart |
| **Preservation-First AI Edits + Deterministic MCP** | **Yes** (`coral-plan/1` byte-preserving diff + 7-tool stdio `coral-mcp`) | `mermaid-mcp` validates/renders; LLMs rewrite whole blocks | Text generation via LLM + TALA | Built-in read/query MCP server | Excalidraw MCP / 1-way text-to-diagram | `drawio-mcp` (Mermaid/XML generation) | Cloud DiagramGPT + MCP ($45/mo scale) |
| **Clean, Human-Reviewable Git Diffs** | **Yes** (byte-preserving `.coral` text) | **Yes** (`.mmd` / `.md`) | **Yes** (`.d2`) | **Yes** (`.c4` + `.snap`) | **No** (noisy `.excalidraw` JSON) | **No** (compressed `.drawio` XML) | Git sync pushes rendered assets/DSL |

### 4.3 Answering the Skeptic: *"Why Not Just Use Mermaid + Excalidraw?"*
Every Early Adopter will ask this exact question in the first 30 seconds.
Coral's honest, high-conviction answer is:
- **Mermaid breaks the moment topology gets real** (~15+ nodes), giving you zero
  way to pin two anchor nodes, align a row, or stop an arrow from cutting
  through a caption without abandoning Markdown.
- **Excalidraw breaks the moment the system changes**, because
  Mermaid-to-Excalidraw is a **one-way trapdoor**: once you drag shapes in
  Excalidraw, your text source is dead, your Git diffs become 800-line JSON
  noise, and AI coding agents can no longer safely diff or validate your
  architecture.
- **Coral eliminates the trapdoor:** Keep a clean, 25-line `.coral` text file in
  Git; drag the three nodes you care about onto exact `@ (x, y) pinned`
  coordinates; let deterministic ELK + obstacle-verified orthogonal routing
  handle the other twenty nodes; and let Claude Code or Cursor update it via
  `coral-mcp` without scrambling your layout or uploading your architecture to a
  $45/seat SaaS cloud.

*(Where Coral must stay humble in that answer: If you just need a 5-node
flowchart rendered natively inside a GitHub `README.md` with zero build step,
keep using Mermaid. If you want freehand Sharpie brainstorming on an iPad, keep
using Excalidraw. Coral is for **living technical diagrams that must survive
iteration**.)*

---

## 5. *Crossing the Chasm* Analysis for Coral (`0.2.x` Stage)

### 5.1 Placing Coral on Geoffrey Moore's Technology Adoption Lifecycle

```mermaid
flowchart LR
    I["1. Innovators (2.5%)<br/>Technology Enthusiasts<br/>DSL/MCP/Local-First Builders"] --> EA["2. Early Adopters (13.5%)<br/>Visionaries<br/>Staff Engs, Architects, AI-RFC Leads"]
    EA -.->|"THE CHASM<br/>(Fatal if crossed without a<br/>Whole Product beachhead)"| EM["3. Early Majority (34%)<br/>Pragmatists<br/>Risk-averse Org Standardizers"]
    EM --> LM["4. Late Majority (34%)<br/>Conservatives<br/>Enterprise IT Suite Buyers"]
    LM --> L["5. Laggards (16%)<br/>Skeptics"]

    style I fill:#f7e7e2,stroke:#9e3728,stroke-width:2px,color:#1c2530
    style EA fill:#f7e7e2,stroke:#9e3728,stroke-width:2px,color:#1c2530
    style EM fill:#f4f6f8,stroke:#9ca8b5,stroke-dasharray: 5 5,color:#5b6877
    style LM fill:#f4f6f8,stroke:#cdd5dd,color:#5b6877
    style L fill:#f4f6f8,stroke:#cdd5dd,color:#5b6877
```

At `0.2.9`/`0.2.10`, Coral sits squarely at the **entry of the Early
Market**—transitioning from pure specification/architecture validation into
**Innovators (Technology Enthusiasts)** and the first wave of **Early Adopters
(Visionaries)**.

### 5.2 Why Chasing the Early Majority ("Premature Enterprise") Would Kill Coral Right Now

In open-source developer tools, **Premature Enterprise** is the #1 strategic
killer. Early Majority Pragmatists do *not* buy architectural elegance or
local-first principles; per Geoffrey Moore, they buy **risk reduction,
industry-standard defaults, and a complete "Whole Product"** ("Does GitHub
render `.coral` natively like Mermaid? Does Confluence embed it with SSO? Do 50
other Fortune 500 companies standardize on it? Can our PMs co-edit with live
cursors and export PDFs?").

If Coral chases Early Majority / Enterprise buyers today, four fatal failure
modes trigger simultaneously:
1. **Roadmap Starvation of the Core Wedge:** Building multi-tenant cloud
   accounts, RBAC, SSO/SCIM, SOC2, real-time multiplayer CRDTs, and Confluence
   plugins would consume 12–18 months of engineering while leaving high-leverage
   early-market unlocks (like general deterministic Mermaid flowchart
   $\rightarrow$ Coral conversion or frictionless `npx` package Ergonomics)
   unfinished.
2. **Diluting the Sharpest Differentiator into a Mediocre Miro Clone:**
   Enterprise RFPs pull diagramming tools toward lowest-common-denominator
   whiteboard bloat—destroying the quiet, deterministic, text-first technical
   workbench defined in
   [coral-visual-system.md](../../../dev/designs/coral-visual-system.md#L10-L18).
3. **Licensing & Compliance Friction Prematurely Exposed:** For example, Coral's
   experimental `coralsmol` browser model uses Liquid AI's **LFM Open License
   v1.0**, which prohibits commercial use by organizations with
   $\ge\$10\text{M}$ annual revenue
   ([on-device-editing-model.md](../../../docs/use/explain/on-device-editing-model.md#L121-L128)).
   Pitching built-in AI to enterprise procurement right now creates an instant
   legal roadblock—whereas Innovators and indie/startup Early Adopters either
   applaud the on-device WebGPU experiment or pair Apache-2.0 `coral-mcp` with
   their existing frontier LLM setups!
4. **Zero Bottom-Up Champion Base:** In DevTools, you *only* cross the Chasm
   later when Staff Engineers and Architects (Early Adopters) sneak your
   open-source tool into real RFCs, embed your SVGs/HTML into internal portals,
   and carry it from company to company as an undeniable craft advantage.

---

### 5.3 Deep Profile 1: Coral's Innovators (Technology Enthusiasts)

Innovators are the **gatekeepers of technical credibility**. They represent
~2.5% of the market, produce disproportionate signal on Hacker News, Lobste.rs,
GitHub, and Bluesky/X, and audit the repo before reading a single marketing
headline.

#### A. Who They Are (4 Concrete Archetypes)
1. **AI-Agent & MCP Infrastructure Builders:** Engineers wiring custom MCP
   servers into Claude Code, Cursor, Windsurf, Zed, or custom coding agents;
   active in `r/ClaudeAI`, `r/LocalLLaMA`, MCP registries, and agentic coding
   Discords. They are actively frustrated watching LLMs fail at Mermaid bracket
   escaping and want a **typed, deterministic diagram compiler/validator tool
   loop**.
2. **DSL, Compiler & Formal-Grammar Tinkerers:** Systems/language engineers who
   appreciate EBNF grammars (`grammar-028.ebnf`), Tree-sitter bindings
   (`tree-sitter-coral`), GraphIR schema provenance, fixed-point text
   measurement, and constraint solvers. They read `SPEC.md` and `CHANGELOG.md`
   for pleasure and frequent Lobste.rs and Hacker News.
3. **Local-First & Plaintext Tooling Purists:** Advocates of Ink & Switch-style
   local-first software, Obsidian/Neovim/CLI workflows, and terminal-native
   rendering who light up at zero-telemetry browser ownership and **MonoTrue /
   6-family ASCII character rendering**.
4. **Docs-as-Code & Web Framework Embedders:** Maintainers and power users of
   Astro, VitePress, Docusaurus, MDX, and React Flow (`@xyflow/react`) looking
   for a DOM-free SVG/HTML renderer (`@coral-viz/render`), shadow-DOM web
   component (`@coral-viz/browser`), or embeddable React editor
   (`@coral-viz/viz`) under clean Apache-2.0 terms.

#### B. What Innovators Actually Want
- **Core Jobs-to-Be-Done:**
  - *Give my coding agent a deterministic graph + layout + SVG/conformance
    oracle (`coral-mcp`) so AI-generated architecture diagrams never fail to
    parse or draw lines through nodes.*
  - *Inspect and hack on a clean, formally specified diagram language where
    source bytes, comments, and coordinates round-trip deterministically without
    black-box cloud magic.*
  - *Embed interactive or shadow-isolated static diagrams into my React app or
    static technical blog without pulling in a 50 MB Go WASM binary or
    Java/Graphviz container.*
- **The `<60-Second` "Aha!" Moments:**
  1. Opening `coreyt.github.io/coral/` with **zero login modal**, dragging one
     node on the canvas, watching `@ (x, y)` appear cleanly on that exact line
     in the left-hand DSL pane while comments and formatting stay untouched, and
     hitting **Reflow Layout** to watch unpinned nodes flow cleanly around the
     pinned anchor.
  2. Reading [SPEC.md](../../../packages/language/SPEC.md) or
     [CHANGELOG.md](../../../CHANGELOG.md) and seeing exact SHA-256 schema
     provenance, explicit `layout.route.retried` /
     `Connector "e1" (a -> b) passes through node "c"` diagnostics, and
     `coral-plan/1` byte-preserving edit semantics.
  3. Calling `coral_validate` + `coral_check_conformance` + `coral_render` from
     an MCP client and getting verified, obstacle-routed SVG output on the first
     tool call.
- **Technical Proof They Demand Before Evangelizing:**
  - Published EBNF grammar + diagnostic catalog (`spec/grammar-028.ebnf`,
    `spec/diagnostics.json`).
  - Reproducible layout/routing corpus numbers (e.g., cold/warm ELK budgets at
    100/500/2000 nodes; `npm run test:route-robustness`; `80%` statement/line
    coverage floors).
  - Brutal, itemized honesty about what is *not* finished yet (like
    [capabilities.md](../../../docs/use/reference/capabilities.md) and
    [on-device-editing-model.md](../../../docs/use/explain/on-device-editing-model.md)).

#### C. How to Avoid Failure with Innovators
- **Failure Mode 1 — AI Vaporware & Marketing Superlatives:** Using words like
  *"revolutionary AI-powered diagramming magic"* will get Coral shredded on
  Hacker News/Lobste.rs in minutes. Lead with **determinism, byte preservation,
  explicit refusal diagnostics, and EBNF rigor**; frame AI/MCP strictly as
  bounded operations compiled and verified by Coral.
- **Failure Mode 2 — Stale Install Docs & CLI Ergonomics:** Although all 6
  packages are now published on public npm (`0.2.15`),
  `docs/embed/reference/mcp-server.md` on `origin/main` still shows manual
  `.tgz` archive installs and `docs/use/reference/capabilities.md` still marks
  `notation-erd` disabled—and CLI/Makefile users still lacked a standalone
  `coral render` binary. Shipping the reconciled docs and thin CLI in
  **`0.2.17`** (folded from draft `0.2.16`) eliminates Minute-1 Innovator
  friction.
- **Failure Mode 3 — Hiding License Nuances:** Never say *"100% Apache-2.0
  including built-in local AI."* Always keep the bright line clear: Coral's
  workbench and all 6 packages are **Apache-2.0**, while the optional,
  browser-only `coralsmol` download uses **LFM Open License v1.0**. Innovators
  *respect* that precision deeply when stated upfront, and *punish* it if
  discovered in fine print.
- **Failure Mode 4 — Silent Fallbacks:** Never change Coral's philosophy of
  refusing unverified exports/conversions. Innovators love tools that fail
  loudly with a stable error code (`mcp.coral028.import.unsupported`) instead of
  silently corrupting their graph.

---

### 5.4 Deep Profile 2: Coral's Early Adopters (Visionaries)

Unlike Innovators—who appreciate the engine for its own sake—**Early Adopters
(Visionaries)** adopt a `0.2.x` tool to win a **10x step-function advantage in
an urgent, visible engineering workflow**. They tolerate missing enterprise
checkboxes (SSO, PDF export, mobile support) *only* if the core workflow makes
their technical communication faster, sharper, and immune to diagram rot.

#### A. Who They Are (4 Concrete Archetypes)
1. **Staff / Principal Engineers Authoring High-Stakes RFCs & ADRs:** Senior ICs
   at 30–500 person engineering orgs writing 4–10 system design proposals per
   quarter in Markdown/Git. They hate spending Friday afternoon untangling
   Mermaid arrows or pushing pixels in Excalidraw only to watch the diagram go
   stale the week implementation starts.
2. **Pragmatic Solutions, Data & AI Platform Architects:** Architects designing
   microservice topologies, event-driven BPMN workflows, data-engineering
   pipelines (`source -> transform -> quality -> warehouse`), and multi-agent
   RAG/LLM systems (`dataset -> model -> retrieval -> guardrails`). They are
   actively shopping for an alternative to $45–$80/seat SaaS tools (Eraser,
   IcePanel) that doesn't trap client/company IP in a vendor cloud.
3. **AI-Augmented Engineering Leads (Claude Code / Cursor Power Teams):** Tech
   leads standardizing how their team uses coding agents to keep architecture
   docs and sequence diagrams synchronized with pull requests—burned by
   LLM-generated Mermaid blocks that fail to render or wipe out manual
   formatting.
4. **DevRel Engineers, Technical Writers & Internal Developer Portal (IDP)
   Owners:** Engineers running engineering blogs, SDK docs, or
   Backstage/VitePress portals who want crisp, consistent light/dark diagrams
   (with isolated shadow-root HTML/SVG exports and custom brand/platform SVG
   icons via **My Icons**) backed by version-controlled `.coral` source files.

#### B. What Early Adopters Actually Want
- **Core Jobs-to-Be-Done:**
  - *Draft a 15–40 node architecture, sequence, AI/ML, or data-pipeline diagram
    in 5 minutes, pin the 4 nodes that anchor my narrative, and drop a crisp
    SVG/PNG/HTML export into my RFC or slide deck without visual embarrassment.*
  - *Come back two weeks later when the design changes, edit 3 lines in Git (or
    ask Claude via MCP to add a service), hit Reflow, and get an updated diagram
    in 20 seconds without redoing my layout.*
  - *Import our custom internal platform / cloud SVG icons once (**My Icons** /
    `@symbol`) so our diagrams actually match our stack while staying
    self-contained in one `.coral` file.*
- **The `<5-Minute` "Aha!" Moments:**
  1. Opening a real domain example from the **shared example catalog** (e.g.,
     Architecture, AI/ML pipeline, Data Engineering, or custom `@symbol`
     gateway), switching between `lowfi` and `hifi` / Light and Dark themes,
     dragging two key services into place, pinning them, adding a node in the
     DSL, and seeing **zero layout explosion** on Reflow.
  2. Importing a custom SVG icon into **My Icons**, placing it into an
     `@coralVersion "0.2.9"` document with typed ports, and seeing clean
     orthogonal connectors route neatly around its caption instead of slicing
     through the icon (`0.2.10` `captionedStencilFrame029` fix!).
  3. Reviewing an AI/agent edit in the staged **Review the proposed change**
     view—seeing exact line-by-line operations, `"kept in place"` guarantees on
     existing canvas nodes, and 1-step Undo.
- **Proof They Demand Before Adopting on a Real Project:**
  - Side-by-side visual proof (*"Same 20-node architecture after adding 2 edges:
    Mermaid's scrambled Dagre output vs. Coral's pinned-anchor Reflow"*).
  - Clean export fidelity into GitHub Markdown (via committed `.coral` +
    exported `.svg`/`.png`), Notion, Google Docs/Slides, and VitePress/Astro.
  - Confidence that their `.coral` files won't break on minor upgrades (`0.2.8`
    compatibility baseline and explicit `@coralVersion` edition pinning).

#### C. How to Avoid Failure with Early Adopters (Critical Chasm-Precursor Risks)

> [!CAUTION]
> **The 5 Highest-Probability Early Adopter Bounce Triggers in Coral `0.2.15`:**
> Every downstream landing page, tutorial, and onboarding flow must engineer
> around these five friction points *before* pouring traffic into the top of the
> funnel.

1. **Trigger 1 — The "Paste My Existing Mermaid Flowchart" Cliff *(Addressed in
   `0.2.17` Candidate)*:**
   - *The Trap:* In `0.2.15`, only bounded **Mermaid Sequence $\rightarrow$
     editable Coral source** was shipped; other Mermaid files refused conversion
     (`mcp.coral028.writer.unavailable`).
   - *How to Avoid Failure:* Ship **`0.2.17`**'s deterministic zero-LLM
     Mermaid-to-Coral transpiler (Flowchart, Sequence, Class, ER, and visual
     State; `60/60` corpus render pass) before amplifying traffic, and state
     honestly that non-top-5 Mermaid diagram families, PlantUML, and DOT remain
     preview/diagnostic-only.
2. **Trigger 2 — The "Where Is the Shape Toolbar?" First-Session Freeze:**
   - *The Trap:* Visionaries conditioned by Excalidraw, Lucidchart, and draw.io
     look to the left edge of the canvas for a drag-and-drop shape palette.
     Coral intentionally omits a shape palette in favor of DSL authoring and
     **Command Palette (`Ctrl/Cmd+Alt+N` / Create Node)**. Without immediate
     visual onboarding cues, first-time visual thinkers assume the canvas is
     read-only!
   - *How to Avoid Failure:* Lead every demo GIF, landing page hero, and Welcome
     flow with the exact 3-beat rhythm (`0.2.18`): **(1) Open a pre-pinned
     domain example $\rightarrow$ (2) Type 1 line in DSL *or* hit
     `Ctrl/Cmd+Alt+N` $\rightarrow$ (3) Drag & Pin on canvas + Reflow.**
3. **Trigger 3 — Canvas Waypoint Gesture Expectation on Saved `.coral` Source:**
   - *The Trap:* An architect opens a `.coral` file, tries to drag an orthogonal
     connector elbow with the mouse, and discovers waypoint drag gestures only
     work on GraphIR interchange documents while saved `@diagram` routes are
     authored via `route edge` in the DSL (canvas bend serialization is slated
     for `0.2.24`, pulled forward from `0.2.26`).
   - *How to Avoid Failure:* Never claim *"drag any connector bend directly on
     the canvas"* for `.coral` files before `0.2.24`; showcase how `0.2.14`'s
     batch obstacle-aware router (`96.91/100`, `0` hard defects across 12
     competitor benchmarks) gets routes clean by dragging/pinning *nodes*, with
     `route edge` blocks available in DSL for surgical overrides.
4. **Trigger 4 — Cloud Vendor Trademark Icon Friction & Stale Docs
   (`capabilities.md`):**
   - *The Trap:* `0.2.14` shipped expanded `@diagram architecture`, dedicated
     `@diagram infrastructure` (AWS/Azure/GCP/generic geometric glyphs +
     `scripts/convert-cloud-icons.mjs`), and revived Crow's Foot
     `@diagram erd`—yet `0.2.15` docs on `origin/main` carried stale `0.2.8`
     claims, and architects wanting trademark cloud icons still have to run a
     CLI script instead of clicking a starter pack in **My Icons**.
   - *How to Avoid Failure:* Publish `0.2.17`'s reconciled `capabilities.md` &
     `notations.md`, ship 1-click starter icon bundles in **My Icons**
     (`0.2.18`), and clearly differentiate Coral's single-document
     `@diagram architecture` from LikeC4's multi-zoom relational workspace
     model.
5. **Trigger 5 — Visual Polish & Desktop-Chrome / Mobile-Commute Drop-off:**
   - *The Trap:* `0.2.14`'s `parrotfish` (`anemone`) presentation style,
     `0.2.17`'s Anemone v2 / Parrotfish classic upgrade, and the `96.91/100`
     routing benchmark solved prior stencil/routing embarrassment, but desktop
     Chrome-only support still taxes Firefox/Safari engineers (`35–45%` on
     HN/`lobste.rs`) and mobile-commute clickers (`45%+`).
   - *How to Avoid Failure:* Showcase `0.2.17` `hifi` + Anemone v2 benchmark
     renders prominently on the landing page, keep `<800px` mobile read-only
     SVG/DSL inspection rock-solid, and certify desktop Firefox/Safari in Group
     3 (`0.2.26+`).

---

## 6. Strategic Guardrails, "Red Lines" & ORB Channel Handoff

### 6.1 Non-Negotiable Messaging & Product Guardrails

| Guardrail Rule | What Downstream Agents & GTM **MUST DO** | Red Line (**NEVER DO**) |
| :--- | :--- | :--- |
| **1. Lead With the Hybrid Survival Loop** | Anchor headlines in the exact developer pain: *"Text-first diagrams where manual positions survive auto-layout and AI edits."* | Never position Coral as a generic *"all-in-one visual workspace for teams"* (Miro/Lucid territory) or *"pure prompt-to-diagram AI generator."* |
| **2. Weaponize Radical Honesty** | Publish explicit `Coral vs. Mermaid`, `Coral vs. D2`, and `Coral vs. Excalidraw` guides that tell developers *when NOT to use Coral* (e.g., 4-node GitHub README snippet $\rightarrow$ Mermaid; iPad freehand sketch $\rightarrow$ Excalidraw; strict C4 catalog $\rightarrow$ LikeC4). | Never imply full Mermaid flowchart import parity, full ISO UML/BPMN conformance, native PDF export, or real-time multiplayer before they ship. |
| **3. Separate `coral-mcp` from `coralsmol`** | Lead AI messaging with **Apache-2.0 `@coral-viz/mcp-server` + preservation-first `coral-plan/1` architecture** (works with Claude Code/Cursor on all supported notations). Present `coralsmol` strictly as an opt-in, local-WebGPU flowchart lab experiment (with its LFM v1.0 license clearly noted). | Never market `coralsmol` as a general-purpose diagram copilot or blur its LFM Open License v1.0 (`<$10M` commercial cap) with Coral's Apache-2.0 core. |
| **4. Enforce BJ Fogg (`B = MAP`) Zero-Friction Entry** | Every external link must drop engineers into an **already-loaded, non-trivial interactive diagram** in `coreyt.github.io/coral/` (no signup, no blank page) where dragging 1 node + clicking **Reflow** proves the thesis in `<15 seconds`. | Never gate the playground, examples, or SVG/PNG exports behind an email wall, waitlist, or GitHub OAuth prompt. |
| **5. Reject Premature Enterprise Scope** | Keep GTM 100% self-serve, artifact-led, and developer-to-developer across `0.2.x`–`0.3.0`. | No enterprise "Book a Demo" CTAs, no outbound SDR persona copy, no LinkedIn C-suite fluff, and no roadmap diversion into SSO/RBAC/multiplayer before winning the Staff-Engineer RFC & MCP beachhead. |

### 6.2 High-Signal ORB Channel Matrix for Stage 2 & Stage 3 Agents

Every channel below satisfies the `downstream-marketing-context` five-part
quality gate (**Target Segment**, **Exact Hook / Artifact**, **Why It Works**,
**Landing Page Message Match**, **Failure Mode to Avoid**):

| ORB Tier & Channel | Target Segment | Exact Hook / Deliverable Artifact | Why It Works Psychologically | Landing Page / Destination Message Match | Failure Mode to Avoid |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **OWNED:** Interactive Deep-Linked Example Workbench (`coreyt.github.io/coral/examples/`) | **Early Adopters** (Staff Engs, AI/Data Architects) & **Innovators** | Interactive "Pinned Reflow Challenge": a 22-node Architecture or AI/ML RAG pipeline pre-loaded with 3 pinned anchors where users add 1 edge and hit **Reflow**. | Maximizes **Ability** (`B = MAP`): zero signup, zero blank-canvas paralysis, instant proof of layout survival in `<15s`. | Deep-link directly into the live editor pre-loaded with that exact example + a dismissible 3-step micro-callout (`Edit DSL` $\rightarrow$ `Drag & Pin` $\rightarrow$ `Reflow`). | Dropping cold visitors onto an empty `@diagram` screen with no visible shape toolbar (`Ctrl+Alt+N` hidden). |
| **OWNED:** Engineering Deep-Dive Essays & Honest Comparison Pages (`/docs/` + Blog) | **Innovators** (Compiler/Layout/AI engineers) & **Early Adopters** | 3 flagship essays:; 1. *Why Auto-Layout Engines Destroy Mental Models (And How Coral Separates Authored vs. Computed Geometry)*; 2. *Why Full-Document LLM Diagram Rewrites Fail (`coral-plan/1`)*; 3. *Honest Tradeoffs: Coral vs. Mermaid vs. D2 vs. Excalidraw* | **Honesty as Authority** + **Loss Aversion**: names the exact engineering mechanisms (`captionedStencilFrame029`, ELK + obstacle retries, EBNF spatial tiers) instead of marketing adjectives. | Technical essay page with inline live interactive `@coral-viz/browser` shadow-DOM diagrams and 1-click **"Open this exact diagram in Coral"** links. | Publishing SEO keyword slop that Trash-talks Mermaid/Excalidraw dishonestly or hides Coral's Mermaid flowchart import gap. |
| **RENTED:** Hacker News (`Show HN`) & `lobste.rs` | **Innovators** & **Staff/Principal Early Adopters** | `Show HN: Coral – Local-first diagram workbench where text DSL and manual canvas positions stay in sync (Apache-2.0)` | High concentration of developers actively burned by Mermaid layout explosions, `.drawio` XML diffs, and Eraser/SaaS paywalls. | Repo README + live zero-account workbench link at line 1 + explicit [capabilities.md](../../../docs/use/reference/capabilities.md) link upfront. | Posting before `0.2.10` route/caption fixes land, before npm install commands are 100% verified end-to-end, or using hype-heavy launch copy. |
| **RENTED:** `r/softwarearchitecture`, `r/ClaudeAI`, `r/LocalLLaMA`, & X/Bluesky Dev Threads | **Early Adopters** (AI-RFC Leads, Architects) & **MCP Builders** | 45-second split-screen GIF/video: Claude Code + `coral-mcp` validating, checking conformance, and rendering an obstacle-routed architecture SVG—then a human dragging 2 nodes without losing the DSL. | Visceral contrast against LLM Mermaid syntax hallucinations and Excalidraw one-way JSON traps. | Dedicated **Coral for AI Agents & MCP** guide with copy-paste `mcpServers` config and verified install steps. | Overpromising `coralsmol` (230M browser model) for complex architecture instead of leading with `coral-mcp` + frontier coding agents. |
| **BORROWED:** MCP Server Directories, Astro/VitePress/Docusaurus Communities & Dev Newsletters (*TLDR*, *Architecture Notes*, *Pointer*) | **Innovators** (Tooling Embedders) & **Early Adopters** (DevRel / Tech Writers) | Listing `@coral-viz/mcp-server` in MCP registries + starter recipes for `@coral-viz/browser` / `@coral-viz/render` in VitePress/Astro + guest teardown on *"Solving Diagram Rot in Git-Backed RFCs."* | Borrows high-intent distribution right where developers wire up docs-as-code pipelines and coding-agent tools. | Embed-focused quickstart (`docs/embed/index.md`) with copy-paste ESM/React/MCP snippets and live output previews. | Pitching broad productivity newsletters (Product Hunt generalists, Notion lifestyle creators) who churn immediately on a desktop-only technical DSL workbench. |

---

## 7. Primary External Sources & Market Evidence Consulted
1. **Diagramming Software Market Sizing & Forecasts (2025–2030):** Research and
   Markets, Business Research Insights, DataIntelo, and Premier Market Insights
   global diagramming & visual collaboration market reports (`$1.1B–$6.0B+`
   baseline depending on pure-play vs. visual-suite scope; `10.5%–11.2%` CAGR).
2. **Enterprise & Engineering SaaS Pricing / Positioning (2025–2026):** Official
   pricing & packaging disclosures across **Miro** ($8 Starter / $20 Business /
   30-seat Enterprise), **Lucidchart** ($9 Indiv / $10 Team / Enterprise Suite),
   **Figma / FigJam** ($5 Collab seat; $16–$90 Full seats), **Eraser.io** (Free
   3-file cap; $45/member/mo annual / $60 monthly Business; DiagramGPT & MCP),
   **IcePanel** (Free 1-editor/100-object cap; $40 Growth / $80 Scale per
   editor/mo), and **Excalidraw+** ($6/mo annual / $7 monthly; `~136k` GitHub
   stars on `excalidraw/excalidraw` in late 2026).
3. **Code-as-Diagram Ecosystem & Licensing Shifts (2025–2026):**
   - **Mermaid & Mermaid Chart Inc.:** `mermaid-js/mermaid` (`85k–90k+` GitHub
     stars, MIT); Mermaid Chart commercial SaaS ($7.5M seed led by Open Core
     Ventures with Sequoia & Microsoft M12; $7–$10+/mo Pro tiers, Visual Editor
     auto vs. manual whiteboard modes, `mcp.mermaid.ai`).
   - **D2 & TALA (`d2lang/d2`):** `~25.9k` GitHub stars; Terrastruct
     open-sourcing of TALA under **MPL-2.0** (`v0.9.0+`), wind-down of
     commercial **D2 Studio** SaaS, and transition to Hack Club fiscal
     sponsorship; TALA multi-seed stochastic layout trade-offs and `top`/`left`
     hybrid coordinate documentation.
   - **LikeC4 vs. Structurizr:** `likec4/likec4` (`~6.1k+` stars, MIT,
     `.likec4.snap` manual layout snapshot persistence, MCP server) vs.
     Structurizr (`structurizr/dsl`, Lite Docker vs. £300–£2,400/mo commercial
     server tiers).
   - **Foundational & Adjacent Compilers:** `jgraph/drawio` (`64k+` stars,
     Apache-2.0, deflate XML Git diff friction, `drawio-mcp`),
     `mingrammer/diagrams` (`~40k+` stars, Apache-2.0, Graphviz dependency),
     `plantuml/plantuml` (`13k+` stars, GPL/MIT/Apache/LGPL multi-licensing),
     `yuzutech/kroki` (MIT/MPL-2.0), `pikchr` (0BSD), `hikerpig/pintora` (MIT),
     and Typst `CeTZ`/`Fletcher` vs. LaTeX `TikZ`.
4. **Go-to-Market & Adoption Theory:** Geoffrey A. Moore, *Crossing the Chasm*
   (3rd ed.); April Dunford, *Obviously Awesome*; Heavybit *Product Marketing
   for Developers* evaluation funnel; and Coral internal primary specifications
   ([README.md](../../../README.md), [CHANGELOG.md](../../../CHANGELOG.md),
   [ROADMAP.md](../../../dev/ROADMAP.md),
   [coral-visual-system.md](../../../dev/designs/coral-visual-system.md),
   [SPEC.md](../../../packages/language/SPEC.md),
   [capabilities.md](../../../docs/use/reference/capabilities.md),
   [on-device-editing-model.md](../../../docs/use/explain/on-device-editing-model.md)).
