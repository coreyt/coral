import { describe, expect, it } from 'vitest';
import {
  HEADER_MANIFEST_028,
  parseDocument028,
  print,
  repairCoralDsl,
  transpileMermaidToCoral,
  type HeaderRuntime028,
} from '../src/index.js';
import { parse as parseInterchange } from '../src/parser/index.js';

function runtime(): HeaderRuntime028 {
  const trustedDigests: Record<string, string> = {};
  for (const edition of Object.values(HEADER_MANIFEST_028)) {
    for (const entry of Object.values(edition)) {
      for (const catalog of entry.catalogs) {
        trustedDigests[`${catalog.id}@${catalog.version}`] = catalog.digest;
      }
    }
  }
  return { manifest: HEADER_MANIFEST_028, currentVersion: '0.2.8', trustedDigests };
}

const RT = runtime();
const read = (source: string) => parseDocument028(source, RT);
const errorCodes = (source: string) => {
  const doc = read(source);
  return [
    ...doc.header.diagnostics.map((d) => d.code),
    ...doc.syntax.diagnostics.filter((d) => d.severity === 'error').map((d) => d.code),
  ];
};

describe('Edition 0.2.21 header manifest', () => {
  it('registers edition 0.2.21 with upgraded 1.2.0 uml-state while keeping 0.2.17 frozen', () => {
    expect(HEADER_MANIFEST_028['0.2.21']).toBeDefined();
    expect(HEADER_MANIFEST_028['0.2.17']?.['uml-state']?.catalogs[0]?.version).toBe('1.1.0');
    expect(HEADER_MANIFEST_028['0.2.21']?.['uml-state']?.catalogs[0]?.version).toBe('1.2.0');
    expect(read('@diagram flowchart\n@coralVersion "0.2.21"\na task\n').header.diagnostics).toEqual([]);
  });
});

describe('Item 1: infrastructure provider "k8s"', () => {
  it('accepts exact lowercase k8s in 0.2.21 and rejects in 0.2.14/0.2.17', () => {
    const src21 = '@diagram infrastructure\n@coralVersion "0.2.21"\neks cluster [provider: "k8s"] as "EKS"\n';
    const doc = read(src21);
    expect(errorCodes(src21)).toEqual([]);
    expect(doc.graph?.nodes[0]?.properties?.provider).toBe('k8s');

    for (const edition of ['0.2.14', '0.2.17']) {
      const oldSrc = `@diagram infrastructure\n@coralVersion "${edition}"\neks cluster [provider: "k8s"] as "EKS"\n`;
      expect(errorCodes(oldSrc)).toContain('coral.infrastructure.provider.unknown');
    }

    for (const bad of ['K8s', 'kubernetes', 'aws-eks']) {
      const badSrc = `@diagram infrastructure\n@coralVersion "0.2.21"\neks cluster [provider: "${bad}"]\n`;
      expect(errorCodes(badSrc)).toContain('coral.infrastructure.provider.unknown');
    }
  });
});

