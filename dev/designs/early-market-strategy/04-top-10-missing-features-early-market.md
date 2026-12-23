# Top 10 Missing Features for Coral's Innovators & Early Adopters (`0.2.22` Released -> `0.2.23`–`0.2.26` Train)

**Released Baseline:** **Coral `0.2.22`** (`v0.2.22` `f068abd3`, closure
`f9659d09` on `origin/main` — closed and published across all 6 npm packages,
Pages, immutable GitHub release, and official MCP Registry
`io.github.coreyt/coral@0.2.22`, building on `0.2.12`–`0.2.21`).

**Next Active Target:** **Coral `0.2.23`** (`#10` offline `coral serve` local
workbench, actionable "did you mean" vocabulary hints + notation-aware editor
autocomplete, short `coral` CLI polish + Mermaid-in -> Anemone-out deep link,
and low-overhead `@coral-viz/mcp-server` hygiene). Multi-host AI/LLM harness
packaging (1-click plugin bundles, interactive MCP App UI, full 13-notation
Skill overhaul, and optional `tectra + coral` track) is deferred to `0.8.x`
until `0.2.24` stabilizes `coral_apply_plan` and human-markup ergonomics. Total
notation count remains frozen at `13` through `0.2.26`.

**Upstream Strategy:**
[01 Market Research](./01-market-research-chasm-report.md) ·
[02 GTM Playbook](./02-gtm-channels-and-website-messaging.md) ·
[07 Launch Readiness](./07-mermaid-replacement-readiness.md) ·
[08 Acceptance Plan](./08-mermaid-launch-acceptance.md)

> [!IMPORTANT]
> **What Already Shipped in `0.2.12`–`0.2.22`:**
> - **`0.2.12`–`0.2.15`:** Public OSS launch & public npm packages
>   (`@coral-viz/*`, `tree-sitter-coral`), expanded `@diagram architecture`,
>   dedicated cloud `@diagram infrastructure` (`aws`/`azure`/`gcp`/`generic` +
>   `convert-cloud-icons.mjs`), Crow's Foot `@diagram erd`, `96.91/100` (`12/12`
>   Tier-1 pass, `0` hard defects) 12-case competitor routing benchmark, and
>   `0.2.15` Properties/drag-persistence fixes.
> - **`0.2.17` (Released `f9e918ee`):** `#1` deterministic zero-LLM Mermaid
>   transpiler (Top 5 families, `60/60` corpus render pass), `#2` standalone
>   `coral` CLI (`validate`/`render`/`convert`) + verified MCP/CLI smoke,
>   Edition `0.2.17` visual hierarchical UML State, Anemone v2 / Parrotfish
>   Classic styling, and the all-13-notation Plain-Text & ASCII Renderer
>   (`renderText`).
> - **`0.2.18` (Released `v0.2.18` `f14edd1f`):** Standalone 5-route Vite 8
>   `website/` MPA (fork-ready), Editor Pane/Chrome/Zoom Overhaul (Step 1), `#3`
>   deep-linked preloaded examples (`15` entries across `13` notations +
>   `?entry=mermaid-paste`), and `#7` offline curated `My Icons` starter packs
>   (`74` icons across `3` lazy-loaded chunks).
> - **`0.2.20`–`0.2.22` (Released `v0.2.20` `3403aeba`, `v0.2.21` `5c22a725`,
>   `v0.2.22` `f068abd3`):** Primary `.coral` Save (`Ctrl/Cmd+S`), `StencilDock`
>   V1 (Step 2), `#8a` Firefox/Safari & `<800px` read-only view, Track 1
>   anti-forking & Anemone v2 visual craft, additive `@coralVersion "0.2.21"`
>   (`@graph-ir/core@0.2.5`, `SPEC.md` `1.4.0`), `#5` Render GitHub Action +
>   docs plugins + pure-XML anchor-aligned PR diffs, split `@coral-viz/browser`
>   bundles, `coral-plan/1` promotion design, upgraded DOT/PlantUML/Structurizr
>   and Mermaid importers, and official MCP Registry
>   `io.github.coreyt/coral@0.2.22`.

