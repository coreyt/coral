/**
 * coral_explain tool
 *
 * Generate natural language explanations of diagrams.
 */

import { z } from "zod";
import { validateGraphIRSuccessor, type Classifier, type ClassifierCompartment, type Interaction, type RelationshipEnd } from '@graph-ir/core';
import { detectFormat, isSequenceGraph, type GraphIR } from '@coral-viz/language';
import {
  assessInstalledSuccessorSourceIntegrity028,
  checkInstalledDocumentConformance028,
  parseInstalledDocument028,
  projectInstalledSourceToSuccessor028,
  type SuccessorSourceGraph028,
  type SuccessorSourceInteraction028,
  type SuccessorSourceNode028,
} from '@coral-viz/render';
import { readGraph } from './layout.js';
import { GraphInputFailure, inputFailureResponse } from './diagnostics.js';

export const explainTool = {
  name: "coral_explain",
  description:
    "Generate a natural language explanation of a Coral diagram or Graph-IR JSON.",
  inputSchema: {
    type: "object" as const,
    properties: {
      content: {
        type: "string",
        description: "The Coral DSL or Graph-IR JSON to explain",
      },
      level: {
        type: "string",
        enum: ["brief", "standard", "detailed"],
        description: "Level of detail: brief (1 paragraph), standard (sections), detailed (comprehensive)",
        default: "standard",
      },
      focus: {
        type: "string",
        description: "Optional node ID to focus the explanation on",
      },
    },
    required: ["content"],
  },
};

const ExplainArgsSchema = z.object({
  content: z.string(),
  level: z.enum(["brief", "standard", "detailed"]).default("standard"),
  focus: z.string().optional(),
});

interface ErdColumnInfo {
  name: string;
  type: string;
  flags: string[];
  comment?: string;
}

interface StateBehaviorInfo {
  kind: 'entry' | 'do' | 'exit';
  text: string;
}

interface SemanticPortInfo {
  id: string;
  direction: string;
  anchor?: string;
  label?: string;
  maxConnections?: number;
}

interface Node {
  id: string;
  type: string;
  label: string;
  description?: string;
  parentId?: string;
  depth: number;
  childIds: string[];
  variant?: string;
  provider?: string;
  technology?: string;
  erdColumns?: ErdColumnInfo[];
  classifier?: Classifier;
  stateBehaviors?: StateBehaviorInfo[];
  semanticPorts?: SemanticPortInfo[];
}

interface Edge {
  source: string;
  target: string;
  relation?: string;
  label?: string;
  description?: string;
  technology?: string;
  sourcePort?: string;
  targetPort?: string;
  direction?: 'none' | 'both';
  endMarkers?: string;
  firstLabel?: string;
  secondLabel?: string;
  waypointsCount?: number;
}

type SequenceMessageData =
  | { id: string; kind: string; missingSender?: false; missingReceiver?: false; sender: string; receiver: string; label?: string; relation?: string }
  | { id: string; kind: 'lost'; missingSender?: false; missingReceiver: true; sender: string; label?: string }
  | { id: string; kind: 'found'; missingSender: true; missingReceiver?: false; receiver: string; label?: string };

interface SequenceItemData {
  kind: 'message' | 'fragment' | 'note' | 'activation-start' | 'activation-end' | 'region';
  id: string;
}

interface SequenceData {
  participants: Array<{ id: string; nodeId: string; createdByMessageId?: string; destroyedByMessageId?: string }>;
  participantOrder: string[];
  groups: Array<{ id: string; label?: string; participantIds: string[] }>;
  messages: SequenceMessageData[];
  fragments: Array<{
    id: string;
    kind: string;
    operands: Array<{ id: string; guard?: string; items: SequenceItemData[] }>;
  }>;
  notes: Array<{ id: string; text: string; participantIds?: string[]; messageIds?: string[] }>;
  activations: Array<{ id: string; participantId: string }>;
  regions: Array<{ id: string; label?: string; items: SequenceItemData[] }>;
  items: SequenceItemData[];
}

interface DiagramData {
  notation?: string;
  edition?: string;
  profileLabel?: string;
  nodes: Node[];
  edges: Edge[];
  spatialIntent: string[];
  interaction?: SequenceData;
}

const NOTATION_HEADINGS: Record<string, string> = {
  architecture: 'Architecture Overview',
  flowchart: 'Flowchart Overview',
  block: 'Block Diagram Overview',
  bpmn: 'BPMN Process Overview',
  code: 'Code Diagram Overview',
  infrastructure: 'Infrastructure Overview',
  erd: 'Entity-Relationship Overview',
  aiml: 'AI/ML Pipeline Overview',
  'data-engineering': 'Data Engineering Overview',
  sketch: 'Sketch Overview',
  'uml-class': 'UML Class Overview',
  'uml-sequence': 'UML Sequence Overview',
  'uml-state': 'UML State Overview',
};

function describeEndMarkers(edge: {
  first: { node: string }; second: { node: string };
  firstEnd?: { marker?: { kind: string; fill: string } };
  secondEnd?: { marker?: { kind: string; fill: string } };
}): string | undefined {
  const describe = (ordinal: 'first' | 'second', node: string,
    marker: { kind: string; fill: string } | undefined) => {
    if (!marker || marker.kind === 'none') return undefined;
    const name = marker.kind.replace(/-([a-z])/g, (_, letter: string) => letter.toUpperCase());
    const mark = marker.fill === 'filled' &&
      ['arrow', 'triangle', 'diamond', 'circle'].includes(name)
      ? `filled${name.charAt(0).toUpperCase()}${name.slice(1)}` : name;
    return `${ordinal} end at ${node}: ${mark}`;
  };
  const ends = [describe('first', edge.first.node, edge.firstEnd?.marker),
    describe('second', edge.second.node, edge.secondEnd?.marker)].filter(Boolean);
  return ends.length ? ends.join('; ') : undefined;
}

function formatEndLabel(end: RelationshipEnd | undefined): string | undefined {
  if (!end) return undefined;
  const parts: string[] = [];
  if (end.role) parts.push(end.role);
  if (end.multiplicity) {
    parts.push(`${end.multiplicity.lower}..${end.multiplicity.upper}`);
  }
  return parts.length ? parts.join(' ') : undefined;
}

function deriveProfileNotation(profile: { id?: string; kind?: string } | undefined): string | undefined {
  if (!profile?.id) return undefined;
  if (profile.id === 'uml' && profile.kind) return `uml-${profile.kind}`;
  return profile.id;
}

