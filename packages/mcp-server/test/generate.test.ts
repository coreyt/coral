import { describe, it, expect } from 'vitest';
import { handleGenerate, generateTool } from '../src/tools/generate.js';
import { parseInstalledDocument028, projectInstalledSourceToSuccessor028 } from '@coral-viz/render';
import { handleRender } from '../src/tools/render.js';

/**
 * coral_generate - R-030 coverage.
 *
 * Generation is heuristic extraction, not understanding, and the tool says so.
 * These tests pin the extraction, not the prose quality.
 */

const textOf = (r: Awaited<ReturnType<typeof handleGenerate>>) =>
  (r.content[0] as { text: string }).text;
const generatedSource = (r: Awaited<ReturnType<typeof handleGenerate>>) =>
  textOf(r).slice(textOf(r).indexOf('\n\n') + 2);

describe('coral_generate', () => {
  it('declares its schema and describes itself as heuristic', () => {
    expect(generateTool.name).toBe('coral_generate');
    expect(generateTool.description.toLowerCase()).toMatch(/heuristic|keyword|simple/);
  });

  it('extracts nodes from a description', async () => {
    const r = await handleGenerate({
      description: 'A web server talks to a database and calls a payment API',
      format: 'json',
    });

    expect(r.isError).toBeFalsy();
    expect(textOf(r).length).toBeGreaterThan(10);
  });

  it('emits reparse-verified 0.2.21 Coral DSL by default and retains explicit 0.2.8 behavior', async () => {
    const r = await handleGenerate({ description: 'A service and a database' });

    expect(r.isError).toBeFalsy();
    const source = generatedSource(r);
    expect(source).toMatch(/^@diagram architecture\n@coralVersion "0\.2\.21"\n/);
    expect(source).not.toContain('@graph');
    expect(parseInstalledDocument028(source).graph?.nodes.length).toBeGreaterThan(0);

    const legacy = await handleGenerate({ description: 'A service and a database', edition: '0.2.8' });
    expect(legacy.isError).toBeFalsy();
    const legacySource = generatedSource(legacy);
    expect(legacySource).toMatch(/^@diagram architecture\n/);
    expect(legacySource).not.toContain('@coralVersion');
    expect(parseInstalledDocument028(legacySource).header.header?.effectiveCoralVersion).toBe('0.2.8');
  });

  it('uses readable camelCase IDs for generated multiword names', async () => {
    const result = await handleGenerate({ description: 'A system with API Gateway, Orders Database' });
    expect(result.isError).toBeFalsy();
    const source = generatedSource(result);
    expect(source).toContain('apiGateway service as "API Gateway"');
    expect(source).toContain('ordersDatabase database as "Orders Database"');
    expect(source).toContain('edge0 = apiGateway -> ordersDatabase');
    expect(source).not.toContain('api_gateway');
  });

  it('can generate the common group word as a source-owned node', async () => {
    const result = await handleGenerate({ description: 'A system with Operations Group, API Service' });
    expect(result.isError).toBeFalsy();
    const source = generatedSource(result);
    expect(source).toContain('operationsGroup group as "Operations Group"');
    expect(parseInstalledDocument028(source).syntax.diagnostics).toEqual([]);
  });

  it('emits Graph-IR JSON when asked (4.0.0 by default, 3.0.0 for explicit 0.2.8)', async () => {
    const r = await handleGenerate({ description: 'A service and a database', format: 'json' });

    const text = textOf(r);
    const json = JSON.parse(text.slice(text.indexOf('{')));
    expect(json.version).toBe('4.0.0');
    expect(Array.isArray(json.nodes)).toBe(true);

    const legacy = await handleGenerate({ description: 'A service and a database', format: 'json', edition: '0.2.8' });
    const legacyText = textOf(legacy);
    const legacyJson = JSON.parse(legacyText.slice(legacyText.indexOf('{')));
    expect(legacyJson.version).toBe('3.0.0');
    expect(Array.isArray(legacyJson.nodes)).toBe(true);
  });

  it.each([['minimal'], ['detailed']])('supports the %s style', async (style) => {
    const r = await handleGenerate({ description: 'A gateway and a cache', style, format: 'json' });

    expect(r.isError).toBeFalsy();
  });

  it('produces source and GraphIR JSON for a plain description', async () => {
    const r = await handleGenerate({ description: 'A web server and a database' });
    expect(r.isError).toBeFalsy();
    const json = await handleGenerate({ description: 'A web server and a database', format: 'json' });
    const graph = JSON.parse(textOf(json).slice(textOf(json).indexOf('{')));
    const projected = projectInstalledSourceToSuccessor028(generatedSource(r));
    expect(projected.diagnostics).toEqual([]);
    expect(graph.version).toBe('4.0.0');
    expect(graph.nodes.length).toBeGreaterThan(0);
    expect(
      projected.graph?.nodes.map(({ id, type, label }) => ({ id, type, label })),
    ).toEqual(
      graph.nodes.map(({ id, type, label }: { id: string; type: string; label?: string }) => ({ id, type, label })),
    );
    expect(
      projected.graph?.edges.map(({ id, first, second, label }) => ({ id, source: first.node, target: second.node, label })),
    ).toEqual(
      graph.edges.map(({ id, first, second, label }: { id: string; first: { node: string }; second: { node: string }; label?: string }) => ({
        id, source: first.node, target: second.node, label,
      })),
    );
    expect((await handleRender({ content: generatedSource(r) })).isError).toBeFalsy();
  });

  it('handles a description with no recognisable entities', async () => {
    const r = await handleGenerate({ description: 'zzz' });

    expect(r).toBeDefined();
    expect(typeof textOf(r)).toBe('string');
  });

  it('rejects arguments that do not match the schema', async () => {
    await expect(handleGenerate({ format: 'dsl' })).rejects.toThrow();
  });
});

