import { describe, expect, it } from 'vitest';
import {
  CORAL_LANGUAGE_VERSION,
  editionAdmits0224,
  HEADER_MANIFEST_028,
  parseDocument028,
  print,
  printWithDiagnostics,
  transpileDotToCoral,
  transpileMermaidToCoral,
  transpilePlantUmlToCoral,
  transpileStructurizrToCoral,
  type HeaderRuntime028,
} from '../src/index.js';
import {
  deleteSourceOwnedLeafNode,
  editSourceOwnedNodeLabel,
  editSourceOwnedNodePositions,
  removeSourceOwnedNodeLabel,
  setSourceOwnedNodePosition,
  type PlanKernelEnv,
} from '../src/plan/index.js';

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

function minimalPlanEnv(): PlanKernelEnv {
  return {
    runtime: {
      parseDocument: (source) => read(source),
      projectSource: (sourceOrDoc) => {
        const doc = typeof sourceOrDoc === 'string' ? read(sourceOrDoc) : sourceOrDoc as ReturnType<typeof read>;
        const errs = [
          ...doc.header.diagnostics,
          ...doc.syntax.diagnostics.filter((d) => d.severity === 'error'),
        ];
        if (errs.length || !doc.header.header || !doc.graph) {
          return { diagnostics: errs.map((d) => ({ code: d.code, message: d.message })) };
        }
        const mapNode = (node: NonNullable<typeof doc.graph>['nodes'][number]): Record<string, unknown> => ({
          id: node.id,
          type: node.type,
          ...(doc.syntax.statements.some((s) => s.kind === 'node' && s.qualifiedId === node.id && s.label)
            ? { label: node.label } : {}),
          ...(node.position ? { position: node.position } : {}),
          ...(node.pinned ? { pinned: node.pinned } : {}),
          ...(node.children ? { children: node.children.map(mapNode) } : {}),
        });
        return {
          diagnostics: [],
          graph: {
            version: '4.0.0',
            id: doc.graph.id,
            profile: { ...doc.header.header.profile },
            catalog: { ...doc.header.header.catalog },
            conformanceLevel: doc.header.header.conformanceLevel,
            nodes: doc.graph.nodes.map(mapNode) as never,
            edges: doc.graph.edges.map((e) => ({
              id: e.id,
              first: { node: e.source },
              second: { node: e.target },
              direction: 'first-to-second' as const,
            })),
          },
        };
      },
      pinEdition029: (source) => ({ source }),
      printUserSymbolDefinition: () => '',
      printSourcePortLine: () => '',
    },
    validator: {
      resolveCapability: () => undefined,
      resolveNodePorts: () => new Map(),
      checkPorts: () => undefined,
      checkExportGate: () => undefined,
      isContainer: (node) => node.type === 'vpc' || node.type === 'subnet' || node.type === 'group',
    },
  };
}

describe('Edition 0.2.24 header manifest and predicate', () => {
  it('exposes CORAL_LANGUAGE_VERSION 1.5.0 and editionAdmits0224', () => {
    expect(CORAL_LANGUAGE_VERSION).toBe('1.5.0');
    expect(typeof editionAdmits0224).toBe('function');
    expect(editionAdmits0224('0.2.24')).toBe(true);
    expect(editionAdmits0224('0.2.25')).toBe(true);
    expect(editionAdmits0224('0.3.0')).toBe(true);
    expect(editionAdmits0224('1.0.0')).toBe(true);
    expect(editionAdmits0224('0.2.23')).toBe(false);
    expect(editionAdmits0224('0.2.21')).toBe(false);
    expect(editionAdmits0224('0.2.8')).toBe(false);
    expect(editionAdmits0224('not-a-version')).toBe(false);
  });

  it('reuses all 13 edition 0.2.21 catalogs and immutable digests verbatim and keeps unpinned on 0.2.8', () => {
    expect(HEADER_MANIFEST_028['0.2.24']).toBeDefined();
    expect(HEADER_MANIFEST_028['0.2.24']).toEqual(HEADER_MANIFEST_028['0.2.21']);
    expect(Object.isFrozen(HEADER_MANIFEST_028['0.2.24'])).toBe(true);
    expect(Object.keys(HEADER_MANIFEST_028['0.2.24']!)).toHaveLength(13);

    const pinned = read('@diagram flowchart\n@coralVersion "0.2.24"\nprocess\n');
    expect(pinned.header.diagnostics).toEqual([]);
    expect(pinned.header.header?.effectiveCoralVersion).toBe('0.2.24');

    const unpinned = read('@diagram flowchart\nstart terminal\n');
    expect(unpinned.header.diagnostics).toEqual([]);
    expect(unpinned.header.header?.effectiveCoralVersion).toBe('0.2.8');
  });
});

