import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/react';
import { getShape, installedCatalogSnapshot0217, measureSvgNode } from '@coral-viz/render';
import { ShapeRenderer } from '../src/components/ShapeRenderer';
import { SymbolNode } from '../src/components/SymbolNode';
import { ReactFlowProvider } from '@xyflow/react';
import { EditProvider } from '../src/components/EditContext';

describe('Slice 20 viz backbone', () => {
  it('renders BPMN event thumbnails at 24x24 without throwing using viewBox 0 0 56 56', () => {
    const circle = getShape('circle') ?? getShape('ellipse')!;
    const { container } = render(
      <ShapeRenderer
        shape={circle}
        symbolId="bpmn-start-event"
        width={24}
        height={24}
        fill="#fff"
        stroke="#1c2530"
        renderStyle028="hifi"
      />,
    );
    const svg = container.querySelector('svg');
    expect(svg?.getAttribute('viewBox')).toBe('0 0 56 56');
    expect(container.querySelectorAll('path').length).toBeGreaterThan(0);
  });

  it.each([
    'bpmn-gateway-exclusive',
    'bpmn-gateway-parallel',
    'bpmn-gateway-inclusive',
    'bpmn-gateway-event',
  ])('renders BPMN gateway inner marker primitives for %s at 24x24', (symbolId) => {
    const diamond = getShape('diamond')!;
    const { container } = render(
      <ShapeRenderer
        shape={diamond}
        symbolId={symbolId}
        width={24}
        height={24}
        fill="#fff"
        stroke="#1c2530"
        renderStyle028="hifi"
      />,
    );
    expect(container.querySelectorAll('[data-coral-role="symbol-marker"]').length).toBeGreaterThan(0);
  });

  it('renders uml-state-final with paper fill even when fill prop is none', () => {
    const ellipse = getShape('ellipse')!;
    const { container } = render(
      <ShapeRenderer
        shape={ellipse}
        symbolId="uml-state-final"
        width={24}
        height={24}
        fill="none"
        stroke="#1e293b"
        paper="#f1f5f9"
        renderStyle028="hifi"
      />,
    );
    const paths = container.querySelectorAll('path');
    expect(paths.length).toBe(2);
    expect(paths[0]?.getAttribute('fill')).toBe('#f1f5f9');
    expect(paths[1]?.getAttribute('fill')).toBe('#1e293b');
  });

  it('renders Crow\'s Foot ERD columns in SymbolNode fallback via data.properties matching measureSvgNode height (P1-1)', () => {
    const erdProperties = {
      erdColumns0214: [
        { name: 'id', type: 'uuid', flags: ['pk'] },
        { name: 'customer_id', type: 'uuid', flags: ['fk'] },
        { name: 'total', type: 'decimal', flags: [] },
      ],
    };
    const expected = measureSvgNode(
      { id: 'orders', type: 'entity', label: 'Orders', properties: erdProperties },
      { notation: 'erd', style: 'hifi', layoutDirection: 'RIGHT' },
    );
    const { container } = render(
      <ReactFlowProvider>
        <EditProvider onLabelEdit={() => {}}>
          <SymbolNode
            id="orders"
            data={{
              label: 'Orders',
              nodeType: 'entity',
              notationId: 'erd',
              renderStyle028: 'hifi',
              properties: erdProperties,
              canonical: { symbol: 'erd-entity' },
            }}
          />
        </EditProvider>
      </ReactFlowProvider>,
    );
    expect(container.textContent).toContain('PK id: uuid');
    const wrapper = container.querySelector('[style*="height"]') as HTMLElement | null;
    expect(wrapper?.style.height).toBe(`${expected.height}px`);
  });

  it('gives ShapeRenderer single ownership for BPMN gateway markers in SymbolNode fallback (P1-2)', () => {
    const { container } = render(
      <ReactFlowProvider>
        <EditProvider onLabelEdit={() => {}}>
          <SymbolNode
            id="gw1"
            data={{
              label: 'Check',
              nodeType: 'exclusiveGateway',
              symbolId: 'bpmn-gateway-exclusive',
              notationId: 'bpmn',
              renderStyle028: 'hifi',
            }}
          />
        </EditProvider>
      </ReactFlowProvider>,
    );
    expect(container.querySelectorAll('[data-coral-symbol-marker="X"]')).toHaveLength(1);
    expect(container.querySelectorAll('[data-coral-role="symbol-marker"]')).toHaveLength(1);
    const marker = container.querySelector('[data-coral-symbol-marker="X"]');
    expect(marker?.getAttribute('role')).toBe('img');
    expect(marker?.querySelector('path')?.getAttribute('fill')).toBe('none');
  });

  it.each([
    ['s0', 'initial', 'uml-state-initial', 's0'],
    ['s1', 'final', 'uml-state-final', 's1'],
    ['fk', 'fork', 'uml-state-fork', 'fk'],
    ['ch', 'choice', 'uml-state-choice', 'ch'],
  ])('renders no visible label text for %s (%s) in SymbolNode fallback (P1-3)', (id, nodeType, symbolId, label) => {
    const stateCatalog = installedCatalogSnapshot0217('uml-state');
    const { container } = render(
      <ReactFlowProvider>
        <EditProvider onLabelEdit={() => {}}>
          <SymbolNode
            id={id}
            data={{
              label,
              nodeType,
              symbolId,
              notationId: 'uml-state',
              renderStyle028: 'hifi',
              documentCatalog029: stateCatalog,
            }}
          />
        </EditProvider>
      </ReactFlowProvider>,
    );
    expect(container.textContent).toBe('');
    expect(container.querySelector('[role="group"]')?.getAttribute('aria-label')).toContain(label);
  });
});