describe('coral_generate: extraction paths', () => {
  it.each([
    ['a database and a cache and an api', /database|cache|api/i],
    ['A frontend with authentication, billing, and search', /frontend|auth|billing|search/i],
    ['web server, backend service, client app', /web|backend|client/i],
  ])('extracts from %j', async (description, expected) => {
    const r = await handleGenerate({ description, format: 'json' });
    expect(textOf(r)).toMatch(expected);
  });

  it('chains services when no other relationship is implied', async () => {
    const r = await handleGenerate({ description: 'An api service and a worker service', format: 'json' });
    expect(textOf(r)).toMatch(/->|nodes/);
  });

  it('falls back to mentioned keywords when nothing else matches', async () => {
    const r = await handleGenerate({ description: 'the cache and the backend', format: 'json' });
    expect(textOf(r).length).toBeGreaterThan(10);
  });

  it('keeps JSON and DSL on the same graph meaning in both default 0.2.21 and explicit 0.2.8', async () => {
    const description = 'A web server talks to a database';

    // Default 0.2.21 parity
    const dsl21 = await handleGenerate({ description, format: 'dsl' });
    const json21 = textOf(await handleGenerate({ description, format: 'json' }));
    const graph21 = JSON.parse(json21.slice(json21.indexOf('{')));
    expect(graph21.version).toBe('4.0.0');
    expect(dsl21.isError).toBeFalsy();
    const projected21 = projectInstalledSourceToSuccessor028(generatedSource(dsl21));
    expect(projected21.diagnostics).toEqual([]);
    expect(projected21.graph?.nodes.map(({ id, type, label }) => ({ id, type, label }))).toEqual(
      graph21.nodes.map(({ id, type, label }: { id: string; type: string; label?: string }) => ({ id, type, label })),
    );
    expect(projected21.graph?.edges.map(({ id, first, second, label }) => ({ id, source: first.node, target: second.node, label }))).toEqual(
      graph21.edges.map(({ id, first, second, label }: { id: string; first: { node: string }; second: { node: string }; label?: string }) => ({
        id, source: first.node, target: second.node, label,
      })),
    );

    // Explicit 0.2.8 parity
    const dsl = await handleGenerate({ description, format: 'dsl', edition: '0.2.8' });
    const json = textOf(await handleGenerate({ description, format: 'json', edition: '0.2.8' }));

    const graph = JSON.parse(json.slice(json.indexOf('{')));
    expect(graph.nodes.length).toBeGreaterThan(0);
    expect(dsl.isError).toBeFalsy();
    expect(parseInstalledDocument028(generatedSource(dsl)).graph)
      .toEqual({ ...graph, id: 'coral-graph' });
  });

  it('round-trips escaped labels and exposes no loss', async () => {
    const result = await handleGenerate({ description: 'A frontend with api "quoted", db\\store, and queue\nworker' });
    expect(result.isError).toBeFalsy();
    expect(parseInstalledDocument028(generatedSource(result)).syntax.diagnostics).toEqual([]);
    expect(result.structuredContent).toMatchObject({
      diagnostics: [],
      nodeCount: expect.any(Number),
      edgeCount: expect.any(Number),
    });
  });

  it('maps external_api to approved externalSystem in 0.2.21 and rejects it under explicit 0.2.8', async () => {
    const modern = await handleGenerate({ description: 'A system with Stripe, database' });
    expect(modern.isError, textOf(modern)).toBeFalsy();
    expect(generatedSource(modern)).toContain('stripe externalSystem as "Stripe"');
    expect(parseInstalledDocument028(generatedSource(modern)).syntax.diagnostics).toEqual([]);

    const result = await handleGenerate({ description: 'A system with Stripe, database', edition: '0.2.8' });
    expect(result.isError).toBe(true);
    expect(result.structuredContent.diagnostics).toEqual([
      expect.objectContaining({ code: 'coral.writer028.node.kind.unsupported' }),
    ]);
    expect(textOf(result)).not.toContain('@diagram');
  });

  it('handles an empty description', async () => {
    const r = await handleGenerate({ description: '' });
    expect(typeof textOf(r)).toBe('string');
  });
});