describe('Concise node shorthand in Edition 0.2.24', () => {
  it('accepts bare kind-as-id declarations with fields, labels, placement, position, pin, and bodies', () => {
    const src = `@diagram infrastructure
@coralVersion "0.2.24"
vpc [provider: "aws"] as "Prod VPC" label above @ (20, 40) pinned {
  subnet as "Public" {
    loadBalancer
    compute [style: "fill: #123456"]
  }
}
database
vpc.subnet.loadBalancer -> vpc.subnet.compute
vpc.subnet.compute -> database
`;
    const doc = read(src);
    expect(errorCodes(src)).toEqual([]);
    const vpc = doc.graph?.nodes.find((n) => n.id === 'vpc');
    expect(vpc).toMatchObject({
      id: 'vpc',
      type: 'vpc',
      label: 'Prod VPC',
      position: { x: 20, y: 40 },
      pinned: true,
      labelPlacement: { side: 'above' },
    });
    expect(vpc?.properties?.provider).toBe('aws');
    const subnet = vpc?.children?.[0];
    expect(subnet?.id).toBe('vpc.subnet');
    expect(subnet?.type).toBe('subnet');
    expect(subnet?.children?.map((n) => [n.id, n.type])).toEqual([
      ['vpc.subnet.loadBalancer', 'loadBalancer'],
      ['vpc.subnet.compute', 'compute'],
    ]);
    expect(doc.graph?.nodes.find((n) => n.id === 'database')?.type).toBe('database');
    const vpcStmt = doc.syntax.statements.find((s) => s.kind === 'node' && s.id.value === 'vpc');
    expect(vpcStmt?.kind === 'node' && (vpcStmt as { shorthandKind?: boolean }).shorthandKind).toBe(true);
  });

  it('keeps legacy node declarations rejected, sketch label nodes intact, and older editions gated', () => {
    expect(errorCodes('@diagram architecture\n@coralVersion "0.2.24"\nservice "API" as api\n'))
      .toContain('coral.syntax.legacy-node.unsupported');
    expect(errorCodes('@diagram architecture\n@coralVersion "0.2.24"\nservice as api\n'))
      .toContain('coral.syntax.legacy-node.unsupported');

    const serviceLabeled = read('@diagram architecture\n@coralVersion "0.2.24"\nservice as "API"\n');
    expect(serviceLabeled.syntax.diagnostics.filter((d) => d.severity === 'error')).toEqual([]);
    expect(serviceLabeled.graph?.nodes[0]).toMatchObject({ id: 'service', type: 'service', label: 'API' });

    const sketchLbl = read('@diagram sketch\n@coralVersion "0.2.24"\nmyLbl label\n');
    expect(sketchLbl.syntax.diagnostics.filter((d) => d.severity === 'error')).toEqual([]);
    expect(sketchLbl.graph?.nodes[0]).toMatchObject({ id: 'myLbl', type: 'label' });

    const sketchLblLabeled = read('@diagram sketch\n@coralVersion "0.2.24"\nmyLbl label as "Caption"\n');
    expect(sketchLblLabeled.syntax.diagnostics.filter((d) => d.severity === 'error')).toEqual([]);
    expect(sketchLblLabeled.graph?.nodes[0]).toMatchObject({ id: 'myLbl', type: 'label', label: 'Caption' });

    expect(errorCodes('@diagram infrastructure\n@coralVersion "0.2.24"\nvpc pinned\n'))
      .toContain('coral.node.pin.invalid');
    expect(errorCodes('@diagram infrastructure\n@coralVersion "0.2.24"\na.b\n'))
      .toContain('coral.syntax.node.kind-required');

    for (const edition of ['0.2.8', '0.2.14', '0.2.17', '0.2.21']) {
      expect(errorCodes(`@diagram flowchart\n@coralVersion "${edition}"\nprocess\n`))
        .toContain('coral.syntax.node.kind-required');
    }
  });

  it('supports shorthand nodes in @coral-viz/language/plan splices without corrupting spans', () => {
    const env = minimalPlanEnv();
    const base = '@diagram infrastructure\n@coralVersion "0.2.24"\nvpc {\n  subnet\n}\ndatabase\n';
    const labeled = editSourceOwnedNodeLabel(env, base, 'database', 'Primary DB');
    expect(labeled).toContain('database as "Primary DB"');
    const relabeled = editSourceOwnedNodeLabel(env, labeled, 'database', 'Analytics DB');
    expect(relabeled).toContain('database as "Analytics DB"');
    const positioned = setSourceOwnedNodePosition(env, relabeled, 'database', { x: 100, y: 200 }, { pinned: true });
    expect(positioned).toContain('database as "Analytics DB" @ (100, 200) pinned');
    const moved = editSourceOwnedNodePositions(env, positioned, ['database'], { x: 10, y: -20 });
    expect(moved).toContain('database as "Analytics DB" @ (110, 180) pinned');
    const unpinned = setSourceOwnedNodePosition(env, moved, 'database', { x: 110, y: 180 }, { pinned: false });
    expect(unpinned).toContain('database as "Analytics DB" @ (110, 180)\n');
    const unlabeled = removeSourceOwnedNodeLabel(env, unpinned, 'database');
    expect(unlabeled).toContain('database @ (110, 180)\n');
    const deleted = deleteSourceOwnedLeafNode(env, unlabeled, 'database');
    expect(deleted).toBe('@diagram infrastructure\n@coralVersion "0.2.24"\nvpc {\n  subnet\n}\n');
  });
});

