# Active Plan

Coral **0.2.22 is the latest published baseline**
([closure record](dev/releases/0.2.22/closure.md), immutable tag `v0.2.22`
`f068abd3c6a1fb9769778d58fef00a0e2ab30aa5`, all six npm packages, production
Pages, official MCP Registry `io.github.coreyt/coral@0.2.22`, and the `21`-job
hosted CI proof, building on `0.2.21`'s immutable
[closure record](dev/releases/0.2.21/closure.md)).

Following the adopted early-market and `0.8.0` public beta direction in
[07-mermaid-replacement-readiness.md](dev/designs/early-market-strategy/07-mermaid-replacement-readiness.md)
and
[08-mermaid-launch-acceptance.md](dev/designs/early-market-strategy/08-mermaid-launch-acceptance.md),
the next planned milestones are:

- **`0.2.23` (Local workbench, forgiving authoring hints & CLI/MCP polish):**
  Ship `#10` local offline `coral serve` workbench (live file reload, zero
  external network requests); add actionable "did you mean" type/symbol/relation
  diagnostics across parser, CLI, MCP, and editor plus notation-aware editor
  autocomplete; add short zero-setup `coral` CLI polish (`render --style
  anemone`, `--format txt`, `guide <notation>`, `from-mermaid`) with a
  Mermaid-in -> Anemone-out "Open in Coral Editor" deep link; and land small
  `@coral-viz/mcp-server` hygiene (`anemone` default + compact/file/`txt`
  output, `coral_generate` regex-heuristic cleanup, and opt-in
  `repairCoralDsl`). Multi-host AI/LLM harness packaging (1-click plugin
  bundles, interactive MCP App UI, full 13-notation `skills/coral/` overhaul,
  and optional `tectra + coral` governed-track packaging) is deferred until
  post-`0.2.26` (`0.8.x`) after `0.2.24` lands `coral_apply_plan` and
  human-markup ergonomics.
- **`0.2.24` (Preservation-first MCP edits, human markup & navigation):**
  Promote the `coral-plan/1` mutation kernel into `@coral-viz/language` and
  ship `coral_apply_plan` (`#4`); deliver an additive human-markup ergonomics
  edition (optional/inferred binding IDs in `uml-sequence` and `uml-class`,
  concise node shorthand where ID matches type, and streamlined default-edition
  authoring without breaking frozen `0.2.8`–`0.2.21` files); and add `#9`
  bidirectional source <-> diagram navigation (`Show in Diagram` /
  `Show in Source`).
- **`0.2.26` (Visual precision, sequence editing, a11y & primary `Show HN`):**
  Ship `#6` saved-source canvas waypoints and `#9` visual sequence diagram
  editing through the shared `@coral-viz/language` mutation kernel; complete
  `#8b` Microsoft Edge + keyboard-only (`UN-12` / `REQ-C3`) and NVDA/VoiceOver
  screen-reader accessibility catch-up; tune dense `25–40+` node cross-group
  auto-routing (`T5`); and pass full uncoached `V1`–`V4` usability plus the
  8-step flagship acceptance test ahead of the primary `Show HN` launch.

Notation count remains frozen at `13` through `0.2.26`, directing all notation
craft into depth and authoring ergonomics on flagship everyday notations
(`architecture`, `infrastructure`, `erd`, `flowchart`, and `uml-sequence`).

Package version `0.2.22` identifies the current released baseline. Language
Specification `1.4.0` and saved-source editions `0.2.8`, `0.2.9`, `0.2.14`,
`0.2.17`, and `0.2.21` retain their independent immutable identities.

Current [requirements](dev/requirements.md),
[architecture](dev/ARCHITECTURE.md), [roadmap](dev/ROADMAP.md), and
[contributor guidance](CLAUDE.md) govern the next work. Coral markup is the
saved source authority.
