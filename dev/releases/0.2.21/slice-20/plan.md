# Coral 0.2.21 — Slice 20 Plan: Anti-Forking Backbone & `0.2.17` Digest Guardrail

Status: **Approved & Complete** — branch `dev/0.2.21` in
`/mnt/data/worktrees/dev-0.2.21`, base SHA `f487672d` (following HITL Gate 1
approval `2026-12-20`). Ceremony Profile: **Full** per [plan.md](../plan.md).

## 1. Objective & Hard Guardrails

Eliminate duplicated geometry, edition, container, symbol-resolution, and
tabular-compartment forks across `@coral-viz/language`, `@coral-viz/render`,
`@coral-viz/viz`, and `@coral-viz/diagram-editor` **and** lock the `0.2.17`
catalog digest isolation guardrail before Slices `30`–`50` add any `0.2.21`
symbols or notation fields.

- **Hard Guardrail 1:** `0 B` diff under `packages/render/src/symbols/*`.
- **Hard Guardrail 2:** Zero frozen catalog digest drift across editions
  `0.2.8`, `0.2.9`, `0.2.14`, and `0.2.17` (`50/50` manifest pins unchanged;
  both `catalogDigest028.test.ts` AND `edition0217StateVisual.test.ts` green).
- **Hard Guardrail 3:** Strictly additive public `@coral-viz/*` APIs
  (`npm run api-compat` green; preserve existing `ClassifierPresentation` and
  `*0214` signatures/return shapes).
- **Hard Guardrail 4:** Do **not** add `HEADER_MANIFEST_028['0.2.21']` yet
  (scoped to Slices `40` and `50`) and do **not** alter `candidate028.ts`
  block-body syntax admission for `0.2.8`/`0.2.14`/`0.2.17`.
- **Hard Guardrail 5:** `@coral-viz/browser` gzip-9 IIFE & ESM stay
  `<= 900 KiB` with exact `2` WOFF2 faces.

## 2. Acceptance Criteria (`AC-20.1`–`AC-20.5`)

### `AC-20.1` — `0.2.17` Digest Guardrail, Port-Contract Audit & Shared `derivedEdition`

1. `packages/language/src/parser/header028.ts` adds and
   `packages/language/src/index.ts` exports
   `editionAdmits0221(version: string): boolean`
   (`major > 0 || minor > 2 || (minor === 2 && patch >= 21)`). Purely additive;
   no `HEADER_MANIFEST_028['0.2.21']` entry yet.
2. `packages/render/src/types.ts` adds optional `NotationDefinition` fields:
   - `symbols0221?: string[];`
   - `edgeStyles0221?: Record<string, NotationEdgeStyle>;`
   - `connectionRules0221?: ConnectionRule[];`
   - `validation0221?: NotationValidation;`
3. `packages/render/src/notations/index.ts`:
   - Imports `editionAdmits0221` from `@coral-viz/language`.
   - In `snapshotFor0217`, filters `symbolRegistry.getAll()`,
     `shapeRegistry.getAll()`, and `glyphRegistry.getAll()` by
     `!item.addedInEdition || !editionAdmits0221(item.addedInEdition)` (closing
     the Spike S1 bug at lines `264–266`).
   - Adds a small local `stripEdition0221Fields(notation)` (or
     `baselineNotationFor028`) helper used in `snapshotFor`, `snapshotFor0214`,
     and `snapshotFor0217` to strip `symbols0221`, `edgeStyles0221`,
     `connectionRules0221`, and `validation0221` before hashing `notation`.
   - Updates `packages/render/test/catalogDigest028.test.ts:45` to strip
     `symbols0214`/`symbols0217`/`edgeStyles0217`/`*0221` before hashing
     `sketch` so future `*0221` fields on `sketch` do not trigger false failures.
   - Exports one shared `deriveCatalogEdition0221(input)` helper from
     `@coral-viz/render` accepting
     `{ coralEdition?: unknown; catalogIdentity?: { id: string;
     version: string } }`:
     returns explicit `coralEdition` string when present, `'0.2.21'` for
     `version === '1.2.0'`, `'0.2.17'` for `uml-state@1.1.0`, `'0.2.14'` for
     `version === '1.1.0' || id === 'infrastructure'`, else `undefined` (never
     silently falling back to `'0.2.8'` on `1.2.0`).
   - Both `packages/render/src/svg/serialize.ts:989–998` and
     `packages/diagram-editor/src/hooks/diagramUtils.ts:521–537` call
     `deriveCatalogEdition0221`. In `diagramUtils.ts:535`, replace
     `(edition === '0.2.14' || edition === '0.2.17')` with
     `edition !== undefined && editionAdmits0214(edition)` so `'0.2.21'` is not
     dropped. (Note: `installedCatalogSnapshotForEdition` still serves the
     `0.2.17` snapshot for `'0.2.21'` until Slices `40`/`50` add `0.2.21`
     manifest entries.)
