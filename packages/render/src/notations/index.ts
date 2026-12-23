/**
 * Notation Registry - Loads and provides access to notation definitions
 *
 * Notations define the grammar: which symbols are valid, how they connect,
 * and validation rules for a complete diagram.
 */

import type {
  ConnectionRule,
  NotationDefinition,
  NotationRegistry,
  NotationVocabulary,
  SymbolDefinition,
} from '../types.js';
import {
  CAMEL_RELATION_MAP_0214,
  editionAdmits0214,
  editionAdmits0217,
  editionAdmits0221,
  editionAdmitsUserSymbols029,
  HEADER_MANIFEST_028,
  isContainerKind028,
  KNOWN_RELATIONS_0214,
  SEQUENCE_MESSAGE_TOKENS,
} from '@coral-viz/language';
import { symbolRegistry } from '../symbols/index.js';
import { shapeRegistry } from '../shapes/index.js';
import { glyphRegistry } from '../glyphs/index.js';
import { freezeCatalog028 } from '../catalogFreeze028.js';
import { sha256Hex028 } from '../catalogDigest028.js';
import { catalogSymbol029 } from '../catalogLookup029.js';
import { resolveNodeInterpretation028, type CatalogSnapshot028, type NodeInterpretation028,
  type NodeInterpretationInput028 } from '../interpretation028.js';

// Import notation definitions
import { flowchartNotation } from './flowchart.js';
import { blockNotation } from './block.js';
import { bpmnNotation } from './bpmn.js';
import { erdNotation } from './erd.js';
import { codeNotation } from './code.js';
import { architectureNotation } from './architecture.js';
import { infrastructureNotation } from './infrastructure.js';
import { aimlNotation } from './aiml.js';
import { dataEngineeringNotation } from './data-engineering.js';
import { sketchNotation } from './sketch.js';
import { umlClassNotation, umlSequenceNotation } from './uml.js';
import { umlStateNotation } from './state.js';

// Combine all notations
const allNotations: NotationDefinition[] = [
  blockNotation,
  flowchartNotation,
  bpmnNotation,
  erdNotation,
  codeNotation,
  architectureNotation,
  infrastructureNotation,
  aimlNotation,
  dataEngineeringNotation,
  sketchNotation,
  umlClassNotation,
  umlSequenceNotation,
  umlStateNotation,
];

// Build notation map
const notationMap = new Map<string, NotationDefinition>();
allNotations.forEach((notation) => notationMap.set(notation.id, notation));
freezeCatalog028(allNotations);

function contentFingerprint(value: unknown): string {
  return `sha256-${sha256Hex028(JSON.stringify(value))}`;
}

