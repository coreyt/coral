# Coral 0.2.21 Release Plan — Core Diagram Craft & Anti-Forking

Status: **Active Pre-Candidate Development (HITL Gate 1 Approved 2026-12-20)** —
active pre-candidate development runs on branch `dev/0.2.21` in
`/mnt/data/worktrees/dev-0.2.21`, cut from `main`
(`73dd9202ed0cfe4d33d425428954587c8175991e`, baseline doc alignment on top of
published immutable **Coral `0.2.20`**, `v0.2.20` /
`3403aeba96ee883a9f559d0d9a4e0815375e9795`). Candidate hardening promotes
`release/0.2.21` (`refs/heads/release/0.2.21`) for exact-SHA
`final_candidate=true` hosted CI per [CLAUDE.md](../../../CLAUDE.md),
[engineering-constraints.md](../../requirements/engineering-constraints.md)
(`ENG-01`–`ENG-06`), and [release-policy.json](../../release-policy.json).

## 1. Release Scope, Ceremony Profile & Locked Guardrails

- **Ceremony Profile:** **Full** (`release-slice-loop`, `almost-escape-hunt`,
  `release-publish-gate`) because `0.2.21` introduces an additive saved-source
  edition (`@coralVersion "0.2.21"`), new catalog hashes (`uml-state@1.2.0`,
  `uml-class@1.1.0` for `uml-note` / `annotation`, and optional clipart
  modernization), Language Specification `1.4.0`, strict conformance rule
  execution, and cross-package geometry/layout refactoring.
- **Included Scope:** All **Track 1** (zero-edition craft, live-canvas parity,
  WCAG contrast, plain-text fidelity, anti-forking unifications, MCP Registry &
  tooling parity, `SPEC.md`/`tree-sitter-coral` sync) and all **Track 2**
  (additive `@coralVersion "0.2.21"` syntax, visual primitives, strict
  conformance, and routing-default reconciliation), sequenced across **9 mod-10
  slices (`Slice 10`–`Slice 90`)**.
- **Explicitly Deferred to `0.2.22+` / `0.3.0`:**
  - Bundled-symbol port-to-anchor layout rebinding.
  - Data-driven `coral-plan/1` expansion beyond `flowchart` (`0.2.22` design /
    `0.2.24` `coral_apply_plan`).
  - Broad `PlantUML` (sequence/class/activity/state/ER/architecture) and `DOT`
    (HTML tables/`record` shapes) importer expansions.
  - Full interactive `uml-sequence` visual authoring (`#9`, `0.2.28+`/`0.3.0`).
  - Retiring legacy `@coral-viz/viz` non-scene fallbacks and collapsing
    `notations/index.ts` into an `EditionDelta[]` engine (`0.3.0`).
  - Official GitHub Action (`#5`), Markdown/docs plugins, and `816 KiB` browser
    payload splitting (`0.2.22`).
  - Upstream `libavoided-js` fixes for ignored `routingStyle: 'polyline'` and
    straight-chord fallback (documented in [slice-10/spikes.md](slice-10/spikes.md)).
- **Hard Invariants:**
  - Owner HITL Gate 1 (`2026-12-20`) locked syntax simplifications `#1`
    (bracketed classifier modifiers), `#2` (inferred `lost`/`found` on `*`
    endpoints), `#3` (bare `:port` identifiers only in Graph-Interchange), `#4`
    kept as `behaviors { ... }`, Spike S2 **Option B** (`@graph-ir/core@0.2.5`
    coordinated before Slice 40 locks), and Spike S4 **Option B**.
  - Immutable frozen catalog digests for editions `0.2.8`, `0.2.9`, `0.2.14`,
    and `0.2.17` (`50/50` manifest entries verified in Spike S1).
  - `@coral-viz/browser` gzip-9 IIFE & ESM strictly `<= 900 KiB` (`921,600 B`,
    target `<= 855 KiB`), exact `2` bundled WOFF2 faces (`Coral Inter` +
    `Coral Lowfi Caveat`).
  - Strictly additive public `@coral-viz/*` APIs (`npm run api-compat` green).
  - Zero retired architecture-framework terminology banned by repo rules.
  - Zero `main`, tag `v0.2.21`, npm, Pages, GitHub Release, or MCP Registry
    mutations until explicit owner HITL Gate 2 authorization.