4. `packages/render/src/layout/portSlotAllocator0211.ts:422–423` updates
   `auditCatalogPortContracts0211` to audit
   `[...(notation.symbols ?? []), ...(notation.symbols0214 ?? []),
   ...(notation.symbols0217 ?? []), ...(notation.symbols0221 ?? [])]`.

### `AC-20.2` — Single Node Measurement Authority, `uml-state` Quality Bounds & `StencilDock` Thumbnails

1. `packages/render/src/svg/serialize.ts` (re-exported from
   `packages/render/src/index.ts`) extends `SvgOptions` additively with
   optional `sizingMode?: SizingMode` and ensures `measureSvgNode` accepts it
   (defaulting to `'adaptive'` so existing callers stay unchanged) while
   covering `erdColumns0214` heights, `nodeDisplayText0214`
   (`technology`/`description`), `fitDiamond`, `fitClassifierFrame028`,
   `fitPlainRectangleInk028`, `isStateMarkerSymbol0217`,
   `isUnlabeledStateChoice0217`, `bpmnEventMinimumSize028`, and
   `bpmnGatewayMinimumSize028`.
2. `packages/diagram-editor/src/hooks/diagramUtils.ts:340–450` replaces
   hand-rolled node measurement and label-layout branches with
   `measureSvgNode` (forwarding `sizingMode` — preserving `'hybrid'` —
   `documentCatalog029: catalog`, `layoutDirection`, and font settings) plus
   `nodeDisplayText0214`, `bpmnEventLabelLayout028`, and
   `bpmnGatewayLabelLayout028`. Retain:
   - `authored` (`node.dimensions !== undefined || frame !== undefined`, line
     `406`),
   - `uniformByShape` pass (lines `411–421`),
   - post-uniform `fitClassifierFrame028` (lines `435–436`), and
   - `lowfi`/`hifi` max-dimension stability (explicitly taking max of `lowfi`
     and `hifi` calls when `legacyDefault` is true, matching `serialize.ts:459`
     behavior without dropping style-switch stability).
3. `packages/render/src/quality/diagramQuality0211.ts:1036–1056` handles
   `isStateCircleSymbol0217(resolved.symbolId)` (computing the circle box from
   `stateCircleRadius0217(placed.width, placed.height)` centered in `fullBBox`)
   and `isStateSyncBarSymbol0217(resolved.symbolId)` (using `fullBBox` directly
   so authored sync-bar dimensions are preserved) instead of generic
   `stencilFit028`.
4. `packages/diagram-editor/src/authoringModel.ts` adds `symbolId?: string` to
   `SymbolPaletteEntry029` (populated on both branches `320` and `343–353`
   strictly for rendering/lookup, leaving `entry.symbol`'s placement contract
   in `useEditorController.ts:7921,7937` untouched).
5. `packages/diagram-editor/src/components/StencilDock.tsx:138–148` passes
   `symbolId={entry.symbolId}`, `renderStyle028="hifi"`, and `paper="#ffffff"`
   to `<ShapeRenderer>`.
