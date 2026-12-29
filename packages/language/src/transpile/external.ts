/**
 * Clean-room deterministic editable Coral source transpilers (IMP-15):
 * - `transpileDotToCoral` (Graphviz DOT -> `@diagram block` / `flowchart` / `architecture`)
 * - `transpilePlantUmlToCoral` (PlantUML -> `@diagram architecture` / `uml-sequence` / `uml-class` / `uml-state` / `erd`)
 * - `transpileStructurizrToCoral` (Structurizr DSL -> `@diagram architecture`)
 *
 * Every emitted `.coral` document is Stage 4A self-verified through Coral's own
 * `parseDocument028` parser so callers never receive malformed Coral source.
 * Zero DOM, zero React, zero ELK, zero module-level side effects.
 */

import type {
  ClassifierCompartment,
  EndpointMarker,
  GraphEdge,
  GraphIR,
  GraphNode,
  InteractionFragment,
  InteractionNote,
} from '../types.js';
import type { ParseDiagnostic } from '../diagnostics.js';
import { parseDot } from '../formats/dot.js';
import { parsePlantUml } from '../formats/plantuml.js';
import { parseStructurizr } from '../formats/structurizr.js';
import { parseDocument028 } from '../parser/document028.js';
import { editionAdmits0221, type HeaderRuntime028 } from '../parser/header028.js';
import { HEADER_MANIFEST_028 } from '../parser/header-manifest028.js';
import { emitCoralSource } from './mermaid/emit.js';
import { allocateSanitizedId, createNullMap } from './mermaid/lower/ids.js';
import { recomputeTranspileLossSummary } from './mermaid/lossCategory.js';
import type {
  CoralClassAttributeIr,
  CoralClassOperationIr,
  CoralEdgeIr,
  CoralEnumLiteralIr,
  CoralErdColumnIr,
  CoralLayoutDirection,
  CoralMemberModifierIr,
  CoralNodeIr,
  CoralSequenceItemIr,
  CoralSequenceParticipantIr,
  CoralSourceIr,
  CoralStateBehaviorIr,
  CoralTargetEdition,
  CoralTargetNotation,
  TranspileDiagnostic,
  TranspileLossCategory,
  TranspileLossSummary,
  TranspileMode,
} from './mermaid/types.js';

export interface ExternalTranspileOptions {
  /** Default: `'best-effort'`. `'strict'` refuses on any warning or error. */
  mode?: TranspileMode;
  /** Target Coral edition. Default: `'0.2.21'`. */
  targetEdition?: '0.2.14' | '0.2.17' | '0.2.21' | '0.2.24';
  /** Target notation for DOT graphs (`'block'`, `'flowchart'`, or `'architecture'`). Default: `'block'`. */
  dotTargetNotation?: 'block' | 'flowchart' | 'architecture';
}

export interface ExternalTranspileResult {
  /** True iff `.coral` text was emitted, passed Stage 4A verification, and satisfied `mode`. */
  ok: boolean;
  /** Detected source format (`'dot'`, `'plantuml'`, or `'structurizr'`). */
  sourceFormat: 'dot' | 'plantuml' | 'structurizr';
  /** Emitted Coral `@diagram` notation, or null if refused. */
  targetNotation: CoralTargetNotation | null;
  /** Emitted Coral `@coralVersion` edition, or null if refused. */
  targetEdition: CoralTargetEdition | null;
  /** Present iff `ok === true`. */
  coral?: string;
  /** Mapping from canonical qualified Coral IDs to original source IDs. */
  idMap: Readonly<Record<string, string>>;
  /** Diagnostics with semantic/layout/cosmetic loss categories. */
  diagnostics: readonly TranspileDiagnostic[];
  /** Categorized conversion-loss summary. */
  lossSummary: TranspileLossSummary;
}

function buildHeaderRuntime(): HeaderRuntime028 {
  const trustedDigests: Record<string, string> = Object.create(null);
  for (const edition of Object.values(HEADER_MANIFEST_028)) {
    for (const def of Object.values(edition)) {
      for (const catalog of def.catalogs) {
        trustedDigests[`${catalog.id}@${catalog.version}`] = catalog.digest;
      }
    }
  }
  return { manifest: HEADER_MANIFEST_028, currentVersion: '0.2.21', trustedDigests };
}

function verifyStage4A(coral: string): { ok: boolean; errorMessage?: string } {
  const doc = parseDocument028(coral, buildHeaderRuntime());
  const errors = [
    ...doc.header.diagnostics,
    ...doc.syntax.diagnostics.filter((d) => d.severity === 'error'),
  ];
  if (errors.length > 0) {
    return {
      ok: false,
      errorMessage: `Stage 4A self-verification failed: ${errors.map((e) => `${e.code}: ${e.message}`).join('; ')}`,
    };
  }
  return { ok: true };
}

