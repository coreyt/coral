import React from 'react';
import { render } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { prepareSpatialScene028 } from '@coral-viz/render';

vi.mock('@xyflow/react', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@xyflow/react')>();
  return {
    ...actual,
    ReactFlowProvider: ({ children }: { children?: React.ReactNode }) => <>{children}</>,
    ReactFlow: ({ children, style }: { children?: React.ReactNode; style?: React.CSSProperties }) => (
      <div data-testid="canvas-rf" data-bg={style?.background ?? ''}>{children}</div>
    ),
    Background: ({ gap, color, style }: { gap?: number; color?: string; style?: React.CSSProperties }) => (
      <div data-testid="canvas-bg" data-gap={String(gap ?? '')} data-color={color ?? ''} data-opacity={String(style?.opacity ?? '')} />
    ),
    MiniMap: () => null,
    Controls: () => null,
    useReactFlow: () => ({
      fitView: vi.fn(),
      getViewport: () => ({ x: 0, y: 0, zoom: 1 }),
      setViewport: vi.fn(),
      screenToFlowPosition: (p: { x: number; y: number }) => p,
    }),
    useStore: (selector: (s: unknown) => unknown) => selector({ width: 800, height: 600, transform: [0, 0, 1] }),
  };
});

import { CanvasPane, type CanvasPaneProps } from '../src/components/CanvasPane.js';

function baseProps(overrides: Partial<CanvasPaneProps> = {}): CanvasPaneProps {
  return {
    nodes: [],
    edges: [],
    onNodesChange: vi.fn(),
    onEdgesChange: vi.fn(),
    onSelectionChange: vi.fn(),
    onConnect: vi.fn(),
    onReflow: vi.fn(),
    onUndo: vi.fn(),
    onRedo: vi.fn(),
    canUndo: false,
    canRedo: false,
    undoCount: 0,
    redoCount: 0,
    isReflowing: false,
    isLoading: false,
    showMinimap: false,
    showControls: false,
    fitViewOnLoad: false,
    documentKey: 1,
    theme: {
      canvasBg: '#ffffff',
      canvasText: '#000000',
      gridColor: '#dddddd',
      miniMapBg: '#ffffff',
      miniMapBorder: '#cccccc',
      miniMapMask: 'rgba(0,0,0,0.1)',
      floatingToolbarBg: '#ffffff',
      floatingToolbarShadow: 'none',
      controlBgHover: '#eeeeee',
      controlText: '#000000',
      controlBorder: '#cccccc',
    } as CanvasPaneProps['theme'],
    ...overrides,
  };
}

describe('Slice 30 CanvasPane live-canvas parity', () => {
  it('mounts SpatialSceneEffectDefs0221 with position:absolute and applies sketch background0214 + canvasPattern0216', () => {
    const sketchScene = prepareSpatialScene028({
      id: 'cp-sketch',
      metadata: { notation: 'sketch' },
      nodes: [{ id: 's1', type: 'step', symbol: 'sketch-step', label: 'Step', position: { x: 20, y: 20 }, dimensions: { width: 120, height: 60 } }],
      edges: [],
    }, { renderStyle: 'anemone', theme: 'light', notation: 'sketch' });

    const { container, getByTestId } = render(<CanvasPane {...baseProps({ scene028: sketchScene })} />);
    expect(getByTestId('canvas-rf').getAttribute('data-bg')?.toLowerCase()).toBe('#faf8f4');
    expect(getByTestId('canvas-bg').getAttribute('data-gap')).toBe('22');
    expect(getByTestId('canvas-bg').getAttribute('data-color')).toBe('#d6cfc2');
    expect(getByTestId('canvas-bg').getAttribute('data-opacity')).toBe('0.6');
    const defsSvg = container.querySelector('svg[aria-hidden="true"]') as SVGElement | null;
    expect(defsSvg?.style.position).toBe('absolute');

    const flowScene = prepareSpatialScene028({
      id: 'cp-flow',
      metadata: { notation: 'flowchart' },
      nodes: [{ id: 'f1', type: 'process', symbol: 'flowchart-process', label: 'Proc', position: { x: 20, y: 20 }, dimensions: { width: 120, height: 60 } }],
      edges: [],
    }, { renderStyle: 'anemone', theme: 'light', notation: 'flowchart' });
    const { container: flowC } = render(<CanvasPane {...baseProps({ scene028: flowScene })} />);
    expect(flowC.querySelector('filter[id$="-anemone-shadow-sm"]')).not.toBeNull();
    expect(flowC.querySelector('pattern[id$="-anemone-dots"]')).not.toBeNull();
  });
});
