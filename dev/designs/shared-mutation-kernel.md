# Shared Mutation-Kernel Promotion Design (`@coral-viz/language/plan`)

Status: **Approved Prework Design (`Coral 0.2.22`, Slice 10)** — prepares the
single shared, preservation-first mutation kernel for `0.2.24`
(`coral_apply_plan` MCP editing) and `0.2.26` (`#6` saved-source canvas edge
waypoints and `#9` visual `uml-sequence` editing) per the
[0.2.22 Release Plan](../releases/0.2.22/plan.md),
[system-requirements.md](../requirements/system-requirements.md) (`REQ-A2`,
`REQ-C2`, `REQ-F3`), [user-needs.md](../requirements/user-needs.md) (`UN-03`,
`UN-09`), and
[08-mermaid-launch-acceptance.md](early-market-strategy/08-mermaid-launch-acceptance.md)
(`T4`).

## 1. Goals, Authority and Architectural Invariants

### 1.1 Why the Kernel Moves Out of `@coral-viz/diagram-editor`

Today the deterministic `coral-plan/1` engine (under
`packages/diagram-editor/src/llm/plan/`: `registry.ts`, `decode.ts`,
`snapshot.ts`, `execute.ts`, `spatial.ts`, and `stage.ts`) and the
byte-preserving source splice library
(`packages/diagram-editor/src/sourceOwnedEdits028.ts`) live inside
`@coral-viz/diagram-editor`. Because that package depends on React, React Flow,
and browser Web Workers, neither `@coral-viz/mcp-server` (`0.2.24`
`coral_apply_plan`) nor headless CLI/library callers can import it.

Leaving the engine inside the browser editor would force a second mutation
implementation in `@coral-viz/mcp-server`, creating drift between human canvas
edits and agent edits. Promoting the pure protocol, decoder, snapshot engine,
semantic executor, byte-preserving source splices, spatial solver, and
structural diffing into `@coral-viz/language/plan` establishes **one
authoritative mutation kernel** shared by:

- `@coral-viz/diagram-editor` (on-device `coralsmol`, general LLM plans, canvas
  node/edge/position/waypoint/sequence gestures).
- `@coral-viz/mcp-server` (`0.2.24` stdio `coral_apply_plan` and companion
  snapshot inspection).
- Headless CLI and library integrators running Node.js with zero React or DOM.

### 1.2 Hard Package-Boundary Invariant

The Coral workspace maintains a strict one-way dependency DAG across its frozen
`6`-package inventory:

```text
@graph-ir/core
      ^
      |  (ONLY runtime dependency of @coral-viz/language)
@coral-viz/language  (./plan — pure mutation kernel, zero render/ELK/React/DOM)
      ^
      |
@coral-viz/render    (./plan-runtime — installed catalogs, ports, export, SVG layout)
      ^                        ^
      |                        |
@coral-viz/mcp-server    @coral-viz/diagram-editor
(0.2.24 coral_apply_plan) (Web Worker preview, React Flow canvasMeasure, UI)
```

Hard boundary rules enforced in CI (`package.json` dependency audit +
[public-api-compatibility.md](public-api-compatibility.md)):

1. `@coral-viz/language` (including `@coral-viz/language/plan`) depends
   **exclusively** on `@graph-ir/core` (and optional `tree-sitter`). It never
   imports `@coral-viz/render`, `elkjs`, `libavoided-js`, `saxes`, `svgo`,
   React, React Flow, `Worker`, or any DOM global.
2. `@coral-viz/render/plan-runtime` binds `@coral-viz/language/plan` to shipped
   notation catalogs, SHA-256 digests, semantic port resolution, GraphIR `4.0.0`
   export verification, and `layoutGraphForSvg`, with zero React or DOM
   dependencies.
3. `@coral-viz/diagram-editor` remains the sole home of browser-specific
   preview workers (`stage.ts`, `preview.worker.ts`) and React Flow measurement
   (`canvasMeasure.ts`).
4. Both new entry points (`@coral-viz/language/plan` and
   `@coral-viz/render/plan-runtime`) are strictly additive subpath exports; the
   published `6`-package inventory does not change.

### 1.3 Frozen Compatibility and Preservation Invariants

- **Frozen `coralsmol` contract (`flowchart-plan-v1`):** The on-device model
  contract
  ([on-device-model-v312-inline-q4.md](on-device-model-v312-inline-q4.md))
  remains bit-for-bit immutable: protocol `'coral-plan/1'`, `PLAN_LIMITS`
  (`65_536` response bytes, `4_096` string bytes, nesting `16`, `32` ops, `200`
  snapshot nodes, `400` snapshot relations, `2` context rounds), `s` + 7-hex
  snapshot token shape, exact `CompactSnapshot` projection, exact 9 flowchart
  operation schemas, and exact `planResponseJsonSchema('flowchart-plan-v1')` /
  `describePlanContract('flowchart-plan-v1')` outputs.
- **Frozen saved-source editions and catalog digests:** Editions `0.2.8`,
  `0.2.9`, `0.2.14`, `0.2.17`, and `0.2.21` keep immutable header manifests,
  SHA-256 catalog digests, and parser semantics. Plan execution never silently
  upgrades or strips an authored `@coralVersion` header (explicit edition pins
  occur only on opt-in `0.2.9` local-symbol/port-field edits, matching existing
  `pinSourceOwnedEdition029` behavior).
- **Byte-exact preservation and atomic zero-mutation:** Every compiled step
  edits only its owned line-aligned declaration span (or one insertion point).
  Untouched comments, blank lines, quotes, indentation, custom IDs, CRLF/LF
  conventions, `@ (x, y) pinned` coordinates, and `route edge ... { ... }`
  blocks remain byte-identical. Any decode, semantic, port, export, spatial, or
  preservation failure refuses the entire plan atomically with zero partial
  writes.

## 2. Dependency-Inversion Seams

Auditing `packages/diagram-editor/src/llm/plan/*.ts` and
`packages/diagram-editor/src/sourceOwnedEdits028.ts` reveals exactly **5 upward
seams** currently coupling the mutation engine to `@coral-viz/render` or
browser editor internals. Inverting these 5 seams makes
`@coral-viz/language/plan` completely self-contained above `@graph-ir/core`.

| Seam | Current Upward Coupling | Promoted Abstraction (`@coral-viz/language/plan`) | Concrete Binding |
| --- | --- | --- | --- |
| **1. Parse & projection** | `parseInstalledDocument028`, `projectInstalledSourceToSuccessor028`, `pinInstalledDocumentEdition029`, `printUserSymbolDefinition029`, `printSourcePortLine029` | `PlanSourceRuntime` + structural `PlanSourceGraph` / `PlanParsedDocument` types | `@coral-viz/render/plan-runtime` (`createInstalledPlanRuntime`) |
| **2. Catalogs, ports, containers & export gate** | `resolveSuccessorGraphNodes028`, `assessSuccessorSourcePortReferences028`, `assessSuccessorSourcePortLimits029`, `isContainerNode028`, `verifyPortableSuccessorSource028`, `graphIrExportRefusal029`, `successorCoreValidationInput029`, hardcoded `PLAN_CAPABILITIES` | `PlanSemanticValidator` + notation-keyed `resolveCapability` (preserving frozen `flowchart-plan-v1`) | `@coral-viz/render/plan-runtime` (`createInstalledPlanRuntime`, `buildNotationCapability`) |
| **3. Source-owned byte splices** | `packages/diagram-editor/src/sourceOwnedEdits028.ts` calling `@coral-viz/render` directly | Pure splice primitives parameterized by `PlanKernelEnv`, plus `0.2.26` route & sequence hooks | `@coral-viz/language/plan` (consumed by editor, MCP, CLI) |
| **4. Spatial positioning & measurement** | `spatial.ts` importing `successorSourceDisplayWithSemanticPorts028`, `layoutGraphForSvg`, `ResolvedLayoutDiagnostic` | Pure `computeSpatialPositions`, `executePlanWithGeometry`, `MeasurePlanGeometry`, `PlanLayoutDiagnostic` | `previewGeometry` in `@coral-viz/render/plan-runtime`; `canvasGeometry` in `@coral-viz/diagram-editor` |
| **5. Diffing vs. Web Worker preview** | `stage.ts` mixing `diffPlanDocuments` / `alignConnectors` with `renderSvg`, `Worker`, `preview.worker.ts` | Pure `PlanChange`, `diffPlanDocuments`, `alignConnectors` in `@coral-viz/language/plan` | `stage.ts`, `preview.worker.ts`, `canvasMeasure.ts` remain in `@coral-viz/diagram-editor` |

