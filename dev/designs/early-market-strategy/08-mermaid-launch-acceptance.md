# Coral 0.8.0 public beta acceptance plan

Companion to [07-mermaid-replacement-readiness.md](07-mermaid-replacement-readiness.md)
and [dev/requirements.md](../../requirements.md). This plan separates
**software readiness** and **independent usability** (which gate a `0.8.0`
public beta) from **sustained market adoption** (which the beta itself is meant
to measure toward `1.0`).

Existing `0.2.x` release gates (`ENG-01`–`ENG-06` and Tier 1–2 requirements)
continue unchanged. Target-scoped additions (`P6`, `UN-13`, `UN-14`, `REQ-F4`,
`REQ-F5`, and strengthened clauses on `UN-03`, `UN-06`, and `UN-09`) are
promoted into `dev/requirements/` under Core Rule 5 so shipped `0.2.18`
capability truth (`REQ-H1`) stays exact.

## 1. Revised acceptance model

| Evidence | 0.8.0 public beta | Toward 1.0 |
| --- | --- | --- |
| Automated system verification (`VerAC` + T1–T7) | Required | Required |
| Source integrity and migration honesty | Required | Required |
| Complete primary journeys (flagship 8-step test) | Required | Required |
| Independent usability observations | 3–5 engineers (no coaching) | Broader representative validation |
| External team pilots | Recruit and investigate | Demonstrated repeat usage |
| Second-contributor PRs | Demonstrate internally and seek external examples | Evidence from multiple independent repositories |
| Retention and adoption metrics | Begin collecting during beta | Use to evaluate product-market fit |
| Foreign-format compatibility corpus | Retain and tighten 60-diagram corpus; grow from field failures | Expand according to observed demand |

## 2. The five 0.8.0 release blockers

A `0.8.0` beta candidate must satisfy five non-negotiable categories:

1. **Integrity:** Zero known source corruption, zero silent semantic loss, and
   zero unintended modification of unrelated authored source, comments, or
   identifiers.
2. **Usability:** An unfamiliar engineer can create, import, edit, save
   `.coral`, reopen, and publish a useful diagram without extraordinary
   workarounds.
3. **Continuity:** Human canvas edits and AI agent edits (`coral_apply_plan`)
   preserve previously authored pins, authored connector routes, and diagram
   meaning across Reflow and subsequent revisions.
4. **Publication:** Plain `.coral` source commits cleanly, renders
   reproducibly in CI, detects stale outputs, and produces reviewable PR diffs
   for readers who have not installed Coral.
5. **Honesty:** Public website and documentation examples execute against the
   release CLI, supported capabilities work as described, and material
   limitations or conversion losses are discoverable without hidden drops.

Any confirmed source corruption, silent change of meaning, unexpected diagram
upload, or stale published output passing CI as current blocks release until
fixed and retested.

## 3. Flagship 0.8.0 acceptance test (human + agent continuity)

This single end-to-end journey verifies Coral's core differentiation across
authoring, visual precision, agent editing, publishing, and team handoff:

1. An engineer authors a 20-node architecture diagram in `.coral`.
2. They manually position and pin four key services on the canvas.
3. They adjust three connector routes using saved-source canvas bends.
4. They save the `.coral` source (`Ctrl/Cmd+S`).
5. An AI agent calls `coral_apply_plan` over MCP to introduce a cache service
   and update two relationships.
6. The engineer reopens the diagram and runs **Reflow Layout**.
7. They make a second visual adjustment and save `.coral`.
8. A second contributor (`P6`) reviews the generated PR diff and modifies a
   service without the original author's help.

### Flagship pass criteria

- All unaffected pinned positions hold (`0 px` drift in document coordinates).
- All unaffected authored connector routes keep their identity and order.
- Unrelated source lines, identifiers, and comments remain byte-identical.
- The agent's commit produces a small, topology-focused Git diff.
- Editor canvas and installed CLI SVG renders match under equivalent settings.
- Conflicting or stale-revision edits fail cleanly with actionable diagnostics
  and zero partial mutation.
- The second contributor identifies the changed path, traces failure handling,
  and regenerates cleanly using documented repository commands.

## 4. Tier 1 human validation checks (3–5 independent engineers)

