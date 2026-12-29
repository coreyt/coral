/**
 * Notation-Aware Prompt Composition
 *
 * Generates notation-specific prompt sections from live @coral-viz/viz definitions.
 * Injected into system prompts so the LLM knows which types and edge styles
 * are valid for the active notation.
 */

import {
  getEditionSymbols0221,
  getNotation,
  resolveCatalogSymbol0221,
  type NotationDefinition,
  type SymbolDefinition,
} from '@coral-viz/render';
import { editionAdmits0214, editionAdmits0217, editionAdmits0221, editionAdmits0224, HEADER_MANIFEST_028 } from '@coral-viz/language';
import {
  getSemanticTypesForNotation,
  advertisedSemanticTypeForSymbol,
  effectiveSymbolId,
  semanticTypeForSymbol,
} from '../notationSemantics';

const DEFAULT_EDITION = '0.2.24';

function manifestEditionKey(edition: string): '0.2.8' | '0.2.14' | '0.2.17' | '0.2.21' {
  if (editionAdmits0221(edition)) return '0.2.21';
  if (editionAdmits0217(edition)) return '0.2.17';
  if (editionAdmits0214(edition)) return '0.2.14';
  return '0.2.8';
}

/**
 * Format a symbol as a DSL type reference line for the LLM prompt.
 */
function formatSymbolLine(
  symbolId: string,
  symbol: SymbolDefinition | undefined,
  notationId: string,
  edition: string,
): string | null {
  const dslType = advertisedSemanticTypeForSymbol(symbolId, notationId, edition);
  if (!dslType) return null;

  const desc = symbol?.description || symbol?.name || symbolId;
  return `  ${dslType} — ${desc}`;
}

/**
 * Compose a notation-specific prompt reference section.
 *
 * Returns a prompt section documenting the valid node types, edge styles,
 * and connection guidance for the active notation and edition (default '0.2.24').
 * Returns empty string for unknown or disabled notations in the requested edition.
 */