### 2.1 Seam 1: Installed Source Parse and Successor Projection (`PlanSourceRuntime`)

`snapshot.ts`, `execute.ts`, and `sourceOwnedEdits028.ts` currently call
`parseInstalledDocument028` and `projectInstalledSourceToSuccessor028` from
`@coral-viz/render`. Those functions cannot move into `@coral-viz/language`
because `installedDocument028.ts` injects shipped catalog SHA-256 digests
(`installedHeaderRuntime028`), SVG artwork admission (`admitSourceArtwork029`),
and user-symbol outline checks (`checkUserSymbolDefinition029`).

Inversion strategy:

- `@coral-viz/language/plan` defines structural interfaces (`PlanSourceGraph`,
  `PlanSourceNode`, `PlanSourceEdge`, `PlanSourcePort`, `PlanSourceInteraction`,
  `PlanSourceDiagnostic`, `PlanParsedDocument`, `PlanSourceRuntime`) built
  solely from `@graph-ir/core` types (`GraphNode`, `GraphEdge`,
  `RouteIntentSuccessor`, `SpatialConstraintSuccessor`,
  `LayoutOptionsSuccessor`) and `@coral-viz/language` syntax AST types
  (`CandidateNodeSyntax`, `CandidateEdgeSyntax`, `CandidatePortSyntax`,
  `CandidateRouteSyntax`, `CandidateSequenceItemSyntax`). In `0.2.24`,
  `CandidateRouteSyntax` is either additively exported from
  `packages/language/src/index.ts` or imported internally from
  `../parser/candidate028.js`.
- `SuccessorSourceGraph028` in `@coral-viz/render` is structurally assignable
  to `PlanSourceGraph` with zero runtime conversion overhead. In `0.2.24`,
  `packages/render/type-tests/` enforces a compile-time assignability assertion
  (`SuccessorSourceGraph028 extends PlanSourceGraph`) so the two shapes never
  drift.
- `PlanSourceRuntime` exposes `parseDocument(source)`,
  `projectSource(sourceOrDoc)`, and optional edition/printer hooks
  (`pinEdition029`, `printUserSymbolDefinition`, `printSourcePortLine`) so
  local-symbol and port-field splices never import render printers directly.

### 2.2 Seam 2: Notation Catalogs, Port Semantics, Containers and Export Gate

Currently `snapshot.ts`, `execute.ts`, and `sourceOwnedEdits028.ts` reach into
`@coral-viz/render` for port resolution (`resolveSuccessorGraphNodes028`),
written port-reference and `0.2.9` connection-limit checks (`portFinding029`),
container classification (`isContainerNode028`), and the full GraphIR `4.0.0`
export gate (`sourceOwnedGraphForExport028`, which also calls
`validateGraphIRSuccessorWithCatalog` from `@graph-ir/core` at
`sourceOwnedEdits028.ts:2` — `@graph-ir/core` is already a permitted dependency
of `@coral-viz/language`, whereas `verifyPortableSuccessorSource028`,
`graphIrExportRefusal029`, and `successorCoreValidationInput029` belong to
`@coral-viz/render`). Meanwhile `registry.ts` hardcodes only
`'flowchart-plan-v1'` in `PLAN_CAPABILITIES`.

Inversion strategy:

- `PlanSemanticValidator` injects four pure, deterministic callbacks:
  1. `resolveNodePorts(graph)`: returns
     `ReadonlyMap<string, PlanNodePortResolution>` (semantic ports +
     diagnostics) for snapshot construction and endpoint validation.
  2. `checkPorts(source, graph)`: returns the first `PlanRefusal`
     (`coral.port.*`, `coral.symbol.unknown`, `coral.variant.unknown`, or
     `0.2.9` connection limit finding), or `undefined`.
  3. `checkExportGate(source, graph)`: runs portable integrity, export refusal,
     and `validateGraphIRSuccessorWithCatalog` (`@graph-ir/core`) verification,
     returning `PlanRefusal | undefined`.
  4. `isContainer(node, graph, effectiveVersion)`: combines catalog container
     predicates (`isContainerNode028`) with language syntax container kinds
     (`isContainerKind028`).
- **Notation-keyed `PlanCapability` resolution beyond flowchart:**
  `FLOWCHART_PLAN_V1` (`'flowchart-plan-v1'`) stays frozen as a constant in
  `@coral-viz/language/plan`. Because both `uml-class` and `uml-sequence`
  share `profile.id === 'uml'` (differentiated by `profile.kind` or
  `catalog.id`), `PlanSemanticValidator.resolveCapability(notationOrProfile,
  edition)` accepts either a canonical notation ID (`graph.catalog.id`, e.g.,
  `'uml-sequence'`, `'uml-class'`, `'architecture'`, `'flowchart'`) or
  `{ id: string; kind?: string }` (mirroring `profileId028` in
  `packages/render/src/successorInterpretation028.ts:72-76`).
- **Concrete capability data sources:** `buildNotationCapability` in
  `@coral-viz/render/plan-runtime` derives edition-gated capabilities across
  all 13 notations from actual shipped sources:
  - `getNotationTypeWordMap0221` (`packages/render/src/notations/index.ts:320`)
    for edition-filtered node type words.
  - `KNOWN_RELATIONS_0214` (`packages/language/src/parser/candidate028.ts`) for
    known relation spellings.
  - `isContainerKind028` (`packages/language/src/parser/candidate028.ts`) and
    `isContainerNode028` (`packages/render/src/containerGeometry028.ts`) for
    container predicates.
  - Explicit per-notation capability metadata tables owned by
    `@coral-viz/render/plan-runtime` supplying model-facing node/relation
    descriptions, `defaultRelationType`, container kind lists, and offered
    `edgeDirections` (which `notationRegistry` does not carry today).
  - Resolving `'flowchart'` with `frozenFlowchart: true` always returns the
    exact immutable `FLOWCHART_PLAN_V1` object for `coralsmol` parity.

### 2.3 Seam 3: Pure Byte-Preserving Source-Edit Splices

`packages/diagram-editor/src/sourceOwnedEdits028.ts` (`1,272` lines) contains
zero React or DOM code. Its only non-language/non-core imports are the Seam 1
and Seam 2 functions from `@coral-viz/render` (whereas
`validateGraphIRSuccessorWithCatalog` at `sourceOwnedEdits028.ts:2` is already
from `@graph-ir/core`).