const catalogSnapshots = new Map<string, CatalogSnapshot028>();
const catalogSnapshots0214 = new Map<string, CatalogSnapshot028>();
const catalogSnapshots0217 = new Map<string, CatalogSnapshot028>();
const catalogSnapshots0221 = new Map<string, CatalogSnapshot028>();
const approvedTypeWords: Readonly<Record<string, Readonly<Record<string, string>>>> = {
  block: { block: 'block-unit' },
  architecture: {
    service: 'arch-service', database: 'arch-database', actor: 'arch-actor',
  },
  flowchart: {
    process: 'flowchart-process', decision: 'flowchart-decision', terminal: 'flowchart-terminal',
    io: 'flowchart-io', document: 'flowchart-document',
  },
  bpmn: {
    task: 'bpmn-task', startEvent: 'bpmn-start-event', endEvent: 'bpmn-end-event',
    exclusiveGateway: 'bpmn-gateway-exclusive', parallelGateway: 'bpmn-gateway-parallel',
  },
  erd: { entity: 'erd-entity', attribute: 'erd-attribute', relationship: 'erd-relationship' },
  'uml-class': { class: 'uml-class', interface: 'uml-interface', enum: 'uml-enum' },
  'uml-sequence': { participant: 'uml-participant', actor: 'uml-actor' },
  // A generic BPMN event remains unspecified, never an intermediate event.
};
/** Edition 0.2.14 additive type-word mappings (N1 + N2 + N3 + N4 + N5). */
const approvedTypeWords0214Extra: Readonly<Record<string, Readonly<Record<string, string>>>> = {
  block: {
    box: 'block-unit', rounded: 'block-rounded', circle: 'block-circle',
    oval: 'block-oval', triangle: 'block-triangle', diamond: 'block-diamond',
    cylinder: 'block-cylinder', pill: 'block-pill', note: 'block-note',
    group: 'block-group',
  },
  architecture: {
    person: 'arch-actor', system: 'arch-system', externalSystem: 'arch-external-system',
    container: 'arch-deployable', component: 'arch-component', queue: 'arch-queue',
    storage: 'arch-storage', cdn: 'arch-cdn', function: 'arch-function',
    loadBalancer: 'arch-load-balancer', gateway: 'arch-load-balancer',
    boundary: 'arch-container', systemBoundary: 'arch-system-boundary',
    containerBoundary: 'arch-container-boundary', group: 'arch-container',
  },
  infrastructure: {
    users: 'infra-users', cdn: 'infra-cdn', dns: 'infra-dns',
    waf: 'infra-waf', firewall: 'infra-waf', gateway: 'infra-gateway',
    loadBalancer: 'infra-load-balancer', compute: 'infra-compute',
    vm: 'infra-compute', container: 'infra-container',
    kubernetes: 'infra-kubernetes', k8s: 'infra-kubernetes',
    function: 'infra-function', database: 'infra-database',
    nosql: 'infra-database', cache: 'infra-cache',
    storage: 'infra-storage', blockStorage: 'infra-storage',
    queue: 'infra-queue', eventBus: 'infra-queue',
    iam: 'infra-iam', secrets: 'infra-iam',
    monitoring: 'infra-monitoring', ml: 'infra-ml', note: 'infra-note',
    cloud: 'infra-boundary', account: 'infra-boundary',
    subscription: 'infra-boundary', project: 'infra-boundary',
    region: 'infra-boundary', az: 'infra-boundary',
    availabilityZone: 'infra-boundary', vpc: 'infra-boundary',
    vnet: 'infra-boundary', subnet: 'infra-boundary',
    cluster: 'infra-boundary', securityGroup: 'infra-boundary',
    boundary: 'infra-boundary',
  },
  aiml: {
    model: 'aiml-model', llm: 'aiml-llm', dataset: 'aiml-dataset',
    vectorStore: 'aiml-vector-store', vectorDb: 'aiml-vector-store',
    embedding: 'aiml-embedding', training: 'aiml-training',
    inference: 'aiml-inference', featureStore: 'aiml-feature-store',
    gpu: 'aiml-gpu', agent: 'aiml-agent', prompt: 'aiml-prompt',
    guardrail: 'aiml-guardrail', evaluator: 'aiml-evaluator',
    retriever: 'aiml-retriever', rag: 'aiml-retriever',
    memory: 'aiml-memory', tool: 'aiml-tool', annotation: 'aiml-annotation',
  },
  'data-engineering': {
    source: 'data-source', sink: 'data-sink', transform: 'data-transform',
    lake: 'data-lake', warehouse: 'data-warehouse', stream: 'data-stream',
    batch: 'data-batch', quality: 'data-quality', schema: 'data-schema',
    catalog: 'data-catalog', cdc: 'data-cdc', dashboard: 'data-dashboard',
    pipeline: 'data-pipeline', annotation: 'data-annotation',
  },
  code: {
    function: 'code-function', class: 'code-class', module: 'code-module',
    variable: 'code-variable', type: 'code-type', namespace: 'code-namespace',
    external: 'code-external', comment: 'code-comment',
  },
  sketch: {
    step: 'sketch-step', label: 'sketch-label', box: 'sketch-box',
    decision: 'sketch-decision', circle: 'sketch-circle',
    cloud: 'sketch-cloud', group: 'sketch-group',
  },
  erd: {
    entity: 'erd-entity', weakEntity: 'erd-weak-entity', table: 'erd-entity',
    view: 'erd-view', note: 'erd-note',
  },
};
const UPGRADED_IN_0214 = new Set(['aiml', 'data-engineering', 'code', 'sketch', 'block', 'architecture', 'erd']);
/** Edition 0.2.17 additive type-word mappings (UML State visual & hierarchical). */
const approvedTypeWords0217Extra: Readonly<Record<string, Readonly<Record<string, string>>>> = {
  'uml-state': {
    initial: 'uml-state-initial',
    state: 'uml-state',
    final: 'uml-state-final',
    choice: 'uml-state-choice',
    fork: 'uml-state-fork',
    join: 'uml-state-join',
    composite: 'uml-state-composite',
    group: 'uml-state-composite',
    note: 'uml-state-note',
  },
};
const UPGRADED_IN_0217 = new Set(['uml-state']);
/** Edition 0.2.21 additive type-word mappings (UML State pseudostates/region + UML Class note). */
const approvedTypeWords0221Extra: Readonly<Record<string, Readonly<Record<string, string>>>> = {
  'uml-state': {
    history: 'uml-state-history',
    deepHistory: 'uml-state-deep-history',
    entryPoint: 'uml-state-entry-point',
    exitPoint: 'uml-state-exit-point',
    terminate: 'uml-state-terminate',
    region: 'uml-state-region',
  },
  'uml-class': {
    note: 'uml-note',
  },
};
const UPGRADED_IN_0221_VERSIONS: Readonly<Record<string, string>> = {
  'uml-state': '1.2.0',
  'uml-class': '1.1.0',
  aiml: '1.2.0',
  'data-engineering': '1.2.0',
  infrastructure: '1.1.0',
  erd: '1.2.0',
  block: '1.2.0',
  architecture: '1.2.0',
};
const CLIPART_CARD_NOTATIONS_0221 = new Set(['aiml', 'data-engineering', 'infrastructure']);
const CLIPART_CARD_SHAPES_0221 = new Set([
  'brain', 'cube', 'neural-net', 'chip', 'chat-bubble', 'shield',
  'gear', 'funnel', 'warehouse', 'lake', 'wave', 'dashboard',
]);
/** Author-facing implicit type words approved for this profile edition. */
export function approvedNotationTypeWords028(notationId: string): readonly string[] {
  if (notationId === 'infrastructure') return Object.keys(approvedTypeWords0214Extra.infrastructure ?? {});
  return notationMap.has(notationId) ? Object.keys(approvedTypeWords[notationId] ?? {}) : [];
}
/** Author-facing implicit type words approved for edition 0.2.14. */
export function approvedNotationTypeWords0214(notationId: string): readonly string[] {
  if (!notationMap.has(notationId)) return [];
  const merged = notationId === 'erd'
    ? (approvedTypeWords0214Extra.erd ?? {})
    : { ...(approvedTypeWords[notationId] ?? {}), ...(approvedTypeWords0214Extra[notationId] ?? {}) };
  return Object.keys(merged);
}
/** Author-facing implicit type words approved for edition 0.2.17. */
export function approvedNotationTypeWords0217(notationId: string): readonly string[] {
  if (!notationMap.has(notationId)) return [];
  const base = notationId === 'erd'
    ? (approvedTypeWords0214Extra.erd ?? {})
    : { ...(approvedTypeWords[notationId] ?? {}), ...(approvedTypeWords0214Extra[notationId] ?? {}) };
  return Object.keys({ ...base, ...(approvedTypeWords0217Extra[notationId] ?? {}) });
}
/** Author-facing implicit type words approved for edition 0.2.21. */
export function approvedNotationTypeWords0221(notationId: string): readonly string[] {
  if (!notationMap.has(notationId)) return [];
  const base = notationId === 'erd'
    ? (approvedTypeWords0214Extra.erd ?? {})
    : { ...(approvedTypeWords[notationId] ?? {}), ...(approvedTypeWords0214Extra[notationId] ?? {}) };
  return Object.keys({
    ...base,
    ...(approvedTypeWords0217Extra[notationId] ?? {}),
    ...(approvedTypeWords0221Extra[notationId] ?? {}),
  });
}
function stripEdition0221Fields(notation: NotationDefinition): Omit<
  NotationDefinition,
  'symbols0221' | 'edgeStyles0221' | 'connectionRules0221' | 'validation0221'