function extractErdColumns(properties: Record<string, unknown> | undefined): ErdColumnInfo[] | undefined {
  const raw = properties?.erdColumns0214;
  if (!Array.isArray(raw)) return undefined;
  const cols: ErdColumnInfo[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const rec = item as Record<string, unknown>;
    if (typeof rec.name !== 'string' || typeof rec.type !== 'string') continue;
    cols.push({
      name: rec.name,
      type: rec.type,
      flags: Array.isArray(rec.flags) ? rec.flags.filter((f): f is string => typeof f === 'string') : [],
      ...(typeof rec.comment === 'string' ? { comment: rec.comment } : {}),
    });
  }
  return cols.length ? cols : undefined;
}

function extractStateBehaviors(node: {
  stateBehaviors?: Array<{ kind: 'entry' | 'do' | 'exit'; text: string }>;
  properties?: Record<string, unknown>;
}): StateBehaviorInfo[] | undefined {
  const raw = node.stateBehaviors ?? node.properties?.stateBehaviors0221;
  if (!Array.isArray(raw)) return undefined;
  const items: StateBehaviorInfo[] = [];
  for (const entry of raw) {
    if (!entry || typeof entry !== 'object') continue;
    const rec = entry as Record<string, unknown>;
    if ((rec.kind === 'entry' || rec.kind === 'do' || rec.kind === 'exit') && typeof rec.text === 'string') {
      items.push({ kind: rec.kind, text: rec.text });
    }
  }
  return items.length ? items : undefined;
}

function extractSemanticPorts(node: SuccessorSourceNode028): SemanticPortInfo[] | undefined {
  const ports = node.semanticPorts;
  if (!ports?.length) return undefined;
  return ports.map((port) => ({
    id: port.id,
    direction: port.direction,
    ...(port.anchor !== undefined ? { anchor: typeof port.anchor === 'string' ? port.anchor : JSON.stringify(port.anchor) } : {}),
    ...(port.label !== undefined ? { label: port.label } : {}),
    ...(port.maxConnections !== undefined ? { maxConnections: port.maxConnections } : {}),
  }));
}

function extractSuccessorInteraction(
  interaction: SuccessorSourceInteraction028,
  edges: readonly SuccessorSourceGraph028['edges'][number][],
): SequenceData {
  const edgeById = new Map(edges.map((e) => [e.id, e]));
  return {
    participants: interaction.participants.map((p) => ({
      id: p.id,
      nodeId: p.nodeId,
      ...(p.createdByMessageId ? { createdByMessageId: p.createdByMessageId } : {}),
      ...(p.destroyedByMessageId ? { destroyedByMessageId: p.destroyedByMessageId } : {}),
    })),
    participantOrder: [...interaction.participantOrder],
    groups: (interaction.groups ?? []).map((g) => ({
      id: g.id,
      ...(g.label ? { label: g.label } : {}),
      participantIds: [...g.participantIds],
    })),
    messages: interaction.messages.map((m): SequenceMessageData => {
      if (m.kind === 'lost') {
        return {
          id: m.id,
          kind: 'lost',
          sender: m.senderParticipantId,
          missingReceiver: true,
          ...(m.label !== undefined ? { label: m.label } : {}),
        };
      }
      if (m.kind === 'found') {
        return {
          id: m.id,
          kind: 'found',
          missingSender: true,
          receiver: m.receiverParticipantId,
          ...(m.label !== undefined ? { label: m.label } : {}),
        };
      }
      const edge = edgeById.get(m.edgeId);
      return {
        id: m.id,
        kind: m.kind,
        sender: m.senderParticipantId,
        receiver: m.receiverParticipantId,
        ...(edge?.label !== undefined ? { label: edge.label } : {}),
        ...(edge?.type !== undefined ? { relation: edge.type } : {}),
      };
    }),
    fragments: (interaction.fragments ?? []).map((f) => ({
      id: f.id,
      kind: f.kind,
      operands: f.operands.map((op) => ({
        id: op.id,
        ...(op.guard?.text !== undefined ? { guard: op.guard.text } : {}),
        items: op.items.map((item) => ({ kind: item.kind, id: item.id })),
      })),
    })),
    notes: (interaction.notes ?? []).map((n) => ({
      id: n.id,
      text: n.text,
      ...(n.participantIds?.length ? { participantIds: [...n.participantIds] } : {}),
      ...(n.messageIds?.length ? { messageIds: [...n.messageIds] } : {}),
    })),
    activations: (interaction.activations ?? []).map((a) => ({ id: a.id, participantId: a.participantId })),
    regions: (interaction.regions ?? []).map((r) => ({
      id: r.id,
      ...(r.label !== undefined ? { label: r.label } : {}),
      items: r.items.map((item) => ({ kind: item.kind, id: item.id })),
    })),
    items: interaction.items.map((item) => ({ kind: item.kind, id: item.id })),
  };
}

function extractLegacyInteraction(interaction: Interaction, edges: readonly GraphIR['edges'][number][]): SequenceData {
  const edgeById = new Map(edges.map((e) => [e.id, e]));
  const items: SequenceItemData[] = [];
  const messagesInFragments = new Set<string>();
  const fragments = (interaction.fragments ?? []).map((f) => ({
    id: f.id,
    kind: f.kind,
    operands: f.operands.map((op) => {
      for (const mid of op.messageIds) messagesInFragments.add(mid);
      return {
        id: op.id,
        ...(op.guard?.text !== undefined ? { guard: op.guard.text } : {}),
        items: op.messageIds.map((id) => ({ kind: 'message' as const, id })),
      };
    }),
  }));
  const emittedFragments = new Set<string>();
  for (const mid of interaction.messageOrder) {
    if (messagesInFragments.has(mid)) {
      const owner = fragments.find((f) => f.operands.some((op) => op.items.some((i) => i.id === mid)));
      if (owner && !emittedFragments.has(owner.id)) {
        emittedFragments.add(owner.id);
        items.push({ kind: 'fragment', id: owner.id });
      }
      continue;
    }
    items.push({ kind: 'message', id: mid });
  }
  for (const note of interaction.notes ?? []) {
    items.push({ kind: 'note', id: note.id });
  }
  return {
    participants: interaction.participants.map((p) => ({ id: p.id, nodeId: p.nodeId })),
    participantOrder: [...interaction.participantOrder],
    groups: [],
    messages: interaction.messages.map((m) => {
      const edge = edgeById.get(m.edgeId);
      return {
        id: m.id,
        kind: m.kind ?? 'synchronous',
        sender: m.sourceParticipantId,
        receiver: m.targetParticipantId,
        ...(edge?.label !== undefined ? { label: edge.label } : {}),
        ...(edge?.type !== undefined ? { relation: edge.type } : {}),
      };
    }),
    fragments,
    notes: (interaction.notes ?? []).map((n) => ({
      id: n.id,
      text: n.text,
      ...(n.participantIds?.length ? { participantIds: [...n.participantIds] } : {}),
      ...(n.messageIds?.length ? { messageIds: [...n.messageIds] } : {}),
    })),
    activations: (interaction.activations ?? []).map((a) => ({ id: a.id, participantId: a.participantId })),
    regions: [],
    items,
  };
}