**Naming and backward-compatibility policy:** Promoted splices in
`@coral-viz/language/plan` drop historical release-edition suffixes (`028`,
`029`, `0220`) and take `PlanKernelEnv` as their first argument.
`packages/diagram-editor/src/sourceOwnedEdits028.ts` retains every existing
`*028` / `*029` / `*0220` export as a thin bound alias over `editorPlanEnv` so
editor callers experience zero breaking changes.

Promoted splice inventory:

- **Core utilities:** `canonicalJson`, `newlineOf` (promoted from
  `newlineOf029` at `sourceOwnedEdits028.ts:1161`),
  `hasLineCommentOutsideQuotes`, `declarationSpan` (promoted from
  `packages/diagram-editor/src/llm/plan/execute.ts:433`), and the new
  standalone guard `assertOwnedSpanPreserved` (extracted from `compilePass` at
  `execute.ts:458-464`).
- **Node & edge structural splices:** `appendSourceOwnedNode`,
  `appendSourceOwnedNodeAtPosition` (promoted from
  `appendSourceOwnedNodeAtPosition0220`), `deleteSourceOwnedLeafNode`,
  `deleteSourceOwnedGroup` (promoting currently unexported
  `deleteSourceOwnedGroup028` at `sourceOwnedEdits028.ts:612`),
  `deleteSourceOwnedNodeWithConnections`, `deleteSourceOwnedSelection`,
  `appendSourceOwnedEdge`, `deleteSourceOwnedEdges`.
- **Label & geometry splices:** `editSourceOwnedNodeLabel`,
  `removeSourceOwnedNodeLabel`, `editSourceOwnedNodeLabelPlacement`,
  `editSourceOwnedEdgeLabel`, `removeSourceOwnedEdgeLabel`,
  `setSourceOwnedNodePosition`, `editSourceOwnedNodePositions`.
- **Edition `0.2.9` symbol & port splices:** `pinSourceOwnedEdition`,
  `editSourceOwnedSymbolDefinition`, `editSourceOwnedPortFields`,
  `connectorsNamingPort`.
- **Reserved `0.2.26` `#6` route/waypoint splice hooks:**
  `setSourceOwnedEdgeRoute` and `clearSourceOwnedEdgeRoute` operating on
  `CandidateRouteSyntax` (`route edge <id> { ... }`) blocks, guaranteeing
  byte-exact preservation of surrounding statements, comments, and unrelated
  routes.
- **Reserved `0.2.26` `#9` `uml-sequence` splice hooks:**
  `appendSourceOwnedParticipant`, `deleteSourceOwnedParticipant`,
  `reorderSourceOwnedParticipants`, `insertSourceOwnedSequenceMessage`,
  `updateSourceOwnedSequenceMessage`, `deleteSourceOwnedSequenceMessage`,
  `insertSourceOwnedSequenceFragment`, `appendSourceOwnedFragmentOperand`, and
  `deleteSourceOwnedSequenceFragment` operating on
  `CandidateSequenceItemSyntax` and `sequence.ts` helpers.

Every splice follows the identical 4-step proof loop: validate precondition ->
compute minimal byte offsets -> splice without reprinting -> reparse and assert
`canonicalJson(after) === canonicalJson(expected)`.

### 2.4 Seam 4: Pure Spatial Positioning and `MeasurePlanGeometry`

Inspecting `packages/diagram-editor/src/llm/plan/spatial.ts` and
`packages/diagram-editor/src/llm/spatial/transform.ts` confirms that every
geometric computation—`computeSpatialPositions`
(`packages/diagram-editor/src/llm/spatial/transform.ts:11`), `placementOrder`,
`shiftNegativeFrames`, `keepCanvas`, `unsatisfied`, bounded overlap repair
(`LOCAL_REPAIR_LIMIT = 200`), and post-layout containment/reflow checks—is pure
arithmetic over `SpatialRect` and `PlanSourceGraph`.

The sole render dependency inside `spatial.ts` is the 11-line helper
`previewGeometry` (calling `successorSourceDisplayWithSemanticPorts028` and
`layoutGraphForSvg`) plus the `ResolvedLayoutDiagnostic` type import.

Inversion strategy:

- Move `SpatialRect`, `SpatialPlan`, `SpatialSnapshotNode`,
  `SpatialPositionResult`, `computeSpatialPositions` (from
  [spatial-command-core.md](spatial-command-core.md)), `PlanLayoutDiagnostic`,
  `PlanGeometry`, `MeasurePlanGeometry`, `LOCAL_REPAIR_LIMIT`, and
  `executePlanWithGeometry` into `@coral-viz/language/plan`.
- Move `previewGeometry` into `@coral-viz/render/plan-runtime` so MCP and CLI
  can supply deterministic SVG-layout measurement when executing spatial plans.
- Keep `canvasGeometry` and `canvasRects` in
  `packages/diagram-editor/src/llm/plan/canvasMeasure.ts` because they read
  live React Flow state and editor layout settings.

### 2.5 Seam 5: Pure Diffing vs. Editor Preview Workers

`packages/diagram-editor/src/llm/plan/stage.ts` currently combines two distinct
responsibilities:

1. **Pure document diffing (`PlanChange`, `diffPlanDocuments`,
   `alignConnectors`):** depends only on `PlanSourceGraph`, `preorder`, and
   `canonicalJson`. Promoted directly into `@coral-viz/language/plan` (with
   `alignConnectors` exported) so `coral_apply_plan` (`0.2.24`) and editor
   staging emit identical deterministic change lists.
2. **Detached browser preview and commit lifecycle (`stagePlan`,
   `renderPlanPreview`, `runPlanPreviewTask`, `offThread`, `preview.worker.ts`,
   `planStageIsOpen`, `discardPlanStage`):** depends on `renderSvg`, Web
   `Worker`, `AbortSignal`, and editor live-base polling. Remains inside
   `@coral-viz/diagram-editor`, importing `diffPlanDocuments` and
   `alignConnectors` from `@coral-viz/language/plan`.

## 3. Public TypeScript API Contracts

### 3.1 Package `exports` Additions

```json
// packages/language/package.json (additive subpath)
{
  "exports": {
    "./plan": {
      "types": "./dist/plan/index.d.ts",
      "import": "./dist/plan/index.js"
    }
  }
}
```

```json
// packages/render/package.json (additive subpath)
{
  "exports": {
    "./plan-runtime": {
      "types": "./dist/planRuntime.d.ts",
      "import": "./dist/planRuntime.js"
    }
  }
}
```

### 3.2 `@coral-viz/language/plan` API Contract

Signatures below marked `/* additive */` expand the current
`diagram-editor`-internal signatures strictly additively (accepting optional
`PlanCapability`, `PlanKernelEnv`, or `sourceDigest`).

