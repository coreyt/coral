import { describe, expect, it } from 'vitest';
import {
  formatDidYouMeanHint,
  HEADER_MANIFEST_028,
  levenshteinDistance,
  parseDocument028,
  suggestCandidates,
  type HeaderRuntime028,
} from '../src/index.js';

function runtime(): HeaderRuntime028 {
  const trustedDigests: Record<string, string> = {};
  for (const edition of Object.values(HEADER_MANIFEST_028)) {
    for (const entry of Object.values(edition)) {
      for (const catalog of entry.catalogs) {
        trustedDigests[`${catalog.id}@${catalog.version}`] = catalog.digest;
      }
    }
  }
  return { manifest: HEADER_MANIFEST_028, currentVersion: '0.2.8', trustedDigests };
}

const RT = runtime();
const read = (source: string) => parseDocument028(source, RT);

describe('didYouMean matcher & formatting helpers', () => {
  it('computes deterministic Levenshtein edit distances', () => {
    expect(levenshteinDistance('sync', 'sync')).toBe(0);
    expect(levenshteinDistance('trainng', 'training')).toBe(1);
    expect(levenshteinDistance('servce', 'service')).toBe(1);
    expect(levenshteinDistance('servcie', 'service')).toBe(2);
    expect(levenshteinDistance('', 'abc')).toBe(3);
  });

  it('matches case-insensitively and by bounded edit distance', () => {
    const candidates = ['dataFlow', 'training', 'inference', 'embedding', 'toolUse', 'annotation'];
    expect(suggestCandidates('TRAINING', candidates, { kind: 'relation', notation: 'aiml' })).toEqual(['training']);
    expect(suggestCandidates('trainng', candidates, { kind: 'relation', notation: 'aiml' })).toEqual(['training']);
    expect(suggestCandidates('data-flow', candidates, { kind: 'relation', notation: 'aiml' })).toEqual(['dataFlow']);
  });

  it('uses curated semantic aliases strictly filtered to the active candidate list', () => {
    const infraRelations = ['network', 'sync', 'async', 'data', 'dns', 'replication', 'monitoring', 'annotation'];
    expect(suggestCandidates('http', infraRelations, { kind: 'relation', notation: 'infrastructure' })[0]).toBe('sync');
    expect(suggestCandidates('kafka', infraRelations, { kind: 'relation', notation: 'infrastructure' })[0]).toBe('async');
    expect(suggestCandidates('sql', infraRelations, { kind: 'relation', notation: 'infrastructure' })[0]).toBe('data');
    // Alias targets not present in candidates must never be returned
    expect(suggestCandidates('http', ['network', 'dns'], { kind: 'relation', notation: 'infrastructure' }))
      .not.toContain('sync');
    expect(suggestCandidates('extends', ['generalization', 'inheritance', 'realization'], {
      kind: 'relation', notation: 'uml-class',
    })).toEqual(['generalization', 'inheritance']);
    expect(suggestCandidates('reply', ['sync', 'async', 'return'], {
      kind: 'relation', notation: 'uml-sequence',
    })).toEqual(['return']);
    expect(suggestCandidates('db', ['service', 'database', 'actor'], {
      kind: 'node-type', notation: 'architecture',
    })).toEqual(['database']);
    expect(suggestCandidates('db', ['process', 'decision'], {
      kind: 'node-type', notation: 'flowchart',
    })).toEqual([]);
  });

  it('handles JavaScript prototype keys safely without throwing or polluting suggestions', () => {
    const candidates = ['service', 'database', 'queue'];
    for (const key of ['constructor', '__proto__', 'toString', 'valueOf', 'hasOwnProperty']) {
      expect(() => suggestCandidates(key, candidates, { kind: 'relation', notation: 'infrastructure' })).not.toThrow();
      expect(() => suggestCandidates(key, candidates, { kind: 'node-type', notation: 'architecture' })).not.toThrow();
      expect(suggestCandidates(key, candidates, { kind: 'node-type', notation: 'architecture' })).toEqual([]);
    }
  });

  it('returns deterministic ordering regardless of input candidate order', () => {
    const a = suggestCandidates('trainng', ['annotation', 'training', 'dataFlow'], { kind: 'relation', notation: 'aiml' });
    const b = suggestCandidates('trainng', ['dataFlow', 'training', 'annotation'], { kind: 'relation', notation: 'aiml' });
    expect(a).toEqual(b);
  });

  it('formats actionable Did you mean hints and short valid-option lists', () => {
    expect(formatDidYouMeanHint('http', ['network', 'sync', 'async', 'data'], {
      kind: 'relation', notation: 'infrastructure', quote: 'bracket',
    })).toBe('Did you mean "[sync]"?');
    expect(formatDidYouMeanHint('db', ['service', 'database', 'actor'], {
      kind: 'node-type', notation: 'architecture', quote: 'double',
    })).toBe('Did you mean "database"?');
    expect(formatDidYouMeanHint('zzzzz', ['aws', 'azure', 'gcp', 'generic'], {
      kind: 'generic', quote: 'double', listValidThreshold: 6,
    })).toBe('Valid options: "aws", "azure", "gcp", "generic".');
    expect(formatDidYouMeanHint('zzzzz', ['a', 'b', 'c', 'd', 'e', 'f', 'g'], {
      kind: 'generic', quote: 'double', listValidThreshold: 6,
    })).toBeUndefined();
  });

  it('bounds edit distance on 10,000-char inputs in < 20ms and handles NaN maxDistance and separator-only inputs safely', () => {
    const hugeA = 'a'.repeat(10_000);
    const hugeB = 'b'.repeat(10_000);
    const start = performance.now();
    expect(suggestCandidates(hugeA, [hugeB, 'service', 'database'], { kind: 'node-type' })).toEqual([]);
    expect(performance.now() - start).toBeLessThan(20);

    expect(suggestCandidates('servce', ['service', 'database'], { maxDistance: Number.NaN })).toEqual([]);
    expect(suggestCandidates('---', ['___'])).toEqual([]);
    expect(suggestCandidates('pod', ['cluster', 'container', 'compute'], {
      kind: 'node-type', notation: 'infrastructure',
    })[0]).toBe('container');
  });
});

