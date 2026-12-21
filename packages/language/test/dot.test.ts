import { describe, it, expect } from 'vitest';
import { parseDot } from '../src/formats/dot.js';

describe('DOT Importer', () => {
  describe('digraph parsing', () => {
    it('parses a simple digraph', () => {
      const source = `
digraph G {
    A -> B;
}
`;
      const result = parseDot(source);

      expect(result.success).toBe(true);
      expect(result.graph?.nodes).toHaveLength(2);
      expect(result.graph?.edges).toHaveLength(1);
    });

    it('parses nodes with labels', () => {
      const source = `
digraph G {
    A [label="Web App"];
    B [label="API Gateway"];
    A -> B;
}
`;
      const result = parseDot(source);

      expect(result.success).toBe(true);
      expect(result.graph?.nodes.find(n => n.id === 'A')).toMatchObject({
        id: 'A',
        label: 'Web App',
      });
    });

    it('parses node shapes to types', () => {
      const source = `
digraph G {
    db [shape=cylinder, label="Database"];
    svc [shape=box, label="Service"];
    user [shape=ellipse, label="User"];
}
`;
      const result = parseDot(source);

      expect(result.success).toBe(true);
      expect(result.graph?.nodes.find(n => n.id === 'db')?.type).toBe('database');
      expect(result.graph?.nodes.find(n => n.id === 'svc')?.type).toBe('service');
      expect(result.graph?.nodes.find(n => n.id === 'user')?.type).toBe('actor');
    });

    it('parses edge labels', () => {
      const source = `
digraph G {
    A -> B [label="HTTP Request"];
}
`;
      const result = parseDot(source);

      expect(result.success).toBe(true);
      expect(result.graph?.edges[0]).toMatchObject({
        source: 'A',
        target: 'B',
        label: 'HTTP Request',
      });
    });

    it('parses multiple edges from one statement', () => {
      const source = `
digraph G {
    A -> B -> C;
}
`;
      const result = parseDot(source);

      expect(result.success).toBe(true);
      expect(result.graph?.edges).toHaveLength(2);
      expect(result.graph?.edges[0]).toMatchObject({ source: 'A', target: 'B' });
      expect(result.graph?.edges[1]).toMatchObject({ source: 'B', target: 'C' });
    });

    it('uses graph name as ID', () => {
      const source = `
digraph MyArchitecture {
    A -> B;
}
`;
      const result = parseDot(source);

      expect(result.success).toBe(true);
      expect(result.graph?.id).toBe('MyArchitecture');
    });
  });

  describe('undirected graph', () => {
    it('parses graph (undirected)', () => {
      const source = `
graph G {
    A -- B;
}
`;
      const result = parseDot(source);

      expect(result.success).toBe(true);
      expect(result.graph?.edges).toHaveLength(1);
    });
  });

  describe('subgraph/cluster parsing', () => {
    it('parses clusters as groups', () => {
      const source = `
digraph G {
    subgraph cluster_backend {
        label = "Backend";
        A;
        B;
    }
}
`;
      const result = parseDot(source);

      expect(result.success).toBe(true);
      const backend = result.graph?.nodes.find(n => n.id === 'cluster_backend');
      expect(backend).toBeDefined();
      expect(backend?.type).toBe('group');
      expect(backend?.label).toBe('Backend');
      expect(backend?.children).toHaveLength(2);
    });
  });

  describe('graph attributes', () => {
    it('parses rankdir as layout direction', () => {
      const source = `
digraph G {
    rankdir=LR;
    A -> B;
}
`;
      const result = parseDot(source);

      expect(result.success).toBe(true);
      expect(result.graph?.layoutOptions?.direction).toBe('RIGHT');
    });

    it('parses rankdir TB', () => {
      const source = `
digraph G {
    rankdir=TB;
    A -> B;
}
`;
      const result = parseDot(source);

      expect(result.success).toBe(true);
      expect(result.graph?.layoutOptions?.direction).toBe('DOWN');
    });
  });

  describe('edge styles', () => {
    it('parses dashed edge style', () => {
      const source = `
digraph G {
    A -> B [style=dashed];
}
`;
      const result = parseDot(source);

      expect(result.success).toBe(true);
      expect(result.graph?.edges[0].style?.lineStyle).toBe('dashed');
    });

    it('parses dotted edge style', () => {
      const source = `
digraph G {
    A -> B [style=dotted];
}
`;
      const result = parseDot(source);

      expect(result.success).toBe(true);
      expect(result.graph?.edges[0].style?.lineStyle).toBe('dotted');
    });
  });

  describe('error handling', () => {
    it('handles empty input', () => {
      const result = parseDot('');

      expect(result.success).toBe(false);
    });

    it('handles malformed input', () => {
      const result = parseDot('not valid dot');

      expect(result.success).toBe(false);
      expect(result.errors.length).toBeGreaterThan(0);
    });
  });

  describe('quoted identifiers', () => {
    it('parses quoted node IDs', () => {
      const source = `
digraph G {
    "web-app" -> "api-gateway";
}
`;
      const result = parseDot(source);

      expect(result.success).toBe(true);
      expect(result.graph?.nodes.map(n => n.id)).toContain('web-app');
    });
  });

  describe('unterminated strings', () => {
    it('reports error for unterminated quoted string', () => {
      const source = `
digraph G {
    A [label="unclosed];
    A -> B;
}
`;
      const result = parseDot(source);
      expect(result.success).toBe(false);
      expect(result.errors.length).toBeGreaterThan(0);
      expect(result.errors[0].message).toContain('Unterminated');
    });
  });

  describe('escape sequences', () => {
    it('handles escaped quotes in labels', () => {
      const source = `
digraph G {
    A [label="He said \\"Hi\\""];
}
`;
      const result = parseDot(source);
      expect(result.success).toBe(true);
      expect(result.graph?.nodes.find(n => n.id === 'A')?.label).toBe('He said "Hi"');
    });

    it('handles escaped backslash before quote', () => {
      const source = `
digraph G {
    A [label="path\\\\"];
}
`;
      const result = parseDot(source);
      expect(result.success).toBe(true);
      // DOT source has path\\\\ which is two escaped backslashes → path\\
      expect(result.graph?.nodes.find(n => n.id === 'A')?.label).toBe('path\\');
    });
  });

  describe('comments', () => {
    it('ignores line comments', () => {
      const source = `
digraph G {
    // this is a comment
    A -> B;
}
`;
      const result = parseDot(source);
      expect(result.success).toBe(true);
      expect(result.graph?.nodes).toHaveLength(2);
      expect(result.graph?.edges).toHaveLength(1);
    });

    it('ignores block comments', () => {
      const source = `
digraph G {
    /* multi-line
       block comment */
    A -> B;
}
`;
      const result = parseDot(source);
      expect(result.success).toBe(true);
      expect(result.graph?.nodes).toHaveLength(2);
      expect(result.graph?.edges).toHaveLength(1);
    });

    it('handles comment before graph keyword', () => {
      const source = `// header comment
digraph G {
    A;
}
`;
      const result = parseDot(source);
      expect(result.success).toBe(true);
      expect(result.graph?.nodes).toHaveLength(1);
    });
  });
});

