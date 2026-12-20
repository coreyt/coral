# Coral 0.2.21 — Slice 10 Status Record

Status: **Complete — Owner HITL Gate 1 (`ENG-06`) Approved (2026-12-20)** —
executed on branch `dev/0.2.21` in `/mnt/data/worktrees/dev-0.2.21`, branched
from `main` (`73dd9202ed0cfe4d33d425428954587c8175991e`) above published
immutable `v0.2.20` (`3403aeba96ee883a9f559d0d9a4e0815375e9795`).

## 1. Completed Scope

- **Baseline Doc Commit on `main` (Not Pushed):**
  - Committed the 6 pre-existing post-`0.2.20` doc updates (`CLAUDE.md`,
    `PLAN.md`, `dev/ARCHITECTURE.md`, `dev/README.md`, `dev/ROADMAP.md`,
    `dev/designs/early-market-strategy/04-top-10-missing-features-early-market.md`)
    on `main` at `73dd9202ed0cfe4d33d425428954587c8175991e` (`6 files changed,
    98 insertions(+), 97 deletions(-)`).
- **Worktree & Dependencies:**
  - Created `/mnt/data/worktrees/dev-0.2.21` on branch `dev/0.2.21` from
    `main`. Installed dependencies (`website/` `npm ci --offline`: `62` added,
    `63` audited, `0` vulns; root `npm ci`: `671` added, `679` audited, `15`
    moderate).
- **Technical Spikes `S1`–`S4` ([spikes.md](../slice-10/spikes.md)):**
  - **S1 (Digest Isolation):** All `50` manifest pins across `0.2.8`–`0.2.17`
    match installed snapshots; proved unfiltered `snapshotFor0217` breaks
    `uml-state@1.1.0` and unstripped `*0221` fields break `0.2.8`/`0.2.14`
    digests, while `!editionAdmits0221` + `*0221` stripping preserves all pins.
  - **S2 (`@graph-ir/core@0.2.4` Validator):** Proved `enum` `literals`,
    modifiers, generic/array/optional types, unlabeled `lost`/`found`, and
    `properties.stateBehaviors0221` pass `0.2.4`; labeled `lost`/`found` and
    `classifier.kind: "state"` fail schema validation.
  - **S3 (`libavoided-js@0.1.3` Routing):** Confirmed `opts.routingStyle` is
    ignored (100% orthogonal), `findPath` silently falls back to straight
    chords through obstacles (`router.ts:133–136`), and `perf-349n` hangs
    `> 70s`. Locked native Coral `POLYLINE`/`SPLINES` coordination + bounded
    (`2 <= fallbackEdges <= 16`, `localObstacles <= 64`) validated fallback.
  - **S4 (Bundle Budget & Clipart Mockup):** Measured baseline IIFE gzip-9
    `845,349 B` (`825.54 KiB`, headroom `76,251 B` to `900 KiB`); synthetic
    deltas project `826.60 KiB` / `826.98 KiB` (`~3–6 KiB` conservative
    estimate for real hand-authored icons); committed durable Light/Dark mockup
    at [clipart-vs-card-comparison.html](../slice-10/clipart-vs-card-comparison.html).
- **Requirements, Planning Docs & HITL Gate 1 Packet:**
  - Updated `dev/requirements/system-requirements.md`,
    `dev/requirements/specs/supported-diagram-types.md`,
    `dev/requirements/specs/diagram-rendering-quality.md`, `PLAN.md`,
    `CLAUDE.md`, `dev/ARCHITECTURE.md`, `dev/README.md`, and `dev/ROADMAP.md`.
  - Authored [plan.md](../plan.md) (9 mod-10 slices, Full Ceremony),
    [spikes.md](../slice-10/spikes.md), and
    [hitl-gate-1-notation-review.md](../slice-10/hitl-gate-1-notation-review.md).
- **Pro-Tier Adversarial Review (`8a5cb148-b087-4b7a-9e4f-49fdc092300a`):**
  - Initial verdict `REQUEST_CHANGES` (`4 P1`, `4 P2`, `4 Nit`), surfacing
    `uml-note` / `uml-class@1.1.0`, Item 2 prefix-modifier/lexer/diagnostic
    precision, Language `1.3.0 -> 1.4.0` scope & `scanEdgePrefix` collisions,
    durable mockup placement, Item 3 `region` lookahead & `grammar.js` updates,
    Item 4 `*` edge cases & `sequence.ts`, Chen-only `erd.ts` rule exclusion,
    and Slice 40->50/70/90 blast-radius owners + `CORAL_CLI_PATH`.
  - Applied all remediations in `FIX-1` plus `MD013` wraps; re-review returned
    **`APPROVE`** (noting two non-blocking follow-ups: showing legacy clipart
    silhouettes alongside cards in future visual reviews, and confirming quoted
    `:port` handling vs `isBareId` in Slice 40 design review).

## 2. Verification Evidence

| Check | Command | Result |
| --- | --- | --- |
| Toolchain | `npm run check:toolchain` | **PASS** (`Node 26.8.2`, `npm 12.0.2`) |
| Workspace build | `npm run build` | **PASS** (all `6` public packages + `diagram-editor`) |
| Dependency audit | `npm run audit:dependencies` | **PASS** (`0` high, `0` critical, `15` moderate / `840` deps) |
| Browser bundle | `test:run -w @coral-viz/browser -- test/bundle.test.ts` | **PASS** (`22/22`; `825.5 KiB <= 900 KiB`, `2` WOFF2 faces) |
| Catalog digests | `test:run -w @coral-viz/render -- test/catalogDigest028.test.ts` | **PASS** (`10/10`) |
| Website baseline | `npm run verify:website` | **PASS** (`19` SVGs, `vite v8.3.7`, 5-route MPA/a11y/smoke) |
| Docs & contracts | `npm run check:docs`, `requirements-traceability`, `test:capability-truth` | **PASS** (`38/38` docs, `3/3` traceability, `16/16` capability truth) |
| Markdown lint & links | `npm run lint:md` & `node scripts/check-markdown-links.mjs` | **PASS** (`225` files, `0` issues; links OK) |
| Protected code & terms | `git diff --stat -- packages/` & banned-term `rg` | **PASS** (`0 B` diff in `packages/*`, `0` hits) |

## 3. Owner HITL Gate 1 Rulings (`2026-12-20`)

Owner approved
[hitl-gate-1-notation-review.md](../slice-10/hitl-gate-1-notation-review.md):

1. **Items `1`–`7` approved** with simplifications `#1` (bracketed classifier
   modifiers: `Entity class [abstract] {`), `#2` (inferred `lost`/`found` on `*`
   endpoints: `client -> *`, `* -> client`, optional explicit annotations), and
   `#3` (bare `:port` identifiers only in Graph-Interchange). Item 3 keeps
   `behaviors { ... }` (`#4`) as drafted.
2. **Spike S2 — Option B locked:** coordinated `@graph-ir/core@0.2.5` bump
   (optional `label?: string` on `lost`/`found` + typed state-behavior contract
   in GraphIR 4, GraphIR 3 untouched), coordinated before Slice 40 locks.
3. **Spike S4 — Option B locked:** Option A Parrotfish `anemone` card transform
   for legacy `0.2.14` docs **plus** Edition `0.2.21` icon-badged catalog cards
   and pre-layout 3-tier `architecture` sizing (`0.2.8`–`0.2.17` frozen).

**Slice 20** (`Anti-Forking Backbone & 0.2.17 Digest Guardrail`) and **Slice
30** have zero dependency on `@graph-ir/core@0.2.5` and proceed immediately.