## 2. Slice 10 Baseline Triage (Observed on `dev/0.2.21` @ `73dd9202`)

| Area | Command / Check | Observed Result |
| --- | --- | --- |
| Primary doc baseline | `git -C /home/coreyt/projects/coral commit` | `73dd9202ed0cfe4d33d425428954587c8175991e` (`6` files, `0` banned terms) |
| Toolchain | `npm run check:toolchain` | **PASS** (`Node 26.8.2`, `npm 12.0.2`) |
| Dependencies | `npm ci` (root + `website/`) | **PASS** (root `679` audited, `15` moderate; `website/` `63` audited, `0` vulns) |
| Workspace build | `npm run build` | **PASS** (all `6` public packages + `diagram-editor`) |
| Dependency audit | `npm run audit:dependencies` | **PASS** (`0` high, `0` critical, `15` moderate across `840` deps) |
| Browser payload | `test:run -w @coral-viz/browser -- test/bundle.test.ts` | **PASS** (`22/22`; gzip-9 IIFE `825.5 KiB`, ESM `825.5 KiB <= 900 KiB`, `2` WOFF2 faces) |
| Catalog digests | `test:run -w @coral-viz/render -- test/catalogDigest028.test.ts` | **PASS** (`10/10`; Spike S1 checked all `50/50` manifest pins) |
| Website baseline | `npm run verify:website` | **PASS** (`19` SVGs, `vite v8.3.7`, 5-route MPA, zero-CDN, a11y, smoke) |
| Docs & contracts | `lint:md`, `check-markdown-links.mjs`, `check:docs`, `requirements-traceability`, `test:capability-truth` | **PASS** (`222` MD files `0` issues; links OK; `38/38` docs; `3/3` traceability; `16/16` capability truth) |

## 3. Empirical Spike Inputs Locked for Downstream Slices

Full measurements and reproduction notes live in [slice-10/spikes.md](slice-10/spikes.md).

- **Spike S1 (`notations/index.ts` digest isolation):** Proved unfiltered
  `snapshotFor0217` mutates `uml-state@1.1.0` digest if a `0.2.21` symbol is
  added, and unstripped `*0221` notation fields mutate `0.2.8`/`0.2.14`
  digests. Slice 20 adds `!editionAdmits0221(...)` filtering to
  `snapshotFor0217` and `*0221` field strip-outs across `snapshotFor`,
  `snapshotFor0214`, and `snapshotFor0217` **before** any `0.2.21` catalog item.
- **Spike S2 (`@graph-ir/core@0.2.4` validator):** Proved UML `enum`
  `literals`, `modifiers`, `List<T>`/`T[]`/optional member types, and unlabeled
  `lost`/`found` sequence edges pass `@graph-ir/core@0.2.4` directly, while
  labeled `lost`/`found` edges and `classifier.kind: "state"` fail schema
  validation. **Owner locked Option B (`2026-12-20`):** coordinate
  `@graph-ir/core@0.2.5` before Slice 40 locks.
- **Spike S3 (`libavoided-js@0.1.3` routing):** Confirmed three constraints
  from reading `libavoided-js/src/router.ts` and benchmarking:
  1. `opts.routingStyle` (`'polyline'`) is ignored (`100%` orthogonal-only) —
     Slice 60 implements `POLYLINE`/`SPLINES` slot spreading, contour
     clearance, anti-hairpin (`DRQ-12` `< 30°`), and self-loop coordination
     **natively** in Coral (`spatial.ts` / `batchRouter0211.ts`), keeping
     `libavoided-js` pinned at `0.1.3`.
  2. `findPath` returning `null` falls back silently to a straight chord
     through obstacles (`router.ts:133–136`, observed `obsHits: 3–18` on
     `grid-12n`/`grid-48n`) — every `libavoided-js` result keeps strict
     post-validation (`isPathOrthogonal`, `respectsEndDirections`,
     `!pathHitsObstacles`, matching `batchRouter0211.ts:824`).
  3. Full-graph `perf-349n` (`349` obs, `348` edges) hung `> 70s`, `grid-48n`
     (`48` obs, `95` edges) took `1,086.55ms` batch vs `573.32ms` single, and
     `perf-349n-10e` took `371.65ms` batch vs `1,186.04ms` single — Slice 60
     keeps `batchRouter0211` analytic passes primary and gates batched
     `libavoided-js` orthogonal fallback strictly to
     `fallbackEdges.length >= 2 && fallbackEdges.length <= 16` and
     `localObstacles.length <= 64` (bounding-box-culled on larger graphs).