> {
  const {
    symbols0221: _omitSymbols0221,
    edgeStyles0221: _omitEdge0221,
    connectionRules0221: _omitRules0221,
    validation0221: _omitVal0221,
    ...rest
  } = notation;
  void [_omitSymbols0221, _omitEdge0221, _omitRules0221, _omitVal0221];
  return rest;
}

/** Shared catalog edition derivation across SVG serialization and editor projection. */
export function deriveCatalogEdition0221(input: {
  coralEdition?: unknown;
  catalogIdentity?: { id: string; version: string };
}): string | undefined {
  if (typeof input.coralEdition === 'string') return input.coralEdition;
  const cat = input.catalogIdentity;
  if (!cat) return undefined;
  if (cat.version === '1.2.0') return '0.2.21';
  if ((cat.id === 'uml-class' || cat.id === 'infrastructure') && cat.version === '1.1.0') return '0.2.21';
  if (cat.id === 'uml-state' && cat.version === '1.1.0') return '0.2.17';
  if (cat.version === '1.1.0' || (cat.id === 'infrastructure' && cat.version === '1.0.0')) return '0.2.14';
  return undefined;
}

/** Edition-aware connection rules (keeps frozen 0.2.8-0.2.17 digests unchanged). */
export function getEditionConnectionRules0221(
  notationId: string,
  edition?: string,
): readonly ConnectionRule[] {
  const notation = notationMap.get(notationId);
  if (!notation) return [];
  const extra = notation.connectionRules0221;
  if (!extra?.length || !edition) return notation.connectionRules;
  if (notationId === 'erd' && editionAdmits0214(edition)) return extra;
  if (notationId === 'uml-state' && editionAdmits0217(edition)) {
    return [...notation.connectionRules, ...extra];
  }
  if ((notationId === 'block' || notationId === 'architecture') && editionAdmits0214(edition)) {
    return [...notation.connectionRules, ...extra];
  }
  if (editionAdmits0221(edition)) return [...notation.connectionRules, ...extra];
  return notation.connectionRules;
}

const RETIRED_CHEN_ERD_SYMBOLS_0214 = new Set([
  'erd-relationship', 'erd-attribute', 'erd-isa', 'erd-cardinality',
]);

/** Edition-aware symbol ID list for a notation (defaults to '0.2.17'). */
export function getEditionSymbols0221(notationId: string, edition = '0.2.17'): readonly string[] {
  const notation = notationMap.get(notationId);
  if (!notation) return [];
  const filterRetired = (ids: string[]) =>
    notationId === 'erd' && editionAdmits0214(edition)
      ? ids.filter((id) => !RETIRED_CHEN_ERD_SYMBOLS_0214.has(id))
      : ids;
  if (editionAdmits0221(edition)) {
    return filterRetired(Array.from(new Set([
      ...(notation.symbols ?? []),
      ...(notation.symbols0214 ?? []),
      ...(notation.symbols0217 ?? []),
      ...(notation.symbols0221 ?? []),
    ])));
  }
  if (editionAdmits0217(edition)) {
    return filterRetired(Array.from(new Set([
      ...(notation.symbols ?? []),
      ...(notation.symbols0214 ?? []),
      ...(notation.symbols0217 ?? []),
    ])));
  }
  if (editionAdmits0214(edition)) {
    return filterRetired(Array.from(new Set([
      ...(notation.symbols ?? []),
      ...(notation.symbols0214 ?? []),
    ])));
  }
  if (notationId === 'infrastructure') return [];
  return [...(notation.symbols ?? [])];
}

