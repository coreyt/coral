/**
 * Semantic executor and source compiler for decoded `coral-plan/1` plans.
 *
 * Pure and bounded above `PlanKernelEnv`: zero `@coral-viz/render`, ELK,
 * React, or DOM imports.
 */
import type { CandidateEdgeSyntax, CandidateNodeSyntax } from '../parser/candidate028.js';
import { editionAdmits0214, editionAdmits0221 } from '../parser/header028.js';
import { classifierFor } from '../uml.js';
import { cloneData } from './clone.js';
import type { PlanEndpoint, PlanOperation, PlanRef, PlanResponse } from './decode.js';
import type {
  OwnedSpan,
  PlanKernelEnv,
  PlanLayoutDiagnostic,
  PlanRefusal,
  PlanSourceEdge,
  PlanSourceGraph,
  PlanSourceNode,
} from './env.js';
import { PLAN_OPERATIONS, type PlanField } from './registry.js';
import {
  computeSourceDigest,
  preorder,
  stubRefs,
  type EntityId,
  type EntityKind,
  type PlanCapture,
  type PlanRevisionToken,
} from './snapshot.js';
import {
  appendSourceOwnedEdge,
  appendSourceOwnedNode,
  canonicalJson,
  deleteSourceOwnedEdges,
  deleteSourceOwnedLeafNode,
  editSourceOwnedEdgeLabel,
  editSourceOwnedNodeLabel,
  isGraphEdgeStatement,
  portFinding,
  removeSourceOwnedEdgeLabel,
  removeSourceOwnedNodeLabel,
  sourceOwnedGraphForExport,
  toProjectedRelationType,
} from './sourceOwnedEdits.js';

export interface PlanExecutionRefusal extends PlanRefusal { operation?: string; refs?: string[] }
export interface PlanExecution {
  /** The compiled candidate source. */
  readonly source: string;
  /** The expected successor meaning, equal to the reparsed candidate. */
  readonly graph: PlanSourceGraph;
  /** Content digest and optional editor revisions for the compiled candidate. */
  readonly revision: PlanRevisionToken;
  /** False when the plan leaves the source unchanged: a no-change result. */
  readonly changed: boolean;
  /** Plan handle to the source ID allocated for it. */
  readonly allocations: Readonly<Record<string, string>>;
  /** Operation ID to the IDs of earlier operations it depends on. */
  readonly dependencies: Readonly<Record<string, readonly string[]>>;
  /** Surviving unnamed connectors whose generated `edge-N` ID shifts, old ID to new. */
  readonly renumbered: Readonly<Record<string, string>>;
  /** Warnings from the final measured layout of a spatial plan. */
  readonly layoutDiagnostics?: readonly PlanLayoutDiagnostic[];
  /** Base connector IDs the plan removes. */
  readonly removedEdges: readonly string[];
  /** Automatic nodes the bounded overlap repair moved clear of a placement. */
  readonly moved?: readonly {
    readonly id: string;
    readonly from: { readonly x: number; readonly y: number };
    readonly to: { readonly x: number; readonly y: number };
    readonly distance: number;
  }[];
  /** Automatic nodes whose measured place was written unchanged, anchoring their frame. */
  readonly anchored?: readonly string[];
}
export type ExecutionResult =
  | { readonly ok: true; readonly execution: PlanExecution }
  | { readonly ok: false; readonly refusal: PlanExecutionRefusal };

export class Refusal extends Error {
  constructor(readonly refusal: PlanExecutionRefusal) { super(refusal.message); }
}
export const refuse = (code: string, message: string, operation?: string, refs?: string[]): never => {
  throw new Refusal({ code, message, ...(operation ? { operation } : {}), ...(refs ? { refs } : {}) });
};

/** Meaning of a written `->` connector: first-to-second, open arrow at the second end. */
const FLOW_CONNECTOR = { direction: 'first-to-second', proximityHint: 1, secondEnd: { marker: { kind: 'arrow', fill: 'open' } } } as const;
const BARE_WORD = /^[A-Za-z_][A-Za-z0-9_]*$/;

interface Binding extends EntityId { label: string; introducedBy?: string }
/** One operation with its references resolved: the source edit, and the declaration it owns. */
export interface Step { op: PlanOperation; write: (source: string) => string; owns?: { kind: EntityKind; id: string; block: boolean } }

