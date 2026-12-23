# Coral 0.8.0 launch readiness and product direction

14 December 2026 · Adopted direction built on the independent `0.2.18` review
(`5db083cf` / `812d1a0d`). This document defines Coral's positioning,
foreign-format stopping point, `0.2.20`–`0.2.26` sequence, and `0.8.0` public
beta readiness criteria alongside the
[acceptance plan](08-mermaid-launch-acceptance.md) and
[roadmap](../../ROADMAP.md).

## 1. Market position and three starting points

Coral is a **local-first, programmable diagramming workbench for engineers and
their AI agents.**

Mermaid is an important acquisition channel because it gives teams a familiar
reference point and an installed base of diagrams Coral can import. It does not
define Coral's product boundaries. Coral serves three equally legitimate
starting points that converge on one source-owned workbench:

| Starting point | What the user wants | Coral's opportunity |
| --- | --- | --- |
| **Existing diagram** | Improve a Mermaid diagram that has outgrown automatic layout | Honest migration, precision editing, and reproducible publication |
| **Native authoring** | Create an architecture, infrastructure, or data-model diagram with direct visual and textual control | Replace the false choice between diagram-as-code and a drawing application |
| **Agent-assisted authoring** | Have an AI agent create and maintain diagrams while retaining human editorial control | Establish a shared, durable representation for human and machine collaboration |

All three converge on the same continuity promise: an engineer can edit the
source, manipulate the canvas, ask an agent to update topology, commit the
result, and return later—or hand the repository to another contributor—without
losing prior work.

**Architecture and infrastructure diagrams are the flagship demonstration.**
Flowcharts remain a useful onboarding ramp, but living architecture and
infrastructure diagrams make the strongest case for Coral's existence.

> Keep the services you place where you put them. Edit the next connection in
> text or with an agent, then review the small diff in Git.

Show a real architecture diagram moving through **two successive pull
requests**: the first adopts or authors the diagram with pinned services and
authored bends; the second introduces a new dependency and updates
relationships with a tiny Git diff and zero drift on unaffected geometry.

## 2. Standing foreign-format compatibility stopping point

Coral adopts a clear boundary for Mermaid and other foreign formats:

> Make it easy to bring existing diagrams into Coral, communicate conversion
> limitations accurately, and continue working natively.

| Invest in | Defer unless field demand justifies it |
| --- | --- |
| Reliable conversion of the five supported Mermaid families | Complete Mermaid syntax parity |
| Preservation of essential semantic meaning | Pixel-equivalent reproduction |
| Accurate, actionable loss reporting (semantic, layout, and cosmetic) | Reproducing every styling directive |
| Non-destructive adoption with pre-commit review and 1-step Undo | Bidirectional Mermaid synchronization |
| Regression tests grown from real user failures | Large speculative compatibility inventories |
| Helpful alternative target selection (such as `block` or `architecture`) | Supporting every foreign diagram family |

**Operating rule:** An accurately disclosed unsupported feature is acceptable
in a beta. An undisclosed change of meaning is a defect.

Coral retains and strengthens semantic assertions on its existing 60-diagram
corpus and expands it organically from actual field failures rather than
gating beta on a speculative 100-diagram holdout.

## 3. Baseline audit findings on 0.2.18

Independent checks against released `0.2.18` (built under Node `26.8.2` and
npm `12.0.2`, running 115 focused language and 11 renderer Mermaid tests plus
live CLI probes) confirmed four concrete gaps to close starting in `0.2.20`:

