# Final Session Handoff — Website V1 Bootstrap (`0.2.18`, Fork-Ready) & Wave 1 Launch (`0.2.17`)

> [!NOTE]
> **Status (updated `2026-12-14`):** Website V1 shipped in `0.2.18`
> (`v0.2.18`). Follow
> [07-mermaid-replacement-readiness.md](./07-mermaid-replacement-readiness.md),
> [08-mermaid-launch-acceptance.md](./08-mermaid-launch-acceptance.md), and
> [ROADMAP.md](../../ROADMAP.md) for `0.2.20` website updates (CLI-generated
> Mermaid examples replacing hand-written headerless snippets, accurate
> comparison copy, and holding the primary `Show HN` launch for `0.2.26`).

## Part 1: Copy-Paste Prompt for Next Session (Start Website V1 in `dev/0.2.18`)

```markdown
You are starting **Website V1 Bootstrap** inside Coral's active **`dev/0.2.18`** worktree (`/mnt/data/worktrees/dev-0.2.18`), building on released **Coral `0.2.17`** (`origin/main` `f9e918ee`). The website starts in this repo with a **clean, self-contained package/build boundary** so it can fork directly into its own standalone repository ahead of `0.2.20`'s `Show HN` launch.

### 1. Locked Brand, Visual & Messaging Direction (Owner-Approved)
Inspect the locked reference mockup committed on branch `website-early-market-strategy`:
- `/mnt/data/worktrees/website-early-market-strategy/website/early-market-strategy/mockups/mockup-cutting-mat-calm-confidence.html`
- Screenshots: `mockups/screenshots/cutting-mat-hero.png` & `cutting-mat-full.png`

Preserve these **exact locked creative decisions**:
1. **Aesthetic & Palette — Olfa Cutting Mat + Warm Studio Paper + Calm Confidence:**
   - Hero & closing band sit on deep matte cutting-mat green (`#153127`) with whisper-quiet white minor/major gridlines (`20px`/`100px`), subtle `30° / 45° / 60°` bias angle hairlines, a quiet protractor arc, and top ruler graduations.
   - Middle sections and the interactive workbench sheet sit on crisp Warm Studio Paper (`#FAF8F3` / `#FFFFFF`, ink `#17231E`, border `#DFD9CD`).
   - Restrained terracotta coral (`#DF6B53` / `#B84A37`) is reserved strictly for the logo circle and the `@ (x, y) pinned` anchor signal (`60-30-10` chromatic restraint; zero eyebrow shouting, zero badge soup, zero fake editor chrome).