function findNode(nodes: PlanSourceNode[], id: string): PlanSourceNode | undefined {
  return preorder<PlanSourceNode>(nodes).find(node => node.id === id);
}

function removeNode(nodes: PlanSourceNode[], id: string): PlanSourceNode[] {
  return nodes.filter(node => node.id !== id).map(node => {
    if (!node.children) return node;
    const { children, ...rest } = node;
    const kept = removeNode(children, id);
    return kept.length ? { ...rest, children: kept } : rest;
  });
}

/** A camelCase ASCII word from a label, else the type; never a taken ID. */
function allocateNodeId(label: string | undefined, type: string, parent: string | null, taken: Set<string>): string {
  const words = (label ?? '').normalize('NFKD').replace(/\p{M}/gu, '').replace(/[^A-Za-z0-9]+/g, ' ').trim().split(' ').filter(Boolean);
  let base = words.map((word, k) => (k ? word[0]!.toUpperCase() + word.slice(1).toLowerCase() : word.toLowerCase())).join('').slice(0, 32);
  if (!BARE_WORD.test(base)) base = base ? `${type}${base[0]!.toUpperCase()}${base.slice(1)}` : type;
  const qualify = (local: string) => (parent ? `${parent}.${local}` : local);
  let local = base;
  for (let k = 2; taken.has(local) || taken.has(qualify(local)); k++) local = `${base}${k}`;
  taken.add(local).add(qualify(local));
  return qualify(local);
}

/** Every reference an operation names, read from its registry field kinds. */
function operationRefs(op: PlanOperation): PlanRef[] {
  const spec = PLAN_OPERATIONS[op.op] as { fields: Record<string, PlanField> };
  return Object.entries(spec.fields).flatMap(([key, field]): PlanRef[] => {
    const value = op[key] as unknown;
    if (value === undefined || value === null) return [];
    switch (field.kind) {
      case 'node-ref': case 'relation-ref': case 'entity-ref': case 'parent': return [value as PlanRef];
      case 'endpoint': return [(value as PlanEndpoint).node];
      case 'members': return value as PlanRef[];
      case 'scope': return (value as { kind: string }).kind === 'group' ? [(value as { target: PlanRef }).target] : [];
      default: return [];
    }
  });
}

/** Spatial constraints that name an entity, or its label: constraints are never edited by a plan. */
function constraintsNaming(graph: PlanSourceGraph, kind: EntityKind, id: string, labelOnly: boolean): string[] {
  type Reference = { kind: string; nodeId?: string; edgeId?: string };
  const names = (reference: Reference) => (kind === 'node'
    ? (reference.kind === 'node-label' || (!labelOnly && reference.kind === 'node')) && reference.nodeId === id
    : (reference.kind === 'edge-label' || (!labelOnly && reference.kind === 'edge')) && reference.edgeId === id);
  return (graph.constraints ?? []).filter(constraint => {
    const references: Reference[] = constraint.kind === 'arrangement' ? constraint.subjects
      : constraint.kind === 'relative' ? [constraint.subject, constraint.target] : [constraint.subject,
        ...(constraint.scope.kind === 'node' && !labelOnly ? [{ kind: 'node', nodeId: constraint.scope.nodeId }] : [])];
    return references.some(names);
  }).map(constraint => `constraint:${constraint.id}`);
}

/** A validated spatial operation, resolved to source IDs. */
export interface SpatialIntent {
  op: PlanOperation;
  /** Nodes whose positions the operation writes, in order. */
  subjects: string[];
  /** The fixed node of a relative placement. */
  target?: string;
  /** The group of a boundary placement; null for the diagram. */
  scope?: string | null;
}

export function buildExecutionRevision(capture: PlanCapture, source: string): PlanRevisionToken {
  return {
    sourceDigest: computeSourceDigest(source),
    ...(capture.revision.sourceRevision !== undefined ? { sourceRevision: capture.revision.sourceRevision } : {}),
    ...(capture.revision.geometryRevision !== undefined ? { geometryRevision: capture.revision.geometryRevision } : {}),
  };
}

// ---- semantic pass ---------------------------------------------------------------------