/** Edition-aware approved type-word -> symbolId mapping for a notation (defaults to '0.2.17'). */
export function getNotationTypeWordMap0221(
  notationId: string,
  edition = '0.2.17',
): Readonly<Record<string, string>> {
  if (!notationMap.has(notationId)) return {};
  if (!editionAdmits0214(edition)) {
    if (notationId === 'infrastructure') return {};
    return { ...(approvedTypeWords[notationId] ?? {}) };
  }
  const base = notationId === 'erd'
    ? (approvedTypeWords0214Extra.erd ?? {})
    : { ...(approvedTypeWords[notationId] ?? {}), ...(approvedTypeWords0214Extra[notationId] ?? {}) };
  if (!editionAdmits0217(edition)) return base;
  const with0217 = { ...base, ...(approvedTypeWords0217Extra[notationId] ?? {}) };
  if (!editionAdmits0221(edition)) return with0217;
  return { ...with0217, ...(approvedTypeWords0221Extra[notationId] ?? {}) };
}

/** Unified catalog symbol resolution (respects document catalogs and `local.` safety). */
export function resolveCatalogSymbol0221(
  symbolId: string | undefined,
  catalog?: CatalogSnapshot028,
): SymbolDefinition | undefined {
  if (!symbolId) return undefined;
  return catalogSymbol029(symbolId, catalog);
}