function classifyExternalDiagnostic(code: string): TranspileLossCategory {
  if (/(?:style|color|colour|skinparam|theme|legend|styling|font|shape\.unmapped|html\.style)/i.test(code)) {
    return 'cosmetic';
  }
  if (/(?:direction|layout|scale|together|align|region|hidden|rankdir|port)/i.test(code)) {
    return 'layout';
  }
  return 'semantic';
}

function convertParseDiagnostics(diags: readonly ParseDiagnostic[]): TranspileDiagnostic[] {
  return diags.map((d) => ({
    severity: d.severity,
    code: d.code,
    message: d.message,
    lossCategory: classifyExternalDiagnostic(d.code),
    ...(d.source ? { source: d.source } : {}),
  }));
}

function sanitizeLabelText(raw: string | undefined): string | undefined {
  if (raw === undefined) return undefined;
  const cleaned = raw.replace(/[\r\n\u2028\u2029]+/g, ' ').replace(/\s+/g, ' ').trim();
  return cleaned || undefined;
}

function sanitizeIdentifier(raw: string, fallback: string): string {
  const cleaned = raw.replace(/[^A-Za-z0-9_]/g, '_').replace(/^_+/, '');
  if (!cleaned) return fallback;
  return /^[0-9]/.test(cleaned) ? `${fallback}_${cleaned}` : cleaned;
}

function finishExternal(params: {
  sourceFormat: 'dot' | 'plantuml' | 'structurizr';
  ir?: CoralSourceIr;
  idMap: Record<string, string>;
  diagnostics: TranspileDiagnostic[];
  mode: TranspileMode;
}): ExternalTranspileResult {
  const { sourceFormat, ir, idMap, diagnostics, mode } = params;

  if (!ir || diagnostics.some((d) => d.severity === 'error')) {
    const frozen = Object.freeze([...diagnostics]);
    return {
      ok: false,
      sourceFormat,
      targetNotation: ir?.notation ?? null,
      targetEdition: ir?.edition ?? null,
      idMap: Object.freeze(idMap),
      diagnostics: frozen,
      lossSummary: recomputeTranspileLossSummary(frozen),
    };
  }

  const coral = emitCoralSource(ir);
  const check = verifyStage4A(coral);
  if (!check.ok) {
    diagnostics.push({
      severity: 'error',
      code: 'coral.transpile.self-check.failed',
      message: check.errorMessage!,
      lossCategory: 'semantic',
    });
    const frozen = Object.freeze([...diagnostics]);
    return {
      ok: false,
      sourceFormat,
      targetNotation: ir.notation,
      targetEdition: ir.edition,
      idMap: Object.freeze(idMap),
      diagnostics: frozen,
      lossSummary: recomputeTranspileLossSummary(frozen),
    };
  }

  if (mode === 'strict' && diagnostics.some((d) => d.severity === 'warning' || d.severity === 'error')) {
    diagnostics.push({
      severity: 'error',
      code: 'coral.transpile.strict.refused',
      message: 'Strict mode refused conversion because one or more warnings were reported.',
      lossCategory: 'semantic',
    });
    const frozen = Object.freeze([...diagnostics]);
    return {
      ok: false,
      sourceFormat,
      targetNotation: ir.notation,
      targetEdition: ir.edition,
      idMap: Object.freeze(idMap),
      diagnostics: frozen,
      lossSummary: recomputeTranspileLossSummary(frozen),
    };
  }

  const frozen = Object.freeze([...diagnostics]);
  return {
    ok: true,
    sourceFormat,
    targetNotation: ir.notation,
    targetEdition: ir.edition,
    coral,
    idMap: Object.freeze(idMap),
    diagnostics: frozen,
    lossSummary: recomputeTranspileLossSummary(frozen),
  };
}

function mapDirection(dir: string | undefined): CoralLayoutDirection | undefined {
  switch (dir) {
    case 'DOWN':
    case 'UP':
    case 'RIGHT':
    case 'LEFT':
      return dir;
    default:
      return undefined;
  }
}

// ---------------------------------------------------------------------------
// Generic hierarchical node/edge lowering helpers
// ---------------------------------------------------------------------------