function semanticPass(env: PlanKernelEnv, capture: PlanCapture, operations: PlanOperation[]) {
  const capability = capture.capability;
  const expected = cloneData(capture.graph);
  const parsedCapture = env.runtime.parseDocument(capture.source);
  const effectiveEdition = parsedCapture.header.header?.effectiveCoralVersion
    ?? parsedCapture.header.effectiveCoralVersion
    ?? capability.edition
    ?? '';
  const admits0214 = editionAdmits0214(effectiveEdition);
  const notationId = expected.catalog.id
    || (expected.profile.kind ? `${expected.profile.id}-${expected.profile.kind}` : expected.profile.id);
  const isUmlClass = notationId === 'uml-class';
  const unnamedSet = unnamedEdgeIdSet(parsedCapture, capture.graph.edges);
  const unnamed = unnamedRemovals(capture, operations, unnamedSet);
  const unnamedIds = new Set(unnamed.map(removal => removal.id));
  const survivors = capture.graph.edges.map(edge => edge.id).filter(id => unnamedSet.has(id) && !unnamedIds.has(id));
  const survivingExplicitIds = new Set(
    capture.graph.edges.map(edge => edge.id).filter(id => !unnamedSet.has(id) && !operations.some(op =>
      op.op === 'edge.remove' && 'existing' in (op.target as PlanRef)
        && capture.entities.get((op.target as { existing: string }).existing)?.id === id)),
  );
  const working = new Map<string, string>();
  if (unnamed.length > 0) {
    let ordinal = 0;
    for (const id of survivors) {
      let nextId: string;
      do { nextId = `edge-${++ordinal}`; } while (survivingExplicitIds.has(nextId));
      working.set(id, nextId);
    }
    for (const id of unnamedIds) working.set(id, `removed:${id}`);
  }
  const work = (entity: EntityId) => (entity.kind === 'relation' ? working.get(entity.id) ?? entity.id : entity.id);
  for (const edge of expected.edges) edge.id = working.get(edge.id) ?? edge.id;
  let edgeOrdinal = 0;
  const allocateEdgeId = (): string => {
    const usedIds = new Set(expected.edges.map(edge => edge.id));
    let nextId: string;
    do { nextId = `edge-${++edgeOrdinal}`; }
    while (survivingExplicitIds.has(nextId) || usedIds.has(nextId));
    return nextId;
  };
  const bindings = new Map<string, Binding>();
  for (const [ref, entity] of capture.entities) bindings.set(`existing:${ref}`, { ...entity, id: work(entity), label: ref });
  const taken = new Set<string>();
  for (const node of preorder<PlanSourceNode>(capture.graph.nodes)) taken.add(node.id).add(node.id.split('.').pop()!);
  for (const edge of capture.graph.edges) taken.add(edge.id);
  for (const constraint of capture.graph.constraints ?? []) taken.add(constraint.id);
  const removedBy = new Map<string, string>();
  const removedEdges: string[] = [];
  const labelWrittenBy = new Map<string, string>();
  const allocations: Record<string, string> = {};
  const dependencies: Record<string, string[]> = {};
  const steps: Step[] = [];
  const spatial: SpatialIntent[] = [];
  const movedBy = new Map<string, string>();
  const stubs = stubRefs(capture);
  const key = (entity: EntityId) => `${entity.kind}:${entity.id}`;
  const labelOf = (kind: EntityKind, id: string) => [...bindings.values()].find(b => b.kind === kind && b.id === id)?.label ?? id;

  for (const op of operations) {
    const after = new Set<string>();
    const resolve = (ref: PlanRef, kind?: EntityKind): Binding => {
      const binding = bindings.get('existing' in ref ? `existing:${ref.existing}` : `new:${ref.new}`);
      if (!binding || (kind && binding.kind !== kind)) {
        return refuse('coral.plan.reference', `${JSON.stringify(ref)} is not a ${kind ?? 'known'} reference in this snapshot or plan.`, op.id);
      }
      const removal = removedBy.get(key(binding));
      if (removal) refuse('coral.plan.removed', `${binding.label} is used after operation ${removal} removed it.`, op.id, [binding.label]);
      if (binding.introducedBy) after.add(binding.introducedBy);
      return binding;
    };
    const spec = PLAN_OPERATIONS[op.op] as { writes: readonly string[] };
    for (const field of spec.writes) {
      const value = op[field];
      for (const ref of (Array.isArray(value) ? value : value ? [value] : []) as PlanRef[]) {
        if ('existing' in ref && stubs.has(ref.existing)) {
          refuse('coral.plan.stub', `${ref.existing} is shown only as an endpoint; request its context before editing it.`, op.id, [ref.existing]);
        }
      }
    }
    const writeLabel = (binding: Binding) => {
      const prior = labelWrittenBy.get(key(binding));
      if (prior) refuse('coral.plan.repeated-write', `Operations ${prior} and ${op.id} both write the label of ${binding.label}.`, op.id, [binding.label]);
      labelWrittenBy.set(key(binding), op.id);
    };
    const blockedBy = (binding: Binding, dependents: string[]) => {
      if (dependents.length) {
        refuse('coral.plan.dependency', `${binding.label} still has ${dependents.join(', ')}; remove them first. Removal never cascades.`, op.id, dependents);
      }
    };
    const remove = (binding: Binding) => {
      const moved = movedBy.get(binding.id);
      if (binding.kind === 'node' && moved) {
        refuse('coral.plan.cancellation', `Operation ${op.id} removes ${binding.label}, which operation ${moved} places.`, op.id, [binding.label]);
      }
      if (binding.introducedBy) {
        refuse('coral.plan.cancellation', `Operation ${op.id} removes ${binding.label}, which operation ${binding.introducedBy} adds.`, op.id, [binding.label]);
      }
      blockedBy(binding, constraintsNaming(capture.graph, binding.kind, binding.id, false));
      removedBy.set(key(binding), op.id);
    };
    const handle = (as: unknown) => `new:${as as string}`;
    let step: Omit<Step, 'op'>;
    switch (op.op) {
      case 'node.add': {
        if (op.symbol !== undefined) refuse('coral.plan.not-compiled', 'Coral cannot yet place a symbol on a new node.', op.id);
        const parent = op.parent ? resolve(op.parent as PlanRef, 'node') : null;
        const parentType = parent ? findNode(expected.nodes, parent.id)?.type : undefined;
        if (parent && !capability.containers.includes(parentType!)) {
          refuse('coral.plan.parent', `${parent.label} is a ${parentType}, not a container.`, op.id, [parent.label]);
        }
        const label = op.label as string | undefined;
        const type = op.type as string;
        const id = allocateNodeId(label, type, parent?.id ?? null, taken);
        const localId = id.split('.').pop()!;
        const classifier = isUmlClass
          && (type === 'class' || type === 'interface' || (editionAdmits0221(effectiveEdition) && type === 'enum'))
          ? classifierFor(type, label ?? localId, undefined, true)
          : undefined;
        const node: PlanSourceNode = {
          id,
          type,
          ...(parent ? { parent: parent.id } : {}),
          ...(label !== undefined ? { label } : {}),
          ...(classifier ? { classifier } : {}),
        };
        if (parent) (findNode(expected.nodes, parent.id)!.children ??= []).push(node);
        else expected.nodes.push(node);
        bindings.set(`new:${op.as as string}`, { kind: 'node', id, label: handle(op.as), introducedBy: op.id });
        if (label !== undefined) labelWrittenBy.set(`node:${id}`, op.id);
        allocations[op.as as string] = id;
        step = { write: source => appendSourceOwnedNode(env, source, { id: localId, type,
          ...(parent ? { parentId: parent.id } : {}), ...(label !== undefined ? { label } : {}) }) };
        break;
      }
      case 'entity.label.set': case 'entity.label.unset': {
        const target = resolve(op.target as PlanRef);
        if (target.kind === 'relation' && target.id.startsWith('removed:')) {
          refuse('coral.plan.removed', `${target.label} is an unnamed connector this plan removes; it cannot also be relabelled.`, op.id, [target.label]);
        }
        writeLabel(target);
        const entity: { label?: string } = target.kind === 'node'
          ? findNode(expected.nodes, target.id)! : expected.edges.find(edge => edge.id === target.id)!;
        const value = op.value as string | undefined;
        if (value === undefined || value === '') blockedBy(target, constraintsNaming(capture.graph, target.kind, target.id, true));
        if (value === undefined) delete entity.label;
        else {
          if (target.kind === 'relation' && value === '' && entity.label === undefined) {
            refuse('coral.plan.label.empty-connector', `Coral cannot write an empty label on the unlabelled connector ${target.label}.`, op.id, [target.label]);
          }
          const priorLabel = entity.label;
          entity.label = value;
          if (target.kind === 'node') {
            const node = entity as PlanSourceNode;
            const localId = node.id.split('.').pop()!;
            if (isUmlClass
              && (node.type === 'class' || node.type === 'interface' || node.type === 'enum')
              && node.classifier?.kind === node.type
              && node.classifier.name === (priorLabel ?? localId)) {
              node.classifier.name = value;
            }
          }
        }
        const owns = { kind: target.kind, id: target.id, block: false };
        step = target.kind === 'node'
          ? { owns, write: source => (value === undefined ? removeSourceOwnedNodeLabel(env, source, target.id) : editSourceOwnedNodeLabel(env, source, target.id, value)) }
          : { owns, write: source => (value === undefined ? removeSourceOwnedEdgeLabel(env, source, target.id) : editSourceOwnedEdgeLabel(env, source, target.id, value)) };
        break;
      }
      case 'edge.add': {
        if (op.direction !== 'first-to-second') refuse('coral.plan.not-compiled', `Coral cannot yet write a ${String(op.direction)} connector.`, op.id);
        const [first, second] = ([op.first, op.second] as PlanEndpoint[]).map(end =>
          ({ node: resolve(end.node, 'node').id, ...(end.port ? { port: end.port } : {}) }));
        const type = op.type as string;
        const id = allocateEdgeId();
        const label = op.label as string | undefined;
        const typed = type !== capability.defaultRelationType ? { type } : {};
        const projectedType = type !== capability.defaultRelationType
          ? toProjectedRelationType(notationId, type, admits0214)
          : (notationId === 'uml-state' ? 'transition' : undefined);
        expected.edges.push({
          id,
          first: first!,
          second: second!,
          ...FLOW_CONNECTOR,
          ...(projectedType !== undefined ? { type: projectedType } : {}),
          ...(label !== undefined ? { label } : {}),
        } as PlanSourceEdge);
        bindings.set(`new:${op.as as string}`, { kind: 'relation', id, label: handle(op.as), introducedBy: op.id });
        if (label !== undefined) labelWrittenBy.set(`relation:${id}`, op.id);
        allocations[op.as as string] = id;
        step = { write: source => appendSourceOwnedEdge(env, source, { sourceId: first!.node, targetId: second!.node,
          sourceHandle: first!.port ?? null, targetHandle: second!.port ?? null, ...typed, ...(label !== undefined ? { label } : {}) }) };
        break;
      }
      case 'edge.remove': {
        const target = resolve(op.target as PlanRef, 'relation');
        if (!target.introducedBy) removedEdges.push(target.id.startsWith('removed:') ? target.id.slice('removed:'.length) : target.id);
        remove(target);
        expected.edges = expected.edges.filter(edge => edge.id !== target.id);
        if (target.id.startsWith('removed:')) {
          dependencies[op.id] = [...after];
          continue;
        }
        step = { owns: { kind: 'relation', id: target.id, block: false }, write: source => deleteSourceOwnedEdges(env, source, [target.id]) };
        break;
      }
      case 'node.remove': {
        const target = resolve(op.target as PlanRef, 'node');
        if (target.introducedBy) remove(target);
        const children = findNode(expected.nodes, target.id)!.children ?? [];
        const incident = expected.edges.filter(edge => edge.first.node === target.id || edge.second.node === target.id);
        blockedBy(target, [...children.map(child => labelOf('node', child.id)), ...incident.map(edge => labelOf('relation', edge.id))]);
        for (const [entity, by] of removedBy) {
          const [kind, id] = [entity.slice(0, entity.indexOf(':')), entity.slice(entity.indexOf(':') + 1)];
          const original = kind === 'node' ? findNode(capture.graph.nodes, id)?.parent === target.id
            : capture.graph.edges.some(edge => (working.get(edge.id) ?? edge.id) === id && (edge.first.node === target.id || edge.second.node === target.id));
          if (original) after.add(by);
        }
        remove(target);
        expected.nodes = removeNode(expected.nodes, target.id);
        step = { owns: { kind: 'node', id: target.id, block: true }, write: source => deleteSourceOwnedLeafNode(env, source, target.id) };
        break;
      }
      default: {
        spatial.push(spatialIntent(op, expected, resolve, movedBy));
        dependencies[op.id] = [...after];
        continue;
      }
    }
    dependencies[op.id] = [...after];
    steps.push({ op, ...step });
  }
  const renumbering = renumberingRefusal(capture, unnamed, unnamedSet);
  if (renumbering) throw new Refusal(renumbering);
  const removals: Step[] = [...unnamed].sort((a, b) => b.ordinal - a.ordinal).map(removal => ({
    op: removal.op,
    owns: { kind: 'relation', id: removal.id, block: false },
    write: source => deleteSourceOwnedEdges(env, source, [removal.id], { renumberUnnamed: RENUMBER_UNNAMED_CONNECTORS }),
  }));
  const renumbered = unnamed.length > 0
    ? Object.fromEntries(survivors.map(id => [id, working.get(id) ?? id]).filter(([from, to]) => from !== to))
    : {};
  return { expected, allocations, dependencies, renumbered, removedEdges, steps: [...removals, ...steps], spatial };
}

