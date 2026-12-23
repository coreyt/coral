import {
  approvedNotationTypeWords028,
  installedCatalogSnapshotForEdition,
  notationRegistry,
  resolveNotationNode028,
  type CatalogSnapshot028,
} from '@coral-viz/render';
import { editionAdmits0214 } from '@coral-viz/language';

export type NotationType =
  | 'block'
  | 'architecture'
  | 'infrastructure'
  | 'flowchart'
  | 'bpmn'
  | 'erd'
  | 'code'
  | 'aiml'
  | 'data-engineering'
  | 'sketch'
  | 'uml-class'
  | 'uml-sequence'
  | 'uml-state';

const DEFAULT_EDITION = '0.2.17';

const baseAliases = (
  service: string,
  database: string,
  module: string,
  externalApi: string,
  actor: string,
  group: string,
): Record<string, string> => ({
  service, database, module, external_api: externalApi, actor, group,
});

/**
 * Legacy GraphIR 3 interchange aliases retained only when an edition does not
 * replace them (e.g. `load_balancer`, `vector_store`, `feature_store`, `label`,
 * and base-alias mappings used by older LLM prompts/lint and importers).
 */
const INTERCHANGE_TYPE_ALIASES: Readonly<Partial<Record<NotationType, Readonly<Record<string, string>>>>> = {
  block: {
    block: 'block-unit',
  },
  architecture: {
    queue: 'arch-queue',
    load_balancer: 'arch-load-balancer',
    cdn: 'arch-cdn',
    storage: 'arch-storage',
    function: 'arch-function',
    label: 'arch-annotation',
    ...baseAliases('arch-service', 'arch-database', 'arch-service', 'arch-external-api', 'arch-actor', 'arch-container'),
  },
  flowchart: {
    process: 'flowchart-process',
    decision: 'flowchart-decision',
    terminal: 'flowchart-terminal',
    document: 'flowchart-document',
    label: 'flowchart-annotation',
    ...baseAliases('flowchart-process', 'flowchart-predefined', 'flowchart-decision', 'flowchart-io', 'flowchart-terminal', 'flowchart-connector'),
  },
  bpmn: {
    startEvent: 'bpmn-start-event',
    endEvent: 'bpmn-end-event',
    task: 'bpmn-task',
    exclusiveGateway: 'bpmn-gateway-exclusive',
    parallelGateway: 'bpmn-gateway-parallel',
    process: 'bpmn-task',
    decision: 'bpmn-gateway-exclusive',
    terminal: 'bpmn-end-event',
    event: 'bpmn-intermediate-event',
    subprocess: 'bpmn-subprocess',
    document: 'bpmn-data-object',
    label: 'bpmn-annotation',
    ...baseAliases('bpmn-task', 'bpmn-data-store', 'bpmn-gateway-exclusive', 'bpmn-task', 'bpmn-start-event', 'bpmn-pool'),
  },
  code: {
    function: 'code-function',
    method: 'code-function',
    class: 'code-class',
    interface: 'code-type',
    module: 'code-module',
    external_module: 'code-external',
    type_alias: 'code-type',
    variable: 'code-variable',
    constant: 'code-variable',
    property: 'code-variable',
    struct: 'code-class',
    namespace: 'code-namespace',
    label: 'code-comment',
    ...baseAliases('code-function', 'code-module', 'code-module', 'code-external', 'code-external', 'code-module'),
  },
  aiml: {
    model: 'aiml-model',
    llm: 'aiml-llm',
    dataset: 'aiml-dataset',
    vector_store: 'aiml-vector-store',
    embedding: 'aiml-embedding',
    training: 'aiml-training',
    inference: 'aiml-inference',
    feature_store: 'aiml-feature-store',
    gpu: 'aiml-gpu',
    agent: 'aiml-agent',
    prompt: 'aiml-prompt',
    guardrail: 'aiml-guardrail',
    evaluator: 'aiml-evaluator',
    retriever: 'aiml-retriever',
    memory: 'aiml-memory',
    tool: 'aiml-tool',
    label: 'aiml-annotation',
    ...baseAliases('aiml-model', 'aiml-vector-store', 'aiml-tool', 'aiml-tool', 'aiml-agent', 'aiml-agent'),
  },
  'data-engineering': {
    source: 'data-source',
    sink: 'data-sink',
    transform: 'data-transform',
    lake: 'data-lake',
    warehouse: 'data-warehouse',
    stream: 'data-stream',
    batch: 'data-batch',
    quality: 'data-quality',
    schema: 'data-schema',
    catalog: 'data-catalog',
    cdc: 'data-cdc',
    dashboard: 'data-dashboard',
    pipeline: 'data-pipeline',
    label: 'data-annotation',
    ...baseAliases('data-transform', 'data-warehouse', 'data-pipeline', 'data-source', 'data-source', 'data-pipeline'),
  },
  sketch: {
    step: 'sketch-step',
    label: 'sketch-label',
    box: 'sketch-box',
    decision: 'sketch-decision',
    circle: 'sketch-circle',
    cloud: 'sketch-cloud',
    group: 'sketch-group',
    ...baseAliases('sketch-step', 'sketch-box', 'sketch-box', 'sketch-cloud', 'sketch-circle', 'sketch-group'),
  },
  'uml-class': {
    class: 'uml-class',
    interface: 'uml-interface',
    enum: 'uml-enum',
  },
  'uml-sequence': {
    participant: 'uml-participant',
    actor: 'uml-actor',
  },
};

