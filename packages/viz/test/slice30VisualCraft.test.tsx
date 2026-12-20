import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { render, fireEvent } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { Position } from '@xyflow/react';
import { markerSize028, prepareSpatialScene028, type GraphEdge, type GraphNode, type SequenceGraph } from '@coral-viz/render';
import * as SpatialSceneMod from '../src/components/SpatialSceneSvg028.js';
import { CompatibilityEdge } from '../src/compatibility/CompatibilityEdge.js';
import { EndpointMarkerDefinitions } from '../src/compatibility/EndpointMarkerDefinitions.js';
import { convertEdge } from '../src/editor/converter.js';
import { CoralEditor } from '../src/editor/CoralEditor.js';
import { SequenceDiagram } from '../src/components/SequenceDiagram.js';

vi.mock('@xyflow/react', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@xyflow/react')>();
  return {
    ...actual,
    ReactFlow: ({ children, style, nodes, edges }: {
      children?: React.ReactNode;
      style?: React.CSSProperties;
      nodes?: Array<{ id: string; data?: Record<string, unknown> }>;
      edges?: Array<{ id: string; data?: Record<string, unknown> }>;
    }) => (
      <div
        data-testid="mock-react-flow"
        data-bg={style?.background ?? ''}
        data-node-theme={String(nodes?.[0]?.data?.renderTheme028 ?? '')}
        data-edge-theme={String(edges?.[0]?.data?.renderTheme028 ?? '')}
        data-node-style={String(nodes?.[0]?.data?.renderStyle028 ?? '')}
      >
        {children}
      </div>
    ),
    Background: ({ gap, color, style }: { gap?: number; color?: string; style?: React.CSSProperties }) => (
      <div data-testid="mock-bg" data-gap={String(gap ?? '')} data-color={color ?? ''} data-opacity={String(style?.opacity ?? '')} />
    ),
    Controls: () => null,
    MiniMap: () => null,
  };
});

