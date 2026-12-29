/**
 * Dependency-inversion contracts for `@coral-viz/language/plan`.
 *
 * Strictly pure above `@graph-ir/core` and `@coral-viz/language` syntax types:
 * zero `@coral-viz/render`, ELK, React, or DOM imports.
 */
import type {
  GraphEdge,
  GraphIR,
  GraphNode,
  LayoutOptionsSuccessor,
  RelationshipEnd,
  RouteIntentSuccessor,
  SpatialConstraintSuccessor,
} from '@graph-ir/core';
import type { DiagnosticRange } from '../diagnostics.js';
import type {
  CandidateEdgeSyntax,
  CandidateNodeSyntax,
  CandidatePortSyntax,
  CandidateRouteSyntax,
  CandidateSequenceItemSyntax,
} from '../parser/candidate028.js';
import type { UserSymbolDefinition } from '../parser/symbolDefinitions029.js';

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

/** Additive operation families planned for 0.2.26 (excluded from flowchart-plan-v1). */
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

export type PlanEdgeDirection = 'none' | 'first-to-second' | 'second-to-first' | 'both';

export interface PlanCapability<TOp extends string = ExtendedPlanOperationName> {
  readonly id: string;
  readonly version: number;
  readonly profile: string;
  readonly edition?: string;
  readonly operations: readonly TOp[];
  readonly nodeTypes: Readonly<Record<string, string>>;
  /** Node types that may be a parent. */
  readonly containers: readonly string[];
  readonly relationTypes: Readonly<Record<string, string>>;
  /** The type a relation without an authored type has in this profile. */
  readonly defaultRelationType: string;
  /** The only direction values offered for creation. */
  readonly edgeDirections: readonly PlanEdgeDirection[];
  readonly symbols: readonly string[];
  readonly unsupported: readonly string[];
}

export interface BuildNotationCapabilityOptions {
  /** Saved-source edition (`0.2.8`, `0.2.9`, `0.2.14`, `0.2.17`, `0.2.21`, `0.2.24`). */
  readonly edition?: string;
  /** Keep frozen `flowchart-plan-v1` contract when resolving `'flowchart'`. */
  readonly frozenFlowchart?: boolean;
  /** Document-local `local.*` symbol IDs to expose alongside bundled symbols. */
  readonly documentSymbols?: readonly string[];
  /** Opt-in 0.2.26 route or sequence operation families. */
  readonly enableRouteOps?: boolean;
  readonly enableSequenceOps?: boolean;
}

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
  direction: PlanEdgeDirection;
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

export type PlanUserSymbol = Omit<UserSymbolDefinition, 'range' | 'artwork'> & {
  artwork: { format: 'svg'; text: string };
};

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
  catalog: { id: string; version: string; digest: string };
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
  userSymbols029?: PlanUserSymbol[];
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
      readonly id?: string;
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

export interface PlanSourcePortInput {
  readonly id: string;
  readonly direction: string;
  readonly anchor?: string;
  readonly label?: string;
  readonly maxConnections?: number;
}

export interface PlanSourceRuntime {
  parseDocument(source: string): PlanParsedDocument;
  projectSource(sourceOrDoc: string | PlanParsedDocument): PlanProjectionResult;
  pinEdition029?(source: string): { readonly source: string };
  printUserSymbolDefinition?(symbol: PlanUserSymbol, newline: string): string;
  printSourcePortLine?(port: PlanSourcePortInput): string;
}

export interface PlanResolvedPort {
  readonly id: string;
  readonly direction: 'in' | 'out' | 'inout';
  readonly anchor?:
    | PlanSourcePortAnchor
    | 'auto'
    | 'side'
    | 'corner'
    | 'N'
    | 'S'
    | 'E'
    | 'W'
    | 'NE'
    | 'NW'
    | 'SE'
    | 'SW';
  readonly label?: string;
  readonly maxConnections?: number;
}

export interface PlanNodePortResolution {
  readonly semanticPorts: readonly PlanResolvedPort[];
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

export interface OwnedSpan {
  readonly start: number;
  readonly end: number;
}