function collectSpatialIntent(
  constraints: readonly NonNullable<SuccessorSourceGraph028['constraints']>[number][] | readonly NonNullable<GraphIR['constraints']>[number][] | undefined,
): string[] {
  const rectangleName = (reference: { kind: string; nodeId?: string; edgeId?: string }): string => {
    const id = reference.nodeId ?? reference.edgeId;
    return reference.kind === 'node' ? String(id) : `${reference.kind} ${id}`;
  };
  return (constraints ?? []).map((constraint) => {
    const identity = `${constraint.strength ?? 'required'} ${constraint.kind} "${constraint.id}"`;
    if (constraint.kind === 'arrangement') return `${identity}: ${constraint.axis} order ` +
      constraint.subjects.map(rectangleName).join(', ') +
      (constraint.direction ? `; direction ${constraint.direction}` : '') +
      (constraint.gap !== undefined ? `; gap ${constraint.gap}` : '') +
      (constraint.alignment ? `; alignment ${constraint.alignment}` : '');
    if (constraint.kind === 'relative') return `${identity}: ${rectangleName(constraint.subject)} ` +
      `${constraint.relation} ${rectangleName(constraint.target)}` +
      (constraint.gap !== undefined ? `; gap ${constraint.gap}` : '') +
      (constraint.alignment ? `; alignment ${constraint.alignment}` : '');
    return `${identity}: ${rectangleName(constraint.subject)} on ${constraint.side} of ` +
      (constraint.scope.kind === 'graph' ? 'the graph' : constraint.scope.nodeId) +
      (constraint.inset !== undefined ? `; inset ${constraint.inset}` : '');
  });
}

function extractFromSuccessor(
  sourceGraph: SuccessorSourceGraph028,
  notation?: string,
  edition?: string,
): DiagramData {
  const nodes: Node[] = [];
  const collect = (values: readonly SuccessorSourceNode028[], parentId?: string, depth = 0) => {
    for (const node of values) {
      const props = node.properties;
      const erdColumns = extractErdColumns(props);
      const stateBehaviors = extractStateBehaviors(node);
      const semanticPorts = extractSemanticPorts(node);
      nodes.push({
        id: node.id,
        type: node.type,
        label: node.label ?? node.id,
        ...(node.description !== undefined ? { description: node.description } : {}),
        ...(parentId !== undefined ? { parentId } : {}),
        depth,
        childIds: (node.children ?? []).map((child) => child.id),
        ...(node.variant !== undefined ? { variant: node.variant } : {}),
        ...(typeof props?.provider === 'string' ? { provider: props.provider } : {}),
        ...(typeof props?.technology === 'string' ? { technology: props.technology } : {}),
        ...(erdColumns ? { erdColumns } : {}),
        ...(node.classifier ? { classifier: node.classifier } : {}),
        ...(stateBehaviors ? { stateBehaviors } : {}),
        ...(semanticPorts ? { semanticPorts } : {}),
      });
      if (node.children?.length) collect(node.children, node.id, depth + 1);
    }
  };
  collect(sourceGraph.nodes);
  const spatialIntent = collectSpatialIntent(sourceGraph.constraints);
  const edges: Edge[] = sourceGraph.edges.map((edge) => {
    const reverse = edge.direction === 'second-to-first';
    const sourceEnd = reverse ? edge.second : edge.first;
    const targetEnd = reverse ? edge.first : edge.second;
    const endMarkers = describeEndMarkers(edge);
    const firstLabel = formatEndLabel(edge.firstEnd);
    const secondLabel = formatEndLabel(edge.secondEnd);
    const technology = typeof edge.properties?.technology === 'string' ? edge.properties.technology : undefined;
    const waypointsCount = edge.routeIntent?.waypoints.length;
    if (waypointsCount) {
      spatialIntent.push(`edge "${edge.id}" has ${waypointsCount} authored route waypoint(s)`);
    }
    return {
      source: sourceEnd.node,
      target: targetEnd.node,
      ...(sourceEnd.port ? { sourcePort: sourceEnd.port } : {}),
      ...(targetEnd.port ? { targetPort: targetEnd.port } : {}),
      ...(edge.type !== undefined ? { relation: edge.type } : {}),
      ...(edge.label !== undefined ? { label: edge.label } : {}),
      ...(edge.description !== undefined ? { description: edge.description } : {}),
      ...(technology !== undefined ? { technology } : {}),
      ...(edge.direction === 'none' || edge.direction === 'both' ? { direction: edge.direction } : {}),
      ...(endMarkers ? { endMarkers } : {}),
      ...(firstLabel ? { firstLabel } : {}),
      ...(secondLabel ? { secondLabel } : {}),
      ...(waypointsCount ? { waypointsCount } : {}),
    };
  });
  const derivedNotation = notation ?? deriveProfileNotation(sourceGraph.profile);
  const profileLabel = sourceGraph.profile
    ? `${sourceGraph.profile.id}${sourceGraph.profile.kind ? `/${sourceGraph.profile.kind}` : ''}@${sourceGraph.profile.version}`
    : undefined;
  return {
    ...(derivedNotation ? { notation: derivedNotation } : {}),
    ...(edition ? { edition } : {}),
    ...(profileLabel ? { profileLabel } : {}),
    nodes,
    edges,
    spatialIntent,
    ...(sourceGraph.interaction ? { interaction: extractSuccessorInteraction(sourceGraph.interaction, sourceGraph.edges) } : {}),
  };
}

/**
 * Parse Coral DSL or JSON to extract diagram structure.
 */
