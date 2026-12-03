# Top 10 Missing Features for Coral's Innovators & Early Adopters (`0.2.17` Released $\rightarrow$ `0.2.18`–`0.2.26` Train)

**Released Baseline:** **Coral `0.2.17`** (`origin/main` `f9e918ee` — closed and
published, building on `0.2.12`–`0.2.15`).

**Next Active Target:** **Coral `0.2.18`** (`dev/0.2.18`) — clears immediate
runway to **bootstrap the production website in-repo (structured for a clean
fork to its own repository)** alongside Editor Pane/Chrome/Default Zoom Overhaul
(Step 1), `#3` deep-linked preloaded examples, and `#7` curated `My Icons`
starter packs.

**Upstream Strategy:**
[01-market-research-chasm-report.md](./01-market-research-chasm-report.md) ·
[02-gtm-channels-and-website-messaging.md](./02-gtm-channels-and-website-messaging.md)

> [!IMPORTANT]
> **What Already Shipped in `0.2.12`–`0.2.17`:**
> - **`0.2.12`–`0.2.15`:** Public OSS launch & public npm packages
>   (`@coral-viz/*`, `tree-sitter-coral`), expanded `@diagram architecture`,
>   dedicated cloud `@diagram infrastructure` (`aws`/`azure`/`gcp`/`generic` +
>   `convert-cloud-icons.mjs`), Crow's Foot `@diagram erd`, `96.91/100` (`12/12`
>   Tier-1 pass, `0` hard defects) 12-case competitor routing benchmark, and
>   `0.2.15` Properties/drag-persistence fixes.
> - **`0.2.17` (Released `f9e918ee` — knocked out BOTH `#1` and `#2` ahead of
>   schedule):**
>   - **`#1` Deterministic zero-LLM Mermaid.js $\rightarrow$ Coral transpiler:**
>     Detects all 30 Mermaid headers and transpiles Top 5 families (Flowchart,
>     Sequence, Class, ER, State) with Stage 4B verification (`60/60` real-world
>     corpus pass), MCP `coral_convert`, CLI `coral convert`, and in-editor
>     **"Convert to Editable Coral"** with loss review & 1-step Undo.
>   - **`#2` Standalone `coral` CLI + Gate 1/2 Doc & Smoke Closure:** `bin.coral`
>     on `@coral-viz/render` (`validate`, `render --format svg|html|ascii`,
>     `convert`), verified `coral` & `coral-mcp` executables, and reconciled
>     `capabilities.md`, `notations.md`, `conversion-support.md`, and
>     `mcp-server.md`.
>   - **Edition `0.2.17` visual hierarchical UML State** (`uml-state@1.1.0`),
>     **Anemone v2 & Parrotfish Classic (`parrotfish`/`pf`)** presentation
>     upgrade, and the **All-13-Notation Plain-Text & ASCII Renderer
>     (`renderText`)** covering paginated US Letter/A4 documents and compact
>     `utf8-box`/`ascii` source-code comments across CLI, MCP, browser
>     (`816 KiB` IIFE ceiling), and editor.

---

## Ranked Top-10 Early-Market Features (`0.2.17` Released $\rightarrow$ `0.2.18`–`0.2.26` Even Train)