describe('Item 2: UML enum literals, generics, arrays, optionals, modifiers, and note', () => {
  it('accepts enum literals, bracket classifier modifiers, generic/array/optional types, and member modifiers in 0.2.21', () => {
    const src = `@diagram uml-class
@coralVersion "0.2.21"
Status enum {
  literals {
    OPEN
    CLOSED = "closed"
  }
}
EmptyStatus enum {
  literals {}
}
Entity class [abstract, static] {
  attributes {
    - items: List<OrderItem> [static, readonly]
    + tags: String[] [derived]
    + rawTag
  }
  operations {
    + snapshot(keys: String[], raw): Map<String, List<Object>> [abstract]
  }
}
n1 note as "Immutable status values"
n1 -> Status [annotation]
`;
    const doc = read(src);
    expect(errorCodes(src)).toEqual([]);
    const status = doc.graph?.nodes.find((n) => n.id === 'Status');
    expect(status?.classifier?.kind).toBe('enum');
    expect(status?.classifier?.compartments[1]).toMatchObject({
      kind: 'literals',
      items: [
        { kind: 'literal', name: 'OPEN' },
        { kind: 'literal', name: 'CLOSED', value: 'closed' },
      ],
    });
    const entity = doc.graph?.nodes.find((n) => n.id === 'Entity');
    expect(entity?.classifier?.modifiers).toEqual(['abstract', 'static']);
    const attrs = entity?.classifier?.compartments.find((c) => c.kind === 'attributes');
    expect(attrs && 'items' in attrs ? attrs.items : []).toMatchObject([
      { name: 'items', type: 'List<OrderItem>', modifiers: ['static', 'readonly'] },
      { name: 'tags', type: 'String[]', modifiers: ['derived'] },
      { name: 'rawTag' },
    ]);
    const ops = entity?.classifier?.compartments.find((c) => c.kind === 'operations');
    expect(ops && 'items' in ops ? ops.items[0] : undefined).toMatchObject({
      name: 'snapshot',
      parameters: [{ name: 'keys', type: 'String[]' }, { name: 'raw' }],
      returnType: 'Map<String, List<Object>>',
      modifiers: ['abstract'],
    });
    const note = doc.graph?.nodes.find((n) => n.id === 'n1');
    expect(note?.type).toBe('note');
    expect(note?.classifier).toBeUndefined();
  });

  it('keeps older editions rejecting 0.2.21 UML additions', () => {
    expect(errorCodes('@diagram uml-class\n@coralVersion "0.2.17"\nStatus enum {\n  literals {\n    OPEN\n  }\n}\n'))
      .toContain('coral.syntax.node.body.invalid');
    expect(errorCodes('@diagram uml-class\n@coralVersion "0.2.17"\nE class {\n  attributes {\n    + x: List<String>\n  }\n}\n'))
      .toContain('coral.syntax.token.invalid');
    expect(errorCodes('@diagram uml-class\n@coralVersion "0.2.17"\nE class [abstract]\n'))
      .toContain('coral.syntax.node.field.invalid');
    expect(errorCodes('@diagram uml-class\n@coralVersion "0.2.17"\nE class {\n  attributes {\n    + raw\n  }\n}\n'))
      .toContain('coral.uml.member.invalid');
  });

  it('reports located diagnostics for invalid UML modifiers, enum compartments, generics, and literals', () => {
    expect(errorCodes('@diagram uml-class\n@coralVersion "0.2.21"\nE class [readonly]\n'))
      .toContain('coral.uml.modifier.invalid');
    expect(errorCodes('@diagram uml-class\n@coralVersion "0.2.21"\nE class [abstract, abstract]\n'))
      .toContain('coral.uml.modifier.duplicate');
    expect(errorCodes('@diagram flowchart\n@coralVersion "0.2.21"\nE class [abstract]\n'))
      .toContain('coral.uml.modifier.invalid');
    expect(errorCodes('@diagram uml-class\n@coralVersion "0.2.21"\nStatus enum {\n  attributes {\n    + x: Int\n  }\n}\n'))
      .toContain('coral.uml.enum.attributes-disallowed');
    expect(errorCodes('@diagram uml-class\n@coralVersion "0.2.21"\nStatus enum {\n  literals {\n    OPEN = 1\n  }\n}\n'))
      .toContain('coral.uml.literal.value-quoted-required');
    expect(errorCodes('@diagram uml-class\n@coralVersion "0.2.21"\nStatus enum {\n  literals {\n    OPEN\n    OPEN\n  }\n}\n'))
      .toContain('coral.uml.literal.duplicate');
    expect(errorCodes('@diagram uml-class\n@coralVersion "0.2.21"\nE class {\n  attributes {\n    + x: List<>\n  }\n}\n'))
      .toContain('coral.uml.type.invalid');
    expect(errorCodes('@diagram uml-class\n@coralVersion "0.2.21"\nE class {\n  attributes {\n    + x: String []\n  }\n}\n'))
      .toContain('coral.uml.modifier.empty');
    expect(errorCodes('@diagram uml-class\n@coralVersion "0.2.21"\nE class {\n  attributes {\n    + x: String [final]\n  }\n}\n'))
      .toContain('coral.uml.modifier.unknown');
    expect(errorCodes('@diagram uml-class\n@coralVersion "0.2.21"\nE class {\n  attributes {\n    + x: String [static, static]\n  }\n}\n'))
      .toContain('coral.uml.modifier.duplicate');
  });
});

