import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { MyIcons029 } from '../../src/components/MyIcons029';
import { iconRecord029, type MyIcon029 } from '../../src/myIcons029';
import { STARTER_PACK_CATALOG, loadStarterPack } from '../../src/starterPacks';
import type { useMyIcons029 } from '../../src/useMyIcons029';

function createMockLibrary(initial: MyIcon029[] = [], storageError = ''): ReturnType<typeof useMyIcons029> {
  let icons = [...initial];
  const refresh = vi.fn(async () => {});
  const save = vi.fn(async (entries: MyIcon029[]) => {
    const next = [...icons];
    for (const entry of entries) {
      const idx = next.findIndex((item) => item.definition.id === entry.definition.id);
      if (idx >= 0) next[idx] = entry;
      else next.push(entry);
    }
    icons = next;
    return true;
  });
  const remove = vi.fn(async (id: string) => {
    icons = icons.filter((item) => item.definition.id !== id);
  });
  const importStarterPack = vi.fn<ReturnType<typeof useMyIcons029>['importStarterPack']>(async (packId, options) => {
    const meta = STARTER_PACK_CATALOG.find((item) => item.id === packId)!;
    const pack = await (options?.loader ?? loadStarterPack)(packId);
    if (options?.signal?.aborted) return { status: 'cancelled' };
    const byId = new Map(icons.map((item) => [item.definition.id, item]));
    const toAdd: MyIcon029[] = [];
    const unchanged: MyIcon029[] = [];
    const conflicts: { incoming: MyIcon029; existing: MyIcon029 }[] = [];
    for (const entry of pack) {
      const existing = byId.get(entry.definition.id);
      if (!existing) toAdd.push(entry);
      else if (existing.digest === entry.digest) unchanged.push(entry);
      else conflicts.push({ incoming: entry, existing });
    }
    if (conflicts.length) {
      return { status: 'conflict', conflict: { packId, packName: meta.name, plan: { toAdd, unchanged, conflicts } } };
    }
    if (!toAdd.length) return { status: 'already-installed', skipped: unchanged.length };
    await save(toAdd);
    return { status: 'imported', added: toAdd.length, skipped: unchanged.length, replaced: 0, icons: toAdd };
  });
  const resolveStarterPackConflict = vi.fn<ReturnType<typeof useMyIcons029>['resolveStarterPackConflict']>(
    async (conflict, resolution) => {
      if (resolution === 'cancel') return { status: 'cancelled' };
      const { toAdd, unchanged, conflicts } = conflict.plan;
      if (resolution === 'keep-existing') {
        if (!toAdd.length) return { status: 'already-installed', skipped: unchanged.length + conflicts.length };
        await save([...toAdd]);
        return { status: 'imported', added: toAdd.length, skipped: unchanged.length + conflicts.length, replaced: 0, icons: toAdd };
      }
      const entries = [...toAdd, ...conflicts.map((item) => item.incoming)];
      await save(entries);
      return { status: 'imported', added: toAdd.length, skipped: unchanged.length, replaced: conflicts.length, icons: entries };
    },
  );
  return {
    get icons() { return icons; },
    storageError,
    refresh,
    save,
    remove,
    importStarterPack,
    resolveStarterPackConflict,
  };
}