describe('R-009 AC-8: DOT recovery and positions', () => {
  it('reports an out-of-input failure at the token it reached, not line 1', () => {
    const result = parseDot('digraph G {\n  a -> b;\n  c ->\n');

    expect(result.success).toBe(false);
    expect(result.errors[0].line).toBeGreaterThan(1);
    expect(result.errors[0].code).toBe('dot.input.unparsed');
  });

  it('keeps the statements completed before the failure', () => {
    const result = parseDot('digraph G {\n  a -> b;\n  c ->\n');

    expect(result.graph).toBeDefined();
    expect(result.graph!.nodes.map((n) => n.id)).toEqual(expect.arrayContaining(['a', 'b']));
  });

  it('reports a stray token instead of turning it into a node', () => {
    const result = parseDot('digraph G {\n a -> b;\n ;\n b -> c;\n}');

    expect(result.graph!.nodes.map((n) => n.id)).not.toContain(';');
    expect(result.diagnostics.some((d) => d.code === 'dot.token.unparsed')).toBe(true);
  });

  it('positions a diagnostic past a comment correctly', () => {
    const result = parseDot('digraph G {\n  // a comment\n  a -> b;\n  ;\n}');
    const stray = result.diagnostics.find((d) => d.code === 'dot.token.unparsed');

    expect(stray).toBeDefined();
    expect(stray!.position.line).toBe(4);
  });
});