function parseDiagram(content: string): DiagramData {
  try {
    const detected = detectFormat(content);
    if (detected.format === 'graphir-json') {
      let parsedJson: unknown;
      try {
        parsedJson = JSON.parse(content);
      } catch (error) {
        throw new GraphInputFailure([{
          severity: 'error', code: 'mcp.input.graphir.json',
          message: error instanceof Error ? error.message : String(error),
        }]);
      }
      if (parsedJson && typeof parsedJson === 'object' && (parsedJson as { version?: unknown }).version === '4.0.0') {
        const checked = validateGraphIRSuccessor(parsedJson);
        if (checked.errors.length > 0) {
          throw new GraphInputFailure(checked.errors.map((issue) => ({
            severity: 'error' as const,
            code: issue.code,
            message: `${issue.message} (GraphIR path ${issue.path})`,
          })));
        }
        return extractFromSuccessor(parsedJson as SuccessorSourceGraph028);
      }
    }

    const isSavedCoral = detected.format === 'coral' && /^[ \t]*@diagram\b/m.test(content);
    const sourceProjection = isSavedCoral ? projectInstalledSourceToSuccessor028(content) : undefined;
    if (sourceProjection && (!sourceProjection.graph || sourceProjection.diagnostics.length)) {
      throw new GraphInputFailure(sourceProjection.diagnostics.length
        ? sourceProjection.diagnostics.map((item) => ({ severity: 'error' as const,
          code: item.code, message: item.message,
          ...(item.range ? { range: item.range, position: item.range.start } : {}),
          ...(item.related?.length ? { related: item.related.map((related) => ({
            message: related.message, range: related.range,
            position: related.range.start,
          })) } : {}),
        })) : [{ severity: 'error', code: 'mcp.explain.source.projection',
          message: 'The authored source cannot be explained without losing meaning.',
        }]);
    }
    const sourceGraph = sourceProjection?.graph;
    if (sourceGraph) {
      const document = parseInstalledDocument028(content);
      const integrity = assessInstalledSuccessorSourceIntegrity028(document, sourceGraph);
      if (integrity.length) throw new GraphInputFailure(integrity.map((item) => ({
        severity: 'error' as const, code: item.code, message: item.message,
        ...(item.subject ? { subject: item.subject } : {}),
        ...(item.range ? { range: item.range, position: item.range.start } : {}),
      })));
      if (sourceGraph.conformanceExceptions?.length) {
        const checked = checkInstalledDocumentConformance028(content, { requestedLevel: 'none' });
        if (!checked.report) throw new GraphInputFailure([{ severity: 'error',
          code: 'mcp.explain.conformance-exception.unverified',
          message: 'The authored conformance exception cannot be verified for this explanation.',
        }]);
        const exceptions = checked.report.findings.filter((finding) =>
          finding.id === 'CORAL.CONFORMANCE.EXCEPTION.INVALID');
        if (exceptions.length) throw new GraphInputFailure(exceptions.map((finding) => ({
          severity: 'error' as const, code: finding.id, message: finding.message,
          ...(finding.range ? { range: finding.range, position: finding.range.start } : {}),
        })));
      }
      return extractFromSuccessor(
        sourceGraph,
        document.header.header?.diagramType,
        document.header.header?.effectiveCoralVersion,
      );
    }

    const displayGraph = readGraph(content);
    const nodes: Node[] = [];
    const collect = (values: typeof displayGraph.nodes, parentId?: string, depth = 0) => {
      for (const node of values) {
        const erdColumns = extractErdColumns(node.properties);
        const stateBehaviors = extractStateBehaviors(node);
        nodes.push({
          id: node.id,
          type: node.type,
          label: node.label ?? node.id,
          ...(node.description !== undefined ? { description: node.description } : {}),
          ...(parentId !== undefined ? { parentId } : {}),
          depth,
          childIds: (node.children ?? []).map((c) => c.id),
          ...(node.variant !== undefined ? { variant: node.variant } : {}),
          ...(typeof node.properties?.provider === 'string' ? { provider: node.properties.provider } : {}),
          ...(typeof node.properties?.technology === 'string' ? { technology: node.properties.technology } : {}),
          ...(erdColumns ? { erdColumns } : {}),
          ...(node.classifier ? { classifier: node.classifier } : {}),
          ...(stateBehaviors ? { stateBehaviors } : {}),
        });
        if (node.children?.length) collect(node.children, node.id, depth + 1);
      }
    };
    collect(displayGraph.nodes);
    const spatialIntent = collectSpatialIntent(displayGraph.constraints);
    for (const edge of displayGraph.edges) {
      if (edge.routeIntent?.waypoints.length) {
        spatialIntent.push(`edge "${edge.id}" has ${edge.routeIntent.waypoints.length} authored route waypoint(s)`);
      }
    }
    const notation = displayGraph.metadata?.notation ?? deriveProfileNotation(displayGraph.profile);
    return {
      ...(notation ? { notation } : {}),
      nodes,
      edges: displayGraph.edges.map((edge) => ({
        source: edge.source,
        target: edge.target,
        ...(edge.type !== undefined ? { relation: edge.type } : {}),
        ...(edge.label !== undefined ? { label: edge.label } : {}),
        ...(edge.description !== undefined ? { description: edge.description } : {}),
        ...(typeof edge.properties?.technology === 'string' ? { technology: edge.properties.technology } : {}),
        ...(edge.routeIntent?.waypoints.length ? { waypointsCount: edge.routeIntent.waypoints.length } : {}),
      })),
      spatialIntent,
      ...(displayGraph.interaction || isSequenceGraph(displayGraph)
        ? displayGraph.interaction
          ? { interaction: extractLegacyInteraction(displayGraph.interaction, displayGraph.edges) }
          : {}
        : {}),
    };
  } catch (error) {
    if (error instanceof GraphInputFailure) throw error;
    return { nodes: [], edges: [], spatialIntent: [] };
  }
}

function shouldDetectArchitecturePatterns(data: DiagramData): boolean {
  return !data.notation || data.notation === 'architecture' || data.notation === 'infrastructure';
}

/**
 * Detect architectural patterns
 */
function detectPatterns(data: DiagramData): string[] {
  if (!shouldDetectArchitecturePatterns(data)) return [];
  const patterns: string[] = [];

  // Check for API Gateway pattern
  const gateway = data.nodes.find(
    (n) =>
      n.label.toLowerCase().includes("gateway") ||
      n.label.toLowerCase().includes("api")
  );
  if (gateway) {
    const outgoing = data.edges.filter((e) => e.source === gateway.id);
    if (outgoing.length >= 2) {
      patterns.push("API Gateway Pattern");
    }
  }

  // Check for microservices
  const services = data.nodes.filter((n) => n.type === "service");
  if (services.length >= 3) {
    patterns.push("Microservices Architecture");
  }

  // Check for event-driven
  const hasEvents = data.edges.some((e) => e.relation === "event");
  const hasQueue = data.nodes.some(
    (n) =>
      n.label.toLowerCase().includes("queue") ||
      n.label.toLowerCase().includes("kafka") ||
      n.label.toLowerCase().includes("rabbitmq")
  );
  if (hasEvents || hasQueue) {
    patterns.push("Event-Driven Architecture");
  }

  // Check for 3-tier
  const hasFrontend = data.nodes.some(
    (n) =>
      n.label.toLowerCase().includes("frontend") ||
      n.label.toLowerCase().includes("web") ||
      n.label.toLowerCase().includes("ui")
  );
  const hasBackend = data.nodes.some(
    (n) =>
      n.label.toLowerCase().includes("backend") ||
      n.label.toLowerCase().includes("api") ||
      n.label.toLowerCase().includes("server")
  );
  const hasDatabase = data.nodes.some((n) => n.type === "database");
  if (hasFrontend && hasBackend && hasDatabase) {
    patterns.push("3-Tier Architecture");
  }

  return patterns;
}