export function composeNotationReference(notationId: string, edition = DEFAULT_EDITION): string {
  const notation = getNotation(notationId);
  const editionKey = manifestEditionKey(edition);
  const installed = HEADER_MANIFEST_028[editionKey]?.[notationId];
  if (!notation || !installed || installed.enabled === false || (notationId === 'uml-state' && !editionAdmits0217(edition))) return '';

  const admittedSymbols = getEditionSymbols0221(notationId, edition);
  const symbolMap = new Map<string, SymbolDefinition>();
  for (const symId of admittedSymbols) {
    const sym = resolveCatalogSymbol0221(symId);
    if (sym) symbolMap.set(symId, sym);
  }

  const sections: string[] = [];

  // Header
  sections.push(`## Active Notation: ${notation.name}\n`);
  sections.push(`Start saved source with @diagram ${notationId}.`);

  // Node types
  sections.push('### Node Types for This Notation');
  sections.push('Use these types in your Coral DSL:\n');

  const typeLines: string[] = [];
  for (const symbolId of admittedSymbols) {
    const line = formatSymbolLine(symbolId, symbolMap.get(symbolId), notationId, edition);
    if (line) typeLines.push(line);
  }

  // Only promise an automatic symbol when the shared interpreter resolves it.
  const baseTypes = ['service', 'database', 'module', 'external_api', 'actor', 'group'];
  const coveredDslTypes = new Set(typeLines.map(l => l.trim().split(' — ')[0]));
  for (const bt of baseTypes) {
    if (!coveredDslTypes.has(bt) && effectiveSymbolId({ type: bt }, notationId, undefined, edition)) {
      typeLines.push(`  ${bt} — (base type, mapped automatically)`);
    }
  }

  sections.push(typeLines.join('\n'));

  if (notationId === 'uml-class') {
    const versionPinLine = editionAdmits0224(edition)
      ? '\n@coralVersion "0.2.24"'
      : editionAdmits0221(edition) ? '\n@coralVersion "0.2.21"' : '';
    const enumNote = editionAdmits0221(edition)
      ? 'Enums may contain a literals { ... } block in Coral 0.2.21 or later.'
      : `Enums have no literal body in ${edition}.`;
    const memberNote = editionAdmits0224(edition)
      ? 'Members may omit IDs and visibility words (defaulting to public), or use named or tight symbolic visibility. Keep each member on its own line:'
      : 'Every member has an explicit ID and a named visibility word. Keep each member on its own line:';
    sections.push(`
### Structured UML Classifiers
The saved source begins with @diagram uml-class.
Classes and interfaces may contain attributes and operations blocks. ${enumNote}
${memberNote}
~~~coral
@diagram uml-class${versionPinLine}
order class as "Order" {
  attributes {
    orderId = public attribute id: UUID
  }
  operations {
    saveOp = public operation save(): Void
  }
}
~~~
Use public, private, protected, or package. Association, dependency, inheritance, realization, aggregation, and composition are relation terms in edge brackets.`);
  }

  const explicitSymbolLines: string[] = [];
  for (const symbolId of admittedSymbols) {
    if (advertisedSemanticTypeForSymbol(symbolId, notationId, edition) !== undefined) continue;
    const type = semanticTypeForSymbol(symbolId, notationId, edition);
    if (!type) continue;
    const symbol = symbolMap.get(symbolId);
    explicitSymbolLines.push(
      `  example ${type} [symbol: "${symbolId}"] as "Label" — ${symbol?.name || symbolId}`,
    );
  }
  if (explicitSymbolLines.length > 0) {
    sections.push('\n### Symbols Selected With a Keyed Field');
    sections.push('These symbols have no type of their own. Choose an explicit ID and write the keyed symbol before as "Label":\n');
    sections.push(explicitSymbolLines.join('\n'));
  }

  // Edge styles
  const isCrowsFootErd = notationId === 'erd' && editionAdmits0214(edition);
  const rawEdgeStyles = editionAdmits0217(edition) && notation.edgeStyles0217
    ? { ...notation.edgeStyles, ...notation.edgeStyles0217 }
    : notation.edgeStyles;
  const edgeStyles = isCrowsFootErd && rawEdgeStyles
    ? Object.fromEntries(Object.entries(rawEdgeStyles).filter(([id]) => id !== 'attribute' && id !== 'inheritance'))
    : rawEdgeStyles;
  if (edgeStyles && Object.keys(edgeStyles).length > 0) {
    sections.push('\n### Edge Styles');
    for (const [styleId, style] of Object.entries(edgeStyles)) {
      if (styleId === 'annotation') continue; // skip annotation edges in LLM prompt
      const lineDesc = style.lineStyle === 'dashed' ? 'dashed' : style.lineStyle === 'dotted' ? 'dotted' : 'solid';
      const arrowDesc = style.targetArrow === 'none' ? 'no arrow' : 'arrow';
      const defaultMarker = typeof notation.defaultEdgeStyle === 'string' && notation.defaultEdgeStyle === styleId ? ' [default]' : '';
      sections.push(`  ${style.name} (${lineDesc}, ${arrowDesc})${defaultMarker}`);
    }
  }

  // Connection guidance
  sections.push('\n### Connection Guidance');
  const guidance = isCrowsFootErd
    ? [
        '  entity → entity, weakEntity, view (Relationship Line)',
        '  weakEntity → entity, weakEntity, view (Relationship Line)',
        '  view → entity, weakEntity, view (Relationship Line)',
        '  note → entity, weakEntity, view (Annotation)',
        '  Example Crow\'s Foot syntax: customer entity { columns { id uuid [pk] } } and customer ||--o{ order as "places"',
      ]
    : buildConnectionGuidance(notation, notationId, edition, edgeStyles);
  if (guidance.length > 0) {
    sections.push(guidance.join('\n'));
  } else {
    sections.push('  All node types can connect freely.');
  }

  return sections.join('\n');
}

/**
 * Build human-readable connection guidance from connection rules.
 */
function buildConnectionGuidance(
  notation: NotationDefinition,
  notationId: string,
  edition: string,
  edgeStyles: NotationDefinition['edgeStyles'],
): string[] {
  const lines: string[] = [];
  for (const rule of notation.connectionRules.slice(0, 8)) {
    const fromType = advertisedSemanticTypeForSymbol(rule.from, notationId, edition);
    if (!fromType) continue;

    const toTypes = rule.to
      .map(t => advertisedSemanticTypeForSymbol(t, notationId, edition))
      .filter(Boolean)
      .slice(0, 4);
    if (toTypes.length === 0) continue;

    const edgeStyleId = rule.edgeStyle || '';
    const edgeStyleName = (edgeStyleId && edgeStyles?.[edgeStyleId]?.name) || edgeStyleId;
    lines.push(`  ${fromType} → ${toTypes.join(', ')} (${edgeStyleName})`);
  }

  return lines;
}

/**
 * Get the valid DSL node types for a given notation and edition (default '0.2.24').
 * Useful for validation/linting of LLM output.
 */
export function getValidTypesForNotation(notationId: string, edition = DEFAULT_EDITION): Set<string> {
  const editionKey = manifestEditionKey(edition);
  const installed = HEADER_MANIFEST_028[editionKey]?.[notationId];
  if (!installed || installed.enabled === false || (notationId === 'uml-state' && !editionAdmits0217(edition))) return new Set();
  return new Set(getSemanticTypesForNotation(notationId, edition));
}