---

## Ranked Top-10 Early-Market Features (`0.2.22` Released -> `0.2.23`–`0.2.26` Train)

| Rank | Feature | Status / Target | Effort Estimate | Primary Audience Served | Core Justification |
| :---: | :--- | :---: | :---: | :--- | :--- |
| **1** | **General Deterministic Mermaid (Flowchart, Sequence, Class, ER, State) -> Editable `.coral` Transpiler** | **`0.2.17` (Released)** | **M** (`Done`) | **Early Adopters** (primary), **Innovators** | Eliminated Bounce Trigger #1 across all top-5 Mermaid families (`60/60` corpus render pass); semantic/layout/info loss accounting tightened in `0.2.20`. |
| **2** | **Standalone `coral` CLI (`validate`/`render`/`convert`) + Verified `npx` MCP/CLI & Doc Reconciliation** | **`0.2.17` (Released)** | **S** (`Done`) | **Innovators** (primary), **Early Adopters** | Cleared Pre-Launch Gates 1 & 2; Wave 1 Innovator launch (MCP directories + `lobste.rs`) unblocked. |
| **—** | **Website V1 Bootstrap (In-Repo, Fork-Ready) + Editor Pane/Chrome/Default Zoom Overhaul (Step 1)** | **`0.2.18` (Released)** | **S–M** (`Done`) | **Early Adopters** & **Innovators** | Shipped the fork-ready 5-route website and reclaimed `+26–87%` canvas space (`44px` header, collapsed `BottomPanel`, collapsible `26%` source pane, `maxZoom: 1.0` `fitView`). |
| **3** | **Deep-Linked Pre-Loaded Sandbox URLs (incl. 1-Click Mermaid-Paste Entry) + Lightweight Cue** | **`0.2.18` (Released)** | **S** (`Done`) | **Early Adopters** (primary), **Innovators** | Opens pre-pinned flagship diagrams directly from website/campaign CTAs with recovery-safe arbitration. |
| **7** | **One-Click Curated Starter Icon Packs in `My Icons` (Wrapping `0.2.14` `convert-cloud-icons.mjs`)** | **`0.2.18` (Released)** | **S** (`Done`) | **Early Adopters** (Cloud/Platform/Solutions Architects) | Imports licensed CNCF/K8s & cloud starter bundles in one action (`74` icons) ready for `0.2.20`'s stencil dock. |
| **—** | **Primary `.coral` Save, CLI `.coral.json` Diagnostics & Executable Website Examples** | **`0.2.20` (Released)** | **S** (`Done`) | **Early Adopters** & **Innovators** | Closed the `0.2.18` audit blockers: `Ctrl/Cmd+S` saves raw `.coral` (`Save Workspace` keeps `.coral.json`, plus `Copy CLI Render Command`), CLI diagnoses `.coral.json` inputs, website samples generate from `@coral-viz/render`, and comparison/loss copy is verified accurate. |
| **—** | **Notation-Scoped Drag-and-Drop Stencil Palette V1 (Step 2) & Craft Hardening** | **`0.2.20` (Released)** | **M** (`Done`) | **Early Adopters** (Visual-first Architects & Staff Engs) | Shipped edition-aware (`0.2.8`/`0.2.14`/`0.2.17` + `My Icons`) `StencilDock` with atomic `@ (x, y)` drag-drop in 1 Undo step plus visual/routing/self-loop craft wins. |
| **8a** | **Lightweight Firefox/Safari Desktop Smoke & `<800px` Read-Only Landing/Example View** | **`0.2.20` (Released)** | **S** (`Done`) | **Innovators** & **Early Adopters** | Shipped `<800px` `NarrowReadOnlyView0220` and `10/10` Firefox + WebKit `#8a` smoke tests. |
| **—** | **Core Diagram Craft, Anti-Forking Backbone & Edition `0.2.21`** | **`0.2.21` (Released)** | **M–L** (`Done`) | **Early Adopters** & **Innovators** | Unified 4-layer Anemone v2 rendering across canvas/SVG, additive `@coralVersion "0.2.21"` (`@graph-ir/core@0.2.5`, `SPEC.md` `1.4.0`), and MCP Registry `io.github.coreyt/coral@0.2.21`. |
| **5** | **Official GitHub Action (`.coral` -> `.svg`/ASCII + Conformance Gate + Anchor-Aligned PR Diff), Docs Plugins, Payload Budgeting, Shared Mutation Design & Initial Usability Loop** | **`0.2.22` (Released)** | **M** (`Done`) | **Early Adopters** (RFC/DevRel), **Innovators** (Docs-as-Code) | Shipped `action.yml`, `coral publish`/`diff`/`render --out`, pure-XML anchor-aligned diffs, Remark/VitePress/Astro plugins, internal dogfooding, split browser bundles (`./iife <= 855 KiB`, `./iife-modern <= 816 KiB`, `./viewer <= 15 KiB`), `coral-plan/1` design + joint fixtures, GraphIR `4.0.0` optional-`profile` hardening, `@coralVersion "0.2.21"` templates/diagnostics, `V1`/`V2`/`V4` cohort kit, and upgraded DOT/PlantUML/Structurizr/Mermaid importers. |
| **10** | **Local `coral serve` Offline Workbench, Forgiving Vocabulary Hints, Short `coral` CLI & MCP Hygiene** | **`0.2.23`** | **S–M** (`1–2 wks`) | **Innovators** & **Early Adopters** (Local-first & AI-assisted Engs) | Ships `#10` offline `coral serve` workbench (live reload, zero external network requests), actionable "did you mean" diagnostics + notation-aware editor autocomplete, short `coral` CLI polish (`render`, `guide`, `from-mermaid`) + Mermaid-in -> Anemone-out editor deep link, and small `@coral-viz/mcp-server` hygiene (`anemone` default + compact/file/`txt`, `coral_generate` cleanup, opt-in `repairCoralDsl`). Multi-host AI/LLM harness packaging deferred to `0.8.x`. |
| **4, 9a** | **Preservation-First MCP Edits (`coral_apply_plan`), Additive Human-Markup Ergonomics & Bidirectional Source Navigation** | **`0.2.24`** | **M** (`2–3 wks`) | **Innovators** (MCP builders), **Early Adopters** (Claude/Cursor leads & hand authors) | Promotes `coral-plan/1` into `@coral-viz/language` for `coral_apply_plan` over stdio; adds an additive human-markup edition (optional/inferred UML sequence/class IDs, concise node shorthand, streamlined default-edition authoring preserving frozen `0.2.8`–`0.2.21` files); and pulls `#9a` `Show in Diagram` / `Show in Source` forward from `0.2.28+`. |
| **6, 8b, 9b** | **Canvas Edge Waypoints, Visual Sequence Editing, Edge + Accessibility Catch-Up, Dense Routing Polish & Primary `Show HN` Launch** | **`0.2.26`** | **M–L** (`3–4 wks`) | **Early Adopters** (Principal Engs, Architects & Agent Users) | Compiles `#6` canvas bend gestures and `#9b` visual sequence edits through the shared mutation kernel; closes `#8b` Microsoft Edge + keyboard (`UN-12`/`REQ-C3`) + NVDA/VoiceOver catch-up; tunes dense `25–40+` node cross-group routing (`T5`); passes full uncoached `V1`–`V4` + 8-step flagship test; and anchors the primary **`Show HN` launch**. |