| Probe on 0.2.18 | Observed result | Adopted & implemented (`0.2.20`+) |
| --- | --- | --- |
| Save action ([useEditorController.ts](../../../packages/diagram-editor/src/useEditorController.ts)) vs. installed CLI | Editor `Save Document` (`Ctrl+S`) wrote `.coral.json`; `coral validate` and `coral render` exited 1 (`header.diagram.required`) on `.coral.json` and exited 0 on raw `.coral`. | **Implemented in Slice 20 (`0.2.20`)**: `Ctrl+S` and **Save** write raw `.coral` for source-owned documents (via File System Access handle reuse where supported, with `.coral` Blob fallback), `Save As (.coral)` and `Save Workspace (.coral.json)` handle explicit formats, `Copy CLI Render Command` copies matching `coral render` flags, and CLI `validate`/`render`/`convert --from auto` refuse `.coral.json` clearly (`coral.cli.workspace-json.unsupported`). |
| Four [website samples](../../../website/src/data/samples.js) and [homepage demo](../../../website/index.html) labeled "Verified · 0 loss" | All four displayed `.coral` outputs are hand-written headerless snippets that fail `coral validate` (the ER sample also fails syntax checks). Default flowchart conversion turns `Orders DB` into a `process` and strict mode refuses; `--flowchart-target block` preserves the cylinder. | Generate all website migration examples directly from the release CLI in CI, show the target and diagnostics accurately, and remove unqualified "0 loss" labels (`0.2.20` website slice). |
| 20 tracked Markdown Mermaid fences (`dev/` and `docs/use/`) plus `subgraph direction TB` inside `flowchart LR` | 20/20 rendered; 18/20 passed strict conversion, but 5 of those 18 dropped CSS properties via `info` diagnostics filtered by [MermaidConversionBanner.tsx](../../../packages/diagram-editor/src/components/MermaidConversionBanner.tsx). `direction TB` in a subgraph emitted `mermaid.flowchart.subgraph-direction.dropped` and failed strict mode. | **Implemented in Slice 20 (`0.2.20`)**: `MERMAID_LOSS_CATEGORY_BY_CODE` classifies every transpiler/verifier diagnostic into `semantic`, `layout`, or `cosmetic`, and UI banner/Diagnostics drawer, CLI `stderr`, and MCP `coral_convert` surface categorized counts plus `info` drops without claiming "0 loss". |
| Block homepage fixture with two authored pins, then an audit node/edge added in text | Relative pinned offsets held and repeated CLI renders were byte-identical, while the outer SVG frame shifted 24 units vertically as bounds expanded. | Measure pin stability in document coordinates and align PR visual diffs on stable node anchors rather than raw top-left pixels (`0.2.22`). |

