import { describe, expect, it } from 'vitest';
import { validateGraphIRSuccessorWithCatalog } from '@graph-ir/core';
import {
  notationCatalogIdentity028,
  notationCatalogIdentity0214,
  notationCatalogIdentity0217,
  parseInstalledDocument028,
  printSuccessorSource028,
  projectInstalledSourceToSuccessor028,
  successorCoreValidationInput029,
  successorSequenceDisplay028,
} from '../src/index.js';

function validateSource(source: string) {
  const doc = parseInstalledDocument028(source);
  const projected = projectInstalledSourceToSuccessor028(doc);
  expect(projected.diagnostics).toEqual([]);
  expect(projected.graph).toBeDefined();
  const core = successorCoreValidationInput029(projected.graph!);
  const checked = validateGraphIRSuccessorWithCatalog(core.graph, core.snapshot, core.options);
  expect(checked.errors).toEqual([]);
  expect(checked.valid).toBe(true);
  expect(checked.verification.complete).toBe(true);
  return { doc, graph: projected.graph!, checked };
}

describe('Edition 0.2.21 projection, Core 0.2.5 validation, and writer round-trip', () => {
  it('validates provider "k8s" through Core 0.2.5 and round-trips through printSuccessorSource028', () => {
    const { graph } = validateSource(`@diagram infrastructure
@coralVersion "0.2.21"
eks cluster [provider: "k8s"] as "EKS Cluster"
`);
    expect(graph.nodes[0]?.properties?.provider).toBe('k8s');
    const written = printSuccessorSource028(graph);
    expect(written.diagnostics).toEqual([]);
    expect(written.text).toContain('@coralVersion "0.2.21"');
    expect(written.text).toContain('provider: "k8s"');
    const refused = printSuccessorSource028(graph, { coralVersion: '0.2.14' });
    expect(refused.diagnostics[0]?.code).toBe('coral.writer028.successor.unsupported');
  });

  it('validates UML enum literals, modifiers, generic/array/optional types, and round-trips', () => {
    const { graph } = validateSource(`@diagram uml-class
@coralVersion "0.2.21"
Status enum {
  literals {
    OPEN
    CLOSED = "closed"
  }
}
Order class [abstract] {
  attributes {
    - items: List<OrderItem> [readonly, static]
    + rawTag
  }
  operations {
    + snapshot(keys: String[], raw): Map<String, Object> [abstract]
  }
}
`);
    const written = printSuccessorSource028(graph);
    expect(written.diagnostics).toEqual([]);
    expect(written.text).toContain('@coralVersion "0.2.21"');
    expect(written.text).toContain('literals {');
    expect(written.text).toContain('List<OrderItem>');
    expect(written.text).toContain('[abstract]');
  });

  it('promotes stateBehaviors0221 to first-class stateBehaviors, validates orthogonal regions & pseudostates, and round-trips', () => {
    const { graph } = validateSource(`@diagram uml-state
@coralVersion "0.2.21"
Active state as "Active" {
  behaviors {
    entry "startTimer()"
    do "pollQueue()"
    exit "stopTimer()"
  }
}
Super composite as "Processing" {
  h history
  hs deepHistory
  ep entryPoint
  xp exitPoint
  term terminate
  r1 = region "Network" {
    Connected state as "Connected"
  }
}
`);
    const active = graph.nodes.find((n) => n.id === 'Active');
    expect(active?.stateBehaviors).toEqual([
      { kind: 'entry', text: 'startTimer()' },
      { kind: 'do', text: 'pollQueue()' },
      { kind: 'exit', text: 'stopTimer()' },
    ]);
    expect(active?.properties).toBeUndefined();
    const written = printSuccessorSource028(graph);
    expect(written.diagnostics).toEqual([]);
    expect(written.text).toContain('@coralVersion "0.2.21"');
    expect(written.text).toContain('behaviors {');
    expect(written.text).toContain('r1 = region "Network" {');
  });

  it('validates ERD column comments and round-trips through printSuccessorSource028', () => {
    const { graph } = validateSource(`@diagram erd
@coralVersion "0.2.21"
orders entity {
  columns {
    id uuid [pk] as "Immutable surrogate key"
  }
}
`);
    const written = printSuccessorSource028(graph);
    expect(written.diagnostics).toEqual([]);
    expect(written.text).toContain('@coralVersion "0.2.21"');
    expect(written.text).toContain('as "Immutable surrogate key"');
  });

  it('validates uml-sequence lost/found messages with optional labels via interactionCapabilities missing-end', () => {
    const { graph } = validateSource(`@diagram uml-sequence
@coralVersion "0.2.21"
client participant as "Client"
m1 = client -> * as "dropped"
m2 = * -> client as "external event"
m3 = client -> *
`);
    expect(graph.interaction?.messages).toEqual([
      { id: 'm1', kind: 'lost', senderParticipantId: 'client', missingReceiver: true, label: 'dropped' },
      { id: 'm2', kind: 'found', missingSender: true, receiverParticipantId: 'client', label: 'external event' },
      { id: 'm3', kind: 'lost', senderParticipantId: 'client', missingReceiver: true },
    ]);
    expect(graph.edges).toEqual([]);
    const display = successorSequenceDisplay028(graph);
    expect((display as { sourceTimeline028?: unknown }).sourceTimeline028).toBeDefined();
    expect(display.interaction?.messages).toEqual([]);
  });

  it('keeps frozen 0.2.8, 0.2.14, and 0.2.17 catalog digests unchanged', () => {
    expect(notationCatalogIdentity028('architecture')?.digest)
      .toBe('sha256-79f8605c47f88f7b39d988a2e6e7ab5666b0523962db2a6f7aab5c336b5c6ea5');
    expect(notationCatalogIdentity0214('erd')?.digest)
      .toBe('sha256-3cdd1e70ab93292dd38aba713c026661283e66df04fb6d3f1dfb29af24e0aafb');
    expect(notationCatalogIdentity0217('uml-state')?.digest)
      .toBe('sha256-528426177521c593c78acfbb60541dd1e92e88d5054bb6caceeae1f773d07489');
  });
});
