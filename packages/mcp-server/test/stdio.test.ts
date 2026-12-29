import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

function rpcLine(payload: Record<string, unknown>): string {
  return `${JSON.stringify(payload)}\n`;
}

describe('built MCP server', () => {
  it('ships valid MCP Registry server.json matching package.json', () => {
    const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
    const serverJson = JSON.parse(readFileSync(new URL('../server.json', import.meta.url), 'utf8'));
    expect(pkg.mcpName).toBe('io.github.coreyt/coral');
    expect(pkg.files).toContain('server.json');
    expect(serverJson.$schema).toBe('https://static.modelcontextprotocol.io/schemas/2025-12-11/server.schema.json');
    expect(serverJson.name).toBe(pkg.mcpName);
    expect(serverJson.version).toBe(pkg.version);
    expect(serverJson.description.length).toBeGreaterThan(0);
    expect(serverJson.description.length).toBeLessThanOrEqual(100);
    expect(serverJson.packages[0]).toMatchObject({
      registryType: 'npm',
      identifier: pkg.name,
      version: pkg.version,
      transport: { type: 'stdio' },
    });
  });

  it('starts on stdio and identifies itself as Coral', ({ skip }) => {
    const entry = fileURLToPath(new URL('../dist/index.js', import.meta.url));
    const child = spawnSync(process.execPath, [entry], { input: '', encoding: 'utf8' });
    if ((child.error as NodeJS.ErrnoException | undefined)?.code === 'EPERM') {
      skip('The local sandbox blocks child processes; CI executes this test.');
    }
    expect(child.status).toBe(0);
    expect(child.stderr).toContain('Coral MCP Server running on stdio');
  });

  it('serves all nine tools over real stdio JSON-RPC including 0.2.21 features', ({ skip }) => {
    const entry = fileURLToPath(new URL('../dist/index.js', import.meta.url));
    const state0221 = [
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
    const requests = [
      rpcLine({
        jsonrpc: '2.0',
        id: 1,
        method: 'initialize',
        params: {
          protocolVersion: '2025-03-26',
          capabilities: {},
          clientInfo: { name: 'slice70-test', version: '1.0.0' },
        },
      }),
      rpcLine({ jsonrpc: '2.0', method: 'notifications/initialized' }),
      rpcLine({ jsonrpc: '2.0', id: 2, method: 'tools/list' }),
      rpcLine({ jsonrpc: '2.0', id: 3, method: 'tools/call', params: { name: 'coral_validate', arguments: { content: state0221 } } }),
      rpcLine({ jsonrpc: '2.0', id: 4, method: 'tools/call', params: { name: 'coral_check_conformance', arguments: { content: state0221 } } }),
      rpcLine({ jsonrpc: '2.0', id: 5, method: 'tools/call', params: { name: 'coral_explain', arguments: { content: state0221, level: 'detailed' } } }),
      rpcLine({ jsonrpc: '2.0', id: 6, method: 'tools/call', params: { name: 'coral_layout', arguments: { content: state0221 } } }),
      rpcLine({ jsonrpc: '2.0', id: 7, method: 'tools/call', params: { name: 'coral_render', arguments: { content: state0221, options: { format: 'svg', style: 'anemone' } } } }),
      rpcLine({
        jsonrpc: '2.0',
        id: 8,
        method: 'tools/call',
        params: {
          name: 'coral_convert',
          arguments: {
            content: 'erDiagram\n  USER {\n    uuid id PK "primary key"\n  }\n',
            from: 'mermaid',
            to: 'json',
            targetEdition: '0.2.21',
          },
        },
      }),
      rpcLine({
        jsonrpc: '2.0',
        id: 9,
        method: 'tools/call',
        params: {
          name: 'coral_generate',
          arguments: {
            description: 'A system with Orders Service, Orders Database',
            notation: 'infrastructure',
            edition: '0.2.21',
          },
        },
      }),
      rpcLine({
        jsonrpc: '2.0',
        id: 10,
        method: 'tools/call',
        params: {
          name: 'coral_plan_snapshot',
          arguments: { source: state0221 },
        },
      }),
    ].join('');

    const child = spawnSync(process.execPath, [entry], {
      input: requests,
      encoding: 'utf8',
      maxBuffer: 20 * 1024 * 1024,
    });
    if ((child.error as NodeJS.ErrnoException | undefined)?.code === 'EPERM') {
      skip('The local sandbox blocks child processes; CI executes this test.');
    }
    expect(child.status, child.stderr).toBe(0);
    const messages = child.stdout
      .trim()
      .split('\n')
      .filter(Boolean)
      .map((line) => JSON.parse(line) as { id?: number; result?: Record<string, unknown>; error?: unknown });
    const byId = new Map(messages.filter((m) => typeof m.id === 'number').map((m) => [m.id!, m]));
    expect(byId.get(1)?.error).toBeUndefined();
    const tools = (byId.get(2)?.result?.tools as Array<{ name: string }>).map((t) => t.name);
    expect(tools).toHaveLength(9);
    expect(tools).toEqual(expect.arrayContaining([
      'coral_generate', 'coral_validate', 'coral_convert',
      'coral_layout', 'coral_render', 'coral_explain', 'coral_check_conformance',
      'coral_plan_snapshot', 'coral_apply_plan',
    ]));
    for (const id of [3, 4, 5, 6, 7, 8, 9, 10]) {
      const res = byId.get(id)?.result;
      expect(res, `rpc id=${id}`).toBeDefined();
      expect(res?.isError, `rpc id=${id}: ${JSON.stringify(res)}`).toBeFalsy();
    }
    expect(JSON.stringify(byId.get(3)?.result)).toContain('Summary: 4 nodes, 2 edges');
    expect(JSON.stringify(byId.get(5)?.result)).toContain('entry: start()');
    expect(JSON.stringify(byId.get(7)?.result)).toContain('<svg');
    expect(JSON.stringify(byId.get(8)?.result)).toContain('"4.0.0"');
    expect(JSON.stringify(byId.get(9)?.result)).toContain('@diagram infrastructure');
    expect(byId.get(10)?.result?.structuredContent).toMatchObject({ ok: true, status: 'ready' });

    const snap = byId.get(10)!.result!.structuredContent as {
      revision: string;
      snapshot: { snapshot: string };
    };
    const applyRequests = [
      rpcLine({
        jsonrpc: '2.0',
        id: 1,
        method: 'initialize',
        params: {
          protocolVersion: '2025-03-26',
          capabilities: {},
          clientInfo: { name: 'slice30-apply-test', version: '1.0.0' },
        },
      }),
      rpcLine({ jsonrpc: '2.0', method: 'notifications/initialized' }),
      rpcLine({
        jsonrpc: '2.0',
        id: 2,
        method: 'tools/call',
        params: {
          name: 'coral_apply_plan',
          arguments: {
            source: state0221,
            expectedRevision: snap.revision,
            plan: {
              protocol: 'coral-plan/1',
              snapshot: snap.snapshot.snapshot,
              kind: 'plan',
              operations: [
                { id: 'o1', op: 'entity.label.set', target: { existing: 'n3' }, value: 'Running' },
              ],
            },
          },
        },
      }),
    ].join('');
    const applyChild = spawnSync(process.execPath, [entry], {
      input: applyRequests,
      encoding: 'utf8',
      maxBuffer: 20 * 1024 * 1024,
    });
    if ((applyChild.error as NodeJS.ErrnoException | undefined)?.code === 'EPERM') {
      skip('The local sandbox blocks child processes; CI executes this test.');
    }
    expect(applyChild.status, applyChild.stderr).toBe(0);
    const applyMessages = applyChild.stdout
      .trim()
      .split('\n')
      .filter(Boolean)
      .map((line) => JSON.parse(line) as { id?: number; result?: Record<string, unknown> });
    const applyReply = applyMessages.find((m) => m.id === 2)?.result;
    expect(applyReply?.isError).toBe(false);
    expect(applyReply?.structuredContent).toMatchObject({ ok: true, status: 'applied' });
    expect((applyReply?.structuredContent as { source: string }).source).toContain('Run state as "Running"');
  });
});