describe('Slice 30 viz live-canvas parity & CoralEditor modernization', () => {
  it('exports SpatialSceneEffectDefs0221 emitting wider reconciled filter bounds and dot pattern', () => {
    const EffectDefs = (SpatialSceneMod as Record<string, unknown>).SpatialSceneEffectDefs0221 as
      | React.FC<{ scene: ReturnType<typeof prepareSpatialScene028>; namespace: string }>
      | undefined;
    expect(typeof EffectDefs).toBe('function');

    const scene = prepareSpatialScene028({
      id: 'fx', metadata: { notation: 'flowchart' },
      nodes: [{ id: 'a', type: 'process', symbol: 'flowchart-process', label: 'A', position: { x: 20, y: 20 }, dimensions: { width: 120, height: 60 } }],
      edges: [],
    }, { renderStyle: 'anemone', theme: 'light' });

    const html = renderToStaticMarkup(<EffectDefs scene={scene} namespace="ns1" />);
    expect(html).toContain('id="ns1-anemone-shadow-sm"');
    expect(html).toContain('x="-16%"');
    expect(html).toContain('y="-18%"');
    expect(html).toContain('width="132%"');
    expect(html).toContain('height="144%"');
    expect(html).not.toContain('id="ns1-anemone-shadow-md"');
    expect(html).toContain('id="ns1-anemone-dots"');
  });

  it('sizes EndpointMarkerDefinitions using markerSize028(definition.marker)', () => {
    const nodes = [
      { id: 'a', type: 'service', symbol: 'arch-service', label: 'A', position: { x: 0, y: 0 } },
      { id: 'b', type: 'database', symbol: 'arch-database', label: 'B', position: { x: 300, y: 0 } },
    ] as GraphNode[];
    const marker = { kind: 'zero-or-many' as const, fill: 'open' as const };
    const edge = convertEdge({ id: 'e1', source: 'a', target: 'b', type: 'data', targetEnd: { marker } } as GraphEdge,
      { notation: 'architecture', nodes });
    const { container } = render(<EndpointMarkerDefinitions edges={[edge]} />);
    const el = container.querySelector('marker')!;
    const expected = String(markerSize028(marker));
    expect(el.getAttribute('markerWidth')).toBe(expected);
    expect(el.getAttribute('markerHeight')).toBe(expected);
  });

  it('modernizes CoralEditor with renderStyle, theme, parrotfish, SpatialSceneEffectDefs0221, position:absolute, and SequenceDiagram dispatch', () => {
    const spatialGraph = {
      version: '3.0.0' as const,
      id: 'ce-sketch',
      metadata: { notation: 'sketch' },
      nodes: [{ id: 'n1', type: 'step', symbol: 'sketch-step', label: 'Idea', position: { x: 20, y: 20 }, dimensions: { width: 120, height: 60 } }],
      edges: [],
    };
    const { container, getByTestId, rerender } = render(
      <CoralEditor graph={spatialGraph} renderStyle="anemone" theme="dark" />,
    );
    const rf = getByTestId('mock-react-flow');
    expect(rf.getAttribute('data-bg')?.toLowerCase()).toBe('#161513');
    expect(rf.getAttribute('data-node-theme')).toBe('dark');
    expect(rf.getAttribute('data-node-style')).toBe('hifi');
    const bg = getByTestId('mock-bg');
    expect(bg.getAttribute('data-gap')).toBe('22');
    expect(bg.getAttribute('data-color')).toBe('#33302b');
    expect(bg.getAttribute('data-opacity')).toBe('0.6');
    const defsSvg = container.querySelector('svg[aria-hidden="true"]') as SVGElement | null;
    expect(defsSvg?.style.position).toBe('absolute');

    rerender(<CoralEditor graph={spatialGraph} renderStyle="anemone" theme="light" />);
    expect(getByTestId('mock-react-flow').getAttribute('data-bg')?.toLowerCase()).toBe('#faf8f4');
    expect(getByTestId('mock-react-flow').getAttribute('data-node-theme')).toBe('light');

    // Sequence dispatch through CoralEditor + parrotfish prop on SequenceDiagram
    const seqGraph: SequenceGraph = {
      id: 'ce-seq',
      metadata: { notation: 'uml-sequence' },
      nodes: [
        { id: 'a', type: 'participant', symbol: 'uml-participant', label: 'A' },
        { id: 'b', type: 'participant', symbol: 'uml-participant', label: 'B' },
      ],
      edges: [{ id: 'e1', source: 'a', target: 'b', label: 'hi' }],
      interaction: {
        participants: [{ id: 'a', nodeId: 'a' }, { id: 'b', nodeId: 'b' }],
        participantOrder: ['a', 'b'],
        messages: [{ id: 'm1', edgeId: 'e1', kind: 'synchronous', sourceParticipantId: 'a', targetParticipantId: 'b' }],
        messageOrder: ['m1'],
      },
    };
    const onNodeSelect = vi.fn();
    const onEdgeSelect = vi.fn();
    const { container: seqC } = render(
      <CoralEditor
        graph={seqGraph as never}
        renderStyle="anemone"
        theme="dark"
        parrotfish="anemone"
        callbacks={{ onNodeSelect, onEdgeSelect }}
      />,
    );
    expect(seqC.querySelector('svg.coral-sequence-diagram')).not.toBeNull();
    expect(seqC.innerHTML).toContain('#0b101b');
    const wrapper = seqC.querySelector('.coral-editor') as HTMLElement;
    expect(wrapper.style.background).toBe('rgb(11, 16, 27)');
    const participantHit = seqC.querySelector('[data-coral-sequence-participant="a"]') as Element;
    fireEvent.click(participantHit);
    expect(onNodeSelect).toHaveBeenCalledWith(['a']);
    const messageHit = seqC.querySelector('[data-coral-sequence-message="m1"]') as Element;
    fireEvent.click(messageHit);
    expect(onEdgeSelect).toHaveBeenCalledWith(['m1']);

    const { container: directSeq } = render(
      <SequenceDiagram graph={seqGraph} themeMode="light" parrotfish="anemone" />,
    );
    expect(directSeq.innerHTML).toContain('rx="7"');
  });

  it('portals CompatibilityEdge edge-label and endpoint-label parts into .react-flow__viewport-portal at zIndex 2000', () => {
    const graph = {
      id: 'edge-portal',
      metadata: { notation: 'flowchart' },
      nodes: [
        { id: 'a', type: 'process', symbol: 'flowchart-process', label: 'A', position: { x: 20, y: 20 }, dimensions: { width: 100, height: 50 } },
        { id: 'b', type: 'process', symbol: 'flowchart-process', label: 'B', position: { x: 260, y: 20 }, dimensions: { width: 100, height: 50 } },
      ],
      edges: [{ id: 'e1', source: 'a', target: 'b', label: 'Send' }],
    };
    const scene = prepareSpatialScene028(graph, { renderStyle: 'anemone', theme: 'light' });
    const edgeParts = scene.parts.filter((part) => part.owner.kind === 'edge' && part.owner.id === 'e1');
    const onEdgeLabelSelect0221 = vi.fn();
    const onEdgeLabelDoubleClick0221 = vi.fn();
    const { container } = render(
      <div className="react-flow__viewport">
        <div className="react-flow__edges">
          <svg>
            <CompatibilityEdge
              id="e1"
              source="a"
              target="b"
              sourceX={120}
              sourceY={45}
              targetX={260}
              targetY={45}
              sourcePosition={Position.Right}
              targetPosition={Position.Left}
              data={{
                label: 'Send',
                sceneParts028: edgeParts,
                sceneShift028: { x: scene.viewport.shiftX, y: scene.viewport.shiftY },
                onEdgeLabelSelect0221,
                onEdgeLabelDoubleClick0221,
              }}
            />
          </svg>
        </div>
        <div className="react-flow__nodes" />
        <div className="react-flow__viewport-portal" />
      </div>,
    );
    const primary = container.querySelector('[data-coral-scene-edge="e1"]')!;
    expect(primary.querySelector('[data-coral-label-background]')).toBeNull();
    const portal = container.querySelector('.react-flow__viewport-portal')!;
    const layer = portal.querySelector('svg[data-coral-edge-layer="labels"][data-coral-edge-label-owner="e1"]') as SVGElement | null;
    expect(layer).not.toBeNull();
    expect(layer!.style.zIndex).toBe('2000');
    const hit = layer!.querySelector('[data-coral-edge-label-hit="e1"]')!;
    fireEvent.click(hit);
    expect(onEdgeLabelSelect0221).toHaveBeenCalledWith('e1', expect.anything());
    fireEvent.doubleClick(hit);
    expect(onEdgeLabelDoubleClick0221).toHaveBeenCalledWith('e1', expect.anything());
  });

  it('does not stopPropagation on deferred edge-label click when no handler is provided', () => {
    const scene = prepareSpatialScene028({
      id: 'edge-label-noop',
      version: '3.0.0',
      metadata: { notation: 'flowchart' },
      nodes: [
        { id: 'a', type: 'process', label: 'A', position: { x: 20, y: 20 }, dimensions: { width: 100, height: 50 } },
        { id: 'b', type: 'process', label: 'B', position: { x: 260, y: 20 }, dimensions: { width: 100, height: 50 } },
      ],
      edges: [{ id: 'e1', source: 'a', target: 'b', label: 'Send' }],
    }, { renderStyle: 'anemone' });
    const edgeParts = scene.parts.filter((p) => p.owner.kind === 'edge' && p.owner.id === 'e1');
    const parentClick = vi.fn();
    const { container } = render(
      <div className="react-flow" onClick={parentClick}>
        <div className="react-flow__edges">
          <svg>
            <CompatibilityEdge
              id="e1"
              source="a"
              target="b"
              sourceX={120}
              sourceY={45}
              targetX={260}
              targetY={45}
              sourcePosition={Position.Right}
              targetPosition={Position.Left}
              data={{
                label: 'Send',
                sceneParts028: edgeParts,
                sceneShift028: { x: scene.viewport.shiftX, y: scene.viewport.shiftY },
              }}
            />
          </svg>
        </div>
        <div className="react-flow__nodes" />
        <div className="react-flow__viewport-portal" />
      </div>,
    );
    const hit = container.querySelector('[data-coral-edge-label-hit="e1"]')!;
    fireEvent.click(hit);
    expect(parentClick).toHaveBeenCalledTimes(1);
  });

  it('respects config.selectable=false for sequence selection callbacks', () => {
    const onNodeSelect = vi.fn();
    const onEdgeSelect = vi.fn();
    const seqGraph: SequenceGraph = {
      id: 'seq-unselectable',
      version: '3.0.0',
      metadata: { notation: 'uml-sequence' },
      nodes: [{ id: 'a', type: 'participant', label: 'Alice' }],
      edges: [],
      interaction: {
        participants: [{ id: 'a', nodeId: 'a' }],
        participantOrder: ['a'],
        messages: [],
        messageOrder: [],
      },
    };
    const { container } = render(
      <CoralEditor
        graph={seqGraph}
        config={{ selectable: false }}
        callbacks={{ onNodeSelect, onEdgeSelect }}
      />,
    );
    const participant = container.querySelector('[data-coral-sequence-participant="a"]')!;
    fireEvent.click(participant);
    expect(onNodeSelect).not.toHaveBeenCalled();
    expect(onEdgeSelect).not.toHaveBeenCalled();
  });
});