/**
 * Analyze node connectivity
 */
function analyzeConnectivity(
  data: DiagramData
): Map<string, { incoming: number; outgoing: number }> {
  const connectivity = new Map<string, { incoming: number; outgoing: number }>();

  for (const node of data.nodes) {
    connectivity.set(node.id, { incoming: 0, outgoing: 0 });
  }

  for (const edge of data.edges) {
    if (edge.direction === 'none') continue;
    const source = connectivity.get(edge.source);
    const target = connectivity.get(edge.target);
    if (source) source.outgoing++;
    if (target) target.incoming++;
    if (edge.direction === 'both') {
      if (source) source.incoming++;
      if (target) target.outgoing++;
    }
  }

  return connectivity;
}

function formatNodeMetaTags(node: Node): string {
  const tags: string[] = [];
  if (node.variant) tags.push(`variant: ${node.variant}`);
  if (node.provider) tags.push(`provider: ${node.provider}`);
  if (node.technology) tags.push(`technology: ${node.technology}`);
  if (node.classifier?.modifiers?.length) tags.push(`modifiers: ${node.classifier.modifiers.join(', ')}`);
  return tags.length ? ` [${tags.join(', ')}]` : '';
}

function formatClassifierCompartmentLines(compartment: ClassifierCompartment, indent: string): string[] {
  const lines: string[] = [];
  if (compartment.kind === 'attributes' && compartment.items.length) {
    lines.push(`${indent}- attributes:`);
    for (const attr of compartment.items) {
      const vis = attr.visibility ? `${attr.visibility} ` : '';
      const type = attr.type ? `: ${attr.type}` : '';
      const mods = attr.modifiers?.length ? ` [${attr.modifiers.join(', ')}]` : '';
      lines.push(`${indent}  - ${vis}${attr.name}${type}${mods}`);
    }
  } else if (compartment.kind === 'operations' && compartment.items.length) {
    lines.push(`${indent}- operations:`);
    for (const op of compartment.items) {
      const vis = op.visibility ? `${op.visibility} ` : '';
      const params = op.parameters.map((p) => (p.type ? `${p.name}: ${p.type}` : p.name)).join(', ');
      const ret = op.returnType ? `: ${op.returnType}` : '';
      const mods = op.modifiers?.length ? ` [${op.modifiers.join(', ')}]` : '';
      lines.push(`${indent}  - ${vis}${op.name}(${params})${ret}${mods}`);
    }
  } else if (compartment.kind === 'literals' && compartment.items.length) {
    lines.push(`${indent}- literals:`);
    for (const lit of compartment.items) {
      const val = lit.value !== undefined ? ` = ${JSON.stringify(lit.value)}` : '';
      lines.push(`${indent}  - ${lit.name}${val}`);
    }
  }
  return lines;
}

function formatNodeDetailsLines(node: Node, indent = '  '): string[] {
  const lines: string[] = [];
  if (node.erdColumns?.length) {
    lines.push(`${indent}- columns:`);
    for (const col of node.erdColumns) {
      const flags = col.flags.length ? ` [${col.flags.join(', ')}]` : '';
      const comment = col.comment ? ` — ${col.comment}` : '';
      lines.push(`${indent}  - ${col.name}: ${col.type}${flags}${comment}`);
    }
  }
  if (node.classifier) {
    for (const part of node.classifier.compartments) {
      lines.push(...formatClassifierCompartmentLines(part, indent));
    }
  }
  if (node.stateBehaviors?.length) {
    lines.push(`${indent}- behaviors:`);
    for (const b of node.stateBehaviors) {
      lines.push(`${indent}  - ${b.kind}: ${b.text}`);
    }
  }
  return lines;
}

function formatSequenceMessage(
  msg: SequenceMessageData,
  labelById: ReadonlyMap<string, string>,
): string {
  if (msg.missingReceiver) {
    const sender = labelById.get(msg.sender) ?? msg.sender;
    return `lost message ${msg.id}: ${sender} -> *${msg.label ? ` "${msg.label}"` : ''}`;
  }
  if (msg.missingSender) {
    const receiver = labelById.get(msg.receiver) ?? msg.receiver;
    return `found message ${msg.id}: * -> ${receiver}${msg.label ? ` "${msg.label}"` : ''}`;
  }
  const sender = labelById.get(msg.sender) ?? msg.sender;
  const receiver = labelById.get(msg.receiver) ?? msg.receiver;
  return `${msg.kind} ${msg.id}: ${sender} -> ${receiver}${msg.label ? ` "${msg.label}"` : ''}`;
}

function renderSequenceItems(
  items: readonly SequenceItemData[],
  interaction: SequenceData,
  labelById: ReadonlyMap<string, string>,
  indent = '',
): string[] {
  const messageById = new Map(interaction.messages.map((m) => [m.id, m]));
  const fragmentById = new Map(interaction.fragments.map((f) => [f.id, f]));
  const noteById = new Map(interaction.notes.map((n) => [n.id, n]));
  const activationById = new Map(interaction.activations.map((a) => [a.id, a]));
  const regionById = new Map(interaction.regions.map((r) => [r.id, r]));
  const lines: string[] = [];
  for (const item of items) {
    if (item.kind === 'message') {
      const msg = messageById.get(item.id);
      if (msg) lines.push(`${indent}- ${formatSequenceMessage(msg, labelById)}`);
    } else if (item.kind === 'activation-start') {
      const act = activationById.get(item.id);
      const who = act ? (labelById.get(act.participantId) ?? act.participantId) : item.id;
      lines.push(`${indent}- activation start (${who}, ${item.id})`);
    } else if (item.kind === 'activation-end') {
      lines.push(`${indent}- activation end (${item.id})`);
    } else if (item.kind === 'note') {
      const note = noteById.get(item.id);
      if (note) {
        const targets = note.participantIds?.length
          ? note.participantIds.map((id) => labelById.get(id) ?? id).join(', ')
          : note.messageIds?.join(', ') ?? '';
        lines.push(`${indent}- note${targets ? ` on ${targets}` : ''}: ${note.text}`);
      }
    } else if (item.kind === 'region') {
      const region = regionById.get(item.id);
      if (region) {
        lines.push(`${indent}- region${region.label ? ` "${region.label}"` : ''} (${region.id})`);
        lines.push(...renderSequenceItems(region.items, interaction, labelById, `${indent}  `));
      }
    } else if (item.kind === 'fragment') {
      const fragment = fragmentById.get(item.id);
      if (fragment) {
        lines.push(`${indent}- fragment ${fragment.kind} (${fragment.id})`);
        fragment.operands.forEach((op, index) => {
          const head = index === 0 ? op.guard ?? 'operand' : `else${op.guard ? ` "${op.guard}"` : ''}`;
          lines.push(`${indent}  - [${head}]`);
          lines.push(...renderSequenceItems(op.items, interaction, labelById, `${indent}    `));
        });
      }
    }
  }
  return lines;
}

