# Coral 0.2.18 release closure

Closed on 2026-12-06 after publication and independent readback.

The immutable tag `v0.2.18` resolves to product commit
`f14edd1f40a8267353264662cc739710c76dfb75`.

## Published surfaces

- All six npm packages are published at 0.2.18. Their public registry archive
  integrities match the retained candidate manifest.
- Production Pages reports version 0.2.18 and the exact product commit above.
- The GitHub release is published and immutable. Its evidence asset matches
  the retained manifest digest.

## Evidence

| Gate | Result |
| --- | --- |
| Build, tests, lint, Markdown lint, docs, capability truth | Passed |
| API compatibility and language specification | Passed |
| Final exact-commit local verifier | Passed |
| Standalone `website/` MPA build, catalog parity and smoke | Passed (`15` examples, `13` notations) |
| Browser schema and bundle budget (`R-061 AC-4`) | Passed (`818.2 KiB <= 900 KiB`) |
| Full Chromium correctness (`test:e2e`) | 300 tests passed |
| Route robustness (`test:route-robustness`) | 205 tests passed |
| Controlled-hardware performance budgets | Passed (`waypoint p95 = 27.90ms`) |
| Hosted final-candidate matrix (`16` jobs / `20` cells) | Passed, including `website`, Linux coverage, and Windows product tests |
| Installed consumers | Node 24/26, React 18/19, Linux, macOS, and Windows passed |
| Delivery reproducibility and API search | Passed |
| npm, Pages, and GitHub release verification | Passed |

- [Final-candidate CI](https://github.com/coreyt/coral/actions/runs/47729809861)
- [npm publication](https://github.com/coreyt/coral/actions/runs/47740111419)
- [Pages promotion](https://github.com/coreyt/coral/actions/runs/47741136916)
- [GitHub release workflow](https://github.com/coreyt/coral/actions/runs/47741486380)
- [GitHub release](https://github.com/coreyt/coral/releases/tag/v0.2.18)

The candidate manifest SHA-256 is
`e1f0e45549514643f46c758e93fcf875b49371ea98c3b9bbf54f552b25a1013c`.
The release preflight SHA-256 is
`6a62e62024ee6e28255f0d201f7ee8bcc1da846aaa89e412206f9938b640ec8e`.

The final browser IIFE measures 837,866 bytes (818.2 KiB) at gzip level 9
within the owner-approved 921,600-byte ceiling (900 KiB exemption granted
2026-12-03 for `elkjs@0.12.1`, with zero growth from Slices 50, 52, or 60).

## Completed scope and carryover

Slices 10, 20, 30, 40, 50, 52, and 60 are complete: dependency hygiene and
16-job CI (`website` job added), standalone 5-route `website/` MPA with
single-source `15`-example catalog sync, Step 1 workspace layout and viewport
overhaul, shareable `?example=` / `?entry=mermaid-paste` deep links and
`<DeepLinkCue />` focus/re-fit polish, and `74` offline `My Icons` starter
icons across 3 lazy-loaded Vite chunks. Release hardening also fixed a
`batchRouter0211.ts` 180-degree hairpin reversal, VitePress prefetch settle
timing in `online-delivery.integration.test.mjs`, collapsed `BottomPanel`
resize on 2x text scaling, and zero-`node_modules` loading in
`scripts/candidate-artifacts.mjs`.

Payload optimization remains scheduled for `0.2.22` per owner decision, and
bumping `website/package.json` from `@coral-viz/render@^0.2.17` to `^0.2.18`
may be folded into the next release cycle now that `0.2.18` is published.
