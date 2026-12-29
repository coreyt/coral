import { spawnSync } from 'node:child_process';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { renderText } from '../src/textRenderer/index.js';
import { CHARACTER_GLYPH_ROLES_028, FONT_SHA_BY_FACE_029 } from '../src/characterGlyphRoles028.js';
import { CLI_VERSION, runCoralCli, type CoralCliIo } from '../src/cliMain.js';

function createMemoryIo(stdinText: string, files: Record<string, string> = {}) {
  let stdout = '';
  let stderr = '';
  const io: CoralCliIo = {
    readStdin: async () => stdinText,
    readFileText: async (filePath) => {
      if (filePath in files) return files[filePath]!;
      throw new Error(`ENOENT: no such file "${filePath}"`);
    },
    writeStdout: (chunk) => {
      stdout += chunk;
    },
    writeStderr: (chunk) => {
      stderr += chunk;
    },
  };
  return {
    io,
    getStdout: () => stdout,
    getStderr: () => stderr,
  };
}

const VALID_ARCH_028 = [
  '@diagram architecture',
  'api service as "API"',
  'db database as "Database"',
  'api -> db [reads]',
  '',
].join('\n');

const VALID_STATE_0217 = [
  '@diagram uml-state',
  '@coralVersion "0.2.17"',
  's initial',
  'Active composite as "Active" {',
  '  i initial',
  '  Run state as "Run"',
  '  i -> Run',
  '}',
  'done final',
  's -> Active',
  'Active -> done',
  '',
].join('\n');