describe('Item 3: uml-state behaviors, orthogonal regions, and pseudostates', () => {
  it('accepts behaviors, named/anonymous orthogonal regions, node named region, and 5 pseudostates in 0.2.21', () => {
    const src = `@diagram uml-state
@coralVersion "0.2.21"
Active state as "Active" {
  behaviors {
    entry "startTimer()"
    do "pollQueue()"
    exit "stopTimer()"
  }
}
Super composite as "Processing" {
  behaviors {
    entry "boot()"
  }
  h history
  hs deepHistory
  ep entryPoint
  xp exitPoint
  term terminate
  r1 = region "Network" {
    Connected state as "Connected"
  }
  region {
    Flushing state as "Flushing"
  }
}
region state as "US-East"
`;
    const doc = read(src);
    expect(errorCodes(src)).toEqual([]);
    const active = doc.graph?.nodes.find((n) => n.id === 'Active');
    expect(active?.properties?.stateBehaviors0221).toEqual([
      { kind: 'entry', text: 'startTimer()' },
      { kind: 'do', text: 'pollQueue()' },
      { kind: 'exit', text: 'stopTimer()' },
    ]);
    const superNode = doc.graph?.nodes.find((n) => n.id === 'Super');
    expect(superNode?.children?.map((c) => c.type)).toEqual([
      'history', 'deepHistory', 'entryPoint', 'exitPoint', 'terminate', 'region', 'region',
    ]);
    expect(doc.graph?.nodes.find((n) => n.id === 'region')?.type).toBe('state');
  });

  it('rejects behaviors and region blocks in 0.2.17 and invalid scopes/text in 0.2.21', () => {
    expect(errorCodes('@diagram uml-state\n@coralVersion "0.2.17"\nActive state {\n  behaviors {\n    entry "x"\n  }\n}\n'))
      .toContain('coral.syntax.node.body.invalid');
    expect(errorCodes('@diagram uml-state\n@coralVersion "0.2.21"\nbehaviors {\n  entry "x"\n}\n'))
      .toContain('coral.state.behaviors.scope');
    expect(errorCodes('@diagram uml-state\n@coralVersion "0.2.21"\nActive state {\n  behaviors {\n    entry "   "\n  }\n}\n'))
      .toContain('coral.state.behavior.text-empty');
    expect(errorCodes('@diagram uml-state\n@coralVersion "0.2.21"\nActive state {\n  behaviors {\n    on "x"\n  }\n}\n'))
      .toContain('coral.state.behavior.invalid');
    expect(errorCodes('@diagram uml-state\n@coralVersion "0.2.21"\nActive state {\n  behaviors {}\n  behaviors {}\n}\n'))
      .toContain('coral.state.behaviors.duplicate');
    expect(errorCodes('@diagram uml-state\n@coralVersion "0.2.21"\nregion {\n  A state\n}\n'))
      .toContain('coral.state.region.scope');
    expect(errorCodes('@diagram uml-state\n@coralVersion "0.2.21"\nS composite {\n  a.b = region {\n    A state\n  }\n}\n'))
      .toContain('coral.state.region.id-qualified');
    expect(errorCodes('@diagram uml-state\n@coralVersion "0.2.21"\nS composite {\n  region {\n    behaviors {\n      entry "x"\n    }\n  }\n}\n'))
      .toContain('coral.state.behaviors.scope');
  });
});

