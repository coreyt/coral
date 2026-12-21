# Coral Internal Publishing Pipeline Diagrams

Coral dogfoods its own deterministic `coral publish` workflow on internal
engineering diagrams.

![Coral internal publishing pipeline architecture diagram showing Coral Sources read by coral publish CLI, compared by Anchor-Aligned Diff, and emitted to Docs and PR Summary.](./publishing-pipeline.svg)

This diagram tracks the source-to-docs publishing loop verified in CI by
`npm run check:diagrams`. [View .coral source](./publishing-pipeline.coral).