/**
 * Generate brief explanation
 */
function generateBrief(data: DiagramData, includeSpatialIntent = true): string {
  if (data.interaction) {
    const { participants, messages, fragments, notes } = data.interaction;
    const lostFound = messages.filter((m) => m.kind === 'lost' || m.kind === 'found').length;
    let explanation = `This UML sequence diagram has ${participants.length} participants and ${messages.length} messages`;
    if (lostFound > 0) explanation += ` (${lostFound} lost/found)`;
    if (fragments.length > 0) explanation += `, ${fragments.length} fragment(s)`;
    if (notes.length > 0) explanation += `, and ${notes.length} note(s)`;
    explanation += '. ';
    if (includeSpatialIntent && data.spatialIntent.length > 0) {
      explanation += `Authored spatial intent: ${data.spatialIntent.join('; ')}. `;
    }
    return explanation;
  }

  const patterns = detectPatterns(data);
  const typeCounts = new Map<string, number>();
  for (const node of data.nodes) {
    typeCounts.set(node.type, (typeCounts.get(node.type) || 0) + 1);
  }

  const typeDesc: string[] = [];
  if (typeCounts.get("service")) {
    typeDesc.push(`${typeCounts.get("service")} services`);
  }
  if (typeCounts.get("database")) {
    typeDesc.push(`${typeCounts.get("database")} databases`);
  }
  if (typeCounts.get("external_api")) {
    typeDesc.push(`${typeCounts.get("external_api")} external APIs`);
  }

  const containerCount = data.nodes.filter((n) => n.childIds.length > 0).length;
  let explanation = `This diagram shows `;
  if (patterns.length > 0) {
    explanation += `a ${patterns[0].toLowerCase()} with `;
  }
  explanation += `${data.nodes.length} components`;
  if (typeDesc.length > 0) {
    explanation += ` (${typeDesc.join(", ")})`;
  }
  if (containerCount > 0) {
    explanation += ` across ${containerCount} container(s)`;
  }
  explanation += `. `;

  // Describe main flow
  if (data.edges.length > 0) {
    const connectivity = analyzeConnectivity(data);
    const entryPoints = data.nodes.filter((n) => {
      const conn = connectivity.get(n.id);
      return conn && conn.incoming === 0 && conn.outgoing > 0;
    });
    if (entryPoints.length > 0) {
      explanation += `The system receives requests through ${entryPoints.map((n) => n.label).join(", ")}. `;
    }
  }

  if (includeSpatialIntent && data.spatialIntent.length > 0) {
    explanation += `Authored spatial intent: ${data.spatialIntent.join('; ')}. `;
  }

  return explanation;
}

/**
 * Generate standard explanation
 */