function mapArchNodeKind(node: GraphNode): string {
  const c4 = typeof node.properties?.c4Kind === 'string' ? node.properties.c4Kind.toLowerCase() : '';
  const st = typeof node.properties?.structurizrKind === 'string' ? node.properties.structurizrKind.toLowerCase() : '';
  if (node.type === 'group' || (node.children && node.children.length > 0)) {
    if (c4 === 'system_boundary' || st === 'softwaresystem') return 'systemBoundary';
    if (c4 === 'container_boundary' || st === 'container') return 'containerBoundary';
    if (c4.includes('boundary') || c4.includes('deployment') || st.includes('deployment') || st === 'enterprise') {
      return 'boundary';
    }
    return 'group';
  }
  if (c4 === 'system' || st === 'softwaresystem') return 'system';
  if (c4 === 'system_ext') return 'externalSystem';
  switch (node.type) {
    case 'actor': return 'actor';
    case 'database': return 'database';
    case 'queue': return 'queue';
    case 'external_api': return 'externalApi';
    case 'module': return 'component';
    default: return 'service';
  }
}

function mapDotNodeKind(node: GraphNode, notation: 'block' | 'flowchart' | 'architecture'): string {
  if (node.type === 'group' || (node.children && node.children.length > 0)) return 'group';
  const dotShape = typeof node.properties?.dotShape === 'string' ? node.properties.dotShape.toLowerCase() : '';
  if (notation === 'architecture') return mapArchNodeKind(node);
  if (notation === 'flowchart') {
    if (dotShape === 'diamond' || dotShape === 'mdiamond') return 'decision';
    if (dotShape === 'ellipse' || dotShape === 'circle' || dotShape === 'doublecircle' || dotShape === 'oval') return 'terminal';
    if (dotShape === 'parallelogram') return 'io';
    if (dotShape === 'note') return 'document';
    return 'process';
  }
  // notation === 'block'
  if (dotShape === 'diamond' || dotShape === 'mdiamond') return 'diamond';
  if (dotShape === 'circle' || dotShape === 'doublecircle' || dotShape === 'point') return 'circle';
  if (dotShape === 'ellipse' || dotShape === 'oval') return 'oval';
  if (dotShape === 'cylinder' || dotShape === 'mcylinder' || node.type === 'database') return 'cylinder';
  if (dotShape === 'note' || dotShape === 'folder' || dotShape === 'tab') return 'note';
  if (dotShape === 'triangle' || dotShape === 'invtriangle') return 'triangle';
  if (dotShape === 'mrecord' || dotShape === 'stadium') return 'pill';
  return 'box';
}

function lowerArchitectureGraph(
  graph: GraphIR,
  edition: CoralTargetEdition,
  diagnostics: TranspileDiagnostic[],
): { ir: CoralSourceIr; idMap: Record<string, string> } {
  const idMap = createNullMap<string>();
  const origToQualified = createNullMap<string>();
  const rootTaken = new Set<string>();

  const lowerNode = (node: GraphNode, scopeTaken: Set<string>, prefix: string): CoralNodeIr => {
    const localId = allocateSanitizedId(node.id, scopeTaken, diagnostics).coralId;
    const qualifiedId = prefix ? `${prefix}.${localId}` : localId;
    idMap[qualifiedId] = node.id;
    origToQualified[node.id] = qualifiedId;

    const kind = mapArchNodeKind(node);
    const label = sanitizeLabelText(node.label) ?? node.id;
    const tech = typeof node.properties?.technology === 'string' ? sanitizeLabelText(node.properties.technology) : undefined;
    const desc = sanitizeLabelText(node.description);
    const isContainer = kind === 'group' || kind === 'boundary' || kind === 'systemBoundary' || kind === 'containerBoundary';

    const childTaken = new Set<string>();
    const children = isContainer
      ? (node.children ?? []).map((ch) => lowerNode(ch, childTaken, qualifiedId))
      : undefined;

    return {
      id: localId,
      kind,
      label,
      ...(tech ? { technology: tech } : {}),
      ...(desc ? { description: desc } : {}),
      ...(children ? { children } : {}),
    };
  };

  const coralNodes = graph.nodes.map((n) => lowerNode(n, rootTaken, ''));
  const coralEdges: CoralEdgeIr[] = [];

  for (const edge of graph.edges) {
    const source = origToQualified[edge.source];
    const target = origToQualified[edge.target];
    if (!source || !target) continue;
    const isBidi =
      edge.type === 'bidirectional' ||
      (edge.sourceEnd?.navigability === 'navigable' && edge.targetEnd?.navigability === 'navigable');
    const isDashed = edge.style?.lineStyle === 'dashed' || edge.style?.lineStyle === 'dotted';
    const isUndirected = edge.targetEnd?.marker?.kind === 'none' && !isBidi;
    const operator = isBidi ? '<->' : isUndirected ? (isDashed ? '-.-' : '--') : isDashed ? '-.->' : '->';
    const tech = typeof edge.properties?.technology === 'string' ? sanitizeLabelText(edge.properties.technology) : undefined;
    const label = sanitizeLabelText(edge.label);

    coralEdges.push({
      source,
      target,
      operator,
      ...(isBidi ? { relation: 'bidirectional' } : edge.type === 'async' ? { relation: 'async' } : {}),
      ...(tech ? { technology: tech } : {}),
      ...(label ? { label } : {}),
    });
  }

  return {
    ir: {
      notation: 'architecture',
      edition,
      ...(mapDirection(graph.layoutOptions?.direction) ? { direction: mapDirection(graph.layoutOptions?.direction) } : {}),
      nodes: coralNodes,
      edges: coralEdges,
    },
    idMap,
  };
}