describe('Item 4: uml-sequence lost/found wildcard messages', () => {
  it('accepts inferred and explicit lost/found messages in 0.2.21 and withholds GraphIR 3 graph', () => {
    const src = `@diagram uml-sequence
@coralVersion "0.2.21"
client participant as "Client"
m1 = client -> * as "dropped"
m2 = * -> client as "external event"
m3 = client -> * [lost]
m4 = * -> client [found]
`;
    const doc = read(src);
    expect(errorCodes(src)).toEqual([]);
    expect(doc.graph).toBeUndefined();
    expect(doc.syntax.sequenceItems).toHaveLength(4);
  });

  it('keeps 0.2.17 rejecting * and enforces all Simplification #2 rules in 0.2.21', () => {
    expect(errorCodes('@diagram uml-sequence\n@coralVersion "0.2.17"\nc participant\nc -> *\n'))
      .toContain('coral.syntax.token.invalid');
    expect(errorCodes('@diagram flowchart\n@coralVersion "0.2.21"\na task\na -> *\n'))
      .toContain('coral.sequence.missing-end.profile-required');
    expect(errorCodes('@diagram uml-sequence\n@coralVersion "0.2.21"\nc participant\n* -> *\n'))
      .toContain('coral.sequence.missing-end.both-wildcards');
    expect(errorCodes('@diagram uml-sequence\n@coralVersion "0.2.21"\nc participant\n*:p -> c\n'))
      .toContain('coral.sequence.missing-end.port-disallowed');
    expect(errorCodes('@diagram uml-sequence\n@coralVersion "0.2.21"\nc participant\nc:p -> *\n'))
      .toContain('coral.sequence.missing-end.port-disallowed');
    expect(errorCodes('@diagram uml-sequence\n@coralVersion "0.2.21"\nc participant\nc <- *\n'))
      .toContain('coral.sequence.missing-end.operator-invalid');
    expect(errorCodes('@diagram uml-sequence\n@coralVersion "0.2.21"\nc participant\nc -.-> *\n'))
      .toContain('coral.sequence.missing-end.operator-invalid');
    expect(errorCodes('@diagram uml-sequence\n@coralVersion "0.2.21"\nc participant\nc -> * [found]\n'))
      .toContain('coral.sequence.missing-end.kind-mismatch');
    expect(errorCodes('@diagram uml-sequence\n@coralVersion "0.2.21"\nc participant\n* -> c [lost]\n'))
      .toContain('coral.sequence.missing-end.kind-mismatch');
    expect(errorCodes('@diagram uml-sequence\n@coralVersion "0.2.21"\nc participant\nc -> * as "   "\n'))
      .toContain('coral.sequence.missing-end.label-empty');
    expect(errorCodes('@diagram uml-sequence\n@coralVersion "0.2.21"\na participant\nb participant\na -> b [lost]\n'))
      .toContain('coral.sequence.missing-end.wildcard-required');
  });
});

describe('Item 5: ERD column comments', () => {
  it('accepts column comments in 0.2.21, preserves as as name/type, and rejects in 0.2.14/0.2.17', () => {
    const src = `@diagram erd
@coralVersion "0.2.21"
orders entity {
  columns {
    id uuid [pk] as "Immutable surrogate key"
    note varchar(max) as "Free text"
    as text
  }
}
`;
    const doc = read(src);
    expect(errorCodes(src)).toEqual([]);
    expect(doc.graph?.nodes[0]?.properties?.erdColumns0214).toEqual([
      { name: 'id', type: 'uuid', flags: ['pk'], comment: 'Immutable surrogate key' },
      { name: 'note', type: 'varchar(max)', flags: [], comment: 'Free text' },
      { name: 'as', type: 'text', flags: [] },
    ]);

    for (const edition of ['0.2.14', '0.2.17']) {
      const oldSrc = `@diagram erd\n@coralVersion "${edition}"\norders entity {\n  columns {\n    id uuid [pk] as "PK"\n  }\n}\n`;
      expect(errorCodes(oldSrc)).toContain('coral.syntax.statement.trailing');
    }
    expect(errorCodes('@diagram erd\n@coralVersion "0.2.21"\norders entity {\n  columns {\n    id uuid [pk] as unquoted\n  }\n}\n'))
      .toContain('coral.syntax.label.quoted-required');
  });
});