| Rank | Feature | Status / Target | Effort Estimate | Primary Audience Served | Core Justification |
| :---: | :--- | :---: | :---: | :--- | :--- |
| **1** | **General Deterministic Mermaid (Flowchart, Sequence, Class, ER, State) $\rightarrow$ Editable `.coral` Transpiler** | **`0.2.17` (Released)** | **M** (`Done`) | **Early Adopters** (primary), **Innovators** | Eliminated Bounce Trigger #1 across all top-5 Mermaid families (`60/60` corpus render pass). |
| **2** | **Standalone `coral` CLI (`validate`/`render`/`convert`) + Verified `npx` MCP/CLI & Doc Reconciliation** | **`0.2.17` (Released)** | **S** (`Done`) | **Innovators** (primary), **Early Adopters** | Cleared Pre-Launch Gates 1 & 2; Wave 1 Innovator launch (MCP registries + `lobste.rs`) is unblocked now. |
| **—** | **Website V1 Bootstrap (In-Repo, Fork-Ready) + Editor Pane/Chrome/Default Zoom Overhaul (Step 1)** | **`0.2.18` (Active)** | **S–M** (`~1.5 wks`) | **Early Adopters** & **Innovators** | Starts production website work immediately in-repo (fork-ready boundary) and reclaims `+26–87%` canvas space (`44px` header, collapsed `BottomPanel`, collapsible `26%` source pane, `maxZoom: 1.0` `fitView`) before `Show HN`. |
| **3** | **Deep-Linked Pre-Loaded Sandbox URLs (incl. 1-Click Mermaid-Paste Entry) + Lightweight Cue** | **`0.2.18` (Active)** | **S** (`3–5 days`) | **Early Adopters** (primary), **Innovators** | Opens pre-pinned flagship diagrams directly from website/campaign CTAs. Skips throwaway "no shape toolbar" modal UI since `0.2.20` adds the real stencil palette. |
| **7** | **One-Click Curated Starter Icon Packs in `My Icons` (Wrapping `0.2.14` `convert-cloud-icons.mjs`)** | **`0.2.18` (Active)** | **S** (`3–5 days`) | **Early Adopters** (Cloud/Platform/Solutions Architects) | Imports licensed CNCF/K8s & cloud starter bundles in one action and plugs straight into `0.2.20`'s stencil dock. |
| **—** | **Notation-Scoped Drag-and-Drop Stencil Palette V1 (Step 2) + Website Fork & `Show HN` Launch** | **`0.2.20`** | **M** (`~1.5–2 wks`) | **Early Adopters** (Visual-first Architects & Staff Engs) | Permanently eliminates Bounce Trigger #2 with edition-aware (`0.2.8`/`0.2.14`/`0.2.17` + `My Icons`) drag-and-drop `@ (x, y)` authoring in 1 Undo step; anchors Wave 2 `Show HN` launch with the forked standalone website. |
| **8a** | **Lightweight Firefox/Safari Desktop Smoke & `<800px` Read-Only Landing/Example View** | **`0.2.20`** | **S** (`3–5 days`) | **Innovators** & **Early Adopters** | Prevents silently bleeding `35–45%` Firefox/Safari desktop engineers and `45%+` mobile-commute clickers on `Show HN` launch day. |
| **5** | **Official GitHub Action (`.coral` $\rightarrow$ `.svg`/ASCII + Conformance Gate + PR Diff), VitePress/Astro Plugins & Browser Payload Budgeting** | **`0.2.22`** | **M** (`2 wks`) | **Early Adopters** (RFC/DevRel), **Innovators** (Docs-as-Code) | Solves the "GitHub renders Mermaid natively" objection, pairs `816 KiB` browser payload attribution & code-splitting directly with docs-embed users, and restores 100% clean even-numbered releases (eliminating odd `0.2.21`). |
| **4** | **Preservation-First Semantic Edit Tool in `coral-mcp` (`coral_apply_plan`)** | **`0.2.24`** | **M** (`2–3 wks`) | **Innovators** (MCP builders), **Early Adopters** (Claude/Cursor leads) | Promotes editor `coral-plan/1` byte-preserving diff engine into `coral-mcp` over stdio; powers Wave 3 AI-agent moat *(swappable with `0.2.22` if Wave 1 MCP demand outpaces docs embeds)*. |
| **6** | **Canvas Edge Waypoint / Bend Editing Serializing to Saved `@diagram` `route edge` DSL** | **`0.2.26`** | **M–L** (`3–4 wks`) | **Early Adopters** (Principal Engs & Solutions Architects) | Closes Bounce Trigger #3 and completes 100% bidirectional text $\leftrightarrow$ canvas spatial parity. |
| **8b–10** | **Group 3 Remainder:** `#8b` Full Edge/Screen-Reader Accessibility, `#9` `Show in Diagram`/`Source` + Visual Sequence Editing, `#10` `coral serve` Local Offline Runner | **`0.2.28+` / `0.3.0`** | **M–L** | **Early Adopters** & **Innovators** | High-craft retention and air-gapped local-first expansion post-Wave 2. |

---

## Sequenced Execution Order & Clean Even-Numbered `0.2.x` Train (`0.2.18`–`0.2.26`)

With **`0.2.17` released on `origin/main` (`f9e918ee`)**, all remaining Groups 1
and 2 capabilities—plus immediate website bootstrap in `0.2.18` and the two-step
editor chrome/stencil upgrade (`dev/designs/editor-stencil-palette-and-layout.md`)—map
cleanly onto **5 even-numbered feature releases** (`0.2.18`, `0.2.20`, `0.2.22`,
`0.2.24`, `0.2.26`). All odd versions (`0.2.19`, `0.2.21`, `0.2.23`, `0.2.25`)
stay reserved exclusively for out-of-band hotfixes and interaction patches.