```ts
import type {
  GraphEdge,
  GraphIR,
  GraphNode,
  LayoutOptionsSuccessor,
  RelationshipEnd,
  RouteIntentSuccessor,
  SpatialConstraintSuccessor,
} from '@graph-ir/core';
import type {
  CandidateEdgeSyntax,
  CandidateNodeSyntax,
  CandidatePortSyntax,
  CandidateRouteSyntax, // exported from ../index.js (or internal ../parser/candidate028.js)
  CandidateSequenceItemSyntax,
  DiagnosticRange,
  UserSymbolDefinition,
} from '../index.js';

// ---- Protocol, Limits & Capabilities ---------------------------------------

export const PLAN_PROTOCOL = 'coral-plan/1' as const;
export const PLAN_IDENTIFIER: RegExp;
export const LOCAL_REPAIR_LIMIT = 200;
export const RENUMBER_UNNAMED_CONNECTORS = true;

export const PLAN_LIMITS: {
  readonly responseBytes: 65_536;
  readonly stringBytes: 4_096;
  readonly nesting: 16;
  readonly operations: 32;
  readonly snapshotNodes: 200;
  readonly snapshotRelations: 400;
  readonly contextRounds: 2;
};

export type PlanOperationName =
  | 'node.add'
  | 'entity.label.set'
  | 'entity.label.unset'
  | 'edge.add'
  | 'edge.remove'
  | 'node.remove'
  | 'layout.relative'
  | 'layout.arrange'
  | 'layout.boundary';

/** Additive operation families introduced in 0.2.26 (excluded from flowchart-plan-v1). */
export type ExtendedPlanOperationName =
  | PlanOperationName
  | 'edge.route.set'
  | 'edge.route.clear'
  | 'sequence.participant.add'
  | 'sequence.participant.remove'
  | 'sequence.participant.reorder'
  | 'sequence.message.add'
  | 'sequence.message.remove'
  | 'sequence.message.update'
  | 'sequence.fragment.add'
  | 'sequence.fragment.operand.add'
  | 'sequence.fragment.remove';

export interface PlanCapability<
  TOp extends string = ExtendedPlanOperationName,
> {
  readonly id: string;
  readonly version: number;
  readonly profile: string;
  readonly edition?: string;
  readonly operations: readonly TOp[];
  readonly nodeTypes: Readonly<Record<string, string>>;
  readonly containers: readonly string[];
  readonly relationTypes: Readonly<Record<string, string>>;
  readonly defaultRelationType: string;
  readonly edgeDirections: readonly (
    | 'none'
    | 'first-to-second'
    | 'second-to-first'
    | 'both'
  )[];
  readonly symbols: readonly string[];
  readonly unsupported: readonly string[];
}

/** Frozen on-device coralsmol capability (immutable, 9 baseline ops only). */
export const FLOWCHART_PLAN_V1: PlanCapability<PlanOperationName>;
export const PLAN_CAPABILITIES: Readonly<Record<string, PlanCapability>>;

/* additive: accepts either a registered capability ID or a resolved PlanCapability */
export function planResponseJsonSchema(
  capability: string | PlanCapability,
): Record<string, unknown>;
/* additive: accepts either a registered capability ID or a resolved PlanCapability */
export function describePlanContract(
  capability: string | PlanCapability,
): string;

// ---- Dependency-Inversion Runtime & Validator Seams ------------------------

export interface PlanSourceDiagnostic {
  readonly code: string;
  readonly message: string;
  readonly range?: DiagnosticRange;
  readonly severity?: 'error' | 'warning' | 'info';
}

export type PlanSourcePortAnchor =
  | { readonly kind: 'auto' | 'side' | 'corner' }
  | {
      readonly kind: 'exact';
      readonly position: 'N' | 'S' | 'E' | 'W' | 'NE' | 'NW' | 'SE' | 'SW';
    }
  | { readonly kind: 'symbol'; readonly id: string };

export interface PlanSourcePort {
  readonly id: string;
  readonly direction: 'in' | 'out' | 'inout';
  readonly anchor?: PlanSourcePortAnchor;
  readonly label?: string;
  readonly maxConnections?: number;
}

export type PlanSourceNode = Omit<GraphNode, 'ports' | 'children'> & {
  semanticPorts?: readonly PlanSourcePort[];
  stateBehaviors?: Array<{ kind: 'entry' | 'do' | 'exit'; text: string }>;
  children?: PlanSourceNode[];
};

export type PlanSourceEdge = Omit<
  GraphEdge,
  | 'source'
  | 'target'
  | 'sourcePort'
  | 'targetPort'
  | 'sourceEnd'
  | 'targetEnd'
  | 'routeIntent'
  | 'style'
> & {
  first: { node: string; port?: string };
  second: { node: string; port?: string };
  direction: 'none' | 'first-to-second' | 'second-to-first' | 'both';
  routeIntent?: RouteIntentSuccessor;
  proximityHint?: 1 | 2 | 3 | 4 | 5 | 6;
  firstEnd?: RelationshipEnd;
  secondEnd?: RelationshipEnd;
  style?: NonNullable<GraphEdge['style']> & {
    strokeColor?: string;
    strokeWeight?: 'regular' | 'thick';
    motion?:
      | { kind: 'static' }
      | {
          kind: 'animated';
          direction: 'auto' | 'first-to-second' | 'second-to-first';
        };
  };
};

export type PlanSourceMessageKind =
  | 'synchronous'
  | 'asynchronous'
  | 'return'
  | 'create'
  | 'destroy';

export interface PlanSourceInteractionItem {
  kind:
    | 'message'
    | 'fragment'
    | 'note'
    | 'activation-start'
    | 'activation-end'
    | 'region';
  id: string;
}

export interface PlanSourceFragmentOperand {
  id: string;
  guard?: { id: string; text: string };
  items: PlanSourceInteractionItem[];
}

export type PlanSourceFragment =
  | {
      id: string;
      kind: 'loop' | 'opt' | 'critical' | 'break';
      operands: [PlanSourceFragmentOperand];
    }
  | {
      id: string;
      kind: 'alt' | 'par';
      operands: [
        PlanSourceFragmentOperand,
        PlanSourceFragmentOperand,
        ...PlanSourceFragmentOperand[],
      ];
    };

export type PlanSourceMessage =
  | {
      id: string;
      edgeId: string;
      kind: PlanSourceMessageKind;
      senderParticipantId: string;
      receiverParticipantId: string;
    }
  | {
      id: string;
      kind: 'lost';
      senderParticipantId: string;
      missingReceiver: true;
      label?: string;
    }
  | {
      id: string;
      kind: 'found';
      missingSender: true;
      receiverParticipantId: string;
      label?: string;
    };

export interface PlanSourceInteraction {
  participants: Array<{
    id: string;
    nodeId: string;
    createdByMessageId?: string;
    destroyedByMessageId?: string;
  }>;
  participantOrder: string[];
  messages: PlanSourceMessage[];
  fragments?: PlanSourceFragment[];
  notes?: Array<{
    id: string;
    text: string;
    participantIds?: string[];
    messageIds?: string[];
  }>;
  activations?: Array<{ id: string; participantId: string }>;
  regions?: Array<{
    id: string;
    label?: string;
    items: PlanSourceInteractionItem[];
  }>;
  groups?: Array<{ id: string; label?: string; participantIds: string[] }>;
  items: PlanSourceInteractionItem[];
}

export interface PlanSourceGraph
  extends Omit<
    GraphIR,
    | 'version'
    | 'profile'
    | 'nodes'
    | 'edges'
    | 'interaction'
    | 'constraints'
    | 'layoutOptions'
  > {
  version: '4.0.0';
  profile: { id: string; kind?: string; version: string };
  catalog: { id: string; version: string; digest?: string };
  conformanceLevel: 'none' | 'typical' | 'strict';
  conformanceExceptions?: Array<{
    kind: 'explicit-symbol';
    nodeId: string;
    symbol: string;
  }>;
  nodes: PlanSourceNode[];
  edges: PlanSourceEdge[];
  interaction?: PlanSourceInteraction;
  constraints?: SpatialConstraintSuccessor[];
  layoutOptions?: LayoutOptionsSuccessor;
  userSymbols029?: Array<
    Omit<UserSymbolDefinition, 'range' | 'artwork'> & {
      artwork: { format: 'svg'; text: string };
    }
  >;
}

export interface PlanParsedDocument {
  readonly header: {
    readonly effectiveCoralVersion?: string;
    readonly body: string;
    readonly header?: {
      readonly diagramType: string;
      readonly effectiveCoralVersion?: string;
    };
    readonly definitionRegions?: readonly {
      readonly id: string;
      readonly range: DiagnosticRange;
      readonly rawBlocks: readonly {
        readonly content: { readonly start: number; readonly end: number };
      }[];
    }[];
  };
  readonly syntax: {
    readonly statements: readonly (
      | CandidateNodeSyntax
      | CandidateEdgeSyntax
      | CandidatePortSyntax
      | CandidateRouteSyntax
      | CandidateSequenceItemSyntax
      | { readonly kind: string }
    )[];
    readonly graph: GraphIR;
    readonly diagnostics: readonly PlanSourceDiagnostic[];
  };
  readonly graph?: GraphIR;
}

export interface PlanProjectionResult {
  readonly graph?: PlanSourceGraph;
  readonly diagnostics: readonly PlanSourceDiagnostic[];
}

export interface PlanSourceRuntime {
  parseDocument(source: string): PlanParsedDocument;
  projectSource(sourceOrDoc: string | PlanParsedDocument): PlanProjectionResult;
  pinEdition029?(source: string): { readonly source: string };
  printUserSymbolDefinition?(
    symbol: NonNullable<PlanSourceGraph['userSymbols029']>[number],
    newline: string,
  ): string;
  printSourcePortLine?(port: PlanSourcePort): string;
}

export interface PlanNodePortResolution {
  readonly semanticPorts: readonly PlanSourcePort[];
  readonly diagnostics: readonly PlanSourceDiagnostic[];
}

export interface PlanRefusal {
  readonly code: string;
  readonly message: string;
}

export type PlanNotationSelector =
  | string
  | { readonly id: string; readonly kind?: string };

export interface PlanSemanticValidator {
  resolveCapability(
    notationOrProfile: PlanNotationSelector,
    edition?: string,
  ): PlanCapability | undefined;
  resolveNodePorts(
    graph: PlanSourceGraph,
  ): ReadonlyMap<string, PlanNodePortResolution>;
  checkPorts(source: string, graph: PlanSourceGraph): PlanRefusal | undefined;
  checkExportGate(
    source: string,
    graph: PlanSourceGraph,
  ): PlanRefusal | undefined;
  isContainer(
    node: PlanSourceNode,
    graph: PlanSourceGraph,
    effectiveVersion?: string,
  ): boolean;
}

export interface PlanKernelEnv {
  readonly runtime: PlanSourceRuntime;
  readonly validator: PlanSemanticValidator;
}

// ---- Revision Token, Snapshot, Decode, Execute & Spatial -------------------

export interface PlanRevisionToken {
  /** Synchronous content digest (`sha256-<hex>`) over exact UTF-8 source bytes. */
  readonly sourceDigest: string;
  /** Optional editor monotonic document revision. */
  readonly sourceRevision?: number;
  /** Optional editor canvas geometry revision. */
  readonly geometryRevision?: number;
}

/** Synchronous SHA-256 (`sha256-<hex>`) using promoted `sha256Hex028`. */
export function computeSourceDigest(source: string): string;

export interface PlanCapture {
  readonly token: string;
  readonly requestId: string;
  readonly source: string;
  readonly revision: PlanRevisionToken;
  readonly capability: PlanCapability;
  readonly graph: PlanSourceGraph;
  readonly entities: ReadonlyMap<
    string,
    { kind: 'node' | 'relation'; id: string }
  >;
  readonly selection: readonly string[];
  readonly focus?: ReadonlySet<string>;
  readonly contextRounds: number;
  readonly view: PlanSnapshot;
}

export function capturePlanSnapshot(
  env: PlanKernelEnv,
  input: CaptureInput,
): { ok: true; capture: PlanCapture } | { ok: false; refusal: PlanRefusal };

export function expandPlanContext(
  env: PlanKernelEnv,
  capture: PlanCapture,
  refs: readonly string[],
  limits?: { nodes: number; relations: number },
): { ok: true; capture: PlanCapture } | { ok: false; refusal: PlanRefusal };

/* additive: accepts either source text or precomputed sourceDigest */
export function planCaptureIsCurrent(
  capture: PlanCapture,
  current:
    | {
        source: string;
        sourceRevision?: number;
        geometryRevision?: number;
      }
    | {
        sourceDigest: string;
        sourceRevision?: number;
        geometryRevision?: number;
      },
): boolean;

export type PlanDecodeCategory =
  | 'malformed'
  | 'resources'
  | 'stale'
  | 'unauthorized'
  | 'bad-references';

export class PlanDecodeError extends Error {
  readonly category: PlanDecodeCategory;
}

export function parseStrictJson(text: string): unknown;
/* additive: optional resolved capability for dynamic non-flowchart profiles */
export function validatePlanResponse(
  value: unknown,
  view: PlanSnapshotView,
  capability?: PlanCapability,
): PlanResponse;
/* additive: optional resolved capability for dynamic non-flowchart profiles */
export function decodePlanResponse(
  raw: string | Uint8Array,
  view: PlanSnapshotView,
  capability?: PlanCapability,
): PlanResponse;

export interface PlanLayoutDiagnostic {
  readonly code: string;
  readonly message: string;
  readonly severity?: 'error' | 'warning' | 'info';
  readonly subject?: { readonly kind: 'node' | 'edge'; readonly id: string };
}

export interface SpatialRect {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

export type PlanGeometry = ReadonlyMap<string, SpatialRect> & {
  readonly diagnostics?: readonly PlanLayoutDiagnostic[];
};
export type MeasurePlanGeometry = (
  graph: PlanSourceGraph,
  source: string,
) => Promise<PlanGeometry>;

export interface PlanExecutionRefusal extends PlanRefusal {
  readonly operation?: string;
  readonly refs?: readonly string[];
}

export interface PlanExecution {
  readonly source: string;
  readonly graph: PlanSourceGraph;
  readonly revision: PlanRevisionToken;
  readonly changed: boolean;
  readonly allocations: Readonly<Record<string, string>>;
  readonly dependencies: Readonly<Record<string, readonly string[]>>;
  readonly renumbered: Readonly<Record<string, string>>;
  readonly removedEdges: readonly string[];
  readonly layoutDiagnostics?: readonly PlanLayoutDiagnostic[];
  readonly moved?: readonly {
    readonly id: string;
    readonly from: { readonly x: number; readonly y: number };
    readonly to: { readonly x: number; readonly y: number };
    readonly distance: number;
  }[];
  readonly anchored?: readonly string[];
}

export type ExecutionResult =
  | { readonly ok: true; readonly execution: PlanExecution }
  | { readonly ok: false; readonly refusal: PlanExecutionRefusal };

export function executePlan(
  env: PlanKernelEnv,
  capture: PlanCapture,
  response: PlanResponse,
): ExecutionResult;

export function executePlanWithGeometry(
  env: PlanKernelEnv,
  capture: PlanCapture,
  response: PlanResponse,
  measure: MeasurePlanGeometry,
  shown?: ReadonlyMap<string, SpatialRect>,
): Promise<ExecutionResult>;

export function operationEditability(
  env: PlanKernelEnv,
  capture: PlanCapture,
  response: PlanResponse,
): OperationEditability[];

// ---- Byte-Preservation Guard & Pure Diffing --------------------------------

export interface OwnedSpan {
  readonly start: number;
  readonly end: number;
}

export function assertOwnedSpanPreserved(
  before: string,
  after: string,
  span: OwnedSpan | undefined,
  operationId: string,
): void;

export interface PlanChange {
  readonly change: 'added' | 'removed' | 'changed';
  readonly kind: 'node' | 'relation' | 'document';
  readonly id: string;
  readonly type?: string;
  readonly label?: string;
  readonly parent?: string;
  readonly first?: string;
  readonly second?: string;
  readonly fields?: readonly {
    readonly field: string;
    readonly before?: unknown;
    readonly after?: unknown;
  }[];
}

export function alignConnectors(
  capture: PlanCapture,
  candidate: PlanSourceGraph,
  renumbered: Readonly<Record<string, string>>,
  removedEdges: readonly string[],
): PlanSourceGraph;

export function diffPlanDocuments(
  base: PlanSourceGraph,
  candidate: PlanSourceGraph,
): PlanChange[];

export function canonicalJson(value: unknown): string;
```

