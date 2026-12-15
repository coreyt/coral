# Top 10 Missing Features for Coral's Innovators & Early Adopters (`0.2.18` Released -> `0.2.20`–`0.2.26` Train)

**Released Baseline:** **Coral `0.2.18`** (`v0.2.18` `f14edd1f`, closure
`d13dca66` on `origin/main` — closed and published, building on
`0.2.12`–`0.2.17`).

**Next Active Target:** **Coral `0.2.20`** — closes the `0.2.18` readiness
audit gaps (primary `.coral` Save, CLI `.coral.json` diagnostics, CLI-generated
website examples and accurate comparison copy, transparent info/semantic/layout
loss accounting) alongside the drag-and-drop Stencil Palette (Step 2), `#8a`
Firefox/Safari & `<800px` read-only view, and the forked website launch as a
targeted technical preview.

**Upstream Strategy:**
[01 Market Research](./01-market-research-chasm-report.md) ·
[02 GTM Playbook](./02-gtm-channels-and-website-messaging.md) ·
[07 Launch Readiness](./07-mermaid-replacement-readiness.md) ·
[08 Acceptance Plan](./08-mermaid-launch-acceptance.md)

> [!IMPORTANT]
> **What Already Shipped in `0.2.12`–`0.2.18`:**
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

---

## Ranked Top-10 Early-Market Features (`0.2.18` Released -> `0.2.20`–`0.2.26` Even Train)