In addition, the [comparison page](../../../website/compare/index.html) lists
Mermaid as "Text only" (ignoring Mermaid Chart's visual editor) and headlines
scores from the internal 12-case `0.2.14` routing suite without naming
versions, layout settings, or scope limits. Update the comparison copy and
label the scripted hero as an illustration linked to the live editor before
public amplification (`0.2.20`).

### Adopted Save and export interaction model (`0.2.20`)

Simply adding a secondary download button leaves `Ctrl+S` broken for Git
workflows. For source-owned Coral documents, Slice 20 (`0.2.20`) delivers:

| Action | Behavior |
| --- | --- |
| **Save (`Ctrl/Cmd+S`)** | Save authored `.coral` source (permission-aware File System Access handle reuse where supported, with ordinary `.coral` download fallback; non-source-owned documents continue saving `.coral.json`). |
| **Save As (.coral)** | Save a separate raw `.coral` source file via new file handle or download fallback (refusing cleanly when no editable Coral DSL source is active). |
| **Save Workspace (.coral.json)** | Save `.coral.json` with editor settings and workspace state. |
| **Copy CLI Render Command** | Copy the matching `coral render` invocation including active style, theme, and layout direction so repository builds reproduce the editor view without a new config format. |
| **Export** | SVG, PNG, JPEG, HTML, plain text / ASCII, and other publication formats. |
| **Export GraphIR** | Explicit portable semantic interchange (`GraphIR 3` / `4`). |

Opening an existing `.coral.json` workspace or foreign-format document
preserves its ownership rules; Coral never unexpectedly overwrites an
original imported file. Slice 20 (`0.2.20`) updates
[save-open-and-recover.md](../../../docs/use/how-to/save-open-and-recover.md)
and Chromium E2E save/recovery specs, and clearly communicates that viewer
preferences live in workspace settings rather than raw `.coral`.

## 4. Pairing MCP preservation-first editing and canvas waypoints

MCP preservation-first editing (`0.2.24`) and saved-source canvas waypoint
editing (`0.2.26`) are complementary halves of Coral's human-plus-agent
continuity promise:

| Dimension | MCP preservation-first editing (`0.2.24`) | Canvas waypoint editing (`0.2.26`) |
| --- | --- | --- |
| User | Agent-assisted engineer | Visually editing engineer |
| Intent | Change diagram meaning without disturbing manual layout | Refine connector routing without disturbing diagram meaning |
| Primary risk | Agent rewrites or destroys authored pins and bends | Visual route adjustments cannot survive text or agent edits |

Both depend on the same underlying mutation kernel: stable node/connector
identity, source-span-preserving patches, explicit ownership of authored versus
generated geometry, atomic commit/reject, stale-revision detection, and
post-mutation semantic verification.

Because the existing `coral-plan/1` executor lives inside
`@coral-viz/diagram-editor` (`packages/diagram-editor/src/llm/plan/`), shared
design work begins in `0.2.22` to **promote the pure plan/source-patch kernel
down into `@coral-viz/language`** (beneath both `@coral-viz/mcp-server` and
`@coral-viz/diagram-editor`) and establish shared human+agent acceptance
fixtures before implementing `coral_apply_plan` (`0.2.24`) and saved-source
waypoint gestures (`0.2.26`).

## 5. Release sequence and launch timing

The `0.2.20`–`0.2.26` train pulls core public-readiness observations
(human-markup ergonomics, `#8b`–`#10` workbench consolidation, forgiving hints
and CLI polish, dense `25–40+` node cross-group routing, and staged uncoached
usability checks) into `0.2.22`–`0.2.26`, while deferring multi-host AI/LLM
harness packaging to `0.8.x`:

| Release | Primary objective | Key scope |
| --- | --- | --- |
| **0.2.20** | First-use credibility and portable `.coral` workflow (Released) | Primary `.coral` Save (`Ctrl+S`), `Save Workspace` (`.coral.json`), `Copy CLI Render Command`, CLI `.coral.json` diagnostics, CI-generated website samples, grounded comparison copy, transparent info/semantic/layout loss reporting, drag-and-drop stencil palette (Step 2), and lightweight `#8a` Firefox/Safari & `<800px` read-only view. |
| **0.2.21** | Core Diagram Craft & Anti-Forking (Released) | Track 1 anti-forking backbone and Anemone v2 visual craft (4-layer paint order, deferred edge labels, live-canvas `<defs>` parity, duotone/card glyphs, WCAG fixes, `POLYLINE`/`SPLINES` reconciliation, `repairCoralDsl`, `SPEC.md` `1.4.0`), additive `@coralVersion "0.2.21"` (`@graph-ir/core@0.2.5`, `provider: "k8s"`, UML enums/generics/modifiers, `uml-state@1.2.0`, `lost`/`found` sequence dots), and official MCP Registry `io.github.coreyt/coral@0.2.21`. |
| **0.2.22** | Reproducible repository publishing, shared mutation design & initial usability loop (Released) | Official GitHub Action (`.coral` -> SVG/ASCII + conformance + stale check), Markdown/docs plugins (`#5`), pure-XML anchor-aligned PR visual diffs, internal dogfooding, split `@coral-viz/browser` bundles (`./iife <= 855 KiB`, `./iife-modern <= 816 KiB`, `./viewer <= 15 KiB`), shared mutation-kernel design (`coral-plan/1` -> `@coral-viz/language`), MCP GraphIR `4.0.0` optional-`profile` hardening, latest-edition `@coralVersion` templates + unpinned fix diagnostics, uncoached `V1`/`V2`/`V4` cohort kit, and upgraded external importers. |
| **0.2.23** | Local workbench, forgiving authoring hints & CLI/MCP polish | `#10` local offline `coral serve` workbench (live reload, zero external network requests), actionable "did you mean" diagnostics + notation-aware editor autocomplete, short `coral` CLI polish (`render`, `guide`, `from-mermaid`) + Mermaid-in -> Anemone-out editor deep link, and small `@coral-viz/mcp-server` hygiene (`anemone` default + compact/file/`txt` output, `coral_generate` cleanup, opt-in `repairCoralDsl`). Multi-host AI/LLM harness packaging (1-click plugin bundle, MCP App viewer, 13-notation Skill overhaul, `tectra + coral`) deferred to `0.8.x`. |
| **0.2.24** | Preservation-first agent editing, human markup ergonomics & source navigation | `coral_apply_plan` (`#4`) over stdio using the promoted `@coral-viz/language` mutation kernel with stale-revision guards and joint human+agent fixtures; additive human-markup ergonomics edition (optional/inferred binding IDs in `uml-sequence` and `uml-class`, concise node shorthand where ID matches type, streamlined default-edition authoring without breaking frozen `0.2.8`–`0.2.21` files); and `#9a` bidirectional `Show in Diagram` / `Show in Source` navigation. |
| **0.2.26** | Complete visual precision, sequence editing, Edge/a11y catch-up, dense routing & primary `Show HN` | `#6` saved-source canvas waypoints and `#9b` visual sequence diagram editing compiling through the shared mutation kernel; `#8b` full Microsoft Edge + keyboard-only (`UN-12`/`REQ-C3`) and NVDA/VoiceOver accessibility catch-up; dense `25–40+` node cross-group routing polish (`T5`); full uncoached `V1`–`V4` usability sign-off + 8-step human+agent flagship verification; and the primary `Show HN` announcement. |
| **0.8.0 (Public Beta)** | Credible public beta | Directly follows `0.2.26` once the five beta blockers, 8-step flagship acceptance test, `T1`–`T7`, and uncoached `V1`–`V4` usability checks pass ([08-mermaid-launch-acceptance.md](08-mermaid-launch-acceptance.md)). |

### Launch timing decision

Reserve the primary `Show HN` announcement for **`0.2.26`** when the full
human-plus-agent two-PR workflow (*"Coral lets developers and AI agents edit
the same diagrams without losing manual layout"*), human-markup ergonomics,
local `coral serve`, visual sequence editing, and Edge/accessibility parity are
live end-to-end. Use **`0.2.22`** for the public developer preview (GitHub
Action, docs plugins, MCP Registry, targeted technical outreach) and run the
first uncoached `V1`/`V2`/`V4` cohort to feed real friction into
`0.2.23`–`0.2.26`.

## 6. Working definition of Coral 0.8.0 readiness

> An engineer can create a meaningful technical diagram from scratch, import
> one, or generate one with an agent. They can refine it visually, retain
> precise control over its source and geometry, publish it through their
> existing development workflow, and confidently hand it to another engineer or
> agent for future modification.

Freeze total notation count at **`13`** through `0.2.26`, investing notation
craft in depth and authoring ergonomics on flagship everyday notations
(`architecture`, `infrastructure`, `erd`, `flowchart`, and `uml-sequence`).
Defer multi-host AI/LLM harness packaging (1-click plugin bundles, interactive
MCP App viewer UI, full 13-notation Skill overhaul, and optional
`tectra + coral` track), general DOT/PlantUML batch parity, blended visual
similarity scoring, additional notation families, PDF export, real-time cloud
collaboration, enterprise administration, full mobile editing, and proprietary
model investments until post-beta demand justifies them.
