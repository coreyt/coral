# Coral Downstream Acquisition & Website Messaging Playbook (`0.2.17` Released -> `0.2.18`–`0.2.26` Train)

> [!NOTE]
> **Status (updated `2026-12-22`):** Coral `0.2.22` has shipped (`v0.2.22`,
> including the official Render GitHub Action, docs plugins, anchor-aligned PR
> diffs, split browser bundles, and official MCP Registry
> `io.github.coreyt/coral@0.2.22`), and launch sequencing has been updated in
> [07-mermaid-replacement-readiness.md](./07-mermaid-replacement-readiness.md),
> [08-mermaid-launch-acceptance.md](./08-mermaid-launch-acceptance.md),
> [04-top-10-missing-features-early-market.md](./04-top-10-missing-features-early-market.md),
> and [ROADMAP.md](../../ROADMAP.md). The `0.2.23`–`0.2.26` train pulls the
> core readiness items ahead of the primary **`Show HN` launch** in
> **`0.2.26`**: `#10` offline `coral serve` + vocabulary hints/autocomplete +
> short `coral` CLI & small MCP hygiene (`0.2.23`, with multi-host AI/LLM
> harness packaging deferred to `0.8.x`), `coral_apply_plan` + additive
> human-markup ergonomics + `#9a` source navigation (`0.2.24`), and `#6` canvas
> waypoints + `#9b` visual sequence editing + `#8b` Edge/accessibility catch-up
> and dense `25–40+` node routing + full `V1`–`V4` sign-off (`0.2.26`).
> Historical channel research below remains for reference.

**Prepared by:** Downstream GTM & Developer Copywriting Strategist
(`@gtm-strategist`)
**Target Segments:** Early Market Only — **Innovators** (Technology Enthusiasts)
& **Early Adopters** (Visionaries)
**Canonical Upstream Inputs:**
[01-market-research-chasm-report.md](./01-market-research-chasm-report.md),
[04-top-10-missing-features-early-market.md](./04-top-10-missing-features-early-market.md),
`origin/main` (`f9e918ee`, Coral `0.2.17` released), and `dev/0.2.18` (active
website bootstrap + Step 1 editor overhaul)

> [!IMPORTANT]
> **Strategic Mandate:** With **`0.2.17` released and closed on `origin/main`
> (`f9e918ee`)**—shipping `#1` deterministic zero-LLM Mermaid-to-Coral
> transpilation across Flowchart/Sequence/Class/ER/State (`60/60` corpus pass),
> `#2` standalone `coral` CLI + reconciled docs + verified MCP/CLI smoke,
> Edition `0.2.17` visual UML State, Anemone v2 / Parrotfish Classic styling,
> and the all-13-notation Plain-Text & Code-Comment ASCII Renderer
> (`renderText`)—**Wave 1 (Innovator Soft Launch: MCP directories + `lobste.rs`)
> is unblocked immediately**. Meanwhile, **`0.2.18`** clears runway to bootstrap
> the production website in-repo (structured for a clean fork to its own repo)
> alongside Editor Step 1 chrome/zoom overhaul, `#3` deep-linked examples, and
> `#7` starter `My Icons` packs—culminating in **`0.2.20`** (Drag-and-Drop
> Stencil Palette Step 2 + `#8a` Firefox/Safari & `<800px` read-only gate +
> Website Fork) as the one-shot **Wave 2 (`Show HN`) Early-Adopter anchor**.

---

## Half A: How to Reach Coral's Innovators & Early Adopters (Acquisition & Distribution Playbook)

```mermaid
flowchart LR
    P1["Wave 1 NOW (on Released 0.2.17): Innovator Seed (lobste.rs Essay #1, MCP directories, ASCII/Mermaid CLI demo)"] --> G["0.2.18 (Active): Website V1 Bootstrap (fork-ready), Editor Step 1, #3 Sandboxes & #7 My Icons"]
    G --> P2["Wave 2 (0.2.20 Anchor): Stencil Palette Step 2, #8a Firefox/Safari & Mobile Gate, Website Fork & Show HN"]
    P2 --> P3["Wave 3 (0.2.22-0.2.26): #5 GitHub Action + Payload Split (0.2.22), #4 coral_apply_plan (0.2.24), #6 Waypoints (0.2.26)"]

    style P1 fill:#eaf2fb,stroke:#265b8a,stroke-width:2px,color:#1c2530
    style G fill:#f7e7e2,stroke:#9e3728,stroke-width:2px,color:#1c2530
    style P2 fill:#f7e7e2,stroke:#9e3728,stroke-width:2px,color:#1c2530
    style P3 fill:#eef5f0,stroke:#2d6a4f,stroke-width:2px,color:#1c2530
```

## A.1 Pre-Launch Readiness Gates (Ship Before Amplifying Traffic)

### Gate 1: `0.2.17` Live Deployment & Doc-Drift Closure — **CLEARED (`f9e918ee`)**
- **Status:** `0.2.17` is released and closed on `origin/main` with reconciled
  `capabilities.md`, `notations.md`, `mcp-server.md`, and
  `conversion-support.md`, 60/60 Mermaid transpilation, visual UML State,
  Anemone v2 / Parrotfish Classic, and all-13-notation `renderText`.

### Gate 2: Public `npm` Verification, `npx coral-mcp` & Standalone `coral` CLI — **CLEARED (`0.2.17`)**
- **Status:** All 6 packages are published on public npm (`0.2.17`), `bin.coral`
  ships on `@coral-viz/render`, and executable bin smoke covers both `coral` and
  `coral-mcp`. **Wave 1 Innovator seeding (MCP directories + `lobste.rs`) can
  launch immediately.**

### Gate 3: Website V1 Bootstrap, Clean Chrome/Zoom & Deep-Linked Examples (`0.2.18`) + Stencil Palette (`0.2.20`)
- **Why It Gates Wave 2 (`Show HN`):** First impressions on HN are one-shot.
  Instead of building a throwaway "no shape toolbar" onboarding modal in
  `0.2.18`, **`0.2.18`** builds the fork-ready production website scaffold,
  pulls in **Editor Step 1** (`44px` header, collapsed `BottomPanel`,
  collapsible `26%` source pane, `maxZoom: 1.0` `fitView`), deep-linked flagship
  examples (including a 1-click **"Paste Mermaid → Convert to Coral"** entry),
  and `#7` starter `My Icons` packs; **`0.2.20`** adds **Step 2 (Drag-and-Drop
  Stencil Palette V1)** housing `My Icons` and completes the website fork for
  `Show HN`.

### Gate 4: Saved `@diagram` Syntax Consistency & Updated Mermaid Transpiler Framing — **UPDATED FOR `0.2.17`**
- **Required Shipped State:**
  1. Every Workbench, website hero, README, and `coral-mcp` code sample uses
     **saved `@diagram` (`0.2.8`/`0.2.9`/`0.2.14`/`0.2.17`) syntax**
     exclusively—keep `@graph` interchange strictly in GraphIR API docs.
  2. Lead boldly with Coral `0.2.17`'s shipped truth: **deterministic zero-LLM
     Mermaid.js → editable `.coral` transpilation across Flowchart, Sequence,
     Class, ER, and visual State (`60/60` corpus render pass)** with explicit
     pre-commit loss review and 1-step Undo, while honestly noting that
     PlantUML/DOT and Mermaid types outside the Top 5 remain
     preview/diagnostic-only.

### Gate 5: Lightweight Firefox/Safari Desktop Smoke & `<800px` Mobile Read-Only View (`#8a` in `0.2.20`)
- **Why It Gates Wave 2 (`Show HN`):** `35–45%` of HN/`lobste.rs` desktop
  engineers use Firefox/Safari and `45%+` of clicks start on mobile. Before
  `Show HN` (`0.2.20`), pass a basic Firefox/Safari authoring smoke check and
  ensure the website + `/examples/` render crisp, inspectable static SVGs and
  `.coral` code on `<800px` screens.

---

## A.2 Sequenced Phased Rollout (`Wave 1 NOW` $\rightarrow$ `Wave 3`)

| Wave & Release | Primary Objective | Exact Artifacts Shipped | Target Segment | Binary Exit Criteria |
| :--- | :--- | :--- | :--- | :--- |
| **Wave 1: Innovator Credibility Seed**; *(NOW on Released `0.2.17`)* | Harvest technical validation immediately while `0.2.18` website/editor work runs in parallel. | • Submit `@coral-viz/mcp-server` (`0.2.17`) to 4 MCP directories (`modelcontextprotocol/servers`, Glama, Smithery, PulseMCP); • **Essay #1 (`lobste.rs` `plt`, `graphics`):** *Authored Spatial Intent + 60/60 Zero-LLM Mermaid Transpilation + All-13-Notation Code-Comment ASCII (`renderText`)*; • `r/LocalLLaMA` / `r/ClaudeAI` CLI + `coral-mcp` demo | **Innovators** (DSL/compiler tinkerers, MCP tool authors, plain-text/CLI purists) | `>= 15` substantive technical comments across `lobste.rs`/GitHub; `@coral-viz/mcp-server` listed in `>= 2` MCP directories; real edge-case feedback folded into `0.2.18`/`0.2.20`. |
| **Build Sprint (`0.2.18` Active)** | Bootstrap production website in-repo (fork-ready) and upgrade first-impression workbench layout & examples. | • Fork-ready Website V1 scaffold (Mockup 1 upgraded for `0.2.17` Anemone v2 + 60/60 Mermaid Transpiler + `renderText` ASCII + sub-routes); • Editor Step 1 (collapsed `BottomPanel`, collapsible `26%` Source, `44px` header, `maxZoom: 1.0` `fitView`); • `#3` Deep-linked pre-pinned examples (incl. Mermaid-paste sandbox) & `#7` 1-click `My Icons` packs | Internal QA + 5–8 cold-start Staff Engineers | 5/5 testers open an example or paste a Mermaid flowchart, pin nodes, Reflow, and export SVG in `< 3 min` without hints; website repo boundary cleanly forkable. |
| **Wave 2: Early Adopter Anchor & `Show HN`**; *(`0.2.20`)* | Deliver an unmistakable one-shot Early-Adopter reveal combining visual craft, Mermaid escape hatch, and drag-and-drop stencil ergonomics. | • Editor Step 2: Notation-scoped Drag-and-Drop Stencil Palette V1 (housing `My Icons`); • Lightweight `#8a`: Firefox/Safari desktop smoke + `<800px` read-only site/example view; • Website forked & live for **`Show HN` Launch** + `r/softwarearchitecture` teardown + Honest Comparison Hub | **Early Adopters** (Staff/Principal Engs, Solutions/Cloud/AI Architects, Tech Writers) | Front-page `Show HN` traction; sustained npm downloads & GitHub stars/issues; zero Firefox/Safari/mobile launch cliff. |
| **Wave 3: Compounding PR, Docs & AI Loops**; *(`0.2.22`–`0.2.26`)* | Lock in team Git PR habits, docs-portal embeds, AI-agent moat, and 100% canvas parity. | • **`0.2.22`:** `#5` Official GitHub Action (`.coral` -> `.svg`/ASCII + PR diff) & VitePress/Astro plugins + Browser Payload Budgeting (`816 KiB` split); • **`0.2.24`:** `#4` `coral_apply_plan` preservation-first MCP patching *(swappable with `0.2.22`)*; • **`0.2.26`:** `#6` Canvas edge waypoints -> saved `route edge` DSL | **Early Adopters** standardizing Coral across team RFC repos, IDPs, and Claude/Cursor workflows | External GitHub repos committing `.coral` files + CI Actions; inbound PRs/discussions from `@coral-viz/browser` and `coral-mcp` teams. |