function snapshotFor(notation: NotationDefinition): CatalogSnapshot028 {
  // infrastructure was introduced in edition 0.2.14 (no 0.2.8 digest exists).
  if (notation.id === 'infrastructure') return snapshotFor0214(notation);
  const installed = notationMap.get(notation.id) === notation;
  const prior = installed ? catalogSnapshots.get(notation.id) : undefined;
  if (prior) return prior;
  // Isolate 0.2.8 baseline items so 0.2.8/0.2.9 digests remain byte-identical forever.
  const symbols = symbolRegistry.getAll().filter((s) => !s.addedInEdition);
  const shapes = shapeRegistry.getAll().filter((s) => !s.addedInEdition);
  const glyphs = glyphRegistry.getAll().filter((g) => !g.addedInEdition);
  const baselineSymbolIds = new Set(symbols.map((s) => s.id));
  const baselineNotationSymbols = notation.symbols.filter((id) => baselineSymbolIds.has(id));
  const { symbols0214: _omit0214, symbols0217: _omit0217, edgeStyles0217: _omitEdge0217, ...baselineNotation } = stripEdition0221Fields(notation);
  void [_omit0214, _omit0217, _omitEdge0217];
  const typeSymbols = new Map(baselineNotationSymbols.map((id) => [id, id]));
  for (const [word, symbolId] of Object.entries(approvedTypeWords[notation.id] ?? {})) {
    typeSymbols.set(word, symbolId);
  }
  const snapshot: CatalogSnapshot028 = {
    identity: { id: notation.id, version: notation.version,
      digest: contentFingerprint({ notation: baselineNotation, symbols: [...symbols].sort((a, b) => a.id.localeCompare(b.id)),
        shapes: [...shapes].sort((a, b) => a.id.localeCompare(b.id)),
        glyphs: [...glyphs].sort((a, b) => a.id.localeCompare(b.id)),
        typeSymbols: [...typeSymbols].sort(([a], [b]) => a.localeCompare(b)) }) },
    profileId: notation.id,
    symbols: new Map(symbols.map((symbol) => [symbol.id, symbol])),
    allowedSymbolIds: new Set(baselineNotationSymbols),
    // Remaining profile words are an author gate; unmapped types stay generic.
    typeSymbols,
  };
  if (installed) catalogSnapshots.set(notation.id, snapshot);
  return snapshot;
}
function snapshotFor0214(notation: NotationDefinition): CatalogSnapshot028 {
  const installed = notationMap.get(notation.id) === notation;
  if (!UPGRADED_IN_0214.has(notation.id) && notation.id !== 'infrastructure') {
    return snapshotFor(notation);
  }
  const prior = installed ? catalogSnapshots0214.get(notation.id) : undefined;
  if (prior) return prior;
  // Isolate 0.2.14 items so 0.2.17+ additions never mutate frozen 0.2.14 digests.
  const in0214 = (item: { addedInEdition?: string }) =>
    !item.addedInEdition || !editionAdmits0217(item.addedInEdition);
  const symbols = symbolRegistry.getAll().filter(in0214);
  const shapes = shapeRegistry.getAll().filter(in0214);
  const glyphs = glyphRegistry.getAll().filter(in0214);
  const allNotationSymbols = [...notation.symbols, ...(notation.symbols0214 ?? [])];
  const { symbols0217: _omit0217, edgeStyles0217: _omitEdge0217, ...notation0214 } = stripEdition0221Fields(notation);
  void [_omit0217, _omitEdge0217];
  const typeSymbols = new Map(allNotationSymbols.map((id) => [id, id]));
  const words0214 = notation.id === 'erd'
    ? (approvedTypeWords0214Extra.erd ?? {})
    : { ...(approvedTypeWords[notation.id] ?? {}), ...(approvedTypeWords0214Extra[notation.id] ?? {}) };
  for (const [word, symbolId] of Object.entries(words0214)) {
    typeSymbols.set(word, symbolId);
  }
  const version = notation.id === 'infrastructure' ? notation.version : '1.1.0';
  const snapshot: CatalogSnapshot028 = {
    identity: { id: notation.id, version,
      digest: contentFingerprint({ notation: { ...notation0214, symbols: allNotationSymbols, version },
        symbols: [...symbols].sort((a, b) => a.id.localeCompare(b.id)),
        shapes: [...shapes].sort((a, b) => a.id.localeCompare(b.id)),
        glyphs: [...glyphs].sort((a, b) => a.id.localeCompare(b.id)),
        typeSymbols: [...typeSymbols].sort(([a], [b]) => a.localeCompare(b)) }) },
    profileId: notation.id,
    symbols: new Map(symbols.map((symbol) => [symbol.id, symbol])),
    allowedSymbolIds: new Set(allNotationSymbols),
    typeSymbols,
  };
  if (installed) catalogSnapshots0214.set(notation.id, snapshot);
  return snapshot;
}
function snapshotFor0217(notation: NotationDefinition): CatalogSnapshot028 {
  const installed = notationMap.get(notation.id) === notation;
  if (!UPGRADED_IN_0217.has(notation.id)) return snapshotFor0214(notation);
  const prior = installed ? catalogSnapshots0217.get(notation.id) : undefined;
  if (prior) return prior;
  // Isolate 0.2.17 items so 0.2.21+ additions never mutate frozen 0.2.17 digests.
  const in0217 = (item: { addedInEdition?: string }) =>
    !item.addedInEdition || !editionAdmits0221(item.addedInEdition);
  const symbols = symbolRegistry.getAll().filter(in0217);
  const shapes = shapeRegistry.getAll().filter(in0217);
  const glyphs = glyphRegistry.getAll().filter(in0217);
  const allNotationSymbols = [...notation.symbols, ...(notation.symbols0214 ?? []), ...(notation.symbols0217 ?? [])];
  const { symbols0214: _o14, symbols0217: _o17, edgeStyles0217: _e17, ...baseNotation } = stripEdition0221Fields(notation);
  void [_o14, _o17, _e17];
  const mergedEdgeStyles = notation.edgeStyles0217
    ? { ...notation.edgeStyles, ...notation.edgeStyles0217 } : notation.edgeStyles;
  const typeSymbols = new Map(allNotationSymbols.map((id) => [id, id]));
  const words0217 = {
    ...(approvedTypeWords[notation.id] ?? {}),
    ...(approvedTypeWords0214Extra[notation.id] ?? {}),
    ...(approvedTypeWords0217Extra[notation.id] ?? {}),
  };
  for (const [word, symbolId] of Object.entries(words0217)) {
    typeSymbols.set(word, symbolId);
  }
  const version = '1.1.0';
  const snapshot: CatalogSnapshot028 = {
    identity: { id: notation.id, version,
      digest: contentFingerprint({
        notation: { ...baseNotation, ...(mergedEdgeStyles ? { edgeStyles: mergedEdgeStyles } : {}), symbols: allNotationSymbols, version },
        symbols: [...symbols].sort((a, b) => a.id.localeCompare(b.id)),
        shapes: [...shapes].sort((a, b) => a.id.localeCompare(b.id)),
        glyphs: [...glyphs].sort((a, b) => a.id.localeCompare(b.id)),
        typeSymbols: [...typeSymbols].sort(([a], [b]) => a.localeCompare(b)),
      }) },
    profileId: notation.id,
    symbols: new Map(symbols.map((symbol) => [symbol.id, symbol])),
    allowedSymbolIds: new Set(allNotationSymbols),
    typeSymbols,
  };
  if (installed) catalogSnapshots0217.set(notation.id, snapshot);
  return snapshot;
}
function snapshotFor0221(notation: NotationDefinition): CatalogSnapshot028 {
  const installed = notationMap.get(notation.id) === notation;
  const version = UPGRADED_IN_0221_VERSIONS[notation.id];
  if (!version) return snapshotFor0217(notation);
  const prior = installed ? catalogSnapshots0221.get(notation.id) : undefined;
  if (prior) return prior;
  const in0221 = (item: { addedInEdition?: string }) =>
    !item.addedInEdition || item.addedInEdition === '0.2.14' ||
    item.addedInEdition === '0.2.17' || editionAdmits0221(item.addedInEdition);
  const rawSymbols = symbolRegistry.getAll().filter(in0221);
  const applyOptionBCards = CLIPART_CARD_NOTATIONS_0221.has(notation.id);
  const symbols = rawSymbols.map((symbol): SymbolDefinition => {
    if (!applyOptionBCards || !CLIPART_CARD_SHAPES_0221.has(symbol.shape)) return symbol;
    return {
      ...symbol,
      shape: 'rectangle',
      icon: symbol.shape,
      defaults: {
        ...symbol.defaults,
        cornerRadius: 8,
        width: typeof symbol.defaults?.width === 'number' ? symbol.defaults.width : 144,
        height: typeof symbol.defaults?.height === 'number' ? symbol.defaults.height : 60,
      },
    };
  });
  const shapes = shapeRegistry.getAll().filter(in0221);
  const glyphs = glyphRegistry.getAll().filter(in0221);
  const allNotationSymbols = [
    ...notation.symbols,
    ...(notation.symbols0214 ?? []),
    ...(notation.symbols0217 ?? []),
    ...(notation.symbols0221 ?? []),
  ];
  const {
    symbols0214: _o14,
    symbols0217: _o17,
    edgeStyles0217: _e17,
    ...baseNotation
  } = stripEdition0221Fields(notation);
  void [_o14, _o17, _e17];
  const mergedEdgeStyles = notation.edgeStyles0217 || notation.edgeStyles0221
    ? { ...notation.edgeStyles, ...notation.edgeStyles0217, ...notation.edgeStyles0221 }
    : notation.edgeStyles;
  const mergedConnectionRules = notation.connectionRules0221
    ? (notation.id === 'erd'
      ? [...notation.connectionRules0221]
      : [...notation.connectionRules, ...notation.connectionRules0221])
    : notation.connectionRules;
  const mergedValidation = notation.validation0221 ?? notation.validation;
  const typeSymbols = new Map(allNotationSymbols.map((id) => [id, id]));
  const words0221 = notation.id === 'erd'
    ? (approvedTypeWords0214Extra.erd ?? {})
    : {
      ...(approvedTypeWords[notation.id] ?? {}),
      ...(approvedTypeWords0214Extra[notation.id] ?? {}),
      ...(approvedTypeWords0217Extra[notation.id] ?? {}),
      ...(approvedTypeWords0221Extra[notation.id] ?? {}),
    };
  for (const [word, symbolId] of Object.entries(words0221)) {
    typeSymbols.set(word, symbolId);
  }
  const snapshotNotation = {
    ...baseNotation,
    ...(mergedEdgeStyles ? { edgeStyles: mergedEdgeStyles } : {}),
    connectionRules: mergedConnectionRules,
    ...(mergedValidation ? { validation: mergedValidation } : {}),
    symbols: allNotationSymbols,
    version,
  };
  const snapshot: CatalogSnapshot028 = {
    identity: {
      id: notation.id,
      version,
      digest: contentFingerprint({
        notation: snapshotNotation,
        symbols: [...symbols].sort((a, b) => a.id.localeCompare(b.id)),
        shapes: [...shapes].sort((a, b) => a.id.localeCompare(b.id)),
        glyphs: [...glyphs].sort((a, b) => a.id.localeCompare(b.id)),
        typeSymbols: [...typeSymbols].sort(([a], [b]) => a.localeCompare(b)),
      }),
    },
    profileId: notation.id,
    symbols: new Map(symbols.map((symbol) => [symbol.id, symbol])),
    allowedSymbolIds: new Set(allNotationSymbols),
    typeSymbols,
  };
  if (installed) catalogSnapshots0221.set(notation.id, snapshot);
  return snapshot;
}