6. `packages/viz/src/components/ShapeRenderer.tsx` adds optional
   `paper?: string` (default `'#ffffff'`) and `symbolMarker?: string` (or
   resolves `catalogSymbol029(symbolId)?.marker` internally):
   - **BPMN events (`isBpmnEventSymbol028(symbolId)`):** When
     `finalWidth < 56 || finalHeight < (layoutDirection === 'UP' ||
     layoutDirection === 'DOWN' ? 64 : 68)`
     (e.g., `24px` `StencilDock` thumbnails), do **not** call
     `bpmnEventFrame028` (which throws `render.capability.bpmn-event-size` at
     `bpmnEventVisual028.ts:37–47`). Instead render
     `bpmnEventPathPrimitives028` inside its native `viewBox="0 0 56 56"` scaled
     to `finalWidth × finalHeight`.
   - **BPMN gateways (`isBpmnGatewaySymbol028(symbolId)`):** Render the diamond
     outline plus `symbolMarkerPrimitives(marker)` (from `16×16` viewBox,
     matching `renderScene028.ts:872–886`) centered inside the diamond at ~`40%`
     of `Math.min(finalWidth, finalHeight)` so `X`/`+`/`O`/pentagon stay legible
     at `24×24`. (Note: `bpmnGatewayPathPrimitives028` does not exist.)
   - **`uml-state` markers (`isStateMarkerSymbol0217(symbolId)`):** Render
     `stateMarkerPathPrimitives0217` with `paper ?? '#ffffff'` so
     `uml-state-final` draws its outer ring and inner dot cleanly even when
     `StencilDock.tsx:61` defaults `fill` to `'none'`.
   - Verify non-BPMN/`uml-state` bundled tiles render cleanly under
     `renderStyle028="hifi"` with unchanged `viewBox`.

### `AC-20.3` — Edition-Aware Symbol Resolution, Catalog-Derived `notationSemantics`, Unblocked AI & 13-Notation Command Palette

1. `@coral-viz/render` exports one edition-aware symbol/variant/type-word
   resolution seam (`getEditionSymbols0221(notationId, edition?)`,
   `getNotationTypeWordMap0221(notationId, edition?)`, and
   `resolveCatalogSymbol0221(symbolId, catalog?)`) covering `symbols`,
   `symbols0214`, `symbols0217`, `symbols0221`, and `approvedTypeWords*` for a
   requested edition (defaulting to `'0.2.17'` for modern editor/AI surfaces
   while preserving explicit `'0.2.8'` lookup where frozen `0.2.8` semantics are
   required).
2. Consolidate duplicated symbol/variant lookup sites across:
   - `packages/viz/src/compatibility/useEdgeCompatibility.ts`
   - `packages/viz/src/compatibility/validateConnection.ts`
   - `packages/viz/src/components/SymbolNode.tsx`
   - `packages/viz/src/layout/elk.ts`
   - `packages/diagram-editor/src/authoringModel.ts` (including line `505`
     `symbolRegistry.get`)
   - `packages/diagram-editor/src/useEditorController.ts` (line `932`
     `symbolRegistry.get`)
   - `packages/diagram-editor/src/notationSemantics.ts`
   (`packages/viz/src/waypoints/router.ts:72–82` is already consolidated onto
   `resolveNotationNode028` / `catalogSymbol029`.)
3. `packages/diagram-editor/src/notationSemantics.ts` replaces the stale
   handwritten `NOTATION_SEMANTICS` table with catalog-derived edition-aware
   mappings from `@coral-viz/render` (default `'0.2.17'`, optional `edition`
   parameter), fixing `uml-state` (no longer `{}`), Crow's Foot `erd`, all 11
   `0.2.14` `block` shapes, all `0.2.14` `architecture` words, and camelCase
   `aiml` words (`vectorStore`, `featureStore`). Retain legacy aliases **only**
   when explicitly requesting `'0.2.8'` or for GraphIR 3 interchange helpers
   covered by `notationSemantics.test.ts` (updating unpinned expectations where
   modern `'0.2.17'` behavior is intended).
