# Coral 0.2.18 — Slice 40 Status Record

Status: **Complete (Verified)** — executed on `dev/0.2.18` in
`/mnt/data/worktrees/dev-0.2.18` per frozen
[Slice 40 Plan](../slice-40/plan.md) and
[Slice 30 Status](slice-30.md).

## 1. Completed Scope

- **Shared Example Catalog Expansion (`15` Entries / `13` Notations):**
  - Expanded
    [catalog.json](../../../../packages/diagram-editor/src/example-sources/catalog.json),
    [exampleCatalog.mjs](../../../../packages/diagram-editor/src/exampleCatalog.mjs),
    [exampleSources028.ts](../../../../packages/diagram-editor/src/exampleSources028.ts),
    and [example-catalog.mjs](../../../../scripts/example-catalog.mjs) from `12`
    entries / `10` notations to `15` entries across all `13` active notations,
    adding
    [crows-foot-erd.coral](../../../../packages/diagram-editor/src/example-sources/crows-foot-erd.coral),
    [infrastructure.coral](../../../../packages/diagram-editor/src/example-sources/infrastructure.coral),
    and
    [uml-state.coral](../../../../packages/diagram-editor/src/example-sources/uml-state.coral)
    spanning editions `0.2.8`, `0.2.9`, `0.2.14`, and `0.2.17`.
- **Deep-Linked Preloaded Examples & Lightweight Cue (`#3`):**
  - Added pure URL parsing and deep-link intent resolution in
    [deepLink.ts](../../../../packages/diagram-editor/src/deepLink.ts)
    supporting `?example=<id>&catalog=1.0.0` and `?entry=mermaid-paste` with
    safe fallback on unknown IDs or catalog mismatches.
  - Wired `recoverySettled` non-destructive arbitration in
    [useEditorController.ts](../../../../packages/diagram-editor/src/useEditorController.ts)
    so pending crash recovery or unsaved local work is never silently
    overwritten, while clean profiles open valid example deep links directly
    through the standard file-open transaction and `?entry=mermaid-paste` opens
    the non-destructive Mermaid paste/convert flow.
  - Added dismissible
    [DeepLinkCue.tsx](../../../../packages/diagram-editor/src/components/DeepLinkCue.tsx)
    mounted inside `<Panel id="canvas">` in
    [AppView.tsx](../../../../packages/diagram-editor/src/AppView.tsx).
- **Tests, User Reference Docs & Authoritative Promotion (`P3-14`–`P3-17`,
  `P4-06`):**
  - Added unit and E2E suites in
    [deepLink.test.ts](../../../../packages/diagram-editor/test/deepLink.test.ts),
    [DeepLinkCue.test.tsx](../../../../packages/diagram-editor/test/components/DeepLinkCue.test.tsx),
    and
    [e2e/slice40-deep-links.spec.ts](../../../../e2e/slice40-deep-links.spec.ts).
  - Updated [dev/ARCHITECTURE.md](../../../ARCHITECTURE.md) (`P4-06`, `<= 80`
    cols) and user docs
    [start-from-an-example.md](../../../../docs/use/how-to/start-from-an-example.md),
    [convert-from-mermaid.md](../../../../docs/use/how-to/convert-from-mermaid.md),
    [capabilities.md](../../../../docs/use/reference/capabilities.md),
    [conversion-support.md](../../../../docs/use/reference/conversion-support.md),
    and [notations.md](../../../../docs/use/reference/notations.md).
  - Promoted `UN-01` (`VAC-01.4`) in
    [user-needs.md](../../../requirements/user-needs.md), `REQ-A4` and updated
    `REQ-D1` in
    [system-requirements.md](../../../requirements/system-requirements.md) and
    [dev/requirements.md](../../../requirements.md), and registered `REQ-A4` in
    `REQ_VERIFICATION_LEDGER` in
    [requirements-traceability.test.mjs](../../../../scripts/requirements-traceability.test.mjs).

## 2. Verification Evidence

| Gate | Command / Scope | Result |
| --- | --- | --- |
| Editor build | `npm run build -w @coral-viz/diagram-editor` | **PASS** |
| Workspace typecheck | `npm run typecheck -w @coral-viz/diagram-editor` | **PASS** (`0` TS errors) |
| Unit + coverage | `npm run test:coverage -w @coral-viz/diagram-editor` | **PASS** (`144/144` files, `2,374` tests, `87.21%` Stmts) |
| Example catalog & capability truth | `node --test scripts/example-catalog.test.mjs scripts/capability-truth.test.mjs` | **PASS** (`19/19`) |
| Coral corpus | `coral-corpus` verification | **PASS** (`21/21`) |
| Playwright E2E | Deep-link & guidance journeys (incl. `slice40-deep-links.spec.ts`) | **PASS** (`42/42` tests green) |
| ESLint | `npm run lint` | **PASS** (`0` errors) |
| Markdown lint | `npm run lint:md` | **PASS** (`0` issues repo-wide) |
| Docs & links | `npm run check:docs` | **PASS** (`0` errors) |
| Requirements traceability | `node --test scripts/requirements-traceability.test.mjs` | **PASS** (`3/3` tests green) |

## 3. Handoff Notes

- All `15` shared catalog examples across all `13` notations resolve cleanly
  across editor deep links, `/coral/examples/`, and capability truth tests.
- Clean-profile deep linking and `?entry=mermaid-paste` entry are ready ahead
  of Slice 50 starter icon packs and Slice 60 candidate kickoff.