/** Policy flag: whether removing an unnamed connector may shift later `edge-N` IDs. */
export const RENUMBER_UNNAMED_CONNECTORS: boolean = true;

const UNNAMED = /^edge-\d+$/;

function unnamedEdgeIdSet(parsed: ReturnType<PlanKernelEnv['runtime']['parseDocument']>, edges: PlanSourceGraph['edges']): Set<string> {
  const declarations = parsed.syntax.statements.filter(isGraphEdgeStatement);
  if (declarations.length === edges.length) {
    return new Set(edges.filter((_, index) => declarations[index]!.id === undefined).map(edge => edge.id));
  }
  return new Set(edges.filter(edge => UNNAMED.test(edge.id)).map(edge => edge.id));
}

function unnamedRemovals(capture: PlanCapture, operations: PlanOperation[], unnamedSet: ReadonlySet<string>) {
  const unnamed = capture.graph.edges.filter(edge => unnamedSet.has(edge.id)).map(edge => edge.id);
  return operations.flatMap(op => {
    const target = op.op === 'edge.remove' && 'existing' in (op.target as PlanRef)
      ? capture.entities.get((op.target as { existing: string }).existing) : undefined;
    return target?.kind === 'relation' && unnamed.includes(target.id)
      ? [{ op, id: target.id, ordinal: unnamed.indexOf(target.id) }] : [];
  });
}

