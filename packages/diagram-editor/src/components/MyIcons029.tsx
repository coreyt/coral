import { useEffect, useMemo, useRef, useState } from 'react';
import { documentCatalog029, type SuccessorUserSymbol029 } from '@coral-viz/render';
import { CoralDialog } from '../ui/CoralDialog';
import { SymbolEditor029 } from './SymbolEditor029';
import { importIcons029 } from '../iconImportClient029';
import {
  ICON_BUNDLE_BYTES_029,
  iconFromImport029,
  iconRecord029,
  readIconBundle029,
  writeIconBundle029,
  type MyIcon029,
} from '../myIcons029';
import {
  STARTER_PACK_CATALOG,
  starterPackIdForIcon,
  type StarterPackId,
} from '../starterPacks';
import type {
  StarterPackConflict029,
  StarterPackImportOutcome029,
  StarterPackImportResolution029,
  useMyIcons029,
} from '../useMyIcons029';

export type MyIconPlaceResult029 = boolean | { readonly ok: true } | { readonly ok: false; readonly error: string };

export interface MyIcons029Props {
  open: boolean;
  onClose(): void;
  restoreFocusTo?: HTMLElement | null;
  themeName: 'light' | 'dark';
  library: ReturnType<typeof useMyIcons029>;
  documentDefinitions: readonly SuccessorUserSymbol029[];
  placeDisabledReason?: string;
  onPlace(icon: MyIcon029, update?: boolean): MyIconPlaceResult029;
}

type PackFilter = 'all' | 'custom' | StarterPackId;

const PACK_SHORT_LABELS: Record<StarterPackId, string> = {
  'k8s-cncf': 'Kubernetes',
  'cloud-generic': 'Generic Cloud',
  'platform-primitives': 'Platform',
};

const PAGE_SIZE = 100;

const DARK_PREVIEW_COLOR_029 = '#edf1f4';