function lowerStateGraph(
  graph: GraphIR,
  edition: CoralTargetEdition,
  diagnostics: TranspileDiagnostic[],
): { ir: CoralSourceIr; idMap: Record<string, string> } {
  const idMap = createNullMap<string>();
  const origToQualified = createNullMap<string>();
  const rootTaken = new Set<string>();

  const validStateKinds = new Set([
    'initial', 'final', 'state', 'choice', 'fork', 'join', 'composite',
    'history', 'deepHistory', 'entryPoint', 'exitPoint', 'terminate',
  ]);

  const lowerNode = (node: GraphNode, scopeTaken: Set<string>, prefix: string): CoralNodeIr => {
    const localId = allocateSanitizedId(node.id, scopeTaken, diagnostics).coralId;
    const qualifiedId = prefix ? `${prefix}.${localId}` : localId;
    idMap[qualifiedId] = node.id;
    origToQualified[node.id] = qualifiedId;

    const isComposite = node.type === 'composite' || (node.children && node.children.length > 0);
    let kind = isComposite ? 'composite' : (validStateKinds.has(node.type) ? node.type : 'state');
    if (!editionAdmits0221(edition) && (kind === 'history' || kind === 'deepHistory' || kind === 'entryPoint' || kind === 'exitPoint' || kind === 'terminate')) {
      kind = 'state';
    }

    const behaviors: CoralStateBehaviorIr[] = [];
    if (editionAdmits0221(edition) && Array.isArray(node.properties?.stateBehaviors0221)) {
      for (const b of node.properties.stateBehaviors0221 as Array<{ kind?: string; text?: string }>) {
        if ((b.kind === 'entry' || b.kind === 'do' || b.kind === 'exit') && b.text?.trim()) {
          behaviors.push({ kind: b.kind, text: sanitizeLabelText(b.text) ?? b.text.trim() });
        }
      }
    }

    const childTaken = new Set<string>();
    const children = isComposite
      ? (node.children ?? []).map((ch) => lowerNode(ch, childTaken, qualifiedId))
      : undefined;

    const label = kind === 'initial' || kind === 'final' ? undefined : sanitizeLabelText(node.label);

    return {
      id: localId,
      kind,
      ...(label && label !== localId ? { label } : {}),
      ...(behaviors.length > 0 ? { behaviors } : {}),
      ...(children ? { children } : {}),
    };
  };

  const coralNodes = graph.nodes.map((n) => lowerNode(n, rootTaken, ''));
  const coralEdges: CoralEdgeIr[] = [];

  for (const edge of graph.edges) {
    const source = origToQualified[edge.source];
    const target = origToQualified[edge.target];
    if (!source || !target) continue;
    const label = sanitizeLabelText(edge.label);
    coralEdges.push({
      source,
      target,
      operator: '->',
      ...(label ? { label } : {}),
    });
  }

  return {
    ir: {
      notation: 'uml-state',
      edition,
      ...(mapDirection(graph.layoutOptions?.direction) ? { direction: mapDirection(graph.layoutOptions?.direction) } : {}),
      nodes: coralNodes,
      edges: coralEdges,
    },
    idMap,
  };
}

function mapErdMarkerLeft(kind: EndpointMarker['kind'] | undefined): string {
  switch (kind) {
    case 'zero-or-one': return '|o';
    case 'one-or-many': return '}|';
    case 'zero-or-many':
    case 'crow-foot': return '}o';
    default: return '||';
  }
}

function mapErdMarkerRight(kind: EndpointMarker['kind'] | undefined): string {
  switch (kind) {
    case 'zero-or-one': return 'o|';
    case 'one-or-many': return '|{';
    case 'zero-or-many':
    case 'crow-foot': return 'o{';
    default: return '||';
  }
}

