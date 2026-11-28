# Coral 0.2.17 release closure

Closed on 2026-11-28 after publication and independent readback.

The immutable tag `v0.2.17` resolves to product commit
`795b1d36585af39ac8c6303fc2ab45a80314e9ce`.

## Published surfaces

- All six npm packages are published at 0.2.17. Their public registry archive
  integrities match the retained candidate manifest.
- Production Pages reports version 0.2.17 and the exact product commit above.
- The GitHub release is published and immutable. Its evidence asset matches
  the retained manifest digest.

## Evidence

| Gate | Result |
| --- | --- |
| Build, tests, lint, Markdown lint, docs, capability truth | Passed |
| API compatibility and language specification | Passed |
| Final exact-commit local verifier | Passed |
| All thirteen text notation adapters | Simple, moderate and multi-page fixtures passed |
| Browser schema regression | 32 cases passed |
| Full Chromium correctness | 281 tests passed |
| Former intermittent cases | 30 repeated checks passed with four workers and zero retries |
| Hosted final-candidate matrix | Passed, including Linux coverage and Windows product tests |
| Installed consumers | Node 24/26, React 18/19, Linux, macOS and Windows passed |
| Delivery reproducibility and API search | Passed |
| npm, Pages and GitHub release verification | Passed |

- [Final-candidate CI](https://github.com/coreyt/coral/actions/runs/46190314106)
- [npm publication](https://github.com/coreyt/coral/actions/runs/46192650230)
- [Pages promotion](https://github.com/coreyt/coral/actions/runs/46193290381)
- [GitHub release](https://github.com/coreyt/coral/releases/tag/v0.2.17)

The candidate manifest SHA-256 is
`5569172cb2850e8f233a6645927e85e08ad27fb3cf7c0528939e3a8a716881cb`.
The release preflight SHA-256 is
`374f965bacd10ba426cb109c468f08785362ec4bbb2168bcd1870e820e499db8`.

The final browser IIFE measures 827,554 bytes at gzip level 9 within the
owner-approved 835,584-byte ceiling (816 KiB).

## Completed scope and carryover

Both text-renderer phases are complete. Sequence file opening uses the shared
verified transpiler. Dialog focus races and the connector-selection test race
are fixed. Hosted clean installation exposed a missing pinned type entry in
the lockfile, which was repaired. Installed-browser verification exposed a
recursive schema-counter error, which was corrected and regression-tested.

Purposeful browser payload measurement and budgeting moves to the
[0.2.18 plan](../0.2.18/plan.md). The roadmap retains the existing 0.2.18
allocations for example onboarding and starter icon packs. The published
baseline is the starting point for that planning work.
