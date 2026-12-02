# Coral `0.2.15` Website Mockup Evaluation & Founder Decision Guide

**Prepared by:** Independent Design, Developer CRO & *Crossing the Chasm* Critic (`@design-cro-critic`)  
**Released Baseline:** **Coral `0.2.15`** (`origin/main` `78b1c4cc`; edition `0.2.14` expanded architecture, cloud `@diagram infrastructure`, Crow's Foot `@diagram erd`, `parrotfish`/`anemone`, `96.91/100` 12-case competitor benchmark, and public npm packages)  
**Scope:** Objective visual, UX, copywriting, and strategic audit of all 4 standalone HTML mockups against [01-market-research-chasm-report.md](./01-market-research-chasm-report.md), [02-gtm-channels-and-website-messaging.md](./02-gtm-channels-and-website-messaging.md), [04-top-10-missing-features-early-market.md](./04-top-10-missing-features-early-market.md), [coral-visual-system.md](../../dev/designs/coral-visual-system.md), and Coral's `website` branch architecture (`dev/designs/website-structure.md`).

> [!IMPORTANT]
> **Bottom-Line Verdict Upfront:** Adopt **Mockup 1 — "The Pinned-Reflow Workbench"** (**`94 / 100`**) as Coral's primary root homepage (`/`), paired with **5 surgical pre-ship fixes** (Section 5.3) and **targeted component grafts** from Mockups 2, 3, and 4 across Coral's sub-routes (`/embed/`, `/learn/`, `/examples/`). Mockup 1 is the **only** candidate that visually proves *both* halves of Coral's hybrid wedge (clean saved `@diagram` text + pinned canvas stability across ELK auto-layout) in under 5 seconds without narrowing Coral into a CLI-only batch compiler (Mockup 2, `75/100`), a trivial 3-node static viewer (Mockup 4, `73/100`), or a Claude-only CLI plugin with a P0 red-deletion diff bug (Mockup 3, `65/100`).

---

## 1. Visual Gallery & Quick Launch Table

Open the unified launcher or jump directly into any standalone interactive mockup in desktop Chrome (`>= 1280×800` recommended, then resize below `800px` to verify mobile fallback):

| Surface | Entry Wedge & Target Persona | Interactive HTML File | Rendered Screenshots (`1440×900` & Full) | Weighted Score |
| :--- | :--- | :--- | :--- | :--- |
| **Launcher** | Side-by-side index of all 4 directions | [index.html](./mockups/index.html) | — | — |
| **Mockup 01** | **The Pinned-Reflow Workbench**<br>*(Staff/Principal Engineers · RFCs & Git PRs)* | [mockup-1-pinned-reflow-workbench.html](./mockups/mockup-1-pinned-reflow-workbench.html) | [mockup-1-hero.png](./mockups/screenshots/mockup-1-hero.png) · [mockup-1-full.png](./mockups/screenshots/mockup-1-full.png) | **`94 / 100` (#1 — Winner)** |
| **Mockup 02** | **The Deterministic Diagram Specification**<br>*(Compiler/PLT Innovators · `lobste.rs`)* | [mockup-2-deterministic-specification.html](./mockups/mockup-2-deterministic-specification.html) | [mockup-2-hero.png](./mockups/screenshots/mockup-2-hero.png) · [mockup-2-full.png](./mockups/screenshots/mockup-2-full.png) | **`75 / 100` (#2)** |
| **Mockup 03** | **The Agent-Safe Diagram Compiler**<br>*(MCP Builders & Claude Code / Cursor Leads)* | [mockup-3-agent-safe-compiler.html](./mockups/mockup-3-agent-safe-compiler.html) | [mockup-3-hero.png](./mockups/screenshots/mockup-3-hero.png) · [mockup-3-full.png](./mockups/screenshots/mockup-3-full.png) | **`65 / 100` (#4 on `/`)** |
| **Mockup 04** | **Living Multi-Notation Docs in Git**<br>*(Solutions Architects & Docs-as-Code)* | [mockup-4-living-docs-in-git.html](./mockups/mockup-4-living-docs-in-git.html) | [mockup-4-hero.png](./mockups/screenshots/mockup-4-hero.png) · [mockup-4-full.png](./mockups/screenshots/mockup-4-full.png) | **`73 / 100` (#3)** |

### Above-the-Fold (`1440×900`) Visual Gallery

````carousel
![Mockup 1 Hero — Light architectural drafting workbench showing split saved @diagram source and interactive pinned-reflow canvas](./mockups/screenshots/mockup-1-hero.png)
**Mockup 01 (`94/100`):** Immediate co-primary clarity. Left pane highlights 3 `@ (x, y) pinned` lines; right canvas shows `PIN` anchors holding at `0px drift` while `Order Worker` is `ELK auto-placed`. *(Spot the P1 `11 lines` vs. line `13` counter bug in the left subbar.)*
<!-- slide -->
![Mockup 2 Hero — Archival Swiss specification dossier with Spatial Intent Truth Table and 3-tab EBNF/Router inspector](./mockups/screenshots/mockup-2-hero.png)
**Mockup 02 (`75/100`):** Extraordinary SQLite/Typst specification authority for compiler purists, but 7 dense competing text blocks above the fold, an awkward two-row CTA button staircase, and zero visual hint that Coral has an interactive canvas workbench.
<!-- slide -->
![Mockup 3 Hero — Dark terminal 3-stage coral-mcp verification pipeline, semantic diff, and dark SVG](./mockups/screenshots/mockup-3-hero.png)
**Mockup 03 (`65/100`):** Strongest MCP pipeline story, but caught two critical visual flaws: (P0) red/maroon highlight on the 3 `pinned` lines directly above green `+` lines in `STAGE 02` screams "git deleted!", and `Order Worker` in Stage 02 vanished from Stage 03's SVG.
<!-- slide -->
![Mockup 4 Hero — Warm editorial docs studio with 5-tab notation switcher and Light/Dark shadow-root preview](./mockups/screenshots/mockup-4-hero.png)
**Mockup 04 (`73/100`):** Great 5-tab + Light/Dark shadow-DOM switcher, but the default `Architecture` tab shows a trivial 3-node `User -> API -> Database` diagram with zero `@ (x, y) pinned` lines—failing the *"Why not 3 lines of Mermaid?"* blink test.
````

---

## 2. What to Look At (and What to Ignore) When Evaluating These Mockups

Founders reviewing landing pages naturally gravitate toward aesthetic vibe or familiarity with their own codebase. Because you already know how Coral works, your brain unconsciously fills in missing context that a cold `Show HN` visitor does not have. Run every mockup through the **60-Second Live Browser Protocol** below, and actively block out the **5 Founder Evaluation Traps**.

### 2.1 Five Concrete Things to Look At & Test Live (The 60-Second Browser Protocol)

Open each mockup at `1440×900` in Chrome and time yourself strictly:

1. **`0:00–0:05` — The 5-Second Mechanism Blink Test (Do NOT Scroll Yet):**
   - Look strictly at the H1, subhead, and visual centerpiece above the fold. Ask three ruthless questions:
     - *Can a stranger immediately see **both** human-readable `.coral` text **and** spatial canvas pinning?*
     - *Could Mermaid, D2, LikeC4, or Excalidraw put this exact hero on their website?* (If yes, the wedge is blurred.)
     - *Does the hero diagram look complex enough (`>= 4–5` nodes with non-trivial routing/pins) to justify switching from fenced GitHub Mermaid?*
2. **`0:05–0:20` — The Interactive Proof Click Test (`B = MAP`):**
   - Click every interactive button, tab, and diagram node in the hero *before* scrolling.
   - Per BJ Fogg's behavior model (`Behavior = Motivation × Ability × Prompt`), developer landing pages convert by maximizing **Ability**—letting a skeptical engineer falsify your core claim in 1 click with zero signup, zero CLI install, and zero blank-canvas friction. Check whether clicking the hero control actually *demonstrates* layout survival or merely swaps static text. Also check whether anything looks clickable (like toolbar buttons) and fails to respond.
3. **`0:20–0:35` — The Skeptical Hacker News / `lobste.rs` Commenter Audit:**
   - Put on the hat of the most pedantic systems engineer on HN. Inspect the code blocks and rendered SVGs line-by-line:
     - Do line counts match visible line numbers?
     - Are diff colors semantically accurate (green = added, red = deleted—never red for "kept")?
     - Does the rendered SVG diagram have the *exact* same node count and edges as the DSL beside it?
     - If an `npx` or `npm install` snippet is shown, would running it verbatim on a clean `Node.js 24.19.0` machine succeed or throw `E404` / `command not found`?
4. **`0:35–0:50` — The 5 Early-Adopter Bounce-Trigger Check:**
   - Scroll down the page and verify how fast and gracefully it disarms Stage 1's five documented `0.2.10` bounce triggers:
     1. **No left-hand shape toolbar:** Does the page visibly teach `DSL or Ctrl/Cmd+Alt+N` before the user opens the editor?
     2. **Foreign import cliff:** Does it explicitly say **Mermaid Sequence** converts to editable `.coral` (rather than implying all Mermaid flowcharts convert today)?
     3. **Connector bends:** Does it clarify automatic obstacle routing + `route edge` in saved `.coral` (rather than promising freehand elbow dragging on saved files)?
     4. **Icons & C4 boundaries:** Does it highlight **10 notations + `@symbol` BYO-SVG** while steering strict C4 catalog buyers to LikeC4?
     5. **AI & license split:** Is **Apache-2.0** (`coral-mcp` + 6 packages + workbench) cleanly separated from **LFM Open License v1.0** (`coralsmol` opt-in WebGPU flowchart lab, `<$10M` revenue cap)?
5. **`0:50–1:00` — Channel-to-Hero Message Match & `<800px` Commute Test:**
   - Drag the browser window narrower than `800px` (where 45%+ of HN, Bluesky/X, and newsletter clicks originate). Verify that: (a) a clear `Desktop Chrome (>= 800×600)` banner appears, (b) SVGs and code stay readable without horizontal clipping, and (c) the primary CTA swaps gracefully to an on-page inspection jump rather than disappearing into an empty gap.

### 2.2 Five Common Founder Evaluation Traps to Ignore

> [!WARNING]
> **Guard Against Aesthetic Bikeshedding:** Four of the five traps below are surface variables you can swap in 10 minutes of CSS; choosing a homepage topology based on them will sacrifice conversion for cosmetics.

1. **Ignore Personal Light-Mode vs. Dark-Mode Bias:** Do not pick Mockup 3 just because dark mode looks sleek, or reject it solely because it is dark. Coral's [coral-visual-system.md](../../dev/designs/coral-visual-system.md#L125-L144) already defines paired Light and Dark semantic tokens. Any winning layout topology can support `prefers-color-scheme` or a theme toggle.
2. **Ignore Isolated Display Font Preferences:** Whether you prefer `Plus Jakarta Sans` (Mockup 1), `Newsreader` (Mockup 2), `Space Grotesk` (Mockup 3), or `Fraunces` (Mockup 4) is a 1-line `--font-display` CSS token swap. Judge **information hierarchy, measure (`60–65ch`), and visual density**, not serif vs. sans-serif in isolation.
3. **Ignore "Would an Enterprise VP or Non-Technical PM Buy This?" (`Crossing the Chasm` Discipline):** Early Majority buyers want Confluence SSO, live multiplayer cursors, SOC2 badges, and "Book a Demo" buttons. Optimizing `/` for them at `0.2.10` is fatal. Judge strictly through the eyes of **Staff/Principal Engineers writing Git-backed RFCs** (Early Adopters) and **DSL/MCP/Docs-as-Code builders** (Innovators).
4. **Ignore Whether `/` Explains Every Edge Case in `SPEC.md`:** Per Coral's `website` branch design (`dev/designs/website-structure.md`), `/` is a high-conviction router into `/examples/`, `/editor/`, `/embed/`, and `/docs/`—not a duplicate of VitePress documentation. If a visitor wants all 40 EBNF productions, a single prominent `Language Spec 1.3.0` link gets them there in one click.
5. **Ignore the False "Pick One Page, Delete the Other Three" Binary:** You do not have to throw away Mockup 3's 7-tool `coral-mcp` inspector, Mockup 2's `0.2.10` `captionedStencilFrame029` geometry comparison, or Mockup 4's Light/Dark `@symbol` showcase. In Section 5.2, we map how the winning `/` homepage harvests the highest-signal modules from the other three across Coral's route tree.

---

## 3. The 100-Point Weighted Decision Criteria

Every mockup is scored on a `1–5` scale across seven criteria grounded in Geoffrey Moore's *Crossing the Chasm*, `developer-copywriting-cro`, and `visual-web-design-impeccable`. Use the `1 / 3 / 5` anchors below to verify—or override—any score based on your strategic priorities.

| # | Criterion | Weight | Multiplier | `1` — Fails / Disqualifying | `3` — Acceptable / Partial | `5` — Exceptional / Benchmark |
| :---: | :--- | :---: | :---: | :--- | :--- | :--- |
| **C1** | **5-Second Hybrid-Wedge Clarity & Specificity** | **20 pts** | `Score × 4` | Generic SaaS/AI copy; visitor cannot tell how Coral differs from Mermaid, D2, or Excalidraw without scrolling. | Shows *one* half of Coral well (e.g., pure EBNF text compiler OR pure MCP CLI OR static SVG viewer) while obscuring co-primary text + canvas pinning. | Visitor grasps co-primary `.coral` DSL + `@ (x, y) pinned` canvas survival across deterministic ELK reflow in `<5s`; impossible for any competitor to copy. |
| **C2** | **Early-Market Honesty & Bounce-Trigger Defense** | **20 pts** | `Score × 4` | Overclaims Mermaid flowchart import, shows fake toolbar/social proof, blurs LFM v1.0 with Apache-2.0, or breaks `<800px` mobile. | Includes honesty tables and license notes, but buries key bounce triggers or shows an `npx` command / diff detail that stumbles on clean-room inspection. | Preemptively disarms all 5 bounce triggers (`Ctrl/Cmd+Alt+N`, Mermaid Sequence scope, `route edge`, `@symbol`/C4, Apache-2.0 vs. LFM v1.0) with 100% reproducible commands. |
| **C3** | **Innovator + Early Adopter Dual-Audience Fit** | **15 pts** | `Score × 3` | Appeals to neither (enterprise fluff) or actively repels engineers with hype adjectives. | Optimizes narrowly for *one* sub-tribe (e.g., hardcore PLT grammar readers OR Claude MCP users) while alienating the broader Staff-Engineer RFC market. | Hooks Visionary Staff/Principal Engineers immediately with a 10x RFC/PR workflow win above the fold *and* feeds Compiler/MCP/SDK Innovators concrete technical proof right below. |
| **C4** | **Visual Craft, Hierarchy & Anti-Slop Rigor (`Impeccable`)** | **15 pts** | `Score × 3` | AI-slop clichés (purple glow blobs, nested cards, raw `#000`/`#fff`, 3-col icon blurbs) or broken WCAG contrast. | Clean OKLCH tokens and zero slop, but suffers localized visual bugs (misleading diff color semantics, awkward button wrapping, off-brand accent drift, or sparse hero framing). | Intentional typography, tinted OKLCH neutrals faithful to Coral's visual system, `1px` architectural hairlines, tabular numerals, and unambiguous visual hierarchy. |
| **C5** | **Interactive Proof & Zero-Friction Activation (`B = MAP`)** | **15 pts** | `Score × 3` | Static wall of text or signup/install wall before experiencing Coral's core value. | Interactive tabs inspect secondary metadata/JSON or static notation swaps, or Primary CTA requires local CLI setup before seeing value. | Live above-the-fold interaction proves `@ (x, y) pinned` Reflow stability in 1 click, paired with a zero-login deep-link straight into a pre-loaded flagship example. |
| **C6** | **Cognitive Load & Nielsen Usability Heuristics** | **10 pts** | `Score × 2` | `>4` competing hero CTAs, dense wall-of-text overload, or confusing state transitions. | Clear 2-CTA discipline, but either packs too many competing boxes above the fold (`>=6` focal zones), leaves dummy buttons clickable, or has minor state mismatches. | Effortless progressive scan (`<=65ch` measure), max 2 hero CTAs, instant system-status feedback on every interactive control, and zero dead UI chrome. |
| **C7** | **Implementation & Maintenance Fit with Coral's Static Stack** | **5 pts** | `Score × 1` | Requires bundling a second full React Flow editor on `/` or heavy backend infrastructure. | Static HTML/CSS/JS, but hardcodes brittle line numbers or large inline JSON-RPC schemas that risk drifting from `packages/language` and `packages/mcp-server`. | Zero-framework static footprint matching `website-structure.md` Phase 1, consuming shared catalog SVGs and Coral's semantic CSS tokens with minimal drift surface. |

---

## 4. Independent Unsparing Critique & Master Scorecard

### 4.1 Master Weighted Scorecard Table

| Weighted Criterion | Max Pts | **Mockup 1:** Pinned-Reflow Workbench | **Mockup 2:** Deterministic Spec | **Mockup 3:** Agent-Safe Compiler | **Mockup 4:** Living Docs in Git |
| :--- | :---: | :---: | :---: | :---: | :---: |
| **1. 5-Second Hybrid-Wedge Clarity** (`×4`) | **20** | `5 / 5` → **20** | `3 / 5` → **12** | `3 / 5` → **12** | `2 / 5` → **8** |
| **2. Early-Market Honesty & Bounce Defense** (`×4`) | **20** | `4 / 5` → **16** | `5 / 5` → **20** | `4 / 5` → **16** | `4 / 5` → **16** |
| **3. Innovator + Early Adopter Fit** (`×3`) | **15** | `5 / 5` → **15** | `3 / 5` → **9** | `3 / 5` → **9** | `4 / 5` → **12** |
| **4. Visual Craft & Anti-Slop Rigor** (`×3`) | **15** | `5 / 5` → **15** | `4 / 5` → **12** | `3 / 5` → **9** | `4 / 5` → **12** |
| **5. Interactive Proof & `B = MAP`** (`×3`) | **15** | `5 / 5` → **15** | `4 / 5` → **12** | `3 / 5` → **9** | `4 / 5` → **12** |
| **6. Cognitive Load & Nielsen Heuristics** (`×2`) | **10** | `4 / 5` → **8** | `3 / 5` → **6** | `3 / 5` → **6** | `4 / 5` → **8** |
| **7. Fit with Coral's Static Stack** (`×1`) | **5** | `5 / 5` → **5** | `4 / 5` → **4** | `4 / 5` → **4** | `5 / 5` → **5** |
| **TOTAL WEIGHTED SCORE** | **100** | **`94 / 100` (Rank #1)** | **`75 / 100` (Rank #2)** | **`65 / 100` (Rank #4)** | **`73 / 100` (Rank #3)** |

---

### 4.2 Deep-Dive Critique: Mockup 1 — "The Pinned-Reflow Workbench" (`94 / 100`)
- **File:** [mockup-1-pinned-reflow-workbench.html](./mockups/mockup-1-pinned-reflow-workbench.html) · **Screenshots:** [mockup-1-hero.png](./mockups/screenshots/mockup-1-hero.png), [mockup-1-full.png](./mockups/screenshots/mockup-1-full.png)

#### What Works Brilliantly
- **Unmistakable 5-Second Thesis:** Looking at `mockup-1-hero.png`, the split-pane workbench immediately communicates *what Coral is* without reading a paragraph. Lines 4–6 of `order-service.coral` highlight `@ (0, 90) pinned`, `@ (240, 90) pinned`, and `@ (500, 0) pinned` on the left, while the right canvas renders terracotta `PIN` badges on those exact three nodes (`0px drift`) and labels `Order Worker` as `ELK auto-placed`.
- **Visceral 1-Click Proof (`B = MAP`):** Clicking `+ Add Dead-Letter Queue & Run Reflow` ([L1234-L1236](./mockups/mockup-1-pinned-reflow-workbench.html#L1234-L1236)) or `Reflow` in the lower-right `C1` toolbar animates `Order Worker` shifting cleanly to `(592, 126)`, places `Dead-Letter Queue` underneath via `constraint dlq_below [gap: 40]`, routes orthogonal edges cleanly around `Orders DB`, and pulses the three locked pins—using lightweight inline SVG + 98 lines of vanilla JS rather than shipping a heavy React Flow bundle on `/`.
- **True to Coral's Approved Visual System:** Directly implements Slice 45/46 tokens ([L12-L31](./mockups/mockup-1-pinned-reflow-workbench.html#L12-L31)): 50px top bar, canvas-isolated dot-grid (`--bg-canvas`), lower-right floating `C1` controls, 28px status bar, `1px` architectural hairlines, zero nested SaaS cards, and working `−`/`+` state indicators on `<details open>` FAQ accordions ([L1120-L1126](./mockups/mockup-1-pinned-reflow-workbench.html#L1120-L1126) — the *only* mockup that got open-state FAQ markers right!).
- **Killer Git PR Diff Section:** Comparing a `+3 −0` semantic `.coral` diff directly beside `+418 −392` lines of `.excalidraw` JSON `versionNonce` churn ([L1494-L1530](./mockups/mockup-1-pinned-reflow-workbench.html#L1494-L1530)) hits Staff Engineers right in their weekly pull-request pain.

#### Candid Visual, UX & Code Flaws Caught
- **[P1 — Visible Line-Count Bug in Source Pane Header]:** In `mockup-1-hero.png` ([L1248](./mockups/mockup-1-pinned-reflow-workbench.html#L1248)), the source pane header reads `11 lines · UTF-8` directly above visible line numbers `1` through `13`! Worse, clicking `Reset to 4-Node Baseline` ([L1798](./mockups/mockup-1-pinned-reflow-workbench.html#L1798)) updates that label to `12 lines · UTF-8` while line `13` is still displayed. Pedantic HN engineers notice off-by-two line counters in seconds.
- **[P1 — Invalid `+` Diff Prefix Inside `SOURCE · Saved @diagram`]:** Toggling Reflow injects literal `+ dlq queue...` characters ([L1258, L1264-L1265](./mockups/mockup-1-pinned-reflow-workbench.html#L1258)) inside a pane labeled `SOURCE · Saved @diagram`. Because `+` is not valid `grammar-028.ebnf` syntax, put `+` in the non-selectable line-number gutter instead of the code text.
- **[P1 — Incomplete `coral-mcp` Install Context & Secondary CTA Mismatch]:** Path B ([L1582](./mockups/mockup-1-pinned-reflow-workbench.html#L1582)) shows `"args": ["--no-install", "coral-mcp"]` without the prerequisite package/archive install command (`Gate 2` risk). Meanwhile, the Hero Secondary CTA reads `Compare Coral vs. Mermaid & Excalidraw` (`href="#git-diff"`), yet `#git-diff` only visually compares `.coral` vs. `.excalidraw` (omitting Mermaid's Dagre rank-flip).
- **[P2 — Unwired `Undo` / `Redo` / `Fit` Buttons in C1 Toolbar & HUD vs. Export Distinction]:** In [L1395-L1401](./mockups/mockup-1-pinned-reflow-workbench.html#L1395-L1401), `Undo`, `Redo`, and `Fit` are `<button>` elements with `cursor: pointer` that do nothing when clicked. Also, in `mockup-1-full.png`, the hero SVG renders `@ (240, 90)` inside the node box (as a demo HUD), whereas the real `assets/order-service.svg` in Section 02 renders clean labels without coordinates—worth a 4-word caption so architects know exported SVGs don't print raw coordinates inside boxes.

> **Pick Mockup 1 as `/` If:** You want the highest-converting primary storefront that wins *both* Staff/Principal Engineers (RFCs, ADRs, clean Git diffs) and Compiler/MCP Innovators without boxing Coral into a single niche.

---

### 4.3 Deep-Dive Critique: Mockup 2 — "The Deterministic Diagram Specification" (`75 / 100`)
- **File:** [mockup-2-deterministic-specification.html](./mockups/mockup-2-deterministic-specification.html) · **Screenshots:** [mockup-2-hero.png](./mockups/screenshots/mockup-2-hero.png), [mockup-2-full.png](./mockups/screenshots/mockup-2-full.png)

#### What Works Brilliantly
- **Unmatched Specification Credibility (`20 / 20` on C2):** Channels the quiet confidence of SQLite, Pikchr, and Typst. Clicking the four spatial clauses in Tab 1 updates exact `spec/grammar-028.ebnf` productions; Tab 2 visually contrasts `0.2.9` stencil ballooning (`354×461`) against `0.2.10` `captionedStencilFrame029` (`151×172`) above the real `assets/aiml.svg`; and Tab 3 pairs `ERROR [coral.route.penetration]` with a live **MonoTrue v0.2.0 ASCII ↔ SVG** toggle ([L919-L959](./mockups/mockup-2-deterministic-specification.html#L919-L959)).
- **Best 6-Package & Import Boundary Reference:** `§ 02` and `§ 03` document every entry point (`/parser`, `/printer`, `/formats`, `/layout`, `/editor`), peer dependency (`@xyflow/react@^12`, Python + C/C++ for `tree-sitter-coral`), and diagnostic refusal code (`mcp.coral028.import.unsupported`).

#### Candid Visual, UX & Code Flaws Caught
- **[P0 — Hides the Visual Workbench from 85% of the Early Market]:** Look at `mockup-2-hero.png` cold: there is **zero visual sign of an interactive browser canvas, node selection, or drag-to-pin UX**. To a Staff Engineer or Solutions Architect scanning for 5 seconds, Coral looks like a headless text-only batch compiler like Pikchr or Graphviz—forfeiting half of Coral's category differentiation!
- **[P1 — Severe Above-the-Fold Cognitive Overload (`7` Focal Zones)]:** Inside `1440×900`, the visitor simultaneously confronts a dense masthead, serif H1, stacked monospace CTAs, a 4-row truth table, 3 inspector tabs, 4 clickable clause rows, an EBNF grammar box, and a small static SVG—while hiding the best visual proof (Tab 2 `0.2.10` stencil fix and Tab 3 ASCII toggle) behind unselected tabs.
- **[P1 — Uneven Staircase Button Wrap in Hero (`mockup-2-hero.png`)]:** Because `.hero-dossier-left` is `0.92fr` and both monospace button labels are long ([L746-L756](./mockups/mockup-2-deterministic-specification.html#L746-L756)), the two hero CTAs wrap onto two unequal-width stacked rows, creating an awkward visual staircase.
- **[P2 — Version Drift & Static FAQ `+` Icons]:** Masthead stamps `CORAL 0.2.10` while `§ 02` ([L1027](./mockups/mockup-2-deterministic-specification.html#L1027)) installs `0.2.9.tgz`; and open `<details open>` FAQ items ([L1147-L1154](./mockups/mockup-2-deterministic-specification.html#L1147-L1154)) still display `+` instead of `−`.

> **Pick Mockup 2 as `/` Only If:** You decide Coral's entire Phase 1 identity is a formal language/compiler specification targeting `lobste.rs` and SDK embedders exclusively, rather than an interactive diagramming workbench for engineering teams. *(Far better deployed as `/learn/specification/` or Phase 1 Essay #1!)*

---

### 4.4 Deep-Dive Critique: Mockup 3 — "The Agent-Safe Diagram Compiler" (`65 / 100` on `/`)
- **File:** [mockup-3-agent-safe-compiler.html](./mockups/mockup-3-agent-safe-compiler.html) · **Screenshots:** [mockup-3-hero.png](./mockups/screenshots/mockup-3-hero.png), [mockup-3-full.png](./mockups/screenshots/mockup-3-full.png)

#### What Works Brilliantly
- **Best-in-Class MCP Inspector & AI License Honesty:** Grounded in Coral's dark tokens (`#15191e` / `#181d22` / `#e07a66` / `#7fd1a3` in OKLCH) with zero neon purple AI-slop. The interactive **7-Tool `coral-mcp` Stdio Inspector** ([L913-L985](./mockups/mockup-3-agent-safe-compiler.html#L913-L985))—especially `coral_convert` showing an authentic `isError: true` refusal envelope (`mcp.coral028.import.unsupported`) and `coral_generate` explicitly noting non-LLM heuristics—plus Section 02's side-by-side **Apache-2.0 (`coral-mcp`) vs. LFM Open License v1.0 (`coralsmol` `$10M` cap)** split are exemplary.

#### Candid Visual, UX & Code Flaws Caught
- **[P0 — CRITICAL DIFF COLOR SEMANTICS INVERSION (`mockup-3-hero.png`, Stage 02)]:** Look at the center column of `mockup-3-hero.png` (`STAGE 02 · STAGED SEMANTIC DIFF`, [L369-L378](./mockups/mockup-3-agent-safe-compiler.html#L369-L378), [L818-L821](./mockups/mockup-3-agent-safe-compiler.html#L818-L821)). The three human-pinned nodes (`client`, `api`, `orders`) are highlighted in **dark red/maroon (`#492b28` / `oklch(0.312 0.048 30)`) with salmon-red text** directly above green `+idempotency` lines! Every engineer's visual cortex parses red rows above green rows inside a `DIFF` panel as **deleted lines (`-`)**—making it look at first glance like Claude **wiped out** all three human `@ (x, y) pinned` services!
- **[P0 — Rebrands Coral as a Headless CLI Plugin on `/`]:** The top-left brand header reads `coral-mcp | @coral-viz/mcp-server · 0.2.10 · stdio` ([L741-L742](./mockups/mockup-3-agent-safe-compiler.html#L741-L742)), and the hero pitches exclusively to Claude Code and Cursor users. Visitors from `lobste.rs`, `r/softwarearchitecture`, or docs-as-code communities will assume Coral has no standalone visual workbench.
- **[P1 — Missing Node Between Stage 02 DSL (`5 nodes`) and Stage 03 SVG (`4 nodes`)]:** In `mockup-3-hero.png`, Stage 01 reports `5 nodes, 5 edges` and Stage 02's DSL includes line 7 `worker service as "Order Worker"` ([L822](./mockups/mockup-3-agent-safe-compiler.html#L822)), yet Stage 03's rendered SVG ([L842-L891](./mockups/mockup-3-agent-safe-compiler.html#L842-L891)) completely omits `Order Worker` (drawing only 4 nodes!). On a page claiming *"deterministic diagram compiler"*, a source-to-SVG node mismatch is a trust-killer.
- **[P1 — Primary CTA Copies Unrunnable Snippet Without Test Sample & Vanishes Secondary CTA on `<800px`]:** Clicking `Copy coral-mcp Setup & Test Sample` ([L1406-L1419](./mockups/mockup-3-agent-safe-compiler.html#L1406-L1419)) copies only the 3-line `mcpServers` JSON (no test sample, and `npx --no-install` fails until `.tgz` packages are installed—which also still say `0.2.9.tgz` on [L990](./mockups/mockup-3-agent-safe-compiler.html#L990)).

> **Pick Mockup 3 as `/` Only If:** You pivot Coral exclusively into a B2D MCP server for coding agents and drop the visual workbench as the primary product. *(Instead, fix the red-diff color + missing `Order Worker` node and ship Mockup 3 as Coral's dedicated **`/embed/mcp/`** landing page for `r/ClaudeAI`, `r/LocalLLaMA`, and MCP directory traffic!)*

---

### 4.5 Deep-Dive Critique: Mockup 4 — "Living Multi-Notation Docs in Git" (`73 / 100`)
- **File:** [mockup-4-living-docs-in-git.html](./mockups/mockup-4-living-docs-in-git.html) · **Screenshots:** [mockup-4-hero.png](./mockups/screenshots/mockup-4-hero.png), [mockup-4-full.png](./mockups/screenshots/mockup-4-full.png)

#### What Works Brilliantly
- **Best Multi-Notation, `@symbol` BYO-SVG & Shadow-DOM Proof:** The 5-tab showcase (`Architecture`, `AI/ML Pipeline`, `Flowchart`, `UML Sequence`, `Custom @symbol SVG 0.2.9`) with a live `Light | Dark` shadow-root preview toggle ([L1204-L1228](./mockups/mockup-4-living-docs-in-git.html#L1204-L1228) swapping real `assets/*.svg` and `assets/*-dark.svg` outputs) is clean and truthful.
- **Compelling Solutions-Architect Economics & Docs Integration:** Section 01 (`@symbol gateway` typed-port walkthrough), Section 02 (`$0 Apache-2.0` vs. Eraser `$45–$60/mo` and IcePanel `$40–$80/mo`), and Section 03 (zero-React `@coral-viz/browser` ESM + `<coral-diagram>` snippets) directly answer InfoSec, cloud-icon, and VitePress/Astro embedder objections.

#### Candid Visual, UX & Code Flaws Caught
- **[P0 — Default Hero Tab Fails the *"Why Not Mermaid?"* Test (`mockup-4-hero.png`)]:** Look at `mockup-4-hero.png`: the H1 promises *"pin-safe auto-layout"*, yet the default active `Architecture` tab shows a **6-line, 3-node toy diagram** (`User -> API service -> Database`) with **zero `@ (x, y) pinned` coordinates, zero spatial constraints, zero obstacle routing, and huge empty whitespace**! Stage 1 (`Section 4.3`) explicitly proved that Mermaid wins `<10`-node trivial diagrams. Leading with a 3-box unpinned chain makes visitors ask why Coral exists—and makes the H1's *"pin-safe auto-layout"* claim completely invisible in the default view!
- **[P1 — Looks Like a Read-Only Static Renderer Above the Fold]:** Nothing in the hero stage shows bidirectional canvas editing or Reflow survival (only a tiny muted caption `Drag on canvas -> @ (x, y) pinned` at [L807](./mockups/mockup-4-living-docs-in-git.html#L807)), making Coral look like Kroki or Pintora rather than a co-primary workbench.
- **[P1 — Primary CTA Vanishes Completely on `<800px` Mobile Screens]:** At `max-width: 799px` ([L88-L90](./mockups/mockup-4-living-docs-in-git.html#L88-L90)), `.desktop-wb-btn { display: none !important; }` hides the Primary CTA without rendering a mobile fallback button (unlike Mockups 1 and 2), leaving mobile visitors with only `Embed @coral-viz/browser in Docs`.
- **[P2 — Off-System Teal Brand Mark & Static FAQ `+` Markers]:** The rotated teal diamond logo and mint-teal `$0 Apache-2.0` pill ([L117-L134](./mockups/mockup-4-living-docs-in-git.html#L117-L134)) drift away from Coral's approved terracotta identity (`#b94835` / `#9e3728`), and open `<details open>` FAQ items ([L1055-L1062](./mockups/mockup-4-living-docs-in-git.html#L1055-L1062)) show hardcoded `+` icons.

> **Pick Mockup 4 as `/` Only If:** Your #1 acquisition channel is Solutions Architects fleeing `$45+/seat` Eraser/IcePanel cloud lock-in *and* you replace the default 3-node `Architecture` tab with a 12–16 node `@ (x, y) pinned` architecture example. *(Even better: graft Mockup 4's 5-tab Light/Dark switcher + `@symbol` card directly into Coral's `/` and `/diagrams/` routes!)*

---

## 5. Clear Verdict, Multi-Surface Synthesis & Top 5 Pre-Ship Surgical Fixes

### 5.1 Unequivocal Primary Homepage (`/`) Verdict: Ship Mockup 1 (`94 / 100`)

Both the weighted rubric (`94 / 100`, beating #2 by **+19 points**) and Geoffrey Moore's *Crossing the Chasm* strategy point unambiguously to **Mockup 1 ("The Pinned-Reflow Workbench")** as Coral's root homepage (`/`):

1. **It Owns the Exact Category Whitespace:** Only Mockup 1 proves *both* halves of Coral's thesis—human-readable `.coral` text in Git **and** `@ (x, y) pinned` canvas coordinates surviving deterministic ELK Reflow—in `<5 seconds` above the fold.
2. **It Maximizes Early-Market Surface Area:** It hooks the **13.5% Early Adopter (Visionary)** cohort (Staff/Principal Engineers and Architects sick of Mermaid tangles and 400-line Excalidraw JSON diffs) on screen 1, while seamlessly serving **2.5% Innovators** right below via `Language Spec 1.3.0`, `coral-mcp`, and the 6 modular Apache-2.0 packages.
3. **It Aligns 1:1 with Coral's `website` Branch Architecture:** Coral's `dev/designs/website-structure.md` explicitly specifies that Phase 1's `/` homepage should show *"one convincing example beside its actual source"* without shipping a second heavy React Flow editor bundle on `/`, while routing visitors cleanly into `/examples/<id>/`, `/editor/`, `/learn/`, `/embed/`, and `/docs/`.

### 5.2 Smart Multi-Surface Synthesis (Matching Stage 2's ORB Traffic Matrix)

Do not discard the best engineering work in Mockups 2, 3, and 4. Map each ORB traffic source from [02-gtm-channels-and-website-messaging.md](./02-gtm-channels-and-website-messaging.md#L303-L311) to the exact route on Coral's `website` branch where its message match is `5 / 5`:

```mermaid
flowchart LR
    HN["Show HN + GitHub + r/softwarearchitecture"] --> HOME["/ Root Homepage — Mockup 1 Base + Mockup 4 Notation Strip"]
    LOB["lobste.rs + PLT / Compiler Threads"] --> SPEC["/learn/spatial-spec/ — Mockup 2 Truth Table + 0.2.10 Stencil & ASCII Tabs"]
    MCP["MCP Registries + r/ClaudeAI + r/LocalLLaMA"] --> MCPP["/embed/mcp/ — Mockup 3 7-Tool JSON-RPC Inspector + Apache vs LFM Split"]
    DOCS["Astro / VitePress + SaaS Alternative Search"] --> EMB["/embed/ & /compare/ — Mockup 4 @symbol BYO-SVG + Cost Matrix + Browser Snippets"]

    HOME --> EX["/examples/order-service/ & /editor/ — Zero-Login Live Workbench"]
    SPEC --> EX
    MCPP --> EX
    EMB --> EX

    style HOME fill:#f7e7e2,stroke:#9e3728,stroke-width:2px,color:#1c2530
    style SPEC fill:#f4f6f8,stroke:#5b6877,stroke-width:1.5px,color:#1c2530
    style MCPP fill:#f4f6f8,stroke:#5b6877,stroke-width:1.5px,color:#1c2530
    style EMB fill:#f4f6f8,stroke:#5b6877,stroke-width:1.5px,color:#1c2530
    style EX fill:#eef6f1,stroke:#246b45,stroke-width:2px,color:#1c2530
```

| Coral `website` Route | Primary Base & Grafted Components | Inbound ORB Channels Served |
| :--- | :--- | :--- |
| **`/` (Root Homepage)** | **Mockup 1 Base** + **grafted compact 5-Tab Light/Dark Notation & `@symbol` Strip** from Mockup 4 (placed between Section 02 Git Diff and Section 03 Start in 30s). | `Show HN`, GitHub `README.md`, `r/softwarearchitecture`, Console.dev, direct word-of-mouth. |
| **`/embed/mcp/`** *(or `/docs/embed/reference/mcp-server`)* | **Mockup 3's 3-Stage Pipeline + Interactive 7-Tool JSON-RPC Inspector + Two-Column Apache-2.0 vs. LFM v1.0 Split** *(after fixing Stage 02's red-diff color and Stage 03's missing `Order Worker` node)*. | Official MCP Registry, Smithery, Glama, PulseMCP, `r/ClaudeAI`, `r/LocalLLaMA`, 45s MCP screencast threads. |
| **`/learn/spatial-intent/`** *(Phase 1 Essay #1)* | **Mockup 2's Table 1.1 Spatial Truth Table + Tab 2 (`0.2.9` `354×461` vs. `0.2.10` `151×172` Stencil Contour Comparison) + Tab 3 (Penetration Refusal + Live MonoTrue ASCII Switcher)**. | `lobste.rs` (`plt`, `graphics`), Pointer.io, Architecture Notes, compiler/formal-methods readers. |
| **`/compare/` & `/embed/`** | **Mockup 1's `.coral` vs. `.excalidraw` PR Diff** + **Mockup 4's `@symbol` BYO-SVG Walkthrough, SaaS Cost Matrix (`$0` vs. `$45–$80/mo`), and Zero-React `@coral-viz/browser` Snippets**. | *"Mermaid layout broken"*, *"D2 Studio alternative"*, *"Eraser open-source alternative"*, VitePress/Astro/Starlight communities. |

---

### 5.3 Top 5 Surgical Pre-Ship Fixes for Mockup 1 (Apply Before Merging to `website`)

> [!TIP]
> Every fix below is a small, self-contained HTML/CSS/JS edit on [mockup-1-pinned-reflow-workbench.html](./mockups/mockup-1-pinned-reflow-workbench.html) that lifts Mockup 1 from **`94 / 100` to `99 / 100`** before `Phase 1` (`lobste.rs`) or `Phase 2` (`Show HN`) traffic hits.

1. **Fix the Left Source Pane Line Counter (`11` → `13`) & Move `+` Diff Markers to the Gutter:**
   - **Where:** [mockup-1-pinned-reflow-workbench.html](./mockups/mockup-1-pinned-reflow-workbench.html#L1248-L1266) and [L1798](./mockups/mockup-1-pinned-reflow-workbench.html#L1798).
   - **Exact Change:** Change initial `#line-count-label` text from `11 lines · UTF-8` to `13 lines · UTF-8` (and match `13 lines · UTF-8` in `applyState(false)`). On `.added-line` rows (`L1258, L1264, L1265`), render `+` via CSS `::before` inside the non-selectable `.ln` gutter rather than inside the code `<span>`, so copying the `.coral` text yields 100% syntactically valid `grammar-028.ebnf` DSL. Add a quiet caption in the canvas subbar (`Simulated Pin HUD · Exported SVGs omit coordinate labels`) so visitors understand why Section 02's `order-service.svg` has clean node boxes.
2. **Wire `Undo`, `Redo`, and `Fit` in the Floating `C1` Canvas Controls:**
   - **Where:** [mockup-1-pinned-reflow-workbench.html](./mockups/mockup-1-pinned-reflow-workbench.html#L1394-L1402).
   - **Exact Change:** Wire `Undo` to `applyState(false)` (disabled when `!isReflowed`), `Redo` to `applyState(true)` (enabled after an Undo), and `Fit` to a subtle 180ms scale pulse on `.interactive-svg` updating status bar text (`Camera fit adjusted (view-only — 0 source bytes mutated)`). Turning three dead buttons into live proof of **1-Step Undo** and **View-Only Fit** turns a usability blemish into an unforgettable `lobste.rs`/`Show HN` Easter egg.
3. **Deliver on the `"Mermaid & Excalidraw"` Secondary CTA Promise in Section 02:**
   - **Where:** [mockup-1-pinned-reflow-workbench.html](./mockups/mockup-1-pinned-reflow-workbench.html#L1217-L1219) and Section 02 (`#git-diff`, [L1483-L1531](./mockups/mockup-1-pinned-reflow-workbench.html#L1483-L1531)).
   - **Exact Change:** Add a compact 2-pill toggle on the right pane of `#git-diff`: **`[vs. Excalidraw JSON (+418 −392 churn)]`** | **`[vs. Mermaid Dagre (0 portable pins — subgraph rank flip)]`**. Now clicking `Compare Coral vs. Mermaid & Excalidraw` in the hero fulfills *both* halves of its label immediately.
4. **Graft Mockup 4's Compact Multi-Notation + `@symbol` Light/Dark Switcher Above Section 03:**
   - **Where:** Insert between `#git-diff` ([L1544](./mockups/mockup-1-pinned-reflow-workbench.html#L1544)) and `#pathways` ([L1547](./mockups/mockup-1-pinned-reflow-workbench.html#L1547)), porting `syncShowcase()` from [mockup-4-living-docs-in-git.html](./mockups/mockup-4-living-docs-in-git.html#L1096-L1228) — **defaulting to `AI/ML Pipeline` (`aiml.svg`) or `Custom @symbol SVG (0.2.9)` (`user-symbol.svg`)** rather than the trivial 3-node `architecture.svg`.
   - **Why It Matters:** Visually proves in one compact horizontal band that Coral handles AI/ML (`0.2.10` fixed caption frames), UML Sequence, Flowcharts, self-contained `@symbol` custom SVGs, and Dark Mode shadow-DOM exports—eliminating Bounce Trigger #4 (cloud/custom icons) and Bounce Trigger #5 (`0.2.10` visual polish).
5. **Align Copy, Benchmarks & Public `npm` Snippets to Coral `0.2.15` (`origin/main`):**
   - **Where:** Header badge, Proof Strip, Path B (`coral-mcp`), and Section 04 ("When NOT to Use Coral") in [mockup-1-pinned-reflow-workbench.html](./mockups/mockup-1-pinned-reflow-workbench.html).
   - **Exact Change:** Stamp `Coral 0.2.15` (and update to `0.2.17` once published); update Path B to the real public npm command (`npm install @graph-ir/core @coral-viz/language @coral-viz/render @coral-viz/mcp-server`, or `npx -y @coral-viz/mcp-server` / `npx -y --package=@coral-viz/render -- coral` in `0.2.17`); cite `0.2.14`'s **`96.91 / 100` (`12/12` Tier-1 pass, `0` hard defects vs. Mermaid `34.43` / `89` defects)** competitor benchmark in the Proof Strip; and remove stale "ERD disabled / no C4" lines since `0.2.14` shipped expanded `@diagram architecture`, dedicated `@diagram infrastructure`, and Crow's Foot `@diagram erd`. *(Applied to Mockup 1 as part of the `0.2.15` refresh!)*