function renumberingRefusal(
  capture: PlanCapture,
  removals: ReturnType<typeof unnamedRemovals>,
  unnamedSet: ReadonlySet<string>,
): PlanExecutionRefusal | undefined {
  if (RENUMBER_UNNAMED_CONNECTORS || !removals.length) return undefined;
  const removed = new Set(removals.map(removal => removal.id));
  const first = removals.reduce((a, b) => (b.ordinal < a.ordinal ? b : a));
  const refOf = new Map([...capture.entities].map(([ref, entity]) => [`${entity.kind}:${entity.id}`, ref]));
  const survivors = capture.graph.edges.map(edge => edge.id).filter(id => unnamedSet.has(id))
    .filter((id, ordinal) => ordinal > first.ordinal && !removed.has(id));
  if (!survivors.length) return undefined;
  const refs = survivors.map(id => refOf.get(`relation:${id}`)!);
  return { code: 'coral.plan.renumbering', operation: first.op.id, refs,
    message: `Removing ${refOf.get(`relation:${first.id}`)} would renumber the unnamed connector${refs.length > 1 ? 's' : ''} ${refs.join(', ')}. Remove them too, or name them in source.` };
}

function spatialIntent(
  op: PlanOperation,
  expected: PlanSourceGraph,
  resolve: (ref: PlanRef, kind?: EntityKind) => Binding,
  movedBy: Map<string, string>,
): SpatialIntent {
  const node = (ref: unknown) => resolve(ref as PlanRef, 'node');
  const parentOf = (id: string) => findNode(expected.nodes, id)?.parent;
  const ancestors = (id: string): string[] => { const parent = parentOf(id); return parent ? [parent, ...ancestors(parent)] : []; };
  const nested = (a: string, b: string) => ancestors(a).includes(b) || ancestors(b).includes(a);
  const fail = (code: string, message: string, refs: Binding[]) => refuse(code, message, op.id, refs.map(binding => binding.label));
  let intent: SpatialIntent;
  let bindings: Binding[];
  if (op.op === 'layout.relative') {
    const [subject, target] = [node(op.subject), node(op.target)];
    if (subject.id === target.id) fail('coral.plan.spatial.self', `${subject.label} cannot be placed relative to itself.`, [subject]);
    if (nested(subject.id, target.id)) fail('coral.plan.spatial.nested', `${subject.label} and ${target.label} contain one another.`, [subject, target]);
    intent = { op, subjects: [subject.id], target: target.id };
    bindings = [subject];
  } else if (op.op === 'layout.boundary') {
    const subject = node(op.subject);
    const scope = (op.scope as { kind: string; target?: PlanRef });
    const group = scope.kind === 'group' ? node(scope.target) : null;
    if (group?.id === subject.id) fail('coral.plan.spatial.self', `${subject.label} cannot be placed inside its own boundary.`, [subject]);
    if (group && !ancestors(subject.id).includes(group.id)) {
      fail('coral.plan.spatial.scope', `${group.label} does not contain ${subject.label}.`, [subject, group]);
    }
    intent = { op, subjects: [subject.id], scope: group?.id ?? null };
    bindings = [subject];
  } else {
    bindings = (op.members as PlanRef[]).map(member => node(member));
    const ids = bindings.map(binding => binding.id);
    if (new Set(ids).size !== ids.length) fail('coral.plan.spatial.self', 'An arrangement lists the same node twice.', bindings);
    for (const a of bindings) for (const b of bindings) {
      if (a !== b && nested(a.id, b.id)) fail('coral.plan.spatial.nested', `${a.label} and ${b.label} contain one another.`, [a, b]);
    }
    if (new Set(ids.map(parentOf)).size > 1) fail('coral.plan.spatial.cross-parent', 'Arranged nodes must share one parent.', bindings);
    intent = { op, subjects: ids };
  }
  for (const binding of bindings) {
    const prior = movedBy.get(binding.id) ?? [...movedBy].find(([id]) => nested(id, binding.id))?.[1];
    if (prior) fail('coral.plan.repeated-write', `Operations ${prior} and ${op.id} both place ${binding.label} or a node containing it.`, [binding]);
  }
  for (const binding of bindings) movedBy.set(binding.id, op.id);
  return intent;
}

