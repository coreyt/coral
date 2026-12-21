import { describe, expect, it } from 'vitest';
import { HEADER_MANIFEST_028 } from '@coral-viz/language';
import { handleLayout } from '../src/tools/layout.js';

describe('coral_layout: successor-only Coral sources and GraphIR 4 JSON', () => {
  it('lays out 0.2.14 ERD with columns', async () => {
    const source = [
      '@diagram erd',
      '@coralVersion "0.2.14"',
      'users entity as "Users" {',
      '  columns {',
      '    id uuid [pk]',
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
    const r = await handleLayout({ content: source, options: { direction: 'RIGHT' } });
    expect(r.isError, JSON.stringify(r)).toBeFalsy();
    const text = (r.content[0] as { text: string }).text;
    const payload = JSON.parse(text.slice(text.indexOf('{')));
    expect(payload.layout.nodes.map((n: { id: string }) => n.id)).toEqual(
      expect.arrayContaining(['users', 'orders']),
    );
  });

  it('lays out 0.2.14 infrastructure with nested VPC', async () => {
    const source = [
      '@diagram infrastructure',
      '@coralVersion "0.2.14"',
      'vpc vpc [provider: "aws", technology: "10.0.0.0/16"] as "VPC" {',
      '  api container [provider: "aws", technology: "ECS"] as "API"',
      '  db database [provider: "aws", technology: "Aurora"] as "DB"',
      '}',
      'vpc.api -> vpc.db [technology: "SQL"]',
    ].join('\n');
    const r = await handleLayout({ content: source });
    expect(r.isError, JSON.stringify(r)).toBeFalsy();
    const text = (r.content[0] as { text: string }).text;
    const payload = JSON.parse(text.slice(text.indexOf('{')));
    expect(payload.layout.nodes.map((n: { id: string }) => n.id)).toEqual(
      expect.arrayContaining(['vpc', 'vpc.api', 'vpc.db']),
    );
  });

  it('lays out 0.2.21 uml-state with composite and behaviors', async () => {
    const source = [
      '@diagram uml-state',
      '@coralVersion "0.2.21"',
      's initial',
      'Active composite as "Active" {',
      '  Run state as "Run" {',
      '    behaviors {',
      '      entry "start()"',
      '    }',
      '  }',
      '}',
      'done final',
      's -> Active',
      'Active -> done',
    ].join('\n');
    const r = await handleLayout({ content: source });
    expect(r.isError, JSON.stringify(r)).toBeFalsy();
    const text = (r.content[0] as { text: string }).text;
    const payload = JSON.parse(text.slice(text.indexOf('{')));
    expect(payload.layout.nodes.map((n: { id: string }) => n.id)).toEqual(
      expect.arrayContaining(['s', 'Active', 'Active.Run', 'done']),
    );
  });

  it('lays out 0.2.21 uml-class with enum literals and note', async () => {
    const source = [
      '@diagram uml-class',
      '@coralVersion "0.2.21"',
      'Status enum {',
      '  literals {',
      '    OPEN',
      '    CLOSED',
      '  }',
      '}',
      'n1 note as "States"',
      'n1 -> Status',
    ].join('\n');
    const r = await handleLayout({ content: source });
    expect(r.isError, JSON.stringify(r)).toBeFalsy();
    const text = (r.content[0] as { text: string }).text;
    const payload = JSON.parse(text.slice(text.indexOf('{')));
    expect(payload.layout.nodes.map((n: { id: string }) => n.id)).toEqual(
      expect.arrayContaining(['Status', 'n1']),
    );
  });

  it('lays out GraphIR 4.0.0 JSON and refuses GraphIR 4.0.0 sequence JSON', async () => {
    const archCatalog = HEADER_MANIFEST_028['0.2.8'].architecture.catalogs[0]!;
    const seqCatalog = HEADER_MANIFEST_028['0.2.8']['uml-sequence'].catalogs[0]!;
    const graph4 = {
      version: '4.0.0',
      id: 'g4',
      profile: { id: 'architecture', version: '1.0.0' },
      catalog: { id: archCatalog.id, version: archCatalog.version, digest: archCatalog.digest },
      conformanceLevel: 'typical',
      nodes: [
        { id: 'api', type: 'service', label: 'API' },
        { id: 'db', type: 'database', label: 'DB' },
      ],
      edges: [
        {
          id: 'e1',
          first: { node: 'api' },
          second: { node: 'db' },
          direction: 'first-to-second',
          secondEnd: { marker: { kind: 'arrow', fill: 'open' } },
        },
      ],
    };
    const r = await handleLayout({ content: JSON.stringify(graph4) });
    expect(r.isError, JSON.stringify(r)).toBeFalsy();
    const text = (r.content[0] as { text: string }).text;
    const payload = JSON.parse(text.slice(text.indexOf('{')));
    expect(payload.layout.nodes).toHaveLength(2);

    const seq4 = {
      version: '4.0.0',
      id: 's4',
      profile: { id: 'uml', kind: 'sequence', version: '1.0.0' },
      catalog: { id: seqCatalog.id, version: seqCatalog.version, digest: seqCatalog.digest },
      conformanceLevel: 'typical',
      nodes: [{ id: 'a', type: 'participant', label: 'A' }],
      edges: [],
      interaction: {
        participants: [{ id: 'a', nodeId: 'a' }],
        participantOrder: ['a'],
        messages: [],
        items: [],
      },
    };
    const refused = await handleLayout({ content: JSON.stringify(seq4) });
    expect(refused.isError).toBe(true);
    expect(JSON.stringify(refused)).toContain('mcp.layout.sequence.unsupported');
  });

  it('refuses invalid JSON, invalid GraphIR 4/3, syntax errors, and Coral sequence sources', async () => {
    const badJson = await handleLayout({ content: '{not json' });
    expect(badJson.isError).toBe(true);

    const bad4 = await handleLayout({
      content: JSON.stringify({
        version: '4.0.0',
        id: 'bad',
        profile: { id: 'architecture', version: '1.0.0' },
        nodes: [{ id: 'a', type: 'service', label: 'A' }],
        edges: [{ id: 'e', first: { node: 'missing' }, second: { node: 'a' }, direction: 'first-to-second' }],
      }),
    });
    expect(bad4.isError).toBe(true);
    expect(JSON.stringify(bad4)).toContain('mcp.input.graphir.invalid');

    const badSyntax = await handleLayout({ content: '@diagram flowchart\na process as "Unclosed' });
    expect(badSyntax.isError).toBe(true);

    const coralSeq = await handleLayout({
      content: '@diagram uml-sequence\n@coralVersion "0.2.21"\na participant\nb participant\na -#> b\n',
    });
    expect(coralSeq.isError).toBe(true);
    expect(JSON.stringify(coralSeq)).toContain('mcp.layout.sequence.unsupported');

    const graph3Seq = await handleLayout({
      content: JSON.stringify({
        version: '3.0.0',
        id: 'seq3',
        profile: { id: 'uml', kind: 'sequence', version: '1.0.0' },
        metadata: { notation: 'uml-sequence' },
        nodes: [{ id: 'a', type: 'participant', label: 'A' }],
        edges: [],
        interaction: { participants: [{ id: 'a', nodeId: 'a' }], participantOrder: ['a'], messages: [], messageOrder: [] },
      }),
    });
    expect(graph3Seq.isError).toBe(true);
    expect(JSON.stringify(graph3Seq)).toContain('mcp.layout.sequence.unsupported');

    const bad3 = await handleLayout({
      content: JSON.stringify({ version: '3.0.0', id: 'bad3', nodes: [{ id: 'a' }], edges: [{ id: 'e', source: 'missing', target: 'a' }] }),
    });
    expect(bad3.isError).toBe(true);
    expect(JSON.stringify(bad3)).toContain('mcp.input.graphir.invalid');

    const badPortRef = await handleLayout({
      content: '@diagram architecture\n@coralVersion "0.2.21"\na service\nb service\na:missing -> b\n',
    });
    expect(badPortRef.isError).toBe(true);
  });

  it('handles valid profileless GraphIR 4.0.0 JSON cleanly without uncaught TypeError', async () => {
    const profilelessSpatial = {
      version: '4.0.0',
      id: 'profileless-spatial',
      nodes: [
        { id: 'a', type: 'service', label: 'A' },
        { id: 'b', type: 'database', label: 'B' },
      ],
      edges: [
        {
          id: 'e1',
          first: { node: 'a' },
          second: { node: 'b' },
          direction: 'first-to-second',
          secondEnd: { marker: { kind: 'arrow', fill: 'open' } },
        },
      ],
    };
    const spatialRes = await handleLayout({ content: JSON.stringify(profilelessSpatial) });
    expect(spatialRes.isError).toBe(true);
    expect(JSON.stringify(spatialRes)).toContain('coral.successor.display.unsupported');

    const profilelessInteraction = {
      version: '4.0.0',
      id: 'profileless-seq',
      nodes: [{ id: 'a', type: 'participant', label: 'A' }],
      edges: [],
      interaction: {
        participants: [{ id: 'a', nodeId: 'a' }],
        participantOrder: ['a'],
        messages: [],
        items: [],
      },
    };
    const seqRes = await handleLayout({ content: JSON.stringify(profilelessInteraction) });
    expect(seqRes.isError).toBe(true);
    expect(JSON.stringify(seqRes)).toContain('mcp.layout.sequence.unsupported');
  });
});
