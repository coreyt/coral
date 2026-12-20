import { ShapeRenderer, UserSymbolArtwork029 } from '@coral-viz/viz';
import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type DragEvent as ReactDragEvent,
  type KeyboardEvent as ReactKeyboardEvent,
  type MouseEvent as ReactMouseEvent,
} from 'react';
import { searchSymbolPaletteEntries029, type SymbolPaletteEntry029 } from '../authoringModel';
import type { NotationType } from '../hooks/diagramUtils';

export const CORAL_STENCIL_MIME = 'application/x-coral-stencil';

export interface StencilDragPayload0220 {
  key: string;
  kind: SymbolPaletteEntry029['kind'];
  typeWord?: string;
  symbol?: string;
  name: string;
  defaultSize: { width: number; height: number };
}

export interface StencilDockProps {
  open: boolean;
  wideViewport: boolean;
  onOpen: () => void;
  onClose: () => void;
  notation: NotationType;
  entries: readonly SymbolPaletteEntry029[];
  readOnlyReason: string | null;
  editionHint?: string | null;
  onPlaceStencil: (
    entryKey: string,
    position?: { x: number; y: number },
    options?: { pinned?: boolean },
  ) => void;
  onOpenMyIcons?: () => void;
}

function StencilTile({
  entry,
  disabled,
  readOnlyReason,
  onPlace,
  suppressNextClickRef,
  scheduleSuppressReset,
}: {
  entry: SymbolPaletteEntry029;
  disabled: boolean;
  readOnlyReason: string | null;
  onPlace: StencilDockProps['onPlaceStencil'];
  suppressNextClickRef: { current: string | null };
  scheduleSuppressReset: () => void;
}) {
  const defaultWidth = entry.defaultSize?.width ?? entry.shape?.defaultSize.width ?? 120;
  const defaultHeight = entry.defaultSize?.height ?? entry.shape?.defaultSize.height ?? 60;
  const scale = 24 / Math.max(1, defaultWidth, defaultHeight);
  const fill = typeof entry.symbolDefaults?.fill === 'string' ? entry.symbolDefaults.fill : 'none';
  const stroke = typeof entry.symbolDefaults?.stroke === 'string' ? entry.symbolDefaults.stroke : '#1c2530';
  const strokeWidth = typeof entry.symbolDefaults?.strokeWidth === 'number' ? entry.symbolDefaults.strokeWidth : 1.5;
  const strokeDasharray = typeof entry.symbolDefaults?.strokeDasharray === 'string'
    ? entry.symbolDefaults.strokeDasharray
    : undefined;

  const handleDragStart = (event: ReactDragEvent<HTMLButtonElement>) => {
    if (disabled) {
      event.preventDefault();
      return;
    }
    const payload: StencilDragPayload0220 = {
      key: entry.key,
      kind: entry.kind,
      ...(entry.typeWord !== undefined ? { typeWord: entry.typeWord } : {}),
      ...(entry.symbol !== undefined ? { symbol: entry.symbol } : {}),
      name: entry.name,
      defaultSize: { width: defaultWidth, height: defaultHeight },
    };
    // Allow 'copyMove' so Shift-drag (which browsers negotiate as 'move' intent) still fires drop.
    event.dataTransfer.effectAllowed = 'copyMove';
    event.dataTransfer.setData(CORAL_STENCIL_MIME, JSON.stringify(payload));
  };

  const handleKeyDown = (event: ReactKeyboardEvent<HTMLButtonElement>) => {
    if (event.repeat) return; // guard repeated placement while key held
    if (event.key !== 'Enter' && event.key !== ' ') return;
    event.preventDefault();
    event.stopPropagation();
    suppressNextClickRef.current = entry.key;
    scheduleSuppressReset();
    if (!disabled) {
      onPlace(entry.key, undefined, { pinned: event.shiftKey });
    }
  };

  const handleKeyUp = (event: ReactKeyboardEvent<HTMLButtonElement>) => {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    event.preventDefault();
    queueMicrotask(() => {
      if (suppressNextClickRef.current === entry.key) {
        suppressNextClickRef.current = null;
      }
    });
  };

  const handleClick = (event: ReactMouseEvent<HTMLButtonElement>) => {
    if (suppressNextClickRef.current === entry.key) {
      suppressNextClickRef.current = null;
      return;
    }
    if (!disabled) {
      onPlace(entry.key, undefined, { pinned: event.shiftKey });
    }
  };

  return (
    <button
      type="button"
      className="coral-stencil-tile"
      aria-label={entry.name}
      aria-disabled={disabled ? 'true' : undefined}
      draggable={!disabled}
      data-stencil-key={entry.key}
      title={disabled && readOnlyReason
        ? readOnlyReason
        : `${entry.name} — drag to canvas or press Enter/Space (Shift to pin)`}
      onDragStart={handleDragStart}
      onKeyDown={handleKeyDown}
      onKeyUp={handleKeyUp}
      onClick={handleClick}
    >
      <span className="coral-stencil-tile__thumb" data-coral-symbol-thumbnail="" aria-hidden="true">
        {entry.user ? (
          <UserSymbolArtwork029 symbol={entry.user} fit={24} color="#1c2530" />
        ) : (
          entry.shape && (
            <ShapeRenderer
              shape={entry.shape}
              symbolId={entry.symbolId}
              width={Math.max(8, Math.round(defaultWidth * scale))}
              height={Math.max(8, Math.round(defaultHeight * scale))}
              fill={fill}
              stroke={stroke}
              strokeWidth={strokeWidth}
              strokeDasharray={strokeDasharray}
              renderStyle028="hifi"
              paper="#ffffff"
            />
          )
        )}
      </span>
      <span className="coral-stencil-tile__label">{entry.name}</span>
    </button>
  );
}

