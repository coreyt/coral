// @vitest-environment jsdom

import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { approvedNotationTypeWords0214, approvedNotationTypeWords0217, documentCatalog029, projectInstalledSourceToSuccessor028 } from '@coral-viz/render';
import { getSourceSymbolPaletteEntries029, userSymbolPaletteEntry029 } from '../src/authoringModel';
import { CORAL_STENCIL_MIME, StencilDock } from '../src/components/StencilDock';

const ARTWORK = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><rect x="2" y="2" width="20" height="20"/></svg>';
const DOC_SOURCE = [
  '@diagram architecture',
  '@coralVersion "0.2.9"',
  '@symbol shield {',
  '  name "Shield"',
  '  tags "security"',
  '  size 24 x 24',
  '  artwork svg """',
  ARTWORK,
  '"""',
  '}',
  'g service [symbol: "local.shield"]',
  '',
].join('\n');

const LIB_SOURCE = [
  '@diagram architecture',
  '@coralVersion "0.2.9"',
  '@symbol lock {',
  '  name "Vault Lock"',
  '  tags "vault"',
  '  size 32 x 32',
  '  artwork svg """',
  ARTWORK,
  '"""',
  '}',
  '',
].join('\n');

function buildArchEntries() {
  const docDefs = projectInstalledSourceToSuccessor028(DOC_SOURCE).graph!.userSymbols029!;
  const libDefs = projectInstalledSourceToSuccessor028(LIB_SOURCE).graph!.userSymbols029!;
  const libCatalog = documentCatalog029('architecture', libDefs, '0.2.14');
  const libUser = libCatalog.userSymbols.get('local.lock')!;
  const extra = [userSymbolPaletteEntry029(libUser, 'library', libDefs[0])];
  const words = [...approvedNotationTypeWords0214('architecture'), 'group'];
  return getSourceSymbolPaletteEntries029('architecture', words, docDefs, extra, {
    edition: '0.2.14',
    deduplicateSymbols: true,
  });
}

function buildInfraEntries() {
  const words = [...approvedNotationTypeWords0214('infrastructure'), 'group'];
  return getSourceSymbolPaletteEntries029('infrastructure', words, [], [], {
    edition: '0.2.14',
    deduplicateSymbols: true,
  });
}

function buildSequenceEntries() {
  return getSourceSymbolPaletteEntries029('uml-sequence', ['participant', 'actor'], [], [], {
    edition: '0.2.8',
    deduplicateSymbols: true,
  });
}

