# Active Plan

Coral **0.2.18 is released and closed**. Its
[closure record](dev/releases/0.2.18/closure.md) binds immutable tag `v0.2.18`
(`f14edd1f40a8267353264662cc739710c76dfb75`), all six npm packages, production
Pages, and the `16`-job / `20`-cell hosted CI proof (building on `0.2.17`'s
immutable [closure record](dev/releases/0.2.17/closure.md)).

The next planned feature release is **Coral 0.2.20** (not yet branched into a
release candidate). Following the adopted early-market and `0.8.0` public beta
direction in
[07-mermaid-replacement-readiness.md](dev/designs/early-market-strategy/07-mermaid-replacement-readiness.md)
and
[08-mermaid-launch-acceptance.md](dev/designs/early-market-strategy/08-mermaid-launch-acceptance.md):

- **`0.2.20` (First-use credibility & portable `.coral` workflow):** Primary
  `.coral` Save (`Ctrl/Cmd+S`), `Save Workspace` (`.coral.json`), `Copy CLI
  Render Command`, CLI `.coral.json` diagnostics, CLI-generated website
  samples, grounded comparison and loss-accounting copy, notation-scoped
  drag-and-drop stencil palette (Step 2), lightweight `#8a` Firefox/Safari &
  `<800px` read-only view, and forked website launch for targeted technical
  preview (`lobste.rs`, MCP directories, early evaluators).
- **`0.2.22` (Publishing & shared mutation design):** Official GitHub Action
  (`.coral` -> SVG/ASCII + stale-output check + anchor-aligned PR visual
  diffs), Markdown/docs plugins (`#5`), internal dogfooding, browser payload
  budgeting against the `816 KiB` pre-`elkjs@0.12.1` baseline (`0.2.18`
  retains the `900 KiB` owner exemption), and shared design to promote
  `coral-plan/1` into `@coral-viz/language`.
- **`0.2.24` & `0.2.26` (Paired human + agent continuity & primary `Show HN`):**
  `coral_apply_plan` (`#4`, `0.2.24`) and saved-source canvas waypoints (`#6`,
  `0.2.26`) sharing the promoted `@coral-viz/language` mutation kernel,
  verified end-to-end by the 8-step flagship acceptance test ahead of the
  primary `Show HN` integrated workflow launch (`0.2.26`).

Package version `0.2.18` identifies the current released baseline. Language
Specification `1.3.0` and saved-source editions `0.2.8`, `0.2.9`, `0.2.14` and
`0.2.17` retain their independent immutable identities.

Current [requirements](dev/requirements.md),
[architecture](dev/ARCHITECTURE.md), [roadmap](dev/ROADMAP.md), and
[contributor guidance](CLAUDE.md) govern the next work. Coral markup is the
saved source authority.