function lowerErdGraph(
  graph: GraphIR,
  edition: CoralTargetEdition,
  diagnostics: TranspileDiagnostic[],
): { ir: CoralSourceIr; idMap: Record<string, string> } {
  const idMap = createNullMap<string>();
  const origToQualified = createNullMap<string>();
  const rootTaken = new Set<string>();
  const coralNodes: CoralNodeIr[] = [];

  const flattenEntity = (node: GraphNode) => {
    if (node.type === 'group' && node.children) {
      for (const ch of node.children) flattenEntity(ch);
      return;
    }
    const localId = allocateSanitizedId(node.id, rootTaken, diagnostics).coralId;
    idMap[localId] = node.id;
    origToQualified[node.id] = localId;

    const rawAttrs = Array.isArray(node.properties?.attributes)
      ? (node.properties.attributes as Array<{ name?: string; type?: string; primaryKey?: boolean; foreignKey?: boolean; uniqueKey?: boolean }>)
      : [];
    const colTaken = new Set<string>();
    const columns: CoralErdColumnIr[] = [];
    for (const a of rawAttrs) {
      if (!a.name) continue;
      const colName = allocateSanitizedId(a.name, colTaken, diagnostics).coralId;
      const colType = sanitizeIdentifier(a.type ?? 'string', 'text');
      const flags: string[] = [];
      if (a.primaryKey) flags.push('pk');
      if (a.foreignKey) flags.push('fk');
      if (a.uniqueKey) flags.push('uk');
      columns.push({ name: colName, type: colType, flags });
    }

    const kind = node.properties?.weak ? 'weakEntity' : 'entity';
    const label = sanitizeLabelText(node.label);
    coralNodes.push({
      id: localId,
      kind,
      ...(label && label !== localId ? { label } : {}),
      ...(columns.length > 0 ? { columns } : {}),
    });
  };

  for (const n of graph.nodes) flattenEntity(n);

  const coralEdges: CoralEdgeIr[] = [];
  for (const edge of graph.edges) {
    const source = origToQualified[edge.source];
    const target = origToQualified[edge.target];
    if (!source || !target) continue;
    const left = mapErdMarkerLeft(edge.sourceEnd?.marker?.kind);
    const right = mapErdMarkerRight(edge.targetEnd?.marker?.kind);
    const shaft = edge.style?.lineStyle === 'dashed' || edge.type === 'nonIdentifying' ? '..' : '--';
    const label = sanitizeLabelText(edge.label);
    coralEdges.push({
      source,
      target,
      operator: `${left}${shaft}${right}`,
      ...(label ? { label } : {}),
    });
  }

  return {
    ir: {
      notation: 'erd',
      edition,
      ...(mapDirection(graph.layoutOptions?.direction) ? { direction: mapDirection(graph.layoutOptions?.direction) } : {}),
      nodes: coralNodes,
      edges: coralEdges,
    },
    idMap,
  };
}

function mapVisibility(vis: string | undefined): '+' | '-' | '#' | '~' {
  switch (vis) {
    case 'private': return '-';
    case 'protected': return '#';
    case 'package': return '~';
    default: return '+';
  }
}