2. **Typography & Logo Lockup:**
   - **Logo wordmark:** **`Plus Jakarta Sans`** (`weight: 600`, tight scrunched tracking `-0.05em`, subtle glossy vertical highlight gradient).
   - **Logo circular badge:** Matching **`Plus Jakarta Sans`** capital **`C`** optically and mathematically centered inside the coral circle via inline SVG (`dominant-baseline="central"`, `text-anchor="middle"`).
   - **Display headings:** **`Lora`** (`weight: 400` / `500`) — smooth brushed serif with calm editorial poise *(note: `Fraunces SOFT 100` is the owner's approved alternate if ever tested)*.
   - **Body & Code:** `Inter` + `JetBrains Mono` (self-host WOFF2 fonts in production so zero external font CDN calls are needed).
3. **Voice & Goldilocks 5-Section Narrative Hierarchy ("Calm Confidence", Coral-First):**
   - **Hero (`Cutting Mat`):**
     - Headline (`Lora`): *"Diagrams that stay where you put them."*
     - Subhead (exact owner-approved copy): *"Tired of your diagrams playing "musical chairs"? So was I. I wanted to write clean, plain text and then nudge and move the boxes around so it all looked just right. And when my design (and diagrams) evolved, I wanted the diagram software to respect my adjustments."*
     - Primary `Open the editor` CTA + quiet `See outputs & notations ↓` link.
     - Interactive **Pinned-Reflow Workbench** (`order-service.coral`):
       - Clean neutral `.coral` markup (zero red text or red highlight pills on `@ (x, y) pinned`).
       - Users can select and move `Web App`, `Orders API`, `Orders DB`, and `Worker` via **mouse drag OR keyboard arrow keys** (strictly clamped inside canvas bounds), watching `@ (x, y) pinned` update live with dynamic orthogonal edges.
       - Users can **unpin and delete the `@ (x, y) pinned` text** (inline edit/Backspace, `×` button, canvas pin dot, or `P` key) without ever being able to delete a node declaration row.
       - Start the virtual `.coral` editor with **3 extra empty numbered lines (`12–14`)** that swap out when `+ Add dead-letter queue` inserts its 3 lines, guaranteeing **0px height jump**.
       - Include a **draggable split-pane divider** (mouse/touch + keyboard Left/Right) between code and diagram with **no horizontal scrollbar** in both the Hero workbench and Section `01`.
       - Clicking the inviting CTA-green (`#1F6A46`) **`+ Add dead-letter queue`** button (which toggles to **`Reset`**) keeps pinned nodes frozen at `0px` drift while visibly reflowing unpinned boxes and placing `Dead-Letter Queue` below `Worker`.
   - **Section `01 / One Source, Every Surface`** *(Coral stands on its own merits first!)*:
     - Headline: *"Clean diagrams are nice for documentation. ASCII is nice in code."*
     - Subhead: *"A little 'pop' is nice in presentations and a draft should look like a draft. Diagrams are essential to communicating your thoughts, so Coral helps you present them the right way and in the right place."*
     - Live 4-tab switcher using real Coral CLI outputs: **Architecture (`anemone`)**, **UML Sequence (`hifi`)**, **Flowchart (`lowfi`)**, and **Code-Comment ASCII (`renderText`)**.
     - **Terminology rule:** Coral's architecture diagrams stand on their own—refer to them simply as **architecture** or **architecture diagrams** (never label them with external architecture-framework terminology).
   - **Section `02 / Local-First Engineering Toolchain`:**
     - Headline: *"Coherent git diffs."*
     - Subhead: *"For diagrams-as-code to work, it can't spam your git diffs, and the diagrams need to be portable from inside your IDE, to documents you print, to inside your CI and anywhere else you need it."*
     - Three quiet hairline-free columns:
       1. **Readable Git diffs** (*"Code review focuses on topology, not JSON churn."*) with an **authentic GitHub PR unified diff card** (`#f6f8fa` header, `#ddf4ff` hunk, `#ccffd8` green gutter, `#e6ffec` added lines).
       2. **Standalone coral CLI** (*"Validate syntax, convert formats, and render SVG, HTML, or ASCII right in your CI."*).
       3. **Free MCP server included!** (*"Work with your favorite harness to work with coral diagrams in English. The harness can then generate, render, explain, flow, convert, and validate Coral."*).
   - **Section `03 / Already Have Mermaid?`** *(Positioned calmly as an awesome bonus—NOT the #1 headliner!)*:
     - Headline: *"Also, mermaid.js compatible when needed."*
     - Subhead: *"Coral can deterministically (zero-LLM) transpile your mermaid (Flowchart, Sequence, Class, ER, and State diagrams)."*
     - Interactive tabs across Flowchart, Sequence, Crow's Foot ERD, and UML State comparing `Mermaid input` vs. **`.coral`** (headerless body syntax, omitting `@coralVersion` / `@diagram` boilerplate).
   - **Closing Band (`Cutting Mat`) & Colophon:**
     - Headline: *"Start with a real diagram, not an empty page."*
     - Subhead: *"Coral runs locally in your browser. No signup (because it is local, in your browser). Try it out."*
     - Action: `Open the editor` CTA only (keep `GitHub` strictly in the top nav—no "Explore the repository on GitHub" link in the footer).
     - Colophon: `Coral 0.2.18` (omit `"Apache-2.0 · Six modular npm packages"`) + links to `/compare/`, Language Spec `1.3.0`, and Capability Matrix.
     - **Messaging rule:** Do NOT include `"don't use Coral"` or `"X is a great fit"` copy anywhere on the site.

### 2. Core Architectural Constraint: Fork-Ready Repo Boundary
Structure the website directory (e.g., `website/` or `site/` — confirm name & static build tool with me first: lightweight zero-framework Vite vs. Astro) so `git subtree split` or copying it into a standalone repository works with **zero monorepo coupling**:
- Dedicated `package.json`, lockfile, build scripts, self-hosted WOFF2 fonts, and static assets.
- Consume Coral strictly through published **`@coral-viz/*` npm packages (`0.2.17+`)** and exported catalog SVG/DSL fixtures—NEVER via relative `../../packages/...` or private `../../dev/...` imports.
- Do not disturb `dev/release-policy.json` (`online-delivery` / GitHub Pages checks for the editor app).

### 3. Additional Sub-Routes to Scaffold (From Evaluation Guide Section 5.2)
Keep the root `/` serene and uncluttered by placing deep technical detail on clean sub-routes matching the Cutting-Mat + Studio Paper visual system:
- `/embed/mcp/` — 3-stage `coral-mcp` pipeline + interactive 7-tool JSON-RPC inspector + Apache-2.0 vs. opt-in LFM v1.0 `coralsmol` split *(fixing the old Mockup 3 P0 red-diff color bug and missing `Order Worker` node)*.
- `/learn/spatial-intent/` — Spatial Intent Truth Table + `96.91/100` routing benchmark + live `renderText` SVG ↔ ASCII switcher (Wave 1 `lobste.rs` Essay #1 destination).
- `/compare/` — Calm, honest comparisons (`Coral vs. Mermaid`, `Coral vs. D2`, `Coral vs. Excalidraw`, `Coral vs. Eraser & LikeC4`) updated for `0.2.17` capabilities.
- `/examples/` — Flagship catalog cards deep-linking into `https://coreyt.github.io/coral/` + crisp `<800px` mobile read-only SVG/DSL view.

### 4. Immediate First Step
Inspect `dev/0.2.18` (`PLAN.md`, `dev/releases/0.2.18/plan.md`) and `mockup-cutting-mat-calm-confidence.html`, then propose the exact fork-ready directory layout, static build tool choice, and self-hosted font setup for my quick sign-off before scaffolding files.
```

---

## Part 2: Wave 1 Innovator Launch Pack (Unblocked NOW on Released `0.2.17`)

Ready to post immediately while `0.2.18` Website V1 is built:

1. **MCP Directory Submissions (`modelcontextprotocol/servers`, Smithery, Glama,
   PulseMCP):**
   - **Package:** `@coral-viz/mcp-server` (`0.2.17`, Apache-2.0,
     `Node.js >= 24.19.0`)
   - **Description:** *Deterministic 7-tool stdio diagram compiler, bounded
     conformance checker, obstacle-verified SVG/HTML/ASCII (`renderText`)
     renderer, and zero-LLM Mermaid transpiler (Flowchart, Sequence, Class, ER,
     State — 60/60 corpus pass) for `.coral` DSL (`coral_validate`,
     `coral_layout`, `coral_render`, `coral_convert`, `coral_check_conformance`,
     `coral_explain`, `coral_generate`). Preserves human `@ (x, y)` canvas pins
     across edits.*
2. **`lobste.rs` Soft Launch (`plt`, `graphics` tags):**
   - **Angle:** *"Authored Spatial Intent vs. Computed Geometry: Deterministic
     Diagrams-as-Code with Pinned Reflow, All-13-Notation Code-Comment ASCII
     (`renderText`), and 60/60 Zero-LLM Mermaid Transpilation"* — linking
     `packages/language/SPEC.md`, the `96.91/100` 12-case benchmark, and
     `npx -y --package=@coral-viz/render -- coral render --format ascii`.