### 3.3 Revision-Token and Digest Contract

A `PlanRevisionToken` binds a plan capture to exact document authority across
both stateful browser sessions and stateless MCP calls:

1. **Synchronous pure-TS digest (`computeSourceDigest`):** Promote the existing
   pure synchronous UTF-8 SHA-256 helper `sha256Hex028` from
   `packages/render/src/catalogDigest028.ts` into `@coral-viz/language` (and
   re-export it back into `@coral-viz/render` so zero duplicate implementations
   exist). `computeSourceDigest(source)` returns
   `` `sha256-${sha256Hex028(source)}` `` synchronously across Node and all
   browsers without Web Crypto async promises or `node:crypto` imports.
2. **Snapshot token minting (`mintSnapshotToken`):** Continues using standard
   synchronous `globalThis.crypto.getRandomValues(new Uint8Array(4))`
   (matching `snapshot.ts:96`, present in Node `>= 24.19.0` and all browsers) to
   mint session-unique `s` + 7-hex tokens.
3. **Editor revision counters:** `sourceRevision` and `geometryRevision` are
   optional monotonic counters supplied by `@coral-viz/diagram-editor` so
   in-memory canvas moves without source writes still invalidate stale spatial
   proposals.
4. `planCaptureIsCurrent(capture, current)` returns `true` **only** when:
   - `sourceDigest` matches (or `current.source === capture.source`), AND
   - `current.sourceRevision === capture.revision.sourceRevision`, AND
   - `current.geometryRevision === capture.revision.geometryRevision`.