describe('parser candidate028 actionable Did you mean hints', () => {
  it('attaches Did you mean "[sync]"? for [http] in @diagram infrastructure without altering message prefix', () => {
    const doc = read([
      '@diagram infrastructure',
      '@coralVersion "0.2.21"',
      'web compute as "Web"',
      'api compute as "API"',
      'web -> api [http]',
    ].join('\n'));
    const diag = doc.syntax.diagnostics.find((d) => d.code === 'coral.relation.unknown');
    expect(diag).toBeDefined();
    expect(diag?.severity).toBe('warning');
    expect(diag?.message).toBe('Unknown infrastructure relation "http"');
    expect(diag?.hint).toBe('Did you mean "[sync]"?');
  });

  it('attaches Did you mean "[training]"? for [trainng] in @diagram aiml', () => {
    const doc = read([
      '@diagram aiml',
      '@coralVersion "0.2.21"',
      'ds dataset as "Data"',
      'm model as "Model"',
      'ds -> m [trainng]',
    ].join('\n'));
    const diag = doc.syntax.diagnostics.find((d) => d.code === 'coral.relation.unknown');
    expect(diag).toBeDefined();
    expect(diag?.message).toBe('Unknown aiml relation "trainng"');
    expect(diag?.hint).toBe('Did you mean "[training]"?');
  });

  it('attaches actionable hints to unknown provider, style term, connector end, UML modifier, and ERD column flag', () => {
    const badProvider = read('@diagram infrastructure\n@coralVersion "0.2.21"\nweb compute [provider: "gpc"]\n');
    const providerDiag = badProvider.syntax.diagnostics.find((d) => d.code === 'coral.infrastructure.provider.unknown');
    expect(providerDiag?.hint).toContain('gcp');

    const badStyle = read('@diagram architecture\n@coralVersion "0.2.21"\na service\nb service\na -> b [style: "dashd"]\n');
    const styleDiag = badStyle.syntax.diagnostics.find((d) => d.code === 'coral.style.term.unknown');
    expect(styleDiag?.hint).toContain('dashed');

    const badEnd = read('@diagram architecture\n@coralVersion "0.2.21"\na service\nb service\na -> b [secondEnd: filleArrow]\n');
    const endDiag = badEnd.syntax.diagnostics.find((d) => d.code === 'coral.syntax.connector.end-unknown');
    expect(endDiag?.hint).toContain('filledArrow');

    const badMod = read('@diagram uml-class\n@coralVersion "0.2.21"\nOrder class as "Order" {\n  attributes {\n    + id: string [statc]\n  }\n}\n');
    const modDiag = badMod.syntax.diagnostics.find((d) => d.code === 'coral.uml.modifier.unknown');
    expect(modDiag?.hint).toContain('static');

    const badFlag = read('@diagram erd\n@coralVersion "0.2.21"\nusers entity as "Users" {\n  columns {\n    id uuid [primary]\n  }\n}\n');
    const flagDiag = badFlag.syntax.diagnostics.find((d) => d.code === 'coral.erd.column.flag-unknown');
    expect(flagDiag?.hint).toBeDefined();
  });

  it('does not suggest "[annotation]" in editions before annotation was admitted for uml-class or uml-state', () => {
    const umlClass0217 = read([
      '@diagram uml-class',
      '@coralVersion "0.2.17"',
      'A class as "A"',
      'B class as "B"',
      'A -> B [note]',
    ].join('\n'));
    const classDiag = umlClass0217.syntax.diagnostics.find((d) => d.code === 'coral.relation.unknown');
    expect(classDiag).toBeDefined();
    expect(classDiag?.hint ?? '').not.toContain('annotation');

    const umlState0214 = read([
      '@diagram uml-state',
      '@coralVersion "0.2.14"',
      'a state as "A"',
      'b state as "B"',
      'a -> b [note]',
    ].join('\n'));
    const stateDiag = umlState0214.syntax.diagnostics.find((d) => d.code === 'coral.relation.unknown');
    expect(stateDiag).toBeDefined();
    expect(stateDiag?.hint ?? '').not.toContain('annotation');
  });
});