---

## A.3 Deep ORB Channel Strategy (Owned / Rented / Borrowed)

> [!TIP]
> **BJ Fogg (`B = MAP`) Channel Rule:** Developer motivation peaks right after
> an existing tool fails them (a Dagre tangle in a PR, a broken Mermaid bracket
> from Claude, an unreadable `.drawio` diff). Every channel asset below pairs
> that exact high-motivation moment with **maximum Ability**—dropping the
> engineer directly into inspectable `.coral` code or a pre-loaded zero-account
> canvas in one click.

### Tier 1: OWNED CHANNELS (Compounding Assets Coral Controls)

#### Channel O1: Deep-Linked Interactive Example Sandboxes (`coreyt.github.io/coral/examples/`)
- **Exact Audience Segment:** Both **Early Adopters** (Staff Engineers, AI/Data
  Architects evaluating visual quality and Reflow stability) and **Innovators**
  (inspecting live DSL <-> canvas synchronization).
- **Exact Hook / Deliverable Artifact:** **"The 15-Second Pinned-Reflow
  Sandbox"** — Pre-configure the flagship Order Service example (translating
  `./scratch/coral-assets/order-service.coral` into canonical saved `0.2.8`
  `@diagram architecture` syntax) with three pinned core nodes and one
  commented-out dead-letter queue ready to uncomment:
  ```coral
  @diagram architecture
  layout [algorithm: layered, direction: RIGHT, nodeNode: 48, layerSpacing: 72]

  client service as "Web App" @ (0, 90) pinned
  api service as "Orders API" @ (240, 90) pinned
  orders database as "Orders DB" @ (500, 0) pinned
  worker service as "Order Worker"

  request = client -> api [data] as "POST /orders"
  save = api -> orders [data] as "writes"
  dispatch = api -> worker as "enqueues"
  update = worker -> orders [data] as "updates"

  // Try it: uncomment the 3 lines below, then run Command Palette -> Reflow Layout
  // dlq queue as "Dead-Letter Queue"
  // fail = worker -> dlq as "on max retries"
  // constraint keep_below: node dlq below node worker [gap: 40]
  ```
- **Why It Works (Behavioral Lever):** **Zero-Friction Proof (`B = MAP`) +
  Endowment Effect.** Uncommenting 3 lines and running **Reflow Layout**
  requires 10 seconds, zero syntax memorization, and zero login—proving
  viscerally that `client`, `api`, and `orders` hold their `@ (x, y) pinned`
  coordinates while ELK places `worker` and `dlq` cleanly around them.
- **Landing Page Message Match:** Every external link pointing to
  `#order-service` opens directly with the left DSL pane and right canvas
  visible at `>= 1280px` desktop width, matching the exact snippet shown in the
  post or hero.
- **Failure Mode to Avoid:** Linking cold visitors to a blank `@diagram` file
  where they hunt for a nonexistent drag-and-drop shape sidebar, or leaving
  `@graph` interchange syntax in a user-facing saved-source example.

---

#### Channel O2: Three Flagship Engineering Deep-Dive Essays (With Live `@coral-viz/browser` Embeds)
- **Exact Audience Segment:** **Innovators** (compiler, graph-layout, and
  AI-tooling engineers on HN/`lobste.rs`) and **Early Adopters** (Principal
  Engineers sharing engineering craft reads in company Slack `#architecture`
  channels).