describe('coral_generate: explicit relations and modern notations (Slice 70)', () => {
  it('extracts explicit arrow and verb relations between named components', async () => {
    const r = await handleGenerate({
      description: 'Gateway -> Auth. Auth queries Users.',
      format: 'dsl',
    });
    expect(r.isError).toBeFalsy();
    const source = generatedSource(r);
    expect(source).toContain('gateway -> auth');
    expect(source).toContain('auth -> users');
  });

  it.each([
    ['erd', '@diagram erd'],
    ['infrastructure', '@diagram infrastructure'],
    ['uml-state', '@diagram uml-state'],
    ['uml-class', '@diagram uml-class'],
    ['uml-sequence', '@diagram uml-sequence'],
    ['flowchart', '@diagram flowchart'],
    ['block', '@diagram block'],
  ] as const)('emits verified %s source and GraphIR 4 JSON under edition 0.2.21', async (notation, header) => {
    const dsl = await handleGenerate({
      description: 'A system with Orders Service, Orders Database',
      notation,
      edition: '0.2.21',
      format: 'dsl',
    });
    expect(dsl.isError, textOf(dsl)).toBeFalsy();
    const source = generatedSource(dsl);
    expect(source).toContain(header);
    expect(source).toContain('@coralVersion "0.2.21"');
    expect(parseInstalledDocument028(source).syntax.diagnostics).toEqual([]);

    const json = await handleGenerate({
      description: 'A system with Orders Service, Orders Database',
      notation,
      edition: '0.2.21',
      format: 'json',
    });
    expect(json.isError, textOf(json)).toBeFalsy();
    expect(json.structuredContent).toMatchObject({ candidateVersion: '4.0.0' });
    const parsed = JSON.parse(generatedSource(json));
    expect(parsed.version).toBe('4.0.0');
  });

  it.each([
    ['infrastructure', '@coralVersion "0.2.21"', 'detailed'],
    ['erd', '@coralVersion "0.2.21"', 'detailed'],
    ['uml-state', '@coralVersion "0.2.21"', 'minimal'],
    ['uml-class', '@coralVersion "0.2.21"', 'detailed'],
    ['uml-sequence', '@coralVersion "0.2.21"', 'minimal'],
    ['flowchart', '@coralVersion "0.2.21"', 'minimal'],
    ['block', '@coralVersion "0.2.21"', 'minimal'],
    ['architecture', '@coralVersion "0.2.21"', 'detailed'],
  ] as const)('selects default edition 0.2.21 for %s (%s)', async (notation, marker, style) => {
    const r = await handleGenerate({
      description: 'Client talks to Load Balancer. Load Balancer calls Orders Service. Orders Service queries Orders Database. Events Group sends Payment Event. Check Ready? decision.',
      notation,
      style,
      format: 'dsl',
    });
    expect(r.isError, textOf(r)).toBeFalsy();
    expect(generatedSource(r)).toContain(marker);
  });

  it.each([
    ['infrastructure', '0.2.14'],
    ['erd', '0.2.14'],
    ['uml-state', '0.2.17'],
  ] as const)('honors explicit earlier edition %s -> %s', async (notation, edition) => {
    const r = await handleGenerate({
      description: 'Orders Service queries Orders Database.',
      notation,
      edition,
      format: 'dsl',
    });
    expect(r.isError, textOf(r)).toBeFalsy();
    expect(generatedSource(r)).toContain(`@coralVersion "${edition}"`);
  });

  it('covers architecture 0.2.21 node and edge variants', async () => {
    const r = await handleGenerate({
      description: 'Client calls API Service. API Service queries Orders Database. API Service emits Order Event. Core Group.',
      notation: 'architecture',
      edition: '0.2.21',
      style: 'detailed',
      format: 'dsl',
    });
    expect(r.isError, textOf(r)).toBeFalsy();
    const source = generatedSource(r);
    expect(source).toContain('@coralVersion "0.2.21"');
    expect(source).toContain('[sync]');
    expect(source).toContain('[data]');
  });

  it('covers infrastructure 0.2.21 load balancer, actor, group, and database kinds', async () => {
    const r = await handleGenerate({
      description: 'Users calls Load Balancer. Load Balancer calls API Service. API Service queries Users Database. API Service emits Audit Event. Cloud Group.',
      notation: 'infrastructure',
      edition: '0.2.21',
      style: 'detailed',
      format: 'dsl',
    });
    expect(r.isError, textOf(r)).toBeFalsy();
    const source = generatedSource(r);
    expect(source).toContain('provider: "generic"');
    expect(source).toContain('loadBalancer');
    expect(source).toContain('users');
    expect(source).toContain('[sync]');
    expect(source).toContain('[data]');
    expect(source).toContain('[async]');
  });
});