4. `packages/diagram-editor/src/llm/{generate,notationRef,notationLint,prompt,semanticAssessment}.ts`:
   - Resolve active edition from the saved `@coralVersion` header when present,
     defaulting to `'0.2.17'` (`HEADER_MANIFEST_028['0.2.17']`) rather than
     hardcoded `HEADER_MANIFEST_028['0.2.8']`.
   - Thread `edition` cleanly through `prompt.ts:93,185` ->
     `composeNotationReference(notationId, edition?)` and
     `semanticAssessment.ts:155` -> `lintAgainstNotation(..., edition?)`.
   - Update `generate.ts:36` (`currentVersion`), `121`, `128`, and check
     `changedSavedHeader` (`generate.ts:142`) so saved candidates compare
     against the same resolved edition as `sourceHeader`.
   - Enumerate edition-admitted symbols (`symbols` + `symbols0214` +
     `symbols0217`) instead of bare `notation.symbols`.
   - Unblock `infrastructure`, Crow's Foot `erd`, and `uml-state` by default
     (`'0.2.17'`) while preserving explicit `'0.2.8'` refusal when
     `@coralVersion "0.2.8"` or `edition: '0.2.8'` is specified.
   - Update affected tests explicitly:
     `test/llm/generate.test.ts:70–75`,
     `test/llm/notationRef.test.ts:25–26,40–50,82,180–218`,
     `test/llm/accuracy-fixtures.corpus.test.ts:40–44`, and
     `test/notationSemantics.test.ts:34–116` (keeping explicit `'0.2.8'` checks
     pinned to `'0.2.8'`, updating unpinned defaults to `'0.2.17'`).
5. `packages/diagram-editor/src/useEditorController.ts:7635–7639` builds Command
   Palette notation switch commands dynamically from
   `getAvailableNotations0217()` (all `13` notations), **preserving** existing
   command IDs (`architecture -> 'notation-arch'`, `flowchart`, `bpmn`, `code`,
   `block`) asserted by `useEditorController.test.tsx` and
   `layoutSupersession.test.tsx:82`.

### `AC-20.4` — Single Canonical `isContainerKind028` / `isContainerNode028` & `KNOWN_RELATIONS_0214` Parity

1. `packages/language/src/parser/candidate028.ts` and
   `packages/language/src/index.ts` export `isContainerKind028`,
   `KNOWN_RELATIONS_0214`, and `CAMEL_RELATION_MAP_0214` without widening
   block-body syntax admission for `0.2.8`/`0.2.14`/`0.2.17`.
2. `packages/language/src/parser/spatialSource028.ts:429–440`
   (`resolveSpatial028`, single caller at `candidate028.ts:2418`) replaces
   `owner.nodeKind.value !== 'group'` with
   `!isContainerKind028(profile, owner.nodeKind.value, admits0214, admits0217)`
   (threading `profile`, `admits0214`, `admits0217`) so `group <id>` works on
   `vpc`, `subnet`, `boundary`, `systemBoundary`, `containerBoundary`,
   `composite`, `region`, `cluster`, and `infrastructure` `cloud`, while still
   rejecting leaf nodes (including `sketch` `cloud`) with
   `coral.constraint.reference.kind`.
3. `packages/render/src/containerGeometry028.ts` keeps `isContainerNode028`
   scoped strictly to true structural containers (preserving existing childless
   leaf fixtures `diagramQuality0211.test.ts:19` `data-catalog` and
   `layoutCorpus0211.ts:688,729,825` `data-pipeline`/`bpmn`/`code`!):
   - Extend signature additively:
     `isContainerNode028(node, notationId?, catalog?)`.
   - If `node.classifier` -> `false`.
   - If `node.children?.length` -> `true`.
   - Otherwise return `true` **only** for true structural block-body
     containers: `CONTAINER_TYPES_0214` (`group`, `composite`, `boundary`,
     `systemBoundary`, `containerBoundary`, `account`, `subscription`,
     `project`, `region`, `az`, `availabilityZone`, `vpc`, `vnet`, `subnet`,
     `cluster`, `securityGroup`, `namespace`, `resourceGroup`), structural
     symbols (`infra-boundary`, `uml-state-composite`, `arch-system-boundary`,
     `arch-container-boundary`), or `notationId === 'infrastructure' &&
     node.type === 'cloud'`.
   - Do **not** add bare `'cloud'` (`sketch` leaf), nor convert childless
     `data-catalog`, `data-pipeline`, `bpmn-subprocess`, `bpmn-pool`,
     `bpmn-lane`, or `code-namespace` into elastic frames without children.
     Document this intentional distinction from `isContainerKind028` (parser
     block/constraint admission) vs `isContainerNode028` (render geometry).
   - Thread `notationId`/`catalog` through `containerNodeIds028`, `scene.ts`,
     `svg/serialize.ts`, and `spatial.ts` where available.
