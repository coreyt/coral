# Coral 0.2.21 — Slice 20 Status Record

Status: **Complete & Approved (`AC-20.1`–`AC-20.5`)** — implemented and verified
on branch `dev/0.2.21` in `/mnt/data/worktrees/dev-0.2.21` above base SHA
`f487672d9fa744bde73fb44092388c67a8dbf40d` (HITL Gate 1 approval `2026-12-20`).
All five protected paths remained `0 B` diff.

## 1. Completed Scope

- **`AC-20.1` (`0.2.17` Digest Guardrail & Shared Edition Derivation):**
  - Added and exported `editionAdmits0221` in `@coral-viz/language` (no
    `HEADER_MANIFEST_028['0.2.21']` entry yet; scoped to Slices `40`/`50`).
  - Added optional `symbols0221`, `edgeStyles0221`, `connectionRules0221`, and
    `validation0221` on `NotationDefinition`; isolated `snapshotFor0217` via
    `!editionAdmits0221(...)` and stripped `*0221` fields across `snapshotFor`,
    `snapshotFor0214`, and `snapshotFor0217` (plus `sketch` in
    `catalogDigest028.test.ts`).
  - Exported shared `deriveCatalogEdition0221` used by both `svg/serialize.ts`
    and `diagramUtils.ts` (`editionAdmits0214` in `documentCatalogFor029`), and
    extended `auditCatalogPortContracts0211` across `symbols0214`/`0217`/`0221`.
- **`AC-20.2` (Unified Node Measurement, `uml-state` Bounds & `StencilDock`):**
  - Added optional `sizingMode` on `SvgOptions`/`measureSvgNode` and routed
    `diagramUtils.ts` through it (preserving `hybrid`, `uniformByShape`,
    `authored`, post-uniform `fitClassifierFrame028`, and `lowfi`/`hifi` max
    stability).
  - Computed `uml-state` circle and sync-bar glyph ink bounds directly in
    `diagramQuality0211.ts`, added `hideLabel` on `SymbolNode` fallback for
    `uml-state` markers/unlabeled choice, and omitted `lines`/`lineHeightPx` in
    `CORAL_NODE_VIEW_METADATA` when `labelLayout` is undefined.
  - Populated `SymbolPaletteEntry029.symbolId` without altering `entry.symbol`
    placement, wired `symbolId`/`renderStyle028="hifi"`/`paper="#ffffff"` in
    `StencilDock`, and updated `ShapeRenderer` for BPMN event `56×56`
    thumbnails, single-owner BPMN gateway `symbolMarkerPrimitives` (`fill="none"`),
    and `uml-state-final` `paper` fill.
- **`AC-20.3` (Edition-Aware Resolution, `notationSemantics`, AI & Palette):**
  - Exported `getEditionSymbols0221`, `getNotationTypeWordMap0221`, and
    `resolveCatalogSymbol0221` from `@coral-viz/render`, excluding retired Chen
    ERD symbols for `0.2.14+` and returning `{}` for `infrastructure` in
    `'0.2.8'`.
  - Consolidated `symbolRegistry.get` lookups in `useEdgeCompatibility`,
    `validateConnection`, `SymbolNode`, `elk.ts`, `authoringModel`, and
    `useEditorController`.
  - Replaced handwritten `NOTATION_SEMANTICS` with catalog-derived mappings
    defaulting to `'0.2.17'`, unblocked `infrastructure`/Crow's Foot
    `erd`/`uml-state` across `llm/{generate,notationRef,notationLint,prompt,
    semanticAssessment}.ts` while preserving explicit `'0.2.8'` refusal and
    refusing unpinned explicit header pins (`@catalogVersion`,
    `@profileVersion`, `@conformanceLevel`), and generated all `13` Command
    Palette notations dynamically (preserving `notation-arch`).
- **`AC-20.4` (Canonical Containers & `KNOWN_RELATIONS_0214` Parity):**
  - Exported `isContainerKind028`, `KNOWN_RELATIONS_0214`, and
    `CAMEL_RELATION_MAP_0214`; switched `resolveSpatial028` to
    `isContainerKind028` (fixing `group <id>` on non-`group` containers while
    rejecting `sketch` `cloud`).
  - Kept `'cloud'` and `'namespace'` gated on `notationId === 'infrastructure'`
    and childless `data-catalog`/`data-pipeline`/`bpmn-*`/`code-namespace`
    non-elastic; threaded `notationId`/`catalog` into `isContainerNode028`,
    `nodeDisplayText0214`, and `userSymbolOutsideLabels029`.
  - Fixed `sourceOwnedEdits028`, `CanvasPane` nested drop hit-testing
    (`hidden`/finite-positive guards + `parentOffset` subtraction only when
    actually nested + interior clamp `Math.max(20, ...), Math.max(40, ...)`),
    `useEditorController` parent-qualified ID uniqueness/`isSequence` guard/
    committed focus ID, and AuthoringDialog `parentOptions`.
  - Removed unreachable kebab-case keys from `KNOWN_RELATIONS_0214`, kept
    `0.2.8` `batchFlow -> batch-flow`, and added the cross-package parity test
    (`erd: ['attribute', 'inheritance']` allowlist).