describe('coral_generate: Slice 60 structured spec and tightened heuristics', () => {
  it('deterministically compiles structured spec with groups, nested nodes, attributes, direction, and styled edges', async () => {
    const res = await handleGenerate({
      notation: 'architecture',
      spec: {
        title: 'Checkout Platform',
        direction: 'DOWN',
        groups: [
          { id: 'platform', label: 'Platform' },
          { id: 'dataTier', label: 'Data Tier', parent: 'platform' },
        ],
        nodes: [
          { id: 'client', label: 'Web Client', type: 'actor' },
          {
            id: 'api',
            label: 'Checkout API',
            type: 'service',
            group: 'platform',
            technology: 'Node.js',
            description: 'Handles checkout requests',
          },
          {
            id: 'ordersDb',
            label: 'Orders DB',
            type: 'database',
            group: 'dataTier',
            technology: 'PostgreSQL',
          },
        ],
        edges: [
          { from: 'client', to: 'api', label: 'HTTPS', relation: 'sync', style: 'solid' },
          { from: 'api', to: 'ordersDb', label: 'SQL', relation: 'data', style: 'dashed' },
          { from: 'ordersDb', to: 'client', label: 'Notify', style: 'dotted' },
        ],
      },
    });
    expect(res.isError, textOf(res)).toBeFalsy();
    const source = generatedSource(res);
    expect(source).toContain('@diagram architecture');
    expect(source).toContain('@coralVersion "0.2.21"');
    expect(source).toContain('layout [direction: DOWN]');
    expect(source).toContain('platform group as "Platform" {');
    expect(source).toContain('dataTier group as "Data Tier" {');
    expect(source).toContain('technology: "Node.js"');
    expect(source).toContain('description: "Handles checkout requests"');
    expect(source).toContain('client -> platform.api [sync] as "HTTPS"');
    expect(source).toContain('platform.api -.-> platform.dataTier.ordersDb [data] as "SQL"');
    expect(source).toContain('platform.dataTier.ordersDb -> client [style: "dotted"] as "Notify"');
    expect(parseInstalledDocument028(source).syntax.diagnostics).toEqual([]);
    expect((await handleRender({ content: source })).isError).toBeFalsy();
  });

  it('safely quotes CRLF, tabs, control chars, and Unicode line separators in spec labels, descriptions, and titles', async () => {
    const res = await handleGenerate({
      notation: 'architecture',
      spec: {
        title: 'Title\r\nLine2\u2028Line3\u0085Line4',
        nodes: [
          {
            id: 'api',
            label: 'API\tGateway\r\nPrimary',
            type: 'service',
            description: 'Handles\trequests\r\nwith\u2028safe\u0007quoting',
          },
          { id: 'db', label: 'Orders "Main"\\DB', type: 'database' },
        ],
        edges: [{ from: 'api', to: 'db', label: 'SQL\tQuery\r\nRead' }],
      },
    });
    expect(res.isError, textOf(res)).toBeFalsy();
    const source = generatedSource(res);
    expect(source).not.toContain('\\t');
    expect(source).not.toContain('\\r');
    expect(source).not.toContain('\u2028');
    expect(source).toContain('// Title Line2 Line3 Line4');
    expect(source).toContain('as "API Gateway\\nPrimary"');
    expect(source).toContain('description: "Handles requests\\nwithsafequoting"');
    expect(parseInstalledDocument028(source).syntax.diagnostics).toEqual([]);
    expect((await handleRender({ content: source })).isError).toBeFalsy();
  });

  it('rejects excessive group nesting depth cleanly without stack overflow', async () => {
    const groups = Array.from({ length: 40 }, (_, i) => ({
      id: `g${i}`,
      ...(i > 0 ? { parent: `g${i - 1}` } : {}),
    }));
    const res = await handleGenerate({
      spec: {
        groups,
        nodes: [{ id: 'leaf', group: 'g39' }],
      },
    });
    expect(res.isError).toBe(true);
    expect(res.structuredContent.diagnostics).toContainEqual(expect.objectContaining({
      code: 'mcp.generate.spec.group-depth',
    }));
  });

  it('compiles structured spec for explicit earlier editions (0.2.8, 0.2.14, 0.2.17) and GraphIR 4 JSON', async () => {
    const legacy = await handleGenerate({
      notation: 'architecture',
      edition: '0.2.8',
      spec: {
        nodes: [
          { id: 'api', label: 'API', type: 'service' },
          { id: 'db', label: 'DB', type: 'database' },
        ],
        edges: [{ from: 'api', to: 'db', label: 'queries' }],
      },
    });
    expect(legacy.isError, textOf(legacy)).toBeFalsy();
    const legacySource = generatedSource(legacy);
    expect(legacySource).toMatch(/^@diagram architecture\n/);
    expect(legacySource).not.toContain('@coralVersion');
    expect(parseInstalledDocument028(legacySource).header.header?.effectiveCoralVersion).toBe('0.2.8');

    const json = await handleGenerate({
      notation: 'infrastructure',
      edition: '0.2.14',
      format: 'json',
      spec: {
        nodes: [
          { id: 'edge', label: 'CDN', type: 'cdn', technology: 'CloudFront' },
          { id: 'api', label: 'API', type: 'compute', technology: 'EKS' },
        ],
        edges: [{ from: 'edge', to: 'api', relation: 'sync' }],
      },
    });
    expect(json.isError, textOf(json)).toBeFalsy();
    expect(json.structuredContent).toMatchObject({ edition: '0.2.14', candidateVersion: '4.0.0' });
    const parsed = JSON.parse(generatedSource(json));
    expect(parsed.version).toBe('4.0.0');
    expect(parsed.nodes).toHaveLength(2);
  });

  it('rejects invalid structured specs (duplicate IDs, bad identifiers, missing edge target, cyclic groups)', async () => {
    const dup = await handleGenerate({
      spec: {
        nodes: [{ id: 'api' }, { id: 'api' }],
      },
    });
    expect(dup.isError).toBe(true);

    const badEdge = await handleGenerate({
      spec: {
        nodes: [{ id: 'api' }],
        edges: [{ from: 'api', to: 'missing' }],
      },
    });
    expect(badEdge.isError).toBe(true);

    const cyclic = await handleGenerate({
      spec: {
        groups: [
          { id: 'g1', parent: 'g2' },
          { id: 'g2', parent: 'g1' },
        ],
        nodes: [{ id: 'api', group: 'g1' }],
      },
    });
    expect(cyclic.isError).toBe(true);

    const badId = await handleGenerate({
      spec: {
        nodes: [{ id: 'bad id!' }],
      },
    });
    expect(badId.isError).toBe(true);

    const emptyNodes = await handleGenerate({ spec: { nodes: [] } });
    expect(emptyNodes.isError).toBe(true);

    const badGroupRef = await handleGenerate({
      spec: {
        groups: [{ id: 'bad group!' }, { id: 'g1', type: 'bad type!', parent: 'missingParent' }],
        nodes: [{ id: 'api', type: 'bad type!', group: 'missingGroup' }],
        edges: [{ from: 'missingFrom', to: 'api', relation: 'bad rel!' }],
      },
    });
    expect(badGroupRef.isError).toBe(true);
  });

  it('compiles structured spec for erd, uml-sequence, block, flowchart, uml-class, and uml-state', async () => {
    const erd = await handleGenerate({
      notation: 'erd',
      spec: {
        nodes: [{ id: 'user', label: 'User' }, { id: 'order', label: 'Order' }],
        edges: [{ from: 'user', to: 'order', label: 'places' }],
      },
    });
    expect(erd.isError, textOf(erd)).toBeFalsy();
    expect(generatedSource(erd)).toContain('user ||--o{ order as "places"');

    const seq = await handleGenerate({
      notation: 'uml-sequence',
      spec: {
        nodes: [{ id: 'client', type: 'actor', label: 'Client' }, { id: 'api', label: 'API' }],
        edges: [
          { from: 'client', to: 'api', label: 'request' },
          { from: 'api', to: 'client', label: 'reply', style: 'dashed' },
        ],
      },
    });
    expect(seq.isError, textOf(seq)).toBeFalsy();
    expect(generatedSource(seq)).toContain('client -#> api as "request"');
    expect(generatedSource(seq)).toContain('api -.-> client as "reply"');

    for (const notation of ['flowchart', 'block', 'uml-class', 'uml-state'] as const) {
      const r = await handleGenerate({
        notation,
        spec: {
          nodes: [{ id: 'a', label: 'A' }, { id: 'b', label: 'B' }],
          edges: [{ from: 'a', to: 'b' }],
        },
      });
      expect(r.isError, `${notation}: ${textOf(r)}`).toBeFalsy();
    }
  });

  it('captures multi-word noun phrases around relation verbs without truncating to single words', async () => {
    const res = await handleGenerate({
      description: 'API Service queries Orders Database over SQL',
    });
    expect(res.isError, textOf(res)).toBeFalsy();
    const source = generatedSource(res);
    expect(source).toContain('apiService service as "API Service"');
    expect(source).toContain('ordersDatabase database as "Orders Database"');
    expect(source).toContain('apiService -> ordersDatabase [data]');
    expect(source).not.toContain('overSql');
  });

  it('handles multiple with clauses and avoids Cartesian-product fallback edge explosion', async () => {
    const res = await handleGenerate({
      description: 'A platform with Auth Service, Billing Service, Search Service. Storage with Users Database, Orders Database, Audit Database.',
    });
    expect(res.isError, textOf(res)).toBeFalsy();
    const source = generatedSource(res);
    expect(source).toContain('authService');
    expect(source).toContain('billingService');
    expect(source).toContain('searchService');
    expect(source).toContain('usersDatabase');
    expect(source).toContain('ordersDatabase');
    expect(source).toContain('auditDatabase');
    // 3 services + 3 databases: linear/hub fallback produces <= 5 edges, never 3*3 = 9
    expect(res.structuredContent.edgeCount).toBeLessThanOrEqual(5);
    expect(res.structuredContent.edgeCount).toBeGreaterThanOrEqual(3);
  });

  it('honors uml-sequence edge relations (sync, async, return, create, destroy), handles participant groups, and surfaces verification hints in text', async () => {
    const seqRel = await handleGenerate({
      notation: 'uml-sequence',
      spec: {
        nodes: [
          { id: 'client', type: 'actor', label: 'Client' },
          { id: 'api', label: 'API' },
          { id: 'worker', label: 'Worker' },
        ],
        edges: [
          { from: 'client', to: 'api', relation: 'sync', label: 'call' },
          { from: 'api', to: 'worker', relation: 'create', label: 'spawn' },
          { from: 'api', to: 'worker', relation: 'async', label: 'dispatch' },
          { from: 'api', to: 'client', relation: 'return', label: 'ok' },
          { from: 'api', to: 'worker', relation: 'destroy', label: 'stop' },
        ],
      },
    });
    expect(seqRel.isError, textOf(seqRel)).toBeFalsy();
    const seqSource = generatedSource(seqRel);
    expect(seqSource).toContain('client -#> api as "call"');
    expect(seqSource).toContain('api -.-> worker [create] as "spawn"');
    expect(seqSource).toContain('api -> worker as "dispatch"');
    expect(seqSource).toContain('api -.-> client as "ok"');
    expect(seqSource).toContain('api -#> worker [destroy] as "stop"');
    expect(parseInstalledDocument028(seqSource).syntax.diagnostics).toEqual([]);

    // Valid flat uml-sequence participant group emits Coral `participants` syntax, never invalid `g1 group { ... }`
    const seqGroup = await handleGenerate({
      notation: 'uml-sequence',
      spec: {
        groups: [{ id: 'backend', label: 'Backend' }],
        nodes: [
          { id: 'client', type: 'actor', label: 'Client' },
          { id: 'api', label: 'API', group: 'backend' },
          { id: 'db', label: 'DB', group: 'backend' },
        ],
        edges: [
          { from: 'client', to: 'api', relation: 'sync', label: 'get' },
          { from: 'api', to: 'db', relation: 'sync', label: 'query' },
        ],
      },
    });
    expect(seqGroup.isError, textOf(seqGroup)).toBeFalsy();
    const seqGroupSource = generatedSource(seqGroup);
    expect(seqGroupSource).toContain('backend = participants api, db [label: "Backend"]');
    expect(seqGroupSource).not.toContain('backend group {');
    expect(parseInstalledDocument028(seqGroupSource).syntax.diagnostics).toEqual([]);

    // Nested or empty groups in uml-sequence reject cleanly with mcp.generate.spec.unsupported-groups
    const nestedSeqGroup = await handleGenerate({
      notation: 'uml-sequence',
      spec: {
        groups: [
          { id: 'outer', label: 'Outer' },
          { id: 'inner', label: 'Inner', parent: 'outer' },
        ],
        nodes: [{ id: 'api', group: 'inner' }],
      },
    });
    expect(nestedSeqGroup.isError).toBe(true);
    expect(nestedSeqGroup.structuredContent.diagnostics).toContainEqual(expect.objectContaining({
      code: 'mcp.generate.spec.unsupported-groups',
    }));

    // Verification failure appends d.hint into text output
    const badSymbol = await handleGenerate({
      notation: 'architecture',
      spec: {
        nodes: [{ id: 'db', type: 'service', symbol: 'arch-databse', label: 'DB' }],
      },
    });
    expect(badSymbol.isError).toBe(true);
    expect(textOf(badSymbol)).toContain('Did you mean "arch-database"?');
  });
});
