import type { GraphEdge, GraphIR } from '@graph-ir/core';
import type { RuleDefinition } from '../conformance028.js';
import { allGraphNodes028 } from '../graphNodes028.js';
import { installedCatalogSnapshot0221, resolveNotationNode028 } from '../notations/index.js';
import type { SourceEdgeDirection028 } from '../sourceDirection028.js';
import type { NotationDefinition, ValidationRule } from '../types.js';

type SourceDirections028 = ReadonlyMap<string, SourceEdgeDirection028>;

function reverseFlow(edge: GraphEdge, sourceDirections?: SourceDirections028): boolean {
  const authored = sourceDirections?.get(edge.id);
  if (authored !== undefined) return authored === 'second-to-first';
  const farEnd = edge.targetEnd?.marker?.kind;
  return edge.sourceEnd?.marker?.kind === 'arrow' && (farEnd === undefined || farEnd === 'none');
}

function directedEndpoints(
  edge: GraphEdge,
  sourceDirections?: SourceDirections028,
): { from: string; to: string } {
  return reverseFlow(edge, sourceDirections)
    ? { from: edge.target, to: edge.source }
    : { from: edge.source, to: edge.target };
}

function ruleTargetSymbols(rule: ValidationRule): Set<string> | undefined {
  const list = [
    ...(rule.symbol ? [rule.symbol] : []),
    ...(rule.symbols ?? []),
  ];
  return list.length ? new Set(list) : undefined;
}

/** Compile a notation's catalog `validation.rules` into Edition 0.2.21 strict U2 rules. */
export function compileNotationValidationRules0221(
  notation: NotationDefinition,
  sourceDirections?: SourceDirections028,
): RuleDefinition<GraphIR>[] {
  // ERD replaces the 2 Chen-only rules in erd.ts with erdRuleset0221.
  if (notation.id === 'erd') return [];
  const rules = notation.validation0221?.rules ?? notation.validation?.rules;
  if (!rules?.length) return [];
  const catalog = installedCatalogSnapshot0221(notation.id);

  const resolveSymbols = (graph: GraphIR) => {
    const symbols = new Map<string, string | undefined>();
    for (const node of allGraphNodes028(graph.nodes)) {
      symbols.set(node.id, resolveNotationNode028(node, notation.id, catalog).effectiveSymbolId);
    }
    return symbols;
  };

  return rules.map((rule): RuleDefinition<GraphIR> => ({
    id: rule.id,
    minimumLevel: 'strict',
    severity: 'error',
    provenance: { kind: 'coral', reference: `catalog:${notation.id}@0.2.21:${rule.id}` },
    evidenceScope: 'node',
    remediation: rule.description,
    check: (graph) => {
      const symbols = resolveSymbols(graph);
      const targets = ruleTargetSymbols(rule);
      const matches = (nodeId: string): boolean => {
        if (!targets) return true;
        const sym = symbols.get(nodeId);
        return sym !== undefined && targets.has(sym);
      };
      const findings: Array<{ message: string; subject: { kind: 'node'; id: string } }> = [];

      if (rule.mustBeConnected) {
        const connected = new Set<string>();
        for (const edge of graph.edges) {
          connected.add(edge.source);
          connected.add(edge.target);
        }
        for (const id of symbols.keys()) {
          if (matches(id) && !connected.has(id)) {
            findings.push({
              message: `${rule.description} (${id} has no connections)`,
              subject: { kind: 'node', id },
            });
          }
        }
      }

      if (rule.minOutgoing !== undefined) {
        const outgoing = new Map<string, number>();
        for (const id of symbols.keys()) outgoing.set(id, 0);
        for (const edge of graph.edges) {
          const { from } = directedEndpoints(edge, sourceDirections);
          if (outgoing.has(from)) outgoing.set(from, outgoing.get(from)! + 1);
        }
        for (const id of symbols.keys()) {
          const count = outgoing.get(id) ?? 0;
          if (matches(id) && count < rule.minOutgoing) {
            findings.push({
              message: `${rule.description} (${id} has ${count} outgoing connection${count === 1 ? '' : 's'}; expected >= ${rule.minOutgoing})`,
              subject: { kind: 'node', id },
            });
          }
        }
      }

      if (rule.mustConnectTo?.length) {
        const allowed = new Set(rule.mustConnectTo);
        const outgoingTargets = new Map<string, Set<string>>();
        for (const id of symbols.keys()) outgoingTargets.set(id, new Set());
        for (const edge of graph.edges) {
          const { from, to } = directedEndpoints(edge, sourceDirections);
          outgoingTargets.get(from)?.add(to);
        }
        for (const id of symbols.keys()) {
          if (!matches(id)) continue;
          const next = outgoingTargets.get(id) ?? new Set<string>();
          const ok = [...next].some((targetId) => {
            const sym = symbols.get(targetId);
            return sym !== undefined && allowed.has(sym);
          });
          if (!ok) {
            findings.push({
              message: `${rule.description} (${id} does not connect to any of: ${rule.mustConnectTo.join(', ')})`,
              subject: { kind: 'node', id },
            });
          }
        }
      }

      if (rule.notDirectlyConnectedTo?.length) {
        const forbidden = new Set(rule.notDirectlyConnectedTo);
        const reported = new Set<string>();
        for (const edge of graph.edges) {
          const srcSym = symbols.get(edge.source);
          const dstSym = symbols.get(edge.target);
          if (matches(edge.source) && dstSym && forbidden.has(dstSym) && !reported.has(edge.source)) {
            reported.add(edge.source);
            findings.push({
              message: `${rule.description} (${edge.source} is directly connected to ${edge.target})`,
              subject: { kind: 'node', id: edge.source },
            });
          }
          if (matches(edge.target) && srcSym && forbidden.has(srcSym) && !reported.has(edge.target)) {
            reported.add(edge.target);
            findings.push({
              message: `${rule.description} (${edge.target} is directly connected to ${edge.source})`,
              subject: { kind: 'node', id: edge.target },
            });
          }
        }
      }

      if (rule.acyclic) {
        const adj = new Map<string, string[]>();
        for (const id of symbols.keys()) adj.set(id, []);
        for (const edge of graph.edges) {
          const isInheritance = edge.type === 'extends' || edge.type === 'inheritance'
            || (edge.type === undefined && symbols.get(edge.source) === 'code-class'
              && symbols.get(edge.target) === 'code-class');
          if (!isInheritance) continue;
          const { from, to } = directedEndpoints(edge, sourceDirections);
          adj.get(from)?.push(to);
        }
        // 0 = unvisited, 1 = visiting, 2 = done
        const state = new Map<string, 0 | 1 | 2>();
        const cycleNodes = new Set<string>();
        const visit = (nodeId: string): boolean => {
          state.set(nodeId, 1);
          let found = false;
          for (const next of adj.get(nodeId) ?? []) {
            const nextState = state.get(next) ?? 0;
            if (nextState === 1) {
              cycleNodes.add(nodeId);
              cycleNodes.add(next);
              found = true;
            } else if (nextState === 0 && visit(next)) {
              found = true;
            }
          }
          state.set(nodeId, 2);
          return found;
        };
        for (const id of symbols.keys()) {
          if ((state.get(id) ?? 0) === 0) visit(id);
        }
        for (const id of cycleNodes) {
          findings.push({
            message: `${rule.description} (${id} participates in an inheritance cycle)`,
            subject: { kind: 'node', id },
          });
        }
      }

      return findings;
    },
  }));
}