5. Any mismatch refuses atomically with `coral.plan.stale` before any splice or
   write occurs.

### 3.4 Byte-Preservation Guard Contract

Every step compiled by `compilePass` must pass four invariants before advancing
the draft text:

1. **Owned-span invariance (`assertOwnedSpanPreserved`):** For edits owning a
   declaration (`span = declarationSpan(draft, owns)`), `next` must satisfy:
   `next.startsWith(draft.slice(0, span.start))`,
   `next.endsWith(draft.slice(span.end))`, and
   `next.length >= span.start + draft.length - span.end`. For pure insertions
   (`span === undefined`), the longest common prefix up to the single insertion
   point and the entire remaining suffix after it must be byte-identical. Any
   violation refuses with `coral.plan.preservation`.
2. **Newline uniformity:** If `capture.source` uses pure CRLF (`\r\n`), the
   candidate must contain zero bare LF (`\n`); violation refuses with
   `coral.plan.newline`.
3. **Zero semantic loss:** `canonicalJson(reprojected.graph) ===
   canonicalJson(expected)` must hold after every splice and after full
   compilation; violation refuses with `coral.plan.loss`.
4. **Full port and export admission:** `validator.checkPorts(candidate, graph)`
   and `validator.checkExportGate(candidate, graph)` must both return
   `undefined`; any finding refuses with `coral.plan.successor-invalid`.

### 3.5 Deterministic Error and Refusal Codes

| Layer | Category / Code | Meaning |
| --- | --- | --- |
| Decode (`PlanDecodeError`) | `malformed` | Invalid strict JSON, duplicate key, forbidden control/bidi/surrogate chars, unknown/missing fields |
| Decode (`PlanDecodeError`) | `resources` | Exceeds `PLAN_LIMITS` (`responseBytes`, `stringBytes`, `nesting`, `operations`) |
| Decode (`PlanDecodeError`) | `stale` | `response.snapshot !== view.snapshot` |
| Decode (`PlanDecodeError`) | `unauthorized` | Unknown capability, unoffered operation, node/relation type, symbol, or direction |
| Decode (`PlanDecodeError`) | `bad-references` | Unknown snapshot ref, duplicate op ID, duplicate handle, forward/unintroduced handle |
| Snapshot | `coral.plan.snapshot.invalid` | Source fails parse, successor projection, port check, or export gate |
| Snapshot | `coral.plan.snapshot.profile` | No `PlanCapability` registered for document notation/edition |
| Snapshot | `coral.plan.snapshot.too-large` | Exceeds snapshot node/relation limits without narrowable selection |
| Context | `coral.plan.context.rounds` / `.unknown` | Exceeds `2` context rounds or names an unknown ref |
| Execute | `coral.plan.stale` / `.not-a-plan` | Capture overtaken by edit or non-`plan` response passed to executor |
| Execute | `coral.plan.reference` / `.stub` / `.removed` | Unresolved ref, write to stub endpoint, or use after removal |
| Execute | `coral.plan.repeated-write` / `.cancellation` | Two ops write the same entity/label/position, or remove an entity added/moved in the same plan |
| Execute | `coral.plan.dependency` / `.parent` / `.renumbering` | Non-cascading removal blocked by children/edges/constraints, non-container parent, or disallowed unnamed edge renumbering |
| Execute | `coral.plan.label.empty-connector` / `.not-compiled` | Empty label on unlabelled connector or uncompiled operation form |
| Execute | `coral.plan.preservation` / `.newline` / `.loss` / `.successor-invalid` | Byte-preservation guard, CRLF uniformity, semantic equivalence, or export/port gate failure |
| Spatial | `coral.plan.spatial.unmeasured` / `.measure` / `.layout-limit` | Spatial op invoked without `measure`, or staged layout failed/incomplete |
| Spatial | `coral.plan.spatial.self` / `.nested` / `.scope` / `.cross-parent` / `.cycle` | Invalid spatial topology or cyclic placement dependencies |
| Spatial | `coral.plan.spatial.overlap` / `.containment` / `.reflow` / `.unsatisfied` | Unrepairable overlap, group escape, unintended reflow of unplaced nodes, or unsatisfied predicate |
| Editor Staging (`stage.ts`) | `coral.plan.preview-failed` | Detached off-thread SVG preview layout/render threw an error |
| Splice (`sourceOwnedEdits`) | `coral.editor.source-*.{invalid,missing,duplicate,parent,port,comment,loss,word,symbol,stale,unverified,unsupported,connected,nested,sequence,id-required,node,position,label,port-used,not-authored}` | Direct source-splice precondition, export-gate, sequence/container/port, or post-splice verification refusal (preserved verbatim for backward compatibility) |

### 3.6 `@coral-viz/render/plan-runtime` API Contract