/** Legacy Chen ERD aliases restricted strictly to explicit 0.2.8 lookups. */
const LEGACY_CHEN_ERD_028_ALIASES: Readonly<Record<string, string>> = {
  ...baseAliases('erd-entity', 'erd-entity', 'erd-attribute', 'erd-entity', 'erd-entity', 'erd-entity'),
  relationship: 'erd-relationship',
  property: 'erd-attribute',
  type_alias: 'erd-cardinality',
  decision: 'erd-isa',
  label: 'erd-note',
};

/** Fallback semantic types for catalog symbols that have no standalone approved type word. */
const SYMBOL_FALLBACK_TYPES: Readonly<Partial<Record<NotationType, Readonly<Record<string, string>>>>> = {
  architecture: {
    'arch-external-api': 'external_api',
    'arch-annotation': 'label',
    'arch-container': 'group',
  },
  flowchart: {
    'flowchart-predefined': 'database',
    'flowchart-connector': 'group',
    'flowchart-annotation': 'label',
  },
  bpmn: {
    'bpmn-intermediate-event': 'event',
    'bpmn-subprocess': 'subprocess',
    'bpmn-gateway-inclusive': 'decision',
    'bpmn-gateway-event': 'decision',
    'bpmn-data-object': 'document',
    'bpmn-data-store': 'database',
    'bpmn-pool': 'group',
    'bpmn-lane': 'group',
    'bpmn-annotation': 'label',
  },
  erd: {
    'erd-entity': 'entity',
    'erd-relationship': 'relationship',
    'erd-attribute': 'property',
    'erd-cardinality': 'type_alias',
    'erd-isa': 'decision',
    'erd-note': 'label',
  },
};

const hasOwn = (record: object, key: string): boolean => Object.prototype.hasOwnProperty.call(record, key);

function own(record: Readonly<Record<string, string>> | undefined, key: string): string | undefined {
  return record !== undefined && hasOwn(record, key) ? record[key] : undefined;
}

interface EditionSemantics {
  readonly typeSymbols: Record<string, string>;
  readonly symbolTypes: Record<string, string>;
}

const semanticsCache = new Map<string, EditionSemantics>();