| Rank | Feature | Status / Target | Effort Estimate | Primary Audience Served | Core Justification |
| :---: | :--- | :---: | :---: | :--- | :--- |
| **1** | **General Deterministic Mermaid (Flowchart, Sequence, Class, ER, State) -> Editable `.coral` Transpiler** | **`0.2.17` (Released)** | **M** (`Done`) | **Early Adopters** (primary), **Innovators** | Eliminated Bounce Trigger #1 across all top-5 Mermaid families (`60/60` corpus render pass); tighten semantic/layout/info loss accounting in `0.2.20` under the standing compatibility stopping point. |
| **2** | **Standalone `coral` CLI (`validate`/`render`/`convert`) + Verified `npx` MCP/CLI & Doc Reconciliation** | **`0.2.17` (Released)** | **S** (`Done`) | **Innovators** (primary), **Early Adopters** | Cleared Pre-Launch Gates 1 & 2; Wave 1 Innovator launch (MCP directories + `lobste.rs`) is unblocked. |
| **—** | **Website V1 Bootstrap (In-Repo, Fork-Ready) + Editor Pane/Chrome/Default Zoom Overhaul (Step 1)** | **`0.2.18` (Released)** | **S–M** (`Done`) | **Early Adopters** & **Innovators** | Shipped the fork-ready 5-route website and reclaimed `+26–87%` canvas space (`44px` header, collapsed `BottomPanel`, collapsible `26%` source pane, `maxZoom: 1.0` `fitView`). |
| **3** | **Deep-Linked Pre-Loaded Sandbox URLs (incl. 1-Click Mermaid-Paste Entry) + Lightweight Cue** | **`0.2.18` (Released)** | **S** (`Done`) | **Early Adopters** (primary), **Innovators** | Opens pre-pinned flagship diagrams directly from website/campaign CTAs with recovery-safe arbitration. |
| **7** | **One-Click Curated Starter Icon Packs in `My Icons` (Wrapping `0.2.14` `convert-cloud-icons.mjs`)** | **`0.2.18` (Released)** | **S** (`Done`) | **Early Adopters** (Cloud/Platform/Solutions Architects) | Imports licensed CNCF/K8s & cloud starter bundles in one action (`74` icons) ready for `0.2.20`'s stencil dock. |
| **—** | **Primary `.coral` Save, CLI `.coral.json` Diagnostics & Executable Website Examples** | **`0.2.20`** | **S** (`3–5 days`) | **Early Adopters** & **Innovators** | Closes the `0.2.18` audit blockers: `Ctrl/Cmd+S` saves raw `.coral` (`Save Workspace` keeps `.coral.json`, plus `Copy CLI Render Command`), CLI diagnoses `.coral.json` inputs, website samples generate from the release CLI in CI, and comparison/loss copy is 100% accurate. |
| **—** | **Notation-Scoped Drag-and-Drop Stencil Palette V1 (Step 2) + Forked Website Technical Preview** | **`0.2.20`** | **M** (`~1.5–2 wks`) | **Early Adopters** (Visual-first Architects & Staff Engs) | Permanently eliminates Bounce Trigger #2 with edition-aware (`0.2.8`/`0.2.14`/`0.2.17` + `My Icons`) drag-and-drop `@ (x, y)` authoring in 1 Undo step; forks/publishes the website for targeted technical preview (`lobste.rs`, MCP directories, early evaluators). |
| **8a** | **Lightweight Firefox/Safari Desktop Smoke & `<800px` Read-Only Landing/Example View** | **`0.2.20`** | **S** (`3–5 days`) | **Innovators** & **Early Adopters** | Prevents silently bleeding Firefox/Safari desktop engineers and mobile-commute clickers on technical preview traffic. |
| **5** | **Official GitHub Action (`.coral` -> `.svg`/ASCII + Conformance Gate + Anchor-Aligned PR Diff), Docs Plugins, Browser Payload Budgeting & Shared Mutation Design** | **`0.2.22`** | **M** (`2 wks`) | **Early Adopters** (RFC/DevRel), **Innovators** (Docs-as-Code) | Solves repository publishing and reviewer handoff (`P6`), dogfoods Coral's own `dev/` diagrams, budgets `@coral-viz/browser` payload against the `816 KiB` pre-`elkjs@0.12.1` baseline, and kicks off promoting `coral-plan/1` into `@coral-viz/language`. |
| **4** | **Preservation-First Semantic Edit Tool in `coral-mcp` (`coral_apply_plan`)** | **`0.2.24`** | **M** (`2–3 wks`) | **Innovators** (MCP builders), **Early Adopters** (Claude/Cursor leads) | Promotes the `coral-plan/1` byte-preserving mutation kernel from `@coral-viz/diagram-editor` into `@coral-viz/language` for `coral-mcp` over stdio, paired with joint human+agent acceptance fixtures. |
| **6** | **Canvas Edge Waypoint / Bend Editing Serializing to Saved `@diagram` `route edge` DSL + Primary `Show HN` Launch** | **`0.2.26`** | **M–L** (`3–4 wks`) | **Early Adopters** (Principal Engs, Architects & Agent Users) | Compiles canvas bend gestures through the shared mutation kernel, passes the 8-step human+agent flagship test, and anchors the primary **`Show HN` integrated workflow launch**. |
| **8b–10** | **Group 3 Remainder:** `#8b` Full Edge/Screen-Reader Accessibility, `#9` `Show in Diagram`/`Source` + Visual Sequence Editing, `#10` `coral serve` Local Offline Runner | **`0.2.28+` / `0.3.0`** | **M–L** | **Early Adopters** & **Innovators** | High-craft workbench consolidation and air-gapped local-first expansion ahead of `0.8.0` public beta. |

---

## Sequenced Execution Order & Clean Even-Numbered `0.2.x` Train (`0.2.18`–`0.2.26`)

With **`0.2.18` released (`v0.2.18` `f14edd1f`)**, remaining Groups 1 and 2
capabilities—plus the `0.2.18` readiness audit fixes—map cleanly onto **four
even-numbered feature releases** (`0.2.20`, `0.2.22`, `0.2.24`, `0.2.26`). All
odd versions (`0.2.19`, `0.2.21`, `0.2.23`, `0.2.25`) stay reserved exclusively
for out-of-band hotfixes and interaction patches.