describe('AC-40.3: Graph-Interchange bare :port shorthand, opt-in printer, and saved-source repair', () => {
  it('parses bare :port shorthand across whitespace, quoted IDs, and compact ends', () => {
    const parsed = parseInterchange(`@graph {"id":"g"}
service "API" as api
database "DB" as db
service "API 1" as "api:1"
service "DB 2" as "db:2"
api:out -> db:access
api:out->db:access as e2
"api:1" -> "db:2" as e3
"api:1":out -> "db:2":access as e4
api:out(1..* "role") -> db:access as e5
`);
    expect(parsed.errors).toEqual([]);
    expect(parsed.graph?.edges.map((e) => ({
      source: e.source, target: e.target, sourcePort: e.sourcePort, targetPort: e.targetPort,
    }))).toEqual([
      { source: 'api', target: 'db', sourcePort: 'out', targetPort: 'access' },
      { source: 'api', target: 'db', sourcePort: 'out', targetPort: 'access' },
      { source: 'api:1', target: 'db:2', sourcePort: undefined, targetPort: undefined },
      { source: 'api:1', target: 'db:2', sourcePort: 'out', targetPort: 'access' },
      { source: 'api', target: 'db', sourcePort: 'out', targetPort: 'access' },
    ]);
  });

  it('rejects non-bare/empty :port shorthand and :port + data conflicts', () => {
    const badQuoted = parseInterchange('@graph {"id":"g"}\nservice "API" as api\nservice "DB" as db\napi:"out:1" -> db\n');
    expect(badQuoted.diagnostics.map((d) => d.code)).toContain('coral.edge.port.invalid');
    const badEmpty = parseInterchange('@graph {"id":"g"}\nservice "API" as api\nservice "DB" as db\napi: -> db\n');
    expect(badEmpty.diagnostics.map((d) => d.code)).toContain('coral.edge.port.invalid');
    const conflict = parseInterchange('@graph {"id":"g"}\nservice "API" as api\nservice "DB" as db\napi:p1 -> db data {"sourcePort":"p2"}\n');
    expect(conflict.diagnostics.map((d) => d.code)).toContain('coral.edge.port.conflict');
  });

  it('prints canonical data {"sourcePort":...} by default and bare :port when portShorthand is true', () => {
    const parsed = parseInterchange('@graph {"id":"g"}\nservice "API" as api\ndatabase "DB" as db\napi:out -> db:access\napi -> db as e2 data {"sourcePort":"out:1"}\n');
    expect(parsed.errors).toEqual([]);
    const defaultText = print(parsed.graph!);
    expect(defaultText).toContain('data {"sourcePort":"out","targetPort":"access"}');
    const shortText = print(parsed.graph!, { portShorthand: true });
    expect(shortText).toContain('api:out -> db:access');
    expect(shortText).toContain('data {"sourcePort":"out:1"}');
  });

  it('round-trips opt-in print(graph, { sourceEdition: "0.2.21" }) cleanly', () => {
    const src = `@diagram uml-class
@coralVersion "0.2.21"
Status enum {
  literals {
    OPEN
    CLOSED = "closed"
  }
}
Order class [abstract] {
  attributes {
    - items: List<String> [readonly]
    + note
  }
  operations {
    + count(keys: String[]): Int [static]
  }
}
Order -> Status [annotation] as "has"
`;
    const doc = read(src);
    expect(errorCodes(src)).toEqual([]);
    const printed = print(doc.graph!, { sourceEdition: '0.2.21' });
    expect(printed).toContain('@coralVersion "0.2.21"');
    const reparsed = read(printed);
    expect(errorCodes(printed)).toEqual([]);
    expect(reparsed.graph?.nodes.map((n) => n.id)).toEqual(['Status', 'Order']);
  });

  it('repairs broken saved @diagram sources and keeps valid saved sources byte-identical', () => {
    const valid = '@diagram architecture\n@coralVersion "0.2.21"\napi service as "API"\n';
    expect(repairCoralDsl(valid)).toEqual({ fixed: valid, appliedFixes: [], unresolved: [] });

    const safeCases: Array<[string, string]> = [
      ['trailing comma', '@diagram architecture\n@coralVersion "0.2.14"\napi service [technology: "Node",]\n'],
      ['missing comma', '@diagram architecture\n@coralVersion "0.2.14"\napi service [technology: "Node" description: "API"]\n'],
      ['equals in bracket', '@diagram architecture\n@coralVersion "0.2.14"\napi service [technology = "Node"]\n'],
      ['hyphenated relation', '@diagram aiml\n@coralVersion "0.2.14"\na agent\nb model\na -> b [data-flow]\n'],
      ['nbsp spacing', '@diagram architecture\n@coralVersion "0.2.14"\napi\u00a0service as "API"\n'],
    ];
    for (const [name, broken] of safeCases) {
      const result = repairCoralDsl(broken);
      expect(result.appliedFixes.length, name).toBeGreaterThan(0);
      expect(result.unresolved, name).toEqual([]);
      expect(errorCodes(result.fixed), name).toEqual([]);
    }

    const ambiguousCases: Array<[string, string]> = [
      ['unclosed string', '@diagram architecture\n@coralVersion "0.2.14"\napi service as "API\n'],
      ['unclosed bracket', '@diagram architecture\n@coralVersion "0.2.14"\napi service [technology: "Node" as "API"\n'],
      ['unclosed brace', '@diagram architecture\n@coralVersion "0.2.14"\ng group {\n  api service\n'],
      ['smart quotes', '@diagram architecture\n@coralVersion "0.2.14"\napi service as \u201CAPI\u201D\n'],
    ];
    for (const [name, broken] of ambiguousCases) {
      const result = repairCoralDsl(broken);
      expect(result.fixed, name).toBe(broken);
      expect(result.appliedFixes, name).toEqual([]);
      expect(result.unresolved.length, name).toBeGreaterThan(0);
    }
  });
});