// ---- compile pass & preservation guards ------------------------------------------------

/** Line-aligned span of one declaration; a block only when the whole node is removed. */
export function declarationSpan(
  env: PlanKernelEnv,
  source: string,
  owns: NonNullable<Step['owns']>,
): OwnedSpan | undefined {
  const document = env.runtime.parseDocument(source);
  const statements = document.syntax.statements;
  const edges = (document.graph ?? document.syntax.graph).edges;
  const declaration = owns.kind === 'node'
    ? statements.find(item => item.kind === 'node' && 'qualifiedId' in item && item.qualifiedId === owns.id)
    : statements.filter(isGraphEdgeStatement)[edges.findIndex(edge => edge.id === owns.id)];
  if (!declaration || (declaration.kind !== 'node' && declaration.kind !== 'edge')) return undefined;
  const nodeOrEdge = declaration as CandidateNodeSyntax | CandidateEdgeSyntax;
  const first = nodeOrEdge.kind === 'node' ? nodeOrEdge.id : nodeOrEdge.id ?? nodeOrEdge.source;
  const last = nodeOrEdge.kind === 'node' && owns.block && nodeOrEdge.blockClose
    ? nodeOrEdge.blockClose.range.end.offset : first.range.start.offset;
  const end = source.indexOf('\n', last);
  return { start: source.lastIndexOf('\n', first.range.start.offset - 1) + 1, end: end < 0 ? source.length : end + 1 };
}

