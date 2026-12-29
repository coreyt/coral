/**
 * SequenceDiagram - canvas surface for UML sequence documents (Slice 70).
 *
 * Draws the shared `sequencePrimitives` of the render package's sequence
 * scene, so canvas and SVG export show the same elements and geometry. It
 * computes no geometry and never uses React Flow or ELK.
 */

import { createElement, useEffect, useMemo, useRef, useState, type KeyboardEvent, type MouseEvent, type ReactNode } from 'react';
import {
  baseRenderStyle028,
  prepareSequenceScene028,
  type SequenceGraph,
  type SequencePrimitive,
  type SequenceTheme,
  type ParrotfishModelInput,
  visualStyle028,
  type RenderStyle028,
  type RenderStyleInput0214,
} from '@coral-viz/render';
import { normalizeDiagramFontSettings, type DiagramFontSettings } from '../file/schema.js';

export type SequenceSelectionKind = 'participant' | 'message' | 'activation' | 'note' | 'fragment' | 'operand' | 'region' | 'group';
export interface SequenceSelection { kind: SequenceSelectionKind; id: string; }
export interface SequenceRevealTarget { token: number; kind: SequenceSelectionKind; id: string; }

export interface SequenceDiagramProps {
  renderStyle028?: RenderStyle028;
  renderStyle0214?: RenderStyleInput0214;
  parrotfish?: ParrotfishModelInput;
  graph: SequenceGraph;
  theme?: SequenceTheme;
  themeMode?: 'light' | 'dark';
  /** Document font settings; the same resolution as SVG export (R-033). */
  fontSettings?: DiagramFontSettings;
  fontSize?: number;
  fontFamily?: string;
  selected?: SequenceSelection | null;
  onSelect?: (selection: SequenceSelection) => void;
  onContextMenu?: (selection: SequenceSelection, event: MouseEvent) => void;
  revealTarget?: SequenceRevealTarget | null;
}

const SELECTABLE = ['participant', 'message', 'activation', 'note', 'fragment', 'operand', 'region', 'group'] as const;

function reactName(name: string): string {
  if (name === 'class') return 'className';
  return name.startsWith('data-') || name.startsWith('aria-') ? name : name.replace(/-([a-z])/g, (_match, letter: string) => letter.toUpperCase());
}

