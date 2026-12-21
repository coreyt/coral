import { describe, it, expect } from 'vitest';
import { HEADER_MANIFEST_028 } from '@coral-viz/language';
import { handleExplain, explainTool } from '../src/tools/explain.js';

/** coral_explain - R-030 coverage. */

const textOf = (r: Awaited<ReturnType<typeof handleExplain>>) =>
  (r.content[0] as { text: string }).text;

const DSL = `@diagram architecture
api_gateway service as "API Gateway"
auth_service service as "Auth Service"
users database as "Users"
stripe external_api as "Stripe"

api_gateway -> auth_service [calls]
auth_service -> users [reads]
api_gateway -> stripe [charges]`;

describe('coral_explain', () => {
  it('declares its schema', () => {
    expect(explainTool.name).toBe('coral_explain');
    expect(explainTool.inputSchema.properties.content).toBeDefined();
    expect(explainTool.inputSchema.properties.level).toBeDefined();
  });

  it('explains a Coral diagram', async () => {
    const r = await handleExplain({ content: DSL });

    expect(r.isError).toBeFalsy();
    const text = textOf(r);
    expect(text).toContain('API Gateway');
    expect(text.length).toBeGreaterThan(50);
  });

  it('explains Graph-IR JSON', async () => {
    const r = await handleExplain({
      content: JSON.stringify({
        version: '3.0.0',
        id: 'g',
        nodes: [{ id: 'a', type: 'service', label: 'Alpha' }],
        edges: [],
      }),
    });

    expect(textOf(r)).toContain('Alpha');
  });

  it.each([['brief'], ['standard'], ['detailed']])('supports the %s level', async (level) => {
    const r = await handleExplain({ content: DSL, level });

    expect(r.isError).toBeFalsy();
    expect(textOf(r).length).toBeGreaterThan(20);
  });

  it('says more at the detailed level than the brief one', async () => {
    const brief = textOf(await handleExplain({ content: DSL, level: 'brief' }));
    const detailed = textOf(await handleExplain({ content: DSL, level: 'detailed' }));

    expect(detailed.length).toBeGreaterThan(brief.length);
  });

  it('narrows to a focus node when asked', async () => {
    const r = await handleExplain({ content: DSL, focus: 'auth_service' });

    expect(textOf(r)).toContain('Auth Service');
  });

  it('describes the connections it found', async () => {
    const text = textOf(await handleExplain({ content: DSL, level: 'detailed' }));

    expect(text).toMatch(/Auth Service/);
    expect(text).toMatch(/Users|Stripe/);
  });

  it('attributes authored relationship ends to the written endpoints', async () => {
    const source = '@diagram architecture\nwhole service\npart service\n' +
      'link = whole -> part [firstEnd: filledDiamond, secondEnd: arrow]\n';
    const standard = await handleExplain({ content: source, level: 'standard' });
    expect(standard.isError, JSON.stringify(standard)).toBeFalsy();
    expect(textOf(standard)).toContain('first end at whole: filledDiamond');
    expect(textOf(standard)).toContain('second end at part: arrow');
    const focused = await handleExplain({ content: source, focus: 'whole' });
    expect(textOf(focused)).toContain('first end at whole: filledDiamond');
  });

  it('handles a diagram with no edges', async () => {
    const r = await handleExplain({ content: '@diagram architecture\nsolo service as "Solo"' });

    expect(r.isError).toBeFalsy();
    expect(textOf(r)).toContain('Solo');
  });

  it('does not invent structure from content it cannot parse', async () => {
    const r = await handleExplain({ content: '!!! not a diagram !!!' });
    expect(r.isError).toBe(true);
    expect(JSON.stringify(r.structuredContent?.diagnostics))
      .toContain('header.diagram.required');
    expect(JSON.stringify(r.structuredContent?.diagnostics))
      .toContain('coral.syntax.token.invalid');
  });

  it('rejects arguments that do not match the schema', async () => {
    await expect(handleExplain({ level: 'brief' })).rejects.toThrow();
  });
});