/**
 * Collapsible, notation-scoped symbol dock placed inside `.coral-canvas-stage`
 * before the canvas pane.
 */
export function StencilDock({
  open,
  wideViewport,
  onOpen,
  onClose,
  notation,
  entries,
  readOnlyReason,
  editionHint = null,
  onPlaceStencil,
  onOpenMyIcons,
}: StencilDockProps) {
  const [query, setQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [myIconsExpanded, setMyIconsExpanded] = useState(false);
  const showButtonRef = useRef<HTMLButtonElement>(null);
  const restoreFocusOnCloseRef = useRef(false);
  const suppressNextClickRef = useRef<string | null>(null);
  const suppressTimerRef = useRef<number | null>(null);
  const docHeadingId = useId();
  const bundledHeadingId = useId();
  const myIconsHeadingId = useId();

  const scheduleSuppressReset = () => {
    if (suppressTimerRef.current !== null) {
      window.clearTimeout(suppressTimerRef.current);
    }
    suppressTimerRef.current = window.setTimeout(() => {
      suppressNextClickRef.current = null;
      suppressTimerRef.current = null;
    }, 50);
  };

  useEffect(() => () => {
    if (suppressTimerRef.current !== null) {
      window.clearTimeout(suppressTimerRef.current);
    }
  }, []);

  useEffect(() => {
    setSelectedCategory('All');
    setQuery('');
  }, [notation]);

  useEffect(() => {
    if (!open && restoreFocusOnCloseRef.current) {
      restoreFocusOnCloseRef.current = false;
      queueMicrotask(() => {
        if (showButtonRef.current?.isConnected) {
          showButtonRef.current.focus();
        }
      });
    }
  }, [open]);

  const categories = useMemo(() => {
    const found: string[] = [];
    for (const entry of entries) {
      if (entry.kind !== 'bundled' || !entry.categories) continue;
      for (const category of entry.categories) {
        if (!found.includes(category)) found.push(category);
      }
    }
    return found.length > 0 ? ['All', ...found] : [];
  }, [entries]);

  const activeCategory = categories.includes(selectedCategory) ? selectedCategory : 'All';

  const matchingEntries = useMemo(
    () => searchSymbolPaletteEntries029(entries, query),
    [entries, query],
  );

  const documentEntries = useMemo(
    () => (notation === 'uml-sequence' ? [] : matchingEntries.filter((entry) => entry.kind === 'document')),
    [matchingEntries, notation],
  );
  const libraryEntries = useMemo(
    () => (notation === 'uml-sequence' ? [] : matchingEntries.filter((entry) => entry.kind === 'library')),
    [matchingEntries, notation],
  );
  const allLibraryEntries = useMemo(
    () => (notation === 'uml-sequence' ? [] : entries.filter((entry) => entry.kind === 'library')),
    [entries, notation],
  );
  const bundledEntries = useMemo(() => {
    const bundled = matchingEntries.filter((entry) => entry.kind === 'bundled');
    return activeCategory === 'All'
      ? bundled
      : bundled.filter((entry) => entry.categories?.includes(activeCategory));
  }, [activeCategory, matchingEntries]);

  const disabled = readOnlyReason !== null;
  const floating = open && !wideViewport;
  const myIconsOpen = myIconsExpanded || (query.trim().length > 0 && libraryEntries.length > 0);

  const requestClose = () => {
    restoreFocusOnCloseRef.current = true;
    onClose();
  };

  if (!open) {
    return (
      <div className="coral-stencil-rail">
        <button
          ref={showButtonRef}
          type="button"
          className="coral-button coral-button--quiet coral-stencil-rail__toggle"
          aria-label="Show Stencil Palette"
          aria-expanded={false}
          title="Show Stencil Palette"
          onClick={onOpen}
        >
          <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
            <rect x="2" y="2" width="5" height="5" rx="1" />
            <rect x="9" y="2" width="5" height="5" rx="1" />
            <rect x="2" y="9" width="5" height="5" rx="1" />
            <circle cx="11.5" cy="11.5" r="2.5" />
          </svg>
        </button>
      </div>
    );
  }

  return (
    <>
      {floating && <div className="coral-stencil-rail coral-stencil-rail--spacer" aria-hidden="true" />}
      <aside
        role="region"
        aria-label="Stencil Palette"
        data-coral-canvas-overlay={floating ? 'symbols' : undefined}
        className={`coral-stencil-dock${floating ? ' coral-stencil-dock--floating' : ''}`}
        onKeyDown={(event) => {
          if (floating && event.key === 'Escape') {
            event.preventDefault();
            event.stopPropagation();
            requestClose();
          }
        }}
      >
        <div className="coral-stencil-dock__header">
          <span className="coral-stencil-dock__title">Symbols</span>
          <button
            type="button"
            className="coral-button coral-button--quiet coral-stencil-dock__close"
            aria-label="Hide Stencil Palette"
            aria-expanded
            title="Hide Stencil Palette"
            onClick={requestClose}
          >
            <svg aria-hidden="true" width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.75">
              <path d="M10 3L5 8l5 5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
        </div>

        <div className="coral-stencil-dock__controls">
          <input
            type="search"
            className="coral-stencil-dock__search"
            aria-label="Search symbols"
            placeholder="Search symbols"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
          {categories.length > 0 && (
            <div role="group" aria-label="Symbol categories" className="coral-stencil-dock__categories">
              {categories.map((category) => (
                <button
                  key={category}
                  type="button"
                  className="coral-stencil-dock__chip"
                  aria-pressed={activeCategory === category}
                  onClick={() => setSelectedCategory(category)}
                >
                  {category}
                </button>
              ))}
            </div>
          )}
          {readOnlyReason && (
            <div role="status" className="coral-stencil-dock__status">
              {readOnlyReason}
            </div>
          )}
          {editionHint && (
            <div className="coral-stencil-dock__hint">
              {editionHint}
            </div>
          )}
        </div>

        <div className="coral-stencil-dock__body">
          {documentEntries.length > 0 && (
            <section className="coral-stencil-dock__section" aria-labelledby={docHeadingId}>
              <h3 id={docHeadingId} className="coral-stencil-dock__section-title">Document Symbols</h3>
              <div className="coral-stencil-dock__grid">
                {documentEntries.map((entry) => (
                  <StencilTile
                    key={entry.key}
                    entry={entry}
                    disabled={disabled}
                    readOnlyReason={readOnlyReason}
                    onPlace={onPlaceStencil}
                    suppressNextClickRef={suppressNextClickRef}
                    scheduleSuppressReset={scheduleSuppressReset}
                  />
                ))}
              </div>
            </section>
          )}

          <section className="coral-stencil-dock__section" aria-labelledby={bundledHeadingId}>
            <h3 id={bundledHeadingId} className="coral-stencil-dock__section-title">Symbols</h3>
            {bundledEntries.length > 0 ? (
              <div className="coral-stencil-dock__grid">
                {bundledEntries.map((entry) => (
                  <StencilTile
                    key={entry.key}
                    entry={entry}
                    disabled={disabled}
                    readOnlyReason={readOnlyReason}
                    onPlace={onPlaceStencil}
                    suppressNextClickRef={suppressNextClickRef}
                    scheduleSuppressReset={scheduleSuppressReset}
                  />
                ))}
              </div>
            ) : (
              <div className="coral-stencil-dock__empty">No symbols match</div>
            )}
          </section>

          {notation !== 'uml-sequence' && (
            <section className="coral-stencil-dock__section" aria-labelledby={myIconsHeadingId}>
              <button
                type="button"
                id={myIconsHeadingId}
                className="coral-stencil-dock__section-toggle"
                aria-expanded={myIconsOpen}
                onClick={() => setMyIconsExpanded((previous) => !previous)}
              >
                <span>{`My Icons${allLibraryEntries.length > 0 ? ` (${allLibraryEntries.length})` : ''}`}</span>
                <span aria-hidden="true">{myIconsOpen ? '▾' : '▸'}</span>
              </button>
              {myIconsOpen && (
                libraryEntries.length > 0 ? (
                  <div className="coral-stencil-dock__grid">
                    {libraryEntries.map((entry) => (
                      <StencilTile
                        key={entry.key}
                        entry={entry}
                        disabled={disabled}
                        readOnlyReason={readOnlyReason}
                        onPlace={onPlaceStencil}
                        suppressNextClickRef={suppressNextClickRef}
                        scheduleSuppressReset={scheduleSuppressReset}
                      />
                    ))}
                  </div>
                ) : (
                  <div className="coral-stencil-dock__empty">
                    <span>{allLibraryEntries.length > 0 ? 'No matching icons' : 'No saved icons'}</span>
                    {onOpenMyIcons && (
                      <button
                        type="button"
                        className="coral-button coral-button--quiet coral-stencil-dock__manage"
                        onClick={onOpenMyIcons}
                      >
                        Open My Icons
                      </button>
                    )}
                  </div>
                )
              )}
            </section>
          )}
        </div>
      </aside>
    </>
  );
}