describe('Coral CLI (bin.coral on @coral-viz/render)', () => {
  it('prints help and version with exit code 0', async () => {
    const help = createMemoryIo('');
    expect(await runCoralCli(['--help'], help.io)).toBe(0);
    expect(help.getStdout()).toContain('coral validate');
    expect(help.getStderr()).toBe('');

    const ver = createMemoryIo('');
    expect(await runCoralCli(['--version'], ver.io)).toBe(0);
    expect(ver.getStdout().trim()).toBe(CLI_VERSION);
    expect(ver.getStderr()).toBe('');
  });

  it('returns exit code 2 and empty stdout on invalid command usage', async () => {
    for (const argv of [
      [],
      ['bogus'],
      ['validate', '--unknown'],
      ['validate', 'a.coral', 'b.coral'],
      ['render'],
      ['render', '--format', 'pdf'],
      ['render', '--format', 'svg', '--style', 'neon'],
      ['render', '--format', 'svg', '--theme', 'sepia'],
      ['render', '--format', 'ascii', '--columns', '30'],
      ['convert', '--from', 'yaml', '--to', 'coral'],
      ['convert', '--from', 'mermaid', '--to', 'svg'],
    ]) {
      const mem = createMemoryIo('');
      const code = await runCoralCli(argv, mem.io);
      expect(code, `argv=${argv.join(' ')}`).toBe(2);
      expect(mem.getStdout()).toBe('');
      expect(mem.getStderr()).toContain('Usage error:');
    }
  });

  it('validates saved Coral from stdin, "-", and file path with empty stdout on success', async () => {
    const fromStdin = createMemoryIo(VALID_ARCH_028);
    expect(await runCoralCli(['validate'], fromStdin.io)).toBe(0);
    expect(fromStdin.getStdout()).toBe('');
    expect(fromStdin.getStderr()).toBe('');

    const fromDash = createMemoryIo(VALID_STATE_0217);
    expect(await runCoralCli(['validate', '-'], fromDash.io)).toBe(0);
    expect(fromDash.getStdout()).toBe('');
    expect(fromDash.getStderr()).toBe('');

    const fromFile = createMemoryIo('', { 'sample.coral': VALID_ARCH_028 });
    expect(await runCoralCli(['validate', 'sample.coral'], fromFile.io)).toBe(0);
    expect(fromFile.getStdout()).toBe('');
    expect(fromFile.getStderr()).toBe('');
  });

  it('reports diagnostics on stderr and exit 1 for invalid Coral or missing file', async () => {
    const bad = createMemoryIo('api service\n');
    expect(await runCoralCli(['validate'], bad.io)).toBe(1);
    expect(bad.getStdout()).toBe('');
    expect(bad.getStderr()).toContain('header.diagram.required');

    const missing = createMemoryIo('');
    expect(await runCoralCli(['validate', 'missing.coral'], missing.io)).toBe(1);
    expect(missing.getStdout()).toBe('');
    expect(missing.getStderr()).toContain('coral.cli.io.error');
  });

  it('renders SVG, standalone HTML, and ASCII to stdout cleanly', async () => {
    const svg = createMemoryIo(VALID_STATE_0217);
    expect(await runCoralCli(['render', '--format', 'svg', '--style', 'anemone'], svg.io)).toBe(0);
    expect(svg.getStdout()).toContain('<svg');
    expect(svg.getStdout()).toContain('Active');

    const html = createMemoryIo(VALID_ARCH_028);
    expect(await runCoralCli(['render', '--format', 'html', '--style', 'hifi', '--theme', 'dark'], html.io)).toBe(0);
    expect(html.getStdout()).toContain('<!doctype html>');
    expect(html.getStdout()).toContain('<svg');

    // Parrotfish classic preset via --style parrotfish and --style pf (spatial + UML + HTML)
    const pfArch = createMemoryIo(VALID_ARCH_028);
    expect(await runCoralCli(['render', '--format', 'svg', '--style', 'parrotfish'], pfArch.io)).toBe(0);
    expect(pfArch.getStdout()).toContain('fill="#ececff"');
    expect(pfArch.getStdout()).toContain('stroke="#9370db"');

    const pfState = createMemoryIo(VALID_STATE_0217);
    expect(await runCoralCli(['render', '--format', 'svg', '--style', 'pf', '--theme', 'light'], pfState.io)).toBe(0);
    expect(pfState.getStdout()).toContain('fill="#fefece"');
    expect(pfState.getStdout()).toContain('stroke="#a80036"');
    expect(pfState.getStdout()).toContain('fill="#222222"');

    const pfHtml = createMemoryIo(VALID_ARCH_028);
    expect(await runCoralCli(['render', '--format', 'html', '--style', 'pf', '--theme', 'dark'], pfHtml.io)).toBe(0);
    expect(pfHtml.getStdout()).toContain('<!doctype html>');
    expect(pfHtml.getStdout()).toContain('stroke="#81b1db"');

    const asciiFlow = [
      '@diagram flowchart',
      'start terminal [variant: "start"] as "Start"',
      'work process as "Process"',
      'done terminal [variant: "end"] as "Done"',
      'start -> work',
      'work -> done',
      '',
    ].join('\n');
    const ascii = createMemoryIo(asciiFlow);
    expect(await runCoralCli(['render', '--format', 'ascii', '--columns', '80'], ascii.io)).toBe(0);
    expect(ascii.getStdout()).toContain('Start');
    expect(ascii.getStdout()).toContain('Process');
  });

  it('emits zero partial stdout when render fails on invalid source or unsupported target', async () => {
    const badSvg = createMemoryIo('not coral source');
    expect(await runCoralCli(['render', '--format', 'svg'], badSvg.io)).toBe(1);
    expect(badSvg.getStdout()).toBe('');
    expect(badSvg.getStderr().length).toBeGreaterThan(0);

    const legacyStateSvg = createMemoryIo('@diagram uml-state\ns initial\nIdle state\nf final\ns -> Idle\nIdle -> f\n');
    expect(await runCoralCli(['render', '--format', 'svg'], legacyStateSvg.io)).toBe(1);
    expect(legacyStateSvg.getStdout()).toBe('');
    expect(legacyStateSvg.getStderr()).toContain('character-only');

    const badText = createMemoryIo('@diagram flowchart\na -> missing\n');
    expect(await runCoralCli(['render', '--format', 'ascii'], badText.io)).toBe(1);
    expect(badText.getStdout()).toBe('');
    expect(badText.getStderr().length).toBeGreaterThan(0);
  });

  it('converts Coral-to-Coral byte-identically, Coral-to-JSON as GraphIR 4, and Top-5 Mermaid to Coral', async () => {
    const exactBytes = '// preserve comment\n' + VALID_ARCH_028;
    const coralToCoral = createMemoryIo(exactBytes);
    expect(await runCoralCli(['convert', '--from', 'coral', '--to', 'coral'], coralToCoral.io)).toBe(0);
    expect(coralToCoral.getStdout()).toBe(exactBytes);
    expect(coralToCoral.getStderr()).toBe('');

    const coralToJson = createMemoryIo(VALID_ARCH_028);
    expect(await runCoralCli(['convert', '--from', 'auto', '--to', 'json'], coralToJson.io)).toBe(0);
    const parsedJson = JSON.parse(coralToJson.getStdout());
    expect(parsedJson.version).toBe('4.0.0');

    const mermaidSeq = 'sequenceDiagram\n  Alice->>Bob: Hello\n  Bob-->>Alice: Hi\n';
    const seqConvert = createMemoryIo(mermaidSeq);
    expect(await runCoralCli(['convert', '--from', 'mermaid', '--to', 'coral'], seqConvert.io)).toBe(0);
    expect(seqConvert.getStdout()).toContain('@diagram uml-sequence');
    expect(seqConvert.getStderr()).toBe('');

    // Lossy flowchart reports loss on stderr and fails in --strict
    const cylinderFlow = 'flowchart LR\n  api[API] --> db[(DB)]\n';
    const bestEffort = createMemoryIo(cylinderFlow);
    expect(await runCoralCli(['convert', '--from', 'auto', '--to', 'coral'], bestEffort.io)).toBe(0);
    expect(bestEffort.getStdout()).toContain('@diagram flowchart');
    expect(bestEffort.getStderr()).toContain('warning');

    const strictLoss = createMemoryIo(cylinderFlow);
    expect(await runCoralCli(['convert', '--from', 'mermaid', '--to', 'coral', '--strict'], strictLoss.io)).toBe(1);
    expect(strictLoss.getStdout()).toBe('');
    expect(strictLoss.getStderr().length).toBeGreaterThan(0);
  });

  it('refuses unavailable writers and unsupported Mermaid diagrams cleanly with empty stdout', async () => {
    const dotToCoral = createMemoryIo('digraph G { a -> b; }\n');
    expect(await runCoralCli(['convert', '--from', 'dot', '--to', 'coral'], dotToCoral.io)).toBe(1);
    expect(dotToCoral.getStdout()).toBe('');
    expect(dotToCoral.getStderr()).toContain('coral.cli.writer.unavailable');

    const dotToJson = createMemoryIo('digraph G { a -> b; }\n');
    expect(await runCoralCli(['convert', '--from', 'dot', '--to', 'json'], dotToJson.io)).toBe(0);
    expect(JSON.parse(dotToJson.getStdout()).nodes.length).toBe(2);

    const gantt = createMemoryIo('gantt\n  title Plan\n  section A\n  Task :a1, 2026-01-01, 5d\n');
    expect(await runCoralCli(['convert', '--from', 'mermaid', '--to', 'coral'], gantt.io)).toBe(1);
    expect(gantt.getStdout()).toBe('');
    expect(gantt.getStderr()).toContain('mermaid.diagram.unsupported');
  });

  it('runs the built dist/cli.js entrypoint over real stdin redirection and file paths', async () => {
    const cliEntry = resolve(import.meta.dirname, '../dist/cli.js');
    const dir = await mkdtemp(join(tmpdir(), 'coral-cli-test-'));
    try {
      const filePath = join(dir, 'sample.coral');
      await writeFile(filePath, VALID_ARCH_028, 'utf8');

      const fromFile = spawnSync(process.execPath, [cliEntry, 'validate', filePath], { encoding: 'utf8' });
      expect(fromFile.status).toBe(0);
      expect(fromFile.stdout).toBe('');

      const fromStdin = spawnSync(process.execPath, [cliEntry, 'render', '--format', 'svg'], {
        input: VALID_ARCH_028,
        encoding: 'utf8',
      });
      expect(fromStdin.status).toBe(0);
      expect(fromStdin.stdout).toContain('<svg');
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });
});


it('matches the text API for all three charsets and custom page dimensions', async () => {
  const capability = { profile: 'monotrue-v1', selected: true, face: 'Regular',
    fontSha256: FONT_SHA_BY_FACE_029.Regular, validatedRoles: Object.keys(CHARACTER_GLYPH_ROLES_028) } as const;
  for (const charset of ['ascii', 'utf8-box', 'monotrue-v1'] as const) {
    const memory = createMemoryIo(VALID_ARCH_028, { 'font.json': JSON.stringify(capability) });
    const code = await runCoralCli(['render', '--format', 'txt', '--charset', charset,
      '--page-width', '50', '--page-height', '30', '--monotrue-capability', 'font.json'], memory.io);
    expect(code, memory.getStderr()).toBe(0);
    expect(memory.getStdout()).toBe((await renderText(VALID_ARCH_028,
      { charset, pageWidth: 50, pageHeight: 30, monoTrue: capability })).text);
  }
  const invalid = createMemoryIo(VALID_ARCH_028, { 'font.json': '{' });
  expect(await runCoralCli(['render', '--format', 'txt', '--monotrue-capability', 'font.json'], invalid.io)).toBe(1);
  expect(invalid.getStdout()).toBe('');
});

describe('Slice 20 CLI .coral.json refusal and categorized Mermaid conversion loss', () => {
  const WORKSPACE_DOC = JSON.stringify({
    schemaVersion: '1.0.0',
    metadata: { name: 'Orders', created: '2026-01-01T00:00:00Z', modified: '2026-01-01T00:00:00Z' },
    content: { format: 'dsl', dslType: 'coral', text: VALID_ARCH_028 },
    settings: { notation: 'architecture', layout: { algorithm: 'layered', direction: 'RIGHT' } },
  }, null, 2);

  const WORKSPACE_GRAPH_IR = JSON.stringify({
    schemaVersion: '1.0.0',
    metadata: { name: 'Graph', created: '2026-01-01T00:00:00Z', modified: '2026-01-01T00:00:00Z' },
    content: { format: 'graph-ir', graphIR: { version: '3.0.0', id: 'g', nodes: [], edges: [] } },
    settings: { notation: 'flowchart', layout: { algorithm: 'layered', direction: 'DOWN' } },
  }, null, 2);

  const EXPECTED_MSG =
    'error [coral.cli.workspace-json.unsupported] (1:1): Workspace JSON (.coral.json) files contain editor state, not raw .coral source. Save or copy raw .coral source from the editor (Ctrl/Cmd+S) before running coral validate, coral render, or coral convert.';

  it('refuses .coral.json workspace files across validate, render (svg/html/ascii/txt), and convert --from auto with exit 1 and empty stdout', async () => {
    for (const [label, args] of [
      ['validate file', ['validate', 'orders.coral.json']],
      ['validate stdin', ['validate']],
      ['convert --from auto file', ['convert', '--from', 'auto', '--to', 'coral', 'orders.coral.json']],
      ['convert --from auto stdin', ['convert', '--from', 'auto', '--to', 'json']],
      ['render svg file', ['render', '--format', 'svg', 'orders.coral.json']],
      ['render svg stdin', ['render', '--format', 'svg']],
      ['render html file', ['render', '--format', 'html', 'orders.coral.json']],
      ['render ascii file', ['render', '--format', 'ascii', 'orders.coral.json']],
      ['render ascii stdin', ['render', '--format', 'ascii']],
      ['render txt file', ['render', '--format', 'txt', 'orders.coral.json']],
    ] as Array<[string, string[]]>) {
      const mem = createMemoryIo(WORKSPACE_DOC, { 'orders.coral.json': WORKSPACE_DOC });
      const code = await runCoralCli(args, mem.io);
      expect(code, label).toBe(1);
      expect(mem.getStdout(), label).toBe('');
      expect(mem.getStderr(), label).toContain(EXPECTED_MSG);
    }

    const graphDoc = createMemoryIo(WORKSPACE_GRAPH_IR, { 'graph.coral.json': WORKSPACE_GRAPH_IR });
    expect(await runCoralCli(['render', '--format', 'txt', 'graph.coral.json'], graphDoc.io)).toBe(1);
    expect(graphDoc.getStdout()).toBe('');
    expect(graphDoc.getStderr()).toContain('coral.cli.workspace-json.unsupported');
  });

  it('reports categorized [semantic]/[layout]/[cosmetic] summaries on stderr for Mermaid conversions including info-only omissions', async () => {
    const infoOnly = createMemoryIo([
      'flowchart LR',
      '  accTitle: Billing',
      '  order-api[Orders API] --> pay-svc[Payments]',
    ].join('\n'));
    expect(await runCoralCli(['convert', '--from', 'mermaid', '--to', 'coral'], infoOnly.io)).toBe(0);
    expect(infoOnly.getStdout()).toContain('@diagram flowchart');
    expect(infoOnly.getStderr()).toContain('[cosmetic]');
    expect(infoOnly.getStderr()).toContain('3 cosmetic');
    expect(infoOnly.getStderr()).not.toContain('0 loss');

    const layoutLoss = createMemoryIo([
      'flowchart LR',
      '  subgraph sg',
      '    direction TB',
      '    A --> B',
      '  end',
    ].join('\n'));
    expect(await runCoralCli(['convert', '--from', 'mermaid', '--to', 'coral'], layoutLoss.io)).toBe(0);
    expect(layoutLoss.getStdout()).toContain('@diagram flowchart');
    expect(layoutLoss.getStderr()).toContain('[layout]');
    expect(layoutLoss.getStderr()).toContain('1 layout');

    const mixedLoss = createMemoryIo([
      'flowchart LR',
      '  subgraph sg',
      '    direction TB',
      '    api[API] --> db[(DB)]',
      '  end',
      '  click api "https://example.com"',
    ].join('\n'));
    expect(await runCoralCli(['convert', '--from', 'mermaid', '--to', 'coral'], mixedLoss.io)).toBe(0);
    expect(mixedLoss.getStdout()).toContain('@diagram flowchart');
    expect(mixedLoss.getStderr()).toContain('[semantic]');
    expect(mixedLoss.getStderr()).toContain('[layout]');
    expect(mixedLoss.getStderr()).toContain('[cosmetic]');
    expect(mixedLoss.getStderr()).toContain('1 semantic, 1 layout, 1 cosmetic');
  });

  it('unifies coral convert --from mermaid --to json with --to coral | --from coral --to json across Top-5 diagrams, falls back for architecture-beta, and refuses timeline', async () => {
    const cases: Array<{ name: string; input: string; extraArgs: string[] }> = [
      { name: 'flowchart', input: 'flowchart LR\n  A[Alpha] --> B[Beta]\n', extraArgs: [] },
      { name: 'sequence', input: 'sequenceDiagram\n  Alice->>Bob: Hello\n  Bob-->>Alice: Hi\n', extraArgs: [] },
      { name: 'class', input: 'classDiagram\n  class Order {\n    +String id\n  }\n', extraArgs: ['--target-edition', '0.2.21'] },
      { name: 'class-0224', input: 'classDiagram\n  class Order {\n    +String id\n  }\n', extraArgs: ['--target-edition', '0.2.24'] },
      { name: 'er', input: 'erDiagram\n  USER {\n    uuid id PK "primary key"\n  }\n  ORDER {\n    uuid id PK\n  }\n  USER ||--o{ ORDER : places\n', extraArgs: ['--target-edition', '0.2.21'] },
      { name: 'state-0217', input: 'stateDiagram-v2\n  [*] --> Active\n  Active --> Done\n', extraArgs: ['--state-target-edition', '0.2.17'] },
      { name: 'state-0221', input: 'stateDiagram-v2\n  [*] --> Active\n  Active: entry / start()\n', extraArgs: ['--state-target-edition', '0.2.21'] },
      { name: 'state-0224', input: 'stateDiagram-v2\n  [*] --> Active\n  Active: entry / start()\n', extraArgs: ['--state-target-edition', '0.2.24'] },
    ];
    for (const c of cases) {
      const direct = createMemoryIo(c.input);
      expect(await runCoralCli(['convert', '--from', 'mermaid', '--to', 'json', ...c.extraArgs], direct.io), `${c.name}: ${direct.getStderr()}`).toBe(0);

      const toCoral = createMemoryIo(c.input);
      expect(await runCoralCli(['convert', '--from', 'mermaid', '--to', 'coral', ...c.extraArgs], toCoral.io), `${c.name} coral`).toBe(0);

      const twoStep = createMemoryIo(toCoral.getStdout());
      expect(await runCoralCli(['convert', '--from', 'coral', '--to', 'json'], twoStep.io), `${c.name} two-step: ${twoStep.getStderr()}`).toBe(0);

      expect(direct.getStdout(), `${c.name} JSON parity`).toBe(twoStep.getStdout());
      expect(JSON.parse(direct.getStdout()).version, c.name).toBe('4.0.0');
    }

    // Strict refusal parity
    const lossy = 'flowchart LR\n  api[API] --> db[(DB)]\n';
    const strictJson = createMemoryIo(lossy);
    expect(await runCoralCli(['convert', '--from', 'mermaid', '--to', 'json', '--strict'], strictJson.io)).toBe(1);
    expect(strictJson.getStdout()).toBe('');

    // Non-transpiled Mermaid with a matching Coral notation falls back to GraphIR 3
    const block = createMemoryIo('block-beta\n  A["Frontend"] --> B["Backend"]\n');
    expect(await runCoralCli(['convert', '--from', 'mermaid', '--to', 'json'], block.io), block.getStderr()).toBe(0);
    expect(JSON.parse(block.getStdout()).version).toBe('3.0.0');

    // Mermaid types without a matching native Coral notation are refused cleanly
    const timeline = createMemoryIo('timeline\n  title Roadmap\n  2026 : Launch\n');
    expect(await runCoralCli(['convert', '--from', 'mermaid', '--to', 'json'], timeline.io)).toBe(1);
    expect(timeline.getStdout()).toBe('');
    expect(timeline.getStderr()).toContain('mermaid.diagram.unsupported');
  });

  it('renders 0.2.21 uml-state behaviors through the CLI display seam', async () => {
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
      '',
    ].join('\n');
    const rendered = createMemoryIo(state0221);
    expect(await runCoralCli(['render', '--format', 'svg', '--style', 'anemone'], rendered.io), rendered.getStderr()).toBe(0);
    expect(rendered.getStdout()).toContain('<svg');
    expect(rendered.getStdout()).toContain('entry / start()');
  });

  it('surfaces single-line @coralVersion fixes in coral validate and uml-state SVG render', async () => {
    for (const [label, source, expectedVersion] of [
      ['unpinned infrastructure', '@diagram infrastructure\nweb compute as "Web"\n', '0.2.24'],
      ['unpinned erd', '@diagram erd\nusers entity\n', '0.2.24'],
      ['unpinned technology field', '@diagram architecture\na service [technology: "Go"]\n', '0.2.21'],
      ['unpinned uml-state composite', '@diagram uml-state\nActive composite {\n  Idle state\n}\n', '0.2.21'],
    ] as const) {
      const mem = createMemoryIo(source);
      expect(await runCoralCli(['validate'], mem.io), label).toBe(1);
      expect(mem.getStderr(), label).toContain(`@coralVersion "${expectedVersion}"`);
    }

    const unpinnedState = createMemoryIo('@diagram uml-state\ns initial\nc choice\nh history\nf final\ns -> c\nc -> h\nh -> f\n');
    expect(await runCoralCli(['render', '--format', 'svg'], unpinnedState.io)).toBe(1);
    expect(unpinnedState.getStderr()).toContain('render.capability.character-only-edition');
    expect(unpinnedState.getStderr()).toContain('@coralVersion "0.2.21"');
  });
});