function generateStandard(data: DiagramData): string {
  const lines: string[] = [];
  const patterns = detectPatterns(data);
  const heading = (data.notation && NOTATION_HEADINGS[data.notation]) || 'Architecture Overview';

  lines.push(`# ${heading}`);
  lines.push("");

  // Summary
  lines.push(generateBrief(data, false));
  lines.push("");

  // Patterns
  if (patterns.length > 0) {
    lines.push(`**Detected Patterns**: ${patterns.join(", ")}`);
    lines.push("");
  }

  // Hierarchy
  const hasHierarchy = data.nodes.some((n) => n.childIds.length > 0);
  if (hasHierarchy) {
    lines.push("## Hierarchy");
    lines.push("");
    const nodeById = new Map(data.nodes.map((n) => [n.id, n]));
    const writeTree = (node: Node, indent: string) => {
      lines.push(`${indent}- **${node.label}** (\`${node.id}\`, ${node.type})${formatNodeMetaTags(node)}`);
      for (const childId of node.childIds) {
        const child = nodeById.get(childId);
        if (child) writeTree(child, `${indent}  `);
      }
    };
    for (const root of data.nodes.filter((n) => !n.parentId && n.childIds.length > 0)) {
      writeTree(root, '');
    }
    lines.push("");
  }

  // Sequence-specific sections
  if (data.interaction) {
    const labelById = new Map(data.nodes.map((n) => [n.id, n.label]));
    lines.push("## Participants");
    lines.push("");
    for (const participantId of data.interaction.participantOrder) {
      const participant = data.interaction.participants.find((p) => p.id === participantId);
      const node = data.nodes.find((n) => n.id === (participant?.nodeId ?? participantId));
      const lifecycle: string[] = [];
      if (participant?.createdByMessageId) lifecycle.push(`created by ${participant.createdByMessageId}`);
      if (participant?.destroyedByMessageId) lifecycle.push(`destroyed by ${participant.destroyedByMessageId}`);
      lines.push(`- **${node?.label ?? participantId}** (\`${participantId}\`, ${node?.type ?? 'participant'})` +
        (lifecycle.length ? ` — ${lifecycle.join('; ')}` : ''));
    }
    if (data.interaction.groups.length > 0) {
      lines.push("");
      lines.push("### Participant Groups");
      for (const group of data.interaction.groups) {
        lines.push(`- **${group.label ?? group.id}** (\`${group.id}\`): ${group.participantIds.join(', ')}`);
      }
    }
    lines.push("");
    lines.push("## Sequence Flow");
    lines.push("");
    lines.push(...renderSequenceItems(data.interaction.items, data.interaction, labelById));
    lines.push("");
    if (data.spatialIntent.length > 0) {
      lines.push("## Observations");
      lines.push("");
      for (const intent of data.spatialIntent) lines.push(`- Authored spatial intent: ${intent}`);
    }
    return lines.join("\n");
  }

  // Components by type
  lines.push("## Components");
  lines.push("");

  const byType = new Map<string, Node[]>();
  for (const node of data.nodes) {
    const existing = byType.get(node.type) || [];
    existing.push(node);
    byType.set(node.type, existing);
  }

  for (const [type, nodes] of byType) {
    const typeName = type.replaceAll("_", " ").charAt(0).toUpperCase() + type.slice(1).replaceAll("_", " ");
    lines.push(`### ${typeName}s (${nodes.length})`);
    for (const node of nodes) {
      lines.push(`- **${node.label}**${formatNodeMetaTags(node)}${node.description ? `: ${node.description}` : ""}`);
      lines.push(...formatNodeDetailsLines(node, '  '));
    }
    lines.push("");
  }

  // Connections
  if (data.edges.length > 0) {
    lines.push("## Connections");
    lines.push("");

    for (const node of data.nodes) {
      const outgoing = data.edges.filter((e) => e.source === node.id && !e.direction);
      if (outgoing.length > 0) {
        lines.push(`### ${node.label}`);
        for (const edge of outgoing) {
          const target = data.nodes.find((n) => n.id === edge.target);
          const targetLabel = target?.label || edge.target;
          const relation = edge.relation || "connects to";
          const sourceRef = `${node.label}${edge.sourcePort ? `:${edge.sourcePort}` : ''}`;
          const targetRef = `${targetLabel}${edge.targetPort ? `:${edge.targetPort}` : ''}`;
          const extras: string[] = [];
          if (edge.label) extras.push(`label ${JSON.stringify(edge.label)}`);
          if (edge.technology) extras.push(`technology ${edge.technology}`);
          if (edge.firstLabel) extras.push(`first ${edge.firstLabel}`);
          if (edge.secondLabel) extras.push(`second ${edge.secondLabel}`);
          if (edge.endMarkers) extras.push(edge.endMarkers);
          lines.push(edge.sourcePort || edge.targetPort || edge.label || edge.technology || edge.firstLabel || edge.secondLabel
            ? `- ${relation.replace('_', ' ')}: ${sourceRef} → ${targetRef}` +
              (extras.length ? `; ${extras.join('; ')}` : '')
            : `- ${relation.replace('_', ' ')} → ${targetRef}` +
              (extras.length ? `; ${extras.join('; ')}` : ''));
        }
        lines.push("");
      }
    }
    const nondirectional = data.edges.filter((edge) => edge.direction !== undefined);
    if (nondirectional.length > 0) {
      lines.push('### Other connections');
      for (const edge of nondirectional) {
        const first = (data.nodes.find((node) => node.id === edge.source)?.label ?? edge.source) +
          (edge.sourcePort ? `:${edge.sourcePort}` : '');
        const second = (data.nodes.find((node) => node.id === edge.target)?.label ?? edge.target) +
          (edge.targetPort ? `:${edge.targetPort}` : '');
        const mark = edge.direction === 'both' ? '↔' : '—';
        lines.push(`- ${first} ${mark} ${second}` +
          (edge.relation ? ` (${edge.relation.replace('_', ' ')})` : '') +
          (edge.label ? `; label ${JSON.stringify(edge.label)}` : '') +
          (edge.technology ? `; technology ${edge.technology}` : '') +
          (edge.endMarkers ? `; ${edge.endMarkers}` : ''));
      }
      lines.push('');
    }
  }

  // Observations
  lines.push("## Observations");
  lines.push("");

  for (const intent of data.spatialIntent) lines.push(`- Authored spatial intent: ${intent}`);

  const connectivity = analyzeConnectivity(data);

  // Find bottlenecks
  for (const node of data.nodes) {
    const conn = connectivity.get(node.id);
    if (conn && conn.incoming >= 3) {
      lines.push(`- **${node.label}** has high incoming traffic (${conn.incoming} connections) - potential bottleneck`);
    }
  }

  // Find orphans (ignore pure containers that group children)
  for (const node of data.nodes) {
    if (node.childIds.length > 0) continue;
    const conn = connectivity.get(node.id);
    if (conn && conn.incoming === 0 && conn.outgoing === 0) {
      lines.push(`- **${node.label}** is disconnected from the rest of the system`);
    }
  }

  // Shared databases
  const databases = data.nodes.filter((n) => n.type === "database");
  for (const db of databases) {
    const incoming = data.edges.filter((e) => e.target === db.id);
    if (incoming.length >= 2) {
      lines.push(`- **${db.label}** is shared by ${incoming.length} services (consider if coupling is intentional)`);
    }
  }

  return lines.join("\n");
}

function generateDetailed(data: DiagramData): string {
  const lines: string[] = [generateStandard(data), "", "## Structural Details", ""];
  if (data.notation) lines.push(`- **Notation**: \`${data.notation}\``);
  if (data.edition) lines.push(`- **Edition**: \`${data.edition}\``);
  if (data.profileLabel) lines.push(`- **Profile**: \`${data.profileLabel}\``);
  lines.push(`- **Total Nodes**: ${data.nodes.length}`);
  lines.push(`- **Total Edges**: ${data.edges.length}`);
  const connectivity = analyzeConnectivity(data);
  lines.push("");
  lines.push("### Node Index");
  for (const node of data.nodes) {
    const conn = connectivity.get(node.id) ?? { incoming: 0, outgoing: 0 };
    const parentInfo = node.parentId ? `, parent: \`${node.parentId}\`` : '';
    const portsInfo = node.semanticPorts?.length
      ? `, ports: ${node.semanticPorts.map((p) => `${p.id} (${p.direction}${p.anchor ? `, ${p.anchor}` : ''})`).join(', ')}`
      : '';
    lines.push(`- \`${node.id}\` (${node.type}${parentInfo}) — in: ${conn.incoming}, out: ${conn.outgoing}${portsInfo}`);
  }
  if (data.edges.some((e) => e.technology || e.description || e.waypointsCount)) {
    lines.push("");
    lines.push("### Edge Metadata");
    for (const edge of data.edges) {
      if (!edge.technology && !edge.description && !edge.waypointsCount) continue;
      const parts: string[] = [];
      if (edge.technology) parts.push(`technology: ${edge.technology}`);
      if (edge.description) parts.push(`description: ${edge.description}`);
      if (edge.waypointsCount) parts.push(`waypoints: ${edge.waypointsCount}`);
      lines.push(`- \`${edge.source}\` → \`${edge.target}\`: ${parts.join('; ')}`);
    }
  }
  return lines.join("\n");
}

