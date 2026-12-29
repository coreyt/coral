import { describe, expect, it } from 'vitest';
import { parseInstalledDocument028, projectInstalledSourceToSuccessor028 } from '@coral-viz/render';
import {
  findEntityAtSourceOffset,
  findSourceRangeForEntity,
} from '../src/sourceNavigation';

function lineOf(source: string, offset: number): number {
  let line = 1;
  for (let i = 0; i < offset; i++) {
    if (source.charCodeAt(i) === 10) line += 1;
  }
  return line;
}

describe('sourceNavigation (@diagram Coral 0.2.8 - 0.2.24)', () => {
  it('handles nested containers with crisp header spans and innermost enclosing offset resolution', () => {
    const source = [
      '@diagram architecture',
      '@coralVersion "0.2.24"',
      'platform group as "Platform" {',
      '  // outer comment line',
      '  edge group as "Edge" {',
      '    api service as "API Gateway"',
      '    // blank follows',
      '',
      '    gateway service as "Ingress"',
      '  }',
      '',
      '  db database as "Orders DB"',
      '}',
      'platform.edge.api -> platform.db as "query"',
    ].join('\n');
    const parsed = parseInstalledDocument028(source);
    const nodes = (parsed.graph ?? parsed.syntax.graph).nodes;
    const edges = (parsed.graph ?? parsed.syntax.graph).edges;

    // Container range stays strictly on the header line (does not span body).
    const outerRange = findSourceRangeForEntity(source, 'coral', { kind: 'node', id: 'platform' }, nodes, edges);
    expect(outerRange).not.toBeNull();
    expect(outerRange?.line).toBe(3);
    expect(source.slice(outerRange!.start, outerRange!.end)).not.toContain('\n');

    const innerRange = findSourceRangeForEntity(source, 'coral', { kind: 'node', id: 'platform.edge' }, nodes, edges);
    expect(innerRange?.line).toBe(5);
    expect(source.slice(innerRange!.start, innerRange!.end)).not.toContain('\n');

    const leafRange = findSourceRangeForEntity(source, 'coral', { kind: 'node', id: 'platform.edge.api' }, nodes, edges);
    expect(leafRange?.line).toBe(6);

    // Header line resolves to container itself.
    expect(findEntityAtSourceOffset(source, 'coral', source.indexOf('edge group'), nodes, edges)?.target)
      .toEqual({ kind: 'node', id: 'platform.edge' });

    // Comment line in outer group resolves to outer group.
    expect(findEntityAtSourceOffset(source, 'coral', source.indexOf('// outer comment line'), nodes, edges)?.target)
      .toEqual({ kind: 'node', id: 'platform' });

    // Blank line and comment line inside nested group resolve to innermost group.
    expect(findEntityAtSourceOffset(source, 'coral', source.indexOf('// blank follows'), nodes, edges)?.target)
      .toEqual({ kind: 'node', id: 'platform.edge' });
    const innerBlank = source.indexOf('\n\n    gateway') + 1;
    expect(findEntityAtSourceOffset(source, 'coral', innerBlank, nodes, edges)?.target)
      .toEqual({ kind: 'node', id: 'platform.edge' });

    // Closing brace of inner group resolves to inner group; outer closing brace resolves to outer group.
    const innerClose = source.indexOf('  }\n\n  db');
    expect(findEntityAtSourceOffset(source, 'coral', innerClose, nodes, edges)?.target)
      .toEqual({ kind: 'node', id: 'platform.edge' });
    const outerClose = source.indexOf('}\nplatform.edge.api');
    expect(findEntityAtSourceOffset(source, 'coral', outerClose, nodes, edges)?.target)
      .toEqual({ kind: 'node', id: 'platform' });

    // Top-level header line yields null.
    expect(findEntityAtSourceOffset(source, 'coral', 0, nodes, edges)).toBeNull();
  });

  it('supports 0.2.24 concise shorthand nodes, named edges, and anonymous edge-N ordinals', () => {
    const source = [
      '@diagram infrastructure',
      '@coralVersion "0.2.24"',
      'subnet',
      'database',
      'e1 = subnet -> database as "named e1"',
      'subnet -> database as "anon first"',
      'subnet -> database as "anon second"',
    ].join('\n');
    const parsed = parseInstalledDocument028(source);
    expect(parsed.syntax.diagnostics).toEqual([]);
    const nodes = (parsed.graph ?? parsed.syntax.graph).nodes;
    const edges = (parsed.graph ?? parsed.syntax.graph).edges;

    // Verify concise nodes resolve in both directions.
    expect(nodes.map((node) => node.id)).toEqual(['subnet', 'database']);
    const firstNodeRange = findSourceRangeForEntity(source, 'coral', { kind: 'node', id: 'subnet' }, nodes, edges);
    expect(firstNodeRange?.line).toBe(3);
    expect(findEntityAtSourceOffset(source, 'coral', firstNodeRange!.start, nodes, edges)?.target)
      .toEqual({ kind: 'node', id: 'subnet' });

    // Verify named edges and anonymous `edge-N` edges match exact lines.
    const namedE1 = edges.find((edge) => edge.label === 'named e1')!;
    const anonFirst = edges.find((edge) => edge.label === 'anon first')!;
    const anonSecond = edges.find((edge) => edge.label === 'anon second')!;
    expect(namedE1.id).toBe('e1');
    expect(anonFirst.id).toBe('edge-1');
    expect(anonSecond.id).toBe('edge-2');
    expect(findSourceRangeForEntity(source, 'coral', { kind: 'edge', id: namedE1.id }, nodes, edges)?.line).toBe(5);
    expect(findSourceRangeForEntity(source, 'coral', { kind: 'edge', id: anonFirst.id }, nodes, edges)?.line).toBe(6);
    expect(findSourceRangeForEntity(source, 'coral', { kind: 'edge', id: anonSecond.id }, nodes, edges)?.line).toBe(7);

    expect(findEntityAtSourceOffset(source, 'coral', source.indexOf('anon first'), nodes, edges)?.target)
      .toEqual({ kind: 'edge', id: anonFirst.id });
    expect(findEntityAtSourceOffset(source, 'coral', source.indexOf('anon second'), nodes, edges)?.target)
      .toEqual({ kind: 'edge', id: anonSecond.id });
  });

  it('resolves ports to their owner node and route blocks to their target edge', () => {
    const source = [
      '@diagram architecture',
      '@coralVersion "0.2.14"',
      'api service as "API" {',
      '  outP port [direction: out]',
      '}',
      'worker service as "Worker" {',
      '  inP port [direction: in]',
      '}',
      'dispatch = api:outP -> worker:inP as "dispatch"',
      'route edge dispatch {',
      '  wp1 = waypoint at (120, 40)',
      '}',
    ].join('\n');
    const parsed = parseInstalledDocument028(source);
    expect(parsed.syntax.diagnostics).toEqual([]);
    const nodes = (parsed.graph ?? parsed.syntax.graph).nodes;
    const edges = (parsed.graph ?? parsed.syntax.graph).edges;

    const portRange = findEntityAtSourceOffset(source, 'coral', source.indexOf('outP port'), nodes, edges);
    expect(portRange?.target).toEqual({ kind: 'node', id: 'api' });
    expect(portRange?.line).toBe(4);
    expect(source.slice(portRange!.start, portRange!.end)).toBe('outP port [direction: out]');
    expect(findEntityAtSourceOffset(source, 'coral', source.indexOf('route edge dispatch'), nodes, edges)?.target)
      .toEqual({ kind: 'edge', id: 'dispatch' });
    expect(findEntityAtSourceOffset(source, 'coral', source.indexOf('wp1 = waypoint'), nodes, edges)?.target)
      .toEqual({ kind: 'edge', id: 'dispatch' });
  });

  it('resolves classifier, ERD, and state compartments and members to owner node with exact lines', () => {
    const classSource = [
      '@diagram uml-class',
      'order class as "Order" {',
      '  attributes {',
      '    orderId = private attribute id: UUID',
      '  }',
      '  operations {',
      '    totalOp = public operation total(): Number',
      '  }',
      '}',
    ].join('\n');
    const classParsed = parseInstalledDocument028(classSource);
    const classGraph = classParsed.graph ?? classParsed.syntax.graph;
    expect(findEntityAtSourceOffset(classSource, 'coral', classSource.indexOf('orderId ='), classGraph.nodes, classGraph.edges)?.target)
      .toEqual({ kind: 'node', id: 'order' });
    const opsHit = findEntityAtSourceOffset(classSource, 'coral', classSource.indexOf('operations {'), classGraph.nodes, classGraph.edges);
    expect(opsHit?.target).toEqual({ kind: 'node', id: 'order' });
    expect(opsHit?.line).toBe(6);
    expect(classSource.slice(opsHit!.start, opsHit!.end)).toBe('operations {');
    expect(findEntityAtSourceOffset(classSource, 'coral', classSource.indexOf('totalOp ='), classGraph.nodes, classGraph.edges)?.target)
      .toEqual({ kind: 'node', id: 'order' });

    const modClassSource = [
      '@diagram uml-class',
      '@coralVersion "0.2.21"',
      'Order class as "Order" {',
      '  attributes {',
      '    - items: List<String> [readonly]',
      '  }',
      '  operations {',
      '    + save(): void [abstract]',
      '  }',
      '}',
    ].join('\n');
    const modClassParsed = parseInstalledDocument028(modClassSource);
    const modClassGraph = modClassParsed.graph ?? modClassParsed.syntax.graph;
    const attrHit = findEntityAtSourceOffset(modClassSource, 'coral', modClassSource.indexOf('- items:'), modClassGraph.nodes, modClassGraph.edges);
    expect(modClassSource.slice(attrHit!.start, attrHit!.end)).toBe('- items: List<String> [readonly]');
    const opHit = findEntityAtSourceOffset(modClassSource, 'coral', modClassSource.indexOf('+ save'), modClassGraph.nodes, modClassGraph.edges);
    expect(modClassSource.slice(opHit!.start, opHit!.end)).toBe('+ save(): void [abstract]');

    const erdSource = [
      '@diagram erd',
      '@coralVersion "0.2.14"',
      'users entity as "Users" {',
      '  columns {',
      '    id uuid [pk]',
      '  }',
      '}',
    ].join('\n');
    const erdParsed = parseInstalledDocument028(erdSource);
    const erdGraph = erdParsed.graph ?? erdParsed.syntax.graph;
    const erdColHit = findEntityAtSourceOffset(erdSource, 'coral', erdSource.indexOf('id uuid [pk]'), erdGraph.nodes, erdGraph.edges);
    expect(erdColHit?.target).toEqual({ kind: 'node', id: 'users' });
    expect(erdSource.slice(erdColHit!.start, erdColHit!.end)).toBe('id uuid [pk]');

    const stateSource = [
      '@diagram uml-state',
      '@coralVersion "0.2.21"',
      'active state as "Active" {',
      '  behaviors {',
      '    entry "startTimer()"',
      '  }',
      '}',
    ].join('\n');
    const stateParsed = parseInstalledDocument028(stateSource);
    const stateGraph = stateParsed.graph ?? stateParsed.syntax.graph;
    expect(findEntityAtSourceOffset(stateSource, 'coral', stateSource.indexOf('entry "startTimer()"'), stateGraph.nodes, stateGraph.edges)?.target)
      .toEqual({ kind: 'node', id: 'active' });
  });

  it('resolves all UML sequence constructs bidirectionally (including anonymous, operands, regions, groups)', () => {
    const source = [
      '@diagram uml-sequence',
      'a participant as "Alice"',
      'b participant as "Bob"',
      'team = participants a, b [label: "Team"]',
      'activation b {',
      '  alt "valid" {',
      '    a -#> b as "Check"',
      '    note "Remember" on a',
      '  } else "invalid" {',
      '    region "Retry" {',
      '      b -.-> a as "Error"',
      '    }',
      '  }',
      '}',
    ].join('\n');
    const projected = projectInstalledSourceToSuccessor028(source);
    expect(projected.diagnostics).toEqual([]);
    const parsed = parseInstalledDocument028(source);
    const nodes = parsed.graph?.nodes ?? parsed.syntax.graph.nodes;
    const edges = parsed.graph?.edges ?? parsed.syntax.graph.edges;

    const checks: Array<{ target: Parameters<typeof findSourceRangeForEntity>[2]; line: number }> = [
      { target: { kind: 'sequence', sequenceKind: 'participant', id: 'a' }, line: 2 },
      { target: { kind: 'sequence', sequenceKind: 'group', id: 'team' }, line: 4 },
      { target: { kind: 'sequence', sequenceKind: 'activation', id: 'activation-1' }, line: 5 },
      { target: { kind: 'sequence', sequenceKind: 'fragment', id: 'fragment-1' }, line: 6 },
      { target: { kind: 'sequence', sequenceKind: 'message', id: 'edge-1' }, line: 7 },
      { target: { kind: 'sequence', sequenceKind: 'note', id: 'note-1' }, line: 8 },
      { target: { kind: 'sequence', sequenceKind: 'operand', id: 'fragment-1-operand-2' }, line: 9 },
      { target: { kind: 'sequence', sequenceKind: 'region', id: 'region-1' }, line: 10 },
      { target: { kind: 'sequence', sequenceKind: 'message', id: 'edge-2' }, line: 11 },
    ];

    for (const { target, line } of checks) {
      const range = findSourceRangeForEntity(source, 'coral', target, nodes, edges);
      expect(range, JSON.stringify(target)).not.toBeNull();
      expect(range?.line, JSON.stringify(target)).toBe(line);
      expect(lineOf(source, range!.start)).toBe(line);
      expect(findEntityAtSourceOffset(source, 'coral', range!.start, nodes, edges)?.target, JSON.stringify(target))
        .toEqual(target);
    }
  });

  it('falls back to sourceInfo for legacy Coral and Mermaid and returns null for DOT/PlantUML', () => {
    const legacy = 'service "API" as api\ndatabase "DB" as db\napi -> db';
    const legacyNodes = [
      { id: 'api', type: 'service', label: 'API', sourceInfo: { range: { start: 0, end: 20 } } },
      { id: 'db', type: 'database', label: 'DB', sourceInfo: { range: { start: 21, end: 41 } } },
    ];
    const legacyEdges = [
      { id: 'e1', source: 'api', target: 'db', sourceInfo: { range: { start: 42, end: 51 } } },
    ];
    expect(findSourceRangeForEntity(legacy, 'coral', { kind: 'node', id: 'db' }, legacyNodes, legacyEdges)?.line).toBe(2);
    expect(findSourceRangeForEntity(legacy, 'coral', { kind: 'edge', id: 'e1' }, legacyNodes, legacyEdges)?.line).toBe(3);
    expect(findEntityAtSourceOffset(legacy, 'coral', 45, legacyNodes, legacyEdges)?.target).toEqual({ kind: 'edge', id: 'e1' });

    const mermaid = 'graph TD\n  A[Start] --> B[End]';
    const mermaidNodes = [
      { id: 'A', type: 'process', label: 'Start', sourceInfo: { range: { start: 11, end: 19 } } },
      { id: 'B', type: 'process', label: 'End', sourceInfo: { range: { start: 24, end: 30 } } },
    ];
    const mermaidEdges = [{ id: 'A-B', source: 'A', target: 'B' }];
    expect(findSourceRangeForEntity(mermaid, 'mermaid', { kind: 'edge', id: 'A-B' }, mermaidNodes, mermaidEdges)?.line).toBe(2);
    expect(findEntityAtSourceOffset(mermaid, 'mermaid', 13, mermaidNodes, mermaidEdges)?.target).toEqual({ kind: 'node', id: 'A' });

    expect(findSourceRangeForEntity('digraph G { a -> b }', 'dot', { kind: 'node', id: 'a' }, [], [])).toBeNull();
    expect(findEntityAtSourceOffset('@startuml\n@enduml', 'plantuml', 0, [], [])).toBeNull();
  });

  it('never matches partial ID prefixes and keeps closing parenthesis of positioned nodes', () => {
    const source = '@diagram architecture\napi2 service as "API 2"\napi service as "API" @ (2600, 1800)';
    const parsed = parseInstalledDocument028(source);
    const graph = parsed.graph ?? parsed.syntax.graph;
    const range = findSourceRangeForEntity(source, 'coral', { kind: 'node', id: 'api' }, graph.nodes, graph.edges);
    expect(range?.line).toBe(3);
    expect(source.slice(range!.start, range!.end)).toBe('api service as "API" @ (2600, 1800)');
  });

  it('handles pinned coords, labelPlacement, inline {}, CRLF, duplicate local names across groups, comment else/and, and unresolved edge ordinals', () => {
    // 1) @ (x, y) pinned + labelPlacement + inline {} + CRLF
    const crlfSource = [
      '@diagram architecture',
      '@coralVersion "0.2.14"',
      'box group as "Box" {}',
      'api service as "API" label right offset 12 @ (100, 200) pinned',
      'db database as "DB"',
      'box -> api [firstLabel: "1", secondLabel: "n"] as "uses" label above at 0.5 offset 8',
    ].join('\r\n');
    const crlfParsed = parseInstalledDocument028(crlfSource);
    expect(crlfParsed.syntax.diagnostics).toEqual([]);
    const crlfGraph = crlfParsed.graph ?? crlfParsed.syntax.graph;
    const boxRange = findSourceRangeForEntity(crlfSource, 'coral', { kind: 'node', id: 'box' }, crlfGraph.nodes, crlfGraph.edges);
    expect(crlfSource.slice(boxRange!.start, boxRange!.end)).toBe('box group as "Box" {}');
    const apiRange = findSourceRangeForEntity(crlfSource, 'coral', { kind: 'node', id: 'api' }, crlfGraph.nodes, crlfGraph.edges);
    expect(crlfSource.slice(apiRange!.start, apiRange!.end)).toBe('api service as "API" label right offset 12 @ (100, 200) pinned');
    const edgeRange = findSourceRangeForEntity(crlfSource, 'coral', { kind: 'edge', id: 'edge-1' }, crlfGraph.nodes, crlfGraph.edges);
    expect(edgeRange?.line).toBe(6);
    expect(crlfSource.slice(edgeRange!.start, edgeRange!.end)).toBe('box -> api [firstLabel: "1", secondLabel: "n"] as "uses" label above at 0.5 offset 8');

    // 2) Duplicate local node names across groups resolve ports to their true qualified owner.
    const dupSource = [
      '@diagram architecture',
      'g1 group as "G1" {',
      '  svc service as "Svc 1" {',
      '    p1 port [direction: out]',
      '  }',
      '}',
      'g2 group as "G2" {',
      '  svc service as "Svc 2" {',
      '    p2 port [direction: in]',
      '  }',
      '}',
    ].join('\n');
    const dupParsed = parseInstalledDocument028(dupSource);
    expect(dupParsed.syntax.diagnostics).toEqual([]);
    const dupGraph = dupParsed.graph ?? dupParsed.syntax.graph;
    const p2Hit = findEntityAtSourceOffset(dupSource, 'coral', dupSource.indexOf('p2 port'), dupGraph.nodes, dupGraph.edges);
    expect(p2Hit?.target).toEqual({ kind: 'node', id: 'g2.svc' });
    expect(p2Hit?.line).toBe(9);
    expect(dupSource.slice(p2Hit!.start, p2Hit!.end)).toBe('p2 port [direction: in]');

    // 3) Unguarded 0.2.24 `else` preceded by comment/string mentioning `else` and `and`.
    const seqSource = [
      '@diagram uml-sequence',
      '@coralVersion "0.2.24"',
      'a participant',
      'b participant',
      'alt "first else branch" {',
      '  a -#> b as "try else and retry"',
      '  // comment mentioning else and more',
      '} else {',
      '  b -.-> a as "fallback"',
      '}',
    ].join('\n');
    const seqParsed = parseInstalledDocument028(seqSource);
    const seqGraph = seqParsed.graph ?? seqParsed.syntax.graph;
    const op2Range = findSourceRangeForEntity(
      seqSource,
      'coral',
      { kind: 'sequence', sequenceKind: 'operand', id: 'fragment-1-operand-2' },
      seqGraph.nodes,
      seqGraph.edges,
    );
    expect(op2Range?.line).toBe(8);
    expect(seqSource.slice(op2Range!.start, op2Range!.end)).toBe('else {');

    // 4) Unresolved edge does not shift subsequent anonymous edge-N ordinal.
    const unresolvedSource = [
      '@diagram architecture',
      'a service',
      'b database',
      'missing -> b as "broken"',
      'a -> b as "real"',
    ].join('\n');
    const unresolvedParsed = parseInstalledDocument028(unresolvedSource);
    const unresolvedGraph = unresolvedParsed.graph ?? unresolvedParsed.syntax.graph;
    const realEdgeRange = findSourceRangeForEntity(
      unresolvedSource,
      'coral',
      { kind: 'edge', id: 'edge-1' },
      unresolvedGraph.nodes,
      unresolvedGraph.edges,
    );
    expect(realEdgeRange?.line).toBe(5);
    expect(unresolvedSource.slice(realEdgeRange!.start, realEdgeRange!.end)).toContain('a -> b');
  });

  it('keeps full parameter list and closing parenthesis for UML operations without return type or modifiers', () => {
    const source = [
      '@diagram uml-class',
      '@coralVersion "0.2.24"',
      'user class {',
      '  operations {',
      '    validate(id: String)',
      '    save()',
      '    private operation find(id: String): Boolean',
      '  }',
      '}',
    ].join('\n');
    const parsed = parseInstalledDocument028(source);
    const graph = parsed.graph ?? parsed.syntax.graph;

    const validateHit = findEntityAtSourceOffset(
      source, 'coral', source.indexOf('validate(id: String)') + 2, graph.nodes, graph.edges,
    );
    expect(validateHit?.line).toBe(5);
    expect(source.slice(validateHit!.start, validateHit!.end)).toBe('validate(id: String)');

    const saveHit = findEntityAtSourceOffset(
      source, 'coral', source.indexOf('save()') + 1, graph.nodes, graph.edges,
    );
    expect(saveHit?.line).toBe(6);
    expect(source.slice(saveHit!.start, saveHit!.end)).toBe('save()');

    const findHit = findEntityAtSourceOffset(
      source, 'coral', source.indexOf('private operation find'), graph.nodes, graph.edges,
    );
    expect(findHit?.line).toBe(7);
    expect(source.slice(findHit!.start, findHit!.end)).toBe('private operation find(id: String): Boolean');
  });
});