4. `packages/diagram-editor/src/sourceOwnedEdits028.ts` +
   `CanvasPane.tsx` + `useEditorController.ts`:
   - Update **both** `appendSourceOwnedNode028` (`sourceOwnedEdits028.ts:799`)
     and `appendSourceOwnedNodeAtPosition0220` (`sourceOwnedEdits028.ts:876`)
     to check `parent !== undefined && isContainerNode028(parent,
     before.graph?.catalog.id ?? before.graph?.profile.id)` (note:
     `projectInstalledSourceToSuccessor028` returns `{ diagnostics, graph? }`,
     not `before.header`).
   - Update line `804` to emit `' {}'` when `isContainerKind028(profileId,
     input.type, admits0214, admits0217)` so newly dropped `vpc`/`composite`/
     `systemBoundary` nodes receive an addressable block body for later drops.
   - Update `CanvasPane.tsx:1119–1126` (`onDropStencil` accepts optional
     `parentId?: string`) to hit-test the innermost rendered structural
     container node under `flow` (smallest area, using `isContainerNode028`).
   - Update `useEditorController.ts:7994–8005` to forward `parentId` into
     `appendSourceOwnedNodeAtPosition0220`, and line `8654` AuthoringDialog
     `parentOptions` to use `isContainerNode028` instead of
     `node.type === 'group'`.
5. `KNOWN_RELATIONS_0214` (`candidate028.ts:1548–1562`): remove unreachable
   kebab-case entries (`'data-flow'`, `'tool-use'`, `'batch-flow'`,
   `'stream-flow'`), keeping reachable camelCase keys mapped via
   `CAMEL_RELATION_MAP_0214` and keeping `candidate028.ts:2257–2258` (`0.2.8`
   `data-engineering` `batchFlow -> batch-flow` used by
   `publicSource028.test.ts:36`). Add a cross-package parity test in
   `packages/render/test/` asserting:
   - Every `notations/*.ts` `edgeStyles` + `edgeStyles0217` key is reachable
     via `KNOWN_RELATIONS_0214` or `CAMEL_RELATION_MAP_0214`, allowing **only**
     the retired Chen `erd` keys: `erd: ['attribute', 'inheritance']`.
   - Separately documents/asserts the intentional extra semantic aliases in
     `KNOWN_RELATIONS_0214` (`architecture`, `erd`, `uml-class`,
     `uml-sequence`, `block`).

### `AC-20.5` — Shared `TabularCompartmentPresentation` Adapter

1. `packages/render/src/scene.ts` (re-exported from `packages/render/src/index.ts`)
   introduces an additive `TabularCompartmentPresentation` type and
   `resolveTabularCompartmentPresentation0221(node)` unifying `uml-class`
   classifiers and Crow's Foot `erd` (`erdColumns0214`), keeping
   `ClassifierPresentation`, `classifierPresentation`,
   `erdEntityPresentation0214`, `effectiveClassifierPresentation0214`, and
   `classifierPresentationMinimumSize0214` backward-compatible.
