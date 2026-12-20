import { describe, expect, it } from 'vitest';
import { getEditionSymbols0221 } from '@coral-viz/render';
import { notationRegistry } from '@coral-viz/viz';
import { KNOWN_NODE_TYPES } from '../src/parsers';
import {
  approvedImplicitSymbol028,
  advertisedSemanticTypeForSymbol,
  effectiveSymbolId,
  getSemanticTypesForNotation,
  semanticTypeForSymbol,
  symbolForSemanticType,
} from '../src/notationSemantics';

describe('notation semantic and symbol mapping', () => {
  it('uses the shared U1 interpretation for symbol-less nodes', () => {
    expect(effectiveSymbolId({ type: 'service' }, 'architecture')).toBe('arch-service');
    expect(effectiveSymbolId({ type: 'service' }, 'flowchart')).toBeUndefined();
    expect(effectiveSymbolId({ type: 'event' }, 'bpmn')).toBeUndefined();
    expect(effectiveSymbolId({ type: 'decision' }, 'flowchart')).toBe('flowchart-decision');
  });

  it('offers only implicit words that the shared U1 resolver actually maps', () => {
    expect(approvedImplicitSymbol028('service', 'flowchart')).toBeUndefined();
    expect(approvedImplicitSymbol028('module', 'flowchart')).toBeUndefined();
    expect(approvedImplicitSymbol028('event', 'bpmn')).toBeUndefined();
    expect(approvedImplicitSymbol028('io', 'flowchart')).toBe('flowchart-io');
    for (const notation of notationRegistry.getAll()) {
      for (const word of getSemanticTypesForNotation(notation.id)) {
        const approved = approvedImplicitSymbol028(word, notation.id);
        if (approved !== undefined) expect(approved).toBe(effectiveSymbolId({ type: word }, notation.id));
      }
    }
  });

  it('assigns portable semantic types to the newly reachable symbols', () => {
    const expected = {
      architecture: {
        'arch-queue': 'queue', 'arch-load-balancer': 'loadBalancer',
        'arch-cdn': 'cdn', 'arch-storage': 'storage',
      },
      flowchart: { 'flowchart-document': 'document' },
      bpmn: {
        'bpmn-intermediate-event': 'event', 'bpmn-subprocess': 'subprocess',
        'bpmn-data-object': 'document',
      },
      erd: { 'erd-relationship': 'relationship', 'erd-weak-entity': 'weakEntity', 'erd-view': 'view' },
      block: { 'block-rounded': 'rounded', 'block-diamond': 'diamond' },
      aiml: { 'aiml-vector-store': 'vectorStore', 'aiml-feature-store': 'featureStore' },
      'uml-state': { 'uml-state-initial': 'initial', 'uml-state-composite': 'composite' },
    } as const;
    for (const [notation, symbols] of Object.entries(expected)) {
      for (const [symbol, type] of Object.entries(symbols)) {
        const edition = symbol === 'erd-relationship' ? '0.2.8' : '0.2.17';
        expect(semanticTypeForSymbol(symbol, notation, edition)).toBe(type);
        expect(symbolForSemanticType(type, notation, edition)).toBe(symbol);
      }
    }
  });

  it('partitions the catalog into default type pairs and explicit symbol pairs', () => {
    for (const notation of notationRegistry.getAll()) {
      for (const symbol of getEditionSymbols0221(notation.id, '0.2.17')) {
        const semanticType = semanticTypeForSymbol(symbol, notation.id)!;
        const advertised = advertisedSemanticTypeForSymbol(symbol, notation.id);
        if (advertised === undefined) {
          expect(effectiveSymbolId({ type: semanticType }, notation.id), `${notation.id}.${symbol}`)
            .not.toBe(symbol);
        } else {
          expect(advertised).toBe(semanticType);
          expect(effectiveSymbolId({ type: advertised }, notation.id)).toBe(symbol);
        }
      }
    }
  });

  it('is total for every advertised symbol and parser-recognized in reverse', () => {
    for (const notation of notationRegistry.getAll()) {
      for (const symbol of getEditionSymbols0221(notation.id, '0.2.17')) {
        const semanticType = semanticTypeForSymbol(symbol, notation.id);
        expect(semanticType, `${notation.id}.${symbol}`).toBeDefined();
        expect(KNOWN_NODE_TYPES.has(semanticType!) ||
          effectiveSymbolId({ type: semanticType! }, notation.id) === symbol ||
          approvedImplicitSymbol028(semanticType!, notation.id) === symbol,
        `${notation.id}.${symbol}.${semanticType}`).toBe(true);
      }
      for (const semanticType of getSemanticTypesForNotation(notation.id)) {
        const symbol = symbolForSemanticType(semanticType, notation.id);
        const allSymbols = [...notation.symbols, ...(notation.symbols0214 ?? []), ...(notation.symbols0217 ?? [])];
        expect(allSymbols, `${notation.id}.${semanticType}.${symbol}`).toContain(symbol);
      }
    }
    for (const retired of ['erd-relationship', 'erd-attribute', 'erd-isa', 'erd-cardinality'] as const) {
      expect(semanticTypeForSymbol(retired, 'erd'), `0.2.17:erd.${retired}`).toBeUndefined();
      expect(semanticTypeForSymbol(retired, 'erd', '0.2.8'), `0.2.8:erd.${retired}`).toBeDefined();
    }
  });

  it('never fabricates a catalog id for unknown notation or semantic type', () => {
    expect(symbolForSemanticType('not-a-type', 'flowchart')).toBeUndefined();
    expect(symbolForSemanticType('service', 'not-a-notation')).toBeUndefined();
    expect(semanticTypeForSymbol('not-a-symbol', 'flowchart')).toBeUndefined();
    expect(getSemanticTypesForNotation('not-a-notation')).toEqual([]);
  });

  it('projects edition-aware approved profile words without generic cross-profile aliases', () => {
    const baseTypes = ['service', 'database', 'module', 'external_api', 'actor', 'group'] as const;
    const expected0217: Record<string, readonly (string | undefined)[]> = {
      block: [undefined, undefined, undefined, undefined, undefined, 'block-group'],
      architecture: ['arch-service', 'arch-database', undefined, undefined, 'arch-actor', 'arch-container'],
      infrastructure: [undefined, 'infra-database', undefined, undefined, undefined, undefined],
      flowchart: [undefined, undefined, undefined, undefined, undefined, undefined],
      bpmn: [undefined, undefined, undefined, undefined, undefined, undefined],
      erd: [undefined, undefined, undefined, undefined, undefined, undefined],
      code: [undefined, undefined, 'code-module', undefined, undefined, undefined],
      aiml: [undefined, undefined, undefined, undefined, undefined, undefined],
      'data-engineering': [undefined, undefined, undefined, undefined, undefined, undefined],
      sketch: [undefined, undefined, undefined, undefined, undefined, 'sketch-group'],
      'uml-class': [undefined, undefined, undefined, undefined, undefined, undefined],
      'uml-sequence': [undefined, undefined, undefined, undefined, 'uml-actor', undefined],
      'uml-state': [undefined, undefined, undefined, undefined, undefined, 'uml-state-composite'],
    };
    const expected028: Record<string, readonly (string | undefined)[]> = {
      block: [undefined, undefined, undefined, undefined, undefined, undefined],
      architecture: ['arch-service', 'arch-database', undefined, undefined, 'arch-actor', undefined],
      infrastructure: [undefined, 'infra-database', undefined, undefined, undefined, undefined],
      flowchart: [undefined, undefined, undefined, undefined, undefined, undefined],
      bpmn: [undefined, undefined, undefined, undefined, undefined, undefined],
      erd: [undefined, undefined, undefined, undefined, undefined, undefined],
      code: [undefined, undefined, undefined, undefined, undefined, undefined],
      aiml: [undefined, undefined, undefined, undefined, undefined, undefined],
      'data-engineering': [undefined, undefined, undefined, undefined, undefined, undefined],
      sketch: [undefined, undefined, undefined, undefined, undefined, undefined],
      'uml-class': [undefined, undefined, undefined, undefined, undefined, undefined],
      'uml-sequence': [undefined, undefined, undefined, undefined, 'uml-actor', undefined],
      'uml-state': [undefined, undefined, undefined, undefined, undefined, undefined],
    };
    for (const notation of notationRegistry.getAll()) {
      const actual0217 = baseTypes.map((type) => effectiveSymbolId({ type }, notation.id));
      expect(actual0217, `0.2.17:${notation.id}`).toEqual(expected0217[notation.id]);
      const allSymbols = [...notation.symbols, ...(notation.symbols0214 ?? []), ...(notation.symbols0217 ?? [])];
      for (const symbol of actual0217) if (symbol) expect(allSymbols, `${notation.id}.${symbol}`).toContain(symbol);

      const actual028 = baseTypes.map((type) => effectiveSymbolId({ type }, notation.id, undefined, '0.2.8'));
      expect(actual028, `0.2.8:${notation.id}`).toEqual(expected028[notation.id]);
    }
  });

  it.each(['__proto__', 'constructor', 'toString'])(
    'does not resolve inherited object key %s as a notation, type, or symbol',
    (key) => {
      expect(effectiveSymbolId({ type: 'service' }, key)).toBeUndefined();
      expect(effectiveSymbolId({ type: key }, 'flowchart')).toBeUndefined();
      expect(symbolForSemanticType('service', key)).toBeUndefined();
      expect(symbolForSemanticType(key, 'flowchart')).toBeUndefined();
      expect(semanticTypeForSymbol('flowchart-process', key)).toBeUndefined();
      expect(semanticTypeForSymbol(key, 'flowchart')).toBeUndefined();
      expect(advertisedSemanticTypeForSymbol(key, 'flowchart')).toBeUndefined();
      expect(getSemanticTypesForNotation(key)).toEqual([]);
    },
  );
});
