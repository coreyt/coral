# Active Plan

Coral **0.2.20 is the latest published baseline**
([closure record](dev/releases/0.2.20/closure.md), immutable tag `v0.2.20`
`3403aeba96ee883a9f559d0d9a4e0815375e9795`, all six npm packages, production
Pages, and the `16`-job / `20`-cell hosted CI proof, building on `0.2.18`'s
immutable [closure record](dev/releases/0.2.18/closure.md)).

Following the adopted early-market and `0.8.0` public beta direction in
[07-mermaid-replacement-readiness.md](dev/designs/early-market-strategy/07-mermaid-replacement-readiness.md)
and
[08-mermaid-launch-acceptance.md](dev/designs/early-market-strategy/08-mermaid-launch-acceptance.md),
the next planned milestones are:

- **`0.2.21` (Core Diagram Craft & Anti-Forking — Active Pre-Candidate on `dev/0.2.21`):**
  9-slice release plan ([dev/releases/0.2.21/plan.md](dev/releases/0.2.21/plan.md))
  executing all Track 1 (zero-edition visual/live-canvas/WCAG/textRenderer craft,
  anti-forking single-geometry/container/catalog authority, MCP Registry
  `io.github.coreyt/coral`, MCP/CLI & Mermaid `--to json` parity, `repairCoralDsl`
  for `@diagram` source, `SPEC.md`/`tree-sitter-coral` sync) and Track 2
  (additive `@coralVersion "0.2.21"` edition: `provider: "k8s"`, UML `enum`
  literals/modifiers/generic types, `uml-state@1.2.0` behaviors/pseudostates/regions,
  `lost`/`found` sequence edges, edition-gated `POLYLINE`/`SPLINES` defaults,
  `validation.rules` & Crow's Foot `erd` strict conformance, and clipart-to-card
  modernization) under Full Ceremony with HITL Gate 1 (`ENG-06`) and Gate 2.
- **`0.2.22` (Publishing & shared mutation design):** Official GitHub Action
  (`.coral` -> SVG/ASCII + stale-output check + anchor-aligned PR visual
  diffs), Markdown/docs plugins (`#5`), internal dogfooding, browser payload
  budgeting against the `816 KiB` pre-`elkjs@0.12.1` baseline (`0.2.20`
  retains the `900 KiB` owner exemption at `825.5 KiB`), and shared design to
  promote `coral-plan/1` into `@coral-viz/language`.
- **`0.2.23` (AI / LLM harness adoption & agent-native tooling):** Refresh
  `skills/coral/` for `0.2.21+` across all `13` notations and ship a 1-click
  plugin bundle (Skill + MCP server + interactive MCP App viewer); add a short
  zero-setup `coral` CLI entry (`render`, `guide`, `from-mermaid`); upgrade
  `@coral-viz/mcp-server` with catalog-backed `coral_notation_guide` / MCP
  `resources`, `anemone` default + compact/file/`txt` output, `coral_generate`
  cleanup, and opt-in `repairCoralDsl`; make Mermaid-in -> Anemone-out with an
  "Open in Coral Editor" deep link a first-class entry path; and keep Coral
  standalone at the front door while positioning `tectra + coral` as an optional
  governed workflow track.
- **`0.2.24` & `0.2.26` (Paired human + agent continuity & primary `Show HN`):**
  `coral_apply_plan` (`#4`, `0.2.24`) and saved-source canvas waypoints (`#6`,
  `0.2.26`) sharing the promoted `@coral-viz/language` mutation kernel,
  verified end-to-end by the 8-step flagship acceptance test ahead of the
  primary `Show HN` integrated workflow launch (`0.2.26`).

Package version `0.2.20` identifies the current released baseline. Language
Specification `1.4.0` and saved-source editions `0.2.8`, `0.2.9`, `0.2.14` and
`0.2.17` retain their independent immutable identities.

Current [requirements](dev/requirements.md),
[architecture](dev/ARCHITECTURE.md), [roadmap](dev/ROADMAP.md), and
[contributor guidance](CLAUDE.md) govern the next work. Coral markup is the
saved source authority.