describe('coral_explain: focused observations', () => {
  const HUB = `@diagram architecture
hub service as "Hub"
a service as "A"
b service as "B"
c service as "C"
d service as "D"
e service as "E"
f service as "F"

a -> hub [calls]
b -> hub [calls]
c -> hub [calls]
hub -> d [calls]
hub -> e [calls]
hub -> f [calls]`;

  it('flags a node with high incoming traffic and high coupling', async () => {
    const text = textOf(await handleExplain({ content: HUB, focus: 'hub' }));

    expect(text).toMatch(/bottleneck/i);
    expect(text).toMatch(/coupling/i);
  });

  it('flags an entry point, which only has outgoing connections', async () => {
    const text = textOf(await handleExplain({ content: HUB, focus: 'a' }));

    expect(text).toMatch(/entry point/i);
    expect(text).toMatch(/no incoming/i);
  });

  it('flags a terminal node, which only has incoming connections', async () => {
    const text = textOf(await handleExplain({ content: HUB, focus: 'd' }));

    expect(text).toMatch(/terminal node|data sink/i);
    expect(text).toMatch(/no outgoing/i);
  });

  it('describes an isolated node as having neither', async () => {
    const text = textOf(
      await handleExplain({ content: '@diagram architecture\nalone service as "Alone"\nother service as "Other"\n\nother -> other', focus: 'alone' })
    );

    expect(text).toMatch(/no incoming/i);
    expect(text).toMatch(/no outgoing/i);
  });

  it('reports a focus that names no node', async () => {
    const r = await handleExplain({ content: '@diagram architecture\na service as "A"', focus: 'nope' });

    expect(typeof textOf(r)).toBe('string');
  });
});