```mermaid
flowchart LR
    B["0.2.18 (Released)<br/>Website V1 Bootstrap + Editor Step 1<br/>#3 Deep Links + #7 My Icons (74 icons)"] --> R2["0.2.20 [Targeted Technical Preview]<br/>Primary .coral Save + CLI-Generated Website Samples<br/>Stencil Palette V1 (Step 2) + #8a Firefox/Safari & Mobile"]
    R2 --> R3["0.2.22 [Publishing + Shared Kernel Design]<br/>#5 GitHub Action (Anchor-Aligned Diff) & Docs Plugins<br/>Payload Budgeting + coral-plan/1 Extraction Design"]
    R3 --> R4["0.2.24 [Paired Continuity Part 1]<br/>#4 coral_apply_plan via Promoted @coral-viz/language Kernel<br/>Joint Human+Agent Acceptance Fixtures"]
    R4 --> R5["0.2.26 [Paired Continuity Part 2 · Primary Show HN]<br/>#6 Canvas Waypoints -> Saved route edge DSL<br/>8-Step Human+Agent Flagship Demo & Show HN Launch"]

    style B fill:#eaf2fb,stroke:#265b8a,stroke-width:2px,color:#1c2530
    style R2 fill:#f7e7e2,stroke:#9e3728,stroke-width:2px,color:#1c2530
    style R3 fill:#eef5f0,stroke:#246b45,stroke-width:2px,color:#1c2530
    style R4 fill:#eef5f0,stroke:#246b45,stroke-width:2px,color:#1c2530
    style R5 fill:#eef5f0,stroke:#246b45,stroke-width:2px,color:#1c2530
```

| Release | Group | Included Scope | GTM / Launch Unlock |
| :---: | :---: | :--- | :--- |
| **`0.2.17`–`0.2.18`** | **Released** | `#1` 60/60 Mermaid transpiler, `#2` `coral` CLI + MCP/CLI smoke, UML State, Anemone v2, All-13 ASCII (`renderText`), Website V1 bootstrap, Editor Step 1, `#3` Deep-linked examples, `#7` `My Icons` starter packs | Foundation shipped; `0.2.18` readiness audit identified `.coral` Save and website sample fixes needed before wide promotion. |
| **`0.2.20`** | **Group 1** | **Primary `.coral` Save (`Ctrl+S`)** + `Save Workspace` + `Copy CLI Render Command` + CLI `.coral.json` diagnostics + **CLI-generated website samples & grounded comparison copy** + **Stencil Palette V1 (Step 2)** + **Lightweight `#8a` Gate** | **Targeted Technical Preview:** Fork/publish website, submit `@coral-viz/mcp-server` to MCP directories, publish `lobste.rs` technical write-up, and collect real evaluator diagrams (holding primary `Show HN` for `0.2.26`). |
| **`0.2.22`** | **Group 2** | **`#5` Official GitHub Action & Markdown/Docs Integration** (with anchor-aligned PR visual diffs and internal dogfooding) + **Browser Payload Budgeting** + **Shared mutation-kernel design** (`coral-plan/1` -> `@coral-viz/language`) | Proves the complete browser -> `.coral` -> Git PR -> reviewer (`P6`) publishing loop and prepares the shared mutation core. |
| **`0.2.24`** | **Group 2** | **`#4` MCP Preservation-First Semantic Edits (`coral_apply_plan`)** powered by the promoted `@coral-viz/language` mutation kernel + shared human+agent fixtures | Unlocks preservation-first AI-agent editing over stdio with 0px drift on human pins and stale-revision protection. |
| **`0.2.26`** | **Group 2** | **`#6` Canvas Edge Waypoints -> Saved `route edge` DSL** through the same mutation kernel + 8-step flagship human+agent acceptance verification | **Primary `Show HN` Launch:** Full integrated workflow demonstration (*"Coral lets developers and AI agents edit the same diagrams without losing manual layout"*), backed by a real two-PR repository example. |

---

## Deliberately Excluded From This Top 10

- **Premature Enterprise / Early Majority Traps (Skip until post-Chasm):** Cloud
  user accounts, real-time multiplayer cursors/CRDTs, SSO/SCIM, RBAC,
  Confluence/Jira marketplace apps, and native PDF export.
- **Outside Coral Core Repo Boundary:** Native VS Code / JetBrains IDE
  extensions (explicitly excluded in `ROADMAP.md`; best left to a
  sister/community package consuming `tree-sitter-coral` + `@coral-viz/browser`).
