import type { GraphEdge, GraphNode } from '@graph-ir/core';
import type { CatalogSnapshot028 } from '../interpretation028.js';
import { renderSymbolId, resolveTabularCompartmentPresentation0221 } from '../scene.js';
import type { Settings } from './format.js';
import type { NodeContent } from './textScene.js';

export const textNotations = ['architecture', 'infrastructure', 'flowchart', 'erd', 'uml-class', 'uml-state', 'uml-sequence',
  'block', 'bpmn', 'aiml', 'data-engineering', 'code', 'sketch'];

const AIML_CUE_ALIASES: Readonly<Record<string, string>> = {
  vectorStore: 'vector-store',
  vectorDb: 'vector-store',
  featureStore: 'feature-store',
  retriever: 'rag',
};

const BLOCK_SHAPES: Readonly<Record<string, readonly [string, string]>> = {
  cylinder: ['[(', ')]'],
  diamond: ['< ', ' >'],
  pill: ['( ', ' )'],
  circle: ['( ', ' )'],
  oval: ['( ', ' )'],
  note: ['[note] ', ''],
  callout: ['[note] ', ''],
};

function appendProps(secondary: string[], props: Record<string, unknown> | undefined, keys: readonly string[]): void {
  if (!props) return;
  for (const key of keys) {
    const val = props[key];
    if (val !== undefined && val !== null && val !== '') secondary.push(`${key}: ${String(val)}`);
  }
}

const SYMBOL_TYPE_OVERRIDES: Readonly<Record<string, string>> = {
  'flowchart-terminal': 'terminal',
  'flowchart-process': 'process',
  'flowchart-decision': 'decision',
  'flowchart-io': 'io',
  'flowchart-document': 'document',
  'flowchart-predefined': 'predefined',
  'flowchart-connector': 'connector',
  'flowchart-annotation': 'annotation',
  'bpmn-start-event': 'startEvent',
  'bpmn-end-event': 'endEvent',
  'bpmn-intermediate-event': 'intermediateEvent',
  'bpmn-gateway-exclusive': 'exclusiveGateway',
  'bpmn-gateway-parallel': 'parallelGateway',
  'bpmn-gateway-inclusive': 'inclusiveGateway',
  'bpmn-gateway-event': 'eventBasedGateway',
  'bpmn-data-object': 'dataObject',
  'bpmn-data-store': 'dataStore',
  'bpmn-annotation': 'annotation',
  'sketch-cloud': 'cloud',
  'sketch-decision': 'decision',
  'sketch-step': 'step',
  'sketch-box': 'box',
  'sketch-circle': 'circle',
  'sketch-label': 'label',
  'uml-state-initial': 'initial',
  'uml-state-final': 'final',
  'uml-state-choice': 'choice',
  'uml-state-fork': 'fork',
  'uml-state-join': 'join',
  'uml-state-note': 'note',
  'uml-state-history': 'history',
  'uml-state-deep-history': 'deepHistory',
  'uml-state-entry-point': 'entryPoint',
  'uml-state-exit-point': 'exitPoint',
  'uml-state-terminate': 'terminate',
  'uml-state-region': 'region',
  'uml-note': 'note',
  'arch-actor': 'person',
  'arch-external-system': 'externalSystem',
};

const NOTATION_SYMBOL_PREFIXES: Readonly<Record<string, string>> = {
  'data-engineering': 'data-',
  architecture: 'arch-',
  infrastructure: 'infra-',
};

function effectiveNodeType(notation: string, node: GraphNode, catalog?: CatalogSnapshot028): string {
  const symbolId = renderSymbolId(node, notation, catalog);
  if (!symbolId || symbolId.startsWith('local.')) return node.type;
  if (SYMBOL_TYPE_OVERRIDES[symbolId]) return SYMBOL_TYPE_OVERRIDES[symbolId]!;
  if (notation === 'block') {
    if (symbolId.startsWith('block-')) {
      const candidate = symbolId.slice(6);
      if (BLOCK_SHAPES[candidate]) return candidate;
    }
    return node.type;
  }
  // Explicit non-default symbol overrides (e.g. [symbol: "flowchart-decision"]) take precedence over raw node.type.
  const prefix = NOTATION_SYMBOL_PREFIXES[notation] ?? `${notation}-`;
  if (node.symbol && symbolId.startsWith(prefix)) return symbolId.slice(prefix.length);
  return node.type;
}