describe('coral_explain: Slice 70 notation, hierarchy, and 0.2.14-0.2.21 coverage', () => {
  it('makes detailed strictly richer than standard and brief', async () => {
    const brief = textOf(await handleExplain({ content: DSL, level: 'brief' }));
    const standard = textOf(await handleExplain({ content: DSL, level: 'standard' }));
    const detailed = textOf(await handleExplain({ content: DSL, level: 'detailed' }));

    expect(standard.length).toBeGreaterThan(brief.length);
    expect(detailed.length).toBeGreaterThan(standard.length);
    expect(detailed).toContain('## Structural Details');
  });

  it('explains nested infrastructure VPCs with provider "k8s" and technology', async () => {
    const source = [
      '@diagram infrastructure',
      '@coralVersion "0.2.21"',
      'vpc vpc [provider: "k8s", technology: "EKS"] as "Prod Cluster" {',
      '  api container [provider: "k8s", technology: "Deployment"] as "Orders API"',
      '  db database [provider: "aws", technology: "Aurora"] as "Orders DB"',
      '}',
      'vpc.api -> vpc.db [technology: "SQL"] as "query"',
    ].join('\n');
    const r = await handleExplain({ content: source, level: 'detailed' });
    expect(r.isError).toBeFalsy();
    const text = textOf(r);
    expect(text).toContain('# Infrastructure Overview');
    expect(text).toContain('## Hierarchy');
    expect(text).toContain('Prod Cluster');
    expect(text).toContain('Orders API');
    expect(text).toContain('k8s');
    expect(text).toContain('EKS');
    expect(text).toContain('Deployment');
    expect(text).toContain('SQL');
  });

  it('explains ERD columns and column comments without mislabeling architecture patterns', async () => {
    const source = [
      '@diagram erd',
      '@coralVersion "0.2.21"',
      'users entity as "Users" {',
      '  columns {',
      '    id uuid [pk] as "Primary identifier"',
      '    email varchar(255) [uk]',
      '  }',
      '}',
      'orders entity as "Orders" {',
      '  columns {',
      '    id uuid [pk]',
      '    user_id uuid [fk]',
      '  }',
      '}',
      'users ||--o{ orders as "places"',
    ].join('\n');
    const r = await handleExplain({ content: source, level: 'standard' });
    expect(r.isError).toBeFalsy();
    const text = textOf(r);
    expect(text).toContain('# Entity-Relationship Overview');
    expect(text).toContain('Primary identifier');
    expect(text).toContain('varchar(255)');
    expect(text).not.toContain('Microservices Architecture');
  });

  it('explains UML class modifiers, members, enum literals, and notes', async () => {
    const source = [
      '@diagram uml-class',
      '@coralVersion "0.2.21"',
      'Status enum {',
      '  literals {',
      '    OPEN',
      '    CLOSED = "closed"',
      '  }',
      '}',
      'Order class [abstract] {',
      '  attributes {',
      '    - items: List<Item> [readonly]',
      '  }',
      '  operations {',
      '    + total(): Decimal [abstract]',
      '  }',
      '}',
      'n1 note as "Immutable snapshot"',
      'n1 -> Order',
    ].join('\n');
    const r = await handleExplain({ content: source, level: 'detailed' });
    expect(r.isError).toBeFalsy();
    const text = textOf(r);
    expect(text).toContain('# UML Class Overview');
    expect(text).toContain('abstract');
    expect(text).toContain('items');
    expect(text).toContain('List<Item>');
    expect(text).toContain('total');
    expect(text).toContain('OPEN');
    expect(text).toContain('CLOSED = "closed"');
    expect(text).toContain('Immutable snapshot');
    expect(text).not.toContain('API Gateway Pattern');
  });

  it('explains UML state 0.2.21 behaviors, composites, and pseudostates', async () => {
    const source = [
      '@diagram uml-state',
      '@coralVersion "0.2.21"',
      's initial',
      'Active composite as "Active" {',
      '  h history',
      '  Running state as "Running" {',
      '    behaviors {',
      '      entry "startTimer()"',
      '      do "pollQueue()"',
      '      exit "stopTimer()"',
      '    }',
      '  }',
      '}',
      's -> Active',
    ].join('\n');
    const r = await handleExplain({ content: source, level: 'standard' });
    expect(r.isError).toBeFalsy();
    const text = textOf(r);
    expect(text).toContain('# UML State Overview');
    expect(text).toContain('## Hierarchy');
    expect(text).toContain('entry: startTimer()');
    expect(text).toContain('do: pollQueue()');
    expect(text).toContain('exit: stopTimer()');
    expect(text).toContain('history');
  });

  it('explains UML sequence 0.2.21 fragments, activations, notes, and lost/found messages', async () => {
    const source = [
      '@diagram uml-sequence',
      '@coralVersion "0.2.21"',
      'client actor as "Client"',
      'server participant as "Server"',
      'm_found = * -> client as "Incoming"',
      'act = activation server {',
      '  m1 = client -#> server [sync] as "fetch()"',
      '  choice = alt "ok" {',
      '    m2 = server -.-> client [return] as "200"',
      '  } else "timeout" {',
      '    m_lost = server -> * as "Dropped"',
      '  }',
      '}',
      'note "Logged for audit" on server',
    ].join('\n');
    const r = await handleExplain({ content: source, level: 'detailed' });
    expect(r.isError).toBeFalsy();
    const text = textOf(r);
    expect(text).toContain('# UML Sequence Overview');
    expect(text).toContain('## Participants');
    expect(text).toContain('## Sequence Flow');
    expect(text).toContain('Incoming');
    expect(text).toContain('Dropped');
    expect(text).toContain('found');
    expect(text).toContain('lost');
    expect(text).toContain('alt');
    expect(text).toContain('ok');
    expect(text).toContain('timeout');
    expect(text).toContain('activation');
    expect(text).toContain('Logged for audit');
  });

  it('explains GraphIR 4.0.0 JSON directly', async () => {
    const infraCatalog = HEADER_MANIFEST_028['0.2.21'].infrastructure.catalogs[0]!;
    const graph = {
      version: '4.0.0',
      id: 'g4',
      profile: { id: 'infrastructure', version: '1.0.0' },
      catalog: { id: infraCatalog.id, version: infraCatalog.version, digest: infraCatalog.digest },
      conformanceLevel: 'typical',
      nodes: [
        {
          id: 'vpc',
          type: 'vpc',
          label: 'Prod VPC',
          properties: { provider: 'k8s' },
          children: [
            { id: 'vpc.api', type: 'service', label: 'API', parent: 'vpc' },
          ],
        },
      ],
      edges: [],
    };
    const r = await handleExplain({ content: JSON.stringify(graph), level: 'standard' });
    expect(r.isError).toBeFalsy();
    const text = textOf(r);
    expect(text).toContain('Prod VPC');
    expect(text).toContain('API');
    expect(text).toContain('k8s');
  });

  it('explains legacy GraphIR 3 interaction diagrams with fragments, notes, activations, and focus', async () => {
    const graph3 = {
      version: '3.0.0',
      id: 'legacy-seq',
      profile: { id: 'uml', kind: 'sequence', version: '1.0.0' },
      metadata: { notation: 'uml-sequence' },
      nodes: [
        { id: 'c', type: 'actor', label: 'Client' },
        { id: 's', type: 'participant', label: 'Server' },
        { id: 'idle', type: 'participant', label: 'Idle' },
      ],
      edges: [
        { id: 'e1', source: 'c', target: 's', type: 'sync', label: 'ping' },
        { id: 'e2', source: 's', target: 'c', type: 'return', label: 'pong' },
        { id: 'e3', source: 'c', target: 's', type: 'async', label: 'ack' },
      ],
      interaction: {
        participants: [
          { id: 'c', nodeId: 'c' },
          { id: 's', nodeId: 's' },
          { id: 'idle', nodeId: 'idle' },
        ],
        participantOrder: ['c', 's', 'idle'],
        messages: [
          { id: 'm1', kind: 'synchronous', sourceParticipantId: 'c', targetParticipantId: 's', edgeId: 'e1' },
          { id: 'm2', kind: 'return', sourceParticipantId: 's', targetParticipantId: 'c', edgeId: 'e2' },
          { id: 'm3', sourceParticipantId: 'c', targetParticipantId: 's', edgeId: 'e3' },
        ],
        messageOrder: ['m1', 'm2', 'm3'],
        fragments: [
          {
            id: 'f1',
            kind: 'alt',
            operands: [
              { id: 'op1', guard: { id: 'g1', text: 'ok' }, messageIds: ['m2'] },
              { id: 'op2', guard: { id: 'g2', text: 'retry' }, messageIds: ['m3'] },
            ],
          },
        ],
        notes: [
          { id: 'n1', text: 'Heartbeat trace', participantIds: ['c'], messageIds: ['m1'] },
        ],
        activations: [
          { id: 'a1', participantId: 's', startMessageId: 'm1', endMessageId: 'm2' },
        ],
      },
    };
    const detailed = await handleExplain({ content: JSON.stringify(graph3), level: 'detailed' });
    expect(detailed.isError, textOf(detailed)).toBeFalsy();
    const dText = textOf(detailed);
    expect(dText).toContain('Heartbeat trace');
    expect(dText).toContain('alt');
    expect(dText).toContain('ok');
    expect(dText).toContain('ping');
    expect(dText).toContain('pong');

    const focusedActive = await handleExplain({ content: JSON.stringify(graph3), level: 'standard', focus: 's' });
    expect(focusedActive.isError, textOf(focusedActive)).toBeFalsy();
    expect(textOf(focusedActive)).toContain('ping');
    expect(textOf(focusedActive)).toContain('Activations: a1');

    const focusedNote = await handleExplain({ content: JSON.stringify(graph3), level: 'standard', focus: 'c' });
    expect(focusedNote.isError, textOf(focusedNote)).toBeFalsy();
    expect(textOf(focusedNote)).toContain('Heartbeat trace');

    const focusedIdle = await handleExplain({ content: JSON.stringify(graph3), level: 'standard', focus: 'idle' });
    expect(focusedIdle.isError, textOf(focusedIdle)).toBeFalsy();
    expect(textOf(focusedIdle)).toContain('No sequence messages involve this participant');

    const missing = await handleExplain({ content: JSON.stringify(graph3), level: 'standard', focus: 'nope' });
    expect(missing.isError).toBeFalsy();
    expect(textOf(missing)).toContain("Node 'nope' not found in diagram.");
  });

  it('explains rich 0.2.21 sequence groups, regions, lost/found, create/destroy, and focus', async () => {
    const source = [
      '@diagram uml-sequence',
      '@coralVersion "0.2.21"',
      'client actor as "Client"',
      'worker participant as "Worker"',
      'team = participants client, worker [label: "Edge"]',
      'm_found = * -> client as "External"',
      'm_create = client -> worker [create] as "spawn()"',
      'reg = region "Critical" {',
      '  m_call = client -#> worker [sync] as "work()"',
      '  m_lost = worker -> * as "Dropped"',
      '}',
      'note "Guard rail" on client, worker',
      'm_destroy = client -> worker [destroy] as "stop()"',
    ].join('\n');
    const standard = await handleExplain({ content: source, level: 'standard' });
    expect(standard.isError, textOf(standard)).toBeFalsy();
    expect(textOf(standard)).toContain('Edge');
    expect(textOf(standard)).toContain('Critical');
    expect(textOf(standard)).toContain('External');
    expect(textOf(standard)).toContain('Dropped');

    const focused = await handleExplain({ content: source, level: 'standard', focus: 'client' });
    expect(focused.isError, textOf(focused)).toBeFalsy();
    expect(textOf(focused)).toContain('External');
    expect(textOf(focused)).toContain('Guard rail');
  });

  it('explains semantic ports, spatial constraints, edge metadata, bottlenecks, orphans, and shared DBs', async () => {
    const source = [
      '@diagram architecture',
      '@coralVersion "0.2.21"',
      'edge group as "Edge" {',
      '  gw service [technology: "Envoy"] as "Gateway" {',
      '    httpsOut port [direction: out, anchor: E, label: "HTTPS", maxConnections: 4]',
      '  }',
      '}',
      'a service as "Svc A"',
      'b service as "Svc B"',
      'c service as "Svc C"',
      'orphan service as "Orphan"',
      'db database as "Shared DB"',
      'edge.gw:httpsOut -> db [technology: "TLS", description: "Primary read"]',
      'a -> db',
      'b -> db',
      'c -> db',
      'constraint align: node a left of node b',
      'constraint rel: node a above node b [preferred, gap: 16]',
      'order = arrange row: node a, node b, node c [gap: 24]',
      'constraint bnd: node edge.gw at the top of group edge [inset: 12]',
    ].join('\n');
    for (const level of ['brief', 'standard', 'detailed'] as const) {
      const r = await handleExplain({ content: source, level });
      expect(r.isError, `${level}: ${textOf(r)}`).toBeFalsy();
    }
    const detailed = textOf(await handleExplain({ content: source, level: 'detailed' }));
    expect(detailed).toContain('Shared DB');
    expect(detailed).toContain('potential bottleneck');
    expect(detailed).toContain('Orphan');
    expect(detailed).toContain('ports:');
    expect(detailed).toContain('technology: TLS');
    expect(detailed).toContain('description: Primary read');

    const focusedContainer = textOf(await handleExplain({ content: source, level: 'standard', focus: 'edge' }));
    expect(focusedContainer).toContain('Contains:');
    const focusedPorted = textOf(await handleExplain({ content: source, level: 'standard', focus: 'edge.gw' }));
    expect(focusedPorted).toContain('Contained in: `edge`');
    expect(focusedPorted).toContain('Ports: httpsOut');
    expect(focusedPorted).toContain('Outgoing Connections');
    const focusedDb = textOf(await handleExplain({ content: source, level: 'standard', focus: 'db' }));
    expect(focusedDb).toContain('Incoming Connections');
  });

  it('explains valid profileless GraphIR 4.0.0 spatial and interaction JSON cleanly', async () => {
    const spatial = {
      version: '4.0.0',
      id: 'profileless-spatial',
      nodes: [
        { id: 'a', type: 'service', label: 'Alpha' },
        { id: 'b', type: 'database', label: 'Beta' },
      ],
      edges: [
        { id: 'e1', first: { node: 'a' }, second: { node: 'b' }, direction: 'first-to-second' },
      ],
    };
    const rSpatial = await handleExplain({ content: JSON.stringify(spatial) });
    expect(rSpatial.isError, textOf(rSpatial)).toBeFalsy();
    expect(textOf(rSpatial)).toContain('Alpha');
    expect(textOf(rSpatial)).toContain('Beta');

    const interaction = {
      version: '4.0.0',
      id: 'profileless-seq',
      nodes: [
        { id: 'c', type: 'participant', label: 'Client' },
        { id: 's', type: 'participant', label: 'Server' },
      ],
      edges: [
        { id: 'm1', first: { node: 'c' }, second: { node: 's' }, direction: 'first-to-second', label: 'ping' },
      ],
      interaction: {
        participants: [{ id: 'c', nodeId: 'c' }, { id: 's', nodeId: 's' }],
        participantOrder: ['c', 's'],
        messages: [{ id: 'm1', edgeId: 'm1', kind: 'synchronous', senderParticipantId: 'c', receiverParticipantId: 's' }],
        items: [{ kind: 'message', id: 'm1' }],
      },
    };
    const rSeq = await handleExplain({ content: JSON.stringify(interaction) });
    expect(rSeq.isError, textOf(rSeq)).toBeFalsy();
    expect(textOf(rSeq)).toContain('Client');
    expect(textOf(rSeq)).toContain('ping');
  });
});