describe('Inferred-ID collision avoidance in Edition 0.2.24', () => {
  it('assigns inferred edge-N alongside valid named edges and rejects duplicate or hyphenated explicit edge IDs', () => {
    // Note: `scan()` intentionally rejects hyphens in Coral identifiers, so
    // `edge-1` cannot be authored directly in Coral text syntax today; the
    // collision-avoidance loops in candidate028.ts and successorSourceProjection028.ts
    // are defensive AST/projection guards verified directly below and in render tests.
    const src = `@diagram flowchart
@coralVersion "0.2.24"
start terminal
step process
done terminal
start -> step
e1 = step -> done
`;
    const doc = read(src);
    expect(errorCodes(src)).toEqual([]);
    expect(doc.graph?.edges.map((e) => e.id)).toEqual(['edge-1', 'e1']);

    const dup = `@diagram flowchart
@coralVersion "0.2.24"
a process
b process
e1 = a -> b
e1 = b -> a
`;
    expect(errorCodes(dup)).toContain('coral.identity.edge.duplicate');

    const hyphenated = `@diagram flowchart
@coralVersion "0.2.24"
a process
b process
edge-1 = a -> b
`;
    expect(errorCodes(hyphenated)).toContain('coral.syntax.node.kind-required');

    // `candidate028` skips explicitly bound IDs via `reservedEdgeIds`/`nextEdgeId`;
    // sequence edges interleave inferred and named IDs cleanly without collision.
    const seqSrc = `@diagram uml-sequence
@coralVersion "0.2.24"
a participant
b participant
a -> b
m1 = b -> a
a -> b
`;
    const seqDoc = read(seqSrc);
    expect(errorCodes(seqSrc)).toEqual([]);
    expect(seqDoc.graph?.edges.map((e) => e.id)).toEqual(['edge-1', 'm1', 'edge-2']);
  });
});