describe('IMP-01: strict mode, chained edges, subgraphs, and default attributes', () => {
  describe('strict digraph and strict graph', () => {
    it('parses strict digraph and deduplicates parallel directed edges with diagnostic', () => {
      const source = `
strict digraph ServiceMap {
  A -> B [label="first"];
  A -> B [style=dashed];
  B -> A [label="reverse"];
}
`;
      const result = parseDot(source);

      expect(result.success).toBe(true);
      expect(result.graph?.id).toBe('ServiceMap');
      expect(result.graph?.nodes.map((n) => n.id)).toEqual(['A', 'B']);
      expect(result.graph?.edges).toHaveLength(2);
      expect(result.graph?.edges[0]).toMatchObject({
        source: 'A',
        target: 'B',
        label: 'first',
        style: { lineStyle: 'dashed' },
      });
      expect(result.graph?.edges[1]).toMatchObject({
        source: 'B',
        target: 'A',
        label: 'reverse',
      });
      const dupDiag = result.diagnostics.find((d) => d.code === 'dot.strict.duplicate-edge');
      expect(dupDiag).toBeDefined();
      expect(dupDiag?.severity).toBe('info');
    });

    it('parses anonymous strict graph and treats reversed undirected endpoints as duplicates', () => {
      const source = `
strict graph {
  1 -- 2 [label="link"];
  2 -- 1;
  2 -- 3;
}
`;
      const result = parseDot(source);

      expect(result.success).toBe(true);
      expect(result.graph?.nodes).toHaveLength(3);
      expect(result.graph?.edges).toHaveLength(2);
      expect(result.diagnostics.some((d) => d.code === 'dot.strict.duplicate-edge')).toBe(true);
    });

    it('accepts case-insensitive DOT keywords (STRICT DIGRAPH / SUBGRAPH)', () => {
      const source = `
STRICT DIGRAPH G {
  SUBGRAPH cluster_api {
    NODE [shape=cylinder];
    db;
  }
  api -> db;
}
`;
      const result = parseDot(source);

      expect(result.success).toBe(true);
      const cluster = result.graph?.nodes.find((n) => n.id === 'cluster_api');
      expect(cluster?.children?.[0]).toMatchObject({ id: 'db', type: 'database' });
    });

    it('keeps parallel edges in non-strict graphs', () => {
      const result = parseDot('digraph G { A -> B [label="1"]; A -> B [label="2"]; }');

      expect(result.success).toBe(true);
      expect(result.graph?.edges).toHaveLength(2);
      expect(result.diagnostics.some((d) => d.code === 'dot.strict.duplicate-edge')).toBe(false);
    });
  });

  describe('hash preprocessor comments', () => {
    it('ignores leading and inline # line comments while preserving line positions and quoted #', () => {
      const source = `## Official gallery header comment
# Second comment line
digraph G {
  # Indented comment
  A [label="Issue #42"];
  ;
}
`;
      const result = parseDot(source);

      expect(result.success).toBe(true);
      expect(result.graph?.nodes.find((n) => n.id === 'A')?.label).toBe('Issue #42');
      const stray = result.diagnostics.find((d) => d.code === 'dot.token.unparsed');
      expect(stray?.position.line).toBe(6);
    });
  });

  describe('chained edges and subgraph edge endpoints', () => {
    it('applies trailing attributes to every edge in a chain', () => {
      const source = `
digraph G {
  A -> B -> C -> D [label="pipeline", style=dashed];
}
`;
      const result = parseDot(source);

      expect(result.success).toBe(true);
      expect(result.graph?.edges).toHaveLength(3);
      for (const edge of result.graph!.edges) {
        expect(edge.label).toBe('pipeline');
        expect(edge.style?.lineStyle).toBe('dashed');
      }
    });

    it('expands subgraph endpoints on either side of an edge chain without creating brace nodes', () => {
      const source = `
digraph G {
  { rank=same; B; C; }
  A -> { B C } [label="fanout"];
  { B C } -> D [style=dotted];
}
`;
      const result = parseDot(source);

      expect(result.success).toBe(true);
      const ids = result.graph!.nodes.map((n) => n.id);
      expect(ids).toEqual(['B', 'C', 'A', 'D']);
      expect(ids).not.toContain('{');
      expect(ids).not.toContain('}');
      expect(result.graph?.edges).toHaveLength(4);
      expect(result.graph?.edges.slice(0, 2)).toEqual([
        expect.objectContaining({ source: 'A', target: 'B', label: 'fanout' }),
        expect.objectContaining({ source: 'A', target: 'C', label: 'fanout' }),
      ]);
      expect(result.graph?.edges.slice(2, 4)).toEqual([
        expect.objectContaining({ source: 'B', target: 'D', style: { lineStyle: 'dotted' } }),
        expect.objectContaining({ source: 'C', target: 'D', style: { lineStyle: 'dotted' } }),
      ]);
    });
  });

  describe('scoped default node, edge, and graph attribute statements', () => {
    it('applies scoped node and edge defaults and isolates subgraph overrides', () => {
      const source = `
digraph G {
  graph [rankdir=LR; label="Main System"];
  node [shape=cylinder];
  edge [style=dashed];
  db1 -> db2;
  subgraph cluster_actors {
    node [shape=ellipse];
    edge [style=dotted, label="calls"];
    user1 -> user2;
  }
  db3 [shape=diamond];
  db1 -> db3 [style=solid];
}
`;
      const result = parseDot(source);

      expect(result.success).toBe(true);
      expect(result.graph?.layoutOptions?.direction).toBe('RIGHT');
      expect(result.graph?.name).toBe('Main System');

      const db1 = result.graph?.nodes.find((n) => n.id === 'db1');
      const db2 = result.graph?.nodes.find((n) => n.id === 'db2');
      const db3 = result.graph?.nodes.find((n) => n.id === 'db3');
      const cluster = result.graph?.nodes.find((n) => n.id === 'cluster_actors');
      expect(db1?.type).toBe('database');
      expect(db2?.type).toBe('database');
      expect(db3?.type).toBe('module');
      expect(cluster?.children?.map((c) => [c.id, c.type])).toEqual([
        ['user1', 'actor'],
        ['user2', 'actor'],
      ]);

      const e1 = result.graph?.edges.find((e) => e.source === 'db1' && e.target === 'db2');
      const e2 = result.graph?.edges.find((e) => e.source === 'user1' && e.target === 'user2');
      const e3 = result.graph?.edges.find((e) => e.source === 'db1' && e.target === 'db3');
      expect(e1?.style?.lineStyle).toBe('dashed');
      expect(e2?.style?.lineStyle).toBe('dotted');
      expect(e2?.label).toBe('calls');
      expect(e3?.style).toBeUndefined();
    });

    it('supports chained attribute lists, semicolon/whitespace separators, and string concatenation', () => {
      const source = `
digraph G {
  node [shape=cylinder][color=blue];
  A [label="Primary " + "Store"; fontname="Inter"];
  A -> B [style=dashed label="sync"];
}
`;
      const result = parseDot(source);

      expect(result.success).toBe(true);
      expect(result.graph?.nodes.find((n) => n.id === 'A')).toMatchObject({
        type: 'database',
        label: 'Primary Store',
      });
      expect(result.graph?.edges[0]).toMatchObject({
        label: 'sync',
        style: { lineStyle: 'dashed' },
      });
      expect(result.diagnostics.some((d) => d.code === 'dot.attribute.unrepresented')).toBe(true);
    });
  });

  describe('large graph tokenization scaling', () => {
    it('parses a 2,000-edge DOT graph in linear time', () => {
      const lines = ['digraph Big {'];
      for (let i = 0; i < 2000; i++) {
        lines.push(`  n${i} -> n${i + 1};`);
      }
      lines.push('}');
      const start = performance.now();
      const result = parseDot(lines.join('\n'));
      const elapsedMs = performance.now() - start;

      expect(result.success).toBe(true);
      expect(result.graph?.edges).toHaveLength(2000);
      expect(elapsedMs).toBeLessThan(2000);
    });
  });
});