function rewriteInlineStyleColor029(
  svgText: string,
  property: 'stroke' | 'fill',
): string {
  const propPattern = new RegExp(
    `((?:^|;)\\s*${property}\\s*:\\s*)#[0-9a-f]{3,8}(?=\\s*(?:;|$|!important))`,
    'gi',
  );
  return svgText.replace(
    /(?<![\w-])style=(["'])([^"']*)\1/gi,
    (_match, quote: string, declarations: string) =>
      `style=${quote}${declarations.replace(propPattern, `$1${DARK_PREVIEW_COLOR_029}`)}${quote}`,
  );
}

function previewSvgDataUrl029(
  artworkText: string,
  tint: SuccessorUserSymbol029['tint'] | 'fill',
  dark: boolean,
): string {
  if (!dark) {
    return `data:image/svg+xml,${encodeURIComponent(artworkText)}`;
  }
  let text = artworkText
    .replace(/\bcurrentColor\b/gi, DARK_PREVIEW_COLOR_029)
    .replace(/(?<![\w-])color=(["'])#[0-9a-f]{3,8}\1/gi, `color="${DARK_PREVIEW_COLOR_029}"`);
  if (tint === 'stroke') {
    text = text.replace(
      /(?<![\w-])stroke=(["'])#[0-9a-f]{3,8}\1/gi,
      `stroke="${DARK_PREVIEW_COLOR_029}"`,
    );
    text = rewriteInlineStyleColor029(text, 'stroke');
  } else if (tint === 'fill') {
    text = text.replace(
      /(?<![\w-])fill=(["'])#[0-9a-f]{3,8}\1/gi,
      `fill="${DARK_PREVIEW_COLOR_029}"`,
    );
    text = rewriteInlineStyleColor029(text, 'fill');
  }
  return `data:image/svg+xml,${encodeURIComponent(text)}`;
}

function formatPackOutcomeMessage(packName: string, outcome: StarterPackImportOutcome029): string {
  switch (outcome.status) {
    case 'imported':
      if (outcome.replaced > 0) {
        return `Imported ${outcome.added} new and replaced ${outcome.replaced} modified icons from ${packName}.`;
      }
      if (outcome.skipped > 0) {
        return `Imported ${outcome.added} icons from ${packName} (${outcome.skipped} already in My Icons).`;
      }
      return `Imported ${outcome.added} icons from ${packName}.`;
    case 'already-installed':
      return `All ${outcome.skipped} icons already in My Icons (${packName}).`;
    case 'conflict':
      return `${outcome.conflict.plan.conflicts.length} icon(s) in ${packName} differ from stored versions.`;
    case 'cancelled':
      return 'Starter pack import cancelled.';
    case 'failed':
      return '';
  }
}

export function MyIcons029({
  open,
  onClose,
  restoreFocusTo,
  themeName,
  library,
  documentDefinitions,
  placeDisabledReason,
  onPlace,
}: MyIcons029Props) {
  const [pending, setPending] = useState<MyIcon029[]>([]);
  const [selected, setSelected] = useState<MyIcon029>();
  const [query, setQuery] = useState('');
  const [packFilter, setPackFilter] = useState<PackFilter>('all');
  const [page, setPage] = useState(0);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState(false);
  const [newId, setNewId] = useState('');
  const [downloads, setDownloads] = useState<{ url: string; name: string }[]>([]);
  const [packConflict, setPackConflict] = useState<StarterPackConflict029 | null>(null);

  const job = useRef<AbortController | undefined>(undefined);
  const mounted = useRef(true);
  const openRef = useRef(open);
  openRef.current = open;

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      job.current?.abort();
    };
  }, []);

  useEffect(() => {
    if (open) {
      void library.refresh();
    } else {
      job.current?.abort();
      setBusy(false);
      setPackConflict(null);
    }
  }, [open, library.refresh]);

  useEffect(() => () => downloads.forEach((item) => URL.revokeObjectURL(item.url)), [downloads]);

  const entries = useMemo(
    () => [...pending, ...library.icons.filter((icon) => !pending.some((item) => item.definition.id === icon.definition.id))],
    [pending, library.icons],
  );

  const packCounts = useMemo(() => {
    const counts: Record<'custom' | StarterPackId, number> = {
      custom: 0,
      'k8s-cncf': 0,
      'cloud-generic': 0,
      'platform-primitives': 0,
    };
    for (const icon of entries) {
      counts[starterPackIdForIcon(icon)] += 1;
    }
    return counts;
  }, [entries]);

  const visible = useMemo(() => {
    const normalizedQuery = query.toLowerCase();
    return entries.filter((icon) => {
      if (packFilter !== 'all' && starterPackIdForIcon(icon) !== packFilter) return false;
      return `${icon.definition.name} ${icon.definition.tags.join(' ')}`.toLowerCase().includes(normalizedQuery);
    });
  }, [entries, packFilter, query]);

  const totalPages = Math.max(1, Math.ceil(visible.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages - 1);
  const pageEntries = visible.slice(currentPage * PAGE_SIZE, (currentPage + 1) * PAGE_SIZE);

  const resolved = selected
    ? documentCatalog029('architecture', [selected.definition]).userSymbols.get(selected.definition.symbolId)
    : undefined;
  const documentIcon = selected && documentDefinitions.find((item) => item.id === selected.definition.id);
  const documentRecord = useMemo(() => {
    if (!documentIcon) return undefined;
    try {
      return iconRecord029(documentIcon);
    } catch {
      return undefined;
    }
  }, [documentIcon]);
  const differs = Boolean(documentRecord && selected && documentRecord.digest !== selected.digest);

  const applyPackOutcome = (packName: string, outcome: StarterPackImportOutcome029) => {
    if (outcome.status === 'conflict') {
      setPackConflict(outcome.conflict);
      setMessage(formatPackOutcomeMessage(packName, outcome));
      return;
    }
    setPackConflict(null);
    if (outcome.status === 'imported' && outcome.icons[0]) {
      setSelected(outcome.icons[0]);
      setEditing(false);
    }
    setMessage(formatPackOutcomeMessage(packName, outcome));
  };

  const handleImportPack = async (packId: StarterPackId) => {
    const meta = STARTER_PACK_CATALOG.find((item) => item.id === packId);
    const packName = meta?.name ?? packId;
    job.current?.abort();
    const controller = new AbortController();
    job.current = controller;
    setBusy(true);
    setPackConflict(null);
    setMessage(`Importing ${packName}…`);
    try {
      const outcome = await library.importStarterPack(packId, { signal: controller.signal });
      if (!mounted.current || !openRef.current || controller.signal.aborted || job.current !== controller) return;
      applyPackOutcome(packName, outcome);
    } catch (error) {
      if (!controller.signal.aborted && mounted.current && openRef.current) {
        setMessage(error instanceof Error ? error.message : String(error));
      }
    } finally {
      if (job.current === controller) {
        setBusy(false);
        job.current = undefined;
      }
    }
  };

  const handleResolveConflict = async (resolution: StarterPackImportResolution029) => {
    if (!packConflict) return;
    const conflict = packConflict;
    job.current?.abort();
    const controller = new AbortController();
    job.current = controller;
    setBusy(true);
    try {
      const outcome = await library.resolveStarterPackConflict(conflict, resolution);
      if (!mounted.current || !openRef.current || controller.signal.aborted || job.current !== controller) return;
      applyPackOutcome(conflict.packName, outcome);
    } catch (error) {
      if (!controller.signal.aborted && mounted.current && openRef.current) {
        setMessage(error instanceof Error ? error.message : String(error));
      }
    } finally {
      if (job.current === controller) {
        setBusy(false);
        job.current = undefined;
      }
    }
  };

  const files = async (input: FileList | File[]) => {
    job.current?.abort();
    const controller = new AbortController();
    job.current = controller;
    setBusy(true);
    setPackConflict(null);
    setMessage('Importing…');
    try {
      const all = Array.from(input);
      if (all.length > 256) throw new Error('Import at most 256 files at once.');
      const bundles: MyIcon029[] = [];
      const source: { name: string; text: string }[] = [];
      let bytes = 0;
      for (const file of all) {
        if (file.size > (/\.json$/i.test(file.name) ? ICON_BUNDLE_BYTES_029 : 131072)) {
          throw new Error(`${file.name} exceeds the input size limit.`);
        }
        bytes += file.size;
        if (bytes > ICON_BUNDLE_BYTES_029) throw new Error('Import batch exceeds 5 MiB.');
        const text = await file.text();
        if (/\.json$/i.test(file.name)) bundles.push(...readIconBundle029(text));
        else source.push({ name: file.name, text });
      }
      const results = await importIcons029(
        [...source, ...bundles.map((icon) => ({ name: icon.definition.id, text: icon.definition.artwork.text }))],
        controller.signal,
      );
      if (controller.signal.aborted || job.current !== controller || !mounted.current || !openRef.current) return;
      const accepted: MyIcon029[] = [];
      const notices: string[] = [];
      results.forEach((result, index) => {
        if (!result.ok) { notices.push(`${result.name}: ${result.error}`); return; }
        const original = index >= source.length ? bundles[index - source.length] : undefined;
        accepted.push(original
          ? iconRecord029({ ...original.definition, artwork: { format: 'svg', text: result.text } })
          : iconFromImport029(result));
        notices.push(...result.notices);
      });
      // A bundle is one unit: don't partly accept a bundle with an invalid member.
      if (bundles.length && results.slice(source.length).some((result) => !result.ok)) {
        throw new Error(notices.join('\n'));
      }
      if (new Set(accepted.map((icon) => icon.definition.id)).size !== accepted.length) {
        throw new Error('This batch has duplicate icon IDs. Import the files separately or rename them.');
      }
      setPending(accepted);
      setSelected(accepted[0]);
      setEditing(false);
      setMessage(`${accepted.length} icons ready. ${notices.join(' ')}`);
    } catch (error) {
      if (!controller.signal.aborted && mounted.current && openRef.current) {
        setMessage(error instanceof Error ? error.message : String(error));
      }
    } finally {
      if (job.current === controller) {
        setBusy(false);
        job.current = undefined;
      }
    }
  };

  const save = async (icons: MyIcon029[]) => {
    const conflicts = icons.filter((icon) =>
      library.icons.some((old) => old.definition.id === icon.definition.id && old.digest !== icon.digest),
    );
    if (conflicts.length && !window.confirm(`Replace these stored icons? ${conflicts.map((icon) => icon.definition.name).join(', ')}. Existing diagrams will keep their versions.`)) {
      return;
    }
    if (await library.save(icons)) {
      setPending((old) => old.filter((icon) => !icons.some((saved) => saved.definition.id === icon.definition.id)));
      setMessage('Saved to My Icons.');
    } else {
      setMessage('');
    }
  };

  const exportIcons = (icons: MyIcon029[]) => {
    const chunks: MyIcon029[][] = [];
    let chunk: MyIcon029[] = [];
    let artBytes = 0;
    let jsonBytes = 100;
    for (const icon of icons) {
      const art = new TextEncoder().encode(icon.definition.artwork.text).length;
      const json = new TextEncoder().encode(JSON.stringify(icon)).length + 2;
      if (chunk.length && (chunk.length === 256 || artBytes + art > 4194304 || jsonBytes + json > ICON_BUNDLE_BYTES_029)) {
        chunks.push(chunk);
        chunk = [];
        artBytes = 0;
        jsonBytes = 100;
      }
      chunk.push(icon);
      artBytes += art;
      jsonBytes += json;
    }
    if (chunk.length) chunks.push(chunk);
    setDownloads(chunks.map((part, index) => ({
      url: URL.createObjectURL(new Blob([writeIconBundle029(part)], { type: 'application/json' })),
      name: `coral-my-icons-${index + 1}.json`,
    })));
  };

  const commit = (definition: SuccessorUserSymbol029) => {
    try {
      const next = iconRecord029(definition);
      setSelected(next);
      setPending((old) => [next, ...old.filter((item) => item.definition.id !== next.definition.id)]);
      return true;
    } catch (error) {
      setMessage(String(error));
      return false;
    }
  };

  const place = (icon: MyIcon029, update = false) => {
    if (placeDisabledReason) {
      setMessage(placeDisabledReason);
      return;
    }
    const result = onPlace(icon, update);
    if (result === true || (typeof result === 'object' && result.ok)) {
      setMessage('Placed icon in this document.');
      onClose();
    } else {
      const reason = typeof result === 'object' && !result.ok && result.error
        ? result.error
        : 'Could not place this icon. Finish the current source update or resolve the reported source/port issue, then retry.';
      setMessage(reason);
    }
  };

  return (
    <CoralDialog
      open={open}
      title="My Icons"
      closeLabel="Close My Icons"
      onClose={() => { job.current?.abort(); onClose(); }}
      restoreFocusTo={restoreFocusTo}
      themeName={themeName}
    >
      <div
        onDragOver={(event) => event.preventDefault()}
        onDrop={(event) => {
          event.preventDefault();
          event.stopPropagation();
          if (!busy) void files(event.dataTransfer.files);
        }}
      >
        <section
          aria-label="Starter Icon Packs"
          style={{
            marginBottom: 12,
            padding: 10,
            border: '1px solid var(--coral-border)',
            borderRadius: 6,
            background: 'var(--coral-surface-subtle)',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 8 }}>
            <strong>Starter Icon Packs</strong>
            <span style={{ fontSize: 12, color: 'var(--coral-muted)' }}>
              Permissively licensed geometric icons stored locally on import
            </span>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: 8 }}>
            {STARTER_PACK_CATALOG.map((pack) => (
              <section
                key={pack.id}
                aria-label={pack.name}
                style={{
                  display: 'grid',
                  gap: 6,
                  padding: 8,
                  border: '1px solid var(--coral-border)',
                  borderRadius: 6,
                  background: 'var(--coral-surface)',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 6 }}>
                  <h3 style={{ margin: 0, fontSize: 13 }}>{pack.name}</h3>
                  <span style={{ fontSize: 11, color: 'var(--coral-muted)', whiteSpace: 'nowrap' }}>
                    {pack.count} icons · {pack.license}
                  </span>
                </div>
                <p style={{ margin: 0, fontSize: 12 }}>{pack.description}</p>
                <p style={{ margin: 0, fontSize: 11, color: 'var(--coral-muted)' }}>{pack.notice}</p>
                <button
                  type="button"
                  className="coral-button coral-button--secondary"
                  disabled={busy}
                  onClick={() => void handleImportPack(pack.id)}
                >
                  Import pack
                </button>
              </section>
            ))}
          </div>
          {packConflict && (
            <div
              role="group"
              aria-label="Starter pack icon conflict"
              className="coral-notice"
              style={{
                marginTop: 10,
                padding: 8,
                border: '1px solid var(--coral-border-strong)',
                borderRadius: 6,
              }}
            >
              <p style={{ margin: '0 0 8px' }}>
                {packConflict.plan.conflicts.length} icon(s) in {packConflict.packName} differ from your edited
                versions in My Icons ({packConflict.plan.conflicts.map((item) => item.existing.definition.name).join(', ')}).
                {packConflict.plan.toAdd.length > 0 ? ` ${packConflict.plan.toAdd.length} new icon(s) can also be added.` : ''}
              </p>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                <button
                  type="button"
                  className="coral-button coral-button--primary"
                  disabled={busy}
                  onClick={() => void handleResolveConflict('replace-all')}
                >
                  Replace modified and import
                </button>
                <button
                  type="button"
                  className="coral-button coral-button--secondary"
                  disabled={busy}
                  onClick={() => void handleResolveConflict('keep-existing')}
                >
                  Keep my edits (import new only)
                </button>
                <button
                  type="button"
                  className="coral-button coral-button--quiet"
                  disabled={busy}
                  onClick={() => void handleResolveConflict('cancel')}
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
        </section>

        <p>Import an SVG or a Coral icon bundle, or drop files here. Icons stay in this browser; export a bundle to keep a backup.</p>
        <label className="coral-field">
          Add SVG or icon bundle
          <input
            aria-label="Add SVG or icon bundle"
            type="file"
            multiple
            accept=".svg,.json,image/svg+xml,application/json"
            disabled={busy}
            onChange={(event) => { if (event.target.files) void files(event.target.files); event.target.value = ''; }}
          />
        </label>
        {busy && (
          <button
            type="button"
            className="coral-button coral-button--quiet"
            onClick={() => { job.current?.abort(); setMessage('Import cancelled.'); }}
          >
            Cancel import
          </button>
        )}
        <p role="status" style={{ whiteSpace: 'pre-wrap' }}>{message}</p>
        {library.storageError && (
          <p role="alert" className="coral-notice coral-notice--error" style={{ padding: '6px 10px', whiteSpace: 'pre-wrap' }}>
            {library.storageError}
          </p>
        )}

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center', marginBottom: 8 }}>
          <label>
            Search icons
            <input
              aria-label="Search My Icons"
              value={query}
              onChange={(event) => { setQuery(event.target.value); setPage(0); }}
            />
          </label>
          <button
            type="button"
            className="coral-button coral-button--primary"
            disabled={!pending.length || busy}
            onClick={() => void save(pending)}
          >
            Save imported icons
          </button>
          <button
            type="button"
            className="coral-button coral-button--secondary"
            disabled={!library.icons.length}
            onClick={() => exportIcons(library.icons)}
          >
            Export library
          </button>
        </div>

        <div role="group" aria-label="Filter by pack" style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 10 }}>
          {([
            ['all', `All (${entries.length})`],
            ['custom', `My Custom (${packCounts.custom})`],
            ...STARTER_PACK_CATALOG.map((pack) => [pack.id, `${PACK_SHORT_LABELS[pack.id]} (${packCounts[pack.id]})`] as const),
          ] as const).map(([filterKey, label]) => (
            <button
              key={filterKey}
              type="button"
              className="coral-button coral-button--quiet"
              aria-pressed={packFilter === filterKey}
              onClick={() => { setPackFilter(filterKey); setPage(0); }}
            >
              {label}
            </button>
          ))}
        </div>

        {downloads.map((item) => <a key={item.url} href={item.url} download={item.name}>{item.name}</a>)}

        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(160px, 1fr) minmax(260px, 2fr)', gap: 12 }}>
          <div aria-label="My Icons list" style={{ maxHeight: 480, overflow: 'auto' }}>
            {pageEntries.map((icon) => (
              <button
                key={icon.definition.id}
                type="button"
                aria-pressed={selected?.digest === icon.digest}
                onClick={() => { setSelected(icon); setEditing(false); setNewId(`${icon.definition.id}_copy`); }}
                style={{ display: 'flex', alignItems: 'center', gap: 8, width: '100%' }}
              >
                <img
                  alt=""
                  width={24}
                  height={24}
                  src={previewSvgDataUrl029(icon.definition.artwork.text, icon.definition.tint, themeName === 'dark')}
                />
                {icon.definition.name}
              </button>
            ))}
            {visible.length > PAGE_SIZE && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 8 }}>
                <p style={{ margin: 0 }}>
                  Showing {currentPage * PAGE_SIZE + 1}–{Math.min((currentPage + 1) * PAGE_SIZE, visible.length)} of {visible.length}.
                </p>
                <button
                  type="button"
                  className="coral-button coral-button--quiet"
                  disabled={currentPage === 0}
                  onClick={() => setPage((value) => Math.max(0, value - 1))}
                >
                  Previous page
                </button>
                <button
                  type="button"
                  className="coral-button coral-button--quiet"
                  disabled={currentPage + 1 >= totalPages}
                  onClick={() => setPage((value) => Math.min(totalPages - 1, value + 1))}
                >
                  Next page
                </button>
              </div>
            )}
          </div>
          {selected && (
            <section aria-label="Icon preview">
              <h2>{selected.definition.name}</h2>
              {!editing && (
                <>
                  <div style={{ maxWidth: 560, overflow: 'auto' }}>
                    {[false, true].map((dark) => (
                      <div key={String(dark)} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: 8, background: dark ? '#222' : '#fff' }}>
                        {[24, 48, 96, 256].map((size) => (
                          <img
                            key={size}
                            alt={`${selected.definition.name}, ${size} pixels, ${dark ? 'dark' : 'light'}`}
                            width={size}
                            height={size}
                            src={previewSvgDataUrl029(selected.definition.artwork.text, selected.definition.tint, dark)}
                          />
                        ))}
                      </div>
                    ))}
                  </div>
                  <button type="button" className="coral-button coral-button--secondary" onClick={() => setEditing(true)}>
                    Edit icon details
                  </button>
                  <button type="button" className="coral-button coral-button--secondary" onClick={() => void save([selected])}>
                    Save selected icon
                  </button>
                  <button type="button" className="coral-button coral-button--secondary" onClick={() => exportIcons([selected])}>
                    Export selected icon
                  </button>
                  <button
                    type="button"
                    className="coral-button coral-button--primary"
                    disabled={busy || Boolean(differs) || Boolean(placeDisabledReason)}
                    title={placeDisabledReason}
                    onClick={() => place(selected)}
                  >
                    Place in diagram
                  </button>
                  {placeDisabledReason && (
                    <p role="note" className="coral-notice" style={{ padding: '6px 10px', marginTop: 6 }}>
                      {placeDisabledReason}
                    </p>
                  )}
                  {differs && documentRecord && (
                    <div role="group" aria-label="Document icon revision differs">
                      <p>This document contains a different revision. Updating also changes its existing copies; connected ports are checked first.</p>
                      <button
                        type="button"
                        className="coral-button coral-button--secondary"
                        disabled={busy || Boolean(placeDisabledReason)}
                        onClick={() => place(documentRecord)}
                      >
                        Keep document version and place
                      </button>
                      <button
                        type="button"
                        className="coral-button coral-button--primary"
                        disabled={busy || Boolean(placeDisabledReason)}
                        onClick={() => place(selected, true)}
                      >
                        Update document and place
                      </button>
                    </div>
                  )}
                  <label>
                    New icon ID
                    <input aria-label="New icon ID" value={newId} onChange={(event) => setNewId(event.target.value)} />
                  </label>
                  <button
                    type="button"
                    className="coral-button coral-button--secondary"
                    onClick={() => commit({ ...selected.definition, id: newId, symbolId: `local.${newId}` })}
                  >
                    Save as new ID
                  </button>
                  {library.icons.some((icon) => icon.definition.id === selected.definition.id) && (
                    <button
                      type="button"
                      className="coral-button coral-button--quiet"
                      onClick={() => {
                        if (window.confirm('Delete this stored icon? Existing documents keep their copy.')) {
                          void library.remove(selected.definition.id).then(() => setSelected(undefined));
                        }
                      }}
                    >
                      Delete stored icon
                    </button>
                  )}
                </>
              )}
              {editing && resolved && (
                <SymbolEditor029
                  definition={selected.definition}
                  symbol={resolved}
                  onCommit={commit}
                  onBack={() => setEditing(false)}
                />
              )}
            </section>
          )}
        </div>
      </div>
    </CoralDialog>
  );
}