function lowerClassGraph(
  graph: GraphIR,
  edition: CoralTargetEdition,
  diagnostics: TranspileDiagnostic[],
): { ir: CoralSourceIr; idMap: Record<string, string> } {
  const idMap = createNullMap<string>();
  const origToQualified = createNullMap<string>();
  const rootTaken = new Set<string>();

  const lowerNode = (node: GraphNode, scopeTaken: Set<string>, prefix: string): CoralNodeIr => {
    const localId = allocateSanitizedId(node.id, scopeTaken, diagnostics).coralId;
    const qualifiedId = prefix ? `${prefix}.${localId}` : localId;
    idMap[qualifiedId] = node.id;
    origToQualified[node.id] = qualifiedId;

    if (node.type === 'group' || (node.children && node.children.length > 0)) {
      const childTaken = new Set<string>();
      return {
        id: localId,
        kind: 'group',
        label: sanitizeLabelText(node.label) ?? node.id,
        children: (node.children ?? []).map((ch) => lowerNode(ch, childTaken, qualifiedId)),
      };
    }

    const cls = node.classifier;
    const kind = cls?.kind === 'interface' ? 'interface' : cls?.kind === 'enum' ? 'enum' : 'class';
    const classifierModifiers: Array<'abstract' | 'static'> = [];
    if (cls?.modifiers?.includes('abstract') && kind === 'class') classifierModifiers.push('abstract');

    const attributes: CoralClassAttributeIr[] = [];
    const operations: CoralClassOperationIr[] = [];
    const literals: CoralEnumLiteralIr[] = [];

    for (const comp of (cls?.compartments ?? []) as ClassifierCompartment[]) {
      if (comp.kind === 'attributes' && 'items' in comp) {
        const attrTaken = new Set<string>();
        for (const a of comp.items) {
          const name = allocateSanitizedId(a.name, attrTaken, diagnostics).coralId;
          const mods = (a.modifiers ?? []).filter(
            (m): m is CoralMemberModifierIr => m === 'abstract' || m === 'static' || m === 'readonly' || m === 'derived',
          );
          attributes.push({
            visibility: mapVisibility(a.visibility),
            name,
            ...(a.type ? { type: sanitizeIdentifier(a.type, 'Any') } : {}),
            ...(mods.length > 0 && editionAdmits0221(edition) ? { modifiers: mods } : {}),
          });
        }
      } else if (comp.kind === 'operations' && 'items' in comp) {
        const opTaken = new Set<string>();
        for (const op of comp.items) {
          const name = allocateSanitizedId(op.name, opTaken, diagnostics).coralId;
          const mods = (op.modifiers ?? []).filter(
            (m): m is CoralMemberModifierIr => m === 'abstract' || m === 'static',
          );
          const paramTaken = new Set<string>();
          const parameters = (op.parameters ?? []).map((p) => ({
            name: allocateSanitizedId(p.name, paramTaken, diagnostics).coralId,
            ...(p.type ? { type: sanitizeIdentifier(p.type, 'Any') } : {}),
          }));
          operations.push({
            visibility: mapVisibility(op.visibility),
            name,
            parameters,
            ...(op.returnType ? { returnType: sanitizeIdentifier(op.returnType, 'void') } : {}),
            ...(mods.length > 0 && editionAdmits0221(edition) ? { modifiers: mods } : {}),
          });
        }
      } else if (comp.kind === 'literals' && 'items' in comp && editionAdmits0221(edition)) {
        const litTaken = new Set<string>();
        for (const lit of comp.items) {
          literals.push({ name: allocateSanitizedId(lit.name, litTaken, diagnostics).coralId });
        }
      }
    }

    const label = sanitizeLabelText(node.label);
    return {
      id: localId,
      kind,
      ...(label && label !== localId ? { label } : {}),
      ...(classifierModifiers.length > 0 && editionAdmits0221(edition) ? { classifierModifiers } : {}),
      ...(attributes.length > 0 ? { attributes } : {}),
      ...(operations.length > 0 ? { operations } : {}),
      ...(literals.length > 0 ? { literals } : {}),
    };
  };

  const coralNodes = graph.nodes.map((n) => lowerNode(n, rootTaken, ''));
  const coralEdges: CoralEdgeIr[] = [];

  for (const edge of graph.edges) {
    const source = origToQualified[edge.source];
    const target = origToQualified[edge.target];
    if (!source || !target) continue;

    const dashed = edge.style?.lineStyle === 'dashed';
    const srcM = edge.sourceEnd?.marker;
    const tgtM = edge.targetEnd?.marker;
    let operator = '->';
    let relation: string | undefined;

    if (tgtM?.kind === 'triangle') {
      operator = dashed ? '..|>' : '--|>';
      relation = dashed ? 'realization' : 'generalization';
    } else if (srcM?.kind === 'diamond') {
      operator = '--';
      relation = srcM.fill === 'filled' ? 'composition' : 'aggregation';
    } else if (dashed) {
      operator = '-.->';
      relation = 'dependency';
    } else if (tgtM?.kind === 'arrow') {
      operator = '->';
      relation = 'association';
    } else {
      operator = '--';
      relation = 'association';
    }

    const label = sanitizeLabelText(edge.label);
    coralEdges.push({
      source,
      target,
      operator,
      ...(relation ? { relation } : {}),
      ...(srcM?.kind === 'diamond' ? { firstEnd: srcM.fill === 'filled' ? 'filledDiamond' : 'diamond' } : {}),
      ...(label ? { label } : {}),
    });
  }

  return {
    ir: {
      notation: 'uml-class',
      edition,
      ...(mapDirection(graph.layoutOptions?.direction) ? { direction: mapDirection(graph.layoutOptions?.direction) } : {}),
      nodes: coralNodes,
      edges: coralEdges,
    },
    idMap,
  };
}