describe('IMP-02: DOT compass ports and named ports', () => {
  it('parses bare cardinal compass ports (n/s/e/w) onto edge sourcePort/targetPort and node ports', () => {
    const source = `
digraph G {
  A:e -> B:w [label="east-to-west"];
  B:s -> C:n;
}
`;
    const result = parseDot(source);

    expect(result.success).toBe(true);
    expect(result.graph?.nodes.map((n) => n.id)).toEqual(['A', 'B', 'C']);
    expect(result.graph?.edges[0]).toMatchObject({
      source: 'A',
      target: 'B',
      sourcePort: 'e',
      targetPort: 'w',
      label: 'east-to-west',
    });
    expect(result.graph?.edges[1]).toMatchObject({
      source: 'B',
      target: 'C',
      sourcePort: 's',
      targetPort: 'n',
    });
    expect(result.graph?.nodes.find((n) => n.id === 'A')?.ports).toEqual([
      expect.objectContaining({ id: 'e', side: 'EAST' }),
    ]);
    expect(result.graph?.nodes.find((n) => n.id === 'B')?.ports).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ id: 'w', side: 'WEST' }),
        expect.objectContaining({ id: 's', side: 'SOUTH' }),
      ])
    );
  });

  it('parses named ports and named port + diagonal compass (node:port:sw) with honest approximation diagnostic', () => {
    const source = `
digraph G {
  struct1 [label="Struct 1"];
  struct2 [label="Struct 2"];
  struct1:f1:ne -> struct2:f0:sw [label="ptr"];
  struct1:f2 -> struct2:f0;
}
`;
    const result = parseDot(source);

    expect(result.success).toBe(true);
    expect(result.graph?.nodes.map((n) => n.id)).toEqual(['struct1', 'struct2']);
    expect(result.graph?.edges[0]).toMatchObject({
      source: 'struct1',
      target: 'struct2',
      sourcePort: 'f1',
      targetPort: 'f0',
      label: 'ptr',
      properties: expect.objectContaining({
        dotSourceCompass: 'ne',
        dotTargetCompass: 'sw',
      }),
    });
    expect(result.graph?.edges[1]).toMatchObject({
      source: 'struct1',
      target: 'struct2',
      sourcePort: 'f2',
      targetPort: 'f0',
    });
    expect(result.graph?.nodes.find((n) => n.id === 'struct1')?.ports).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ id: 'f1', side: 'NORTH' }),
        expect.objectContaining({ id: 'f2', side: 'EAST' }),
      ])
    );
    expect(
      result.diagnostics.some((d) => d.code === 'dot.port.compass-approximated' && d.severity === 'info')
    ).toBe(true);
  });

  it('handles quoted node IDs with ports, center/auto compass (:c, :_), and tailport/headport attributes', () => {
    const source = `
digraph G {
  "node-1":"out port":e -> "node-2":c;
  "node-2" -> "node-3" [tailport=s, headport=nw];
}
`;
    const result = parseDot(source);

    expect(result.success).toBe(true);
    expect(result.graph?.nodes.map((n) => n.id)).toEqual(['node-1', 'node-2', 'node-3']);
    expect(result.graph?.edges[0]).toMatchObject({
      source: 'node-1',
      target: 'node-2',
      sourcePort: 'out port',
    });
    expect(result.graph?.edges[0].targetPort).toBeUndefined();
    expect(result.diagnostics.some((d) => d.code === 'dot.port.compass-center')).toBe(true);
    expect(result.graph?.edges[1]).toMatchObject({
      source: 'node-2',
      target: 'node-3',
      sourcePort: 's',
      targetPort: 'nw',
    });
  });

  it('preserves colons inside quoted strings and URLs without treating them as ports', () => {
    const source = `
digraph G {
  "api:8080" [label="http://localhost:8080"];
  "api:8080" -> db;
}
`;
    const result = parseDot(source);

    expect(result.success).toBe(true);
    expect(result.graph?.nodes.find((n) => n.id === 'api:8080')?.label).toBe('http://localhost:8080');
    expect(result.graph?.edges[0]).toMatchObject({ source: 'api:8080', target: 'db' });
    expect(result.graph?.edges[0].sourcePort).toBeUndefined();
  });
});