describe('Edition 0.2.24 UML class member ergonomics', () => {
  it('accepts anonymous word-visibility, tight symbols, underscore hash names, and omitted visibility', () => {
    const src = `@diagram uml-class
@coralVersion "0.2.24"
Order class {
  attributes {
    public attribute code: String
    private attribute note
    protected attribute count: Int [readonly]
    package attribute flags: String[]
    +id: String
    -items: List<OrderItem> [readonly]
    #count2: Int
    #item_count: Int
    ~meta: String
    total: Decimal
    rawTag
    rawTag2 [derived]
    public: Boolean
    package: String
    private
  }
  operations {
    public operation submit(): Boolean
    private operation audit(msg: String)
    protected operation normalize(): String [abstract]
    package operation sync(): Void
    +getId(): String
    -reset()
    #compute_hash(): String
    ~helper()
    validate(): Boolean
    clear()
    public()
  }
}
`;
    const doc = read(src);
    expect(errorCodes(src)).toEqual([]);
    const cls = doc.graph?.nodes[0]?.classifier;
    const attrs = cls?.compartments.find((c) => c.kind === 'attributes');
    const ops = cls?.compartments.find((c) => c.kind === 'operations');
    expect(attrs && 'items' in attrs ? attrs.items.map((a) => [a.visibility, a.name, a.kind === 'attribute' ? a.type : undefined]) : []).toEqual([
      ['public', 'code', 'String'],
      ['private', 'note', undefined],
      ['protected', 'count', 'Int'],
      ['package', 'flags', 'String[]'],
      ['public', 'id', 'String'],
      ['private', 'items', 'List<OrderItem>'],
      ['protected', 'count2', 'Int'],
      ['protected', 'item_count', 'Int'],
      ['package', 'meta', 'String'],
      ['public', 'total', 'Decimal'],
      ['public', 'rawTag', undefined],
      ['public', 'rawTag2', undefined],
      ['public', 'public', 'Boolean'],
      ['public', 'package', 'String'],
      ['public', 'private', undefined],
    ]);
    expect(ops && 'items' in ops ? ops.items.map((o) => [o.visibility, o.name, o.kind === 'operation' ? o.returnType : undefined]) : []).toEqual([
      ['public', 'submit', 'Boolean'],
      ['private', 'audit', undefined],
      ['protected', 'normalize', 'String'],
      ['package', 'sync', 'Void'],
      ['public', 'getId', 'String'],
      ['private', 'reset', undefined],
      ['protected', 'compute_hash', 'String'],
      ['package', 'helper', undefined],
      ['public', 'validate', 'Boolean'],
      ['public', 'clear', undefined],
      ['public', 'public', undefined],
    ]);
  });

  it('rejects malformed UML members and preserves 0.2.21 gating', () => {
    const malformed = [
      ['missing colon in attribute', 'total Decimal', 'coral.uml.member.invalid'],
      ['word visibility missing attribute keyword', 'public foo: String', 'coral.uml.member.invalid'],
      ['named symbolic attribute', 'a1 = + foo: String', 'coral.uml.member.named-symbolic-unsupported'],
      ['named without visibility', 'a1 = foo: String', 'coral.uml.member.invalid'],
      ['hash non-identifier', '#123: Int', 'coral.uml.member.invalid'],
      ['named symbolic hash', 'a1 = #foo: String', 'coral.uml.member.named-symbolic-unsupported'],
    ] as const;
    for (const [label, line, expectedCode] of malformed) {
      const src = `@diagram uml-class\n@coralVersion "0.2.24"\nA class {\n  attributes {\n    ${line}\n  }\n}\n`;
      expect(errorCodes(src), label).toContain(expectedCode);
    }

    const colorStyled = read('@diagram uml-class\n@coralVersion "0.2.24"\nA class [style: #1A2B3C]\n');
    expect(errorCodes('@diagram uml-class\n@coralVersion "0.2.24"\nA class [style: #1A2B3C]\n')).toEqual([]);
    expect(colorStyled.graph?.nodes[0]?.properties?.coralStyle0214).toEqual({ strokeColor: '#1A2B3C' });

    const oldTight = '@diagram uml-class\n@coralVersion "0.2.21"\nA class {\n  attributes {\n    +id: String\n  }\n}\n';
    expect(errorCodes(oldTight)).toContain('coral.syntax.spacing.required');

    const oldHash = '@diagram uml-class\n@coralVersion "0.2.21"\nA class {\n  attributes {\n    #count: Int\n  }\n}\n';
    expect(errorCodes(oldHash)).toContain('coral.uml.member.invalid');

    const oldOmitted = '@diagram uml-class\n@coralVersion "0.2.21"\nA class {\n  attributes {\n    total: Decimal\n  }\n}\n';
    expect(errorCodes(oldOmitted)).toContain('coral.uml.member.invalid');

    const oldAnonWord = '@diagram uml-class\n@coralVersion "0.2.21"\nA class {\n  attributes {\n    public attribute total: Decimal\n  }\n}\n';
    expect(errorCodes(oldAnonWord)).toContain('coral.uml.member.invalid');

    const oldAnonOp = '@diagram uml-class\n@coralVersion "0.2.21"\nA class {\n  operations {\n    public operation reset()\n  }\n}\n';
    expect(errorCodes(oldAnonOp)).toContain('coral.uml.operation.invalid');
  });
});

