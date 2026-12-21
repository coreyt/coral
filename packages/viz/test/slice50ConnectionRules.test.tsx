import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/react';
import {
  projectInstalledSourceToSuccessor028,
  successorSequenceDisplay028,
} from '@coral-viz/render';
import { validateConnection } from '../src/compatibility/validateConnection';
import { SequenceDiagram } from '../src/components/SequenceDiagram';
import type { ConnectionValidationContext, NodeConnectionInfo } from '../src/types';

function makeContext(
  notationId: string,
  nodes: NodeConnectionInfo[],
  coralEdition?: string,
  existingEdges: ConnectionValidationContext['existingEdges'] = [],
): ConnectionValidationContext {
  const nodeInfo = new Map<string, NodeConnectionInfo>();
  for (const n of nodes) nodeInfo.set(n.id, n);
  return {
    notationId,
    nodeInfo,
    existingEdges,
    ...(coralEdition ? { coralEdition } : {}),
  };
}

describe('Slice 50 edition-aware connection rules', () => {
  it('enforces Crow\'s Foot ERD rules in 0.2.21 while keeping frozen 0.2.8 Chen rules', () => {
    const nodes: NodeConnectionInfo[] = [
      { id: 'u', symbolId: 'erd-entity' },
      { id: 'o', symbolId: 'erd-entity' },
      { id: 'oi', symbolId: 'erd-weak-entity' },
      { id: 'v', symbolId: 'erd-view' },
      { id: 'n', symbolId: 'erd-note' },
    ];
    const ctx0221 = makeContext('erd', nodes, '0.2.21');
    expect(validateConnection({ sourceNodeId: 'u', targetNodeId: 'o' }, ctx0221).valid).toBe(true);
    expect(validateConnection({ sourceNodeId: 'u', targetNodeId: 'oi' }, ctx0221).valid).toBe(true);
    expect(validateConnection({ sourceNodeId: 'oi', targetNodeId: 'v' }, ctx0221).valid).toBe(true);
    expect(validateConnection({ sourceNodeId: 'v', targetNodeId: 'u' }, ctx0221).valid).toBe(true);
    expect(validateConnection({ sourceNodeId: 'n', targetNodeId: 'u' }, ctx0221).valid).toBe(true);

    const ctx028 = makeContext('erd', nodes, '0.2.8');
    expect(validateConnection({ sourceNodeId: 'u', targetNodeId: 'o' }, ctx028).valid).toBe(false);
  });

  it('supports new 0.2.21 uml-state pseudostates and blocks outgoing edges from terminate', () => {
    const nodes: NodeConnectionInfo[] = [
      { id: 'init', symbolId: 'uml-state-initial' },
      { id: 's1', symbolId: 'uml-state' },
      { id: 'h', symbolId: 'uml-state-history' },
      { id: 'dh', symbolId: 'uml-state-deep-history' },
      { id: 'ep', symbolId: 'uml-state-entry-point' },
      { id: 'xp', symbolId: 'uml-state-exit-point' },
      { id: 'term', symbolId: 'uml-state-terminate' },
      { id: 'reg', symbolId: 'uml-state-region' },
      { id: 'note', symbolId: 'uml-state-note' },
    ];
    const ctx = makeContext('uml-state', nodes, '0.2.21');
    expect(validateConnection({ sourceNodeId: 'init', targetNodeId: 's1' }, ctx).valid).toBe(true);
    expect(validateConnection({ sourceNodeId: 's1', targetNodeId: 'h' }, ctx).valid).toBe(true);
    expect(validateConnection({ sourceNodeId: 's1', targetNodeId: 'dh' }, ctx).valid).toBe(true);
    expect(validateConnection({ sourceNodeId: 'ep', targetNodeId: 's1' }, ctx).valid).toBe(true);
    expect(validateConnection({ sourceNodeId: 's1', targetNodeId: 'xp' }, ctx).valid).toBe(true);
    expect(validateConnection({ sourceNodeId: 's1', targetNodeId: 'term' }, ctx).valid).toBe(true);
    expect(validateConnection({ sourceNodeId: 'term', targetNodeId: 's1' }, ctx).valid).toBe(false);
    expect(validateConnection({ sourceNodeId: 'note', targetNodeId: 'reg' }, ctx).valid).toBe(true);
  });

  it('allows block leaf-to-leaf connections and block-group containment in 0.2.21', () => {
    const leaves = [
      'block-unit', 'block-rounded', 'block-circle', 'block-oval',
      'block-triangle', 'block-diamond', 'block-cylinder', 'block-pill', 'block-note',
    ];
    const nodes: NodeConnectionInfo[] = [
      ...leaves.map((symbolId) => ({ id: symbolId, symbolId })),
      { id: 'block-target', symbolId: 'block-rounded' },
      { id: 'grp', symbolId: 'block-group' },
    ];
    const ctx = makeContext('block', nodes, '0.2.21');
    for (const src of leaves) {
      expect(validateConnection({ sourceNodeId: src, targetNodeId: 'block-target' }, ctx).valid).toBe(true);
    }
    expect(validateConnection({ sourceNodeId: 'grp', targetNodeId: 'block-pill' }, ctx).valid).toBe(true);
  });

  it('allows 0.2.21 architecture system/deployable/component connections', () => {
    const nodes: NodeConnectionInfo[] = [
      { id: 'sys', symbolId: 'arch-system' },
      { id: 'ext', symbolId: 'arch-external-system' },
      { id: 'dep', symbolId: 'arch-deployable' },
      { id: 'cmp', symbolId: 'arch-component' },
      { id: 'svc', symbolId: 'arch-service' },
      { id: 'db', symbolId: 'arch-database' },
    ];
    const ctx = makeContext('architecture', nodes, '0.2.21');
    expect(validateConnection({ sourceNodeId: 'sys', targetNodeId: 'ext' }, ctx).valid).toBe(true);
    expect(validateConnection({ sourceNodeId: 'dep', targetNodeId: 'cmp' }, ctx).valid).toBe(true);
    expect(validateConnection({ sourceNodeId: 'cmp', targetNodeId: 'svc' }, ctx).valid).toBe(true);
    expect(validateConnection({ sourceNodeId: 'dep', targetNodeId: 'db' }, ctx).valid).toBe(true);
  });

  it('allows uml-note annotations in uml-class 0.2.21', () => {
    const nodes: NodeConnectionInfo[] = [
      { id: 'n', symbolId: 'uml-note' },
      { id: 'c', symbolId: 'uml-class' },
      { id: 'i', symbolId: 'uml-interface' },
      { id: 'e', symbolId: 'uml-enum' },
      { id: 'n2', symbolId: 'uml-note' },
    ];
    const ctx = makeContext('uml-class', nodes, '0.2.21');
    for (const target of ['c', 'i', 'e', 'n2']) {
      expect(validateConnection({ sourceNodeId: 'n', targetNodeId: target }, ctx).valid).toBe(true);
    }
  });
});