function lowerSequenceGraph(
  graph: GraphIR,
  edition: CoralTargetEdition,
  diagnostics: TranspileDiagnostic[],
): { ir: CoralSourceIr; idMap: Record<string, string> } {
  const idMap = createNullMap<string>();
  const origToLocal = createNullMap<string>();
  const taken = new Set<string>();
  const participants: CoralSequenceParticipantIr[] = [];

  for (const node of graph.nodes) {
    const id = allocateSanitizedId(node.id, taken, diagnostics).coralId;
    idMap[id] = node.id;
    origToLocal[node.id] = id;
    const label = sanitizeLabelText(node.label);
    participants.push({
      id,
      kind: node.type === 'actor' ? 'actor' : 'participant',
      ...(label && label !== id ? { label } : {}),
    });
  }

  const items: CoralSequenceItemIr[] = [];
  const lostFound = Array.isArray(graph.metadata?.custom?.lostFoundMessages)
    ? (graph.metadata.custom.lostFoundMessages as Array<{
        kind: 'lost' | 'found';
        participant: string;
        label?: string;
        afterMessageCount: number;
      }>)
    : [];

  let msgCounter = 0;
  const emitLostFoundAt = (count: number) => {
    if (!editionAdmits0221(edition)) return;
    for (const lf of lostFound) {
      if (lf.afterMessageCount !== count) continue;
      const pId = origToLocal[lf.participant];
      if (!pId) continue;
      const label = sanitizeLabelText(lf.label);
      items.push({
        kind: 'message',
        id: `m${++msgCounter}`,
        source: lf.kind === 'found' ? '*' : pId,
        target: lf.kind === 'lost' ? '*' : pId,
        operator: '->',
        ...(label ? { label } : {}),
      });
    }
  };

  emitLostFoundAt(0);

  const edgeToItem = (edge: GraphEdge): CoralSequenceItemIr | null => {
    const src = origToLocal[edge.source];
    const dst = origToLocal[edge.target];
    if (!src || !dst) return null;
    const operator = edge.type === 'return' ? '-.->' : edge.type === 'async' ? '->' : '-#>';
    const label = sanitizeLabelText(edge.label);
    return {
      kind: 'message',
      id: `m${++msgCounter}`,
      source: src,
      target: dst,
      operator,
      ...(label ? { label } : {}),
    };
  };

  // Map message IDs belonging to top-level fragments so we preserve fragment grouping
  const fragments: InteractionFragment[] = graph.interaction?.fragments ?? [];
  const fragByFirstMsg = new Map<string, InteractionFragment>();
  const fragMsgIds = new Set<string>();
  for (const f of fragments) {
    let first: string | undefined;
    for (const op of f.operands) {
      for (const mid of op.messageIds) {
        if (!first) first = mid;
        fragMsgIds.add(mid);
      }
    }
    if (first) fragByFirstMsg.set(first, f);
  }

  const edgeById = new Map(graph.edges.map((e) => [e.id, e]));
  const emittedFrags = new Set<InteractionFragment>();

  for (let idx = 0; idx < graph.edges.length; idx++) {
    const edge = graph.edges[idx]!;
    const frag = fragByFirstMsg.get(edge.id);
    if (frag && !emittedFrags.has(frag)) {
      emittedFrags.add(frag);
      const validKind: 'alt' | 'opt' | 'loop' | 'par' | 'critical' | 'break' =
        frag.kind === 'alt' || frag.kind === 'opt' || frag.kind === 'loop' || frag.kind === 'par' || frag.kind === 'critical' || frag.kind === 'break'
          ? frag.kind
          : 'opt';
      const operands = frag.operands.map((op) => ({
        ...(sanitizeLabelText(op.guard?.text) ? { guard: sanitizeLabelText(op.guard?.text) } : {}),
        items: op.messageIds
          .map((mid) => edgeById.get(mid))
          .filter((e): e is GraphEdge => Boolean(e))
          .map(edgeToItem)
          .filter((it): it is CoralSequenceItemIr => it !== null),
      }));
      if (operands.some((op) => op.items.length > 0)) {
        items.push({ kind: 'fragment', fragmentKind: validKind, operands });
      }
    } else if (!fragMsgIds.has(edge.id)) {
      const it = edgeToItem(edge);
      if (it) items.push(it);
    }
    emitLostFoundAt(idx + 1);
  }

  // Emit interaction notes
  const notes: InteractionNote[] = graph.interaction?.notes ?? [];
  for (const note of notes) {
    const targets = (note.participantIds ?? [])
      .map((pid) => origToLocal[pid])
      .filter((id): id is string => Boolean(id));
    const text = sanitizeLabelText(note.text);
    if (targets.length > 0 && text) {
      items.push({ kind: 'note', text, targets });
    }
  }

  return {
    ir: {
      notation: 'uml-sequence',
      edition,
      sequence: { participants, groups: [], items },
    },
    idMap,
  };
}

// ============================================================================
// Public Transpiler Entry Points (IMP-15)
// ============================================================================

/**
 * Deterministically transpile Graphviz DOT into Stage 4A self-verified editable `.coral` source.
 */