export function SequenceDiagram({ graph, theme, themeMode = 'light', fontSettings, fontSize, fontFamily,
  renderStyle028 = 'lowfi', renderStyle0214, parrotfish, selected, onSelect, onContextMenu, revealTarget = null }: SequenceDiagramProps) {
  const svgRef = useRef<SVGSVGElement>(null);
  const lastRevealTokenRef = useRef<number | null>(null);
  const [navHighlight, setNavHighlight] = useState<{ kind: SequenceSelectionKind; id: string; token: number } | null>(null);
  const baseStyle = baseRenderStyle028(renderStyle0214 ?? renderStyle028);
  const visual = visualStyle028(baseStyle, themeMode);
  const layout = useMemo(() => {
    try {
      return { prepared: prepareSequenceScene028(graph, {
        style: baseStyle,
        ...(renderStyle0214 ? { renderStyle: renderStyle0214 } : {}),
        ...(parrotfish !== undefined ? { parrotfish } : {}),
        theme: themeMode,
        fontSize: fontSize ?? (fontSettings ? undefined : visual.labelSize),
        fontFamily: fontFamily ?? (fontSettings ? undefined : visual.fontFamily),
        lineHeight: fontSettings ? undefined : 1.4,
        ...(fontSettings ? { fontSettings: normalizeDiagramFontSettings(fontSettings) } : {}),
      }, theme) };
    } catch (error) {
      return { error: error instanceof Error ? error.message : String(error) };
    }
  }, [graph, fontSettings, fontSize, fontFamily, baseStyle, renderStyle0214, parrotfish, themeMode, theme, visual]);

  // Separate timer lifecycle so React 19 StrictMode remount always re-arms cleanup.
  useEffect(() => {
    if (!navHighlight) return;
    const token = navHighlight.token;
    const timer = window.setTimeout(() => {
      setNavHighlight((current) => (current?.token === token ? null : current));
    }, 2000);
    return () => window.clearTimeout(timer);
  }, [navHighlight]);

  useEffect(() => {
    if (!revealTarget) {
      lastRevealTokenRef.current = null;
      return;
    }
    if (revealTarget.token === lastRevealTokenRef.current) return;
    const svg = svgRef.current;
    if (!svg || !layout.prepared) return;
    const targetAttr = revealTarget.kind === 'fragment'
      ? 'data-coral-fragment-frame'
      : `data-coral-sequence-${revealTarget.kind}`;
    const candidate = [...svg.querySelectorAll<SVGGElement>('g[role="button"]')]
      .find((element) => element.getAttribute(targetAttr) === revealTarget.id);
    if (!candidate) return;
    lastRevealTokenRef.current = revealTarget.token;
    (candidate as unknown as { scrollIntoView?: (options?: ScrollIntoViewOptions) => void })
      .scrollIntoView?.({ block: 'center', inline: 'center' });
    (candidate as unknown as { focus?: (options?: FocusOptions) => void }).focus?.({ preventScroll: true });
    setNavHighlight({ kind: revealTarget.kind, id: revealTarget.id, token: revealTarget.token });
  }, [layout.prepared, revealTarget]);

  if (!layout.prepared) {
    return <div role="alert" className="coral-sequence-error">{layout.error}</div>;
  }
  const { scene, parts } = layout.prepared;

  const draw = (primitive: SequencePrimitive, key: string): ReactNode => {
    const props: Record<string, unknown> = { key };
    for (const [name, value] of Object.entries(primitive.attrs)) props[reactName(name)] = value;
    const kind = SELECTABLE.find((candidate) => `data-coral-sequence-${candidate}` in primitive.attrs);
    const frameId = primitive.attrs['data-coral-fragment-frame'];
    const selection: SequenceSelection | undefined = frameId !== undefined
      ? { kind: 'fragment', id: String(frameId) }
      : kind && kind !== 'fragment'
        ? { kind, id: String(primitive.attrs[`data-coral-sequence-${kind}`]) }
        : undefined;
    if (primitive.tag === 'g' && kind === 'fragment') props.role = 'group';
    if (primitive.tag === 'g' && selection) {
      const isSelected = selected?.kind === selection.kind && selected.id === selection.id;
      const isHighlighted = navHighlight?.kind === selection.kind && navHighlight.id === selection.id;
      Object.assign(props, {
        role: 'button',
        tabIndex: 0,
        style: { cursor: onSelect ? 'pointer' : undefined, outline: 'none' },
        ...(isSelected ? { 'aria-current': 'true', filter: 'drop-shadow(0 0 2px #2563eb)' } : {}),
        ...(isHighlighted ? {
          'data-coral-nav-highlight': 'true',
          filter: isSelected ? 'drop-shadow(0 0 3px #ca8a04) drop-shadow(0 0 2px #2563eb)' : 'drop-shadow(0 0 4px #ca8a04)',
        } : {}),
        onClick: (event: MouseEvent) => { event.stopPropagation(); onSelect?.(selection); },
        onContextMenu: (event: MouseEvent) => {
          if (!onContextMenu) return;
          event.stopPropagation();
          onContextMenu(selection, event);
        },
        onKeyDown: (event: KeyboardEvent) => {
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            event.stopPropagation();
            onSelect?.(selection);
          }
        },
      });
    }
    const children = [
      ...(selection && (onSelect || onContextMenu) ? (() => {
        const { kind: selectionKind, id } = selection;
        // Lifelines paint above shaded fragments/operands so vertical lines stay
        // uninterrupted; emit separate header and 12px lifeline hit rects for
        // participants so clicks on either the header or lifeline hit cleanly
        // without creating a full-width transparent curtain over operands.
        if (selectionKind === 'participant') {
          const participant = scene.participants.find((item) => item.id === id);
          if (participant) {
            return [
              createElement('rect', { key: `${key}.hit`,
                'data-coral-interaction-hit': id,
                x: participant.header.x, y: participant.header.y,
                width: participant.header.width, height: participant.header.height,
                fill: 'transparent', pointerEvents: 'all' }),
              createElement('rect', { key: `${key}.hit.lifeline`,
                'data-coral-interaction-hit': `${id}:lifeline`,
                x: participant.lifeline.x - 6, y: participant.lifeline.y1,
                width: 12, height: Math.max(0, participant.lifeline.y2 - participant.lifeline.y1),
                fill: 'transparent', pointerEvents: 'all' }),
            ];
          }
        }
        const hit = layout.prepared!.ownerLookup.hitBounds[`${selectionKind}:${id}`];
        return hit ? [createElement('rect', { key: `${key}.hit`,
          'data-coral-interaction-hit': id,
          x: hit.x, y: hit.y, width: hit.width, height: hit.height,
          fill: 'transparent', pointerEvents: 'all' })] : [];
      })() : []),
      ...(primitive.text !== undefined ? [primitive.text] : []),
      ...(primitive.children ?? []).map((child, index) => draw(child, `${key}.${index}`)),
    ];
    return createElement(primitive.tag, props, ...children);
  };

  return (
    <svg
      ref={svgRef}
      className="coral-sequence-diagram"
      xmlns="http://www.w3.org/2000/svg"
      width={scene.width}
      height={scene.height}
      viewBox={`0 0 ${scene.width} ${scene.height}`}
      // Not role="img": its descendants would become presentational and hide
      // the selectable elements from assistive technology (CR70-6).
      role="group"
      aria-label={scene.title}
      fontFamily={scene.font.cssFamily ?? fontFamily}
    >
      <title>{scene.title}</title>
      <desc>{scene.description}</desc>
      {parts.map((primitive, index) => draw(primitive, String(index)))}
    </svg>
  );
}