describe('Unguarded fallback else in Edition 0.2.24 alt fragments', () => {
  it('accepts } else { in 0.2.24 and keeps guard errors and 0.2.21 gating', () => {
    const src = `@diagram uml-sequence
@coralVersion "0.2.24"
client participant
server participant
alt "cached" {
  client -> server as "hit"
} else "stale" {
  client -> server as "refresh"
} else {
  client -> server as "miss"
}
`;
    const doc = read(src);
    expect(errorCodes(src)).toEqual([]);
    const frag = doc.syntax.sequenceItems[0];
    expect(frag?.kind).toBe('fragment');
    if (frag?.kind === 'fragment') {
      expect(frag.operands.map((o) => o.guard?.value)).toEqual(['cached', 'stale', undefined]);
    }

    const emptyGuard = `@diagram uml-sequence\n@coralVersion "0.2.24"\na participant\nb participant\nalt "x" {\n  a -> b\n} else "" {\n  b -> a\n}\n`;
    expect(errorCodes(emptyGuard)).toContain('coral.sequence.fragment.guard');

    const badGuard = `@diagram uml-sequence\n@coralVersion "0.2.24"\na participant\nb participant\nalt "x" {\n  a -> b\n} else fallback {\n  b -> a\n}\n`;
    const badGuardDoc = read(badGuard);
    const badGuardDiag = badGuardDoc.syntax.diagnostics.find((d) => d.code === 'coral.sequence.fragment.else');
    expect(badGuardDiag?.message).toBe('An else operand needs an open alt block and an optional quoted guard');

    const oldElse = `@diagram uml-sequence\n@coralVersion "0.2.21"\na participant\nb participant\nalt "x" {\n  a -> b\n} else {\n  b -> a\n}\n`;
    const oldElseDoc = read(oldElse);
    const oldElseDiag = oldElseDoc.syntax.diagnostics.find((d) => d.code === 'coral.sequence.fragment.else');
    expect(oldElseDiag?.message).toBe('An else operand needs an open alt block and a quoted guard');
  });
});