```mermaid
flowchart LR
    B["0.2.17 (Released · Wave 1 Innovators NOW)<br/>#1 60/60 Mermaid Transpiler · #2 coral CLI & Docs<br/>UML State · Anemone v2 · All-13 ASCII renderText"] --> R1["0.2.18 [Active · Group 1]<br/>Website V1 Bootstrap (fork-ready) + Editor Step 1<br/>+ #3 Deep-Linked Sandboxes + #7 My Icons Packs"]
    R1 --> R2["0.2.20 [Group 1 · Wave 2 Show HN]<br/>Stencil Palette V1 (Step 2) + #8a Firefox/Safari & Mobile<br/>+ Website Fork & Show HN Launch"]
    R2 --> R3["0.2.22 [Group 2]<br/>#5 GitHub Action & VitePress/Astro Plugins<br/>+ Browser Payload Budgeting (816 KiB)"]
    R3 --> R4["0.2.24 [Group 2 · Wave 3 AI]<br/>#4 coral_apply_plan Semantic MCP Patching"]
    R4 --> R5["0.2.26 [Group 2]<br/>#6 Canvas Waypoints -> Saved route edge DSL"]

    style B fill:#eaf2fb,stroke:#265b8a,stroke-width:2px,color:#1c2530
    style R1 fill:#f7e7e2,stroke:#9e3728,stroke-width:2px,color:#1c2530
    style R2 fill:#f7e7e2,stroke:#9e3728,stroke-width:2px,color:#1c2530
    style R3 fill:#eef5f0,stroke:#246b45,stroke-width:2px,color:#1c2530
    style R4 fill:#eef5f0,stroke:#246b45,stroke-width:2px,color:#1c2530
    style R5 fill:#eef5f0,stroke:#246b45,stroke-width:2px,color:#1c2530
```

| Release | Group | Included Scope | GTM / Launch Unlock |
| :---: | :---: | :--- | :--- |
| **`0.2.17`** | **Released** | `#1` 60/60 Mermaid transpiler (5 families), `#2` `coral` CLI + verified MCP/CLI + reconciled docs, visual UML State, Anemone v2 / Parrotfish Classic, All-13 Plain-Text & ASCII Renderer (`renderText`) | **Wave 1 (Innovators) Unblocked NOW:** Submit `@coral-viz/mcp-server` to MCP directories & publish `lobste.rs` technical essay immediately. |
| **`0.2.18`** | **Group 1 (Active)** | **Website V1 Bootstrap (in-repo, fork-ready)** + **Editor Pane/Chrome/Zoom Overhaul (Step 1)** + **`#3` Deep-linked preloaded examples** (incl. Mermaid-paste entry, lightweight cue) + **`#7` Curated `My Icons` starter packs** | Clears immediate runway for website construction (`0.2.17` Anemone v2 + Mermaid + ASCII story) and fixes canvas chrome/zoom without throwaway no-toolbar onboarding modals. |
| **`0.2.20`** | **Group 1** | **Notation-Scoped Drag-and-Drop Stencil Palette V1 (Step 2)** + **Lightweight `#8a` Gate** (Firefox/Safari desktop smoke + `<800px` read-only inspection) + **Website Fork & Production Launch** | **Wave 2 (`Show HN` + `r/softwarearchitecture` Anchor):** One-shot Early-Adopter reveal combining Anemone v2, 60/60 Mermaid transpiler, drag-and-drop stencil palette, and zero Firefox/Safari/mobile bounce. |
| **`0.2.22`** | **Group 2** | **`#5` Official GitHub Action & VitePress/Astro Docs Plugins** + **Browser Payload Budgeting & Code-Splitting** *(moved from `0.2.18`)* | Converts `Show HN` evaluators into repeatable team Git PR workflows & public docs billboards while optimizing `@coral-viz/browser` payload size for embedders. |
| **`0.2.24`** | **Group 2** | **`#4` MCP Preservation-First Semantic Edits (`coral_apply_plan`)** | **Wave 3 (AI-Agent Moat):** Flagship `r/ClaudeAI` / `r/LocalLLaMA` 45s demo showing typed MCP edits preserving human `@ (x, y)` pins. *(Swappable with `0.2.22` if Wave 1 MCP demand surges.)* |
| **`0.2.26`** | **Group 2** | **`#6` Canvas Edge Waypoints $\rightarrow$ Saved `route edge` DSL** | Completes 100% bidirectional text $\leftrightarrow$ canvas spatial parity. |

---

## Deliberately Excluded From This Top 10

- **Premature Enterprise / Early Majority Traps (Skip until post-Chasm):** Cloud
  user accounts, real-time multiplayer cursors/CRDTs, SSO/SCIM, RBAC,
  Confluence/Jira marketplace apps, and native PDF export.
- **Outside Coral Core Repo Boundary:** Native VS Code / JetBrains IDE
  extensions (explicitly excluded in `ROADMAP.md`; best left to a
  sister/community package consuming `tree-sitter-coral` + `@coral-viz/browser`).