describe('StencilDock', () => {
  it('renders an icon-only collapsed rail without text spans when closed and a floating overlay drawer on narrow viewports', () => {
    const onOpen = vi.fn();
    const onClose = vi.fn();
    const entries = buildArchEntries();
    const { rerender } = render(
      <StencilDock
        open={false}
        wideViewport={false}
        onOpen={onOpen}
        onClose={onClose}
        notation="architecture"
        entries={entries}
        readOnlyReason={null}
        onPlaceStencil={vi.fn()}
      />,
    );

    const showButton = screen.getByRole('button', { name: 'Show Stencil Palette' });
    expect(showButton.querySelector('svg[aria-hidden="true"]')).not.toBeNull();
    expect(showButton.querySelector('span')).toBeNull();
    expect(screen.queryByRole('region', { name: 'Stencil Palette' })).toBeNull();
    fireEvent.click(showButton);
    expect(onOpen).toHaveBeenCalledOnce();

    rerender(
      <StencilDock
        open
        wideViewport={false}
        onOpen={onOpen}
        onClose={onClose}
        notation="architecture"
        entries={entries}
        readOnlyReason={null}
        onPlaceStencil={vi.fn()}
      />,
    );

    const dock = screen.getByRole('region', { name: 'Stencil Palette' });
    expect(dock.getAttribute('data-coral-canvas-overlay')).toBe('symbols');
    fireEvent.keyDown(dock, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledOnce();
    fireEvent.click(within(dock).getByRole('button', { name: 'Hide Stencil Palette' }));
    expect(onClose).toHaveBeenCalledTimes(2);
  });

  it('renders wide docked region without overlay attribute, exact DS-UI-002 sections, SVG thumbnails with defaults, and never descriptions', () => {
    const entries = buildInfraEntries();
    render(
      <StencilDock
        open
        wideViewport
        onOpen={vi.fn()}
        onClose={vi.fn()}
        notation="infrastructure"
        entries={entries}
        readOnlyReason={null}
        onPlaceStencil={vi.fn()}
      />,
    );

    const dock = screen.getByRole('region', { name: 'Stencil Palette' });
    expect(dock.getAttribute('data-coral-canvas-overlay')).toBeNull();
    expect(within(dock).getByLabelText('Search symbols')).toBeDefined();
    expect(within(dock).getByRole('heading', { name: 'Symbols' })).toBeDefined();
    expect(within(dock).getByRole('button', { name: /My Icons/ })).toBeDefined();

    // Cloud Boundary thumbnail carries dashed stroke from symbolDefaults
    const boundaryBtn = within(dock).getByRole('button', { name: 'Cloud Boundary' });
    const thumb = boundaryBtn.querySelector('[data-coral-symbol-thumbnail]')!;
    expect(thumb.innerHTML).toContain('stroke-dasharray="6 4"');
    // Descriptions from render catalog are never surfaced
    expect(dock.textContent).not.toContain('Deployable application');
  });

  it('supports Document Symbols, collapsible My Icons, category chips, search, and excludes My Icons in uml-sequence', () => {
    const entries = buildArchEntries();
    const { rerender } = render(
      <StencilDock
        open
        wideViewport
        onOpen={vi.fn()}
        onClose={vi.fn()}
        notation="architecture"
        entries={entries}
        readOnlyReason={null}
        onPlaceStencil={vi.fn()}
      />,
    );

    const dock = screen.getByRole('region', { name: 'Stencil Palette' });
    expect(within(dock).getByRole('heading', { name: 'Document Symbols' })).toBeDefined();
    expect(within(dock).getByRole('button', { name: 'Shield' })).toBeDefined();

    const myIconsToggle = within(dock).getByRole('button', { name: /My Icons/ });
    expect(myIconsToggle.getAttribute('aria-expanded')).toBe('false');
    expect(within(dock).queryByRole('button', { name: 'Vault Lock' })).toBeNull();
    fireEvent.click(myIconsToggle);
    expect(myIconsToggle.getAttribute('aria-expanded')).toBe('true');
    expect(within(dock).getByRole('button', { name: 'Vault Lock' })).toBeDefined();

    // Category filter & search
    fireEvent.click(within(dock).getByRole('button', { name: 'Data', exact: true }));
    expect(within(dock).getByRole('button', { name: 'Database' })).toBeDefined();
    expect(within(dock).queryByRole('button', { name: 'Service' })).toBeNull();

    fireEvent.click(within(dock).getByRole('button', { name: 'All', exact: true }));
    fireEvent.change(within(dock).getByLabelText('Search symbols'), { target: { value: 'gateway' } });
    expect(within(dock).getByRole('button', { name: 'Load Balancer' })).toBeDefined();
    expect(within(dock).queryByRole('button', { name: 'Database' })).toBeNull();

    // uml-sequence excludes Document Symbols and My Icons
    rerender(
      <StencilDock
        open
        wideViewport
        onOpen={vi.fn()}
        onClose={vi.fn()}
        notation="uml-sequence"
        entries={buildSequenceEntries()}
        readOnlyReason={null}
        onPlaceStencil={vi.fn()}
      />,
    );
    expect(within(dock).queryByRole('heading', { name: 'Document Symbols' })).toBeNull();
    expect(within(dock).queryByRole('button', { name: /My Icons/ })).toBeNull();
    expect(within(dock).getByRole('button', { name: 'Participant' })).toBeDefined();
    expect(within(dock).getByRole('button', { name: 'Actor' })).toBeDefined();
  });

  it('sets CORAL_STENCIL_MIME payload on dragStart and enforces single-activation keyboard parity with Shift pin', () => {
    const onPlace = vi.fn();
    const stateWords = [...approvedNotationTypeWords0217('uml-state'), 'group'];
    const entries = getSourceSymbolPaletteEntries029('uml-state', stateWords, [], [], {
      edition: '0.2.17',
      deduplicateSymbols: true,
    });
    render(
      <StencilDock
        open
        wideViewport
        onOpen={vi.fn()}
        onClose={vi.fn()}
        notation="uml-state"
        entries={entries}
        readOnlyReason={null}
        onPlaceStencil={onPlace}
      />,
    );

    const tile = screen.getByRole('button', { name: 'Initial State' });
    const data = new Map<string, string>();
    const dataTransfer = {
      effectAllowed: '',
      setData: vi.fn((mime: string, value: string) => { data.set(mime, value); }),
      getData: (mime: string) => data.get(mime) ?? '',
    };
    fireEvent.dragStart(tile, { dataTransfer });
    expect(dataTransfer.effectAllowed).toBe('copyMove');
    expect(JSON.parse(data.get(CORAL_STENCIL_MIME)!)).toMatchObject({
      key: 'type:initial',
      kind: 'bundled',
      typeWord: 'initial',
      name: 'Initial State',
      defaultSize: { width: 24, height: 24 },
    });

    // Keyboard Enter followed by synthetic click must NOT double-activate!
    fireEvent.keyDown(tile, { key: 'Enter' });
    fireEvent.click(tile);
    fireEvent.keyUp(tile, { key: 'Enter' });
    expect(onPlace).toHaveBeenCalledTimes(1);
    expect(onPlace).toHaveBeenLastCalledWith('type:initial', undefined, { pinned: false });

    // Space + Shift followed by synthetic click activates once with pinned: true
    fireEvent.keyDown(tile, { key: ' ', shiftKey: true });
    fireEvent.click(tile, { shiftKey: true });
    fireEvent.keyUp(tile, { key: ' ' });
    expect(onPlace).toHaveBeenCalledTimes(2);
    expect(onPlace).toHaveBeenLastCalledWith('type:initial', undefined, { pinned: true });

    // Subsequent normal pointer click works after microtask clears suppression
    vi.useFakeTimers();
    try {
      vi.advanceTimersByTime(100);
      fireEvent.click(tile, { shiftKey: true });
      expect(onPlace).toHaveBeenCalledTimes(3);
      expect(onPlace).toHaveBeenLastCalledWith('type:initial', undefined, { pinned: true });
    } finally {
      vi.useRealTimers();
    }
  });

  it('disables tiles with role="status" cue when readOnlyReason is set, while keeping group usable for non-blocking editionHint', () => {
    const onPlace = vi.fn();
    const entries = buildArchEntries();
    const { rerender } = render(
      <StencilDock
        open
        wideViewport
        onOpen={vi.fn()}
        onClose={vi.fn()}
        notation="architecture"
        entries={entries}
        readOnlyReason="Convert to Editable Coral to place symbols."
        onPlaceStencil={onPlace}
      />,
    );

    const status = screen.getByRole('status');
    expect(status.textContent).toContain('Convert to Editable Coral to place symbols.');
    const tile = screen.getByRole('button', { name: 'Service' });
    expect(tile.getAttribute('aria-disabled')).toBe('true');
    expect(tile.getAttribute('draggable')).toBe('false');
    fireEvent.click(tile);
    expect(onPlace).not.toHaveBeenCalled();

    const stateGroup = getSourceSymbolPaletteEntries029('uml-state', ['group'], [], [], {
      edition: '0.2.8',
      deduplicateSymbols: true,
    });
    rerender(
      <StencilDock
        open
        wideViewport
        onOpen={vi.fn()}
        onClose={vi.fn()}
        notation="uml-state"
        entries={stateGroup}
        readOnlyReason={null}
        editionHint="Edition 0.2.17 adds full visual symbols for this notation."
        onPlaceStencil={onPlace}
      />,
    );

    expect(screen.getByText('Edition 0.2.17 adds full visual symbols for this notation.')).toBeDefined();
    const groupTile = screen.getByRole('button', { name: 'group' });
    expect(groupTile.getAttribute('aria-disabled')).toBeNull();
    expect(groupTile.getAttribute('draggable')).toBe('true');
    fireEvent.click(groupTile);
    expect(onPlace).toHaveBeenCalledWith('type:group', undefined, { pinned: false });
  });

  it('shows expanded chevron when search auto-expands My Icons and ignores repeated keydown events', () => {
    const onPlace = vi.fn();
    render(
      <StencilDock
        open
        wideViewport
        onOpen={vi.fn()}
        onClose={vi.fn()}
        notation="architecture"
        entries={buildArchEntries()}
        readOnlyReason={null}
        onPlaceStencil={onPlace}
      />,
    );

    const myIconsToggle = screen.getByRole('button', { name: /My Icons/ });
    expect(myIconsToggle.getAttribute('aria-expanded')).toBe('false');
    expect(myIconsToggle.textContent).toContain('▸');

    fireEvent.change(screen.getByLabelText('Search symbols'), { target: { value: 'vault' } });
    expect(myIconsToggle.getAttribute('aria-expanded')).toBe('true');
    expect(myIconsToggle.textContent).toContain('▾');

    const vaultTile = screen.getByRole('button', { name: 'Vault Lock' });
    fireEvent.keyDown(vaultTile, { key: 'Enter', repeat: true });
    expect(onPlace).not.toHaveBeenCalled();

    fireEvent.keyDown(vaultTile, { key: 'Enter', repeat: false });
    expect(onPlace).toHaveBeenCalledTimes(1);
    expect(onPlace).toHaveBeenLastCalledWith('library:local.lock', undefined, { pinned: false });
  });
});