/** Exact installed catalog used by the shared 0.2.8 node interpreter. */
export function notationCatalogIdentity028(notationId: string): CatalogSnapshot028['identity'] | undefined {
  const notation = notationRegistry.get(notationId);
  return notation ? { ...snapshotFor(notation).identity } : undefined;
}

/** Exact installed catalog identity for edition 0.2.14. */
export function notationCatalogIdentity0214(notationId: string): CatalogSnapshot028['identity'] | undefined {
  const notation = notationRegistry.get(notationId);
  return notation ? { ...snapshotFor0214(notation).identity } : undefined;
}

/** Exact installed catalog identity for edition 0.2.17. */
export function notationCatalogIdentity0217(notationId: string): CatalogSnapshot028['identity'] | undefined {
  const notation = notationRegistry.get(notationId);
  return notation ? { ...snapshotFor0217(notation).identity } : undefined;
}

/** Exact installed catalog identity for edition 0.2.21. */
export function notationCatalogIdentity0221(notationId: string): CatalogSnapshot028['identity'] | undefined {
  const notation = notationRegistry.get(notationId);
  return notation ? { ...snapshotFor0221(notation).identity } : undefined;
}

/** Edition-aware installed catalog identity selector. */
export function notationCatalogIdentityForEdition(notationId: string, edition?: string): CatalogSnapshot028['identity'] | undefined {
  if (edition !== undefined && editionAdmits0221(edition)) return notationCatalogIdentity0221(notationId);
  if (edition !== undefined && editionAdmits0217(edition)) return notationCatalogIdentity0217(notationId);
  if (edition !== undefined && editionAdmits0214(edition)) return notationCatalogIdentity0214(notationId);
  return notationCatalogIdentity028(notationId);
}

/** The frozen installed snapshot for a notation; document overlays build on it. */
export function installedCatalogSnapshot028(notationId: string): CatalogSnapshot028 {
  const notation = notationRegistry.get(notationId);
  if (!notation) throw new Error(`Unknown notation ${notationId}`);
  return snapshotFor(notation);
}

/** The frozen edition 0.2.14 installed snapshot for a notation. */
export function installedCatalogSnapshot0214(notationId: string): CatalogSnapshot028 {
  const notation = notationRegistry.get(notationId);
  if (!notation) throw new Error(`Unknown notation ${notationId}`);
  return snapshotFor0214(notation);
}

/** The frozen edition 0.2.17 installed snapshot for a notation. */
export function installedCatalogSnapshot0217(notationId: string): CatalogSnapshot028 {
  const notation = notationRegistry.get(notationId);
  if (!notation) throw new Error(`Unknown notation ${notationId}`);
  return snapshotFor0217(notation);
}

/** The frozen edition 0.2.21 installed snapshot for a notation. */
export function installedCatalogSnapshot0221(notationId: string): CatalogSnapshot028 {
  const notation = notationRegistry.get(notationId);
  if (!notation) throw new Error(`Unknown notation ${notationId}`);
  return snapshotFor0221(notation);
}