describe('Slice 50 SequenceDiagram lost/found messages', () => {
  it('renders found and lost black dot circles with accessible aria-labels', () => {
    const source = [
      '@diagram uml-sequence',
      '@coralVersion "0.2.21"',
      'client participant as "Client"',
      'm_found = * -> client as "Webhook"',
      'm_lost = client -> * as "Fire and forget"',
      '',
    ].join('\n');
    const projected = projectInstalledSourceToSuccessor028(source);
    expect(projected.diagnostics).toEqual([]);
    const display = successorSequenceDisplay028(projected.graph!);

    const { container } = render(<SequenceDiagram graph={display} />);
    const foundCircle = container.querySelector('circle[data-coral-sequence-found="m_found"]');
    const lostCircle = container.querySelector('circle[data-coral-sequence-lost="m_lost"]');
    expect(foundCircle).not.toBeNull();
    expect(lostCircle).not.toBeNull();
    expect(Number(foundCircle!.getAttribute('r'))).toBe(5);
    expect(Number(lostCircle!.getAttribute('r'))).toBe(5);

    const foundGroup = container.querySelector('[data-coral-sequence-message="m_found"]');
    const lostGroup = container.querySelector('[data-coral-sequence-message="m_lost"]');
    expect(foundGroup?.getAttribute('aria-label')).toContain('Found message m_found');
    expect(foundGroup?.getAttribute('aria-label')).toContain('Webhook');
    expect(lostGroup?.getAttribute('aria-label')).toContain('Lost message m_lost');
    expect(lostGroup?.getAttribute('aria-label')).toContain('Fire and forget');
  });
});