describe('MyIcons029 component', () => {
  it('renders starter icon pack cards with counts, permissive license badges, and vendor-neutral notices', () => {
    const library = createMockLibrary();
    render(
      <MyIcons029
        open
        onClose={vi.fn()}
        themeName="light"
        library={library}
        documentDefinitions={[]}
        onPlace={vi.fn(() => true)}
      />,
    );

    const shelf = screen.getByRole('region', { name: 'Starter Icon Packs' });
    for (const pack of STARTER_PACK_CATALOG) {
      const card = within(shelf).getByRole('region', { name: pack.name });
      expect(card.textContent).toContain(`${pack.count} icons`);
      expect(card.textContent).toContain(pack.license);
      expect(card.textContent).toContain(pack.notice);
      expect(within(card).getByRole('button', { name: 'Import pack' })).toBeDefined();
    }
  });

  it('imports a starter pack in one click, selects the first icon, and skips idempotently on re-import without window.confirm', async () => {
    const confirmSpy = vi.spyOn(window, 'confirm').mockReturnValue(true);
    try {
      const library = createMockLibrary();
      const { rerender } = render(
        <MyIcons029
          open
          onClose={vi.fn()}
          themeName="light"
          library={library}
          documentDefinitions={[]}
          onPlace={vi.fn(() => true)}
        />,
      );

      const k8sCard = screen.getByRole('region', { name: 'Kubernetes & Cloud Native' });
      fireEvent.click(within(k8sCard).getByRole('button', { name: 'Import pack' }));

      await waitFor(() => expect(screen.getByRole('status').textContent).toMatch(/Imported 26 icons/));
      expect(library.importStarterPack).toHaveBeenCalledTimes(1);
      expect(library.importStarterPack).toHaveBeenCalledWith('k8s-cncf', expect.any(Object));
      expect(confirmSpy).not.toHaveBeenCalled();

      rerender(
        <MyIcons029
          open
          onClose={vi.fn()}
          themeName="light"
          library={library}
          documentDefinitions={[]}
          onPlace={vi.fn(() => true)}
        />,
      );

      expect(screen.getByRole('button', { name: 'Pod', exact: true })).toBeDefined();

      // Re-import is idempotent
      fireEvent.click(within(k8sCard).getByRole('button', { name: 'Import pack' }));
      await waitFor(() => expect(screen.getByRole('status').textContent).toMatch(/All 26 icons already in My Icons/));
      expect(confirmSpy).not.toHaveBeenCalled();
    } finally {
      confirmSpy.mockRestore();
    }
  });

  it('shows inline 3-way conflict bar without window.confirm when stored starter icons were edited locally', async () => {
    const confirmSpy = vi.spyOn(window, 'confirm').mockReturnValue(false);
    try {
      const k8s = await loadStarterPack('k8s-cncf');
      const customizedPod = iconRecord029({ ...k8s[0]!.definition, name: 'My Custom Cluster' });
      const library = createMockLibrary([customizedPod]);

      const { rerender } = render(
        <MyIcons029
          open
          onClose={vi.fn()}
          themeName="light"
          library={library}
          documentDefinitions={[]}
          onPlace={vi.fn(() => true)}
        />,
      );

      const k8sCard = screen.getByRole('region', { name: 'Kubernetes & Cloud Native' });
      fireEvent.click(within(k8sCard).getByRole('button', { name: 'Import pack' }));

      const conflictBar = await screen.findByRole('group', { name: 'Starter pack icon conflict' });
      expect(confirmSpy).not.toHaveBeenCalled();
      expect(conflictBar.textContent).toContain('My Custom Cluster');

      // 1. Cancel keeps edits untouched and leaves other new icons unimported
      fireEvent.click(within(conflictBar).getByRole('button', { name: 'Cancel' }));
      await waitFor(() => expect(screen.queryByRole('group', { name: 'Starter pack icon conflict' })).toBeNull());
      expect(library.icons).toHaveLength(1);

      // 2. Keep my edits (import new only)
      fireEvent.click(within(k8sCard).getByRole('button', { name: 'Import pack' }));
      const conflictBar2 = await screen.findByRole('group', { name: 'Starter pack icon conflict' });
      fireEvent.click(within(conflictBar2).getByRole('button', { name: 'Keep my edits (import new only)' }));
      await waitFor(() => expect(screen.getByRole('status').textContent).toMatch(/Imported 25 icons/));
      expect(library.icons.find((i) => i.definition.id === k8s[0]!.definition.id)?.definition.name).toBe('My Custom Cluster');

      rerender(
        <MyIcons029
          open
          onClose={vi.fn()}
          themeName="light"
          library={library}
          documentDefinitions={[]}
          onPlace={vi.fn(() => true)}
        />,
      );

      // 3. Replace modified and import
      fireEvent.click(within(k8sCard).getByRole('button', { name: 'Import pack' }));
      const conflictBar3 = await screen.findByRole('group', { name: 'Starter pack icon conflict' });
      fireEvent.click(within(conflictBar3).getByRole('button', { name: 'Replace modified and import' }));
      await waitFor(() => expect(screen.getByRole('status').textContent).toMatch(/replaced 1/i));
      expect(library.icons.find((i) => i.definition.id === k8s[0]!.definition.id)?.definition.name).toBe(k8s[0]!.definition.name);
    } finally {
      confirmSpy.mockRestore();
    }
  });

  it('renders storageError visibly without stale message masking it', async () => {
    const quotaMsg = 'My Icons browser storage is full (16 MiB limit).';
    let currentStorageError = '';
    const library = createMockLibrary();
    library.importStarterPack = vi.fn(async () => {
      currentStorageError = quotaMsg;
      return { status: 'failed' as const, error: quotaMsg };
    });
    Object.defineProperty(library, 'storageError', { get: () => currentStorageError });

    const { rerender } = render(
      <MyIcons029
        open
        onClose={vi.fn()}
        themeName="light"
        library={library}
        documentDefinitions={[]}
        onPlace={vi.fn(() => true)}
      />,
    );

    // Trigger an earlier non-empty message, then hit a storage quota error
    fireEvent.click(within(screen.getByRole('region', { name: 'Kubernetes & Cloud Native' })).getByRole('button', { name: 'Import pack' }));
    await waitFor(() => expect(library.importStarterPack).toHaveBeenCalled());

    rerender(
      <MyIcons029
        open
        onClose={vi.fn()}
        themeName="light"
        library={library}
        documentDefinitions={[]}
        onPlace={vi.fn(() => true)}
      />,
    );

    const alert = screen.getByRole('alert');
    expect(alert.textContent).toContain(quotaMsg);
  });

  it('keeps list button names exact while providing external pack filter and pagination above 100 icons', async () => {
    const k8s = await loadStarterPack('k8s-cncf');
    const customIcons = Array.from({ length: 90 }, (_, index) =>
      iconRecord029({
        id: `custom_${index}`,
        symbolId: `local.custom_${index}`,
        name: `Custom Icon ${index}`,
        tags: ['custom'],
        size: { width: 56, height: 56 },
        label: 'below',
        outline: 'rounded',
        tint: 'none',
        anchors: [],
        ports: [],
        artwork: {
          format: 'svg',
          text: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><rect x="4" y="4" width="16" height="16" fill="#1c2530"/></svg>\n',
        },
      }),
    );
    const library = createMockLibrary([...customIcons, ...k8s]);

    render(
      <MyIcons029
        open
        onClose={vi.fn()}
        themeName="light"
        library={library}
        documentDefinitions={[]}
        onPlace={vi.fn(() => true)}
      />,
    );

    // Next page lets user browse past 100 icons
    expect(screen.queryByRole('button', { name: 'Pod', exact: true })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Next page' }));
    const podButton = screen.getByRole('button', { name: 'Pod', exact: true });
    expect(podButton).toBeDefined();

    // External pack filter targets Kubernetes directly with exact button accessible names
    const filterGroup = screen.getByRole('group', { name: 'Filter by pack' });
    fireEvent.click(within(filterGroup).getByRole('button', { name: /Kubernetes/ }));
    expect(screen.getByRole('button', { name: 'Pod', exact: true })).toBeDefined();
    expect(screen.queryByRole('button', { name: 'Custom Icon 0', exact: true })).toBeNull();
  });

  it('ignores stale async pack import results when dialog closes mid-flight', async () => {
    const k8s = await loadStarterPack('k8s-cncf');
    let resolveLoad!: (icons: MyIcon029[]) => void;
    const library = createMockLibrary();
    library.importStarterPack = vi.fn(
      () =>
        new Promise((resolve) => {
          resolveLoad = (icons) =>
            resolve({ status: 'imported', added: icons.length, skipped: 0, replaced: 0, icons });
        }),
    );

    const { rerender } = render(
      <MyIcons029
        open
        onClose={vi.fn()}
        themeName="light"
        library={library}
        documentDefinitions={[]}
        onPlace={vi.fn(() => true)}
      />,
    );

    const k8sCard = screen.getByRole('region', { name: 'Kubernetes & Cloud Native' });
    fireEvent.click(within(k8sCard).getByRole('button', { name: 'Import pack' }));

    // Close dialog while async load is pending
    rerender(
      <MyIcons029
        open={false}
        onClose={vi.fn()}
        themeName="light"
        library={library}
        documentDefinitions={[]}
        onPlace={vi.fn(() => true)}
      />,
    );

    resolveLoad(k8s);
    await Promise.resolve();

    rerender(
      <MyIcons029
        open
        onClose={vi.fn()}
        themeName="light"
        library={library}
        documentDefinitions={[]}
        onPlace={vi.fn(() => true)}
      />,
    );

    expect(screen.getByRole('status').textContent).not.toMatch(/Imported 26 icons/);
  });

  it('rewrites concrete stroke colors to #edf1f4 only on dark previews and dark list thumbnails when tint is stroke', async () => {
    const k8s = await loadStarterPack('k8s-cncf');
    const pod = k8s.find((item) => item.definition.id === 'k8s_pod')!;
    const library = createMockLibrary([pod]);

    render(
      <MyIcons029
        open
        onClose={vi.fn()}
        themeName="dark"
        library={library}
        documentDefinitions={[]}
        onPlace={vi.fn(() => true)}
      />,
    );

    const listButton = screen.getByRole('button', { name: 'Pod', exact: true });
    const listThumb = listButton.querySelector('img')!;
    expect(decodeURIComponent(listThumb.getAttribute('src')!)).toContain('stroke="#edf1f4"');

    fireEvent.click(listButton);

    const lightPreview = screen.getByRole('img', { name: 'Pod, 24 pixels, light', exact: true });
    const darkPreview = screen.getByRole('img', { name: 'Pod, 24 pixels, dark', exact: true });
    const lightDecoded = decodeURIComponent(lightPreview.getAttribute('src')!);
    const darkDecoded = decodeURIComponent(darkPreview.getAttribute('src')!);

    expect(lightDecoded).toContain('stroke="#1c2530"');
    expect(lightDecoded).not.toContain('#edf1f4');
    expect(darkDecoded).toContain('stroke="#edf1f4"');
    expect(darkDecoded).not.toContain('stroke="#1c2530"');
  });

  it('surfaces specific placement failure reasons from onPlace instead of a generic fallback', async () => {
    const k8s = await loadStarterPack('k8s-cncf');
    const pod = k8s.find((item) => item.definition.id === 'k8s_pod')!;
    const library = createMockLibrary([pod]);
    const reason = 'Port out is used by a:out -> b. Remove those connectors first.';
    const onPlace = vi.fn(() => ({ ok: false as const, error: reason }));

    render(
      <MyIcons029
        open
        onClose={vi.fn()}
        themeName="light"
        library={library}
        documentDefinitions={[]}
        onPlace={onPlace}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Pod', exact: true }));
    fireEvent.click(screen.getByRole('button', { name: 'Place in diagram', exact: true }));

    expect(onPlace).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('status').textContent).toBe(reason);
  });

  it('disables Place in diagram with an explanation when placeDisabledReason is set', async () => {
    const k8s = await loadStarterPack('k8s-cncf');
    const pod = k8s.find((item) => item.definition.id === 'k8s_pod')!;
    const library = createMockLibrary([pod]);
    const onPlace = vi.fn(() => true);
    const refusal = 'Sequence diagrams do not support placing custom icons because sequence rendering does not draw local symbols.';

    render(
      <MyIcons029
        open
        onClose={vi.fn()}
        themeName="light"
        library={library}
        documentDefinitions={[]}
        placeDisabledReason={refusal}
        onPlace={onPlace}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Pod', exact: true }));
    const placeButton = screen.getByRole('button', { name: 'Place in diagram', exact: true }) as HTMLButtonElement;
    expect(placeButton.disabled).toBe(true);
    expect(screen.getByRole('note').textContent).toBe(refusal);
    fireEvent.click(placeButton);
    expect(onPlace).not.toHaveBeenCalled();
  });

  it('does not crash when a document symbol definition fails iconRecord029 validation', async () => {
    const k8s = await loadStarterPack('k8s-cncf');
    const pod = k8s.find((item) => item.definition.id === 'k8s_pod')!;
    const library = createMockLibrary([pod]);
    const invalidDocDef = {
      ...pod.definition,
      artwork: { format: 'svg' as const, text: '<svg><script>alert(1)</script></svg>' },
    };

    render(
      <MyIcons029
        open
        onClose={vi.fn()}
        themeName="light"
        library={library}
        documentDefinitions={[invalidDocDef]}
        onPlace={vi.fn(() => true)}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Pod', exact: true }));
    expect(screen.getByRole('heading', { name: 'Pod' })).toBeDefined();
    expect(screen.queryByRole('group', { name: 'Document icon revision differs' })).toBeNull();
  });

  it('rewrites dark previews for fill, stroke, style, and currentColor while preserving none, url(), *-color, and byte-identical light previews', () => {
    const fillSvg = [
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">',
      '<defs><linearGradient id="g"><stop offset="0%" stop-color="#112233"/><stop offset="100%" flood-color="#445566" lighting-color="#778899"/></linearGradient></defs>',
      '<rect width="24" height="24" fill="none"/>',
      '<circle cx="6" cy="6" r="4" fill="url(#g)"/>',
      '<path d="M2 2h8v8H2z" fill="#1c2530"/>',
      '<path d="M12 12h8v8h-8z" style="fill:#1c2530;opacity:0.8"/>',
      '</svg>',
    ].join('');
    const currentColorSvg = [
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" color="#1c2530">',
      '<path d="M2 12h20" stroke="currentColor" fill="none"/>',
      '<circle cx="12" cy="12" r="4" fill="currentColor" style="stroke:#112233;stroke-width:2"/>',
      '</svg>',
    ].join('');
    const strokeStyleSvg = [
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">',
      '<path d="M2 12h20" stroke="none" fill="none"/>',
      '<path d="M2 6h20" stroke="url(#grad)"/>',
      '<path d="M2 18h20" style="stroke:#223344;stroke-width:2"/>',
      '</svg>',
    ].join('');

    const makeIcon = (id: string, name: string, text: string, tint: 'none' | 'stroke' | 'fill'): MyIcon029 => ({
      digest: `digest_${id}`,
      definition: {
        id,
        symbolId: `local.${id}`,
        name,
        tags: ['custom'],
        size: { width: 56, height: 56 },
        label: 'below',
        outline: 'rounded',
        tint: tint as unknown as MyIcon029['definition']['tint'],
        ports: [],
        anchors: [],
        artwork: { format: 'svg', text },
      },
    });

    const fillIcon = makeIcon('dark_fill', 'Dark Fill', fillSvg, 'fill');
    const currentColorIcon = makeIcon('dark_current', 'Dark Current', currentColorSvg, 'none');
    const strokeStyleIcon = makeIcon('dark_stroke', 'Dark Stroke', strokeStyleSvg, 'stroke');
    const library = createMockLibrary([fillIcon, currentColorIcon, strokeStyleIcon]);

    render(
      <MyIcons029
        open
        onClose={vi.fn()}
        themeName="dark"
        library={library}
        documentDefinitions={[]}
        onPlace={vi.fn(() => true)}
      />,
    );

    const decode = (src: string | null) => {
      expect(src).toMatch(/^data:image\/svg\+xml,/);
      return decodeURIComponent(src!.slice('data:image/svg+xml,'.length));
    };

    // 1. tint: 'fill' dark thumbnail + dark/light preview strip
    const fillBtn = screen.getByRole('button', { name: 'Dark Fill', exact: true });
    const fillThumb = decode(fillBtn.querySelector('img')!.getAttribute('src'));
    expect(fillThumb).toContain('fill="#edf1f4"');
    expect(fillThumb).toContain('style="fill:#edf1f4;opacity:0.8"');
    expect(fillThumb).toContain('fill="none"');
    expect(fillThumb).toContain('fill="url(#g)"');
    expect(fillThumb).toContain('stop-color="#112233"');
    expect(fillThumb).toContain('flood-color="#445566"');
    expect(fillThumb).toContain('lighting-color="#778899"');

    fireEvent.click(fillBtn);
    const fillLightImg = screen.getByAltText('Dark Fill, 24 pixels, light');
    const fillDarkImg = screen.getByAltText('Dark Fill, 24 pixels, dark');
    expect(fillLightImg.getAttribute('src')).toBe(`data:image/svg+xml,${encodeURIComponent(fillSvg)}`);
    expect(decode(fillDarkImg.getAttribute('src'))).toContain('fill="#edf1f4"');

    // 2. currentColor (with ancestor color="#...") dark thumbnail + light/dark preview strip
    const currentBtn = screen.getByRole('button', { name: 'Dark Current', exact: true });
    const currentThumb = decode(currentBtn.querySelector('img')!.getAttribute('src'));
    expect(currentThumb).not.toMatch(/currentColor/i);
    expect(currentThumb).toContain('stroke="#edf1f4"');
    expect(currentThumb).toContain('fill="#edf1f4"');
    expect(currentThumb).toContain('color="#edf1f4"');

    fireEvent.click(currentBtn);
    const currentLightImg = screen.getByAltText('Dark Current, 24 pixels, light');
    const currentDarkImg = screen.getByAltText('Dark Current, 24 pixels, dark');
    expect(currentLightImg.getAttribute('src')).toBe(`data:image/svg+xml,${encodeURIComponent(currentColorSvg)}`);
    expect(decode(currentDarkImg.getAttribute('src'))).not.toMatch(/currentColor/i);

    // 3. tint: 'stroke' with inline style="stroke:#..." preserves stroke="none" and stroke="url(...)"
    const strokeBtn = screen.getByRole('button', { name: 'Dark Stroke', exact: true });
    const strokeThumb = decode(strokeBtn.querySelector('img')!.getAttribute('src'));
    expect(strokeThumb).toContain('style="stroke:#edf1f4;stroke-width:2"');
    expect(strokeThumb).toContain('stroke="none"');
    expect(strokeThumb).toContain('stroke="url(#grad)"');

    fireEvent.click(strokeBtn);
    const strokeLightImg = screen.getByAltText('Dark Stroke, 24 pixels, light');
    expect(strokeLightImg.getAttribute('src')).toBe(`data:image/svg+xml,${encodeURIComponent(strokeStyleSvg)}`);
  });
});
