import { describe, expect, it } from 'vitest';
import { admitSvgArtwork029, documentCatalog029 } from '@coral-viz/render';
import {
  getSourceSymbolPaletteEntries029,
  searchSymbolPaletteEntries029,
  userSymbolPaletteEntry029,
} from '../src/authoringModel';
import { iconRecord029, readIconBundle029, writeIconBundle029 } from '../src/myIcons029';
import {
  STARTER_PACK_CATALOG,
  loadStarterPack,
  planStarterPackImport029,
  starterPackIdForIcon,
  type StarterPackId,
} from '../src/starterPacks';

describe('curated starter icon packs', () => {
  it('exposes metadata-only catalog for all three packs', () => {
    expect(STARTER_PACK_CATALOG.map((pack) => pack.id)).toEqual([
      'k8s-cncf',
      'cloud-generic',
      'platform-primitives',
    ]);
    for (const pack of STARTER_PACK_CATALOG) {
      expect(pack.name.length).toBeGreaterThan(0);
      expect(pack.description.length).toBeGreaterThan(0);
      expect(pack.count).toBeGreaterThanOrEqual(24);
      expect(pack.license).toMatch(/^(?:Apache-2\.0|CC0-1\.0)$/);
      expect(pack.notice.length).toBeGreaterThan(0);
      expect(pack.tags.length).toBeGreaterThan(0);
    }
  });

  it('lazy-loads every starter pack and validates icons through readIconBundle029, admitSvgArtwork029, and stencil search', async () => {
    const allIds = new Set<string>();
    for (const meta of STARTER_PACK_CATALOG) {
      const icons = await loadStarterPack(meta.id);
      expect(icons).toHaveLength(meta.count);
      expect(readIconBundle029(writeIconBundle029(icons))).toEqual(icons);

      for (const icon of icons) {
        expect(allIds.has(icon.definition.id)).toBe(false);
        allIds.add(icon.definition.id);
        expect(icon.definition.symbolId).toBe(`local.${icon.definition.id}`);
        expect(icon.definition.source).toBeTruthy();
        expect(icon.definition.license).toBe(meta.license);
        expect(icon.definition.tint).toBe('stroke');
        expect(admitSvgArtwork029(icon.definition.artwork.text).ok).toBe(true);
        expect(iconRecord029(icon.definition).digest).toBe(icon.digest);
      }

      // 0.2.20 stencil dock search compatibility via authoringModel
      const definitions = icons.map((icon) => icon.definition);
      const catalog = documentCatalog029('architecture', definitions);
      const libraryEntries = definitions.flatMap((definition) => {
        const resolved = catalog.userSymbols.get(definition.symbolId);
        return resolved ? [userSymbolPaletteEntry029(resolved, 'library', definition)] : [];
      });
      expect(libraryEntries).toHaveLength(icons.length);
      const paletteEntries = getSourceSymbolPaletteEntries029(
        'architecture',
        ['service', 'database', 'group'],
        [],
        libraryEntries,
      );
      const firstIcon = icons[0]!;
      const firstTag = firstIcon.definition.tags[0]!;
      const byTag = searchSymbolPaletteEntries029(paletteEntries, firstTag);
      expect(byTag.some((entry) => entry.symbol === firstIcon.definition.symbolId)).toBe(true);
      const byName = searchSymbolPaletteEntries029(paletteEntries, firstIcon.definition.name);
      expect(byName.some((entry) => entry.symbol === firstIcon.definition.symbolId)).toBe(true);
    }
  });

  it('rejects unknown starter pack IDs cleanly', async () => {
    await expect(loadStarterPack('unknown-pack' as StarterPackId)).rejects.toThrow(/Unknown starter pack/);
  });

  it('classifies starter pack membership by exact catalog icon IDs rather than bare prefixes', async () => {
    for (const meta of STARTER_PACK_CATALOG) {
      const icons = await loadStarterPack(meta.id);
      for (const entry of icons) {
        expect(starterPackIdForIcon(entry)).toBe(meta.id);
      }
    }
    for (const customId of ['k8s_custom', 'k8s_pod_copy', 'cloud_custom', 'plat_custom', 'my_icon']) {
      expect(starterPackIdForIcon({ definition: { id: customId } as never })).toBe('custom');
    }
  });

  it('plans fresh imports, exact-digest idempotent skips, and modified-ID conflicts', async () => {
    const pack = await loadStarterPack('k8s-cncf');
    const fresh = planStarterPackImport029(pack, []);
    expect(fresh.toAdd).toHaveLength(pack.length);
    expect(fresh.unchanged).toHaveLength(0);
    expect(fresh.conflicts).toHaveLength(0);

    const idempotent = planStarterPackImport029(pack, pack);
    expect(idempotent.toAdd).toHaveLength(0);
    expect(idempotent.unchanged).toHaveLength(pack.length);
    expect(idempotent.conflicts).toHaveLength(0);

    const edited = iconRecord029({ ...pack[0]!.definition, name: 'My Custom Pod' });
    const partialExisting = [edited, ...pack.slice(1, 4)];
    const conflicted = planStarterPackImport029(pack, partialExisting);
    expect(conflicted.toAdd).toHaveLength(pack.length - 4);
    expect(conflicted.unchanged).toHaveLength(3);
    expect(conflicted.conflicts).toHaveLength(1);
    expect(conflicted.conflicts[0]).toEqual({ incoming: pack[0], existing: edited });
  });
});
