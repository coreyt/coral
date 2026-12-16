# Coral 0.2.20 — Slice 60 Status Record (`almost-escape-hunt`)

Status: **Complete (Pro-Tier Code Review Approved)** — executed on branch
`dev/0.2.20` in `/mnt/data/worktrees/dev-0.2.20` above `9ec77cc4`
([Slice 60 Find-a-Bug Plan](../slice-60/find-a-bug-plan.md)).

## 1. Release-History Defect Pattern Mining (`0.2.15`–`0.2.18`)

Mined recent tail-end fixes and post-tag regressions across `0.2.15`, `0.2.17`,
and `0.2.18` (as recorded in [Slice 60 Find-a-Bug Plan](../slice-60/find-a-bug-plan.md)):

1. **Silent fallback or bypass on secondary / non-happy paths:** e.g., Slice 50
   work where `batchRouter0211` caps or early gates allowed pinned self-loops or
   `>160`-node graphs to skip contour routing and collapse into chords.
2. **State / preference races across views & controls:** e.g., `#8a` cross-pane
   sync and `NarrowReadOnlyView0220` mode transitions under rapid user edits.
3. **Packaged consumer / website / bundler parity drift:** e.g., CLI vs library
   parity, self-hosted WOFF2 faces, and `@coral-viz/browser` `<= 900 KiB` gzip-9
   budget.
4. **Input / parser / security / resource-cap hardening:** e.g., malformed
   Mermaid inputs, malicious SVG artwork payloads, and 2-core constrained load.

## 2. Adversarial & Stress Probes Executed

- **Plan Review (`07d4792d-7f30-4146-870b-888550b03bf8`):**
  - Authored [Slice 60 Find-a-Bug Plan](../slice-60/find-a-bug-plan.md),
    approved and committed at `9ec77cc4`.
- **Category 1–4 Built CLI/MCP/Render/Viz/Mermaid Worker (`dddaad8e-b9a5-4391-891c-059b65061b34`):**
  - `44` built CLI probes (`0` uncaught stacks), `16` MCP `coral_render` &
    `coral_convert` checks across all `7` tools, `10` adversarial Mermaid inputs
    (`exit 0`/`1`), React `SequenceDiagram` custom theme checks, and
    `renderText` compact `3`-line `RIGHT` output.
  - **Surfaced Defect (`[P1]`):** Pinned self-loops (and `>160`-node graphs
    bypassing `batchRouter0211`) collapsed into a 2-point through-body chord or
    zero-length SVG dot when surrounded at `14px`, on `uml-class` diagrams, or
    when free/same-port semantic ports were present.
- **2-Core Constrained (`taskset -c 0,1`) Playwright Worker (`d0a75681-8fa0-4dfb-b9c3-c2a7a570fc12`):**
  - Executed Probes `2.1` & `2.2`: `5/5` passed (`34.6s`, `0` `pageerror`, `0`
    `console.error`).
  - **Triaged Non-Defect:** Confirmed `Properties -> Diagram -> Notation` select
    is intentionally disabled per existing contract in
    `InspectorPane.test.tsx:159-168`.
- **Constrained (`taskset -c 0,1`) & Cross-Browser / Consumer Stress:**
  - `npm run test:e2e:performance` (`task-1776`): exited `0`,
    `5 passed | 3 skipped (4.7m)` (waypoint drag `p95 = 27.70ms <= 45ms`,
    `350`/`500`-node drag/zoom, `25`-node flowchart cold/repeat render,
    SVG artwork calibration; `3` My Icons sampled rounds skipped in non-sampled
    mode).
  - `test:route-robustness` (`taskset -c 0,1`): `205/205` (`47.49s`).
  - `test:performance:editor` (`taskset -c 0,1`): `1/1` (`15ms`).
  - `test:performance:language` (`taskset -c 0,1`): `12/12` (`3.60s`).
  - `test:performance:viz` (`taskset -c 0,1`): `1/1` (`31ms` first / `13.9ms` p95).
  - `test:performance:render`: `5/5` files `13/13` on standard host
    (`taskset -c 0,1` cold-start measured `587.5ms > 500ms` under 2-core load).
  - `test:fuzz:extended`: `128/128`. `test:coral-corpus`: `21/21`.
  - `check:icons`: `3732` checked, `3730` accepted, `2` refused (`exit 0`).
  - `smoke:consumer`: PASS.
  - `test:inherited-consumers`: `433/433` + consumer smoke PASS.
  - `test:online-delivery`: `15/15`. `test:e2e:robustness`: `36/36` (`37.6s`).
  - `test:e2e:cross-browser` (`firefox` + `webkit`, unsandboxed): `10/10` (`18.1s`).

## 3. Root-Cause Fix & Pro-Tier Review Resolution

- **Root Cause (`[P1]` Self-Loop Collapse / Zero-Length Dot):**
  - In [spatial.ts](../../../../packages/render/src/layout/spatial.ts), `routeEdge`
    and `fallbackSelfLoopRoute0220` only routed unported self-loops (`!waypoints.length`
    & `!edge.sourcePort && !edge.targetPort`), letting pinned `uml-class` default
    ports, `@symbol` user-symbol ports (`free`, `pin`, `deep`), `>160`-node
    pinned self-loops, and tight `14px` 4-side-blocked nodes collapse to 2-point
    chords or `[P, P]` zero-length segments.
  - In [batchRouter0211.ts](../../../../packages/render/src/layout/batchRouter0211.ts),
    `coordinateSelfLoops0220` skipped distinct unconstrained free ports and lacked
    strict `>= 18px` tier precedence over `[10, 7]` tight gaps and `r = 26`
    authored `labelPlacement` endpoint-marker clearance.