export function notationNode(
  notation: string, node: GraphNode, label: string, cfg: Settings, catalog?: CatalogSnapshot028,
): NodeContent {
  const secondary: string[] = [];
  const props = node.properties;
  if (props?.technology) secondary.push(`[${props.technology}]`);
  if (node.description) secondary.push(node.description);
  const symbolId = renderSymbolId(node, notation, catalog);
  const resolvedType = effectiveNodeType(notation, node, catalog);
  let title = label, cue: string | undefined;
  if (['block', 'aiml', 'data-engineering', 'code'].includes(notation)) {
    const cueType = notation === 'aiml' ? (AIML_CUE_ALIASES[resolvedType] ?? resolvedType) : resolvedType;
    cue = '[' + cueType + (node.variant ? ':' + node.variant : '') + ']';
  }
  if (notation === 'aiml') appendProps(secondary, props, ['model', 'framework', 'metric']);
  if (notation === 'data-engineering') appendProps(secondary, props, ['engine', 'format', 'schedule']);
  if (notation === 'code' && props) {
    appendProps(secondary, props, ['visibility']);
    if (props.lang !== undefined && props.lang !== null && props.lang !== '') secondary.push(`lang: ${String(props.lang)}`);
    else appendProps(secondary, props, ['language']);
  }
  const blockKind = notation === 'block'
    ? ((node.type === 'block' || node.type === 'box') && symbolId?.startsWith('block-') ? symbolId.slice(6) : resolvedType)
    : undefined;
  if (blockKind) {
    const shape = BLOCK_SHAPES[blockKind];
    if (shape) {
      cue = undefined;
      if (!(blockKind === 'diamond' && cfg.density === 'standard')) title = shape[0] + label + shape[1];
    }
  }
  if (notation === 'bpmn') {
    const cues: Record<string, string> = { startEvent: '(o)', endEvent: '((o))', intermediateEvent: '(O)',
      exclusiveGateway: '<X>', parallelGateway: '<+>', inclusiveGateway: '<O>', eventBasedGateway: '<*>',
      gateway: '<X>', boundaryEvent: '(boundary)', message: '[message]', dataObject: '[data]' };
    cue = cues[resolvedType] ?? '[' + resolvedType + ']';
  }
  if (notation === 'sketch') {
    const cues: Record<string, string> = { cloud: '(~)', decision: '<>', note: '[note]', step: '[step]' };
    cue = cues[resolvedType] ?? '[' + resolvedType + ']';
  }
  const tabular = resolveTabularCompartmentPresentation0221(node);
  if (tabular) {
    const stereotype = tabular.stereotype?.replace('«', '<<').replace('»', '>>');
    title = [stereotype, tabular.abstract && '{abstract}', tabular.static && '{static}', label].filter(Boolean).join(' ');
    const compartments = tabular.compartments.map(c => c.rows);
    const demotableRows = notation === 'erd' ? new Set(compartments.flat().filter(r => !/^(PK|FK)\b/.test(r))) : undefined;
    if (notation === 'erd' && Array.isArray(props?.erdColumns0214)) {
      for (const col of props.erdColumns0214 as Array<{ name?: string; comment?: string }>) {
        if (col && typeof col.name === 'string' && typeof col.comment === 'string' && col.comment.length > 0) {
          secondary.push(`${col.name}: ${col.comment}`);
        }
      }
    }
    return { title, secondary, compartments, demotableRows };
  }
  if (notation === 'uml-class' && resolvedType === 'note') cue = '[note]';
  if (notation === 'flowchart') {
    const shapes: Record<string, [string, string]> = { terminal: ['( ', ' )'], decision: ['< ', ' >'],
      io: ['[/ ', ' /]'], database: ['[(', ')]'] };
    const shape = shapes[resolvedType];
    if (shape && !(resolvedType === 'decision' && cfg.density === 'standard')) title = shape[0] + label + shape[1];
  }
  if (notation === 'uml-state') {
    const cues: Record<string, string> = {
      initial: '(*)', final: '((o))', choice: '<>', fork: '====', join: '====', note: '[note]',
      history: '(H)', deepHistory: '(H*)', entryPoint: '(>)', exitPoint: '(x)', terminate: 'X', region: '[region]',
    };
    cue = cues[resolvedType];
    if (cfg.charset !== 'ascii') cue = ({ initial: '●', final: '◉', choice: '◇' } as Record<string, string>)[resolvedType] ?? cue;
  }
  if (notation === 'architecture' && ['person', 'actor', 'externalSystem'].includes(resolvedType))
    title = (resolvedType === 'externalSystem' ? '(ext) ' : '(actor) ') + label;
  if (props?.provider) {
    const provider = String(props.provider);
    const names: Record<string, string> = { aws: 'AWS', azure: 'Azure', gcp: 'GCP', k8s: 'K8s' };
    title = `[${names[provider.toLowerCase()] ?? provider}] ${title}`;
  }
  return {
    title,
    secondary,
    cue,
    decision: (['flowchart', 'sketch'].includes(notation) && resolvedType === 'decision') || blockKind === 'diamond',
  };
}

export function notationEdge(edge: GraphEdge, cfg: Settings) {
  const ends: Record<string, string> = { one: '||', 'zero-or-one': 'o|', 'one-or-many': '|<', 'zero-or-many': 'o<',
    'crow-foot': '<', triangle: '|>', bar: '|', diamond: '<>', circle: 'o' };
  const first = edge.sourceEnd?.marker, last = edge.targetEnd?.marker;
  const shaft = edge.style?.lineStyle === 'dashed' || edge.type === 'annotation' || edge.type === 'realization' ? '..' : '--';
  if (first && ends[first.kind] || last && ends[last.kind]) {
    const marker = (m: typeof first) => m?.kind === 'diamond' && m.fill === 'filled' ? '<#>' : ends[m?.kind ?? ''] ?? '';
    return marker(first) + shaft + marker(last);
  }
  if (first?.kind === 'arrow' && last?.kind === 'arrow') return '<->';
  if (first?.kind === 'none' && last?.kind === 'none') return shaft;
  if (shaft === '..') return '..' + cfg.glyph.right;
  return '';
}
