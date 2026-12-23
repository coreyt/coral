import { describe, expect, it } from 'vitest';
import {
  editionAdmits0214,
  editionAdmits0217,
  editionAdmits0221,
  isContainerKind028,
  KNOWN_RELATIONS_0214,
} from '@coral-viz/language';
import {
  getEditionSymbols0221,
  getNotationTypeWordMap0221,
  getNotationVocabulary,
  notationCatalogIdentity028,
  notationCatalogIdentity0214,
  notationCatalogIdentity0217,
  notationCatalogIdentity0221,
  notationRegistry,
  symbolRegistry,
  type NotationVocabulary,
} from '../src/index.js';

const NORMALIZED_EDITIONS = ['0.2.8', '0.2.9', '0.2.14', '0.2.17', '0.2.21'] as const;

describe('NotationVocabulary (Slice 10 vocabulary foundation)', () => {
  it('exposes getNotationVocabulary and notationRegistry.getVocabulary with default edition 0.2.21', () => {
    const viaFn: NotationVocabulary | undefined = getNotationVocabulary('uml-state');
    const viaRegistry: NotationVocabulary | undefined = notationRegistry.getVocabulary('uml-state');

    expect(viaFn).toBeDefined();
    expect(viaRegistry).toEqual(viaFn);
    expect(viaFn?.notationId).toBe('uml-state');
    expect(viaFn?.edition).toBe('0.2.21');
    expect(viaFn?.nodeTypes).toContain('deepHistory');
    expect(viaFn?.nodeTypes).toContain('region');
  });

  it('normalizes editions to 0.2.8 | 0.2.9 | 0.2.14 | 0.2.17 | 0.2.21', () => {
    expect(getNotationVocabulary('flowchart')?.edition).toBe('0.2.21');
    expect(getNotationVocabulary('flowchart', '0.2.21')?.edition).toBe('0.2.21');
    expect(getNotationVocabulary('flowchart', '0.2.23')?.edition).toBe('0.2.21');
    expect(getNotationVocabulary('flowchart', '0.2.17')?.edition).toBe('0.2.17');
    expect(getNotationVocabulary('flowchart', '0.2.19')?.edition).toBe('0.2.17');
    expect(getNotationVocabulary('flowchart', '0.2.14')?.edition).toBe('0.2.14');
    expect(getNotationVocabulary('flowchart', '0.2.16')?.edition).toBe('0.2.14');
    expect(getNotationVocabulary('flowchart', '0.2.9')?.edition).toBe('0.2.9');
    expect(getNotationVocabulary('flowchart', '0.2.12')?.edition).toBe('0.2.9');
    expect(getNotationVocabulary('flowchart', '0.2.8')?.edition).toBe('0.2.8');
    expect(getNotationVocabulary('flowchart', '0.2.7')?.edition).toBe('0.2.8');
    expect(getNotationVocabulary('flowchart', 'invalid')?.edition).toBe('0.2.8');
  });

  it.each(['not-a-notation', '', '__proto__', 'constructor', 'toString'])(
    'returns undefined for unknown or prototype notation key %j',
    (key) => {
      expect(getNotationVocabulary(key)).toBeUndefined();
      expect(notationRegistry.getVocabulary(key, '0.2.17')).toBeUndefined();
    },
  );

  it('matches catalog typeWordMap, sorted unique nodeTypes, symbols, and symbolVariants across all 13 notations and editions', () => {
    const notations = notationRegistry.getAll();
    expect(notations).toHaveLength(13);

    for (const notation of notations) {
      for (const edition of NORMALIZED_EDITIONS) {
        const vocab = getNotationVocabulary(notation.id, edition);
        expect(vocab, `${notation.id}@${edition}`).toBeDefined();
        expect(vocab!.notationId).toBe(notation.id);
        expect(vocab!.edition).toBe(edition);

        const expectedMap = getNotationTypeWordMap0221(notation.id, edition);
        expect(Object.assign({}, vocab!.typeWordMap), `${notation.id}@${edition} typeWordMap`).toEqual(expectedMap);
        expect(Object.keys(vocab!.typeWordMap), `${notation.id}@${edition} typeWordMap order`).toEqual(Object.keys(expectedMap));
        expect(vocab!.nodeTypes, `${notation.id}@${edition} nodeTypes`).toEqual(Object.keys(expectedMap).sort());

        const expectedSymbols = getEditionSymbols0221(notation.id, edition);
        expect(vocab!.symbols, `${notation.id}@${edition} symbols`).toEqual(expectedSymbols);

        const expectedVariants: Record<string, string[]> = {};
        for (const symbolId of expectedSymbols) {
          const variants = symbolRegistry.get(symbolId)?.variants;
          if (variants && Object.keys(variants).length > 0) {
            expectedVariants[symbolId] = Object.keys(variants);
          }
        }
        expect(Object.assign({}, vocab!.symbolVariants), `${notation.id}@${edition} symbolVariants`).toEqual(expectedVariants);
      }
    }
  });

  it('uses null-prototype frozen records for typeWordMap and symbolVariants so prototype keys resolve to undefined', () => {
    const prototypeKeys = ['__proto__', 'constructor', 'toString'] as const;
    for (const notation of notationRegistry.getAll()) {
      for (const edition of NORMALIZED_EDITIONS) {
        const vocab = getNotationVocabulary(notation.id, edition)!;
        expect(Object.getPrototypeOf(vocab.typeWordMap), `${notation.id}@${edition} typeWordMap proto`).toBeNull();
        expect(Object.getPrototypeOf(vocab.symbolVariants), `${notation.id}@${edition} symbolVariants proto`).toBeNull();
        for (const key of prototypeKeys) {
          expect(vocab.typeWordMap[key], `${notation.id}@${edition} typeWordMap[${key}]`).toBeUndefined();
          expect(vocab.symbolVariants[key], `${notation.id}@${edition} symbolVariants[${key}]`).toBeUndefined();
        }
      }
    }
  });

  it('gates symbol variants and type words by edition (ERD Chen vs Crow\'s Foot, infrastructure, uml-state, uml-class)', () => {
    const erd028 = getNotationVocabulary('erd', '0.2.8')!;
    const erd0214 = getNotationVocabulary('erd', '0.2.14')!;
    expect(erd028.symbolVariants['erd-relationship']).toEqual(['identifying']);
    expect(erd028.symbolVariants['erd-attribute']).toEqual(['primary-key', 'derived', 'multivalued', 'composite']);
    expect(erd0214.symbolVariants['erd-relationship']).toBeUndefined();
    expect(erd0214.symbolVariants['erd-attribute']).toBeUndefined();
    expect(erd0214.nodeTypes).toContain('weakEntity');
    expect(erd0214.nodeTypes).not.toContain('relationship');

    const infra028 = getNotationVocabulary('infrastructure', '0.2.8')!;
    const infra0214 = getNotationVocabulary('infrastructure', '0.2.14')!;
    expect(infra028.nodeTypes).toEqual([]);
    expect(infra028.symbols).toEqual([]);
    expect(Object.assign({}, infra028.symbolVariants)).toEqual({});
    expect(infra028.relations).toEqual([]);
    expect(infra028.containerTypes).toEqual([]);
    expect(infra0214.symbolVariants['infra-boundary']).toEqual(['public', 'private', 'vpc', 'region', 'cluster']);

    const state0214 = getNotationVocabulary('uml-state', '0.2.14')!;
    const state0217 = getNotationVocabulary('uml-state', '0.2.17')!;
    const state0221 = getNotationVocabulary('uml-state', '0.2.21')!;
    expect(state0214.nodeTypes).toEqual([]);
    expect(state0217.nodeTypes).toContain('composite');
    expect(state0217.nodeTypes).not.toContain('history');
    expect(state0221.nodeTypes).toContain('history');
    expect(state0221.nodeTypes).toContain('region');

    const class0217 = getNotationVocabulary('uml-class', '0.2.17')!;
    const class0221 = getNotationVocabulary('uml-class', '0.2.21')!;
    expect(class0217.nodeTypes).not.toContain('note');
    expect(class0221.nodeTypes).toContain('note');
    expect(class0221.typeWordMap.note).toBe('uml-note');
  });

  it('computes edition-aware bracket relations without unwritable hyphenated forms', () => {
    for (const notation of notationRegistry.getAll()) {
      for (const edition of NORMALIZED_EDITIONS) {
        const vocab = getNotationVocabulary(notation.id, edition)!;
        for (const rel of vocab.relations) {
          expect(rel, `${notation.id}@${edition} relation "${rel}" must not contain hyphen`).not.toContain('-');
        }
        expect([...vocab.relations]).toEqual([...new Set(vocab.relations)].sort());
      }
    }

    // aiml camelCase forms (no data-flow / tool-use)
    expect(getNotationVocabulary('aiml', '0.2.8')!.relations).toEqual([
      'annotation', 'embedding', 'inference', 'training',
    ]);
    expect(getNotationVocabulary('aiml', '0.2.14')!.relations).toEqual([
      'annotation', 'dataFlow', 'embedding', 'inference', 'toolUse', 'training',
    ]);

    // data-engineering camelCase forms (batchFlow in 0.2.8+, streamFlow in 0.2.14+)
    expect(getNotationVocabulary('data-engineering', '0.2.8')!.relations).toEqual([
      'annotation', 'batchFlow', 'lineage', 'quality',
    ]);
    expect(getNotationVocabulary('data-engineering', '0.2.14')!.relations).toEqual([
      'annotation', 'batchFlow', 'lineage', 'quality', 'streamFlow',
    ]);

    // uml-sequence: lost/found only in 0.2.21+
    for (const ed of ['0.2.8', '0.2.9', '0.2.14', '0.2.17'] as const) {
      const rels = getNotationVocabulary('uml-sequence', ed)!.relations;
      expect(rels, `uml-sequence@${ed}`).toEqual(['async', 'create', 'destroy', 'return', 'sync']);
      expect(rels).not.toContain('lost');
      expect(rels).not.toContain('found');
    }
    expect(getNotationVocabulary('uml-sequence', '0.2.21')!.relations).toEqual([
      'async', 'create', 'destroy', 'found', 'lost', 'return', 'sync',
    ]);

    // uml-state: annotation only in 0.2.17+
    for (const ed of ['0.2.8', '0.2.9', '0.2.14'] as const) {
      expect(getNotationVocabulary('uml-state', ed)!.relations, `uml-state@${ed}`).toEqual(['transition']);
    }
    expect(getNotationVocabulary('uml-state', '0.2.17')!.relations).toEqual(['annotation', 'transition']);
    expect(getNotationVocabulary('uml-state', '0.2.21')!.relations).toEqual(['annotation', 'transition']);

    // uml-class: annotation only in 0.2.21+; generalization in 0.2.14+
    expect(getNotationVocabulary('uml-class', '0.2.8')!.relations).toEqual([
      'aggregation', 'association', 'composition', 'dependency', 'inheritance', 'realization',
    ]);
    expect(getNotationVocabulary('uml-class', '0.2.14')!.relations).toEqual([
      'aggregation', 'association', 'composition', 'dependency', 'generalization', 'inheritance', 'realization',
    ]);
    expect(getNotationVocabulary('uml-class', '0.2.17')!.relations).not.toContain('annotation');
    expect(getNotationVocabulary('uml-class', '0.2.21')!.relations).toEqual([
      'aggregation', 'annotation', 'association', 'composition', 'dependency', 'generalization', 'inheritance', 'realization',
    ]);

    // erd: Chen in 0.2.8, Crow's Foot in 0.2.14+
    expect(getNotationVocabulary('erd', '0.2.8')!.relations).toEqual([
      'annotation', 'attribute', 'inheritance', 'relationship',
    ]);
    expect(getNotationVocabulary('erd', '0.2.14')!.relations).toEqual([
      'annotation', 'identifying', 'nonIdentifying', 'relationship',
    ]);

    // block & architecture 0.2.8 vs 0.2.14+
    expect(getNotationVocabulary('block', '0.2.8')!.relations).toEqual(['flow']);
    expect(getNotationVocabulary('block', '0.2.14')!.relations).toEqual(['annotation', 'flow']);
    expect(getNotationVocabulary('architecture', '0.2.8')!.relations).toEqual([
      'annotation', 'async', 'bidirectional', 'data', 'sync',
    ]);
    expect(getNotationVocabulary('architecture', '0.2.14')!.relations).toEqual([
      'annotation', 'async', 'bidirectional', 'calls', 'data', 'reads', 'sync', 'uses', 'writes',
    ]);

    // 0.2.21 relations match KNOWN_RELATIONS_0214 across all 13 notations
    for (const notation of notationRegistry.getAll()) {
      const vocab = getNotationVocabulary(notation.id, '0.2.21')!;
      expect(vocab.relations, `0.2.21:${notation.id}`).toEqual(
        [...(KNOWN_RELATIONS_0214[notation.id] ?? [])].sort(),
      );
    }
  });

  it('computes edition-aware containerTypes aligned with isContainerKind028', () => {
    expect(getNotationVocabulary('uml-state', '0.2.8')!.containerTypes).toEqual(['group']);
    expect(getNotationVocabulary('uml-state', '0.2.14')!.containerTypes).toEqual(['group']);
    expect(getNotationVocabulary('uml-state', '0.2.17')!.containerTypes).toEqual(['composite', 'group']);
    expect(getNotationVocabulary('uml-state', '0.2.21')!.containerTypes).toEqual(['composite', 'group', 'region']);

    expect(getNotationVocabulary('architecture', '0.2.8')!.containerTypes).toEqual(['group']);
    expect(getNotationVocabulary('architecture', '0.2.14')!.containerTypes).toEqual([
      'boundary', 'containerBoundary', 'group', 'systemBoundary',
    ]);

    expect(getNotationVocabulary('infrastructure', '0.2.8')!.containerTypes).toEqual([]);
    expect(getNotationVocabulary('infrastructure', '0.2.14')!.containerTypes).toEqual([
      'account', 'availabilityZone', 'az', 'boundary', 'cloud', 'cluster',
      'group', 'namespace', 'project', 'region', 'resourceGroup',
      'securityGroup', 'subnet', 'subscription', 'vnet', 'vpc',
    ]);

    expect(getNotationVocabulary('flowchart', '0.2.21')!.containerTypes).toEqual(['group']);

    const knownKinds = new Set<string>([
      'group',
      'composite',
      'region',
      'boundary',
      'systemBoundary',
      'containerBoundary',
      'cloud',
      'account',
      'subscription',
      'project',
      'az',
      'availabilityZone',
      'vpc',
      'vnet',
      'subnet',
      'cluster',
      'securityGroup',
      'namespace',
      'resourceGroup',
      ...notationRegistry.getAll().flatMap((n) =>
        NORMALIZED_EDITIONS.flatMap((ed) => Object.keys(getNotationTypeWordMap0221(n.id, ed))),
      ),
    ]);

    for (const notation of notationRegistry.getAll()) {
      for (const edition of NORMALIZED_EDITIONS) {
        const vocab = getNotationVocabulary(notation.id, edition)!;
        const a14 = editionAdmits0214(edition);
        const a17 = editionAdmits0217(edition);
        const a21 = editionAdmits0221(edition);
        for (const kind of vocab.containerTypes) {
          expect(
            isContainerKind028(notation.id, kind, a14, a17, a21),
            `${notation.id}@${edition} containerType "${kind}"`,
          ).toBe(true);
        }
        if (notation.id === 'infrastructure' && !a14) {
          expect(vocab.containerTypes, `infrastructure@${edition}`).toEqual([]);
          continue;
        }
        const containerSet = new Set(vocab.containerTypes);
        for (const kind of knownKinds) {
          if (isContainerKind028(notation.id, kind, a14, a17, a21)) {
            expect(
              containerSet.has(kind),
              `${notation.id}@${edition} missing containerType "${kind}" admitted by isContainerKind028`,
            ).toBe(true);
          }
        }
      }
    }
  });

  it('returns frozen immutable objects without altering any frozen catalog digests', () => {
    const before = notationRegistry.getAll().map((n) => [
      n.id,
      notationCatalogIdentity028(n.id)?.digest,
      notationCatalogIdentity0214(n.id)?.digest,
      notationCatalogIdentity0217(n.id)?.digest,
      notationCatalogIdentity0221(n.id)?.digest,
    ]);

    for (const notation of notationRegistry.getAll()) {
      for (const edition of NORMALIZED_EDITIONS) {
        const vocab = getNotationVocabulary(notation.id, edition)!;
        expect(Object.isFrozen(vocab)).toBe(true);
        expect(Object.isFrozen(vocab.nodeTypes)).toBe(true);
        expect(Object.isFrozen(vocab.typeWordMap)).toBe(true);
        expect(Object.isFrozen(vocab.symbols)).toBe(true);
        expect(Object.isFrozen(vocab.symbolVariants)).toBe(true);
        for (const variants of Object.values(vocab.symbolVariants)) {
          expect(Object.isFrozen(variants)).toBe(true);
        }
        expect(Object.isFrozen(vocab.relations)).toBe(true);
        expect(Object.isFrozen(vocab.containerTypes)).toBe(true);
      }
    }

    const after = notationRegistry.getAll().map((n) => [
      n.id,
      notationCatalogIdentity028(n.id)?.digest,
      notationCatalogIdentity0214(n.id)?.digest,
      notationCatalogIdentity0217(n.id)?.digest,
      notationCatalogIdentity0221(n.id)?.digest,
    ]);
    expect(after).toEqual(before);
  });
});
