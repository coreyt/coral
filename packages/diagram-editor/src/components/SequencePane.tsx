/**
 * Canvas pane for UML sequence documents (Slice 70). It replaces the generic
 * React Flow canvas: the shared sequence scene is the only geometry, so there
 * is no dragging, connecting, or reflow.
 */

import { useState } from 'react';
import {
  SequenceDiagram,
  type DiagramFontSettings,
  type SequenceRevealTarget,
  type SequenceSelection,
  type SequenceSelectionKind,
} from '@coral-viz/viz';
import { baseRenderStyle028, caveatFontCss028, type RenderStyle0214, type RenderStyleInput0214 } from '@coral-viz/render';
import type { GraphIR } from '../printer';
import type { CanvasUpdateStatus } from './CanvasPane';
import { NavigationContextMenu, type NavigationContextMenuState } from './NavigationContextMenu';
import { CORAL_STENCIL_MIME } from './StencilDock';

const SELECTABLE_SEQUENCE_KINDS: readonly SequenceSelectionKind[] = [
  'participant', 'message', 'activation', 'note', 'fragment', 'operand', 'region', 'group',
];

function selectionFromSequenceElement(target: EventTarget | null): { element: Element; selection: SequenceSelection } | null {
  if (!(target instanceof Element)) return null;
  const group = target.closest('g[role="button"]');
  if (!group) return null;
  const frameId = group.getAttribute('data-coral-fragment-frame');
  if (frameId !== null) return { element: group, selection: { kind: 'fragment', id: frameId } };
  for (const kind of SELECTABLE_SEQUENCE_KINDS) {
    if (kind === 'fragment') continue;
    const id = group.getAttribute(`data-coral-sequence-${kind}`);
    if (id !== null) return { element: group, selection: { kind, id } };
  }
  return null;
}

export interface SequencePaneProps {
  renderStyle028: RenderStyle0214;
  onRenderStyle028Change: (style: RenderStyleInput0214) => void;
  graph: GraphIR;
  selected: SequenceSelection | null;
  error: string | null;
  onSelect: (selection: SequenceSelection | null) => void;
  revealTarget?: SequenceRevealTarget | null;
  onShowInSource?: (selection: SequenceSelection) => void;
  theme?: Record<string, string>;
  themeMode?: 'light' | 'dark';
  /** The document font, resolved exactly as SVG export resolves it. */
  fontSettings?: DiagramFontSettings;
  /** The live update owner, displayed exactly as the generic canvas displays it. */
  updateStatus?: CanvasUpdateStatus | null;
  stencilDropDisabled?: boolean;
  onDropStencil?: (entryKey: string) => void;
}

export function SequencePane({ graph, selected, error, onSelect, revealTarget = null, onShowInSource,
  theme, themeMode, fontSettings, renderStyle028, onRenderStyle028Change, updateStatus = null,
  stencilDropDisabled = false, onDropStencil }: SequencePaneProps) {
  const [navMenu, setNavMenu] = useState<{ menu: NavigationContextMenuState; selection: SequenceSelection } | null>(null);
  return (
    <section
      className="coral-sequence-pane"
      aria-label="Sequence diagram canvas"
      style={{ width: '100%', height: '100%', overflow: 'auto', background: theme?.canvasBg }}
      onClick={(event) => { if (event.target === event.currentTarget) onSelect(null); }}
      onScroll={() => setNavMenu(null)}
      onKeyDownCapture={(event) => {
        if ((event.key === 'ContextMenu' || (event.shiftKey && event.key === 'F10')) && onShowInSource) {
          const hit = selectionFromSequenceElement(event.target);
          if (!hit) return;
          event.preventDefault();
          event.stopPropagation();
          const rect = hit.element.getBoundingClientRect();
          setNavMenu({
            menu: {
              x: rect.left + rect.width / 2,
              y: rect.top + rect.height / 2,
              returnFocusTo: hit.element as unknown as HTMLElement,
            },
            selection: hit.selection,
          });
        }
      }}
      onDragOver={(event) => {
        const types = [...(event.dataTransfer?.types ?? [])];
        if (!types.includes(CORAL_STENCIL_MIME)) return;
        if (stencilDropDisabled || !onDropStencil) return;
        event.preventDefault();
        event.stopPropagation();
        if (event.dataTransfer) {
          event.dataTransfer.dropEffect = event.shiftKey ? 'move' : 'copy';
        }
      }}
      onDrop={(event) => {
        const types = [...(event.dataTransfer?.types ?? [])];
        if (!types.includes(CORAL_STENCIL_MIME)) return;
        event.preventDefault();
        event.stopPropagation();
        if (stencilDropDisabled || !onDropStencil) return;
        const raw = event.dataTransfer?.getData(CORAL_STENCIL_MIME);
        if (!raw) return;
        try {
          const payload = JSON.parse(raw) as { key?: string };
          if (typeof payload.key === 'string') onDropStencil(payload.key);
        } catch {
          // Ignore malformed drag payload.
        }
      }}
    >
      <style>{caveatFontCss028()}</style>
      <div
        style={{
          position: 'sticky',
          top: 8,
          left: 'calc(var(--coral-stencil-overlay-width, 0px) + 8px)',
          zIndex: 2,
          display: 'inline-flex',
          alignItems: 'center',
          gap: 8,
          pointerEvents: 'none',
        }}
      >
        <label style={{ display: 'inline-block', padding: '4px 6px', pointerEvents: 'auto', background: theme?.controlBg ?? '#fff' }}>
          Style{' '}
          <select aria-label="Diagram style" value={renderStyle028}
            onChange={(event) => onRenderStyle028Change(event.target.value as RenderStyleInput0214)}>
            <option value="lowfi">Lowfi</option><option value="hifi">Hifi</option><option value="anemone">Anemone</option>
          </select>
        </label>
        {updateStatus && (
          <div
            data-testid="visible-update-status"
            data-update-kind={updateStatus.kind}
            // Display only: selection and scrolling beneath it stay available.
            style={{
              display: 'inline-block',
              padding: '4px 8px',
              pointerEvents: 'none',
              borderRadius: 4,
              background: theme?.floatingToolbarBg,
              color: theme?.controlText,
              fontSize: 12,
            }}
          >
            {updateStatus.message}
          </div>
        )}
      </div>
      {error && <div role="status" className="coral-sequence-pane__status" style={{ padding: 8, fontSize: 12 }}>{error}</div>}
      <SequenceDiagram
        graph={graph}
        selected={selected}
        onSelect={onSelect}
        revealTarget={revealTarget}
        onContextMenu={onShowInSource ? (selection, event) => {
          event.preventDefault();
          onSelect(selection);
          setNavMenu({
            menu: {
              x: event.clientX,
              y: event.clientY,
              returnFocusTo: event.currentTarget as unknown as HTMLElement,
            },
            selection,
          });
        } : undefined}
        themeMode={themeMode}
        fontSettings={fontSettings}
        renderStyle028={baseRenderStyle028(renderStyle028)}
        renderStyle0214={renderStyle028}
      />
      <NavigationContextMenu
        menu={navMenu?.menu ?? null}
        ariaLabel="Sequence element navigation menu"
        onClose={() => setNavMenu(null)}
        theme={theme ?? {}}
        items={navMenu && onShowInSource ? [{
          id: 'show-in-source',
          label: 'Show in Source',
          shortcut: 'Alt+Shift+S',
          onSelect: () => onShowInSource(navMenu.selection),
        }] : []}
      />
    </section>
  );
}