---

## Sequenced Execution Order (`0.2.22` Released -> `0.2.23`–`0.2.26` Train)

With **`0.2.22` released (`v0.2.22` `f068abd3`)**, all remaining early-market
and workbench-readiness capabilities map cleanly onto **three feature releases**
(`0.2.23`, `0.2.24`, `0.2.26`), with `0.2.25` reserved exclusively for hotfixes
and total notation count frozen at `13` through `0.2.26`.

```mermaid
flowchart LR
    B["0.2.20-0.2.22 (Released)<br/>Primary .coral Save + Stencil V1 + Anemone v2<br/>#5 GitHub Action + Docs Plugins + Split Bundles"] --> R35["0.2.23 [Local Workbench + Hints + CLI]<br/>#10 coral serve + Did-You-Mean + Autocomplete<br/>Short CLI + Deep Link + MCP Hygiene"]
    R35 --> R4["0.2.24 [Continuity Part 1 + Human Markup]<br/>#4 coral_apply_plan via @coral-viz/language Kernel<br/>Ergonomic Markup Edition + #9a Source Navigation"]
    R4 --> R5["0.2.26 [Continuity Part 2 · Primary Show HN]<br/>#6 Waypoints + #9b Visual Sequence + #8b Edge/A11y<br/>Dense 25-40+ Routing + Full V1-V4 & 8-Step Flagship"]

    style B fill:#eaf2fb,stroke:#265b8a,stroke-width:2px,color:#1c2530
    style R35 fill:#eef5f0,stroke:#246b45,stroke-width:2px,color:#1c2530
    style R4 fill:#eef5f0,stroke:#246b45,stroke-width:2px,color:#1c2530
    style R5 fill:#eef5f0,stroke:#246b45,stroke-width:2px,color:#1c2530
```