describe('IMP-03: DOT record shapes and HTML-like table labels', () => {
  it('parses record and Mrecord shapes, extracting named <port> fields and readable labels', () => {
    const source = `
digraph structs {
  node [shape=record];
  struct1 [label="<f0> left|<f1> mid dle|<f2> right"];
  struct2 [shape=Mrecord, label="Header|{<p1> fieldA\\l|<p2> fieldB\\r}"];
  struct1:f1 -> struct2:p1;
}
`;
    const result = parseDot(source);

    expect(result.success).toBe(true);
    const s1 = result.graph?.nodes.find((n) => n.id === 'struct1');
    const s2 = result.graph?.nodes.find((n) => n.id === 'struct2');

    expect(s1?.type).toBe('module');
    expect(s1?.label).toBe('left | mid dle | right');
    expect(s1?.ports?.map((p) => p.id)).toEqual(expect.arrayContaining(['f0', 'f1', 'f2']));
    expect(s1?.properties).toMatchObject({
      dotShape: 'record',
      dotRecordFields: [
        { port: 'f0', text: 'left' },
        { port: 'f1', text: 'mid dle' },
        { port: 'f2', text: 'right' },
      ],
    });

    expect(s2?.type).toBe('module');
    expect(s2?.label).toBe('Header\nfieldA | fieldB');
    expect(s2?.ports?.map((p) => p.id)).toEqual(expect.arrayContaining(['p1', 'p2']));
    expect(result.diagnostics.some((d) => d.code === 'dot.record.layout-simplified')).toBe(true);
    expect(result.graph?.edges[0]).toMatchObject({
      source: 'struct1',
      target: 'struct2',
      sourcePort: 'f1',
      targetPort: 'p1',
    });
  });

  it('parses HTML-like <table> labels with ports, entities, and brackets inside cells', () => {
    const source = `
digraph Git {
  branches [
    label=<<table border="0" cellborder="1">
      <tr><td port="hdr"><b>local branches</b></td></tr>
      <tr><td align="left" port="cmd"><i>To view:</i><br/>git branch [--list] &amp; status</td></tr>
    </table>>
    shape=plain
  ];
  HEAD:switch -> branches:hdr [label="checkout"];
}
`;
    const result = parseDot(source);

    expect(result.success).toBe(true);
    const branches = result.graph?.nodes.find((n) => n.id === 'branches');
    expect(branches).toBeDefined();
    expect(branches?.label).toContain('local branches');
    expect(branches?.label).toContain('git branch [--list] & status');
    expect(branches?.ports?.map((p) => p.id)).toEqual(expect.arrayContaining(['hdr', 'cmd']));
    expect(branches?.properties).toMatchObject({
      dotLabelFormat: 'html-table',
      dotHtmlRows: [['local branches'], ['To view:\ngit branch [--list] & status']],
    });
    expect(result.diagnostics.some((d) => d.code === 'dot.html-label.styling-dropped')).toBe(true);
    expect(result.graph?.edges[0]).toMatchObject({
      source: 'HEAD',
      target: 'branches',
      sourcePort: 'switch',
      targetPort: 'hdr',
    });
  });

  it('parses inline HTML-like labels without tables and reports unterminated HTML labels cleanly', () => {
    const ok = parseDot('digraph G { A [label=<<b>API</b><br/>v2 &gt; v1>]; }');
    expect(ok.success).toBe(true);
    expect(ok.graph?.nodes[0].label).toBe('API\nv2 > v1');

    const bad = parseDot('digraph G {\n  A [label=<<table><tr><td>unclosed];\n}');
    expect(bad.success).toBe(false);
    expect(bad.errors[0].message).toContain('Unterminated HTML');
  });
});