2. All five consumers route through the shared adapter:
   - `measureSvgNode` (`packages/render/src/svg/serialize.ts`) and
     `diagramUtils.ts`
   - `resolveRenderScene` (`packages/render/src/scene.ts`)
   - `packages/render/src/textRenderer/notations.ts`
   - `packages/viz/src/components/SymbolNode.tsx:226,235–256` (pass
     `properties: data.canonical?.properties`,
     `description: data.canonical?.description`, `documentCatalog029: catalog`,
     plus `isBpmnGatewaySymbol028`, `isStateMarkerSymbol0217`,
     `isUnlabeledStateChoice0217`, and `nodeDisplayText0214` so fallback
     live-canvas ERD height, labels, and compartments match SVG)
   - `packages/diagram-editor/src/components/InspectorPane.tsx:460–528` (add
     read-only tabular compartment summary when `selectedNode.data.canonical`
     carries `classifier` or `properties.erdColumns0214`, preserving existing
     inspector controls and tests)

## 3. File Ownership & Blast Radius

| Package | Owned Files | Out of Scope |
| --- | --- | --- |
| `@coral-viz/language` | `src/index.ts`, `src/parser/header028.ts`, `src/parser/candidate028.ts`, `src/parser/spatialSource028.ts`, `test/*` | `header-manifest028.ts`, grammar/syntax expansion, `SPEC.md`, `tree-sitter-coral` |
| `@coral-viz/render` | `src/index.ts`, `src/types.ts`, `src/notations/index.ts`, `src/containerGeometry028.ts`, `src/scene.ts`, `src/svg/serialize.ts`, `src/layout/portSlotAllocator0211.ts`, `src/layout/spatial.ts`, `src/quality/diagramQuality0211.ts`, `src/textRenderer/notations.ts`, `test/*` | `src/symbols/*` (`0 B` diff), `parrotfishCore.ts`, `src/svg/projectScene028.ts` (Slice 30) |
| `@coral-viz/viz` | `src/components/ShapeRenderer.tsx`, `src/components/SymbolNode.tsx`, `src/compatibility/useEdgeCompatibility.ts`, `src/compatibility/validateConnection.ts`, `src/layout/elk.ts`, `test/*` | `CoralEditor.tsx` `<defs>`/dark mode (Slice 30), `SequenceDiagram.tsx` (Slice 30/50), `waypoints/router.ts` (already clean) |
| `@coral-viz/diagram-editor` | `src/notationSemantics.ts`, `src/authoringModel.ts`, `src/hooks/diagramUtils.ts`, `src/sourceOwnedEdits028.ts`, `src/useEditorController.ts`, `src/components/CanvasPane.tsx` (drop `parentId` hit-test only), `src/components/StencilDock.tsx`, `src/components/InspectorPane.tsx`, `src/llm/{generate,notationRef,notationLint,prompt,semanticAssessment}.ts`, `test/*`, `e2e/*` | `CanvasPane.tsx` `<defs>`/background (Slice 30), `catalog.json` (Slice 70) |

## 4. Key Pitfalls & Deferred Follow-Ups

1. **`sketch` `cloud` & childless `isContainer` symbols:** `sketch-cloud` is a
   leaf; childless `data-catalog`/`data-pipeline`/`bpmn-subprocess`/
   `bpmn-pool`/`bpmn-lane`/`code-namespace` remain non-elastic so
   `diagramQuality0211.test.ts:19` and `layoutCorpus0211.ts:688,729,825` stay
   intact.
2. **Parser backward compatibility:** `candidate028.ts` keeps existing block
   admission untouched for `0.2.8`/`0.2.14`/`0.2.17`.
3. **Dependency direction:** `@coral-viz/language` cannot import
   `@coral-viz/render`; keep `KNOWN_RELATIONS_0214` in `language` and place the
   parity test in `packages/render/test/`.
4. **Command Palette IDs:** Preserve `notation-arch` (not
   `notation-architecture`) and existing sibling IDs.
5. **Unpinned `0.2.8` AI tests:** Existing `llm/*.test.ts` and
   `notationSemantics.test.ts` omit `@coralVersion`; update explicitly per
   `AC-20.3` #3–#4 rather than assuming they carry header pins.