describe('AC-40.4: Mermaid transpiler Edition 0.2.21 lossless target', () => {
  it('transpiles class diagrams with enum literals, abstract, modifiers, nested generics/arrays, untyped members, and notes in strict mode', () => {
    const src = [
      'classDiagram',
      '  class Status {',
      '    <<enumeration>>',
      '    OPEN',
      '    CLOSED = "closed"',
      '  }',
      '  class Base {',
      '    <<abstract>>',
      '    +List~Item~ items$',
      '    +Map~String, List~Object~~ index',
      '    +String[] tags',
      '    +rawField',
      '    +run(raw)*',
      '  }',
      '  note for Base "Core base type"',
    ].join('\n');
    const result = transpileMermaidToCoral(src, { targetEdition: '0.2.21', mode: 'strict' });
    expect(result.diagnostics, JSON.stringify(result.diagnostics)).toEqual([]);
    expect(result.ok).toBe(true);
    expect(result.targetEdition).toBe('0.2.21');
    expect(result.lossSummary.lossy).toBe(false);
    expect(result.coral).toContain('@coralVersion "0.2.21"');
    expect(result.coral).toContain('literals {');
    expect(result.coral).toContain('CLOSED = "closed"');
    expect(result.coral).toContain('[abstract]');
    expect(result.coral).toContain('List<Item> [static]');
    expect(result.coral).toContain('Map<String, List<Object>>');
    expect(result.coral).toContain('String[]');
    expect(result.coral).toContain('+ rawField\n');
    expect(result.coral).toContain('+ run(raw) [abstract]');
    expect(result.coral).toContain('note_1 note as "Core base type"');
    expect(result.coral).toContain('note_1 -> Base [annotation]');
  });

  it('transpiles ER diagrams with column comments and varchar(max) in strict mode', () => {
    const src = [
      'erDiagram',
      '  USER {',
      '    varchar(max) bio "Primary bio"',
      '    string email "Primary address"',
      '  }',
    ].join('\n');
    const result = transpileMermaidToCoral(src, { targetEdition: '0.2.21', mode: 'strict' });
    expect(result.diagnostics, JSON.stringify(result.diagnostics)).toEqual([]);
    expect(result.ok).toBe(true);
    expect(result.targetEdition).toBe('0.2.21');
    expect(result.lossSummary.lossy).toBe(false);
    expect(result.coral).toContain('@coralVersion "0.2.21"');
    expect(result.coral).toContain('bio varchar(max) as "Primary bio"');
    expect(result.coral).toContain('email string as "Primary address"');
  });

  it('transpiles state diagrams with entry/do/exit behaviors, orthogonal regions, and 5 new pseudostates in strict mode', () => {
    const src = [
      'stateDiagram-v2',
      '  state h <<history>>',
      '  state hs <<deepHistory>>',
      '  state ep <<entryPoint>>',
      '  state xp <<exitPoint>>',
      '  state term <<terminate>>',
      '  Active : entry / startTimer()',
      '  Active : do / pollQueue()',
      '  Active : exit / stopTimer()',
      '  state Parallel {',
      '    [*] --> A',
      '    --',
      '    [*] --> B',
      '  }',
      '  ep --> Active',
      '  Active --> h',
      '  h --> hs',
      '  Parallel --> xp',
      '  xp --> term',
    ].join('\n');
    const result = transpileMermaidToCoral(src, { targetEdition: '0.2.21', mode: 'strict' });
    expect(result.diagnostics, JSON.stringify(result.diagnostics)).toEqual([]);
    expect(result.ok).toBe(true);
    expect(result.targetEdition).toBe('0.2.21');
    expect(result.lossSummary.lossy).toBe(false);
    expect(result.coral).toContain('@coralVersion "0.2.21"');
    expect(result.coral).toContain('behaviors {');
    expect(result.coral).toContain('entry "startTimer()"');
    expect(result.coral).toContain('do "pollQueue()"');
    expect(result.coral).toContain('exit "stopTimer()"');
    expect(result.coral).toContain('region_1 = region {');
    expect(result.coral).toContain('region_2 = region {');
    expect(result.coral).toContain('h history');
    expect(result.coral).toContain('hs deepHistory');
    expect(result.coral).toContain('ep entryPoint');
    expect(result.coral).toContain('xp exitPoint');
    expect(result.coral).toContain('term terminate');
  });
});