Run an **initial uncoached cohort (`V1`, `V2`, `V4`) in `0.2.22`** so real
cold-start, CLI, and PR-handoff friction feeds into `0.2.23`–`0.2.26`, and
complete **full `V1`–`V4` sign-off in `0.2.26`** ahead of `Show HN`. Record
each session using the
[Tier 1 evidence template](../../requirements/user-needs.md#validation-evidence-record-template).
A human workaround disqualifies the task and triggers a follow-up fix before
`0.2.26` / beta sign-off.

| ID | Traces to | Uncoached session | Beta sign-off focus |
| --- | --- | --- | --- |
| **V1** | `UN-01`, `UN-06` (P1/P5) | Starting from the public page, either create a small architecture diagram or paste a real grouped Mermaid diagram, inspect conversion disclosures, pin two nodes, add a connection, Reflow, and save `.coral`. | 3–5 engineers complete smoothly and accurately state which file is authoritative and what (if anything) changed on import. |
| **V2** | `UN-09`, `UN-13` (P2/P3) | From an empty project using public docs, install `@coral-viz/render`, validate/render a saved `.coral` file, trigger an intentional refusal (including `.coral.json` input), and verify CI exit codes. | Completes cleanly with zero manual JSON extraction; includes at least one Windows check. |
| **V3** | `UN-03`, `UN-04`, `UN-09` (P1/P3) | Execute the flagship human+agent editing loop (pinning, bending, MCP `coral_apply_plan`, Reflow, reopen) on a 15–30 node architecture diagram with realistic labels. | Zero lost pins/bends, zero unrelated diff churn, and clear diagnostics on stale or conflicting edits. |
| **V4** | `UN-13`, `UN-14` (P1/P6) | Publish one `.coral` diagram to a repository PR (linked SVG + alt text + source link + stale check), then hand the PR to a second engineer to review and make a follow-up edit. | Second engineer reads the rendered change quickly and completes a follow-up edit and regeneration without author assistance. |

## 5. Tier 2 automated verification gates (T1–T7)

These machine-checked gates map directly onto `dev/requirements/system-requirements.md`:

### T1 · Public examples and capability claims are executable (`REQ-A4`, `REQ-H1`)

- Generate all website migration and showcase samples directly from the release
  CLI in CI, naming target notation, edition, and conversion diagnostics.
- Verify every displayed `.coral` snippet validates and renders with the
  installed CLI, every deep link opens its declared example cleanly while
  honoring recovery arbitration, and no output carries an unqualified "0 loss"
  label when any warning or info omission exists.

### T2 · Primary `.coral` Save feeds the installed CLI (`UN-13`, `REQ-F4`, `REQ-A1`, `REQ-A2`, `REQ-A3`)

- Verify `Ctrl/Cmd+S` on source-owned Coral documents downloads exact `.coral`
  bytes (with `Save Workspace` retaining `.coral.json` and `Copy CLI Render
  Command` emitting matching style/theme flags).
- Capture actual Playwright download bytes across supported notations
  (including comments, custom IDs, Unicode, pins, and malformed drafts), reopen
  in a clean profile, and run installed `coral validate` and `coral render`
  without intermediate extraction.
- Verify `.coral.json` passed to `coral validate` or `coral render` fails with
  an explicit diagnostic naming the `.coral` source workflow.

### T3 · Honest migration accounting on the 60-diagram corpus (`UN-06`, `REQ-D3`, `REQ-H1`)

- Maintain and strengthen semantic assertions on the existing 60-diagram
  Mermaid corpus (plus negative unsupported/malformed cases), separating
  **semantic changes**, **layout changes**, and **cosmetic/info omissions**.
- Grow the regression suite organically from real user failures rather than a
  speculative 100-diagram holdout.
- Enforce the standing stopping-point invariant: **zero undisclosed changes of
  meaning**, zero silent source overwrites, consistent CLI/API/MCP/editor
  diagnostics, and reversible 1-step Undo in Chrome.

### T4 · Shared human + agent preservation kernel (`UN-03`, `UN-09`, `REQ-A2`, `REQ-B4`, `REQ-C1`, `REQ-C2`, `REQ-F3`)

- Exercise the promoted mutation kernel (`@coral-viz/language`) across both
  `coral_apply_plan` (`0.2.24`) and saved-source canvas waypoint gestures
  (`0.2.26`) on shared native and imported architecture/flowchart fixtures.
- Verify zero drift on unaffected pins, intact authored route identity/order,
  exact byte preservation outside targeted spans, atomic Undo/Redo, zero diff
  from Reflow alone, stale-revision rejection with zero mutation, and clean
  Git merges of disjoint edits.

### T5 · Publication-size legibility and dense routing resilience (`UN-04`, `UN-14`, `REQ-B2`, `REQ-B3`, `REQ-B5`, `REQ-E1`)

- Exercise grouped long-label architecture, infrastructure, and flowchart
  fixtures—including dense `25–40+` node cross-group diagrams (`0.2.26`) with
  cycles, cross-group edges, self-loops, and both flow directions—in editor,
  CLI SVG, and Markdown preview at `800 px` width in light and dark contexts.
- Verify zero clipped/missing labels, zero accidental node/caption collisions,
  tuned auto-routing clearance paired cleanly with `#6` canvas waypoints,
  explicit diagnostics beyond scale limits, and compliance with
  [budgets-and-ceilings.md](../../requirements/specs/budgets-and-ceilings.md).

### T6 · Reproducible repository publishing and anchor-aligned review (`UN-13`, `UN-14`, `REQ-F5`)

- Verify one documented example repository (and internal dogfooding on Coral's
  own `dev/` diagrams) using pinned packages, deterministic SVG/ASCII output
  (byte-identical across clean runs on the same pinned environment), stale-SVG
  detection, missing/malformed/renamed/deleted source checks, fork-PR safety,
  and anchor-aligned visual diffs so adding a node above pinned services does
  not produce noisy full-frame pixel shifts.
- Verify zero document uploads during ordinary offline-capable rendering and
  real desktop Firefox/Safari smoke coverage before broadening browser claims.

### T7 · Human markup ergonomics, local workbench & accessibility parity by `0.2.26` (`UN-02`, `UN-03`, `UN-12`, `REQ-A1`, `REQ-C3`, `REQ-D1`)

- Verify latest-edition `@coralVersion` templates and single-line unpinned fix
  diagnostics (`0.2.22`), actionable "did you mean" type/symbol/relation hints
  plus notation-aware editor autocomplete (`0.2.23`), and additive human-markup
  ergonomics (`0.2.24`: omitted/inferred UML sequence/class IDs, concise node
  shorthand, and streamlined default authoring with zero break to frozen
  `0.2.8`–`0.2.21` editions).
- Verify `#10` offline `coral serve` (`0.2.23`, zero external network
  requests), `#9a` bidirectional `Show in Diagram` / `Show in Source`
  navigation (`0.2.24`), `#9b` visual sequence edits surviving save/reopen
  (`0.2.26`), and `#8b` Microsoft Edge, keyboard-only (`VAC-12.1`, `VAC-12.2`),
  and NVDA/VoiceOver assistive-tech sign-off (`0.2.26`).

## 6. Post-beta market and adoption research (non-blocking for 0.8.0)

Once `0.8.0` is live, track real-world adoption in an evolving GTM research
log rather than blocking beta entry:

- Recruit 3–5 external teams maintaining living architecture or RFC diagrams
  in Git and capture real PRs (initial adoption plus second-contributor or
  agent-assisted follow-up edits within 30 days).
- Record why teams keep Coral, where they hit friction (integration, editing,
  or migration), and which field failures should become permanent regression
  fixtures in the 60+ diagram corpus.
- Use observed retention and second-contributor handoff rates—not traffic
  spikes—to prioritize `0.8.x` through `1.0`.

## 7. Reproduce the 0.2.18 baseline findings

Run this read-only diagnostic from the repository root after building
`@coral-viz/language` and `@coral-viz/render` at the `0.2.18` baseline
(`5db083cf` / `812d1a0d`) to verify the `0.2.20` fixes as they land:

```bash
set -eu
cli=packages/render/dist/cli.js
samples=website/src/data/samples.js
example=packages/diagram-editor/src/example-sources/order-service.coral
node "$cli" validate "$example"
node "$cli" render --format svg "$example" >/dev/null

node --input-type=module <<'JS' | node "$cli" validate || echo "Document rejected"
import { readFileSync } from 'node:fs'
import { createExampleDocument } from './packages/diagram-editor/src/exampleCatalog.mjs'
const read = name => readFileSync('packages/diagram-editor/src/example-sources/' + name, 'utf8')
const doc = createExampleDocument(JSON.parse(read('catalog.json')), 'order-service', read('order-service.coral'))
console.log(JSON.stringify(doc, null, 2))
JS

for i in 0 1 2 3; do
  node -e 'const s = require("fs").readFileSync(process.argv[1], "utf8")
    process.stdout.write([...s.matchAll(/output: `([^`]+)`/g)][+process.argv[2]][1])' "$samples" "$i" |
    node "$cli" validate || echo "Displayed sample $i rejected"
done

flow=$(node -e 'const s = require("fs").readFileSync(process.argv[1], "utf8")
  process.stdout.write(s.match(/input: `([^`]+)`/)[1])' "$samples")
printf '%s\n' "$flow" | node "$cli" convert --from mermaid --strict || echo "Default refused"
printf '%s\n' "$flow" | node "$cli" convert --from mermaid --strict --flowchart-target block
```
