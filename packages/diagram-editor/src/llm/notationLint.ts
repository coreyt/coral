/**
 * Post-Generation Notation Linting
 *
 * Validates LLM-generated DSL against the active notation's rules:
 * - Node type validity (is the type in the notation's accepted set?)
 * - Structural validation (entry/exit points, connectivity)
 * - Edge connection rules (are edges between these types allowed?)
 */

import { getEditionConnectionRules0221, getEditionSymbols0221, getNotation } from '@coral-viz/render';
import { editionAdmits0214 } from '@coral-viz/language';
import { getValidTypesForNotation } from './notationRef';
import { advertisedSemanticTypeForSymbol, semanticTypeForSymbol, symbolForSemanticType } from '../notationSemantics';
import type { GraphNode, GraphEdge } from '../parsers';

const DEFAULT_EDITION = '0.2.17';

export interface LintResult {
  code: 'notation.node.unsupported-type' | 'notation.node.unsupported-symbol' | 'notation.edge.atypical';
  category: 'capability' | 'advice';
  severity: 'error' | 'warning';
  message: string;
  nodeId?: string;
  edgeId?: string;
  sourceId?: string;
  targetId?: string;
}

/**
 * Lint parsed DSL nodes and edges against the active notation.
 *
 * Returns an array of lint results. Errors reject the current candidate;
 * requesting another candidate remains an explicit user action. Warnings are
 * internal advice in 0.2.5 and do not block or reach product surfaces.
 */
export function lintAgainstNotation(
  nodes: GraphNode[],
  edges: GraphEdge[],
  notationId: string,
  edition = DEFAULT_EDITION,
): LintResult[] {
  const results: LintResult[] = [];

  const notation = getNotation(notationId);
  if (!notation) return results; // no notation = no lint

  const admittedSymbols = getEditionSymbols0221(notationId, edition);
  // 1. Node type validity
  const validTypes = getValidTypesForNotation(notationId, edition);
  for (const node of nodes) {
    if (!validTypes.has(node.type)) {
      results.push({
        code: 'notation.node.unsupported-type',
        category: 'capability',
        severity: 'error',
        message: `Node "${node.label}" uses type "${node.type}" which is not valid for ${notation.name}. Valid types: ${[...validTypes].slice(0, 10).join(', ')}`,
        nodeId: node.id,
      });
    }
    if (node.symbol !== undefined) {
      const admitted = admittedSymbols.includes(node.symbol);
      const expectedType = admitted
        ? semanticTypeForSymbol(node.symbol, notationId, edition)
        : undefined;
      const matchesSymbol = admitted && (
        symbolForSemanticType(node.type, notationId, edition) === node.symbol
        || expectedType === node.type
      );
      if (!matchesSymbol) {
        results.push({
          code: 'notation.node.unsupported-symbol',
          category: 'capability',
          severity: 'error',
          message: expectedType === undefined
            ? `Node "${node.label}" uses symbol "${node.symbol}" which is not available in ${notation.name}`
            : `Node "${node.label}" uses symbol "${node.symbol}" with type "${node.type}"; expected type "${expectedType}"`,
          nodeId: node.id,
        });
      }
    }
  }

  // 2. Full-graph U2 conformance is separate: this local LLM lint lacks a
  // pinned profile, saved level, and complete GraphIR context. Do not turn
  // catalog rules into a second notation authority here.

  // 3. Edge connection rule checks
  if (notation.connectionRules && notation.connectionRules.length > 0) {
    const nodeTypeMap = new Map<string, string>();
    for (const node of nodes) {
      nodeTypeMap.set(node.id, node.type);
    }

    // Build a lookup: for each DSL source type, what DSL target types are allowed?
    const allowedConnections = buildConnectionLookup(notationId, edition);

    for (const edge of edges) {
      const sourceType = nodeTypeMap.get(edge.source);
      const targetType = nodeTypeMap.get(edge.target);

      // Endpoint existence is a separate graph-integrity concern. This lint
      // function has no authority to silently repair or classify it.
      if (!sourceType || !targetType) continue;
      if (!allowedConnections) continue; // no rules for this notation

      const allowedTargets = allowedConnections.get(sourceType);
      if (allowedTargets && !allowedTargets.has(targetType)) {
        results.push({
          code: 'notation.edge.atypical',
          category: 'advice',
          severity: 'warning',
          message: `Edge ${edge.source} → ${edge.target}: connecting ${sourceType} to ${targetType} is not typical for ${notation.name}`,
          edgeId: edge.id,
          sourceId: edge.source,
          targetId: edge.target,
        });
      }
    }
  }

  return results;
}

/**
 * Build a lookup map from DSL source type → Set<allowed DSL target types>.
 * Returns null if the notation has no connection rules or no reverse mapping.
 */
export function buildConnectionLookup(notationId: string, edition = DEFAULT_EDITION): Map<string, Set<string>> | null {
  const rules = getEditionConnectionRules0221(notationId, edition);
  if (rules.length === 0) return null;

  // Build reverse mapping from symbol ID to DSL type
  const lookup = new Map<string, Set<string>>();

  for (const rule of rules) {
    const fromDsl = advertisedSemanticTypeForSymbol(rule.from, notationId, edition);
    if (!fromDsl) continue;

    const toTargets = rule.to
      .map((toSymbol) => advertisedSemanticTypeForSymbol(toSymbol, notationId, edition))
      .filter((toDsl): toDsl is string => Boolean(toDsl));
    if (toTargets.length === 0) continue;

    if (!lookup.has(fromDsl)) {
      lookup.set(fromDsl, new Set());
    }

    for (const toDsl of toTargets) {
      lookup.get(fromDsl)!.add(toDsl);
    }
  }

  // Crow's Foot ERD (0.2.14+) also accepts the `table` alias for `entity` and
  // allows symmetric `entity`/`weakEntity`/`table`/`view` → `note` annotations.
  if (notationId === 'erd' && editionAdmits0214(edition)) {
    const entityTargets = lookup.get('entity');
    if (entityTargets) {
      entityTargets.add('table');
      entityTargets.add('note');
      lookup.set('table', new Set(entityTargets));
    }
    for (const src of ['weakEntity', 'view']) {
      const targets = lookup.get(src);
      if (targets) {
        targets.add('table');
        targets.add('note');
      }
    }
    lookup.get('note')?.add('table');
  }

  return lookup.size > 0 ? lookup : null;
}