/** Edition-aware installed snapshot selector (defaults to 0.2.8 when omitted). */
export function installedCatalogSnapshotForEdition(notationId: string, edition?: string): CatalogSnapshot028 {
  if (edition !== undefined && editionAdmits0221(edition)) return installedCatalogSnapshot0221(notationId);
  if (edition !== undefined && editionAdmits0217(edition)) return installedCatalogSnapshot0217(notationId);
  if (edition !== undefined && editionAdmits0214(edition)) return installedCatalogSnapshot0214(notationId);
  return installedCatalogSnapshot028(notationId);
}

/** Installed-catalog adapter for the pure U1 interpretation seam. A document
 * catalog (`documentCatalog029`) replaces the installed snapshot when given. */
export function resolveNotationNode028(
  node: NodeInterpretationInput028,
  notationId: string,
  catalog?: CatalogSnapshot028,
): NodeInterpretation028 {
  const notation = notationRegistry.get(notationId);
  if (!notation) throw new Error(`Unknown notation ${notationId}`);
  if (catalog && catalog.profileId !== notationId)
    throw new Error(`Document catalog for ${catalog.profileId} cannot resolve notation ${notationId}`);
  return resolveNodeInterpretation028(node, catalog ?? snapshotFor(notation));
}

const RETIRED_CHEN_ERD_RELATIONS_0214 = new Set(['attribute', 'inheritance']);
const EXTRA_CONTAINER_CANDIDATES = ['namespace', 'resourceGroup'] as const;
const vocabularyCache = new Map<string, NotationVocabulary>();

function normalizeVocabularyEdition(edition?: string): '0.2.8' | '0.2.9' | '0.2.14' | '0.2.17' | '0.2.21' {
  if (edition === undefined || editionAdmits0221(edition)) return '0.2.21';
  if (editionAdmits0217(edition)) return '0.2.17';
  if (editionAdmits0214(edition)) return '0.2.14';
  if (editionAdmitsUserSymbols029(edition)) return '0.2.9';
  return '0.2.8';
}

function getEditionRelations(
  notation: NotationDefinition,
  edition: '0.2.8' | '0.2.9' | '0.2.14' | '0.2.17' | '0.2.21',
): readonly string[] {
  const admits0214 = editionAdmits0214(edition);
  const admits0217 = editionAdmits0217(edition);
  const admits0221 = editionAdmits0221(edition);
  if (notation.id === 'infrastructure' && !admits0214) return Object.freeze([]);

  const camelMap = CAMEL_RELATION_MAP_0214[notation.id];
  const reverseCamel = new Map<string, string>();
  if (camelMap) {
    for (const [camel, hyphenated] of Object.entries(camelMap)) {
      reverseCamel.set(hyphenated, camel);
    }
  }

  const relations = new Set<string>();
  const addStyleKeys = (
    styles: Record<string, unknown> | undefined,
    allowCamelMap: boolean,
    skipRetiredErd: boolean,
  ): void => {
    if (!styles) return;
    for (const key of Object.keys(styles)) {
      if (skipRetiredErd && RETIRED_CHEN_ERD_RELATIONS_0214.has(key)) continue;
      if (key.includes('-')) {
        if (allowCamelMap) {
          const camel = reverseCamel.get(key);
          if (camel) relations.add(camel);
        } else if (notation.id === 'data-engineering' && key === 'batch-flow') {
          relations.add('batchFlow');
        }
        continue;
      }
      relations.add(key);
    }
  };

  if (!admits0214) {
    addStyleKeys(notation.edgeStyles, false, false);
    if (notation.id === 'uml-sequence') {
      for (const token of Object.keys(SEQUENCE_MESSAGE_TOKENS)) {
        relations.add(token);
      }
    }
    return Object.freeze([...relations].sort());
  }

  const known = KNOWN_RELATIONS_0214[notation.id];
  if (known) {
    for (const token of known) {
      if (!token.includes('-')) relations.add(token);
    }
  }
  addStyleKeys(notation.edgeStyles, true, notation.id === 'erd');
  if (admits0217) addStyleKeys(notation.edgeStyles0217, true, false);
  if (admits0221) addStyleKeys(notation.edgeStyles0221, true, false);

  const baseStyles = notation.edgeStyles ?? {};
  const styles0217 = notation.edgeStyles0217 ?? {};
  if (!admits0217 && notation.edgeStyles0217) {
    for (const key of Object.keys(notation.edgeStyles0217)) {
      if (!Object.prototype.hasOwnProperty.call(baseStyles, key)) {
        relations.delete(reverseCamel.get(key) ?? key);
      }
    }
  }
  if (!admits0221 && notation.edgeStyles0221) {
    for (const key of Object.keys(notation.edgeStyles0221)) {
      if (
        !Object.prototype.hasOwnProperty.call(baseStyles, key) &&
        !Object.prototype.hasOwnProperty.call(styles0217, key)
      ) {
        relations.delete(reverseCamel.get(key) ?? key);
      }
    }
  }
  if (notation.id === 'uml-sequence' && !admits0221) {
    relations.delete('lost');
    relations.delete('found');
  }

  return Object.freeze([...relations].sort());
}

function getEditionContainerTypes(
  notationId: string,
  edition: '0.2.8' | '0.2.9' | '0.2.14' | '0.2.17' | '0.2.21',
  nodeTypes: readonly string[],
): readonly string[] {
  const admits0214 = editionAdmits0214(edition);
  if (notationId === 'infrastructure' && !admits0214) return Object.freeze([]);
  const admits0217 = editionAdmits0217(edition);
  const admits0221 = editionAdmits0221(edition);
  const candidates = new Set<string>(['group', ...nodeTypes, ...EXTRA_CONTAINER_CANDIDATES]);
  const containers: string[] = [];
  for (const candidate of candidates) {
    if (isContainerKind028(notationId, candidate, admits0214, admits0217, admits0221)) {
      containers.push(candidate);
    }
  }
  return Object.freeze(containers.sort());
}