/**
 * Generate focused explanation
 */
function generateFocused(data: DiagramData, nodeId: string): string {
  const node = data.nodes.find((n) => n.id === nodeId);
  if (!node) {
    return `Node '${nodeId}' not found in diagram.`;
  }

  const lines: string[] = [];

  lines.push(`# ${node.label} Analysis`);
  lines.push("");

  lines.push("## Role");
  lines.push(`${node.type.charAt(0).toUpperCase() + node.type.slice(1).replaceAll("_", " ")} component.${formatNodeMetaTags(node)}`);
  if (node.parentId) lines.push(`Contained in: \`${node.parentId}\`.`);
  if (node.childIds.length) lines.push(`Contains: ${node.childIds.map((id) => `\`${id}\``).join(', ')}.`);
  if (node.description) {
    lines.push(node.description);
  }
  if (node.semanticPorts?.length) {
    lines.push(`Ports: ${node.semanticPorts.map((p) => `${p.id} (${p.direction}${p.anchor ? `, ${p.anchor}` : ''})`).join(', ')}.`);
  }
  lines.push(...formatNodeDetailsLines(node, ''));
  lines.push("");

  if (data.interaction) {
    const labelById = new Map(data.nodes.map((n) => [n.id, n.label]));
    const relatedMessages = data.interaction.messages.filter((m) =>
      m.missingReceiver ? m.sender === nodeId
        : m.missingSender ? m.receiver === nodeId
          : m.sender === nodeId || m.receiver === nodeId);
    lines.push("## Sequence Messages");
    if (relatedMessages.length === 0) {
      lines.push("No sequence messages involve this participant");
    } else {
      for (const msg of relatedMessages) {
        lines.push(`- ${formatSequenceMessage(msg, labelById)}`);
      }
    }
    const relatedActivations = data.interaction.activations.filter((a) => a.participantId === nodeId);
    if (relatedActivations.length) {
      lines.push("");
      lines.push(`Activations: ${relatedActivations.map((a) => a.id).join(', ')}`);
    }
    const relatedNotes = data.interaction.notes.filter((n) => n.participantIds?.includes(nodeId));
    if (relatedNotes.length) {
      lines.push("");
      lines.push("## Notes");
      for (const note of relatedNotes) lines.push(`- ${note.text}`);
    }
    return lines.join("\n");
  }

  // Incoming connections
  const incoming = data.edges.filter((e) => e.target === nodeId && !e.direction);
  lines.push("## Incoming Connections");
  if (incoming.length === 0) {
    lines.push("No incoming directed connections");
  } else {
    for (const edge of incoming) {
      const source = data.nodes.find((n) => n.id === edge.source);
      const sourceLabel = source?.label || edge.source;
      const relation = edge.relation || "connects from";
      lines.push(`- ${sourceLabel}${edge.sourcePort ? `:${edge.sourcePort}` : ''} ` +
        `(${relation.replace('_', ' ')}${edge.label ? `; label ${JSON.stringify(edge.label)}` : ''}` +
        `${edge.technology ? `; technology ${edge.technology}` : ''}` +
        `${edge.endMarkers ? `; ${edge.endMarkers}` : ''})`);
    }
  }
  lines.push("");

  // Outgoing connections
  const outgoing = data.edges.filter((e) => e.source === nodeId && !e.direction);
  lines.push("## Outgoing Connections");
  if (outgoing.length === 0) {
    lines.push("No outgoing directed connections");
  } else {
    for (const edge of outgoing) {
      const target = data.nodes.find((n) => n.id === edge.target);
      const targetLabel = target?.label || edge.target;
      const relation = edge.relation || "connects to";
      lines.push(`- ${targetLabel}${edge.targetPort ? `:${edge.targetPort}` : ''} ` +
        `(${relation.replace('_', ' ')}${edge.label ? `; label ${JSON.stringify(edge.label)}` : ''}` +
        `${edge.technology ? `; technology ${edge.technology}` : ''}` +
        `${edge.endMarkers ? `; ${edge.endMarkers}` : ''})`);
    }
  }
  lines.push("");

  const other = data.edges.filter((edge) => edge.direction !== undefined &&
    (edge.source === nodeId || edge.target === nodeId));
  if (other.length > 0) {
    lines.push('## Other Connections');
    for (const edge of other) {
      const neighborId = edge.source === nodeId ? edge.target : edge.source;
      const neighbor = (data.nodes.find((candidate) => candidate.id === neighborId)?.label ?? neighborId) +
        (edge.source === nodeId && edge.targetPort ? `:${edge.targetPort}` :
          edge.target === nodeId && edge.sourcePort ? `:${edge.sourcePort}` : '');
      lines.push(`- ${neighbor} (${edge.direction === 'both' ? 'bidirectional' : 'undirected'} connection` +
        (edge.label ? `; label ${JSON.stringify(edge.label)}` : '') +
        (edge.endMarkers ? `; ${edge.endMarkers}` : '') + ')');
    }
    lines.push('');
  }

  // Observations
  lines.push("## Observations");
  for (const intent of data.spatialIntent) lines.push(`- Authored spatial intent: ${intent}`);
  if (incoming.length >= 3) {
    lines.push(`- High incoming traffic (${incoming.length} connections) - may be a bottleneck`);
  }
  if (outgoing.length >= 3) {
    lines.push(`- High coupling (${outgoing.length} outgoing connections)`);
  }
  if (incoming.length === 0 && outgoing.length > 0) {
    lines.push("- This appears to be an entry point to the system");
  }
  if (outgoing.length === 0 && incoming.length > 0) {
    lines.push("- This appears to be a terminal node (data sink or output)");
  }

  return lines.join("\n");
}

export async function handleExplain(args: unknown) {
  const parsed = ExplainArgsSchema.parse(args);
  const { content, level, focus } = parsed;

  let data;
  try { data = parseDiagram(content); }
  catch (error) {
    if (error instanceof GraphInputFailure) return inputFailureResponse(error);
    throw error;
  }

  if (data.nodes.length === 0) {
    return {
      content: [
        {
          type: "text",
          text: "Could not parse any nodes from the diagram. Please ensure it's valid Coral DSL or Graph-IR JSON.",
        },
      ],
    };
  }

  let explanation: string;

  if (focus) {
    explanation = generateFocused(data, focus);
  } else {
    switch (level) {
      case "brief":
        explanation = generateBrief(data);
        break;
      case "detailed":
        explanation = generateDetailed(data);
        break;
      default:
        explanation = generateStandard(data);
    }
  }

  return {
    content: [
      {
        type: "text",
        text: explanation,
      },
    ],
  };
}
