# Coral 0.2.18 release plan

## Scope

The next planning target is 0.2.18. The existing early-market roadmap assigns
loaded example links, a dismissible onboarding cue, and curated starter icon
packs to this release. The roadmap records their market-report provenance and
exit criteria.

The owner directed unfinished 0.2.17 roadmap work into 0.2.18. The carried
item is purposeful browser payload management. Both text-renderer phases,
sequence file-open alignment, and the browser failure fixes belong to 0.2.17.

## Payload management carryover

Measure initial and optional downloads separately for browser embeds and the
editor. Attribute compressed size to layout code, fonts, notation data and
other substantial contributors. Record changes against the published baseline
and propose entry-point budgets and loading boundaries using those results.
The 0.2.17 browser IIFE ceiling is 816 KiB at gzip level 9.

## Existing market allocations

- Example links open the intended preloaded diagram and teach source edit,
  drag/pin and Reflow in a short first session.
- Licensed starter icon packs import through My Icons in one action and
  survive save and reopen.

## Planning and verification

Package version 0.2.17 identifies the published baseline. Implementation of
0.2.18 needs a coordinated version update and its own candidate configuration.
Preserve the published release evidence and frozen source catalogs when
starting that work. New code follows the repository build, test, documentation,
compatibility and exact-SHA release gates.
