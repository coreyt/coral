import { describe, it, expect } from 'vitest';
import { parseMermaid } from '../src/formats/mermaid.js';

describe('Mermaid Importer', () => {
  describe('diagram type detection', () => {
    it('returns error for unsupported diagram types', () => {
      const result = parseMermaid('gantt\n  title Project');
      expect(result.success).toBe(false);
      expect(result.errors[0].message).toContain('Unsupported');
      expect(result.errors[0].message).toContain('Gantt');
    });

    it('returns error for unknown diagram types', () => {
      const result = parseMermaid('unknownDiagram\n  foo');
      expect(result.success).toBe(false);
      expect(result.errors[0].message).toContain('Could not detect');
    });

    it('handles empty input', () => {
      const result = parseMermaid('');
      expect(result.success).toBe(false);
    });
  });

  describe('flowchart parsing', () => {
    it('parses a simple flowchart', () => {
      const result = parseMermaid('flowchart LR\n    A --> B');
      expect(result.success).toBe(true);
      expect(result.graph?.nodes).toHaveLength(2);
      expect(result.graph?.edges).toHaveLength(1);
    });

    it('parses nodes with labels', () => {
      const result = parseMermaid('flowchart LR\n    A[Web App] --> B[API Gateway]');
      expect(result.success).toBe(true);
      expect(result.graph?.nodes[0]).toMatchObject({ id: 'A', label: 'Web App' });
      expect(result.graph?.nodes[1]).toMatchObject({ id: 'B', label: 'API Gateway' });
    });

    it('parses database shape nodes', () => {
      const result = parseMermaid('flowchart LR\n    A[(Database)]');
      expect(result.success).toBe(true);
      expect(result.graph?.nodes[0]).toMatchObject({ id: 'A', type: 'database', label: 'Database' });
    });

    it('parses stadium shape as service', () => {
      const result = parseMermaid('flowchart LR\n    A([Service])');
      expect(result.success).toBe(true);
      expect(result.graph?.nodes[0]).toMatchObject({ id: 'A', type: 'service', label: 'Service' });
    });

    it('parses edge labels', () => {
      const result = parseMermaid('flowchart LR\n    A -->|HTTP| B');
      expect(result.success).toBe(true);
      expect(result.graph?.edges[0]).toMatchObject({ source: 'A', target: 'B', label: 'HTTP' });
    });

    it('parses subgraphs as groups', () => {
      const result = parseMermaid(`flowchart LR
    subgraph Backend
        A[API]
        B[Worker]
    end`);
      expect(result.success).toBe(true);
      const backend = result.graph?.nodes.find(n => n.id === 'Backend');
      expect(backend?.type).toBe('group');
      expect(backend?.children).toHaveLength(2);
    });

    it('handles TD direction', () => {
      const result = parseMermaid('flowchart TD\n    A --> B');
      expect(result.graph?.layoutOptions?.direction).toBe('DOWN');
    });

    it('handles LR direction', () => {
      const result = parseMermaid('flowchart LR\n    A --> B');
      expect(result.graph?.layoutOptions?.direction).toBe('RIGHT');
    });

    it('parses graph as flowchart', () => {
      const result = parseMermaid('graph LR\n    A --> B');
      expect(result.success).toBe(true);
      expect(result.graph?.nodes).toHaveLength(2);
    });

    it('parses chained edges: A --> B --> C', () => {
      const result = parseMermaid('flowchart LR\n    A --> B --> C');
      expect(result.success).toBe(true);
      expect(result.graph?.nodes).toHaveLength(3);
      expect(result.graph?.edges).toHaveLength(2);
      expect(result.graph?.edges[0]).toMatchObject({ source: 'A', target: 'B' });
      expect(result.graph?.edges[1]).toMatchObject({ source: 'B', target: 'C' });
    });

    it('parses long chains: A --> B --> C --> D --> E', () => {
      const result = parseMermaid('flowchart LR\n    A --> B --> C --> D --> E');
      expect(result.success).toBe(true);
      expect(result.graph?.nodes).toHaveLength(5);
      expect(result.graph?.edges).toHaveLength(4);
      expect(result.graph?.edges[0]).toMatchObject({ source: 'A', target: 'B' });
      expect(result.graph?.edges[1]).toMatchObject({ source: 'B', target: 'C' });
      expect(result.graph?.edges[2]).toMatchObject({ source: 'C', target: 'D' });
      expect(result.graph?.edges[3]).toMatchObject({ source: 'D', target: 'E' });
    });

    it('parses chained edges with labels on each segment', () => {
      const result = parseMermaid('flowchart LR\n    A -->|step1| B -->|step2| C');
      expect(result.success).toBe(true);
      expect(result.graph?.edges).toHaveLength(2);
      expect(result.graph?.edges[0]).toMatchObject({ source: 'A', target: 'B', label: 'step1' });
      expect(result.graph?.edges[1]).toMatchObject({ source: 'B', target: 'C', label: 'step2' });
    });

    it('parses chained edges with shapes', () => {
      const result = parseMermaid('flowchart LR\n    A[(DB)] --> B{Decision} --> C[Result]');
      expect(result.success).toBe(true);
      expect(result.graph?.nodes).toHaveLength(3);
      expect(result.graph?.nodes.find(n => n.id === 'A')?.type).toBe('database');
      expect(result.graph?.nodes.find(n => n.id === 'B')?.type).toBe('module');
      expect(result.graph?.edges).toHaveLength(2);
    });

    it('parses mixed arrow types in chain', () => {
      const result = parseMermaid('flowchart LR\n    A --> B -.-> C ==> D');
      expect(result.success).toBe(true);
      expect(result.graph?.edges).toHaveLength(3);
      expect(result.graph?.edges[0]).toMatchObject({ source: 'A', target: 'B' });
      expect(result.graph?.edges[1]).toMatchObject({ source: 'B', target: 'C' });
      expect(result.graph?.edges[1].style?.lineStyle).toBe('dashed');
      expect(result.graph?.edges[2]).toMatchObject({ source: 'C', target: 'D' });
    });
  });

  // Sequence import is owned by mermaid-sequence.test.ts (Slice 70, R-060).

  describe('class diagram parsing', () => {
    it('parses simple class', () => {
      const result = parseMermaid(`classDiagram
    class Animal`);
      expect(result.success).toBe(true);
      expect(result.graph?.nodes[0]).toMatchObject({
        id: 'Animal', type: 'class', symbol: 'uml-class',
        classifier: { kind: 'class', name: 'Animal' },
      });
      expect(result.graph?.metadata?.notation).toBe('uml-class');
      expect(result.graph?.profile).toEqual({ id: 'uml', kind: 'class', version: '1.0.0' });
    });

    it('parses class with body', () => {
      const result = parseMermaid(`classDiagram
    class Animal {
      +String name
      +eat()
    }`);
      expect(result.success).toBe(true);
      expect(result.graph?.nodes[0].classifier?.compartments).toEqual([
        { id: 'name', kind: 'name' },
        { id: 'attributes', kind: 'attributes', items: [
          expect.objectContaining({ kind: 'attribute', name: 'name', type: 'String' }),
        ] },
        { id: 'operations', kind: 'operations', items: [
          expect.objectContaining({ kind: 'operation', name: 'eat', parameters: [] }),
        ] },
      ]);
    });

    it('parses inheritance relationship', () => {
      const result = parseMermaid(`classDiagram
    Animal <|-- Dog`);
      expect(result.success).toBe(true);
      expect(result.graph?.edges[0]).toMatchObject({
        source: 'Dog',
        target: 'Animal',
        type: 'inheritance',
      });
    });

    it('parses composition relationship', () => {
      const result = parseMermaid(`classDiagram
    Car *-- Engine`);
      expect(result.success).toBe(true);
      expect(result.graph?.edges[0].type).toBe('composition');
    });
  });

  describe('state diagram parsing (native uml-state)', () => {
    it('parses states with native uml-state notation and node type', () => {
      const result = parseMermaid(`stateDiagram-v2
    state Still`);
      expect(result.success).toBe(true);
      expect(result.graph?.nodes[0]).toMatchObject({ id: 'Still', type: 'state' });
      expect(result.graph?.metadata).toMatchObject({
        notation: 'uml-state',
        custom: { diagramType: 'state' },
      });
    });

    it('parses transitions', () => {
      const result = parseMermaid(`stateDiagram-v2
    Still --> Moving`);
      expect(result.success).toBe(true);
      expect(result.graph?.edges[0]).toMatchObject({
        source: 'Still',
        target: 'Moving',
        type: 'transition',
      });
    });

    it('parses initial and final pseudostates', () => {
      const result = parseMermaid(`stateDiagram-v2
    [*] --> Still
    Moving --> [*]`);
      expect(result.success).toBe(true);
      expect(result.graph?.nodes.find(n => n.type === 'initial')).toMatchObject({ label: 'Initial' });
      expect(result.graph?.nodes.find(n => n.type === 'final')).toMatchObject({ label: 'Final' });
    });

    it('preserves direction, aliases, descriptions, composites, and pseudostates while reporting unrepresented styling', () => {
      const source = '\n\nstateDiagram-v2\n  direction LR\n  state "Running" as Active\n  Active : entry / start()\n  classDef marked fill:red\n  unknown statement';
      const result = parseMermaid(source);
      expect(result.graph?.layoutOptions?.direction).toBe('RIGHT');
      expect(result.graph?.nodes.find(n => n.id === 'Active')).toMatchObject({
        type: 'state',
        label: 'Running',
        description: 'entry / start()',
        properties: { behaviors: ['entry / start()'] },
      });
      expect(result.diagnostics.map(({ code, position }) => [code, position?.line, position?.column])).toEqual([
        ['mermaid.state.style.unsupported', 7, 2],
        ['mermaid.state.statement.unsupported', 8, 2],
      ]);
      for (const diagnostic of result.diagnostics) {
        expect(diagnostic.severity).toBe('warning');
        const { line, column, offset } = diagnostic.position!;
        expect(offset).toBe(source.split('\n').slice(0, line - 1).reduce((size, value) => size + value.length + 1, 0) + column);
      }
    });

    it('preserves composite hierarchy and pseudostates while diagnosing concurrent regions and styling', () => {
      const result = parseMermaid('stateDiagram-v2\nstate Active {\n  [*] --> Idle\n  Idle:::marked --> Busy:::marked : work\n  Busy --> [*]\n  --\n}\nstate Choice <<choice>>');
      expect(result.diagnostics.map(({ code }) => code)).toEqual([
        'mermaid.state.style.unsupported',
        'mermaid.state.style.unsupported',
        'mermaid.state.concurrency.unsupported',
      ]);
      const active = result.graph?.nodes.find(n => n.id === 'Active');
      expect(active?.type).toBe('composite');
      expect(active?.children?.some(n => n.id === 'Idle')).toBe(true);
      expect(active?.children?.some(n => n.type === 'initial')).toBe(true);
      expect(active?.children?.some(n => n.type === 'final')).toBe(true);
      expect(result.graph?.nodes.find(n => n.id === 'Choice')?.type).toBe('choice');
      expect(result.graph?.edges).toHaveLength(3);
      expect(result.graph?.edges[1]).toMatchObject({ source: 'Idle', target: 'Busy', label: 'work' });
    });

    it('does not interpret note or accessibility-description contents as states', () => {
      const result = parseMermaid('stateDiagram-v2\nnote right of A\n  Fake --> Phantom\nend note\naccDescr {\n  Hidden --> Ghost\n}\nA --> B');
      expect(result.diagnostics.map(({ code }) => code)).toEqual([
        'mermaid.state.note.unsupported', 'mermaid.state.statement.unsupported',
      ]);
      expect(result.graph?.nodes.map(({ id }) => id)).toEqual(['A', 'B']);
      expect(result.graph?.edges).toHaveLength(1);
    });

    it('continues parsing statements after a single-line note without end note', () => {
      const result = parseMermaid('stateDiagram-v2\nnote right of A\nA --> B');
      expect(result.diagnostics.map(({ code }) => code)).toEqual(['mermaid.state.note.unsupported']);
      expect(result.graph?.edges).toHaveLength(1);
    });

    it('parses transition labels and YAML frontmatter', () => {
      const result = parseMermaid(`---
title: Motion State
---
stateDiagram-v2
    Still --> Moving: accelerate`);
      expect(result.graph?.name).toBe('Motion State');
      expect(result.graph?.edges[0].label).toBe('accelerate');
    });
  });

  describe('ER diagram parsing (native erd)', () => {
    it('parses entities with native entity type and structured attributes', () => {
      const result = parseMermaid(`erDiagram
    CUSTOMER {
      int id PK
      string name
    }`);
      expect(result.success).toBe(true);
      expect(result.graph?.metadata).toMatchObject({
        notation: 'erd',
        custom: { diagramType: 'er' },
      });
      expect(result.graph?.nodes[0]).toMatchObject({ id: 'CUSTOMER', type: 'entity' });
      expect(result.graph?.nodes[0].properties?.attributes).toEqual([
        { type: 'int', name: 'id', primaryKey: true },
        { type: 'string', name: 'name' },
      ]);
    });

    it('parses identifying and non-identifying relationships into GraphIR 3 Crow\'s Foot relationship ends', () => {
      const result = parseMermaid(`erDiagram
    direction LR
    CUSTOMER ||--o{ ORDER : places
    ORDER }|..|{ LINE-ITEM : contains`);
      expect(result.success).toBe(true);
      expect(result.graph?.layoutOptions?.direction).toBe('RIGHT');
      expect(result.graph?.edges[0]).toMatchObject({
        source: 'CUSTOMER',
        target: 'ORDER',
        label: 'places',
        type: 'identifying',
        sourceEnd: { marker: { kind: 'one', fill: 'unspecified' } },
        targetEnd: { marker: { kind: 'zero-or-many', fill: 'unspecified' } },
      });
      expect(result.graph?.edges[1]).toMatchObject({
        source: 'ORDER',
        target: 'LINE-ITEM',
        label: 'contains',
        type: 'nonIdentifying',
        style: { lineStyle: 'dashed' },
        sourceEnd: { marker: { kind: 'one-or-many', fill: 'unspecified' } },
        targetEnd: { marker: { kind: 'one-or-many', fill: 'unspecified' } },
      });
    });
  });

  describe('refuses diagrams without a native Coral notation', () => {
    it.each([
      ['timeline', 'timeline\n    2023 : Project started\n    2024 : MVP released'],
      ['packet-beta', 'packet-beta\n    0-15: "Header"\n    16-31: "Payload"'],
      ['kanban', 'kanban\n    todo[Todo]\n        task1[Write tests]'],
    ])('refuses %s with mermaid.diagram.unsupported', (_kind, source) => {
      const result = parseMermaid(source);
      expect(result.success).toBe(false);
      expect(result.diagnostics[0]?.code).toBe('mermaid.diagram.unsupported');
    });
  });

  describe('block diagram parsing (native block)', () => {
    it('parses blocks, shapes, and compound block groups with native block notation', () => {
      const result = parseMermaid(`block-beta
    columns 2
    A["Block A"] B[("Store")]
    block:inner
      C("Rounded")
    end`);
      expect(result.success).toBe(true);
      expect(result.graph?.metadata).toMatchObject({
        notation: 'block',
        custom: { diagramType: 'block', columns: 2 },
      });
      expect(result.graph?.nodes[0]).toMatchObject({ id: 'A', type: 'block', symbol: 'block-unit', label: 'Block A' });
      expect(result.graph?.nodes[1]).toMatchObject({ id: 'B', type: 'block', symbol: 'block-cylinder', label: 'Store' });
      const group = result.graph?.nodes.find(n => n.id === 'inner');
      expect(group).toMatchObject({ type: 'group', symbol: 'block-group' });
      expect(group?.children?.[0]).toMatchObject({ id: 'C', type: 'block', symbol: 'block-rounded' });
      expect(result.diagnostics.some(d => d.code === 'mermaid.block.grid.degraded')).toBe(true);
    });

    it('parses block edges', () => {
      const result = parseMermaid(`block-beta
    A["Block A"] --> B["Block B"]`);
      expect(result.success).toBe(true);
      expect(result.graph?.edges).toHaveLength(1);
    });
  });

  describe('decision diamond labels remain distinct from semantic ports', () => {
    it('preserves a Yes label without inventing source or target ports', () => {
      const result = parseMermaid('flowchart TD\n    A{Decision} -->|Yes| B[Process]');
      expect(result.success).toBe(true);
      expect(result.graph?.edges[0]).toMatchObject({
        source: 'A',
        target: 'B',
        label: 'Yes',
      });
      expect(result.graph?.edges[0].sourcePort).toBeUndefined();
      expect(result.graph?.edges[0].targetPort).toBeUndefined();
    });

    it('preserves a No label without inventing a port', () => {
      const result = parseMermaid('flowchart TD\n    A{Decision} -->|No| B[Process]');
      expect(result.success).toBe(true);
      expect(result.graph?.edges[0]).toMatchObject({
        source: 'A',
        target: 'B',
        label: 'No',
      });
      expect(result.graph?.edges[0].sourcePort).toBeUndefined();
    });

    it('preserves differently cased labels without inferring ports', () => {
      const result = parseMermaid('flowchart TD\n    A{Decision} -->|yes| B\n    A -->|NO| C');
      expect(result.success).toBe(true);
      expect(result.graph?.edges.map(edge => edge.label)).toEqual(['yes', 'NO']);
      expect(result.graph?.edges.every(edge => edge.sourcePort === undefined)).toBe(true);
    });

    it('preserves other labels without inventing an alternate port', () => {
      const result = parseMermaid('flowchart TD\n    A{Decision} -->|Maybe| B[Process]');
      expect(result.success).toBe(true);
      expect(result.graph?.edges[0]).toMatchObject({
        source: 'A',
        target: 'B',
        label: 'Maybe',
      });
      expect(result.graph?.edges[0].sourcePort).toBeUndefined();
    });

    it('does not set sourcePort for non-diamond source nodes', () => {
      const result = parseMermaid('flowchart TD\n    A[Process] -->|Yes| B[Process]');
      expect(result.success).toBe(true);
      expect(result.graph?.edges[0].sourcePort).toBeUndefined();
    });

    it('does not infer an input port on a non-diamond target', () => {
      const result = parseMermaid('flowchart TD\n    A{Decision} -->|Yes| B[Process]');
      expect(result.success).toBe(true);
      expect(result.graph?.edges[0].targetPort).toBeUndefined();
    });

    it('handles chained diamond edges', () => {
      const result = parseMermaid('flowchart TD\n    A{First} -->|Yes| B{Second} -->|No| C[End]');
      expect(result.success).toBe(true);
      expect(result.graph?.edges[0]).toMatchObject({
        source: 'A',
        target: 'B',
      });
      expect(result.graph?.edges[0].sourcePort).toBeUndefined();
      expect(result.graph?.edges[1]).toMatchObject({
        source: 'B',
        target: 'C',
      });
      expect(result.graph?.edges[1].sourcePort).toBeUndefined();
      expect(result.graph?.edges[1].targetPort).toBeUndefined();
    });

    it('handles real-world Mermaid decision flowchart', () => {
      const mermaid = `flowchart TD
    Start[Start] --> Check{Is valid?}
    Check -->|Yes| Process[Process data]
    Check -->|No| Error[Show error]
    Process --> End[Done]
    Error --> End`;
      const result = parseMermaid(mermaid);
      expect(result.success).toBe(true);
      const yesEdge = result.graph?.edges.find(e => e.label === 'Yes');
      const noEdge = result.graph?.edges.find(e => e.label === 'No');
      expect(yesEdge?.sourcePort).toBeUndefined();
      expect(yesEdge?.targetPort).toBeUndefined();
      expect(noEdge?.sourcePort).toBeUndefined();
      expect(noEdge?.targetPort).toBeUndefined();
      // Non-decision edges should not have sourcePort
      const startEdge = result.graph?.edges.find(e => e.source === 'Start');
      expect(startEdge?.sourcePort).toBeUndefined();
    });

    it('does not reinterpret y, true, n, or false as ports', () => {
      const result = parseMermaid('flowchart TD\n    A{Check} -->|true| B\n    A -->|false| C\n    D{Other} -->|y| E\n    D -->|n| F');
      expect(result.success).toBe(true);
      expect(result.graph?.edges.map(edge => edge.label)).toEqual(['true', 'false', 'y', 'n']);
      expect(result.graph?.edges.every(edge => edge.sourcePort === undefined && edge.targetPort === undefined)).toBe(true);
    });
  });

  describe('architecture diagram parsing (native architecture)', () => {
    it('parses services and maps icons to native architecture node types', () => {
      const result = parseMermaid(`architecture-beta
    service api(server)[API Server]
    service db(database)[Orders DB]
    service ext(internet)[Partner API]`);
      expect(result.success).toBe(true);
      expect(result.graph?.metadata).toMatchObject({
        notation: 'architecture',
        custom: { diagramType: 'architecture' },
      });
      expect(result.graph?.nodes[0]).toMatchObject({
        id: 'api',
        type: 'service',
        label: 'API Server',
        properties: { icon: 'server' },
      });
      expect(result.graph?.nodes[1]).toMatchObject({ id: 'db', type: 'database' });
      expect(result.graph?.nodes[2]).toMatchObject({ id: 'ext', type: 'external_api' });
    });

    it('parses groups', () => {
      const result = parseMermaid(`architecture-beta
    group cloud(cloud)[Cloud Infrastructure]`);
      expect(result.success).toBe(true);
      expect(result.graph?.nodes[0]).toMatchObject({
        id: 'cloud',
        type: 'group',
        label: 'Cloud Infrastructure',
      });
    });

    it('parses nested services', () => {
      const result = parseMermaid(`architecture-beta
    group cloud(cloud)[Cloud]
    service api(server)[API] in cloud`);
      expect(result.success).toBe(true);
      expect(result.graph?.nodes[0].children?.[0]).toMatchObject({
        id: 'api',
        parent: 'cloud',
      });
    });

    it('lowers edge sides into GraphIR 3 ports while preserving side properties', () => {
      const result = parseMermaid(`architecture-beta
    service api(server)[API]
    service db(database)[Database]
    api:R --> L:db`);
      expect(result.success).toBe(true);
      expect(result.graph?.edges[0]).toMatchObject({
        source: 'api',
        target: 'db',
        sourcePort: 'east',
        targetPort: 'west',
        properties: expect.objectContaining({
          sourceSide: 'R',
          targetSide: 'L',
        }),
      });
      expect(result.graph?.nodes[0].ports).toEqual([{ id: 'east', side: 'EAST' }]);
      expect(result.graph?.nodes[1].ports).toEqual([{ id: 'west', side: 'WEST' }]);
    });
  });

  describe('IMP-11: Mermaid C4 macro parsing (native architecture)', () => {
    it('lowers C4Context/C4Container/C4Deployment macros into Coral architecture GraphIR 3', () => {
      const result = parseMermaid(`C4Container
title Banking Platform
Person(user, "Customer", "Retail user")
Container_Boundary(core, "Core Banking") {
  Container(api, "API", "Node.js", "REST API")
  ContainerDb(db, "Ledger DB", "PostgreSQL", "Ledger")
}
Rel(user, api, "Calls", "HTTPS")
RelIndex(1, api, db, "Persists", "SQL")
UpdateLayoutConfig($c4ShapeInRow="3")`);

      expect(result.success).toBe(true);
      expect(result.graph?.name).toBe('Banking Platform');
      expect(result.graph?.metadata).toMatchObject({
        notation: 'architecture',
        custom: expect.objectContaining({ sourceDialect: 'mermaid-c4', c4ViewKind: 'C4Container' }),
      });
      expect(result.graph?.nodes.find((n) => n.id === 'user')?.type).toBe('actor');
      const core = result.graph?.nodes.find((n) => n.id === 'core');
      expect(core?.type).toBe('group');
      expect(core?.children?.find((n) => n.id === 'db')?.type).toBe('database');
      expect(result.graph?.edges).toHaveLength(2);
      expect(result.graph?.edges[1].label).toBe('1. Persists');
      expect(result.diagnostics.some((d) => d.code === 'mermaid.c4.layout.dropped')).toBe(true);
    });
  });

  describe('IMP-12: Mermaid v11.3+ expanded node shapes and edge IDs', () => {
    it('parses A@{ shape, label }, e1@--> edge IDs, edge config blocks, and inline link labels', () => {
      const result = parseMermaid(`flowchart LR
  A@{ shape: db, label: "Orders DB" }
  B@{ shape: cloud, label: "Partner API" }
  C@{ shape: manual-file, label: "Audit Log" }
  A e1@==> B
  B e2@-- syncs ---C
  e1@{ curve: linear, step: 1 }
  e2@{ curve: natural }`);

      expect(result.success).toBe(true);
      expect(result.graph?.nodes.find((n) => n.id === 'A')).toMatchObject({
        type: 'database',
        label: 'Orders DB',
        properties: { mermaidShape: 'db' },
      });
      expect(result.graph?.nodes.find((n) => n.id === 'B')).toMatchObject({
        type: 'external_api',
        label: 'Partner API',
      });
      expect(result.graph?.nodes.find((n) => n.id === 'C')).toMatchObject({
        type: 'module',
        label: 'Audit Log',
      });
      expect(result.graph?.edges).toHaveLength(2);
      expect(result.graph?.edges[0]).toMatchObject({
        id: 'e1',
        source: 'A',
        target: 'B',
        style: expect.objectContaining({ routing: 'polyline' }),
        properties: { step: '1' },
      });
      expect(result.graph?.edges[1]).toMatchObject({
        id: 'e2',
        source: 'B',
        target: 'C',
        label: 'syncs',
        style: expect.objectContaining({ routing: 'spline' }),
      });
      expect(result.diagnostics.some((d) => d.code === 'mermaid.flowchart.edge-config.degraded')).toBe(true);
    });
  });
});