- **Spike S4 (bundle budget & clipart strategy):** Baseline IIFE gzip-9 is
  `845,349 B` (`825.54 KiB`), leaving `76,251 B` (`74.46 KiB`) headroom to
  `900 KiB`. Synthetic mock deltas (`+521 B` 36 icons, `+279 B` cells,
  `+306 B` sketch) project `826.60 KiB` (Option A) / `826.98 KiB` (Option B),
  with a conservative real-world estimate of `~3–6 KiB` gzip for hand-authored
  SVG paths (`<= 835 KiB`, well inside `855 KiB` target and `900 KiB` cap).
  **Owner locked Option B (`2026-12-20`):** Option A legacy `anemone` transform
  plus Edition `0.2.21` icon-badged catalog cards and 3-tier `architecture`
  sizing.

## 4. Dependency DAG & Session Rotation Checkpoints

```mermaid
flowchart TD
    S10["Slice 10: Prework, Spikes S1-S4, Requirements & HITL Gate 1"]
    S20["Slice 20: Anti-Forking Backbone & 0.2.17 Digest Guardrail"]
    S30["Slice 30: Visual Craft, Live-Canvas Parity, WCAG & Plain-Text"]
    S40["Slice 40: Edition 0.2.21 Language, Spec, Tree-sitter & Transpiler"]
    S50["Slice 50: Edition 0.2.21 Visual Catalog, Validation & ERD Strict"]
    S60["Slice 60: Layout Policies, POLYLINE/SPLINES & 13-Notation Corpora"]
    S70["Slice 70: MCP Registry, MCP/CLI Parity, Importers & Website"]
    S80["Slice 80: Pre-Tag Almost-Escape & 2-Core Stress Hunt"]
    S90["Slice 90: Release Hardening, Full Matrix, HITL Gate 2 & Publish"]

    S10 --> S20
    S20 --> S30
    S20 --> S40
    S30 --> S50
    S40 --> S50
    S40 --> S60
    S30 --> S70
    S50 --> S70
    S60 --> S70
    S70 --> S80
    S80 --> S90
```

**Mandatory coordinator rotation checkpoints:** after **Slice 10**,
**Slice 30**, **Slice 50**, **Slice 70**, and before **Slice 90** publication.

## 5. Slice-by-Slice Architecture, VerACs, Blast Radius & Verification