- **`AC-20.5` (Shared `TabularCompartmentPresentation` Adapter):**
  - Added `TabularCompartmentPresentation` and
    `resolveTabularCompartmentPresentation0221` (preserving `*0214` signatures)
    and wired `measureSvgNode`, `resolveRenderScene`, `textRenderer/notations`,
    `SymbolNode`, and `InspectorPane` (reading `data.properties` with ERD
    `Columns` heading and skipping empty `<ul />`).

## 2. Independent Pro-Tier Adversarial Reviews

- **Design Review (`12810b3e-28dc-4242-80c1-c15b2ff42d10`):** Initial
  `REQUEST_CHANGES` (`5 P1`, `7 P2`, `1 Nit`) -> `FIX-1` in
  [slice-20/plan.md](../slice-20/plan.md) -> **`APPROVE`** (3 non-blocking
  implementation guardrails applied verbatim).
- **Code & Verification Review (`4c3deab5-bee6-4752-afb2-0a5e6abd82ca`):**
  Initial `REQUEST_CHANGES` (`4 P1`, `5 P2`, plus Nits) -> `FIX-1` resolved all
  findings plus two live bugs caught during verification (`diagramUtils.ts`
  undefined `labelLayout` metadata crash on `uml-state` markers, and
  `sourceOwnedEdits028.ts` negative relative drop coords overlapping container
  captions) -> **`APPROVE`** (`0` remaining `P1` or `P2`).

## 3. Verification Evidence

| Check | Command | Observed Result |
| --- | --- | --- |
| Workspace build | `npm run build` | **PASS** (exit `0`, all `6` packages) |
| API & GraphIR compat | `npm run api-compat` | **PASS** (exit `0`; `api-compat` `62/62`, `graphir-adoption` `16/16`, `typecheck` `6/6`) |
| Language tests | `test:run -w @coral-viz/language` | **PASS** (exit `0`; `46/46` files, `1784/1784`) |
| Render tests & digests | `test:run -w @coral-viz/render` | **PASS** (exit `0`; `144/144` files, `3219/3219`; `catalogDigest028` `10/10`, `edition0217StateVisual` `6/6`, `slice20Backbone` `10/10`) |
| Viz tests | `test:run -w @coral-viz/viz` | **PASS** (exit `0`; `52/52` files, `939/939`; `slice20Backbone` `12/12`, `symbol-node-variants` `66/66`) |
| Diagram editor tests | `test:run -w @coral-viz/diagram-editor` | **PASS** (exit `0`; `150/150` files, `2477` passed, `2` skipped) |
| Browser payload | `test:run -w @coral-viz/browser -- test/bundle.test.ts` | **PASS** (exit `0`; `22/22`; gzip-9 IIFE `825.7 KiB`, ESM `825.7 KiB`, `2` WOFF2 faces) |
| Playwright E2E | `playwright test e2e/slice20-backbone.spec.ts` | **PASS** (exit `0`; `6/6` in `6.6s`, incl. repeated `vpc` drops) |
| Protected paths | `git diff --stat -- symbols/ catalog.json router.ts header-manifest028.ts AppView.tsx` | **PASS** (`0 B` diff across all `5` paths) |
| Banned terms | Banned architecture acronym `rg` scan | **PASS** (`0` hits in diff `+` lines & new files) |

## 4. Non-Blocking Follow-Ups Recorded

- Pre-existing incremental layout behavior (`useEditorController.ts:4817–4870`)
  resets un-dimensioned container DOM box until Reflow after a source-owned
  drop; Slice 20's interior padding clamp (`20, 40`) prevents caption overlap
  alerts cleanly.
- Hardcoded `20`/`40` interior padding constants in `sourceOwnedEdits028.ts`
  can be derived from `containerLayoutOptions028` if multi-line container
  headers are added later.
- Non-`group` container boundary constraints (`vpc`, `subnet`, `composite`,
  `systemBoundary`) accepted by Slice 20's parser require GraphIR `0.2.5`'s
  relaxed strict ancestor container boundary scope contract (adopted in Slice
  40 once `@graph-ir/core@0.2.5` is published; under `@graph-ir/core@0.2.4`
  `verifyPortableSuccessorSource028` still rejects non-`group` scopes).
- Proceeding directly to **Slice 30** (`Visual Craft, Live-Canvas Parity,
  WCAG Contrast & Plain-Text Fidelity`).