6. **Zero symbol-file churn:** `git diff --stat -- packages/render/src/symbols/`
   must be empty (`0 B`).
7. **Follow-ups noted from review (outside Slice 20):** dedup `serialize.ts`
   `place` vs `measureSvgNode`, swap `spatial.ts:5532` regex for
   `editionAdmits0214`, dedup `generate.ts:36` `installedHeaderRuntime028`,
   single-parse in `sourceOwnedEdits028.ts:866`, `0.2.21` edition in
   `diagramUtils.ts:195` (Slices 40/50), and `llm/spatial/resolve.ts:75,95`.

## 5. TDD RED -> GREEN Test Matrix & E2E Plan

1. **RED tests first (observed failing before production edits):**
   - Synthetic `0.2.21` symbol & `*0221` field digest isolation across
     `snapshotFor`, `snapshotFor0214`, `snapshotFor0217`.
   - `deriveCatalogEdition0221` (`1.2.0 -> '0.2.21'`,
     `uml-state@1.1.0 -> '0.2.17'`, `1.1.0 -> '0.2.14'`) +
     `documentCatalogFor029` retains `'0.2.21'`.
   - `auditCatalogPortContracts0211` covers `symbols0214` and `symbols0217`.
   - 13-notation measurement parity (`diagramUtils` vs `measureSvgNode`),
     including Crow's Foot ERD height, `0.2.14` `technology`/`description`,
     `fitDiamond`, BPMN events/gateways, `uml-state` markers, `hybrid` &
     `uniform` modes.
   - `diagramQuality0211` `uml-state` circle and sync-bar glyph ink bounds.
   - Non-`group` `group <id>` spatial constraint tests (`vpc`, `subnet`,
     `composite`, `systemBoundary`), `sketch` `cloud` leaf rejection, childless
     `data-catalog`/`data-pipeline` non-elastic check, and
     `sourceOwnedEdits028` (`appendSourceOwnedNode028` +
     `appendSourceOwnedNodeAtPosition0220`) parented drop + `' {}'` emission.
   - Cross-package `KNOWN_RELATIONS_0214` vs `notations/*.ts` `edgeStyles`
     parity test (`erd: ['attribute', 'inheritance']` allowlist).
   - AI `notationRef`/`notationLint`/`generate`/`prompt`/`semanticAssessment`
     tests (`infrastructure`, `erd`, `uml-state`, `0.2.14`/`0.2.17` unblocked;
     explicit `'0.2.8'` pins still enforced).
   - `TabularCompartmentPresentation` parity across `measureSvgNode`,
     `resolveRenderScene`, `textRenderer`, `SymbolNode`, and `InspectorPane`.
   - `StencilDock` / `ShapeRenderer` thumbnail tests verifying BPMN events
     render without throwing (`viewBox="0 0 56 56"`), BPMN gateways draw
     `symbolMarkerPrimitives`, and `uml-state-final` draws with `paper` fill.
2. **GREEN & Workspace Gates (all exit `0`):**
   - `npm run build`
   - `npm run api-compat`
   - `npm run test:run -w @coral-viz/language`
   - `npm run test:run -w @coral-viz/render` (must include
     `catalogDigest028.test.ts` AND `edition0217StateVisual.test.ts`)
   - `npm run test:run -w @coral-viz/viz`
   - `npm run test:run -w @coral-viz/diagram-editor`
   - `npm run test:run -w @coral-viz/browser -- test/bundle.test.ts`
   - `git diff --stat -- packages/render/src/symbols/` -> empty (`0 B`)
3. **Targeted Playwright E2E Checks (`packages/diagram-editor`):**
   - Parented StencilDock drop into `vpc` (`infrastructure`), `composite`
     (`uml-state`), and `systemBoundary` (`architecture`).
   - Command Palette lists all `13` notations (preserving `notation-arch`).
   - Crow's Foot ERD entity height parity on live canvas (columns visible, no
     clipping).
   - BPMN event/gateway and `uml-state` initial/final/fork/join StencilDock
     thumbnails render inner glyphs without errors.