- **Exact Hook / Deliverable Artifact:** Three zero-fluff engineering
  postmortems published in Coral's docs/blog, rendered with live shadow-DOM
  isolated `@coral-viz/browser` diagrams (`lowfi`/`hifi` toggleable) and 1-click
  **"Open this diagram in Coral"** links:
  1. **Essay #1 (Phase 1):** *"Why Auto-Layout Engines Destroy Mental Models:
     Separating Authored Spatial Intent from Computed View State"*
     - **Technical Meat:** Why Sugiyama/Dagre rankers and multi-seed stochastic
       engines (like TALA) suffer global topology flips on 1-edge additions; how
       Coral's `grammar-028.ebnf` separates omitted coordinates (view-only ELK
       output) from authored `@ (x, y)`, `pinned`, `arrange row/column`, and
       `constraint` (`above`/`below`/`left of`/`right of`, group `inset`); and
       why refusing unsatisfiable required constraints atomically beats silent
       layout corruption.
  2. **Essay #2 (Phase 2):** *"Why Prompt-to-Diagram Fails on Day 2:
     Byte-Preserving Semantic Edit Plans (`coral-plan/1`) vs. LLM Full-File
     Rewrites"*
     - **Technical Meat:** Concrete failure breakdown of LLMs rewriting 150-line
       Mermaid files (hallucinated bracket escaping, dropped comments, scrambled
       node IDs); walkthrough of Coral's `coral-plan/1` operation decoder,
       detached staging preview, `"kept in place"` node pinning for existing
       canvas coordinates, 1-step Undo, and the 7 deterministic stdio tools in
       `@coral-viz/mcp-server` (plus transparent lessons from training the
       experimental 230M `coralsmol` model in
       `dev/coralsmol-training-pipeline.coral`).
  3. **Essay #3 (Phase 3):** *"Stopping Orthogonal Connectors from Cutting
     Through Nodes: Fixed-Point Captions, Contour Exits, and Explicit Refusal"*
     - **Technical Meat:** Visual before/after teardown of Coral `0.2.9` vs.
       `0.2.10` ([CHANGELOG.md](../../../CHANGELOG.md#L12-L46))—shrinking a
       100-character AI/ML node from `543×706` to `155×189` via
       `captionedStencilFrame029`, exiting captioned glyphs from `WEST`/`EAST`
       contours, running `1.5×` spacing retries (`layout.route.retried`), and
       emitting `Connector "e1" (a → b) passes through node "c"` when an
       authored route collides.
- **Why It Works (Behavioral Lever):** **Authority Through Mechanism.** Senior
  engineers distrust product claims; they trust geometry postmortems with exact
  pixel dimensions, EBNF productions, and failure diagnostics.
- **Landing Page Message Match:** Each essay ends with a single contextual
  sandbox CTA matching its topic (Essay #1 -> Pinned Reflow Sandbox; Essay #2 ->
  `coral-mcp` Quickstart; Essay #3 -> AI/ML Captioned Routing Example) — zero
  newsletter popups.
- **Failure Mode to Avoid:** Turning technical essays into thinly disguised
  product pitches or hiding `coralsmol`'s alpha 5-kind flowchart limits when
  discussing AI editing.

---

#### Channel O3: Honest Competitor & Alternative Hub (`competitor-alternatives` Skill Format)
- **Exact Audience Segment:** **Early Adopters** actively searching for
  *"Mermaid layout broken"*, *"D2 Studio alternative"*, *"Excalidraw Git diff"*,
  or *"open source Eraser.io alternative"*.
- **Exact Hook / Deliverable Artifact:** Four structured comparison guides under
  `/docs/compare/` following the `competitor-alternatives` discipline (**Honest
  Summary -> Side-by-Side Same-Diagram Proof -> Capability Matrix -> Explicit
  "When They Win" -> Migration Reality**):

  | Comparison Page | Core Wedge Hook | Side-by-Side Proof Artifact | Explicit "When the Competitor Wins" (Trust Builder) | Honest Migration / Conversion Path Today |
  | :--- | :--- | :--- | :--- | :--- |
  | **1. Coral vs. Mermaid (+ Mermaid Chart)** | *"When your 15-node Mermaid diagram tangles and you wish you could pin three boxes without leaving Git."* | Same 16-node Order Architecture after adding `worker -> audit_db`: Mermaid Dagre rank flip vs. Coral `@ (x, y) pinned` + ELK Reflow. | **Use Mermaid** for `< 10`-node inline diagrams inside GitHub/GitLab `README.md` or Notion where native zero-build Markdown rendering matters most, or for Gantt/Pie/GitGraph charts Coral does not target. | **Mermaid Sequence** converts deterministically to editable `.coral` source (`coral_convert` / Workbench). Mermaid flowcharts & class diagrams preview/import to GraphIR with diagnostics today; editable Coral flowchart writer is on the `0.2.10+` roadmap. |
  | **2. Coral vs. D2 (+ TALA)** | *"Co-primary browser canvas + deterministic Apache-2.0 TypeScript packages after D2 Studio's shutdown."* | Comparing workflow ergonomics: editing `.coral` alongside live React Flow canvas pinning + shadow-DOM `@coral-viz/browser` embed vs. CLI-only Go/WASM compilation and multi-seed TALA layout shifts. | **Use D2 + TALA** if you want a mature standalone Go CLI binary (`v0.9+` MPL-2.0), Markdown text blocks inside nodes, or SQL table diagrams rendered strictly from terminal pipelines without a visual canvas. | Author fresh `@diagram architecture` / `flowchart` from Coral's 10 notation templates; map D2 containers to Coral `group` blocks and `top`/`left` locks to `@ (x, y) pinned` or `constraint`. |
  | **3. Coral vs. Excalidraw** | *"Eliminate the one-way Mermaid-to-Excalidraw trapdoor and 800-line JSON Git diffs."* | Git PR diff comparison of moving `Orders API` 40px right and adding 1 edge: **3-line `.coral` diff** vs. **hundreds of lines of `.excalidraw` JSON coordinate/nonce churn**. | **Use Excalidraw** for freehand whiteboard ideation on tablets/mobile, unstructured visual brainstorming, or hand-drawn UI wireframes (Coral's `@diagram sketch` is structured graph notation, not freehand drawing). | Replace static exported `.excalidraw.png` architecture docs in active RFC repos with committed `.coral` + exported `.svg` so future PRs update text instead of redrawing boxes. |
  | **4. Coral vs. Eraser.io & LikeC4** | *"Multi-notation Apache-2.0 local ownership without $45/seat SaaS caps or C4-only lock-in."* | Matrix contrasting Coral (`$0` Apache-2.0, local storage, 10 notations + custom `@symbol` SVGs + `coral-mcp`) against Eraser (`$45–$60/member/mo` Business after 3 free files, closed cloud DSL) and LikeC4 (MIT, polished C4 views + `.snap` sidecars, but strictly C4-only). | **Use LikeC4** if your organization wants a dedicated multi-zoom C4 software catalog with a VS Code extension. **Use Eraser** if you need hosted multiplayer commenting, cloud codebase auto-sync, and SOC2 SaaS vendor billing today. | Teams hitting Eraser's 3-file free wall or InfoSec cloud blocks adopt Coral's hosted local-first workbench + `@coral-viz/mcp-server` with Claude Code/Cursor at zero seat cost. |

- **Why It Works (Behavioral Lever):** **Loss Aversion + Radical Candor.**
  Conceding where Mermaid, D2, Excalidraw, and LikeC4 genuinely win immediately
  disarms engineer cynicism and makes Coral's superiority on **pinned hybrid
  reflow + clean Git diffs + Apache-2.0 local ownership** undeniable.
- **Landing Page Message Match:** Each comparison page links its primary CTA
  directly to the matching Coral template (`#order-service` for
  Mermaid/D2/Excalidraw; `#user-symbol` + `#aiml` for Eraser/LikeC4).
- **Failure Mode to Avoid:** Publishing keyword-stuffed SEO comparison tables
  with fake checkmarks or implying 1-click Mermaid flowchart conversion before
  the general writer ships.

---

#### Channel O4: GitHub `README.md` & Normative Docs as Primary Developer Storefront
- **Exact Audience Segment:** **Innovators** and **Staff Engineers** who click
  straight past marketing pages to `github.com/coreyt/coral`.
- **Exact Hook / Deliverable Artifact:** Restructure the top 45 lines of
  [README.md](../../../README.md) around four immediate proof elements:
  1. **One-line factual definition + zero-account live deep-link** (`Open
     Order-Service Example in Chrome — local storage, zero login`).
  2. **12-second split-pane WebP/SVG visual** showing `@diagram architecture`
     text on the left, canvas node drag writing `@ (240, 90) pinned`, a new node
     typed in DSL, and **Reflow Layout** keeping pins fixed.
  3. **Three-path quickstart table:** `Use the Workbench` |
     `Connect Claude Code / Cursor (coral-mcp)` |
     `Embed Packages (@coral-viz/*)`.
  4. **Explicit "Current Scope & Non-Claims (`0.2.10`)" callout** linking
     directly to [capabilities.md](../../../docs/use/reference/capabilities.md)
     and [SPEC.md](../../../packages/language/SPEC.md).
- **Why It Works (Behavioral Lever):** **Zero-Click Inspection.** Developers
  judge OSS longevity in 20 seconds by spec clarity, license (`Apache-2.0`),
  test rigor, and lack of hype in `README.md`.
- **Landing Page Message Match:** Identical saved `@diagram` Order Service
  snippet and terminology across `README.md` and the website hero so switching
  between GitHub and the site feels cohesive.
- **Failure Mode to Avoid:** Leaving `README.md` sparse without a visual proof
  artifact, or cluttering it with 15 shield badges and marketing slogans.

---

### Tier 2: RENTED CHANNELS (High-Concentration Developer Attention Spikes)

#### Channel R1: Hacker News (`Show HN`) — Phase 2 Anchor Launch
- **Exact Audience Segment:** **Innovators** (compiler/systems/AI tool builders)
  and **Early Adopters** (Staff/Principal Engineers and Architects).
- **Exact Hook / Deliverable Artifact:**
  - **Exact `Show HN` Title (78 chars):**
    `Show HN: Coral – Local-first diagrams in text DSL and pinned canvas (Apache-2.0)`
  - **Destination URL:** Direct link to the landing page with an unmistakable
    above-the-fold live interactive embed / 1-click pre-loaded sandbox *and*
    top-right GitHub repo link (or direct GitHub repo if interactive GIF +
    1-click sandbox link sits at line 1 of `README.md`).
  - **Founder's First Comment (Post within 60 seconds of submission):**
    > Hi HN — I built Coral (`Apache-2.0`) because every architecture diagram on
    my teams followed the same lifecycle: start in Mermaid so it diffs cleanly
    in Git, hit 15 nodes where Dagre routes arrows through captions and flips
    the layout on a 1-line edit, give up and redraw it in Excalidraw, commit a
    static PNG, and never update it again.
    >
    > Coral is a local-first browser workbench and modular TypeScript toolchain
    where DSL text and direct canvas actions edit one `.coral` source document:
    >
    > 1. **Authored vs. computed geometry:** Unpositioned nodes are laid out
    automatically by ELK. When you drag a key service on the canvas (or write
    `@ (240, 90) pinned`, `arrange row`, or
    `constraint node worker below node orders`), only your explicit spatial
    intent enters the saved `.coral` text. Running **Reflow Layout** routes new
    nodes around your pins instead of scrambling the graph, and computed-only
    coordinates stay out of Git diffs.
    > 2. **Obstacle-verified orthogonal routing (`96.91/100` benchmark):** A
    shared ELK + `libavoided-js` batch router across the editor,
    `@coral-viz/render`, and `@coral-viz/mcp-server` scores `96.91/100` (`12/12`
    Tier-1 pass, `0` hard defects) across our 12-case competitor benchmark
    (Flowchart, Block, Architecture, AWS/GCP/Azure Infrastructure, Crow's Foot
    ERD) vs. Graphviz `68.80`, PlantUML `67.15`, and Mermaid `34.43` (`89`
    defects)—and refuses authored routes that penetrate a node with a named
    diagnostic like `Connector "e1" (a -> b) passes through node "c"`.
    > 3. **Deterministic MCP over full-file LLM rewrites:**
    `@coral-viz/mcp-server` (`coral-mcp`, Apache-2.0 on npm) gives Claude Code /
    Cursor 7 deterministic stdio tools (`coral_validate`, `coral_layout`,
    `coral_render`, `coral_check_conformance`, etc.), and `coral-plan/1` stages
    semantic edits as 1 Undo step while keeping existing canvas nodes pinned in
    place.
    >
    > **Try a pre-loaded example (zero login, browser-local storage, desktop
    Chrome `>= 800x600`):**
    [https://coreyt.github.io/coral/examples/](https://coreyt.github.io/coral/examples/)
    >
    > **Language Spec 1.3.0 (`grammar-028.ebnf`):**
    [https://github.com/coreyt/coral/blob/main/packages/language/SPEC.md](https://github.com/coreyt/coral/blob/main/packages/language/SPEC.md)
    >
    > **Explicit boundaries in `0.2.15`+ (full matrix in
    `docs/use/reference/capabilities.md`):**
    > - Desktop Chrome web workbench (`>= 800x600`); mobile browsers, VS Code
    extensions, native PDF export, and multiplayer cloud workspaces are not
    supported yet.
    > - No docked drag-and-drop shape palette on the canvas yet (slated for
    `0.2.20` alongside a pane/zoom overhaul): today create nodes via DSL or
    Command Palette (`Ctrl/Cmd+Alt+N`), then drag/pin on canvas. Saved `.coral`
    route bends use `route edge` in DSL (direct canvas bend editing is slated
    for `0.2.24`).
    > - Foreign conversion to editable `.coral` source in `0.2.17` covers
    deterministic zero-LLM Mermaid transpilation across Flowchart, Sequence,
    Class, ER, and visual State (with explicit loss review); PlantUML, DOT, and
    other Mermaid diagram types open for preview/diagnostics only.
    > - Core workbench and all 6 npm packages (`language`, `render`, `browser`,
    `viz`, `mcp-server`, `tree-sitter-coral`, Node `>= 24.19.0`) are Apache-2.0.
    An optional, experimental browser-only 219 MB WebGPU model (`coralsmol`,
    flowcharts only, off by default) is separately licensed under LFM Open
    License v1.0.
    >
    > Happy to dig into the EBNF grammar, ELK constraint projection, or routing
    failure cases.
- **Why It Works (Behavioral Lever):** **Preemptive Disarmament.** Listing every
  sharp edge in the first comment steals the oxygen from nitpickers and turns HN
  commenters into collaborative architecture reviewers.
- **Landing Page Message Match:** Visitor sees the exact Order-Service
  `.coral` + Canvas split view, Apache-2.0 license, and zero-login sandbox
  button in `< 5 seconds`.
- **Failure Mode to Avoid:** Asking friends to upvote from direct links
  (triggers HN voting ring detector), using marketing buzzwords in the title, or
  launching before Gate 2 (`npm` install truth) and Gate 5 (mobile fallback) are
  live.

---

#### Channel R2: `lobste.rs` Technical Deep-Dive — Phase 1 Soft Launch
- **Exact Audience Segment:** **Hardcore Innovators** (programming language
  designers, formal verification fans, local-first/plain-text toolsmiths).
- **Exact Hook / Deliverable Artifact:** Submit Essay #1 (*"Separating Authored
  Spatial Intent from Computed View State in a Diagram DSL"*) or
  [SPEC.md](../../../packages/language/SPEC.md) under tags `plt` and `graphics`.
  Focus the comment thread on:
  - Why Coral splits `spec/grammar-028.ebnf` (human-owned saved `@diagram`
    source with byte-preserving formatting) from `spec/grammar.ebnf` / GraphIR 3
    & 4 candidate schemas (pinned by SHA-256 `0769a26c...`).
  - Why Coral refuses unverified exports and impossible required constraints
    atomically instead of emitting silent visual garbage.
  - 6-family ASCII / MonoTrue v0.2.0 character rendering for terminal/plain-text
    workflows.
- **Why It Works (Behavioral Lever):** **Craft Resonance.** `lobste.rs` readers
  revere SQLite/Pikchr/Typst-grade specification rigor and give the
  highest-signal feedback on grammar and CLI ergonomics before a broader HN
  spike.
- **Landing Page Message Match:** Link directly to the engineering essay with
  inline interactive diagrams + direct link to `SPEC.md` and `grammar-028.ebnf`.
- **Failure Mode to Avoid:** Pitching AI features on `lobste.rs` as the
  headline; lead strictly with language design, determinism, and geometry
  invariants.

---

#### Channel R3: 45-Second Split-Screen MCP Demo (`r/ClaudeAI`, `r/LocalLLaMA`, X / Bluesky)
- **Exact Audience Segment:** **MCP Infrastructure Builders (Innovators)** and
  **AI-Augmented Tech Leads (Early Adopters)**.
- **Exact Hook / Deliverable Artifact:** Native 60fps silent-readable screencast
  (45 seconds, `1920×1080`, crisp dark-mode typography, burned-in captions)
  titled:
  *`Giving Claude Code a deterministic diagram compiler + obstacle router
  (coral-mcp, Apache-2.0) so edits stop breaking manual layouts`*
  - **`0:00–0:08` (The Pain):** Split screen shows a 16-node
    `@diagram architecture` open in Coral Workbench with `Orders API` and
    `Orders DB` marked `@ (...) pinned`. Caption: *"Existing architecture
    diagram: 3 core services manually pinned on canvas."*
  - **`0:08–0:22` (The Agent Tool Loop):** Left pane switches to Claude Code
    terminal prompt: *"Add a Redis idempotency cache between Orders API and
    Orders DB, keep existing pins, and verify strict architecture conformance."*
    Show real stdio tool calls firing: `coral_validate` $\rightarrow$
    `coral_check_conformance (level: "strict")` $\rightarrow$
    `coral_render (format: "svg", style: "hifi")`.
  - **`0:22–0:34` (The Git Diff):** Show `git diff order-service.coral` — **only
    3 added lines** (`idempotency database as "Idempotency Cache"`, two edges);
    existing `@ (240, 90) pinned` coordinates, comments, and quote choices
    untouched.
  - **`0:34–0:45` (The Human Handoff):** Reload/view in Coral Workbench:
    `Orders API` and `Orders DB` haven't budged by 1 pixel, `Idempotency Cache`
    is routed orthogonally with zero box collisions, and the human drags the
    external label handle (`label below offset 12`) in 2 seconds. End card:
    `github.com/coreyt/coral · Apache-2.0`.
- **Why It Works (Behavioral Lever):** **Contrast Effect.** Every `r/ClaudeAI`
  and `r/LocalLLaMA` reader has watched an LLM choke on unescaped parentheses in
  Mermaid or rewrite a whole file; watching a 3-line diff + verified SVG tool
  loop triggers immediate "I want that in my `.mcp.json` tonight" pull.
- **Landing Page Message Match:** Reply/thread link goes directly to the **Coral
  for AI Agents & MCP** section/guide with copy-paste `mcpServers` JSON and
  verified install commands.
- **Failure Mode to Avoid:** Confusing viewers by demoing experimental browser
  `coralsmol` instead of production Apache-2.0 `coral-mcp` +
  Claude/Cursor/local-LLM MCP hosts.

---

#### Channel R4: `r/softwarearchitecture` & Engineering Leadership Threads ("Ending RFC Diagram Rot")
- **Exact Audience Segment:** **Early Adopters** (Staff/Principal Engineers and
  Solutions Architects writing ADRs/RFCs).
- **Exact Hook / Deliverable Artifact:** Text + image-carousel post titled:
  *`How I structured a 20-node system architecture so PR updates take 3 lines of
  text without blowing up my manual layout (open-source tool teardown)`*
  - Walk through
    [network-20.coral](../../../e2e/fixtures/acceptance028/network-20.coral)
    (`Public edge` + `Application tier` groups, `Orders API`, `Work Queue`,
    `Fulfillment Worker`, `Primary/Replica DB`, `Audit Log`) across three
    slides:
    1. Initial `.coral` group & edge authoring (`51 lines`).
    2. Pinning tier boundaries and key databases on the canvas (`@ (x, y)
       pinned` + `arrange row`).
    3. Simulating an RFC scope change (inserting an outbox relay + dead-letter
       queue) and comparing the clean `.coral` PR diff + Reflow result against
       the old Mermaid -> Excalidraw PNG workflow.
  - Include a candid paragraph at the bottom: *"Caveats if you try it: Coral is
    `0.2.10`—great for architecture, sequence, BPMN, data-eng, and AI/ML
    diagrams on desktop Chrome, and supports custom cloud SVGs via `@symbol` /
    My Icons, though if you want a strict hierarchical C4 catalog with VS Code
    drill-down today, look at LikeC4."*
- **Why It Works (Behavioral Lever):** **Peer Craft Identification + Honesty as
  Authority.** Directly recommending LikeC4 for pure C4 models proves you are an
  engineer sharing a sharp tool rather than a SaaS vendor spamming subreddits.
- **Landing Page Message Match:** Link to the pre-loaded `network-20` Commerce
  Architecture sandbox + **My Icons** custom SVG guide.
- **Failure Mode to Avoid:** Posting a bare link drop without a standalone
  architectural write-up (violates `r/softwarearchitecture` self-promotion
  norms).

---

### Tier 3: BORROWED CHANNELS (Piggybacking on Existing Toolchains & Curators)

#### Channel B1: MCP Server Registries & Agentic Coding Directories
- **Exact Audience Segment:** **Innovators & Early Adopters** browsing tool
  integrations for Claude Desktop, Claude Code, Cursor, Windsurf, Cline, and
  Zed.
- **Exact Hook / Deliverable Artifact:** Submit `@coral-viz/mcp-server`
  (`coral-mcp`) to the official MCP Registry / `modelcontextprotocol/servers`
  community list, **Smithery**, **Glama.ai**, **PulseMCP**, and
  `awesome-mcp-servers` with a tight, precision description:
  > **`@coral-viz/mcp-server` (Apache-2.0):** Deterministic 7-tool stdio diagram
  compiler, layout engine, bounded-conformance checker, and obstacle-verified
  SVG/HTML renderer for `.coral` DSL and GraphIR (`coral_generate`,
  `coral_validate`, `coral_convert`, `coral_layout`, `coral_render`,
  `coral_explain`, `coral_check_conformance`). Preserves human `@ (x, y)` canvas
  pins across edits. Requires Node.js `>= 24.19.0`.
- **Why It Works (Behavioral Lever):** **High-Intent Point-of-Need Discovery.**
  Developers searching an MCP directory for `"diagram"` or `"architecture"` are
  ready to install a server *right now*; Coral's 7-tool validation,
  conformance, and obstacle-verified render loop stands out starkly against thin
  Mermaid wrapper servers that cannot pin geometry or verify collisions.
- **Landing Page Message Match:** Registry homepage link points to
  `/docs/embed/reference/mcp-server` (enhanced with a 30-second visual output
  preview and exact Gate 2 verified install snippet).
- **Failure Mode to Avoid:** Claiming `coral_generate` is an LLM (it is
  deterministic heuristics, per
  [mcp-server.md](../../../docs/embed/reference/mcp-server.md#L8)) or omitting
  the `Node.js >= 24.19.0` runtime floor.

---

#### Channel B2: Docs-as-Code (`VitePress`, `Astro/Starlight`, `Docusaurus`) & `@xyflow/react` Communities
- **Exact Audience Segment:** **Docs-as-Code Maintainers (Innovators)** and
  **DevRel / IDP Engineers (Early Adopters)**.
- **Exact Hook / Deliverable Artifact:** Two lightweight, copy-pasteable
  integration starters:
  1. **Zero-React Static Docs Recipe (`@coral-viz/browser` &
     `@coral-viz/render`):** Show Astro, Starlight, and VitePress authors how to
     render fenced ```` ```coral ```` blocks at build time (`@coral-viz/render`,
     DOM-free SVG/HTML) or client-side (`@coral-viz/browser` custom element)
     with **isolated shadow roots**
     ([CHANGELOG.md](../../../CHANGELOG.md#L105-L106)) so VitePress/Tailwind CSS
     resets never corrupt diagram symbols or embedded fonts.
  2. **React Flow Ecosystem Showcase (`@coral-viz/viz`):** Share a technical
     build note in the `@xyflow/react` (React Flow 12) community showcasing how
     Coral pairs React Flow 12 interactive editing with a byte-preserving EBNF
     text compiler and Web Worker ELK obstacle router.
- **Why It Works (Behavioral Lever):** **Ecosystem Piggybacking + Viral Artifact
  Loop.** Every engineering blog or docs portal that embeds Coral diagrams
  becomes a passive billboard exposing readers to clean, shadow-isolated
  technical diagrams backed by `.coral` files in Git.
- **Landing Page Message Match:** Dedicated
  [embed/index.md](../../../docs/embed/index.md) landing path showing the
  6-package chooser table and live browser/React snippets.
- **Failure Mode to Avoid:** Shipping heavy unbundled dependencies where
  `@coral-viz/browser` IIFE/ESM alone suffices, or forgetting to note
  `@xyflow/react@^12` + stylesheet import for `@coral-viz/viz`.

---

#### Channel B3: Curated Developer Newsletters (*TLDR*, *Pointer.io*, *Console.dev*, *Architecture Notes*, *LocalFirst.fm*)
- **Exact Audience Segment:** **Staff/Principal Early Adopters** and **OSS
  Innovators** who read curated weekly technical digests instead of social
  feeds.
- **Exact Hook / Deliverable Artifact:**
  - Submit Coral's GitHub repo + `0.2.10` release to **Console.dev** (which
    specifically reviews interesting, honest beta developer tools and explicitly
    asks *"What doesn't it do yet?"*—a format tailor-made for Coral's Red-Line
    Honesty Ledger!).
  - Pitch **Essay #1** (*Authored vs. Computed Geometry*) to **Pointer.io** and
    **Architecture Notes**, and **Essay #2** (*`coral-plan/1` vs. Full-File LLM
    Rewrites*) to **TLDR Web Dev / TLDR AI** right as Phase 2 `Show HN` momentum
    peaks.
  - Pitch a local-first architecture teardown (browser ownership + SHA-verified
    `@symbol` portability + opt-in WebGPU experiments) to the **Local-First Conf
    / LocalFirst.fm** community Discord/newsletter.
- **Why It Works (Behavioral Lever):** **Third-Party Editorial Endorsement.** A
  3-sentence review in *Console.dev* or *Pointer* carries 10x the trust of
  self-authored social posts among Staff Engineers.
- **Landing Page Message Match:** Ensure newsletter links point either to the
  deep-linked interactive example gallery or the specific engineering
  essay—never a gated landing page.
- **Failure Mode to Avoid:** Buying generic newsletter ad placements before
  organic product-market pull is proven in Phase 1–2.

---

## A.4 Explicit Anti-Channels & Zero-Telemetry Success Metrics

### 7 Anti-Channels: Where Coral Must Spend Zero Time and Zero Dollars in `0.2.x`

| Anti-Channel | Why It Fails or Actively Harms Coral Right Now |
| :--- | :--- |
| **1. Product Hunt Launch Campaigns** | Optimizes for generalist startup tourists, Notion template collectors, and mobile clickers who bounce instantly on a desktop-only (`>= 800×600`), DSL-centric engineering workbench without a shape toolbar. |
| **2. Paid Search / Paid LinkedIn / Reddit Ads** | Developer ad-blockers exceed 60%–75% in Coral's target cohort; paid ads before general Mermaid flowchart import ships waste capital and signal VC-SaaS desperation rather than Apache-2.0 craft. |
| **3. Enterprise Outbound SDRs & "Book a Demo" Funnels** | Pulls Coral straight into the **Premature Enterprise** trap (SSO, SOC2, Confluence plugins, PDF export, LFM v1.0 `>=$10M` legal reviews on `coralsmol`) before winning bottom-up Staff Engineer champions. |
| **4. Generic "AI Influencer" X/YouTube Sponsorships** | Hype creators pitch *"Generate any architecture in 1 click with AI!"*—attracting low-intent prompt tourists who churn in 30 seconds and poisoning Coral's reputation with HN/`lobste.rs` engineers. |
| **5. Programmatic SEO Diagram Template Farms** | Generating 500 thin *"Free UML / ERD / AWS Diagram Maker"* pages violates Coral's Red-Line Honesty Ledger (ERD is disabled; AWS packs aren't pre-bundled; full ISO UML isn't claimed) and destroys technical trust. |
| **6. Strict C4-Purist & Enterprise Architecture RFPs** | Trying to out-C4 **LikeC4** or **Structurizr** when C4 is explicitly unsupported ([capabilities.md](../../../docs/use/reference/capabilities.md#L80-L81)) creates guaranteed disappointment; win multi-notation teams instead. |
| **7. Short-Form Mobile Video (TikTok / Reels / Shorts)** | 95%+ mobile consumption on an explicitly desktop-only (`R-050`) precision authoring tool guarantees near-100% bounce. |

### Zero-Telemetry Success Metrics (Measuring Traction Without Breaking Local-First Trust)

> [!WARNING]
> **Privacy Invariant:** Coral's local-first promise
> ([why-coral.md](../../../docs/use/explain/why-coral.md#L18-L23)) is a core
> competitive weapon against SaaS modelers. Never inject third-party session
> replay, fingerprinting scripts, or diagram-content telemetry into the
> workbench to appease marketing attribution.

Track early-market traction honestly using **six zero-telemetry,
public-or-aggregate signals** (`[NEED: record T-0 baseline snapshot across all 6
metrics prior to Phase 1]`):

1. **Public Git Footprint ("Living `.coral` Files in the Wild"):** Weekly GitHub
   code search queries for `path:*.coral "@diagram "` and `"@coral-viz/"`
   outside `coreyt/coral`—the single strongest proof that Early Adopters are
   committing `.coral` files into real repos and docs.
2. **Package & Release Archive Velocity:** Weekly npm registry downloads per
   package (`@coral-viz/mcp-server`, `@coral-viz/render`, `@coral-viz/browser`,
   `@coral-viz/viz`, `@coral-viz/language`, `tree-sitter-coral`) + GitHub
   Release `.tgz` asset download counts via the GitHub Releases API.
3. **High-Signal Repo Engagement Ratio:** Ratio of substantive issues,
   discussions, and PRs containing real `.coral` reproductions, notation
   requests, or MCP workflows vs. passive star counts (target: depth of
   technical issue reports from external architects/tool builders).
4. **Cookieless Static Edge Aggregates (Optional, Infrastructure-Level Only):**
   Raw, IP-discarded static HTTP `GET` counts from hosting logs comparing root
   `/` loads vs. `/examples/` catalog asset fetches and `SPEC.md` reads—zero
   cookies, zero client JS trackers, zero diagram inspection.
5. **MCP Ecosystem Adoption:** Confirmed merges in MCP directories, install
   counts where registries report public CLI pulls (e.g., Smithery/npm), and
   public `.mcp.json` / `claude_desktop_config.json` configs on GitHub
   referencing `coral-mcp`.
6. **Peer Evangelism Artifacts ("Dark Social" Pull):** Unprompted citations of
   Coral SVGs or essays in public engineering blogs, ADRs, Hacker News/Reddit
   architecture comment threads ("I switched from Mermaid+Excalidraw to Coral
   for RFCs"), and docs-framework showcases.

---

## Half B: Website Messaging Strategy (What to Say Once They Land)

Every headline, subhead, section spec, and mockup angle below enforces all rules
in `developer-copywriting-cro` (**7-Dimension CRO Hierarchy**, **Three-Question
Gate**, **Unslop Pass** banning *"It's not X, it's Y"*, *"No X, no Y, no Z"*
triads, rhetorical questions, em-dash hero hype, qualifiers, buzzwords, and
invented social proof) and every boundary in Stage 1's **Red-Line Honesty
Ledger**.

## B.1 Traffic-Source Message Match Matrix

| Visitor Persona & Traffic Source | Arriving Mindset & Primary Skepticism | Must See in First `< 5 Seconds` (Above the Fold) | Must Prove in First `< 60 Seconds` (On-Page / Sandbox Action) | Matched CTA Pair |
| :--- | :--- | :--- | :--- | :--- |
| **1. Skeptical Systems / Compiler Innovator**; *(From `lobste.rs`, HN comments, GitHub repo)* | *"Another wrapper around Mermaid or LLM prompt-slop? Show me the actual grammar, layout invariants, license, and where it breaks."* | • Real `@diagram` DSL with `@ (x, y) pinned` + `constraint`; • Explicit `Apache-2.0` + `Language Spec 1.3.0` (`grammar-028.ebnf`); • Zero hype adjectives; visible boundaries | Inspect how authored `@ (x, y)` coordinates stay separate from computed ELK geometry, see a real penetration refusal diagnostic (`Connector "e1" passes through node "c"`), and click straight into `SPEC.md`. | **Primary:** `Open Live Order-Service Sandbox`; **Secondary:** `Read Language Spec 1.3.0` |
| **2. "Mermaid Blew Up My RFC" Early Adopter**; *(From `Show HN`, `r/softwarearchitecture`, Comparison Search)* | *"I have a 20-node system design review Friday. Can I nudge and pin 3 boxes without losing my Git diff—and how do I add shapes if there's no toolbar?"* | • Split DSL + Canvas visual proving `@ (x, y) pinned` survives **Reflow Layout**; • Crisp `hifi` architectural visual craft (`0.2.10` sizing); • Clear **3-Beat Workflow** (`Edit DSL / Ctrl+Alt+N` -> `Drag & Pin` -> `Reflow`) | Open the pre-loaded Order/Commerce Architecture example with zero login, uncomment or add 1 node, click **Reflow Layout**, verify pinned services hold steady, and see SVG/PNG/HTML export options. | **Primary:** `Open Pre-Pinned Architecture Example`; **Secondary:** `Compare vs. Mermaid & Excalidraw` |
| **3. MCP / Coding-Agent Builder**; *(From MCP Registries, `r/ClaudeAI`, `r/LocalLLaMA`, X/Bluesky)* | *"Claude keeps breaking Mermaid syntax and rewriting entire diagram files. Does this give my agent a real validator/renderer without cloud API keys?"* | • Explicit `@coral-viz/mcp-server` (`coral-mcp`) stdio callout; • 7 deterministic tools (`validate`, `check_conformance`, `layout`, `render`); • Clear split: Apache-2.0 `coral-mcp` vs. opt-in browser `coralsmol` | Copy verified `mcpServers` config + install command (`Node >= 24.19.0`), inspect a 3-line byte-preserving agent diff where human `@ (x, y) pinned` nodes stay untouched, and verify SVG output. | **Primary:** `Copy coral-mcp Setup`; **Secondary:** `Test Staged Edit Flow in Workbench` |
| **4. Docs-as-Code / React SDK Embedder**; *(From VitePress/Astro, `@xyflow/react`, npm)* | *"Do I have to bundle a 50 MB WASM binary or whole editor just to render `.coral` diagrams cleanly in our docs portal or React 19 app?"* | • Modular 6-package architecture (`language`, `render`, `browser`, `viz`, `mcp-server`, `tree-sitter-coral`); • Shadow-root isolated HTML/SVG embeds; • Permissive `Apache-2.0` license | Scan the 6-package chooser table, verify exact runtime peers (`Node >= 24.19.0`, `React 18.3/19`, `@xyflow/react 12`), and inspect a 6-line `@coral-viz/browser` or `@coral-viz/render` code block. | **Primary:** `Choose Your @coral-viz Package`; **Secondary:** `Inspect Live Browser Render` |

---

## B.2 Core Positioning Hierarchy & Three-Question-Gate Audit

### Canonical Master Positioning Thesis
**Coral is an Apache-2.0, local-first diagram workbench and TypeScript toolchain
where human-readable `.coral` text and direct canvas actions edit one shared
document, preserving `@ (x, y)` pins and spatial constraints across
deterministic ELK auto-layout and MCP agent updates.**

### Three Core Pillars (`Mechanism -> Outcome -> Falsifiable Proof` + 3-Question Audit)

| Core Pillar | Shipped Mechanism $\rightarrow$ Outcome $\rightarrow$ Proof | Q1: Can an engineer picture it immediately? | Q2: Falsifiable in 60 seconds? | Q3: Impossible for Mermaid, D2, or Excalidraw to write? |
| :--- | :--- | :--- | :--- | :--- |
| **Pillar 1: Co-Primary Text + Canvas with Pinned Reflow Survival** | **Claim:** *Drag anchor nodes on the canvas to write `@ (x, y) pinned` into your `.coral` source; unpinned nodes auto-layout around them on Reflow while computed coordinates stay out of Git diffs.*; **Proof:** [grammar-028.ebnf](../../../packages/language/spec/grammar-028.ebnf#L133-L148), [lay-out-and-reflow.md](../../../docs/use/how-to/lay-out-and-reflow.md#L19-L21) | **Yes.** Left pane shows `.coral` text; right pane shows dragged node acquiring `@ (240, 90) pinned` while surrounding nodes reflow around it. | **Yes.** Drag 1 node in the hosted workbench, click **Pin**, add 1 new service in text, run **Reflow Layout**, and inspect the 1-line source diff. | **Yes.** Mermaid OSS has zero canvas coordinate pinning in Markdown; D2 shut down D2 Studio and shifts unpinned nodes across random seeds; Excalidraw dumps every pixel into JSON with zero text-DSL auto-reflow. |
| **Pillar 2: Obstacle-Verified Orthogonal Routing & Refusal Diagnostics** | **Claim:** *Shared ELK + obstacle routing sizes captioned glyphs without ballooning, retries blocked paths at `1.5×` spacing, and refuses authored routes that cut through a box with a named diagnostic.*; **Proof:** [CHANGELOG.md](../../../CHANGELOG.md#L12-L46) (`captionedStencilFrame029`, `layout.route.retried`) | **Yes.** Orthogonal lines stepping cleanly around captioned service/model icons, or flagging `Connector "e1" (a → b) passes through node "c"`. | **Yes.** Add a 70-character label to an `@diagram aiml` model node or author a `route edge` waypoint straight through a neighbor node and check the Diagnostics panel. | **Yes.** Mermaid/Dagre and Graphviz routinely draw edges straight through sibling boxes and labels silently; Excalidraw and D2 publish no formal penetration-refusal diagnostic contract. |
| **Pillar 3: Byte-Preserving AI Plans & 7-Tool Stdio MCP** | **Claim:** *`@coral-viz/mcp-server` validates syntax, checks bounded notation rules, computes layout, and renders SVGs locally over stdio, while editor `coral-plan/1` diffs keep existing canvas nodes in place as one Undo step.*; **Proof:** [mcp-server.md](../../../docs/embed/reference/mcp-server.md#L6-L15), [CHANGELOG.md](../../../CHANGELOG.md#L62-L68) | **Yes.** Coding agent calling `coral_validate` + `coral_render` on a `.coral` file without rewriting untouched comments or shifting pinned boxes. | **Yes.** Run `coral-mcp` against a sample `.coral` file (or inspect a staged `coral-plan/1` review in the workbench) and verify untouched bytes + `Ctrl/Cmd+Z` 1-step Undo. | **Yes.** Mermaid MCP wrappers still rely on LLMs regenerating fragile Markdown without inline pins; Eraser's MCP ties into a proprietary cloud SaaS ($45/mo after 3 files); Excalidraw MCP is one-way JSON canvas generation. |

---

## B.3 Full Landing Page Narrative Blueprint (Section-by-Section Spec)

Ordered strictly by the **7-Dimension Page CRO Hierarchy** (5-Second Clarity
$\rightarrow$ Message Match $\rightarrow$ Zero-Friction CTA $\rightarrow$
Scannable Hierarchy $\rightarrow$ Authentic Technical Proof $\rightarrow$
Proactive Objection Handling $\rightarrow$ Friction Elimination). Keep body copy
measure at `60–65ch` max, alternating terse declarative copy with inspectable
code and rendered SVGs.

```mermaid
flowchart TD
    S1["1. Above-the-Fold Hero + Pre-Loaded Sandbox CTA (5s Clarity, Max 2 Actions)"] --> S2["2. 15-Second Proof Block (Saved @diagram Order Service + Pinned Reflow Diff)"]
    S2 --> S3["3. Workflow & Capability Clarity Strip (Resolves All 5 Bounce Triggers Upfront)"]
    S3 --> S4["4. Three Technical Pathways (Workbench | coral-mcp | 6 Modular Packages)"]
    S4 --> S5["5. Radical Honesty Block: When NOT to Use Coral (Mermaid, Excalidraw, LikeC4, Miro, Typst)"]
    S5 --> S6["6. Proactive Skeptic FAQ + Spec Footer (Top 6 Objections Answered Falsifiably)"]

    style S1 fill:#f7e7e2,stroke:#9e3728,stroke-width:2px,color:#1c2530
    style S2 fill:#f7e7e2,stroke:#9e3728,stroke-width:2px,color:#1c2530
    style S3 fill:#f4f6f8,stroke:#5b6877,stroke-width:1.5px,color:#1c2530
    style S4 fill:#f4f6f8,stroke:#5b6877,stroke-width:1.5px,color:#1c2530
    style S5 fill:#eef5f0,stroke:#2d6a4f,stroke-width:2px,color:#1c2530
    style S6 fill:#f4f6f8,stroke:#5b6877,stroke-width:1.5px,color:#1c2530
```

### Section 1: Above-the-Fold Hero & Zero-Account CTA Architecture
- **Top Utility Nav (Minimal, Technical):** `Coral 0.2.10` · `Examples` · `Docs`
  · `Language Spec 1.3.0` · `Packages & MCP` · `GitHub (Apache-2.0)`
- **Master Headline:**
  `Write clean diagram DSL. Drag and pin key nodes on the canvas. Reflow`
  `without losing your layout.`
- **Master Subhead (`<= 65ch` lines):**
  `Coral is an Apache-2.0, local-first diagram workbench and TypeScript engine`
  `where text and canvas edit one .coral source file. Authored @ (x, y) pins`
  `and spatial constraints survive ELK auto-layout and MCP agent updates, while`
  `obstacle-verified orthogonal routing refuses lines that cut through nodes.`
- **CTA Pair (Strictly 2 Actions — Zero Account Gates):**
  - **Primary CTA (High-Contrast Solid):** `Open Live Order-Service Example`
    *(Micro-caption directly beneath button:
    `Opens pre-loaded in Chrome (>= 800×600) · Local browser storage, zero signup`)*
  - **Secondary CTA (Quiet Technical Outline):** `Read Language Spec & GitHub`
    *(With inline anchor jump links below for toolsmiths:
    `Jump to coral-mcp setup ↓` · `Jump to 6 npm packages ↓`)*
- **Factual Proof Strip (Replaces Fake Logos/Testimonials):**
  `Apache-2.0 Core & 6 Packages` · `10 Visual Notations + Custom @symbol SVGs` ·
  `7-Tool Stdio MCP Server` · `6-Family ASCII / MonoTrue Output`

---

### Section 2: The `<15-Second` Interactive / Side-by-Side Proof Block
- **Section Heading:**
  `Add a service in Git. Run Reflow. Watch your pinned anchors hold.`
- **Interactive Mechanism (Using `@coral-viz/browser` or Two-State Toggle):**
  Show a real saved `@diagram architecture` document (derived from
  `./scratch/coral-assets/order-service.coral`) with an interactive **[State A:
  Initial 4-Node Diagram]** $\leftrightarrow$ **[State B: After Adding `dlq` +
  Clicking Reflow]** toggle:
  ```coral
  @diagram architecture
  layout [algorithm: layered, direction: RIGHT, nodeNode: 48, layerSpacing: 72]

  client service as "Web App" @ (0, 90) pinned
  api service as "Orders API" @ (240, 90) pinned
  orders database as "Orders DB" @ (500, 0) pinned
  worker service as "Order Worker"
  + dlq queue as "Dead-Letter Queue"

  request = client -> api [data] as "request"
  save = api -> orders [data] as "write"
  dispatch = api -> worker as "dispatch"
  update = worker -> orders [data] as "update"
  + fail = worker -> dlq as "max retries"
  + constraint dlq_below: node dlq below node worker [gap: 40]
  ```
- **Three Callout Annotations Pointing Directly to the Rendered Canvas & Diff:**
  1. **Authored vs. Computed Geometry:** `client`, `api`, and `orders` stay
     locked at `(0, 90)`, `(240, 90)`, and `(500, 0)`. `worker` and `dlq` carry
     zero coordinate noise in Git because ELK computes unpinned positions in
     view state.
  2. **Obstacle-Verified Orthogonal Routing (`0.2.10`):** Connectors exit
     captioned glyphs cleanly (`captionedStencilFrame029`), retry blocked
     corridors at `1.5×` spacing (`layout.route.retried`), and refuse authored
     routes that penetrate a box (`Connector "fail" (worker → dlq) passes
     through node "orders"`).
  3. **One Shared Document:** Dragging `worker` on the canvas writes `@ (x, y)`
     onto line 7 while preserving your `//` comments, indentation, and quote
     style byte-for-byte. *(Note for SDK integrators:
     `@coral-viz/language/parser` separately supports explicit `@graph` GraphIR
     interchange files.)*

---

### Section 3: Resolving All 5 Early Adopter Bounce Triggers Right on the Page

Instead of hiding Coral's opinionated UX choices in buried docs where first-time
users trip over them, turn all **five Stage 1 Bounce Triggers** into explicit,
visual product onboarding blocks:

| Stage 1 Bounce Trigger | On-Page Visual / Copy Treatment | Exact User-Facing Copy (Pre-Vetted, Zero Slop) |
| :--- | :--- | :--- |
| **1. No Docked Shape Palette on Canvas** | **3-Step Horizontal "How Authoring Works" Strip** right below the Proof Block (`1. Declare` $\rightarrow$ `2. Pin & Align` $\rightarrow$ `3. Reflow`). | *"Coral omits a drag-and-drop shape sidebar by design so every node starts with a clean semantic ID. Add objects by typing one line (`api service as "Orders API"`) or pressing `Ctrl/Cmd+Alt+N` (**Command Palette -> Create Node**), then drag, pin, connect ports, and adjust external label handles directly on the canvas."* |
| **2. `route edge` vs. Canvas Bend Dragging** | Compact code + visual callout inside the Routing card. | *"Automatic obstacle routing handles 95% of orthogonal paths as you drag and pin nodes. When a specific connection needs a surgical bend in saved `.coral` source, declare a named `route edge` waypoint block (`bend = waypoint relative to first offset (20, 0)`) that survives every future Reflow."* *(Notes GraphIR interchange documents admit canvas waypoint controls separately.)* |
| **3. Mermaid Sequence-Only Editable Conversion** | Explicit **"Bringing Existing Diagrams"** badge/panel next to the Sandbox CTA. | *"Today, Coral converts supported **Mermaid Sequence** diagrams (`messages`, pre-message `notes`, successive flat `alt`/`loop`/`opt`) directly into verified, editable `.coral` source. Mermaid flowcharts/class diagrams, PlantUML, and Graphviz DOT open for preview and bounded GraphIR import with explicit loss diagnostics while general editable Mermaid flowchart conversion is in development."* |
| **4. Vendor Cloud Icons & Notation Scope** | **"10 Notations + Self-Contained Custom SVGs (`@symbol`)"** showcase card showing `@coralVersion "0.2.9"`. | *"Author across 10 tested visual notations (`architecture`, `flowchart`, `aiml`, `data-engineering`, `bpmn`, `uml-sequence`, `uml-class`, `code`, `block`, `sketch`) plus 6-family ASCII/MonoTrue output. Need AWS, CNCF, or internal platform icons? Import any SVG via **My Icons** to embed SHA-verified `@symbol` definitions and typed ports directly inside your `.coral` file—zero broken external image URLs."* |
| **5. `coral-mcp` (Apache-2.0) vs. `coralsmol` (Alpha LFM v1.0)** | **Two-Column AI Architecture Split** inside the AI/Agent section (Production MCP prominently left; Experimental Browser Lab right). | **Left (`@coral-viz/mcp-server` — Apache-2.0, Production Stdio):** *"Pair Claude Code, Cursor, or any MCP host with 7 deterministic validation, conformance, layout, and SVG rendering tools across all enabled notations."*; **Right (`coralsmol` — Experimental Browser Lab, LFM Open License v1.0):** *"Opt-in ~219 MB WebGPU local model in Preferences for alpha 5-kind flowchart edits (`coral-plan/1` staged review, 1-step Undo; ~1.2 GB RAM; non-Apache LFM v1.0 license excludes >=$10M revenue orgs)."* |

---

### Section 4: Three Technical Pathways ("Start in 30 Seconds")
Render as three clean, equal-height engineering cards (or tabbed terminal/code
inspector) with copyable commands matching **Pre-Launch Gate 2**:

1. **Path A — Use the Local-First Web Workbench**
   - *Who it's for:* Staff Engineers, Architects, and Technical Writers
     authoring RFCs, ADRs, and design docs.
   - *Facts:* Hosted at `coreyt.github.io/coral/` for desktop Chrome (`>=
     800×600`). Documents, crash recovery, and **My Icons** stay in browser
     storage and local `.coral` files. Exports verified SVG, PNG, JPEG,
     shadow-isolated HTML, GraphIR, and ASCII/MonoTrue text.
   - *Action:* `Browse 10 Editable Examples ->`
2. **Path B — Connect Coding Agents via `@coral-viz/mcp-server`**
   - *Who it's for:* Teams using Claude Code, Cursor, Windsurf, or custom MCP
     agents to keep diagrams synced with PRs.
   - *Snippet:* Show exact verified install (`Node.js >= 24.19.0`) +
     `mcpServers` stdio config (`coral-mcp`) + the 3-tool verification loop
     (`coral_validate` $\rightarrow$ `coral_check_conformance` $\rightarrow$
     `coral_render`).
   - *Action:* `Read MCP Server Reference ->`
3. **Path C — Embed Modular Apache-2.0 Packages**
   - *Who it's for:* Docs-platform authors, IDP teams, and React developers.
   - *Package Selector Table:*
     - `@coral-viz/browser`: Drop-in ESM/IIFE & shadow-DOM custom element (zero
       React required).
     - `@coral-viz/render`: DOM-free layout + SVG/HTML/ASCII rendering (`Node >=
       24.19.0`).
     - `@coral-viz/viz`: Interactive React `18.3`/`19` + `@xyflow/react` `12`
       editor components.
     - `@coral-viz/language` & `tree-sitter-coral`: Normative
       parser/printer/diagnostics & native syntax grammar (Python + C/C++ build
       tools required for Tree-sitter).
   - *Action:* `Explore Package & API Docs ->`

---

### Section 5: The "When NOT to Use Coral" Honesty Block

> [!NOTE]
> **Why This Block Converts Senior Engineers:** On Hacker News and `lobste.rs`,
> explicit scope boundaries act as a high-pass filter for trust. Telling an
> engineer when a competitor is the better tool makes every claim *above* this
> section 10x more believable.

**Exact On-Page Section Copy:**

#### When another tool is the better fit today
Coral `0.2.15` is built for living technical diagrams that need readable Git
diffs, pinned spatial stability, and deterministic routing. Pick a different
tool when your workflow needs:
- **A 5-node inline diagram in a GitHub `README.md` with zero build or export
  step:** Use **Mermaid**. GitHub renders fenced `mermaid` blocks natively;
  Coral commits `.coral` source alongside exported `.svg`/`.png` or
  `@coral-viz/browser` embeds.
- **Freehand tablet sketching or unstructured whiteboard workshops:** Use
  **Excalidraw** (for solo/OSS sketching) or **Miro / FigJam** (for 30-person
  live cursor workshops). Coral has no mobile browser support, freehand pen
  tool, or real-time multiplayer cursors today.
- **A multi-zoom, repo-wide relational C4 software catalog:** Use **LikeC4** or
  **Structurizr**. Coral's `0.2.14` `@diagram architecture` supports
  single-document system, container, component, and boundary architecture
  diagrams and `@diagram infrastructure` covers cloud topologies, while
  LikeC4/Structurizr specialize in multi-view hierarchical C4 workspaces.
- **Legacy Chen ERD notation or full external ISO/OMG UML/BPMN certification:**
  Coral `0.2.14` ships Crow's Foot `@diagram erd` (`columns { pk/fk/uk/null }`,
  `||--o{`) and explicitly retires Chen (`coral.erd.chen.retired`); notation
  checks certify bounded `coral-bounded-profile` inventories rather than full
  OMG/ISO standards.
- **Direct vector PDF output without a browser print step:** Native PDF export
  is postponed; Coral users export standalone shadow-isolated HTML and print to
  PDF, or use **Typst (`CeTZ`/`Fletcher`)** for LaTeX/PDF academic typesetting.

---

### Section 6: Proactive Skeptic FAQ (Top 6 Engineering Objections + Falsifiable Answers)

1. **Why learn Coral DSL instead of sticking with Mermaid + Excalidraw?**
   Mermaid works until ~12–15 nodes, when Dagre layout flips subgraphs and
   routes arrows over labels with zero way to pin a node in portable Markdown.
   Exporting Mermaid into Excalidraw is a one-way trapdoor: your text DSL dies,
   and moving one box creates hundreds of lines of `.excalidraw` JSON diff
   noise. Coral keeps one compact `.coral` text file in Git while letting you
   drag and `pinned`-lock key nodes on the canvas so auto-layout works *around*
   your mental model.
2. **What happens to my manual canvas layout when I edit text or run Reflow?**
   Coral distinguishes omitted positions from authored geometry in
   [grammar-028.ebnf](../../../packages/language/spec/grammar-028.ebnf#L133-L148).
   Any node with `@ (x, y) pinned`, any `constraint` (`above`, `below`,
   `left of`, `right of`, group `inset`), any `arrange row/column`, and any
   named `route edge` waypoint survives **Reflow Layout**. Unpinned nodes
   recalculate cleanly around them, and computed-only positions stay out of your
   saved file. If a required constraint conflicts, Coral refuses the new layout
   atomically and keeps your prior verified view.
3. **How do AI coding agents edit Coral without hallucinating syntax or wiping
   my layout?**
   Instead of asking an LLM to regenerate an entire diagram blind, connect
   `@coral-viz/mcp-server` (`coral-mcp`) over stdio. Your agent validates source
   (`coral_validate`), checks bounded notation rules
   (`coral_check_conformance`), computes ELK layout (`coral_layout`), and
   renders obstacle-verified SVGs (`coral_render`). Inside the web editor, the
   `coral-plan/1` pipeline stages semantic edits for human review, preserves
   unrelated source bytes, keeps existing canvas nodes in place, and applies
   changes as a single Undo step.
4. **Can I import my existing Mermaid, PlantUML, or Graphviz DOT files?**
   Supported **Mermaid Sequence** diagrams (`messages`, pre-message participant
   `notes`, and successive flat `alt`, `loop`, or `opt` fragments) convert
   directly into reparse-verified, editable `.coral` source. Unsupported
   sequences fail loudly (`mcp.coral028.import.unsupported`) rather than
   silently dropping messages. Mermaid flowcharts/class diagrams, PlantUML, and
   DOT open for preview and bounded GraphIR JSON import with explicit loss
   diagnostics; general deterministic Mermaid-to-editable-Coral conversion is in
   active development.
5. **Where are my diagrams stored, and is all of Coral Apache-2.0?**
   The web workbench at `coreyt.github.io/coral/` loads over HTTPS and stores
   your documents, crash-recovery state, and **My Icons** SVG library locally in
   your browser and the `.coral` files you save—ordinary editing never uploads
   diagrams to a server. The workbench and all six public packages (`language`,
   `render`, `browser`, `viz`, `mcp-server`, `tree-sitter-coral`) are
   **Apache-2.0**. The optional, experimental browser-only `coralsmol` model
   (off by default in Preferences) is a separate ~`219 MB` Hugging Face download
   under the **LFM Open License v1.0** (which excludes commercial organizations
   at or above `$10M` annual revenue).
6. **What are the exact runtime and browser requirements for `0.2.9` /
   `0.2.10`?**
   The hosted workbench targets desktop **Chrome (`>= 800×600`**, wide layout at
   `1440×900`); mobile browsers are unsupported, and Firefox, Safari, Edge, and
   screen readers are currently experimental/untested. There is no offline PWA
   shell or VS Code extension yet. The JavaScript/TypeScript packages require
   **Node.js `>= 24.19.0`** on Linux x64, Windows x64, or macOS arm64;
   `@coral-viz/viz` pairs with React `18.3`/`19` and `@xyflow/react` `12`; and
   `tree-sitter-coral` compiles a native addon requiring Python plus platform
   C/C++ build tools.

---

## B.4 Red-Line Copy Guardrails ("Don't Say This $\rightarrow$ Say This Instead")

Stage 3 copywriters and channel authors must run every draft against this 12-row
guardrail table before shipping:

| Trap Category | ❌ NEVER Write This (Slop / Red-Line Violation) | ✅ ALWAYS Write This Instead (Falsifiable & Unslopped) | Why the Left Column Fails |
| :--- | :--- | :--- | :--- |
| **1. AI Contrast Cliché** | *"Coral isn't just a diagramming tool—it's a next-generation visual intelligence platform."* | *"Coral edits one `.coral` file from both a text DSL pane and an interactive React Flow canvas."* | Violates banned `"It's not just X, it's Y"` AI tell + em-dash hype + empty buzzwords. |
| **2. Negative Triad Cliché** | *"No accounts. No cloud lock-in. No broken layouts."* | *"Runs in desktop Chrome with local browser storage, Apache-2.0 source ownership, and `@ (x, y) pinned` coordinates that survive auto-layout."* | Violates banned `"No X, no Y, no Z"` repetitive triad pattern; replaces slogans with concrete mechanisms. |
| **3. Rhetorical Question Opener** | *"Tired of Mermaid blowing up your architecture diagrams? Meet Coral."* | *"Add a node to a 20-service `.coral` architecture and run Reflow Layout while your `@ (x, y) pinned` anchors hold their exact coordinates."* | Violates banned self-answered rhetorical question rule; shows the mechanism in `< 5 seconds`. |
| **4. Foreign Import Overclaim** | *"Seamlessly convert all your Mermaid, PlantUML, and Graphviz diagrams into Coral in one click!"* | *"Convert supported Mermaid sequence diagrams into verified editable `.coral` source, or preview Mermaid, PlantUML, and DOT with explicit loss diagnostics."* | Uses banned word *"seamlessly"* and triggers Bounce Trigger #1 (`mcp.coral028.writer.unavailable` on flowcharts). |
| **5. Canvas Toolbar Assumption** | *"Drag and drop shapes from the sidebar and bend any connector line with your mouse."* | *"Create nodes via DSL or `Ctrl/Cmd+Alt+N`, drag nodes on the canvas to author `@ (x, y)` pins, and override specific connector bends with `route edge` blocks."* | Coral has no shape palette and saved `@diagram` routes edit via `route edge` in DSL (Bounce Triggers #2 & #3). |
| **6. Cloud Icon & C4 Precision** | *"Includes multi-zoom C4 workspace drill-down, Chen ERD, and pre-bundled proprietary AWS/GCP trademark logos."* | *"Edition `0.2.14` ships expanded `@diagram architecture`, dedicated cloud `@diagram infrastructure` (Apache-2.0 glyphs + `convert-cloud-icons.mjs` for official vendor SVGs via **My Icons**), and Crow's Foot `@diagram erd`."* | Distinguishes Coral's single-document architecture/cloud/Crow's Foot support cleanly from LikeC4 workspaces, retired Chen ERD, and vendor trademark bundling. |
| **7. Licensing Blur (`coralsmol`)** | *"100% Apache-2.0 open source, including our built-in local WebGPU AI copilot!"* | *"The workbench and all 6 packages (`@coral-viz/*`, `tree-sitter-coral`) are Apache-2.0. The opt-in alpha browser model (`coralsmol`, flowcharts only) uses the LFM Open License v1.0."* | Hiding LFM v1.0's `$10M` revenue cap or alpha 5-kind limit destroys Innovator and legal trust instantly. |
| **8. `coral_generate` Misframing** | *"Our MCP server uses AI to generate any architecture diagram from natural language."* | *"`@coral-viz/mcp-server` gives coding agents like Claude Code 7 deterministic tools to validate, check conformance, lay out, and render `.coral` diagrams (`coral_generate` uses deterministic heuristics)."* | `coral_generate` is heuristic, not an LLM ([mcp-server.md](../../../docs/embed/reference/mcp-server.md#L8)); the real agent magic is the deterministic verification loop. |
| **9. Offline / PWA Overclaim** | *"Works 100% offline anywhere—even on your iPad on a plane."* | *"Online-hosted for desktop Chrome (`>= 800×600`); your diagrams stay in browser-local storage and saved `.coral` files without uploading to a server."* | Offline PWA mode was retired (`sw.js` retires `0.2.5`), and mobile browsers are unsupported (`R-050`). |
| **10. Unverified `npx` / Node Floor** | *"Just run `npx coral-mcp` on any Node 18 machine!"* | *"Requires Node.js `>= 24.19.0`. Install `@coral-viz/mcp-server` from public npm (`npm install @graph-ir/core @coral-viz/language @coral-viz/render @coral-viz/mcp-server`) or verify `npx -y @coral-viz/mcp-server` / `npx -y --package=@coral-viz/render -- coral` (`0.2.17`)."* | Cuts banned qualifier *"just"* and enforces the real `Node >= 24.19.0` floor alongside `0.2.15`/`0.2.17` public npm reality. |
| **11. Standards Overclaim** | *"Certify full OMG UML 2.5 and ISO BPMN 2.0 compliance automatically."* | *"Run `typical` or `strict` checks against Coral's versioned `coral-bounded-profile` notation rulesets, reporting exact findings and unverified obligations."* | Explicitly prohibits claiming full external ISO/UML/BPMN conformance. |
| **12. Fake Social Proof / Benchmarks** | *"Trusted by thousands of architects to cut diagramming time by 80%."* | *"Scores `96.91 / 100` (`12/12` Tier-1 pass, `0` hard defects) across Coral's 12-case competitor benchmark vs. Graphviz `68.80`, PlantUML `67.15`, and Mermaid `34.43` (`89` defects), backed by Language Spec 1.3.0."* | Never invent user counts or percentages; cite Coral's actual published `0.2.14` competitor benchmark and spec artifacts. |

---

## B.5 Four Distinct Strategic Messaging Angles (Handoff Brief for Stage 3 Website Mockups)

> [!IMPORTANT]
> **Instructions for Stage 3 Copywriter & Visual Designer:** Do not create four
> cosmetic color swaps of the same page. Each direction below targets a distinct
> psychological entry wedge within Coral's Early Market (**Innovators** and
> **Early Adopters**), with a distinct visual hierarchy, proof centerpiece, and
> locked hero copy that has already passed the **Three-Question Gate** and
> **Unslop Audit**. Every mockup MUST use authentic saved `@diagram`
> (`0.2.8`/`0.2.9`) Coral DSL syntax and include the **3-Beat Workflow cue** and
> **"When NOT to Use Coral"** honesty block.

---

### Mockup Angle 1: "The Pinned-Reflow Workbench" (Primary Staff-Engineer / RFC Wedge)
- **Target Emphasis:** **Early Adopters** — Staff & Principal Engineers writing
  Git-backed RFCs and ADRs who are sick of the Mermaid-to-Excalidraw one-way
  trapdoor.
- **UX & Aesthetic Direction:** Crisp architectural drafting studio (`#f8f9fa`
  warm paper light / `#12161c` slate dark, terracotta `#9e3728` accents). Above
  the fold is dominated (`65%` viewport height) by an interactive split-pane
  **Live Reflow Comparison**: left pane shows 14 lines of
  `@diagram architecture` Order Service source with three `@ (x, y) pinned`
  badges highlighted; right pane shows the rendered `hifi` SVG canvas with an
  interactive `[+ Insert Dead-Letter Queue & Reflow]` toggle button that
  animates unpinned nodes shifting cleanly while pinned nodes show locked anchor
  crosshairs.
- **Locked Hero Headline:**
  `Edit diagrams in text and on the canvas. Keep pinned positions through`
  `auto-layout.`
- **Locked Hero Subhead:**
  `Coral stores clean DSL prose and exact @ (x, y) coordinates in one local`
  `.coral file. Drag anchor services into place, add new edges in Git, and run`
  `deterministic ELK reflow without scrambling your layout.`
- **Primary CTA:** `Open Live Order-Service Example` *(Sub-note:
  `Chrome desktop · Local storage, zero login`)*
- **Secondary CTA:** `Compare Coral vs. Mermaid & Excalidraw`
- **Proof Centerpiece:** Interactive **Before / After Reflow Diff** + **3-Beat
  Workflow Strip** (`Type DSL or Ctrl/Cmd+Alt+N` $\rightarrow$ `Drag & Pin`
  $\rightarrow$ `Reflow Layout`) + Git PR diff comparing a 3-line `.coral` edit
  against 400+ lines of `.excalidraw` JSON churn.
- **3-Question & Unslop Audit:**
  - *Pictureable?* Yes — split text + canvas with locked pins surviving layout
    recomputation.
  - *Falsifiable in 60s?* Yes — 1 click opens the Order-Service example to drag,
    pin, add a node, and run Reflow.
  - *Unique vs. Mermaid/D2/Excalidraw?* Yes — isolates inline `@ (x, y)` canvas
    pinning + deterministic ELK reflow on a single `.coral` file.
  - *Unslop Clean?* Zero banned words, zero triads, zero em-dashes, zero
    rhetorical questions.

---

### Mockup Angle 2: "The Deterministic Diagram Specification" (Systems / Compiler Innovator Wedge)
- **Target Emphasis:** **Innovators** — Compiler/DSL engineers, `lobste.rs` / HN
  systems purists, and SDK embedders who trust formal specifications (`SQLite` /
  `Typst` / `Pikchr` aesthetic) over UI chrome.
- **UX & Aesthetic Direction:** High-density, monospace-forward engineering
  specification sheet. Opens with a clean two-column technical dossier: left
  column states the language contract, license, and **Authored Intent vs.
  Computed View-State Truth Table**; right column embeds a live three-tab
  **Compiler & Router Inspector** (`Tab 1: grammar-028.ebnf Spatial Tiers` |
  `Tab 2: Captioned Stencil Contour Routing (151×172 vs 354×461)` |
  `Tab 3: Penetration Refusal Diagnostic` showing
  `Connector "e1" (a → b) passes through node "c"` + live **MonoTrue ASCII**
  output toggle).
- **Locked Hero Headline:**
  `One EBNF-specified .coral file for authored DSL, @ (x, y) canvas pins, and`
  `obstacle-verified routing.`
- **Locked Hero Subhead:**
  `Coral separates authored spatial intent from computed view geometry across`
  `its Apache-2.0 parser, browser workbench, React editor, and stdio MCP server.`
  `Unroutable authored paths fail with named diagnostics instead of drawing`
  `lines through boxes.`
- **Primary CTA:** `Inspect Live DSL & Diagnostics Sandbox`
- **Secondary CTA:** `Read Language Specification 1.3.0`
- **Proof Centerpiece:** **Normative Architecture Matrix** mapping all 6
  packages (`@coral-viz/language`, `render`, `browser`, `viz`, `mcp-server`,
  `tree-sitter-coral`) + live toggle switching the exact same
  `@diagram flowchart` between `hifi` SVG, `lowfi` SVG, and **MonoTrue / ASCII
  character output**.
- **3-Question & Unslop Audit:**
  - *Pictureable?* Yes — an EBNF `.coral` source file driving pinned nodes,
    orthogonal obstacle routes, and explicit diagnostic errors.
  - *Falsifiable in 60s?* Yes — inspect `SPEC.md` or trigger an authored
    collision diagnostic in the sandbox immediately.
  - *Unique vs. Mermaid/D2/Excalidraw?* Yes — none combine an EBNF spec, inline
    `@ (x, y)` canvas pins, penetration-refusal diagnostics, and MonoTrue ASCII
    with React Flow parity.
  - *Unslop Clean?* Zero marketing adjectives, zero banned patterns, pure
    mechanism.

---

### Mockup Angle 3: "The Agent-Safe Diagram Compiler" (MCP & AI-Engineering Lead Wedge)
- **Target Emphasis:** **MCP Builders (Innovators)** & **AI-Augmented
  Engineering Leads (Early Adopters)** using Claude Code, Cursor, or Windsurf
  who want coding agents to update system diagrams during PRs without syntax
  crashes or full-file rewrites.
- **UX & Aesthetic Direction:** Dark-first developer terminal + staged semantic
  diff workbench. Hero displays a three-stage horizontal pipeline: **`1. Agent
  Tool Call (coral-mcp stdio)`** $\rightarrow$ **`2. Staged Semantic Diff (3
  lines added, existing @ (x, y) pins kept in place)`** $\rightarrow$ **`3.
  Verified Obstacle-Routed SVG`**. Below the fold clearly separates Apache-2.0
  `@coral-viz/mcp-server` (7 deterministic tools, all notations) from the opt-in
  browser `coralsmol` lab experiment (LFM v1.0, 5-kind flowcharts).
- **Locked Hero Headline:**
  `Give Claude Code and Cursor a deterministic diagram compiler that preserves`
  `your manual layout.`
- **Locked Hero Subhead:**
  `@coral-viz/mcp-server exposes seven stdio tools to validate syntax, check`
  `bounded notation rules, compute ELK geometry, and render SVGs locally under`
  `Apache-2.0. Human @ (x, y) pins and spatial constraints stay intact across`
  `agent edits.`
- **Primary CTA:** `Copy coral-mcp Setup & Test Sample`
- **Secondary CTA:** `Open Pre-Pinned Workbench Example`
- **Proof Centerpiece:** Interactive **7-Tool MCP Inspector** (click each
  tool—`coral_validate`, `coral_check_conformance`, `coral_layout`,
  `coral_render`, `coral_convert`, `coral_explain`, `coral_generate`—to inspect
  real JSON input/output payloads and error envelopes like
  `mcp.coral028.import.unsupported`) alongside a visual walkthrough of the
  editor's **`coral-plan/1` 1-Step Undo Review** UI.
- **3-Question & Unslop Audit:**
  - *Pictureable?* Yes — Claude Code/Cursor calling stdio compiler tools while
    pinned canvas boxes stay locked.
  - *Falsifiable in 60s?* Yes — run `coral-mcp` on the sample `.coral` file or
    test staged review in the workbench.
  - *Unique vs. Mermaid/D2/Excalidraw?* Yes — combines a 7-tool Apache-2.0 stdio
    MCP server with inline `@ (x, y)` pin preservation and bounded conformance
    checks.
  - *Unslop Clean?* Zero AI buzzword soup ("magical copilot", "supercharge");
    explicit about deterministic heuristics and LFM v1.0 boundaries.

---

### Mockup Angle 4: "Living Multi-Notation Docs in Git" (Solutions Architect & Docs-as-Code Wedge)
- **Target Emphasis:** **Early Adopters** — Pragmatic Solutions, Data, and AI
  Platform Architects plus DevRel/Docs owners who are priced out of
  `$45–$80/editor/mo` cloud SaaS modelers (Eraser, IcePanel) or barred by
  InfoSec from uploading internal system topologies to third-party clouds.
- **UX & Aesthetic Direction:** Bright, editorial engineering documentation
  portal (inspired by Stripe Docs / Astro / VitePress). Hero features an
  interactive **Multi-Notation & Custom-SVG Switcher** with 5 live tabs
  (`Architecture` | `AI/ML Pipeline` | `Data Engineering` | `UML Sequence` |
  `Custom @symbol SVG (0.2.9)`), each showing its exact `.coral` source
  alongside Light/Dark and `hifi`/`lowfi` shadow-isolated rendered output, plus
  a badge highlighting **`$0` Apache-2.0 · Local Browser & Git Ownership**.
- **Locked Hero Headline:**
  `Author architecture, sequence, and AI pipeline diagrams locally in Git with`
  `pin-safe auto-layout.`
- **Locked Hero Subhead:**
  `Ten visual notations, self-contained @symbol custom SVGs, and shadow-isolated`
  `HTML and SVG exports in an Apache-2.0 browser workbench. Your system topology`
  `stays in local files and pull requests rather than vendor clouds.`
- **Primary CTA:** `Explore 10 Notation Examples in Workbench`
- **Secondary CTA:** `Embed @coral-viz/browser in Docs`
- **Proof Centerpiece:** **30-Second "Bring Your Own SVG" (`@coralVersion
  "0.2.9"` / My Icons) Interactive Card** showing how an internal platform or
  CNCF icon embeds directly inside a `.coral` file with typed `in`/`out` ports
  and SHA-verified portability—paired with the **Honest Cost & Lock-In Matrix**
  (`Coral $0 Apache-2.0` vs. `Eraser $45–$60/mo` vs. `IcePanel $40–$80/mo` vs.
  `Excalidraw JSON diffs`).
- **3-Question & Unslop Audit:**
  - *Pictureable?* Yes — switching across architecture, sequence, and AI/ML
    `.coral` files in Git with pinned nodes and embedded custom SVGs.
  - *Falsifiable in 60s?* Yes — open any of the 10 notation examples or
    `#user-symbol` in the zero-account workbench and export shadow-root
    HTML/SVG.
  - *Unique vs. Mermaid/D2/LikeC4/Eraser/Excalidraw?* Yes — LikeC4 is C4-only;
    Eraser is closed `$45+/mo` cloud SaaS; Mermaid/D2 lack co-primary canvas
    pinning + `@symbol` port geometry; Excalidraw lacks Git-clean DSL reflow.
  - *Unslop Clean?* Zero `"No X, no Y, no Z"` triads, zero fake social proof,
    100% grounded in shipped `0.2.9`/`0.2.10` capabilities.

---

### Stage 3 Pre-Flight Checklist (Mandatory Before Delivering Mockups)
1. **Syntax Check:** Every `.coral` code block in every mockup uses saved
   `@diagram <type>` (`0.2.8`, or `@coralVersion "0.2.9"` when showing
   `@symbol`)—never `@graph` interchange syntax in a Workbench UI view.
2. **CTA Check:** Maximum 2 competing CTAs in the hero; primary CTA always
   launches a pre-loaded interactive example without an account or email gate.
3. **Bounce-Trigger Check:** Every mockup visibly teaches
   `DSL or Ctrl/Cmd+Alt+N` node creation (no fake left-hand shape palette!) and
   states **Mermaid Sequence** when mentioning editable foreign-format
   conversion.
4. **Honesty & License Check:** Keep the **"When NOT to Use Coral"** block
   intact and keep **Apache-2.0** (workbench + 6 packages) cleanly separated
   from **LFM Open License v1.0** (optional `coralsmol` browser experiment).
