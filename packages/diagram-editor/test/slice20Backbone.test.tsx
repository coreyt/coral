// @vitest-environment jsdom

import { createEvent, fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import {
  approvedNotationTypeWords0214,
  approvedNotationTypeWords0217,
  measureSvgNode,
  projectInstalledSourceToSuccessor028,
} from '@coral-viz/render';
import { CORAL_NODE_VIEW_METADATA } from '@coral-viz/viz';
import { getSourceSymbolPaletteEntries029 } from '../src/authoringModel';
import { CORAL_STENCIL_MIME, StencilDock } from '../src/components/StencilDock';
import { InspectorPane } from '../src/components/InspectorPane';
import { projectDiagramNodes } from '../src/hooks/diagramUtils';
import { parseCoralDSL } from '../src/parsers';
import {
  effectiveSymbolId,
  semanticTypeForSymbol,
  symbolForSemanticType,
} from '../src/notationSemantics';
import {
  appendSourceOwnedNode028,
  appendSourceOwnedNodeAtPosition0220,
} from '../src/sourceOwnedEdits028';
import { composeNotationReference, getValidTypesForNotation } from '../src/llm/notationRef';
import { lintAgainstNotation } from '../src/llm/notationLint';
import { generate } from '../src/llm/generate';
import { lightTheme } from '../src/theme';

const screenToFlowPositionMock = vi.fn(({ x, y }: { x: number; y: number }) => ({ x, y }));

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

describe('Slice 20 diagram-editor backbone', () => {
  it('routes diagramUtils node measurement through measureSvgNode for ERD, 0.2.14 tech/desc, BPMN, and uml-state', () => {
    const erdNode = {
      id: 'orders',
      type: 'entity',
      label: 'Orders',
      properties: {
        erdColumns0214: [
          { name: 'id', type: 'uuid', flags: ['pk'] },
          { name: 'amount', type: 'int', flags: [] },
        ],
      },
    };
    const [projected] = projectDiagramNodes([erdNode], 'erd', undefined, 'adaptive', 'RIGHT');
    const expected = measureSvgNode(erdNode, { notation: 'erd', layoutDirection: 'RIGHT', sizingMode: 'adaptive' });
    expect(projected?.height).toBe(expected.height);
    expect(projected?.width).toBe(expected.width);

    const techNode = {
      id: 'api',
      type: 'service',
      label: 'API',
      properties: { technology: 'Node.js' },
      description: 'Public edge gateway',
    };
    const [projectedTech] = projectDiagramNodes([techNode], 'architecture', undefined, 'adaptive', 'RIGHT');
    const expectedTech = measureSvgNode(techNode, { notation: 'architecture', layoutDirection: 'RIGHT', sizingMode: 'adaptive' });
    expect(projectedTech?.height).toBe(expectedTech.height);
    expect(projectedTech?.width).toBe(expectedTech.width);

    // BPMN event/gateway + uml-state markers suppress label layout on markers and match measureSvgNode
    const [bpmnEvt] = projectDiagramNodes([{ id: 'ev', type: 'startEvent', symbol: 'bpmn-start-event', label: 'Start' }], 'bpmn', undefined, 'adaptive', 'RIGHT');
    const expectedEvt = measureSvgNode({ id: 'ev', type: 'startEvent', symbol: 'bpmn-start-event', label: 'Start' }, { notation: 'bpmn', layoutDirection: 'RIGHT', sizingMode: 'adaptive' });
    expect(bpmnEvt?.width).toBe(expectedEvt.width);
    expect(bpmnEvt?.height).toBe(expectedEvt.height);

    const parsedState = parseCoralDSL('@diagram uml-state\n@coralVersion "0.2.17"\ns0 initial\n');
    const [stateInit] = projectDiagramNodes(
      parsedState.nodes,
      'uml-state',
      undefined,
      'adaptive',
      'RIGHT',
      parsedState.semanticInterpretations,
    );
    expect(stateInit?.width).toBe(24);
    expect(stateInit?.height).toBe(24);
    const viewMeta = (stateInit?.data as Record<PropertyKey, { lines?: unknown; lineHeightPx?: unknown } | undefined>)?.[CORAL_NODE_VIEW_METADATA];
    expect(viewMeta?.lines).toBeUndefined();
    expect(viewMeta?.lineHeightPx).toBeUndefined();
  });

  it('derives notationSemantics from catalog edition 0.2.17 by default with explicit 0.2.8 lookup', () => {
    expect(symbolForSemanticType('composite', 'uml-state')).toBe('uml-state-composite');
    expect(semanticTypeForSymbol('uml-state-initial', 'uml-state')).toBe('initial');
    expect(symbolForSemanticType('weakEntity', 'erd')).toBe('erd-weak-entity');
    expect(symbolForSemanticType('rounded', 'block')).toBe('block-rounded');
    expect(symbolForSemanticType('systemBoundary', 'architecture')).toBe('arch-system-boundary');
    expect(symbolForSemanticType('vectorStore', 'aiml')).toBe('aiml-vector-store');
    expect(symbolForSemanticType('featureStore', 'aiml')).toBe('aiml-feature-store');

    expect(effectiveSymbolId({ type: 'composite' }, 'uml-state')).toBe('uml-state-composite');
    expect(symbolForSemanticType('relationship', 'erd', '0.2.8')).toBe('erd-relationship');
    expect(symbolForSemanticType('composite', 'uml-state', '0.2.8')).toBeUndefined();
  });

  it('unblocks infrastructure, Crow\'s Foot erd, and uml-state AI surfaces by default while preserving explicit 0.2.8 refusal', () => {
    expect(composeNotationReference('infrastructure')).toContain('@diagram infrastructure');
    expect(composeNotationReference('erd')).toContain('@diagram erd');
    expect(composeNotationReference('uml-state')).toContain('@diagram uml-state');
    expect(getValidTypesForNotation('infrastructure').has('vpc')).toBe(true);
    expect(getValidTypesForNotation('erd').has('weakEntity')).toBe(true);
    expect(getValidTypesForNotation('uml-state').has('composite')).toBe(true);

    expect(composeNotationReference('erd', '0.2.8')).toBe('');
    expect(composeNotationReference('infrastructure', '0.2.8')).toBe('');
    expect(composeNotationReference('uml-state', '0.2.8')).toBe('');
    expect(getValidTypesForNotation('erd', '0.2.8').size).toBe(0);

    const stateLint = lintAgainstNotation(
      [{ id: 's', type: 'composite', label: 'Active', symbol: 'uml-state-composite' }],
      [],
      'uml-state',
    );
    expect(stateLint.filter((r) => r.severity === 'error')).toEqual([]);

    // P2-6: retired Chen ERD symbols are excluded from 0.2.17 AI reference and rejected by lint
    const erdRef = composeNotationReference('erd');
    for (const retired of ['erd-relationship', 'erd-attribute', 'erd-isa', 'erd-cardinality']) {
      expect(erdRef).not.toContain(retired);
      const lint = lintAgainstNotation([{ id: 'r', type: 'entity', label: 'R', symbol: retired }], [], 'erd');
      expect(lint.some((item) => item.code === 'notation.node.unsupported-symbol')).toBe(true);
    }
    expect(erdRef).not.toContain('Attribute Line');
    expect(erdRef).not.toContain('Inheritance Line');
    expect(erdRef).toContain('entity → entity, weakEntity, view');
    const erdEdgeLint = lintAgainstNotation(
      [
        { id: 'u', type: 'entity', label: 'Users' },
        { id: 'o', type: 'weakEntity', label: 'OrderItems' },
      ],
      [{ id: 'e1', source: 'u', target: 'o', label: 'has' }],
      'erd',
    );
    expect(erdEdgeLint.filter((item) => item.code === 'notation.edge.atypical')).toEqual([]);
  });

  it('refuses unverified @coralVersion and @catalogDigest pins in existingDsl before calling the LLM provider', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockImplementation(() => {
      throw new Error('provider fetch must not be called');
    });
    try {
      for (const existingDsl of [
        '@diagram erd\n@coralVersion "9.9.9"\nusers entity as "Users"\n',
        '@diagram erd\n@catalogDigest "sha256-0000000000000000000000000000000000000000000000000000000000000000"\nusers entity as "Users"\n',
      ]) {
        const result = await generate({
          prompt: 'add orders',
          existingDsl,
          notationId: 'erd',
          intent: 'modify',
          config: { provider: 'openai', model: 'gpt-test', apiKey: 'test-key' },
        });
        expect(result.success).toBe(false);
        expect(fetchSpy).not.toHaveBeenCalled();
      }
    } finally {
      fetchSpy.mockRestore();
    }
  });

  it('supports non-group containers in sourceOwnedEdits028 and avoids emitting {} on 0.2.8 non-group nodes', () => {
    const infraSrc = '@diagram infrastructure\n@coralVersion "0.2.14"\nnet vpc {}\n';
    const withChild = appendSourceOwnedNode028(infraSrc, { id: 'api', type: 'compute', parentId: 'net' });
    expect(withChild).toContain('net vpc {\n  api compute\n}');
    expect(projectInstalledSourceToSuccessor028(withChild).diagnostics).toEqual([]);

    const withNestedVpc = appendSourceOwnedNode028('@diagram infrastructure\n@coralVersion "0.2.14"\n', { id: 'net', type: 'vpc' });
    expect(withNestedVpc).toContain('net vpc {}');

    const withPositioned = appendSourceOwnedNodeAtPosition0220(infraSrc, { id: 'sub', type: 'subnet', parentId: 'net' }, { x: 20, y: 40 });
    expect(withPositioned).toContain('sub subnet @ (20, 40) {}');

    const v028Arch = '@diagram architecture\n@coralVersion "0.2.8"\n';
    const v028Node = appendSourceOwnedNode028(v028Arch, { id: 'sys', type: 'systemBoundary' });
    expect(v028Node).not.toContain('{}');
  });

  it('hit-tests innermost nested container on CanvasPane drop using absolute parentId offsets', () => {
    const onDropStencil = vi.fn();
    const nodes = [
      { id: 'net', type: 'symbol', position: { x: 100, y: 100 }, width: 500, height: 400, data: { label: 'VPC', nodeType: 'vpc', symbolId: 'infra-boundary' } },
      { id: 'net.pub', type: 'symbol', parentId: 'net', position: { x: 40, y: 60 }, width: 220, height: 180, data: { label: 'Subnet', nodeType: 'subnet', symbolId: 'infra-boundary' } },
    ];
    render(
      <CanvasPane
        renderStyle028="hifi"
        onRenderStyle028Change={vi.fn()}
        nodes={nodes}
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
        notation="infrastructure"
        theme={lightTheme as unknown as Record<string, string>}
        onDropStencil={onDropStencil}
      />,
    );
    const dropZone = screen.getByTestId('react-flow').parentElement!;
    const payload = JSON.stringify({ key: 'type:compute', kind: 'bundled', typeWord: 'compute', name: 'Compute', defaultSize: { width: 100, height: 60 } });
    // Absolute position of net.pub is (140, 160)..(360, 340). Drop at (250, 250) hits net.pub.
    const dropEvent = createEvent.drop(dropZone);
    Object.defineProperties(dropEvent, {
      clientX: { value: 250 },
      clientY: { value: 250 },
      shiftKey: { value: false },
      dataTransfer: { value: { types: [CORAL_STENCIL_MIME], getData: (m: string) => (m === CORAL_STENCIL_MIME ? payload : '') } },
    });
    fireEvent(dropZone, dropEvent);
    expect(onDropStencil).toHaveBeenLastCalledWith('type:compute', { x: 200, y: 220 }, { pinned: false, parentId: 'net.pub', parentOffset: { x: 140, y: 160 } });

    // P2-5: braceless container fallback keeps original flow coordinates when parentOffset is supplied
    const braceless = '@diagram infrastructure\n@coralVersion "0.2.14"\nnet vpc @ (100, 100)\n';
    const fallback = appendSourceOwnedNodeAtPosition0220(
      braceless,
      { id: 'c1', type: 'compute', parentId: 'net' },
      { x: 200, y: 220 },
      { pinned: false, parentOffset: { x: 100, y: 100 } },
    );
    expect(fallback).toContain('c1 compute @ (200, 220)');
    expect(fallback).not.toContain('net vpc {');

    // Dropping near the top-left of a braced container clamps to container interior padding so it never overlaps the caption
    const braced = '@diagram infrastructure\n@coralVersion "0.2.14"\nnet vpc @ (80, 80) {\n  existing compute @ (20, 40)\n}\n';
    const clamped = appendSourceOwnedNodeAtPosition0220(
      braced,
      { id: 'c1', type: 'compute', parentId: 'net' },
      { x: 53, y: 64 },
      { pinned: false, parentOffset: { x: 80, y: 80 } },
    );
    expect(clamped).toContain('c1 compute @ (20, 40)');

    // Hidden containers are skipped during CanvasPane drop hit-testing
    onDropStencil.mockClear();
    render(
      <CanvasPane
        renderStyle028="hifi"
        onRenderStyle028Change={vi.fn()}
        nodes={[{ ...nodes[0]!, hidden: true }]}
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
        notation="infrastructure"
        theme={lightTheme as unknown as Record<string, string>}
        onDropStencil={onDropStencil}
      />,
    );
    const hiddenDropZone = screen.getAllByTestId('react-flow')[1]!.parentElement!;
    const hiddenDropEvent = createEvent.drop(hiddenDropZone);
    Object.defineProperties(hiddenDropEvent, {
      clientX: { value: 250 },
      clientY: { value: 250 },
      shiftKey: { value: false },
      dataTransfer: { value: { types: [CORAL_STENCIL_MIME], getData: (m: string) => (m === CORAL_STENCIL_MIME ? payload : '') } },
    });
    fireEvent(hiddenDropZone, hiddenDropEvent);
    expect(onDropStencil).toHaveBeenLastCalledWith('type:compute', { x: 200, y: 220 }, { pinned: false });
  });

  it('passes symbolId and paper fill to StencilDock thumbnails for BPMN events and uml-state-final', () => {
    const bpmnEntries = getSourceSymbolPaletteEntries029(
      'bpmn',
      [...approvedNotationTypeWords0214('bpmn')],
      [],
      [],
      { edition: '0.2.14', deduplicateSymbols: true },
    );
    const { container: bpmnContainer } = render(
      <StencilDock open wideViewport onOpen={vi.fn()} onClose={vi.fn()} notation="bpmn" entries={bpmnEntries} readOnlyReason={null} onPlaceStencil={vi.fn()} />,
    );
    expect(bpmnContainer.querySelector('[data-stencil-key*="start"] svg')?.getAttribute('viewBox')).toBe('0 0 56 56');

    const stateEntries = getSourceSymbolPaletteEntries029(
      'uml-state',
      [...approvedNotationTypeWords0217('uml-state')],
      [],
      [],
      { edition: '0.2.17', deduplicateSymbols: true },
    );
    const { container: stateContainer } = render(
      <StencilDock open wideViewport onOpen={vi.fn()} onClose={vi.fn()} notation="uml-state" entries={stateEntries} readOnlyReason={null} onPlaceStencil={vi.fn()} />,
    );
    const finalPaths = stateContainer.querySelectorAll('[aria-label="Final State"] path');
    expect(finalPaths.length).toBe(2);
    expect(finalPaths[0]?.getAttribute('fill')).toBe('#ffffff');
  });

  it('renders read-only tabular compartment summary in InspectorPane from data.properties (P1-1)', () => {
    render(
      <InspectorPane
        selectedNode={{
          id: 'orders',
          type: 'symbol',
          position: { x: 0, y: 0 },
          data: {
            label: 'Orders',
            nodeType: 'entity',
            properties: { erdColumns0214: [{ name: 'id', type: 'uuid', flags: ['pk'] }] },
            canonical: { symbol: 'erd-entity' },
          },
        }}
        selectionSummary={{ kind: 'node', count: 1, label: 'Orders' }}
        onDeselectNode={vi.fn()}
        documentSettings={{
          notation: 'erd',
          layout: { algorithm: 'layered', direction: 'RIGHT' },
          font: { default: { family: 'system-ui', size: 14, weight: 'normal', lineHeight: 1.3 }, symbolOverrides: {} },
        } as never}
        selectedPreset="custom"
        availableNotations={[]}
        onDocumentSettingsChange={vi.fn()}
        onPresetChange={vi.fn()}
        fontSettings={{}}
        onFontSettingsChange={vi.fn()}
        onPropertyChange={vi.fn()}
        onAddProperty={vi.fn()}
        onRemoveProperty={vi.fn()}
        theme={lightTheme as unknown as Record<string, string>}
      />,
    );
    expect(screen.getByText('PK id: uuid')).toBeTruthy();
    expect(screen.getByRole('region', { name: 'Columns' })).toBeTruthy();
    expect(screen.getByText('Columns')).toBeTruthy();
  });

  it('nests first child inside empty braced infrastructure cloud and namespace while rejecting braceless leaves (CAR-V-2)', () => {
    const emptyCloud = '@diagram infrastructure\n@coralVersion "0.2.14"\nc1 cloud {}\n';
    const cloudChild = appendSourceOwnedNode028(emptyCloud, { id: 'vm1', type: 'compute', parentId: 'c1' });
    expect(cloudChild).toContain('c1 cloud {');
    expect(cloudChild).toContain('  vm1 compute');
    const cloudDropped = appendSourceOwnedNodeAtPosition0220(
      emptyCloud,
      { id: 'vm1', type: 'compute', parentId: 'c1' },
      { x: 120, y: 140 },
      { pinned: false, parentOffset: { x: 20, y: 20 } },
    );
    expect(cloudDropped).toMatch(/c1 cloud \{[\s\S]*vm1 compute @ \(100, 120\)/);

    const emptyNs = '@diagram infrastructure\n@coralVersion "0.2.14"\nns1 namespace {}\n';
    const nsChild = appendSourceOwnedNode028(emptyNs, { id: 'vm1', type: 'compute', parentId: 'ns1' });
    expect(nsChild).toContain('ns1 namespace {');
    expect(nsChild).toContain('  vm1 compute');
    const nsDropped = appendSourceOwnedNodeAtPosition0220(
      emptyNs,
      { id: 'vm1', type: 'compute', parentId: 'ns1' },
      { x: 120, y: 140 },
      { pinned: false, parentOffset: { x: 20, y: 20 } },
    );
    expect(nsDropped).toMatch(/ns1 namespace \{[\s\S]*vm1 compute @ \(100, 120\)/);

    const bracelessCloud = '@diagram infrastructure\n@coralVersion "0.2.14"\nc2 cloud as "Internet"\n';
    expect(() => appendSourceOwnedNode028(bracelessCloud, { id: 'vm1', type: 'compute', parentId: 'c2' }))
      .toThrow(/has no addressable closing brace/);
    const leafFallback = appendSourceOwnedNodeAtPosition0220(
      bracelessCloud,
      { id: 'vm1', type: 'compute', parentId: 'c2' },
      { x: 200, y: 220 },
      { pinned: false, parentOffset: { x: 100, y: 100 } },
    );
    expect(leafFallback).toContain('vm1 compute @ (200, 220)');
    expect(leafFallback).not.toContain('c2 cloud {');
  });
});
