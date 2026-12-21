# Coral 0.2.22 Uncoached Human Usability Cohort Kit

Facilitator runbook for running the initial uncoached usability cohort
(`V1`, `V2`, and `V4`) against the Coral `0.2.22` candidate with `3–5`
unfamiliar engineers, per
[08-mermaid-launch-acceptance.md](../../../designs/early-market-strategy/08-mermaid-launch-acceptance.md#4-tier-1-human-validation-checks-35-independent-engineers)
and [user-needs.md](../../../requirements/user-needs.md).

## Cohort scope and purpose

This `0.2.22` cohort collects early **Tier 1 human validation evidence** on
cold-start authoring/migration (`V1`), standalone CLI/CI adoption (`V2`,
including at least one Windows host), and repository PR review/handoff (`V4`).
`V3` (full human + agent continuity via `coral_apply_plan` and saved-source
canvas waypoints) enters full `V1`–`V4` sign-off in `0.2.26` ahead of public
beta launch.

| File | Role |
| --- | --- |
| [participant-brief-v1.md](participant-brief-v1.md) | Self-contained prompt for `V1` (`UN-01`, `UN-06` -> `VAC-01.1`..`VAC-01.4`, `VAC-06.1`) |
| [participant-brief-v2.md](participant-brief-v2.md) | Self-contained prompt for `V2` (`UN-09`, `UN-13` -> `VAC-09.1`, `VAC-13.1`) |
| [participant-brief-v4.md](participant-brief-v4.md) | Self-contained two-engineer prompt for `V4` (`UN-13`, `UN-14` -> `VAC-13.1`, `VAC-14.1`) |
| [recording-sheets.md](recording-sheets.md) | Tier 1 Validation Evidence Record sheets (`P1`–`P5`) using the exact `user-needs.md` schema |
| [fixtures/v1-grouped-mermaid.mmd](fixtures/v1-grouped-mermaid.mmd) | Realistic grouped Mermaid flowchart fixture with subgraphs and CSS directives |
| [fixtures/v2-sample-workspace.coral.json](fixtures/v2-sample-workspace.coral.json) | Sample `.coral.json` workspace export for testing CLI refusal |

## Non-negotiable facilitation rules

1. **Zero coaching:** Hand the participant only their brief, the candidate URL
   or tarball/repo coordinates, and any listed fixture file. Do not hint at
   menus, keyboard shortcuts, CLI flags, or recovery steps while the timer is
   running. If a participant asks "should I click X?", reply "try whatever you
   would normally do" and log the hesitation.
2. **Workaround Budget = `0`:** Per Core Rule 2 in
   [user-needs.md](../../../requirements/user-needs.md), switching notation to
   dodge an error, shortening realistic labels, flipping direction to avoid a
   layout defect, manually extracting `.coral` text from `.coral.json`, or
   hand-editing generated SVG disqualifies a `VAC` pass. Record the exact
   workaround and mark the `Outcome` as `Fail`.
3. **Strict Tier 1 / Tier 2 separation:** Per Core Rule 1 in
   [user-needs.md](../../../requirements/user-needs.md), automated unit, E2E,
   and smoke tests verify Tier 2 (`VerAC`) and never substitute for Tier 1
   human sessions (`VAC`). Never fabricate, backfill, or merge automated checks
   into [recording-sheets.md](recording-sheets.md).
4. **Honest evidence recording:** Record the exact candidate commit SHA,
   participant role (distinct from the implementer where possible), host OS and
   browser version, timestamps, and concrete artifacts (saved `.coral`,
   exported SVG, terminal transcript, or PR link) immediately after each
   session.

## Pre-session environment setup checklist

Complete these checks before inviting a participant into a session:

- Record the exact `0.2.22` candidate git SHA and candidate build/URL:
  - Hosted or preview candidate editor URL (`V1`, `V4` Engineer A) and public
    docs URL (`V2`, `V4`).
  - Packed `0.2.22` tarballs (`graph-ir-core-0.2.5.tgz`,
    `coral-viz-language-0.2.22.tgz`, `coral-viz-render-0.2.22.tgz`) or registry
    version pin once published (`V2`, `V4`).
  - Clean disposable example repository branch initialized from
    [examples/repo-publishing](../../../../examples/repo-publishing/README.md)
    (`V4`).
- Open a **fresh desktop Chrome profile** with empty local storage, empty
  `My Icons`, and no pre-seeded Coral tabs (`V1`, `V4` Engineer A).
- Prepare a **clean empty project directory** with Node.js `>= 24.19.0` on at
  least one Linux/macOS host and at least one **Windows host** (`V2`).
- For `V4` Engineer B, confirm **zero Coral packages are installed globally**
  and no Coral editor tab is open before starting the 60-second review timer.
- Have a stopwatch/timer and screen or terminal transcript recorder ready
  (with participant consent) so timings (`<= 5 min` first diagram in `V1`,
  `<= 60 s` cold PR review in `V4`) are measured, not estimated.
- Verify no internal design docs, `dev/` plans, or facilitator notes are open
  on the participant's screen.

## Cohort staffing matrix (3–5 participants)

Assign `3–5` unfamiliar engineers across slots `P1`–`P5` in
[recording-sheets.md](recording-sheets.md):

- `P1` (Linux or macOS, Chrome desktop): `V1` (create-from-scratch path or
  paste-Mermaid path) + `V2` (POSIX host).
- `P2` (Windows, Chrome desktop + PowerShell/cmd): `V1` (paste-Mermaid path) +
  `V2` (**mandatory Windows host check**).
- `P3` (Linux or macOS, Chrome desktop): `V4` **Engineer A** (author and open
  PR) paired with `P4`.
- `P4` (Linux or macOS, cold reviewer, zero Coral install): `V4` **Engineer B**
  (cold PR review + follow-up edit + stale-SVG recovery).
- `P5` (optional fifth engineer, any supported desktop OS): additional `V1` or
  `V4` Engineer B pass to deepen signal on whichever flow surfaced friction.

## Triaging findings into `0.2.23`–`0.2.26`

After each session, classify every failure, workaround, or hesitation before
closing the cohort:

1. **Field-Failure Regression Loop (`user-needs.md` Core Rule 4):** For every
   disqualifying workaround or failure, first name the `VAC` that caught (or
   missed) it and link any strengthened Tier 1 or Tier 2 requirement in the
   sheet's `Follow-Up` field.
2. **Route fixes to the owning upcoming release:**
   - **`0.2.23` (Authoring & Local Workbench):** Cold-start DSL friction,
     confusing diagnostics, autocomplete/hint gaps, offline `coral serve`
     workflow issues, or CLI install/docs rough edges surfaced in `V1` or `V2`.
   - **`0.2.24` (Shared Kernel, MCP Edits & Ergonomics):** Source-editing
     ergonomics, syntax verbosity, navigation between canvas and source, or
     diff readability gaps surfaced in `V1` or `V4`.
   - **`0.2.26` (Canvas Waypoints, Dense Routing, Accessibility & Full
     Sign-Off):** Visual routing/pinning friction, browser/accessibility gaps,
     and re-running the full uncoached **`V1`–`V4` sign-off cohort** with
     `0` workarounds before public beta promotion.
3. **Blocking severity rule:** Any confirmed source corruption, silent change
   of meaning during Mermaid import, unexpected external diagram upload, or
   stale published SVG passing CI as current blocks `0.2.22` promotion until
   fixed and re-verified.