| Slice | Traces To | Core Scope & Pre-Stated ACs | Primary Blast Radius | TDD & E2E Exit Gate |
| --- | --- | --- | --- | --- |
| **Slice 10** (`Prework & HITL Gate 1`) | `ENG-01`, `ENG-05`, `ENG-06`, `REQ-A1`–`REQ-F3` | Baseline commit (`73dd9202`), `/mnt/data/worktrees/dev-0.2.21`, Spikes S1–S4, Tier 2 requirements updates, `plan.md`, `hitl-gate-1-notation-review.md`, Pro-tier plan review, owner HITL Gate 1 sign-off. | `dev/releases/0.2.21/*`, `dev/requirements/*`, `PLAN.md`, `CLAUDE.md`, `dev/{ARCHITECTURE,README,ROADMAP}.md` (`0 B` in `packages/*`) | Baseline suite + `lint:md` + `check-markdown-links` + `check:docs` + `requirements-traceability` + `test:capability-truth` + Pro review `APPROVE` + **HITL Gate 1**. |
| **Slice 20** (`Anti-Forking Backbone`) | `REQ-A1`, `REQ-B2`, `REQ-C1`, `REQ-D1`, `REQ-H1` | `AC-20.1` `snapshotFor0217` `!editionAdmits0221` filter + `*0221` strip-outs + `portSlotAllocator0211` auditing `symbols0214`/`0217` + shared `derivedEdition` helper (`svg/serialize.ts:989–998` & `diagramUtils.ts:521–537`, handling `1.2.0` -> `0.2.21` without silent `0.2.8` fallback); `AC-20.2` single `resolveSymbolGeometry` / `measureSvgNode` (replacing `diagramUtils.ts:353–450`), `uml-state` in `diagramQuality0211.ts`, `StencilDock` `symbolId` thumbnails; `AC-20.3` unify 7 symbol/variant resolvers, retire stale `notationSemantics.ts`, unblock `infrastructure`/`erd`/`uml-state` in AI & all `13` notations in Command Palette; `AC-20.4` shared `isContainerKind` (`spatialSource028.ts:431`, `containerGeometry028.ts`, `parrotfishCore.ts`, `sourceOwnedEdits028.ts:876`) + reconcile `KNOWN_RELATIONS_0214`; `AC-20.5` shared `TabularCompartmentPresentation` adapter. | `packages/language/src/parser/{candidate028,spatialSource028}.ts`, `packages/render/src/{notations/index,scene,renderScene028,containerGeometry028,svg/serialize,quality/diagramQuality0211,layout/portSlotAllocator0211,parrotfishCore}.ts`, `packages/viz/src/{compatibility/*,components/SymbolNode.tsx,components/ShapeRenderer.tsx,layout/elk.ts}`, `packages/diagram-editor/src/{notationSemantics,authoringModel,hooks/diagramUtils,sourceOwnedEdits028,useEditorController,components/StencilDock,llm/*}` (`0 B` on `symbols/*`). | RED/GREEN synthetic `0.2.21` digest test, `derivedEdition` `1.2.0` test, `diagramUtils` vs `measureSvgNode` 13-notation parity, non-`group` constraint & parented-drop tests, AI `notationRef`/`notationLint` tests; E2E stencil drop into `vpc`/`composite`/`systemBoundary`, 13-notation Command Palette, ERD height parity, BPMN/`uml-state` thumbnails. |
| **Slice 30** (`Visual Craft, Live-Canvas Parity, WCAG & Plain-Text`) | `REQ-B2`, `REQ-B5`, `REQ-E1`, `REQ-E2`, `REQ-F1`, `REQ-F2`, `DRQ-24` | `AC-30.1` shared `<filter>`/`<pattern>`/marker `<defs>` descriptors mounted in `CanvasPane` & `CoralEditor` + `background0214`/`canvasPattern0216` + `anemone`/dark/`SequenceDiagram` (`parrotfish` prop); `AC-30.2` edge-label z-order above non-container nodes + WCAG `>= 4.5:1` text / `>= 3.0:1` UI + luminance `isDark`; `AC-30.3` 48 duotone `ICON_GLYPHS` + native `infrastructure` provider pills (`0` `edge-text-crossing`); `AC-30.4` tactile `@diagram sketch` under `anemone` + `lowfi` organic contours (`cloud`, `note`, `cylinder`, `hexagon`, `trapezoid`, `triangle`, `actor`, rounded rects); `AC-30.5` structured `erd`/`uml-class` cell sub-runs (`PK`/`FK`/`UK`, right-aligned types, visibility colors, zebra) + `uml-sequence` Anemone polish (`lowfi`/`hifi` byte-identical); `AC-30.6` `textRenderer` via `renderSymbolId`, `renderTextGraph` sequence nesting, `LEFT` horizontal, `@ (x, y)` preserves `compactLayout`; `AC-30.7` browser `<= 900 KiB` (target `<= 855 KiB`), exact `2` WOFF2 faces. | `packages/render/src/{parrotfishCore,parrotfish,visualStyle028,drawingPrimitives028,renderScene028,sequence,svg/serialize,svg/projectScene028,textRenderer/*}.ts`, `packages/viz/src/{components/SpatialSceneSvg028,components/SequenceDiagram,components/EndpointMarkerDefinitions,editor/CoralEditor}.tsx`, `packages/diagram-editor/src/components/CanvasPane.tsx` (`0 B` on `symbols/*`). | RED/GREEN WCAG test suite, native `infrastructure` provider-pill test, `lowfi`/`hifi` sequence byte-equality test, `textRenderer` tests, `bundle.test.ts`; E2E live-canvas `url(#...)` resolution + `#FAF8F4` sketch canvas; Chromium true-font Light/Dark PNG rubric `>= 4.5/5.0` across all 13 notations. |
| **Slice 40** (`Edition 0.2.21 Language, Spec, Tree-sitter, Repair & Transpiler`) | `REQ-A1`, `REQ-A2`, `REQ-A3`, `REQ-D1`, `REQ-D3`, `REQ-E3`, `REQ-F3`, `ENG-06` | `AC-40.1` `editionAdmits0221` (exported from `packages/language/src/index.ts`), initial `HEADER_MANIFEST_028['0.2.21']` (finalized with `uml-state@1.2.0` / `uml-class@1.1.0` / Option B digests in Slice 50), `installedHeaderRuntime028`, Language `1.3.0 -> 1.4.0` (`spellings.ts`, `SPEC.md` §1.1, `check:language-spec`); `AC-40.2` HITL Gate 1–approved syntax (`provider: "k8s"`, UML `enum` `literals`, generic/array/optional types, classifier & member modifiers, `uml-class` `note`, `uml-state` behaviors/regions/pseudostates, ERD column comments, `uml-sequence` `lost`/`found` per Spike S2 choice); `AC-40.3` Graph-Interchange `:port` shorthand, `repairCoralDsl` for `@diagram` saved source (reparse-verified, valid byte-identical), `successorSourceWriter028` & opt-in `printer/index.ts` `0.2.14`–`0.2.21` parity; `AC-40.4` Mermaid transpiler `0.2.21` target eliminating class/ER/state losses (`60/60` corpus green); `AC-40.5` sync `SPEC.md`, `grammar-028.ebnf`, `implementation-deltas.json`, `behavior-matrix.json`, `diagnostics.json`, conformance corpus, and `tree-sitter-coral` (`identifier` rescue, `[$.compartment, $.identifier]` conflicts, non-numeric `erd_column_type` args, `queries/highlights.scm`, regenerated `parser.c`). | `packages/language/{SPEC.md,spec/*,src/index.ts,src/spellings.ts,src/sequence.ts,src/parser/*,src/compactEnd.ts,src/repair.ts,src/printer/index.ts,src/transpile/mermaid/*}`, `packages/tree-sitter-coral/{grammar.js,queries/*,src/*,test/*}`, `packages/render/src/{installedDocument028,successorSourceProjection028,successorInterpretation028,successorSourceWriter028}.ts` (+ coordinated `@graph-ir/core@0.2.5` only if selected at HITL Gate 1). | RED/GREEN edition-gating negative tests (`0.2.17` rejects / `0.2.21` accepts), `repairCoralDsl` `@diagram` + valid byte-identity tests, native `tree-sitter-coral` parity (`provider service`, `varchar(max)`), `check:language-spec`, Mermaid `60/60` + zero-loss `0.2.21` tests; E2E author/validate/highlight/repair/save/reopen `0.2.21` doc. |
| **Slice 50** (`Edition 0.2.21 Visual Catalog, Validation Rules & ERD Strict`) | `REQ-B1`, `REQ-B5`, `REQ-C2`, `REQ-D1`, `UN-04`, `UN-05` | `AC-50.1` `uml-state@1.2.0` (`entry`/`do`/`exit` via shared compartment adapter, `(H)`/`(H*)`, entry/exit points, terminate `×`, dashed orthogonal regions) + finalize `HEADER_MANIFEST_028['0.2.21']` digests (`uml-state@1.2.0`, `uml-class@1.1.0` for `uml-note`/`annotation`, Option B clipart) & `derivedEdition` `1.2.0 -> 0.2.21`; `AC-50.2` sequence `lost`/`found` missing-end black dots (SVG, React, `textRenderer`, a11y); `AC-50.3` clipart-to-card modernization per Spike S4 / HITL Gate 1 + pre-layout 3-tier `architecture` card sizing; `AC-50.4` `validation.rules` evaluation under `0.2.21` strict conformance (13 active rules across 6 notations; excluding 2 Chen-only `erd.ts:113–128` rules), Crow's Foot `erd` strict U2 rule card (retiring Chen `partialCard`), additive `connectionRules0221` (`erd`, `uml-state`, `0.2.14` `block`/`architecture`, `uml-note`), and audit existing strict `architecture` fixtures. | `packages/render/src/{types.ts,notations/*,symbols/state.ts,symbols/uml.ts,symbols/* (Option B only),stateVisual0217.ts,sequence.ts,successorSequenceDisplay028.ts,rulesets/*,graphConformance028.ts,text/sizing.ts,renderScene028.ts,parrotfishCore.ts,textRenderer/*}`, `packages/language/src/parser/header-manifest028.ts`, `packages/viz/src/{compatibility/validateConnection.ts,components/SequenceDiagram.tsx}`, `packages/diagram-editor/src/components/{StencilDock,NodePropertiesPanel}.tsx`. | RED/GREEN `catalogDigest028` (old pins unchanged, `0.2.21` pinned), strict conformance tests for all 13 active `validation.rules` predicates & Crow's Foot ERD, `validateConnection` matrix, `uml-state`, `uml-note`, & `lost`/`found` scene/text tests; E2E Crow's Foot drag-connect green compatibility, `uml-state` `StencilDock` insertion, Light/Dark PNG rubric. |
| **Slice 60** (`Layout Policies, POLYLINE/SPLINES & 13-Notation Corpora`) | `REQ-B3`, `REQ-B4`, `REQ-B5`, `DRQ-01`–`DRQ-23`, `ENG-03` | `AC-60.1` non-hashed `layoutPolicies.ts` replacing `spatial.ts` notation switches (incl. `infrastructure` nested-VPC cycles); `AC-60.2` `'splines'` support in `routeGeometry.ts:17` & `validateFinalRoutes028` + reconciled `0.2.21` `POLYLINE`/`SPLINES` defaults + **native** Coral polyline/spline slot spreading, contour clearance, anti-hairpin (`< 30°`), and self-loop coordination; `AC-60.3` Slice 60 (`0.2.20`) single-edge unconstrained `free` `samePort` relocation; `AC-60.4` `visualFlowAlign0210` cyclic/skip handling, `flowchartSpineAlign0211` `DOWN`/`UP` feedback banding + lift `80`-node cliff, `uml-class` + `labelPlacement` corridor participation, and **bounded** obstacle-validated `libavoided-js@0.1.3` orthogonal batch fallback (`2 <= fallbackEdges <= 16`, `localObstacles <= 64`); `AC-60.5` `routeCorpus0210` `4 -> 12` spatial notations + `LAYOUT_CORPUS_0211` `LEFT`/`UP` (`0` Tier-1 defects, `>= 95.0` mean). | Create `packages/render/src/layout/layoutPolicies.ts`; modify `packages/render/src/layout/{routeGeometry,spatial,batchRouter0211,visualFlowAlign0210,flowchartSpineAlign0211,alignmentPolish0211}.ts`, `packages/render/test/{fixtures/routeCorpus0210,fixtures/layoutCorpus0211,layoutCorpus0211.test,batchRouterScale0220.test}.ts`. | RED/GREEN spline preservation, `samePort` blocked-side relocation, `DOWN`/`UP` feedback, cyclic align, `uml-class`/`labelPlacement` routing, `infrastructure` VPC cycles; `test:route-robustness` (`>= 205`), `layoutCorpus0211` (13 notations, 4 directions), `routeCorpus0210` (12 spatial), uncontended `test:performance`, E2E drag/reflow/waypoint (`p95 <= 45ms`). |
| **Slice 70** (`MCP Registry, MCP/CLI Parity, Importers & Website`) | `REQ-A4`, `REQ-D3`, `REQ-F3`, `REQ-F4`, `REQ-H1`, `UN-06`, `UN-09` | `AC-70.1` `"mcpName": "io.github.coreyt/coral"` + `packages/mcp-server/server.json` (in `"files"`, schema-valid, atomic version guards in `scripts/release-version.test.mjs`); `AC-70.2` `coral_explain` (nested groups, `uml-class`, `uml-sequence`, `0.2.14`–`0.2.21` fields, accurate headings), `coral_layout` (successor-only saved source), modern `coral_generate`, recursive `countSuccessorNodes` in `convert`/`validate`; `AC-70.3` unify CLI (`cliMain.ts:751`) & MCP (`convert.ts:309`) Mermaid `--to json` onto modern ER/State transpiler/GraphIR; `AC-70.4` retire stale disabled `"erd"` entry in `catalog.json:329–332`, regen `website/` via `CORAL_CLI_PATH=../packages/render/dist/cli.js` (holding `website/package.json` on `^0.2.20` pre-publish), pass `verify:website` + docs/lint/capability truth. | Create `packages/mcp-server/server.json`; modify `packages/mcp-server/{package.json,src/tools/*}`, `packages/render/src/cliMain.ts`, `packages/language/src/formats/mermaid.ts`, `packages/diagram-editor/src/example-sources/catalog.json`, `website/src/*`, `docs/**`, `scripts/release-version.test.mjs`. | RED/GREEN built stdio MCP tests (all `7` tools + `server.json`), CLI `--to coral` vs `--to json` parity, `CORAL_CLI_PATH=../packages/render/dist/cli.js` `verify:website` 5-route MPA + WCAG a11y + editor catalog/deep-link E2E. |
| **Slice 80** (`Pre-Tag Almost-Escape & 2-Core Stress Hunt`) | `almost-escape-hunt`, `ENG-03` | Mine `v0.2.17`–`v0.2.20` tail fixes & `main..HEAD`; Max-reviewed `find-a-bug-plan.md`; adversarial + `taskset -c 0,1` probes covering edition backward-compat, compound `POLYLINE`/`SPLINES`/self-loop/VPC/`>160`-node routing, live-canvas vs SVG `<defs>`, `repairCoralDsl` & `tree-sitter-coral` fuzzing, built CLI/MCP/packed consumers, and Firefox + WebKit `#8a` smoke. | `dev/releases/0.2.21/slice-80/find-a-bug-plan.md`, `status/slice-80.md`, TDD regression tests & minimal defect fixes. | Non-vacuous oracles across Linux + 2-core + cross-browser (`UNAVAILABLE / NOT RUN` kept explicit); Pro-tier review `APPROVE` on every fix. |
| **Slice 90** (`Release Hardening, HITL Gate 2 & Multi-Surface Publish`) | `ENG-01`–`ENG-06`, `release-publish-gate` | Atomic `0.2.21` bump across `6` public packages, `diagram-editor`, `package-lock.json`, `server.json` (`scripts/release-version.test.mjs`), runtime constants, `renderer-candidate.json` (`publicationAuthorized: false` pre-HITL), `dev/release-policy.json` (`candidateRef: "refs/heads/release/0.2.21"`), `scripts/pages-restore.mjs` (holding `website/package.json` on `^0.2.20` pre-publish); full local matrix + clean-checkout `build:online && verify:online && clean:static` + Pro Candidate Auditor -> **HITL Gate 2** -> `release/0.2.21` exact-SHA `final_candidate=true` CI (`21/21`) -> `main` -> `publish.yml` (`6/6` live `npm view`) -> `pages.yml` (`HTTP/2 200` + `version.json`) -> `release.yml` (immutable `v0.2.21` + `release-evidence.json` digests) -> bump `website/` to `^0.2.21` -> `closure.md` -> fast-forward primary `main` -> prune `/mnt/data/worktrees/dev-0.2.21` -> `mcp-publisher` `io.github.coreyt/coral`. | Release metadata, `dev/releases/0.2.21/{renderer-candidate.json,verification-summary.md,closure.md,status/slice-90.md}`, `dev/release-policy.json`, `scripts/{release-version.test.mjs,pages-restore.mjs}`, `website/package.json` (post-publish). | Full local & hosted CI matrix green, live npm/Pages/Release/MCP Registry readbacks, clean worktree closeout. |

