import type { GraphIR } from '@graph-ir/core';
import type { RulesetDefinition } from '../conformance028.js';
import { allGraphNodes028 } from '../graphNodes028.js';
import { installedCatalogSnapshot0221, resolveNotationNode028 } from '../notations/index.js';

const RETIRED_CHEN_SYMBOLS = new Set([
  'erd-relationship',
  'erd-attribute',
  'erd-isa',
  'erd-cardinality',
]);
const TABLE_SYMBOLS = new Set(['erd-entity', 'erd-weak-entity', 'erd-view']);
const CARDINALITY_MARKERS = new Set([
  'one',
  'zero-or-one',
  'one-or-many',
  'zero-or-many',
  'crow-foot',
]);

type ErdColumn = { name?: unknown; flags?: unknown };

function resolvedErdSymbols(graph: GraphIR): Map<string, string | undefined> {
  const catalog = installedCatalogSnapshot0221('erd');
  const map = new Map<string, string | undefined>();
  for (const node of allGraphNodes028(graph.nodes)) {
    map.set(node.id, resolveNotationNode028(node, 'erd', catalog).effectiveSymbolId);
  }
  return map;
}

/** Complete bounded U2 rule card for Edition 0.2.21 Crow's Foot ERD. */
export const erdRuleset0221: RulesetDefinition<GraphIR> = {
  id: 'coral-erd',
  profileId: 'erd',
  version: '0.2.21-bounded.1',
  scope: 'coral-bounded-profile',
  coverage: 'complete',
  obligations: [],
  rules: [
    {
      id: 'CORAL.ERD.CHEN_RETIRED',
      minimumLevel: 'strict',
      severity: 'error',
      provenance: { kind: 'coral', reference: 'catalog:erd@0.2.21:crow-foot-only' },
      evidenceScope: 'node',
      remediation: 'Replace retired Chen ERD symbols with Crow\'s Foot entity, weakEntity, view, or note elements.',
      check: (graph) => {
        const symbols = resolvedErdSymbols(graph);
        return [...symbols].flatMap(([id, sym]) =>
          sym && RETIRED_CHEN_SYMBOLS.has(sym)
            ? [{ message: `Retired Chen ERD symbol ${sym} on ${id} is not permitted in edition 0.2.21 strict mode`,
              subject: { kind: 'node' as const, id } }]
            : []);
      },
    },
    {
      id: 'CORAL.ERD.ENTITY.PRIMARY_KEY_REQUIRED',
      minimumLevel: 'strict',
      severity: 'error',
      provenance: { kind: 'coral', reference: 'catalog:erd@0.2.21:primary-key' },
      evidenceScope: 'node',
      remediation: 'Mark at least one column with [pk] on each entity table that declares columns.',
      check: (graph) => {
        const symbols = resolvedErdSymbols(graph);
        return allGraphNodes028(graph.nodes).flatMap((node) => {
          if (symbols.get(node.id) !== 'erd-entity') return [];
          const cols = node.properties?.erdColumns0214;
          if (!Array.isArray(cols) || cols.length === 0) return [];
          const hasPk = (cols as ErdColumn[]).some(
            (col) => Array.isArray(col.flags) && col.flags.includes('pk'),
          );
          return hasPk
            ? []
            : [{ message: `ERD entity ${node.id} declares columns without a primary key ([pk])`,
              subject: { kind: 'node' as const, id: node.id } }];
        });
      },
    },
    {
      id: 'CORAL.ERD.COLUMNS.UNIQUE_NAMES',
      minimumLevel: 'strict',
      severity: 'error',
      provenance: { kind: 'coral', reference: 'catalog:erd@0.2.21:unique-column-names' },
      evidenceScope: 'node',
      remediation: 'Give each column inside an entity, weakEntity, or view a unique case-insensitive name.',
      check: (graph) => {
        const symbols = resolvedErdSymbols(graph);
        return allGraphNodes028(graph.nodes).flatMap((node) => {
          const sym = symbols.get(node.id);
          if (!sym || !TABLE_SYMBOLS.has(sym)) return [];
          const cols = node.properties?.erdColumns0214;
          if (!Array.isArray(cols) || cols.length === 0) return [];
          const seen = new Set<string>();
          const duplicates = new Set<string>();
          for (const col of cols as ErdColumn[]) {
            if (typeof col.name !== 'string') continue;
            const key = col.name.toLowerCase();
            if (seen.has(key)) duplicates.add(col.name);
            else seen.add(key);
          }
          return [...duplicates].map((name) => ({
            message: `ERD element ${node.id} has duplicate column name "${name}"`,
            subject: { kind: 'node' as const, id: node.id },
          }));
        });
      },
    },
    {
      id: 'CORAL.ERD.RELATIONSHIP.CARDINALITY_REQUIRED',
      minimumLevel: 'strict',
      severity: 'error',
      provenance: { kind: 'coral', reference: 'catalog:erd@0.2.21:cardinality' },
      evidenceScope: 'edge',
      remediation: 'Declare Crow\'s Foot cardinality markers on both ends of each relationship between entities or views.',
      check: (graph) => {
        const symbols = resolvedErdSymbols(graph);
        return graph.edges.flatMap((edge) => {
          if (edge.type === 'annotation') return [];
          const srcSym = symbols.get(edge.source);
          const dstSym = symbols.get(edge.target);
          if (!srcSym || !dstSym || !TABLE_SYMBOLS.has(srcSym) || !TABLE_SYMBOLS.has(dstSym)) return [];
          const srcKind = edge.sourceEnd?.marker?.kind;
          const dstKind = edge.targetEnd?.marker?.kind;
          if (srcKind && CARDINALITY_MARKERS.has(srcKind) && dstKind && CARDINALITY_MARKERS.has(dstKind)) {
            return [];
          }
          return [{
            message: `ERD relationship ${edge.id} requires Crow's Foot cardinality markers on both endpoints`,
            subject: { kind: 'edge' as const, id: edge.id },
          }];
        });
      },
    },
  ],
};