```ts
import type {
  MeasurePlanGeometry,
  PlanCapability,
  PlanKernelEnv,
  PlanNotationSelector,
  PlanSemanticValidator,
  PlanSourceRuntime,
} from '@coral-viz/language/plan';
import type { SvgOptions } from './svg/serialize.js';

export interface BuildNotationCapabilityOptions {
  /** Saved-source edition (`0.2.8`, `0.2.9`, `0.2.14`, `0.2.17`, `0.2.21`). */
  readonly edition?: string;
  /** Keep frozen `flowchart-plan-v1` contract when resolving `'flowchart'`. */
  readonly frozenFlowchart?: boolean;
  /** Document-local `local.*` symbol IDs to expose alongside bundled symbols. */
  readonly documentSymbols?: readonly string[];
  /** Opt-in 0.2.26 route or sequence operation families. */
  readonly enableRouteOps?: boolean;
  readonly enableSequenceOps?: boolean;
}

export function buildNotationCapability(
  notationOrProfile: PlanNotationSelector,
  options?: BuildNotationCapabilityOptions,
): PlanCapability | undefined;

export interface InstalledPlanRuntimeOptions {
  readonly capabilityOptions?: Omit<BuildNotationCapabilityOptions, 'edition'>;
}

export function createInstalledPlanRuntime(
  options?: InstalledPlanRuntimeOptions,
): PlanKernelEnv & {
  readonly runtime: PlanSourceRuntime;
  readonly validator: PlanSemanticValidator;
};

export interface PreviewGeometryOptions {
  readonly direction: 'RIGHT' | 'DOWN' | 'LEFT' | 'UP';
  readonly svgOptions: SvgOptions;
  readonly spacing?: {
    readonly nodeNode?: number;
    readonly layerSpacing?: number;
  };
}

export function previewGeometry(
  options: PreviewGeometryOptions,
): MeasurePlanGeometry;
```

## 4. Target Consumer Blueprints (`0.2.24` and `0.2.26`)

### 4.1 `0.2.24`: MCP `coral_apply_plan` (`@coral-viz/mcp-server`)

Registered alongside `coral_validate`, `coral_render`, and `coral_convert` in
`packages/mcp-server/src/server.ts`, with zero repository-indexing or
filesystem-mutation tools (`REQ-F3` / `VerAC-F3.3`): callers pass source text
and receive candidate source text + structured diff/refusal JSON over stdio.

- **Companion read tool (`coral_plan_snapshot`):** Accepts `{ source,
  selection?, limits? }`, runs `capturePlanSnapshot(env, ...)`, and returns
  `{ ok: true, revision: { sourceDigest }, view: PlanSnapshot, capability }` or
  `{ ok: false, refusal }`.
- **Primary mutation tool (`coral_apply_plan`):**
  - **Input schema (JSON Schema / Zod):**
    - `source: string` — exact current `.coral` source bytes.
    - `expectedRevision: string` — required `sha256-<hex>` content digest from
      the caller's prior read/snapshot (`computeSourceDigest(source)` check).
    - `plan: string | PlanResponse` — raw `coral-plan/1` JSON string (validated
      by `decodePlanResponse`) or structured `PlanResponse` object (validated by
      `validatePlanResponse`).
    - `mode?: 'apply' | 'dry-run'` — defaults to `'apply'`; both are pure
      (source-in, source-out), with `'dry-run'` omitting full source echo when
      callers only want validation + diff preview.
    - `layout?: { direction?: 'RIGHT' | 'DOWN' | 'LEFT' | 'UP'; spacing?: {
      nodeNode?: number; layerSpacing?: number } }` — supplied to
      `previewGeometry` whenever `plan.operations` contains `layout.*` ops.
  - **Execution flow:**
    1. Verify `computeSourceDigest(source) === expectedRevision`; on mismatch,
       return `{ ok: false, status: 'refused', refusal: { code:
       'coral.plan.stale', message: ... } }` atomically with zero
       parsing/mutation.
    2. Capture `PlanCapture` with `createInstalledPlanRuntime()` (binding the
       caller's `snapshot` token if passed in an ephemeral single-shot workflow,
       or matching a prior `coral_plan_snapshot` capture token).
    3. Decode and validate via `decodePlanResponse` / `validatePlanResponse`.
    4. Execute via `executePlan` (structural/label/route/sequence plans) or
       `executePlanWithGeometry(..., previewGeometry(...))` (spatial plans).
    5. Compute `changes = diffPlanDocuments(capture.graph,
       alignConnectors(...))`.
    6. Return deterministic JSON envelope:

```json
{
  "ok": true,
  "status": "applied",
  "changed": true,
  "baseRevision": "sha256-...",
  "nextRevision": "sha256-...",
  "source": "...compiled .coral source...",
  "changes": [
    {
      "change": "added",
      "kind": "node",
      "id": "complianceCheck",
      "type": "process",
      "label": "Compliance check"
    }
  ],
  "allocations": { "audit": "complianceCheck" },
  "renumbered": {},
  "removedEdges": [],
  "moved": [],
  "anchored": [],
  "layoutDiagnostics": []
}
```

On any decode or execution refusal, `coral_apply_plan` returns `isError: false`
with `{ ok: false, status: 'refused', refusal: { code, category?, message,
operation?, refs? } }` (using `isError: true` only for malformed MCP tool
arguments), ensuring agent clients can inspect deterministic refusal codes
without losing the base document.

### 4.2 `0.2.26` `#6`: Saved-Source Canvas Edge Waypoints

Saved-source Coral already parses and projects `route edge <id> { <wpId> =
waypoint at (x, y) }` blocks (`CandidateRouteSyntax` in
`packages/language/src/parser/candidate028.ts` and `RouteIntentSuccessor` in
`@graph-ir/core`). `#6` promotes waypoint gestures onto the shared kernel:

- **New pure splices in `@coral-viz/language/plan`:**
  - `setSourceOwnedEdgeRoute(env, source, edgeId, waypoints, options?)`:
    - If `route edge <edgeId> { ... }` already exists, replaces only the
      waypoint lines inside its `{ ... }` span (preserving surrounding comments
      and indentation).
    - If absent, inserts a canonical `route edge <edgeId> { ... }` block
      immediately after the target edge declaration (or trailing route section)
      using `newlineOf(source)`.
    - If the target edge is currently unnamed (`edge-N`), requires
      `options.assignEdgeId` (allocated once, non-colliding bare word) to name
      the connector inline (`<id> = a -> b`) and append
      `route edge <id> { ... }` in one atomic verified splice so canvas Undo
      reverses both in 1 step.
  - `clearSourceOwnedEdgeRoute(env, source, edgeId)`: removes the
    `route edge <edgeId> { ... }` block cleanly (refusing with
    `coral.editor.source-route.comment` if attached commentary would be lost).
- **New `coral-plan/1` operations (opt-in on `0.2.26` capabilities, never added
  to frozen `flowchart-plan-v1`):**
  - `edge.route.set { target: relation-ref, waypoints: RouteWaypointSpec[] }`
  - `edge.route.clear { target: relation-ref }`
- **Invariants across human Reflow and agent edits:**
  - Running Reflow alone never mutates `route edge ...` blocks (`0` byte diff,
    `0` semantic diff).
  - Unrelated agent edits (`node.add`, `entity.label.set`, `edge.add`,
    `layout.relative`) leave existing `route edge ...` blocks and waypoint IDs
    byte-identical (`T4-1`).
  - Removing an edge that owns a `route edge` block either requires prior
    `edge.route.clear` (matching non-cascading removal discipline) or explicit
    canvas selection delete.

### 4.3 `0.2.26` `#9`: Visual `uml-sequence` Editing

Today `sourceOwnedEdits028.ts` already supports flat participant append and
positioned message insertion (`afterMessageId`) inside `uml-sequence`. `#9`
completes visual sequence editing on top of the shared kernel:

- **New pure splices in `@coral-viz/language/plan`:**
  - `appendSourceOwnedParticipant` / `deleteSourceOwnedParticipant` /
    `reorderSourceOwnedParticipants` (splicing participant declaration lines
    while preserving inline comments and message timelines).
  - `insertSourceOwnedSequenceMessage` / `updateSourceOwnedSequenceMessage` /
    `deleteSourceOwnedSequenceMessage` (supporting `sync` (`-#>`), `async`
    (`->`), `return` (`-.->`), `create`, `destroy`, and `0.2.21` `lost`/`found`
    messages inside root timelines or fragment operands).
  - `insertSourceOwnedSequenceFragment` / `appendSourceOwnedFragmentOperand` /
    `deleteSourceOwnedSequenceFragment` (`alt`, `opt`, `loop`, `par`,
    `critical`, `break` blocks).
- **GraphIR `4.0.0` sequence-validation adapter:** Because
  `validateSequenceInteraction(graph: GraphIR)` in
  `packages/language/src/sequence.ts:176` currently validates GraphIR 3
  `GraphIR`, `0.2.26` adds a `PlanSourceGraph` / `PlanSourceInteraction`
  validation overload (`validatePlanSequenceInteraction(graph)`) in
  `@coral-viz/language` that validates GraphIR `4.0.0` participant order,
  fragment operand arity, and recursive item ownership directly without
  downgrading to GraphIR 3.
- **New `coral-plan/1` operations (enabled only on `uml-sequence` capability):**
  - `sequence.participant.add`, `sequence.participant.remove`,
    `sequence.participant.reorder`
  - `sequence.message.add`, `sequence.message.remove`, `sequence.message.update`
  - `sequence.fragment.add`, `sequence.fragment.operand.add`,
    `sequence.fragment.remove`

### 4.4 `@coral-viz/diagram-editor` Migration Plan

Once `@coral-viz/language/plan` and `@coral-viz/render/plan-runtime` ship in
`0.2.24`:

1. `packages/diagram-editor/src/llm/plan/runtime.ts` constructs one singleton
   `editorPlanEnv = createInstalledPlanRuntime({ capabilityOptions: {
   frozenFlowchart: true } })`.
2. `packages/diagram-editor/src/sourceOwnedEdits028.ts` shrinks to thin
   re-export wrappers binding `editorPlanEnv` so existing `*028` / `*029` /
   `*0220` editor call sites and unit tests require zero signature changes.
3. Under `packages/diagram-editor/src/llm/plan/`, `registry.ts`, `decode.ts`,
   `snapshot.ts`, `execute.ts`, and `spatial.ts` become thin re-exports and
   wrappers over `@coral-viz/language/plan` plus `previewGeometry` from
   `@coral-viz/render/plan-runtime`.
4. Under `packages/diagram-editor/src/llm/plan/`, `stage.ts`,
   `preview.worker.ts`, and `canvasMeasure.ts` stay in
   `@coral-viz/diagram-editor`, importing `diffPlanDocuments` and
   `alignConnectors` from `@coral-viz/language/plan`.
5. All `89+` existing tests under `packages/diagram-editor/test/llm/plan/` plus
   `jointHumanAgentAcceptance.test.ts` continue passing unchanged, while new
   headless unit tests in `packages/language/test/plan/` and
   `packages/mcp-server/test/applyPlan.test.ts` verify zero-DOM execution.

## 5. Executable Joint Human+Agent Acceptance Matrix (`T4`)

The executable baseline suite in
`packages/diagram-editor/test/llm/plan/jointHumanAgentAcceptance.test.ts` locks
today's `0.2.22` invariants against the real `coral-plan/1` engine and defines
the exact assertions unlocked as `0.2.24` and `0.2.26` ship.

| Fixture ID | Traces To | Scenario | `0.2.22` Executable Baseline (`jointHumanAgentAcceptance.test.ts`) | `0.2.24` / `0.2.26` Unlocked Assertions |
| --- | --- | --- | --- | --- |
| **T4-1** | `T4`, `UN-03`, `UN-09`, `REQ-A2`, `REQ-F3` | Human-pinned, commented, routed flowchart -> agent `node.add` + `entity.label.set` + `edge.add` | Byte-exact survival of comments, blank lines, IDs, `@ (x, y) pinned` (`0 px` finite-rect drift in source & layout), and `route edge triageToArchive` (`drop` at `(320, 260)`); clean reparse + export + conformance gates; exact `diffPlanDocuments` output | `0.2.24`: identical output through stdio `coral_apply_plan` and `@coral-viz/language/plan` on both flowchart and architecture fixtures |
| **T4-2** | `T4`, `UN-03`, `UN-09`, `REQ-A2`, `REQ-F3` | Human edits source after snapshot -> stale-revision rejection | `planCaptureIsCurrent` detects source edit, content drift, and geometry bump; `stagePlan` refuses atomically with `coral.plan.stale` (`planStageIsOpen` is `false`); mismatched snapshot token fails decode as `stale` | `0.2.24`: `coral_apply_plan` rejects mismatched `expectedRevision` (`sha256-...`) atomically with `coral.plan.stale` |
| **T4-3** | `T4`, `UN-03`, `UN-09`, `REQ-A2`, `REQ-F3` | Multi-op plan where op 1 is valid and op 2 is invalid/conflicting | Atomic refusal (`executePlan` + `stagePlan` with `planStageIsOpen` `false`) for port violation (`coral.editor.source-edge.port`), connected `node.remove` (`coral.plan.dependency`), duplicate handle (`bad-references`), and missing endpoint (`bad-references`) | `0.2.24`: identical refusal envelope over MCP stdio with zero mutated candidate returned |
| **T4-4** | `T4`, `UN-03`, `REQ-A2`, `REQ-C2` | Spatial `layout.relative` placement + `keepCanvas` preservation | `executePlanWithGeometry` places new `audit` node `below` pinned `triage` (`32` unit gap, centered, `0` overlap across all 4 finite rects), keeps pinned nodes at `0 px` drift, and preserves displaced unpinned `notes` via `keepCanvas` without pinning it | `0.2.24`: headless MCP spatial plans via `@coral-viz/render/plan-runtime` `previewGeometry` |
| **T4-5** | `T4`, `REQ-A1`, `REQ-A2` | Cross-edition `@coralVersion` survival (`0.2.21` and `0.2.14`) | Exact `@coralVersion "0.2.21"` and `"0.2.14"` header line bytes and `effectiveCoralVersion` survive plan execution and pass export admission | `0.2.24`: verified across all frozen editions (`0.2.8`..`0.2.21`) and all 13 notations via `buildNotationCapability` |
| **T4-6** *(planned)* | `T4`, `UN-03`, `REQ-A2`, `REQ-C2` | Canvas `#6` edge waypoint authoring + Reflow + agent edit | Baseline route preservation proven in `T4-1`; `setSourceOwnedEdgeRoute` / `edge.route.set` not yet implemented | `0.2.26`: canvas drag writes `route edge`, 1-step Undo restores exact bytes, Reflow produces `0` diff, agent edits preserve waypoint order |
| **T4-7** *(planned)* | `T4`, `UN-03`, `REQ-A2`, `REQ-C2` | Visual `#9` `uml-sequence` participant/message/fragment edits | Flat participant/message splices exist in `sourceOwnedEdits028.ts`; full visual fragment/reorder ops not yet exposed in plan kernel | `0.2.26`: `sequence.*` plan ops & canvas gestures survive save/reopen and interleave cleanly with agent edits |
| **T4-8** *(planned)* | `T4`, `UN-09`, `REQ-A2`, `REQ-F3` | Disjoint human + agent Git 3-way merge | Span-isolated edits proven in `T4-1` (`fulfill` label edit + trailing append leaves unrelated hunks untouched) | `0.2.24`: automated `git merge-file` fixture verifying conflict-free merge of disjoint human pin and MCP agent edits |