## 6. Per-Slice Loop & HITL Gates

1. **Per-Slice Micro-Loop (`Slices 20`–`70`):** Scoped `slice-<N>/plan.md` with
   AC + Blast Radius -> read-only `pro` adversarial design review (`<= 1 FIX-1`)
   -> failing RED test(s) -> minimal GREEN implementation + lockstep docs ->
   targeted Playwright E2E / Chromium true-font rubric (visual/layout slices) ->
   read-only `pro` adversarial code & verification review (`<= 4 FIX-n`) ->
   durable `status/slice-<N>.md` commit. One writer per checkout.
2. **HITL Gate 1 (End of Slice 10, `ENG-06`):** Owner reviews and signs off on
   [slice-10/hitl-gate-1-notation-review.md](slice-10/hitl-gate-1-notation-review.md)
   before Slice 20/40/50 implementation starts — covering all 7 `0.2.21`
   syntax/edition items, Spike S2 (`@graph-ir/core@0.2.4` vs `0.2.5`), and
   Spike S4 (clipart Option A vs Option B).
3. **HITL Gate 2 (End of Slice 90, `release-publish-gate`):** Single
   Authorization Envelope before promoting `release/0.2.21` -> `main`,
   publishing npm, promoting Pages, cutting immutable `v0.2.21`, and publishing
   MCP Registry metadata.
