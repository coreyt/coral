// @vitest-environment jsdom

import { createEvent, fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { CORAL_STENCIL_MIME } from '../src/components/StencilDock';

const screenToFlowPositionMock = vi.fn(({ x, y }: { x: number; y: number }) => ({
  x: x + 100,
  y: y - 50,
}));

vi.mock('@xyflow/react', async () => {
  const actual = await vi.importActual<Record<string, unknown>>('@xyflow/react');
  return {
    ...actual,
    ReactFlow: ({ children }: { children?: React.ReactNode }) => (
      <div className="react-flow" data-testid="react-flow">{children}</div>
    ),
    ReactFlowProvider: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
    Background: () => null,
    MiniMap: () => null,
    useReactFlow: () => ({
      zoomIn: vi.fn(),
      zoomOut: vi.fn(),
      fitView: vi.fn(),
      setViewport: vi.fn(),
      screenToFlowPosition: screenToFlowPositionMock,
      viewportInitialized: true,
    }),
    useViewport: () => ({ x: 0, y: 0, zoom: 1 }),
  };
});

import { CanvasPane } from '../src/components/CanvasPane';
import { SequencePane } from '../src/components/SequencePane';
import { lightTheme } from '../src/theme';

describe('CanvasPane and SequencePane stencil drops', () => {
  it('projects CORAL_STENCIL_MIME drop coordinates via screenToFlowPosition, centers by defaultSize / 2, and forwards Shift pinned', () => {
    const onDropStencil = vi.fn();
    render(
      <CanvasPane
        renderStyle028="hifi"
        onRenderStyle028Change={vi.fn()}
        nodes={[]}
        edges={[]}
        onNodesChange={vi.fn()}
        onEdgesChange={vi.fn()}
        onSelectionChange={vi.fn()}
        onLabelEdit={vi.fn()}
        onReflow={vi.fn()}
        onUndo={vi.fn()}
        onRedo={vi.fn()}
        canUndo={false}
        canRedo={false}
        undoCount={0}
        redoCount={0}
        isReflowing={false}
        isLoading={false}
        showMinimap={false}
        showControls={false}
        notation="architecture"
        theme={lightTheme as unknown as Record<string, string>}
        onDropStencil={onDropStencil}
      />,
    );

    const dropZone = screen.getByTestId('react-flow').parentElement!;
    const payload = JSON.stringify({
      key: 'type:system',
      kind: 'bundled',
      typeWord: 'system',
      name: 'Software System',
      defaultSize: { width: 156, height: 74 },
    });

    const dragOverDT = { types: [CORAL_STENCIL_MIME], dropEffect: 'none' };
    fireEvent.dragOver(dropZone, { dataTransfer: dragOverDT });
    expect(dragOverDT.dropEffect).toBe('copy');

    const dispatchDrop = (clientX: number, clientY: number, shiftKey: boolean, dataTransfer: Record<string, unknown>) => {
      const dropEvent = createEvent.drop(dropZone);
      Object.defineProperties(dropEvent, {
        clientX: { value: clientX },
        clientY: { value: clientY },
        shiftKey: { value: shiftKey },
        dataTransfer: { value: dataTransfer },
      });
      fireEvent(dropZone, dropEvent);
    };

    // Unpinned drop at (400, 350) -> flow (500, 300) -> centered (500 - 78, 300 - 37) = (422, 263)
    dispatchDrop(400, 350, false, {
      types: [CORAL_STENCIL_MIME],
      getData: (mime: string) => (mime === CORAL_STENCIL_MIME ? payload : ''),
    });
    expect(screenToFlowPositionMock).toHaveBeenCalledWith({ x: 400, y: 350 }, { snapToGrid: false });
    expect(onDropStencil).toHaveBeenLastCalledWith('type:system', { x: 422, y: 263 }, { pinned: false });

    // Shift-drop passes pinned: true
    dispatchDrop(400, 350, true, {
      types: [CORAL_STENCIL_MIME],
      getData: (mime: string) => (mime === CORAL_STENCIL_MIME ? payload : ''),
    });
    expect(onDropStencil).toHaveBeenLastCalledWith('type:system', { x: 422, y: 263 }, { pinned: true });

    // Non-stencil drop is ignored
    dispatchDrop(10, 20, false, {
      types: ['Files'],
      getData: () => '',
    });
    expect(onDropStencil).toHaveBeenCalledTimes(2);
  });

  it('ignores drops when stencilDropDisabled is true and handles SequencePane stencil drops', () => {
    const onDropCanvas = vi.fn();
    render(
      <CanvasPane
        renderStyle028="hifi"
        onRenderStyle028Change={vi.fn()}
        nodes={[]}
        edges={[]}
        onNodesChange={vi.fn()}
        onEdgesChange={vi.fn()}
        onSelectionChange={vi.fn()}
        onLabelEdit={vi.fn()}
        onReflow={vi.fn()}
        onUndo={vi.fn()}
        onRedo={vi.fn()}
        canUndo={false}
        canRedo={false}
        undoCount={0}
        redoCount={0}
        isReflowing={false}
        isLoading={false}
        showMinimap={false}
        showControls={false}
        notation="architecture"
        theme={lightTheme as unknown as Record<string, string>}
        stencilDropDisabled
        onDropStencil={onDropCanvas}
      />,
    );

    const dropZone = screen.getByTestId('react-flow').parentElement!;
    fireEvent.drop(dropZone, {
      clientX: 400,
      clientY: 350,
      dataTransfer: {
        types: [CORAL_STENCIL_MIME],
        getData: () => JSON.stringify({ key: 'type:service', kind: 'bundled', name: 'Service', defaultSize: { width: 120, height: 60 } }),
      },
    });
    expect(onDropCanvas).not.toHaveBeenCalled();

    const onDropSeq = vi.fn();
    render(
      <SequencePane
        renderStyle028="hifi"
        onRenderStyle028Change={vi.fn()}
        graph={{
          version: '3.0.0',
          id: 'seq',
          nodes: [{ id: 'a', type: 'participant', label: 'A' }],
          edges: [],
          interaction: { participants: [{ id: 'a', nodeId: 'a' }], participantOrder: ['a'], messages: [], items: [] },
        }}
        selected={null}
        error={null}
        onSelect={vi.fn()}
        onDropStencil={onDropSeq}
      />,
    );
    const seqPane = screen.getByLabelText('Sequence diagram canvas');
    fireEvent.drop(seqPane, {
      dataTransfer: {
        types: [CORAL_STENCIL_MIME],
        getData: (mime: string) => (mime === CORAL_STENCIL_MIME
          ? JSON.stringify({ key: 'type:actor', kind: 'bundled', typeWord: 'actor', name: 'Actor', defaultSize: { width: 120, height: 70 } })
          : ''),
      },
    });
    expect(onDropSeq).toHaveBeenCalledWith('type:actor');
  });
});