/** Verify bytes outside the owned span (or one insertion point) are byte-identical. */
export function assertOwnedSpanPreserved(
  before: string,
  after: string,
  span: OwnedSpan | undefined,
  operationId: string,
): void {
  let start = span?.start ?? 0;
  if (!span) while (start < before.length && before[start] === after[start]) start++;
  const end = span?.end ?? start;
  const owned = after.startsWith(before.slice(0, start))
    && after.endsWith(before.slice(end))
    && after.length >= start + before.length - end;
  if (!owned) {
    refuse('coral.plan.preservation', `Operation ${operationId} changed source outside its own declaration.`, operationId);
  }
}

export function compilePass(env: PlanKernelEnv, base: string, steps: Step[]): string {
  let draft = base;
  for (const step of steps) {
    const span = step.owns ? declarationSpan(env, draft, step.owns) : undefined;
    if (step.owns && !span) {
      refuse('coral.plan.preservation', `Operation ${step.op.id} could not locate its owned declaration.`, step.op.id);
    }
    let next: string;
    try { next = step.write(draft); } catch (error) {
      const code = /^coral\.[\w.-]+(?=:)/.exec((error as Error).message)?.[0];
      if (!code) throw error;
      return refuse(code, (error as Error).message, step.op.id);
    }
    assertOwnedSpanPreserved(draft, next, span, step.op.id);
    draft = next;
  }
  return draft;
}

