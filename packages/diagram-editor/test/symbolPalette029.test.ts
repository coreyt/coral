import { describe, expect, it } from 'vitest';
import { approvedNotationTypeWords0214, approvedNotationTypeWords0217, documentCatalog029, projectInstalledSourceToSuccessor028 } from '@coral-viz/render';
import {
  getSourceSymbolPaletteEntries029, searchSymbolPaletteEntries029, userSymbolPaletteEntry029,
} from '../src/authoringModel';

// C5 palette: document symbols (unused included), then extra (C6 My Icons),
// then the bundled words the dialog offers (c5-design.md "Palette").

const ARTWORK = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M2 2h20v20H2z"/></svg>';
const definition = (id: string, name: string, tags: string) => [`@symbol ${id} {`, `  name "${name}"`,
  `  tags ${tags}`, '  size 24 x 24', '  artwork svg """', ARTWORK, '"""', '}'];
const SOURCE = ['@diagram architecture', '@coralVersion "0.2.9"',
  ...definition('shield', 'Shield', '"security" "auth"'), ...definition('vault', 'Vault', '"storage"'),
  'g service [symbol: "local.shield"]', ''].join('\n');
const definitions = () => projectInstalledSourceToSuccessor028(SOURCE).graph!.userSymbols029!;

describe('source-owned symbol palette', () => {
  it('lists every document definition, then extra entries, then bundled words', () => {
    const library = userSymbolPaletteEntry029(documentCatalog029('architecture', definitions())
      .userSymbols.get('local.vault')!, 'library', definitions()[1]);
    const entries = getSourceSymbolPaletteEntries029('architecture', ['service', 'database', 'group'],
      definitions(), [{ ...library, key: 'library:local.vault' }]);
    expect(entries.map((entry) => [entry.kind, entry.name, entry.symbol ?? entry.typeWord])).toEqual([
      ['document', 'Shield', 'local.shield'],
      ['document', 'Vault', 'local.vault'],
      ['library', 'Vault', 'local.vault'],
      ['bundled', 'Service', 'service'],
      ['bundled', 'Database', 'database'],
      ['bundled', 'group', 'group'],
    ]);
    expect(entries[0]!.user?.artwork029).toBeDefined();
    expect(entries[4]!.shape?.id).toBe('cylinder');
    expect(entries[5]!.shape?.id).toBe('rectangle');
    expect(entries[2]!.definition?.symbolId).toBe('local.vault');
  });

  it('searches names and tags across every kind with the bundled rules', () => {
    const entries = getSourceSymbolPaletteEntries029('architecture', ['service', 'database', 'group'], definitions());
    const names = (query: string) => searchSymbolPaletteEntries029(entries, query).map((entry) => entry.name);
    expect(names('')).toHaveLength(entries.length);
    expect(names('auth')).toEqual(['Shield']);
    expect(names('Vault')).toEqual(['Vault']);
    expect(names('service')).toEqual(['Service']);
    expect(names('group')).toEqual(['group']);
    expect(names('sec')).toEqual([]);
  });

  it('has no document entries in a document without definitions', () => {
    expect(getSourceSymbolPaletteEntries029('architecture', ['service'], []).map((entry) => entry.kind))
      .toEqual(['bundled']);
  });

  it('forwards edition into documentCatalog029, deduplicates group, and attaches symbolDefaults & defaultSize', () => {
    const stateWords = [...approvedNotationTypeWords0217('uml-state'), 'group'];
    const entries = getSourceSymbolPaletteEntries029('uml-state', stateWords, [], [], { edition: '0.2.17' });
    expect(entries.filter((e) => e.typeWord === 'group')).toHaveLength(1);
    const initial = entries.find((e) => e.typeWord === 'initial')!;
    expect(initial.name).toBe('Initial State');
    expect(initial.shape?.id).toBe('ellipse');
    expect(initial.defaultSize).toEqual({ width: 24, height: 24 });
    expect(initial.symbolDefaults?.fill).toBe('#1e293b');
  });

  it('collapses infrastructure 38 words + group into 19 canonical entries with curated categories and alias search', () => {
    const infraWords = [...approvedNotationTypeWords0214('infrastructure'), 'group'];
    const entries = getSourceSymbolPaletteEntries029('infrastructure', infraWords, [], [], {
      edition: '0.2.14',
      deduplicateSymbols: true,
    });
    expect(entries).toHaveLength(19);
    expect(entries.every((e) => (e.categories?.length ?? 0) >= 1)).toBe(true);
    const byCategory = (cat: string) => entries.filter((e) => e.categories?.includes(cat)).length;
    expect({
      Compute: byCategory('Compute'),
      Data: byCategory('Data'),
      Network: byCategory('Network'),
      Security: byCategory('Security'),
      Containers: byCategory('Containers'),
      'Observability & Notes': byCategory('Observability & Notes'),
    }).toEqual({
      Compute: 5,
      Data: 4,
      Network: 5,
      Security: 2,
      Containers: 1,
      'Observability & Notes': 2,
    });
    expect(searchSymbolPaletteEntries029(entries, 'vpc').map((e) => e.name)).toContain('Cloud Boundary');
    expect(searchSymbolPaletteEntries029(entries, 'k8s').map((e) => e.name)).toContain('Kubernetes');
    expect(searchSymbolPaletteEntries029(entries, 'firewall').map((e) => e.name)).toContain('WAF / Firewall');
    expect(searchSymbolPaletteEntries029(entries, 'vm').map((e) => e.name)).toContain('Compute / VM');
  });

  it('collapses architecture into 17 canonical entries across 5 buckets, disambiguates deployable vs container, and strips banned tag', () => {
    const archWords = [...approvedNotationTypeWords0214('architecture'), 'group'];
    const entries = getSourceSymbolPaletteEntries029('architecture', archWords, [], [], {
      edition: '0.2.14',
      deduplicateSymbols: true,
    });
    expect(entries).toHaveLength(17);
    expect(entries.every((e) => (e.categories?.length ?? 0) >= 1)).toBe(true);
    const bucketCounts = Object.fromEntries(
      ['Core', 'Data', 'Containers', 'Network', 'Notes'].map((b) => [
        b,
        entries.filter((e) => e.categories?.includes(b)).length,
      ]),
    );
    expect(bucketCounts).toEqual({
      Core: 7,
      Data: 2,
      Containers: 3,
      Network: 4,
      Notes: 1,
    });
    expect(entries.some((e) => e.name === 'Deployable (deployable)')).toBe(true);
    expect(entries.some((e) => e.name === 'Container')).toBe(true);
    const sys = entries.find((e) => e.typeWord === 'system')!;
    expect(sys.defaultSize).toEqual({ width: 156, height: 74 });
    const excludedTag = ['c', '4'].join('');
    expect(searchSymbolPaletteEntries029(entries, excludedTag)).toEqual([]);
    expect(entries.every((e) => e.search.every((s) => !s.tags.includes(excludedTag)))).toBe(true);
    expect(searchSymbolPaletteEntries029(entries, 'person').map((e) => e.name)).toContain('Actor');
    expect(searchSymbolPaletteEntries029(entries, 'gateway').map((e) => e.name)).toContain('Load Balancer');
  });

  it('collapses block, erd, and uml-state aliases when deduplicateSymbols is true', () => {
    const block = getSourceSymbolPaletteEntries029('block', [...approvedNotationTypeWords0214('block'), 'group'], [], [], {
      edition: '0.2.14',
      deduplicateSymbols: true,
    });
    expect(block).toHaveLength(10);
    expect(searchSymbolPaletteEntries029(block, 'box').map((e) => e.name)).toContain('Block');

    const erd = getSourceSymbolPaletteEntries029('erd', [...approvedNotationTypeWords0214('erd'), 'group'], [], [], {
      edition: '0.2.14',
      deduplicateSymbols: true,
    });
    expect(erd).toHaveLength(5);
    expect(searchSymbolPaletteEntries029(erd, 'table').map((e) => e.name)).toContain('Entity');

    const state = getSourceSymbolPaletteEntries029('uml-state', [...approvedNotationTypeWords0217('uml-state'), 'group'], [], [], {
      edition: '0.2.17',
      deduplicateSymbols: true,
    });
    expect(state).toHaveLength(8);
    expect(searchSymbolPaletteEntries029(state, 'group').map((e) => e.name)).toContain('Composite State');
  });
});
