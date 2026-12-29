import { describe, expect, it } from 'vitest';
import { notationRegistry } from '@coral-viz/render';
import {
  SUPPORTED_CORAL_EDITIONS,
  getCoralCompletions,
} from '../src/autocomplete/coralAutocomplete';

function completeAtCaret(
  sourceWithCaret: string,
  trigger: 'auto' | 'explicit' = 'auto',
  options?: { fallbackNotation?: string; fallbackEdition?: string },
) {
  const marker = sourceWithCaret.includes('<|>') ? '<|>' : '|';
  const offset = marker === '<|>'
    ? sourceWithCaret.indexOf(marker)
    : sourceWithCaret.lastIndexOf(marker);
  if (offset < 0) throw new Error('Test fixture must contain a | or <|> caret marker');
  const value = sourceWithCaret.slice(0, offset) + sourceWithCaret.slice(offset + marker.length);
  return getCoralCompletions(
    { value, offset, trigger, language: 'coral' },
    options,
  );
}

describe('getCoralCompletions (Slice 30)', () => {
  describe('header completions', () => {
    it('suggests all 13 notation IDs after @diagram ', () => {
      const result = completeAtCaret('@diagram |');
      expect(result).not.toBeNull();
      const labels = result!.items.map((item) => item.label);
      const expected = notationRegistry.getAll().map((n) => n.id);
      expect(expected).toHaveLength(13);
      expect(labels).toEqual(expected);
      expect(result!.replaceStart).toBe('@diagram '.length);
      expect(result!.replaceEnd).toBe('@diagram '.length);
    });

    it('filters @diagram notation IDs by typed prefix', () => {
      const result = completeAtCaret('@diagram uml-|');
      expect(result).not.toBeNull();
      expect(result!.items.map((item) => item.label)).toEqual([
        'uml-class',
        'uml-sequence',
        'uml-state',
      ]);
      expect(result!.replaceStart).toBe('@diagram '.length);
      expect(result!.replaceEnd).toBe('@diagram uml-'.length);
    });

    it('suggests supported editions after @coralVersion "', () => {
      const result = completeAtCaret('@diagram flowchart\n@coralVersion "|');
      expect(result).not.toBeNull();
      expect(result!.items.map((item) => item.label)).toEqual([
        '0.2.24',
        '0.2.21',
        '0.2.17',
        '0.2.14',
        '0.2.9',
        '0.2.8',
      ]);
      expect(SUPPORTED_CORAL_EDITIONS).toEqual(['0.2.24', '0.2.21', '0.2.17', '0.2.14', '0.2.9', '0.2.8']);
      expect(result!.items[0].insertText).toBe('0.2.24"');
    });

    it('avoids duplicating a closing quote when one already follows caret in @coralVersion', () => {
      const result = completeAtCaret('@coralVersion "0.2.2|"');
      expect(result).not.toBeNull();
      expect(result!.items.map((item) => item.label)).toEqual(['0.2.24', '0.2.21']);
      expect(result!.items[0].insertText).toBe('0.2.24');
    });
  });

  describe('bracket relation completions on edge lines', () => {
    it('suggests notation-aware relations immediately after [ on a connector line', () => {
      const result = completeAtCaret('@diagram uml-class\n@coralVersion "0.2.21"\nOrder class\nItem class\nOrder -> Item [|');
      expect(result).not.toBeNull();
      const expected = notationRegistry.getVocabulary('uml-class', '0.2.21')!.relations;
      expect(result!.items.map((item) => item.label)).toEqual([...expected]);
      expect(result!.items.map((item) => item.label)).toContain('annotation');
    });

    it('filters relations by prefix after [', () => {
      const result = completeAtCaret('@diagram uml-class\n@coralVersion "0.2.21"\nA class\nB class\nA -- B [comp|');
      expect(result).not.toBeNull();
      expect(result!.items.map((item) => item.label)).toEqual(['composition']);
    });

    it('gates relations by @coralVersion (uml-sequence 0.2.8 vs 0.2.21 lost/found)', () => {
      const v028 = completeAtCaret('@diagram uml-sequence\n@coralVersion "0.2.8"\na participant\nb participant\na -#> b [|');
      const v0221 = completeAtCaret('@diagram uml-sequence\n@coralVersion "0.2.21"\na participant\nb participant\na -#> b [|');
      expect(v028).not.toBeNull();
      expect(v0221).not.toBeNull();
      expect(v028!.items.map((i) => i.label)).not.toContain('lost');
      expect(v028!.items.map((i) => i.label)).not.toContain('found');
      expect(v0221!.items.map((i) => i.label)).toContain('lost');
      expect(v0221!.items.map((i) => i.label)).toContain('found');
    });

    it('gates erd relations between 0.2.8 (Chen) and 0.2.14 (Crow\'s Foot)', () => {
      const v028 = completeAtCaret('@diagram erd\n@coralVersion "0.2.8"\na entity\nb entity\na -> b [|');
      const v0214 = completeAtCaret('@diagram erd\n@coralVersion "0.2.14"\na entity\nb entity\na ||--o{ b [|');
      expect(v028).not.toBeNull();
      expect(v0214).not.toBeNull();
      expect(v028!.items.map((i) => i.label)).toEqual([...notationRegistry.getVocabulary('erd', '0.2.8')!.relations]);
      expect(v0214!.items.map((i) => i.label)).toEqual([...notationRegistry.getVocabulary('erd', '0.2.14')!.relations]);
      expect(v028!.items.map((i) => i.label)).not.toEqual(v0214!.items.map((i) => i.label));
    });

    it('defaults omitted @coralVersion to 0.2.24', () => {
      const result = completeAtCaret('@diagram uml-sequence\na participant\nb participant\na -> b [|');
      expect(result).not.toBeNull();
      expect(result!.items.map((i) => i.label)).toContain('lost');
    });

    it('does not suggest relations after a keyed bracket property colon', () => {
      const result = completeAtCaret('@diagram erd\n@coralVersion "0.2.14"\na entity\nb entity\na ||--o{ b [firstLabel: "|');
      expect(result).toBeNull();
    });
  });

  describe('symbol: and variant: completions', () => {
    it('suggests notation symbols plus document-local @symbol IDs after symbol: "', () => {
      const src = [
        '@diagram architecture',
        '@coralVersion "0.2.21"',
        '@symbol gateway {',
        '  path "M0 0 L10 10"',
        '}',
        '@symbol shield {',
        '  path "M0 0 L5 5"',
        '}',
        'api service [symbol: "|',
      ].join('\n');
      const result = completeAtCaret(src);
      expect(result).not.toBeNull();
      const labels = result!.items.map((i) => i.label);
      const vocab = notationRegistry.getVocabulary('architecture', '0.2.21')!;
      for (const sym of vocab.symbols) {
        expect(labels).toContain(sym);
      }
      expect(labels).toContain('local.gateway');
      expect(labels).toContain('local.shield');
    });

    it('triggers on symbol: without quote and inserts quoted symbol', () => {
      const result = completeAtCaret('@diagram flowchart\na process [symbol:|');
      expect(result).not.toBeNull();
      expect(result!.items[0].insertText).toMatch(/^ "[^"]+"$/);
    });

    it('filters local symbols by prefix', () => {
      const src = '@diagram architecture\n@symbol gateway {\n}\napi service [symbol: "local.|';
      const result = completeAtCaret(src);
      expect(result).not.toBeNull();
      expect(result!.items.map((i) => i.label)).toEqual(['local.gateway']);
    });

    it('suggests variants for the node type resolved symbol after variant: "', () => {
      const result = completeAtCaret('@diagram flowchart\nstart terminal [variant: "|');
      expect(result).not.toBeNull();
      const expected = notationRegistry.getVocabulary('flowchart', '0.2.21')!.symbolVariants['flowchart-terminal'];
      expect(result!.items.map((i) => i.label)).toEqual([...expected]);
    });

    it('resolves variant: from explicit symbol: on the same node line', () => {
      const result = completeAtCaret('@diagram code\nrenderer class [symbol: "code-class", variant: "|');
      expect(result).not.toBeNull();
      const expected = notationRegistry.getVocabulary('code', '0.2.21')!.symbolVariants['code-class'];
      expect(result!.items.map((i) => i.label)).toEqual([...expected]);
    });

    it('triggers on variant: without quote and inserts quoted variant', () => {
      const result = completeAtCaret('@diagram flowchart\nstart terminal [variant:|');
      expect(result).not.toBeNull();
      expect(result!.items.map((i) => i.label)).toContain('start');
      expect(result!.items[0].insertText).toMatch(/^ "[^"]+"$/);
    });
  });

  describe('body-line node and container type completions', () => {
    it('does not auto-open on 1 identifier char at start of body line, but opens on 2+ chars', () => {
      expect(completeAtCaret('@diagram architecture\ns|', 'auto')).toBeNull();
      const two = completeAtCaret('@diagram architecture\nse|', 'auto');
      expect(two).not.toBeNull();
      expect(two!.items.map((i) => i.label)).toContain('service');
    });

    it('includes both nodeTypes and containerTypes', () => {
      const result = completeAtCaret('@diagram infrastructure\n@coralVersion "0.2.14"\nsub|', 'auto');
      expect(result).not.toBeNull();
      const labels = result!.items.map((i) => i.label);
      expect(labels).toContain('subnet');
      expect(labels).toContain('subscription');
    });

    it('excludes group in uml-sequence', () => {
      const autoGroup = completeAtCaret('@diagram uml-sequence\ngr|', 'auto');
      expect(autoGroup).toBeNull();
      const explicitAll = completeAtCaret('@diagram uml-sequence\n|', 'explicit');
      expect(explicitAll).not.toBeNull();
      const labels = explicitAll!.items.map((i) => i.label);
      expect(labels).not.toContain('group');
      expect(labels).toContain('participant');
      expect(labels).toContain('actor');
    });

    it('gates body types by edition (infrastructure 0.2.8 vs 0.2.14, uml-state 0.2.14 vs 0.2.17)', () => {
      expect(completeAtCaret('@diagram infrastructure\n@coralVersion "0.2.8"\nvu|', 'auto')).toBeNull();
      expect(completeAtCaret('@diagram infrastructure\n@coralVersion "0.2.8"\n|', 'explicit')).toBeNull();
      const infra14 = completeAtCaret('@diagram infrastructure\n@coralVersion "0.2.14"\nka|', 'auto');
      expect(infra14).toBeNull();
      const infra14Vpc = completeAtCaret('@diagram infrastructure\n@coralVersion "0.2.14"\nvp|', 'auto');
      expect(infra14Vpc!.items.map((i) => i.label)).toContain('vpc');

      expect(completeAtCaret('@diagram uml-state\n@coralVersion "0.2.14"\nst|', 'auto')).toBeNull();
      const state17 = completeAtCaret('@diagram uml-state\n@coralVersion "0.2.17"\nst|', 'auto');
      expect(state17).not.toBeNull();
      expect(state17!.items.map((i) => i.label)).toContain('state');
    });

    it('covers all 13 notations at edition 0.2.21 on explicit trigger', () => {
      for (const notation of notationRegistry.getAll()) {
        const result = completeAtCaret(`@diagram ${notation.id}\n@coralVersion "0.2.21"\n|`, 'explicit');
        expect(result, `expected body types for ${notation.id}`).not.toBeNull();
        expect(result!.items.length).toBeGreaterThan(0);
        if (notation.id === 'uml-sequence') {
          expect(result!.items.map((i) => i.label)).not.toContain('group');
        }
      }
    });
  });

  describe('existing node ID completions after connector arrows', () => {
    it.each([
      'api -> |',
      'api --> |',
      'api ->> |',
      'api -->> |',
      'api <- |',
      'api <-> |',
      'api -#> |',
      'api -.-> |',
      'api ||--o{ |',
      'api -- |',
    ])('suggests existing node IDs after connector %s', (edgePrefix) => {
      const src = [
        '@diagram architecture',
        'api service as "API"',
        'db database as "DB"',
        'cache service as "Cache"',
        edgePrefix,
      ].join('\n');
      const result = completeAtCaret(src);
      expect(result).not.toBeNull();
      expect(result!.items.map((i) => i.label)).toEqual(['api', 'cache', 'db']);
    });

    it('filters node IDs by prefix and excludes columns/attributes/symbol internals', () => {
      const src = [
        '@diagram erd',
        '@coralVersion "0.2.14"',
        '@symbol customIcon {',
        '  path "M0 0"',
        '}',
        'customers entity as "Customers" {',
        '  columns {',
        '    id uuid [pk]',
        '    email varchar(255)',
        '  }',
        '}',
        'orders entity as "Orders" {',
        '  columns {',
        '    order_id uuid [pk]',
        '  }',
        '}',
        'customers ||--o{ or|',
      ].join('\n');
      const result = completeAtCaret(src);
      expect(result).not.toBeNull();
      expect(result!.items.map((i) => i.label)).toEqual(['orders']);
      const all = completeAtCaret(src.replace('or|', '|'));
      expect(all!.items.map((i) => i.label)).toEqual(['customers', 'orders']);
    });
  });

  describe('comment and string suppression', () => {
    it('suppresses completions inside // and # comments and ordinary strings', () => {
      expect(completeAtCaret('@diagram architecture\n// ser|', 'auto')).toBeNull();
      expect(completeAtCaret('@diagram architecture\n// ser|', 'explicit')).toBeNull();
      expect(completeAtCaret('@diagram architecture\n# ser|', 'auto')).toBeNull();
      expect(completeAtCaret('@diagram architecture\napi service as "ser|', 'auto')).toBeNull();
      expect(completeAtCaret('@diagram architecture\napi service as "ser|', 'explicit')).toBeNull();
    });

    it('does not confuse -#> connector with a # comment', () => {
      const result = completeAtCaret('@diagram uml-sequence\nuser actor\napp participant\nuser -#> app [|');
      expect(result).not.toBeNull();
      expect(result!.items.map((i) => i.label)).toContain('sync');
    });

    it('suppresses completions inside block comments and non-coral languages', () => {
      expect(completeAtCaret('@diagram architecture\n/* comment\nser|', 'explicit')).toBeNull();
      expect(getCoralCompletions({
        value: '@diagram |',
        offset: 9,
        trigger: 'explicit',
        language: 'mermaid',
      })).toBeNull();
    });

    it('supports Coral <id> <typePrefix>, legacy type-first node IDs, and ended connectors without trailing space', () => {
      const idType = completeAtCaret('@diagram architecture\napi ser|', 'auto');
      expect(idType).not.toBeNull();
      expect(idType!.items.map((i) => i.label)).toContain('service');

      const legacyNodes = completeAtCaret('@diagram architecture\nservice "API" as api\ndatabase "DB" as db\napi ->|', 'auto');
      expect(legacyNodes).not.toBeNull();
      expect(legacyNodes!.items.map((i) => i.label)).toEqual(['api', 'db']);
      expect(legacyNodes!.items[0].insertText).toBe(' api');
    });
  });

  describe('adversarial review remediations (P1 & P2)', () => {
    function applySuggestion(sourceWithCaret: string, labelToAccept: string, trigger: 'auto' | 'explicit' = 'auto') {
      const marker = sourceWithCaret.includes('<|>') ? '<|>' : '|';
      const offset = marker === '<|>'
        ? sourceWithCaret.indexOf(marker)
        : sourceWithCaret.lastIndexOf(marker);
      const value = sourceWithCaret.slice(0, offset) + sourceWithCaret.slice(offset + marker.length);
      const result = getCoralCompletions({ value, offset, trigger, language: 'coral' });
      expect(result).not.toBeNull();
      const item = result!.items.find((entry) => entry.label === labelToAccept);
      expect(item, `expected suggestion ${labelToAccept}`).toBeDefined();
      const insert = item!.insertText ?? item!.label;
      return `${value.slice(0, result!.replaceStart)}${insert}${value.slice(result!.replaceEnd)}`;
    }

    it('P1-1: never splits standalone words (service, cach) or unspaced edges (api->db) into bogus node IDs', () => {
      const src = [
        '@diagram architecture',
        'api service as "API"',
        'db database as "DB"',
        'service',
        'cach',
        'api->db',
        'api -> |',
      ].join('\n');
      const result = completeAtCaret(src);
      expect(result).not.toBeNull();
      expect(result!.items.map((i) => i.label)).toEqual(['api', 'db']);

      // Unspaced connector line still supports bracket relation completion
      const unspacedRel = completeAtCaret('@diagram uml-class\n@coralVersion "0.2.21"\nOrder class\nItem class\nOrder->Item [|');
      expect(unspacedRel).not.toBeNull();
      expect(unspacedRel!.items.map((i) => i.label)).toContain('association');
    });

    it('P1-2: replaces full mid-token and mid-quote spans cleanly without suffixes or duplicate quotes', () => {
      expect(applySuggestion(
        '@diagram uml-class\n@coralVersion "0.2.21"\nA class\nB class\nA -- B [comp|osition]',
        'composition',
      )).toBe('@diagram uml-class\n@coralVersion "0.2.21"\nA class\nB class\nA -- B [composition]');

      expect(applySuggestion(
        '@coralVersion "0.2.|14"',
        '0.2.21',
      )).toBe('@coralVersion "0.2.21"');

      expect(applySuggestion(
        '@diagram infrastructure\n@coralVersion "0.2.14"\nweb compute [symbol: "infra-|database"]',
        'infra-compute',
      )).toBe('@diagram infrastructure\n@coralVersion "0.2.14"\nweb compute [symbol: "infra-compute"]');

      expect(applySuggestion(
        '@diagram flowchart\nstart terminal [variant: "st|art"]',
        'start',
      )).toBe('@diagram flowchart\nstart terminal [variant: "start"]');

      expect(applySuggestion(
        '@diagram architecture\napi service [symbol:|"foo"]',
        'arch-service',
      )).toBe('@diagram architecture\napi service [symbol: "arch-service"]');
    });

    it('P1-3: ignores symbol: and variant: inside other quoted strings in brackets', () => {
      expect(completeAtCaret('@diagram architecture\napi service [label: "my symbol: |')).toBeNull();
      expect(completeAtCaret('@diagram architecture\napi service [label: "my variant: |')).toBeNull();

      // Explicit symbol inside another string's quotes must not override node type for variant:
      const res = completeAtCaret('@diagram flowchart\nstart terminal [label: "my symbol: \\"fake\\"", variant: "|');
      expect(res).not.toBeNull();
      expect(res!.items.map((i) => i.label)).toContain('start');
      expect(res!.items.map((i) => i.label)).toContain('end');
    });

    it('P1-4: scans long bracket inputs linearly (< 20ms) and does not re-suggest relation after comma', () => {
      const pathological = `@diagram uml-class\nA class\nB class\nA -> B [${' '.repeat(20000)}!|`;
      const start = performance.now();
      const result = completeAtCaret(pathological);
      const elapsedMs = performance.now() - start;
      expect(result).toBeNull();
      expect(elapsedMs).toBeLessThan(20);

      expect(completeAtCaret('@diagram uml-class\nA class\nB class\nA -> B [association, |')).toBeNull();
      expect(completeAtCaret('@diagram uml-class\nA class\nB class\nA -> B [label: "foo", |')).toBeNull();
    });

    it('P2-R2: does not treat hyphenated identifiers ending in -o/-|/-{ (e.g. api-o) as connector targets', () => {
      expect(completeAtCaret('@diagram architecture\napi service\ndb database\napi-o|')).toBeNull();
      expect(completeAtCaret('@diagram architecture\napi service\ndb database\napi -o|')).not.toBeNull();
    });

    it('P2-10: stops header scanning at body, handles @symbol raw artwork, aligns @symbol IDs, and gates local. to >= 0.2.9', () => {
      // Header directives after body statements are ignored
      const lateHeader = [
        '@diagram flowchart',
        '@coralVersion "0.2.21"',
        'a process',
        '@diagram uml-class',
        'b process',
        'a -> b [|',
      ].join('\n');
      const lateResult = completeAtCaret(lateHeader);
      expect(lateResult).not.toBeNull();
      expect(lateResult!.items.map((i) => i.label)).toEqual([
        ...notationRegistry.getVocabulary('flowchart', '0.2.21')!.relations,
      ]);

      // @symbol raw """ artwork blocks before @coralVersion do not prematurely end header
      const withRawArtwork = [
        '@diagram uml-sequence',
        '@symbol badge_1 {',
        '  artwork svg """',
        '  @diagram flowchart',
        '  body_looking_line',
        '  """',
        '}',
        '@symbol bad-hyphen {',
        '}',
        '@coralVersion "0.2.21"',
        'a participant [symbol: "local.|',
      ].join('\n');
      const artworkResult = completeAtCaret(withRawArtwork);
      expect(artworkResult).not.toBeNull();
      expect(artworkResult!.items.map((i) => i.label)).toEqual(['local.badge_1']);

      // Edition 0.2.8 gates local.* symbols off; 0.2.9 admits them
      const v028 = completeAtCaret('@diagram architecture\n@coralVersion "0.2.8"\n@symbol gate {\n}\na service [symbol: "local.|');
      expect(v028).toBeNull();
      const v029 = completeAtCaret('@diagram architecture\n@coralVersion "0.2.9"\n@symbol gate {\n}\na service [symbol: "local.|');
      expect(v029).not.toBeNull();
      expect(v029!.items.map((i) => i.label)).toEqual(['local.gate']);
    });

    it('suggests concise shorthand node IDs after arrows in 0.2.24 without leaking them in 0.2.21', () => {
      const body = [
        'vpc [provider: "aws"]',
        'subnet {',
        '  database',
        '}',
        'service as "API"',
        'gateway @ (10, 20)',
        'vpc -> |',
      ].join('\n');
      const v0224 = completeAtCaret(`@diagram infrastructure\n@coralVersion "0.2.24"\n${body}`);
      expect(v0224).not.toBeNull();
      expect(v0224!.items.map((i) => i.label)).toEqual([
        'database',
        'gateway',
        'service',
        'subnet',
        'vpc',
      ]);

      const v0221 = completeAtCaret(`@diagram infrastructure\n@coralVersion "0.2.21"\n${body}`);
      expect(v0221).toBeNull();
    });
  });
});