// ---- entry points ------------------------------------------------------------------------

/** Resolve and validate a decoded plan; throws a Refusal. */
export function preparePlan(env: PlanKernelEnv, capture: PlanCapture, response: PlanResponse) {
  if (response.kind !== 'plan') refuse('coral.plan.not-a-plan', `A ${response.kind} response never executes.`);
  if (response.snapshot !== capture.token) refuse('coral.plan.stale', 'The plan was written for another snapshot.');
  return semanticPass(env, capture, (response as Extract<PlanResponse, { kind: 'plan' }>).operations);
}

/** The final candidate gates; throws a Refusal, returns the reparsed graph. */
export function admitCandidate(
  env: PlanKernelEnv,
  capture: PlanCapture,
  source: string,
  expected: PlanSourceGraph,
): PlanSourceGraph {
  const crlf = capture.source.includes('\r\n') && !capture.source.replace(/\r\n/g, '').includes('\n');
  if (crlf && source.replace(/\r\n/g, '').includes('\n')) refuse('coral.plan.newline', 'The compiled source mixes newline conventions.');
  const projected = env.runtime.projectSource(source);
  if (!projected.graph || projected.diagnostics.length || canonicalJson(projected.graph) !== canonicalJson(expected)) {
    refuse('coral.plan.loss', 'The compiled source does not mean exactly what the plan specifies.');
  }
  const port = portFinding(env, source, projected.graph!);
  if (port) refuse('coral.plan.successor-invalid', port);
  try { sourceOwnedGraphForExport(env, source, source, projected.graph); } catch (error) {
    refuse('coral.plan.successor-invalid', (error as Error).message);
  }
  return projected.graph!;
}

/** Execute one decoded plan against its capture on a detached copy. */
export function executePlan(env: PlanKernelEnv, capture: PlanCapture, response: PlanResponse): ExecutionResult {
  try {
    const { expected, allocations, dependencies, renumbered, removedEdges, steps, spatial } = preparePlan(env, capture, response);
    if (spatial.length) {
      refuse('coral.plan.spatial.unmeasured', 'Spatial operations need staged measurement of the candidate.', spatial[0]!.op.id);
    }
    const source = compilePass(env, capture.source, steps);
    const graph = admitCandidate(env, capture, source, expected);
    return {
      ok: true,
      execution: {
        source,
        graph,
        revision: buildExecutionRevision(capture, source),
        changed: source !== capture.source,
        allocations,
        dependencies,
        renumbered,
        removedEdges,
      },
    };
  } catch (error) {
    if (error instanceof Refusal) return { ok: false, refusal: error.refusal };
    throw error;
  }
}

export type OperationEditability =
  | { operation: string; verdict: 'writable' | 'unchecked' }
  | { operation: string; verdict: 'refused'; refusal: PlanExecutionRefusal };

/** Whether the source compiler can perform each operation on its own against the captured source. */
export function operationEditability(env: PlanKernelEnv, capture: PlanCapture, response: PlanResponse): OperationEditability[] {
  if (response.kind !== 'plan') return [];
  const unnamedSet = unnamedEdgeIdSet(env.runtime.parseDocument(capture.source), capture.graph.edges);
  const unnamed = unnamedRemovals(capture, response.operations, unnamedSet);
  return response.operations.map((op): OperationEditability => {
    const usesNew = operationRefs(op).some(ref => 'new' in ref);
    const id = !usesNew && op.op === 'node.remove' ? capture.entities.get((op.target as { existing: string }).existing)?.id : undefined;
    const dependents = id !== undefined && (Boolean(findNode(capture.graph.nodes, id)?.children?.length) ||
      capture.graph.edges.some(edge => edge.first.node === id || edge.second.node === id));
    if (usesNew || dependents) return { operation: op.id, verdict: 'unchecked' };
    const together = unnamed.some(removal => removal.op === op) ? unnamed.map(removal => removal.op) : [op];
    const result = executePlan(env, capture, { ...response, operations: together });
    if (result.ok) return { operation: op.id, verdict: 'writable' };
    return result.refusal.operation === op.id || together.length === 1
      ? { operation: op.id, verdict: 'refused', refusal: result.refusal } : { operation: op.id, verdict: 'unchecked' };
  });
}