/**
 * Edition-aware vocabulary snapshot for a notation (defaults to edition `'0.2.21'`).
 * Returns `undefined` when `notationId` is not a registered notation.
 */
export function getNotationVocabulary(
  notationId: string,
  edition?: string,
): NotationVocabulary | undefined {
  const notation = notationMap.get(notationId);
  if (!notation) return undefined;
  const effectiveEdition = normalizeVocabularyEdition(edition);
  const cacheKey = `${notationId}@${effectiveEdition}`;
  const cached = vocabularyCache.get(cacheKey);
  if (cached) return cached;

  const rawTypeWordMap = getNotationTypeWordMap0221(notationId, effectiveEdition);
  const typeWordMap: Record<string, string> = Object.assign(
    Object.create(null) as Record<string, string>,
    rawTypeWordMap,
  );
  const nodeTypes = Object.freeze(Object.keys(typeWordMap).sort());
  const symbols = Object.freeze([...getEditionSymbols0221(notationId, effectiveEdition)]);

  const symbolVariants: Record<string, readonly string[]> = Object.create(null) as Record<string, readonly string[]>;
  const snapshotSymbols = symbols.length > 0
    ? installedCatalogSnapshotForEdition(notationId, effectiveEdition).symbols
    : undefined;
  for (const symbolId of symbols) {
    const variants = snapshotSymbols?.get(symbolId)?.variants;
    if (variants) {
      const names = Object.keys(variants);
      if (names.length > 0) {
        symbolVariants[symbolId] = Object.freeze(names);
      }
    }
  }

  const vocabulary: NotationVocabulary = Object.freeze({
    notationId,
    edition: effectiveEdition,
    nodeTypes,
    typeWordMap: Object.freeze(typeWordMap),
    symbols,
    symbolVariants: Object.freeze(symbolVariants),
    relations: getEditionRelations(notation, effectiveEdition),
    containerTypes: getEditionContainerTypes(notationId, effectiveEdition, nodeTypes),
  });
  vocabularyCache.set(cacheKey, vocabulary);
  return vocabulary;
}

/**
 * Notation registry implementation
 */
export const notationRegistry: NotationRegistry = {
  get(id: string): NotationDefinition | undefined {
    return notationMap.get(id);
  },

  getAll(): NotationDefinition[] {
    return allNotations;
  },

  has(id: string): boolean {
    return notationMap.has(id);
  },

  getVocabulary(notationId: string, edition?: string): NotationVocabulary | undefined {
    return getNotationVocabulary(notationId, edition);
  },
};

/**
 * Get a notation by ID (convenience function)
 */
export function getNotation(id: string): NotationDefinition | undefined {
  return notationRegistry.get(id);
}

/**
 * Get all available notations
 */
export function getAllNotations(): NotationDefinition[] {
  return notationRegistry.getAll();
}

/** Diagram types offered for new visual Coral 0.2.8 documents. Character-only,
 * research and older catalogs remain installed without becoming visual types. */
export function getAvailableNotations028(): NotationDefinition[] {
  const editions = HEADER_MANIFEST_028['0.2.8'];
  return allNotations.filter((notation) => {
    const edition = editions?.[notation.id];
    return edition !== undefined && edition.enabled !== false && notation.id !== 'uml-state';
  });
}

/** Diagram types offered for new visual Coral 0.2.14 documents (includes Crow's Foot ERD and infrastructure). */
export function getAvailableNotations0214(): NotationDefinition[] {
  const editions = HEADER_MANIFEST_028['0.2.14'];
  return allNotations.filter((notation) => {
    const edition = editions?.[notation.id];
    return edition !== undefined && edition.enabled !== false && notation.id !== 'uml-state';
  });
}

/** Diagram types offered for new visual Coral 0.2.17 documents (includes visual UML State). */
export function getAvailableNotations0217(): NotationDefinition[] {
  const editions = HEADER_MANIFEST_028['0.2.17'];
  return allNotations.filter((notation) => {
    const edition = editions?.[notation.id];
    return edition !== undefined && edition.enabled !== false;
  });
}

/** Diagram types offered for new visual Coral 0.2.21 documents. */
export function getAvailableNotations0221(): NotationDefinition[] {
  const editions = HEADER_MANIFEST_028['0.2.21'];
  return allNotations.filter((notation) => {
    const edition = editions?.[notation.id];
    return edition !== undefined && edition.enabled !== false;
  });
}

// Re-export individual notations
export { blockNotation } from './block.js';
export { flowchartNotation } from './flowchart.js';
export { bpmnNotation } from './bpmn.js';
export { erdNotation } from './erd.js';
export { codeNotation } from './code.js';
export { architectureNotation } from './architecture.js';
export { infrastructureNotation } from './infrastructure.js';
export { aimlNotation } from './aiml.js';
export { dataEngineeringNotation } from './data-engineering.js';
export { sketchNotation } from './sketch.js';
export { umlClassNotation, umlSequenceNotation } from './uml.js';
export { umlStateNotation } from './state.js';