- **TDD RED -> GREEN -> Pro-Tier Review (`de237b74-906b-4a31-9b79-b1622de8e948`):**
  - Initial `REQUEST_CHANGES` (`1 [P1]`, `3 [P2]`) fixed (`FIX-1`):
    1. Extended [spatial.ts](../../../../packages/render/src/layout/spatial.ts)
       `routeEdge` / `fallbackSelfLoopRoute0220` & `samePointSelfLoopCandidates0220`
       to handle all `edge.source === edge.target && !waypoints.length` self-loops
       via a 6-point outward-normal loop for `samePort` (including interior
       escapes `c:deep -> c:deep` and default `uml-class` `north -> north` without
       `coralEdition`), `fixedPairSelfLoopCandidates0220`, mixed fixed/free, and
       single-incidence free pairs synced back via `syncMovablePorts`; added
       `isSelfLoopPortProtected0220` at the `coordinateBatchRoutes0211` call site.
    2. Added `authoredLabelMarkerClear` (`r = 26`, clearing `renderScene028.ts`
       `<= 25px` markers), 4-side `captionSideBlocked` / `captionPenalty`,
       tier-rotated opposite-corner `adjacentBase` (`EAST-NORTH`, `WEST-SOUTH`,
       `WEST-NORTH`, `EAST-SOUTH`) + `fracSlots` spacing for parallel loops,
       and strictly tiered `if (!best)` passes (`[18, 26, 36, 48]`, same-side
       `[18, 28, 40]`, `10`, `7`) in `coordinateSelfLoops0220`.
    3. Added `5` new regression tests (raising
       [batchRouterScale0220.test.ts](../../../../packages/render/test/batchRouterScale0220.test.ts)
       to `12/12` tests).
  - **Re-Review Verdict:** **`APPROVE`** from `de237b74` (recording 1 non-blocking
    `[P2]` edge-case observation for single-edge unconstrained `free` `samePort`
    relocation off ELK-blocked/labeled sides and `2` `[Nit]`s).

## 4. Post-Fix Verification Matrix

| Check | Outcome | Target / Notes |
| :--- | :--- | :--- |
| Targeted render suites | **137/137 passed** (`4/4` files, `7.42s`) | `batchRouterScale0220` (`12/12`), `layoutCorpus0211` (`50/50`), `spatial-corpus029` (`62/62`), `userSymbolLayout029` (`13/13`) |
| `npm run build` | **PASSED** (`exit 0`) | All 6 public packages + editor |
| `test:run -w @coral-viz/render` | **3209/3209 passed** (`143/143` files, `203.79s`) | Full post-fix render suite |
| `npm run test:route-robustness` | **205/205 passed** (`58.97s`) | Orthogonal route robustness |
| `@coral-viz/browser` `test/bundle.test.ts` | **22/22 passed** (`6.28s`) | `gzip -9`: IIFE `825.5 KiB`, ESM `825.5 KiB` (`<= 900 KiB`); `2` WOFF2 faces |
| `npm run api-compat` | **PASSED** (`exit 0`) | `api-compat` `62/62`, `test:graphir-adoption` `16/16`, workspace `typecheck` |
| `npm run lint` | **PASSED** (`exit 0`) | `0` errors (`125` pre-existing warnings) |
| `website` `generate:diagrams` + `diff` | **PASSED (`0 B` diff)** | `19/19` SVGs + fixtures matched |
| `npm run verify:website` | **PASSED** (`exit 0`) | `19` SVGs + fixtures + Vite `8.3.6` build + `home.spec.mjs` |
| `git diff -- packages/render/src/symbols/` | **0 B diff** | Frozen editions `0.2.8`–`0.2.17` untouched |

### Environment Availability (`UNAVAILABLE / NOT RUN` Cells)

- `test:e2e:on-device` (real mobile iOS/Android hardware): **UNAVAILABLE /
  NOT RUN** (no mobile device hardware attached).
- `smoke:api-compat-consumers` external npm registry fetch on Node `24.19.0`:
  **UNAVAILABLE / NOT RUN** (deferred to hosted CI matrix; offline local
  consumer and inherited-consumer smokes passed).
- Windows / macOS native platform runners & hosted GitHub Actions workflows:
  **UNAVAILABLE / NOT RUN** locally (executed on Linux x86_64; hosted CI remains
  a post-authorization gate).

### `0.2.21` Core Diagram Craft Revisit Boundary

`0.2.20` intentionally holds frozen symbol catalogs (`0.2.8`–`0.2.17`) and
architecture/sequence baseline contracts intact (`0 B` diff on
`packages/render/src/symbols/*`), deferring broader core diagram craft upgrades
(including the non-blocking single-edge unconstrained `free` `samePort`
relocation refinement noted by `de237b74`) to `0.2.21`.
