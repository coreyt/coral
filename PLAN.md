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

- **`0.2.21` (Core Diagram Craft Review):** Revisit deferred Core Diagram Craft
  items recorded in `0.2.20` closure (edition-gated `POLYLINE`/`SPLINES`
  defaults, clipart-over-text structural refactors, `uml-state` classifier
  compartments, `validation.rules`, `enum` literal bodies, and the Slice 60
  single-edge unconstrained `samePort` relocation follow-up) ahead of `0.2.22`.
- **`0.2.22` (Publishing & shared mutation design):** Official GitHub Action
  (`.coral` -> SVG/ASCII + stale-output check + anchor-aligned PR visual
  diffs), Markdown/docs plugins (`#5`), internal dogfooding, browser payload
  budgeting against the `816 KiB` pre-`elkjs@0.12.1` baseline (`0.2.20`
  retains the `900 KiB` owner exemption at `825.5 KiB`), and shared design to
  promote `coral-plan/1` into `@coral-viz/language`.
- **`0.2.24` & `0.2.26` (Paired human + agent continuity & primary `Show HN`):**
  `coral_apply_plan` (`#4`, `0.2.24`) and saved-source canvas waypoints (`#6`,
  `0.2.26`) sharing the promoted `@coral-viz/language` mutation kernel,
  verified end-to-end by the 8-step flagship acceptance test ahead of the
  primary `Show HN` integrated workflow launch (`0.2.26`).

Package version `0.2.20` identifies the current released baseline. Language
Specification `1.3.0` and saved-source editions `0.2.8`, `0.2.9`, `0.2.14` and
`0.2.17` retain their independent immutable identities.

Current [requirements](dev/requirements.md),
[architecture](dev/ARCHITECTURE.md), [roadmap](dev/ROADMAP.md), and
[contributor guidance](CLAUDE.md) govern the next work. Coral markup is the
saved source authority.