describe('IMP-04: DOT extended shapes and multi-idiom regression fixtures', () => {
  it('maps extended Graphviz shapes to semantic GraphIR 3 types and preserves dotShape', () => {
    const source = `
digraph Shapes {
  c [shape=component, label="Worker"];
  b3 [shape=box3d, label="Deployable"];
  f [shape=folder, label="Config"];
  t [shape=tab, label="Module"];
  n [shape=note, label="Caveat"];
  pt [shape=plaintext, label="Caption"];
  p [shape=parallelogram, label="Input"];
  h [shape=hexagon, label="Prepare"];
  q [shape=cds, label="Queue"];
  o [shape=oval, label="User"];
  u [shape=custom_widget, label="Custom"];
}
`;
    const result = parseDot(source);

    expect(result.success).toBe(true);
    const byId = (id: string) => result.graph?.nodes.find((node) => node.id === id);

    expect(byId('c')).toMatchObject({ type: 'module', properties: { dotShape: 'component' } });
    expect(byId('b3')).toMatchObject({ type: 'module', properties: { dotShape: 'box3d' } });
    expect(byId('f')).toMatchObject({ type: 'module', properties: { dotShape: 'folder' } });
    expect(byId('t')).toMatchObject({ type: 'module', properties: { dotShape: 'tab' } });
    expect(byId('n')).toMatchObject({ type: 'note', properties: { dotShape: 'note' } });
    expect(byId('pt')).toMatchObject({ type: 'note', properties: { dotShape: 'plaintext' } });
    expect(byId('p')).toMatchObject({ type: 'module', properties: { dotShape: 'parallelogram' } });
    expect(byId('h')).toMatchObject({ type: 'module', properties: { dotShape: 'hexagon' } });
    expect(byId('q')).toMatchObject({ type: 'queue', properties: { dotShape: 'cds' } });
    expect(byId('o')).toMatchObject({ type: 'actor', properties: { dotShape: 'oval' } });
    expect(byId('u')).toMatchObject({ type: 'service', properties: { dotShape: 'custom_widget' } });
    expect(result.diagnostics.some((d) => d.code === 'dot.shape.unmapped')).toBe(true);
  });

  it('parses representative real-world FSM, nested cluster, dependency, and undirected DOT idioms cleanly', () => {
    const fsm = parseDot(`
# Finite state automaton
digraph finite_state_machine {
  rankdir=LR;
  node [shape = doublecircle]; S0 S3;
  node [shape = circle];
  S0 -> S1 [label = "a"];
  S1 -> S2 -> S3 [label = "b"];
}
`);
    expect(fsm.success).toBe(true);
    expect(fsm.graph?.layoutOptions?.direction).toBe('RIGHT');
    expect(fsm.graph?.nodes.find((n) => n.id === 'S0')).toMatchObject({
      type: 'actor',
      properties: { dotShape: 'doublecircle' },
    });
    expect(fsm.graph?.edges).toHaveLength(3);
    expect(fsm.graph?.edges[1].label).toBe('b');
    expect(fsm.graph?.edges[2].label).toBe('b');

    const nestedClusters = parseDot(`
digraph Infra {
  subgraph cluster_vpc {
    label="Production VPC";
    subgraph cluster_app {
      label="App Tier";
      api [shape=component];
    }
    db [shape=cylinder];
    api -> db;
  }
}
`);
    expect(nestedClusters.success).toBe(true);
    const vpc = nestedClusters.graph?.nodes.find((n) => n.id === 'cluster_vpc');
    expect(vpc?.label).toBe('Production VPC');
    const app = vpc?.children?.find((n) => n.id === 'cluster_app');
    expect(app?.type).toBe('group');
    expect(app?.children?.[0]).toMatchObject({ id: 'api', type: 'module' });
  });
});