describe('Canonical printer and transpilers for Edition 0.2.24', () => {
  it('emits concise node shorthand (keyword-guarded) and preserves referenced edge-N IDs in 0.2.24 while keeping 0.2.21 unchanged', () => {
    const src = `@diagram infrastructure
@coralVersion "0.2.24"
vpc {
  region region
  subnet
}
database
e1 = vpc -> database
vpc.subnet -> database
route edge e1 {
  w1 = waypoint at (50, 50)
}
`;
    const doc = read(src);
    expect(errorCodes(src)).toEqual([]);
    const printed24 = print(doc.graph!, { sourceEdition: '0.2.24' });
    expect(printed24).toContain('@coralVersion "0.2.24"');
    expect(printed24).toContain('\nvpc {');
    expect(printed24).toContain('\n  region region\n');
    expect(printed24).toContain('\n  subnet\n');
    expect(printed24).toContain('\ndatabase\n');
    expect(printed24).toContain('\ne1 = vpc -> database\n');
    expect(printed24).toContain('\nvpc.subnet -> database\n');
    expect(errorCodes(printed24)).toEqual([]);

    // Named routed edge round-trips cleanly in 0.2.24.
    const graphWithNamedRoute = structuredClone(doc.graph!);
    graphWithNamedRoute.edges[0]!.id = 'gwToDb';
    graphWithNamedRoute.edges[1]!.id = 'edge-1';
    const namedRoutedPrinted = print(graphWithNamedRoute, { sourceEdition: '0.2.24' });
    expect(namedRoutedPrinted).toContain('\ngwToDb = vpc -> database\n');
    expect(namedRoutedPrinted).toContain('\nvpc.subnet -> database\n');
    expect(namedRoutedPrinted).toContain('route edge gwToDb {');
    expect(errorCodes(namedRoutedPrinted)).toEqual([]);

    // Referenced non-bare edge-N IDs fail closed instead of emitting unparseable syntax.
    const graphWithRoutedInferred = structuredClone(doc.graph!);
    graphWithRoutedInferred.edges[0]!.id = 'edge-1';
    graphWithRoutedInferred.edges[1]!.id = 'edge-2';
    const refResult = printWithDiagnostics(graphWithRoutedInferred, { sourceEdition: '0.2.24' });
    expect(refResult.text).toBe('');
    expect(refResult.diagnostics.map((d) => d.code)).toContain('coral.print.edge.unsupported');
    expect(refResult.diagnostics[0]!.message).toContain('edge-1');

    // Out-of-order non-bare edge-N IDs also fail closed instead of emitting unparseable syntax.
    const graphOutOfOrder = structuredClone(doc.graph!);
    graphOutOfOrder.edges = [
      { ...graphOutOfOrder.edges[1]!, id: 'edge-2' },
      { ...graphOutOfOrder.edges[0]!, id: 'edge-1', routeIntent: undefined },
    ];
    const orderResult = printWithDiagnostics(graphOutOfOrder, { sourceEdition: '0.2.24' });
    expect(orderResult.text).toBe('');
    expect(orderResult.diagnostics.map((d) => d.code)).toContain('coral.print.edge.unsupported');
    expect(orderResult.diagnostics[0]!.message).toContain('edge-2');

    const printed21 = print(doc.graph!, { sourceEdition: '0.2.21' });
    expect(printed21).toContain('\nvpc vpc {');
    expect(printed21).toContain('\n  subnet subnet\n');
    expect(printed21).toContain('\ndatabase database\n');
  });

  it('transpiles Mermaid and external formats to 0.2.24, omitting unreferenced sequence message IDs and using safe node shorthand', () => {
    const seq = transpileMermaidToCoral(
      'sequenceDiagram\n  participant A\n  participant B\n  A->>B: ping\n  Note over A: check\n  B-->>A: pong\n',
      { targetEdition: '0.2.24' },
    );
    expect(seq.ok).toBe(true);
    expect(seq.targetEdition).toBe('0.2.24');
    expect(seq.coral).toContain('@coralVersion "0.2.24"');
    expect(seq.coral).not.toMatch(/^m\d+ = /m);
    expect(errorCodes(seq.coral!)).toEqual([]);

    const altMermaid = 'sequenceDiagram\n  participant A\n  participant B\n  alt ok\n    A->>B: yes\n  else\n    B-->>A: fallback\n  end\n';
    const alt24 = transpileMermaidToCoral(altMermaid, { targetEdition: '0.2.24' });
    expect(alt24.ok).toBe(true);
    expect(alt24.coral).toContain('} else {');
    expect(alt24.diagnostics.some((d) => d.code === 'mermaid.sequence.else-guard.defaulted')).toBe(false);
    expect(errorCodes(alt24.coral!)).toEqual([]);

    const alt21 = transpileMermaidToCoral(altMermaid, { targetEdition: '0.2.21' });
    expect(alt21.ok).toBe(true);
    expect(alt21.coral).toContain('} else "else" {');
    expect(alt21.diagnostics.some((d) => d.code === 'mermaid.sequence.else-guard.defaulted')).toBe(true);

    const state = transpileMermaidToCoral('stateDiagram-v2\n  [*] --> Active\n  Active --> [*]\n', {
      stateTargetEdition: '0.2.24',
    });
    expect(state.ok).toBe(true);
    expect(state.targetEdition).toBe('0.2.24');
    expect(state.coral).toContain('@coralVersion "0.2.24"');

    const dot = transpileDotToCoral('digraph G { database [shape=cylinder]; database -> service; }', {
      dotTargetNotation: 'architecture',
      targetEdition: '0.2.24',
    });
    expect(dot.ok).toBe(true);
    expect(dot.targetEdition).toBe('0.2.24');
    expect(dot.coral).toContain('\ndatabase as "database"\n');
    expect(dot.coral).toContain('\nservice as "service"\n');

    const puml = transpilePlantUmlToCoral('@startuml\nparticipant A\nparticipant B\nA -> B : hi\n@enduml', {
      targetEdition: '0.2.24',
    });
    expect(puml.ok).toBe(true);
    expect(puml.targetEdition).toBe('0.2.24');
    expect(puml.coral).not.toMatch(/^m\d+ = /m);

    const stz = transpileStructurizrToCoral('workspace {\n  model {\n    u = person "User"\n  }\n}', {
      targetEdition: '0.2.24',
    });
    expect(stz.ok).toBe(true);
    expect(stz.targetEdition).toBe('0.2.24');
  });
});