| Release | Group | Included Scope | GTM / Launch Unlock |
| :---: | :---: | :--- | :--- |
| **`0.2.17`–`0.2.22`** | **Released** | `#1` Mermaid transpiler, `#2` `coral` CLI, Website V1, `#3` Deep links, `#7` `My Icons`, Primary `.coral` Save, Stencil V1, `#8a` Firefox/Safari & `<800px` view, Anemone v2 craft, Edition `0.2.21`, `#5` Render GitHub Action + Docs Plugins + Anchor-Aligned Diffs, split `@coral-viz/browser` bundles, `coral-plan/1` design, MCP Registry `io.github.coreyt/coral@0.2.22`, and upgraded external importers | Complete browser -> `.coral` -> Git PR -> reviewer (`P6`) publishing loop shipped and live across npm, Pages, GitHub Releases, and MCP Registry. |
| **`0.2.23`** | **Group 2–3** | **`#10` `coral serve` offline runner** + **Actionable "did you mean" hints & notation-aware editor autocomplete** + **Short `coral` CLI polish & Mermaid-in -> Anemone-out editor deep link** + **Small `@coral-viz/mcp-server` hygiene** (`anemone` default + compact/file/`txt`, `coral_generate` cleanup, opt-in `repairCoralDsl`) | Eliminates vocabulary memorization friction and delivers a true zero-network local workbench without carrying premature multi-host plugin/MCP-App overhead. |
| **`0.2.24`** | **Group 2–3** | **`#4` MCP Preservation-First Semantic Edits (`coral_apply_plan`)** via promoted `@coral-viz/language` kernel + **Additive human-markup ergonomics edition** (optional UML sequence/class IDs, concise node shorthand, streamlined defaults) + **`#9a` Bidirectional source <-> diagram navigation** | Unlocks preservation-first AI editing with `0 px` drift on human pins and makes raw `.coral` markedly cleaner to hand-write. |
| **`0.2.26`** | **Group 2–3** | **`#6` Canvas Edge Waypoints -> Saved `route` DSL** + **`#9b` Visual Sequence Editing** + **`#8b` Full Edge + Keyboard (`UN-12`/`REQ-C3`) + NVDA/VoiceOver Catch-Up** + **Dense `25–40+` node cross-group routing polish (`T5`)** + **Full uncoached `V1`–`V4` & 8-step flagship sign-off** | **Primary `Show HN` Launch:** Full integrated human + agent workflow, complete visual/sequence/accessibility polish, and direct readiness for `0.8.0` public beta. |

---

## Deliberately Excluded From This Top 10

- **Premature Enterprise / Early Majority Traps (Skip until post-Chasm):** Cloud
  user accounts, real-time multiplayer cursors/CRDTs, SSO/SCIM, RBAC,
  Confluence/Jira marketplace apps, and native PDF export.
- **Outside Coral Core Repo Boundary:** Native VS Code / JetBrains IDE
  extensions (explicitly excluded in `ROADMAP.md`; best left to a
  sister/community package consuming `tree-sitter-coral` + `@coral-viz/browser`).