function buildSemantics(notation: string, edition: string): EditionSemantics | undefined {
  const vocabulary = notationRegistry.getVocabulary(notation, edition);
  if (!vocabulary) return undefined;
  const cacheKey = `${vocabulary.notationId}@${vocabulary.edition}`;
  const cached = semanticsCache.get(cacheKey);
  if (cached) return cached;

  const id = vocabulary.notationId as NotationType;
  const catalogWords = vocabulary.typeWordMap;
  const admits0214 = editionAdmits0214(vocabulary.edition);
  const typeSymbols: Record<string, string> = {};

  if (id === 'erd' && !admits0214) {
    Object.assign(typeSymbols, LEGACY_CHEN_ERD_028_ALIASES);
  } else {
    Object.assign(typeSymbols, INTERCHANGE_TYPE_ALIASES[id] ?? {});
  }
  // Catalog-approved type words always take precedence over interchange aliases.
  Object.assign(typeSymbols, catalogWords);

  const symbolTypes: Record<string, string> = {};
  const admittedSymbols = new Set(vocabulary.symbols);

  // Prefer canonical catalog words (excluding `group` when a symbol has a more specific word).
  for (const [word, symbolId] of Object.entries(catalogWords)) {
    if (!hasOwn(symbolTypes, symbolId)) {
      symbolTypes[symbolId] = word;
    } else if (symbolTypes[symbolId] === 'group' && word !== 'group') {
      symbolTypes[symbolId] = word;
    }
  }
  // Fill remaining symbols from explicit fallback mappings (for keyed `[symbol: "..."]` selection).
  for (const [symbolId, fallback] of Object.entries(SYMBOL_FALLBACK_TYPES[id] ?? {})) {
    if (!hasOwn(symbolTypes, symbolId) && (admittedSymbols.size === 0 || admittedSymbols.has(symbolId))) {
      if (id === 'erd' && !admits0214 && symbolId === 'erd-entity') {
        symbolTypes[symbolId] = 'database';
      } else {
        symbolTypes[symbolId] = fallback;
      }
    }
  }
  // Fill any symbol only reachable via interchange aliases.
  for (const [word, symbolId] of Object.entries(typeSymbols)) {
    if (!hasOwn(symbolTypes, symbolId)) {
      symbolTypes[symbolId] = word;
    }
  }

  const built: EditionSemantics = { typeSymbols, symbolTypes };
  semanticsCache.set(cacheKey, built);
  return built;
}

/** Edition-aware symbol lookup derived from @coral-viz/render catalog (defaults to '0.2.17'). */
export function symbolForSemanticType(
  semanticType: string,
  notation: string,
  edition = DEFAULT_EDITION,
): string | undefined {
  return own(buildSemantics(notation, edition)?.typeSymbols, semanticType);
}

/** The narrower implicit spelling set used by the staged 0.2.8 language. */
export function approvedImplicitSymbol028(semanticType: string, notation: string): string | undefined {
  if (!approvedNotationTypeWords028(notation).includes(semanticType)) return undefined;
  return effectiveSymbolId({ type: semanticType }, notation, undefined, '0.2.8');
}

export function semanticTypeForSymbol(
  symbolId: string,
  notation: string,
  edition = DEFAULT_EDITION,
): string | undefined {
  return own(buildSemantics(notation, edition)?.symbolTypes, symbolId);
}

/**
 * The semantic type a prompt or lint surface may advertise for a symbol: only
 * when that type projects back to the same symbol. `symbolTypes` stays
 * many-to-one for palette creation; this guard keeps advertised claims true.
 */
export function advertisedSemanticTypeForSymbol(
  symbolId: string,
  notation: string,
  edition = DEFAULT_EDITION,
): string | undefined {
  const current = buildSemantics(notation, edition);
  const semanticType = own(current?.symbolTypes, symbolId);
  return semanticType !== undefined && effectiveSymbolId({ type: semanticType }, notation, undefined, edition) === symbolId
    ? semanticType : undefined;
}

/** Edition-aware semantic type vocabulary derived from catalog (defaults to '0.2.17'). */
export function getSemanticTypesForNotation(
  notation: string,
  edition = DEFAULT_EDITION,
): string[] {
  return Object.keys(buildSemantics(notation, edition)?.typeSymbols ?? {});
}

/** A `local.` symbol resolves only through its document catalog; without one it stays unresolved. */
export function effectiveSymbolId(
  node: { type: string; symbol?: string },
  notation: string,
  catalog?: CatalogSnapshot028,
  edition = DEFAULT_EDITION,
): string | undefined {
  if (!notationRegistry.has(notation)) return undefined;
  const resolvedCatalog = catalog ?? installedCatalogSnapshotForEdition(notation, edition);
  return resolveNotationNode028({ id: '', type: node.type, ...('symbol' in node ? { symbol: node.symbol } : {}) },
    notation, resolvedCatalog).effectiveSymbolId;
}