export function transpileDotToCoral(
  source: string,
  options: ExternalTranspileOptions = {},
): ExternalTranspileResult {
  const mode = options.mode ?? 'best-effort';
  const edition: CoralTargetEdition = options.targetEdition ?? '0.2.21';
  const notation = options.dotTargetNotation ?? 'block';
  const parsed = parseDot(source);
  const diagnostics = convertParseDiagnostics(parsed.diagnostics);
  const idMap = createNullMap<string>();

  if (!parsed.success || !parsed.graph) {
    return finishExternal({ sourceFormat: 'dot', idMap, diagnostics, mode });
  }

  const origToQualified = createNullMap<string>();
  const rootTaken = new Set<string>();

  const lowerNode = (node: GraphNode, scopeTaken: Set<string>, prefix: string): CoralNodeIr => {
    const localId = allocateSanitizedId(node.id, scopeTaken, diagnostics).coralId;
    const qualifiedId = prefix ? `${prefix}.${localId}` : localId;
    idMap[qualifiedId] = node.id;
    origToQualified[node.id] = qualifiedId;

    const kind = mapDotNodeKind(node, notation);
    const label = sanitizeLabelText(node.label) ?? node.id;
    const childTaken = new Set<string>();
    const children =
      kind === 'group'
        ? (node.children ?? []).map((ch) => lowerNode(ch, childTaken, qualifiedId))
        : undefined;

    return {
      id: localId,
      kind,
      label,
      ...(children ? { children } : {}),
    };
  };

  const coralNodes = parsed.graph.nodes.map((n) => lowerNode(n, rootTaken, ''));
  const coralEdges: CoralEdgeIr[] = [];

  for (const edge of parsed.graph.edges) {
    const sourceId = origToQualified[edge.source];
    const targetId = origToQualified[edge.target];
    if (!sourceId || !targetId) continue;
    const dashed = edge.style?.lineStyle === 'dashed' || edge.style?.lineStyle === 'dotted';
    const undirected = edge.targetEnd?.marker?.kind === 'none';
    const operator = undirected ? (dashed ? '-.-' : '--') : dashed ? '-.->' : '->';
    const label = sanitizeLabelText(edge.label);
    coralEdges.push({
      source: sourceId,
      target: targetId,
      operator,
      ...(label ? { label } : {}),
    });
  }

  const ir: CoralSourceIr = {
    notation,
    edition,
    ...(mapDirection(parsed.graph.layoutOptions?.direction)
      ? { direction: mapDirection(parsed.graph.layoutOptions?.direction) }
      : {}),
    nodes: coralNodes,
    edges: coralEdges,
  };

  return finishExternal({ sourceFormat: 'dot', ir, idMap, diagnostics, mode });
}

/**
 * Deterministically transpile supported PlantUML diagrams (C4-PlantUML,
 * component/deployment, sequence, class, state, ER) into Stage 4A self-verified
 * editable `.coral` source.
 */
export function transpilePlantUmlToCoral(
  source: string,
  options: ExternalTranspileOptions = {},
): ExternalTranspileResult {
  const mode = options.mode ?? 'best-effort';
  const edition: CoralTargetEdition = options.targetEdition ?? '0.2.21';
  const parsed = parsePlantUml(source);
  const diagnostics = convertParseDiagnostics(parsed.diagnostics);

  if (!parsed.success || !parsed.graph) {
    return finishExternal({ sourceFormat: 'plantuml', idMap: createNullMap<string>(), diagnostics, mode });
  }

  const graph = parsed.graph;
  const notation = graph.metadata?.notation;
  let lowered: { ir: CoralSourceIr; idMap: Record<string, string> };

  switch (notation) {
    case 'uml-sequence':
      lowered = lowerSequenceGraph(graph, edition, diagnostics);
      break;
    case 'uml-class':
      lowered = lowerClassGraph(graph, edition, diagnostics);
      break;
    case 'uml-state':
      lowered = lowerStateGraph(graph, edition, diagnostics);
      break;
    case 'erd':
      lowered = lowerErdGraph(graph, edition, diagnostics);
      break;
    default:
      lowered = lowerArchitectureGraph(graph, edition, diagnostics);
      break;
  }

  return finishExternal({
    sourceFormat: 'plantuml',
    ir: lowered.ir,
    idMap: lowered.idMap,
    diagnostics,
    mode,
  });
}

/**
 * Deterministically transpile Structurizr DSL workspaces into Stage 4A
 * self-verified editable Coral `@diagram architecture` source.
 */
export function transpileStructurizrToCoral(
  source: string,
  options: ExternalTranspileOptions = {},
): ExternalTranspileResult {
  const mode = options.mode ?? 'best-effort';
  const edition: CoralTargetEdition = options.targetEdition ?? '0.2.21';
  const parsed = parseStructurizr(source);
  const diagnostics = convertParseDiagnostics(parsed.diagnostics);

  if (!parsed.success || !parsed.graph) {
    return finishExternal({ sourceFormat: 'structurizr', idMap: createNullMap<string>(), diagnostics, mode });
  }

  const lowered = lowerArchitectureGraph(parsed.graph, edition, diagnostics);
  return finishExternal({
    sourceFormat: 'structurizr',
    ir: lowered.ir,
    idMap: lowered.idMap,
    diagnostics,
    mode,
  });
}
