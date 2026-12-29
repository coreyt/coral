import { deflateRawSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { runCoralCli, type CoralCliIo } from '../src/cliMain.js';
import {
  DEFAULT_CORAL_EDITOR_URL,
  MAX_CORAL_DEEPLINK_ENCODED_CHARS,
  encodeCoralDeepLink,
  formatPrCommentMarkdown,
  validateEditorBaseUrl,
} from '../src/cliDeepLink.js';

function createMemoryIo(stdinText = '', files: Record<string, string> = {}, withDeflate = true) {
  let stdout = '';
  let stderr = '';
  const written = new Map<string, string>();
  const io: CoralCliIo = {
    readStdin: async () => stdinText,
    readFileText: async (filePath) => {
      if (filePath in files) return files[filePath]!;
      if (written.has(filePath)) return written.get(filePath)!;
      throw new Error(`ENOENT: no such file "${filePath}"`);
    },
    writeFileText: async (filePath, content) => {
      written.set(filePath, content);
    },
    mkdir: async () => {},
    writeStdout: (chunk) => {
      stdout += chunk;
    },
    writeStderr: (chunk) => {
      stderr += chunk;
    },
    ...(withDeflate ? { deflateRaw: (bytes: Uint8Array) => deflateRawSync(bytes, { level: 9 }) } : {}),
  };
  return {
    io,
    written,
    getStdout: () => stdout,
    getStderr: () => stderr,
  };
}

const SAMPLE_MERMAID_FLOW = [
  'flowchart LR',
  '  start([Start]) --> work[Process Order]',
  '  work --> done([Done])',
  '',
].join('\n');

const SAMPLE_CORAL_ARCH = [
  '@diagram architecture',
  'api service as "API"',
  'db database as "DB"',
  'api -> db [reads]',
  '',
].join('\n');

describe('Short CLI flags and coral render polish', () => {
  it('supports -f, -s, -t, -d, -o, -h, -v and rejects unknown short flags with exit 2', async () => {
    const ver = createMemoryIo();
    expect(await runCoralCli(['-v'], ver.io)).toBe(0);
    expect(ver.getStdout().trim().length).toBeGreaterThan(0);

    const help = createMemoryIo();
    expect(await runCoralCli(['-h'], help.io)).toBe(0);
    expect(help.getStdout()).toContain('coral render --style anemone');
    expect(help.getStdout()).toContain('coral render --format txt');
    expect(help.getStdout()).toContain('coral guide');
    expect(help.getStdout()).toContain('coral from-mermaid');

    const rendered = createMemoryIo(SAMPLE_CORAL_ARCH);
    const code = await runCoralCli(
      ['render', '-f', 'svg', '-s', 'anemone', '-t', 'dark', '-d', 'DOWN', '-o', 'out/arch.svg'],
      rendered.io,
    );
    expect(code, rendered.getStderr()).toBe(0);
    expect(rendered.getStdout()).toBe('');
    expect(rendered.written.get('out/arch.svg')).toContain('<svg');
    expect(rendered.written.get('out/arch.svg')).toContain('anemone-shadow-sm');

    const unknownShort = createMemoryIo(SAMPLE_CORAL_ARCH);
    expect(await runCoralCli(['render', '-x', 'svg'], unknownShort.io)).toBe(2);
    expect(unknownShort.getStdout()).toBe('');
    expect(unknownShort.getStderr()).toContain('Usage error:');

    const wrongCommandShort = createMemoryIo(SAMPLE_CORAL_ARCH);
    expect(await runCoralCli(['validate', '-f', 'svg'], wrongCommandShort.io)).toBe(2);

    // Known short flags must not be swallowed as values for preceding value flags
    const swallowedStyle = createMemoryIo(SAMPLE_CORAL_ARCH);
    expect(await runCoralCli(['render', '-f', '-s'], swallowedStyle.io)).toBe(2);
    expect(swallowedStyle.getStderr()).toContain('Missing value for -f.');

    const swallowedOut = createMemoryIo(SAMPLE_CORAL_ARCH);
    expect(await runCoralCli(['render', '-o', '-f', 'svg'], swallowedOut.io)).toBe(2);
    expect(swallowedOut.getStderr()).toContain('Missing value for -o.');

    // --comment-prefix with leading dash values like "- " or "-> " must still work
    const dashPrefix = createMemoryIo(SAMPLE_CORAL_ARCH);
    expect(await runCoralCli(['render', '-f', 'txt', '--comment-prefix', '-> '], dashPrefix.io)).toBe(0);
    expect(dashPrefix.getStdout()).toContain('-> ');

    // -o - writes cleanly to stdout without creating a literal "-" file
    const dashOut = createMemoryIo(SAMPLE_CORAL_ARCH);
    expect(await runCoralCli(['render', '-f', 'svg', '-o', '-'], dashOut.io)).toBe(0);
    expect(dashOut.getStdout()).toContain('<svg');
    expect(dashOut.written.has('-')).toBe(false);
  });

  it('infers --format from --out extension in coral render and still exits 2 when both are omitted', async () => {
    for (const [outFile, expectedNeedle] of [
      ['diagram.svg', '<svg'],
      ['diagram.html', '<!doctype html>'],
      ['diagram.htm', '<!doctype html>'],
      ['diagram.txt', 'API'],
      ['diagram.ascii', 'API'],
    ] as const) {
      const mem = createMemoryIo(SAMPLE_CORAL_ARCH);
      const code = await runCoralCli(['render', '-o', outFile], mem.io);
      expect(code, `${outFile}: ${mem.getStderr()}`).toBe(0);
      expect(mem.getStdout()).toBe('');
      expect(mem.written.get(outFile)).toContain(expectedNeedle);
      if (outFile.endsWith('.ascii')) {
        expect(mem.written.get(outFile)).not.toMatch(/[┌┐└┘─│]/);
      }
    }

    const bothOmitted = createMemoryIo(SAMPLE_CORAL_ARCH);
    expect(await runCoralCli(['render'], bothOmitted.io)).toBe(2);
    expect(bothOmitted.getStdout()).toBe('');

    const unknownExt = createMemoryIo(SAMPLE_CORAL_ARCH);
    expect(await runCoralCli(['render', '-o', 'diagram.pdf'], unknownExt.io)).toBe(2);
  });

  it('defaults --profile to comment when --comment (non-none) or --comment-prefix is passed without --profile', async () => {
    const withComment = createMemoryIo(SAMPLE_CORAL_ARCH);
    expect(await runCoralCli(['render', '-f', 'txt', '--comment', 'slash'], withComment.io)).toBe(0);
    expect(withComment.getStdout()).toContain('// ');

    const withPrefix = createMemoryIo(SAMPLE_CORAL_ARCH);
    expect(await runCoralCli(['render', '-f', 'txt', '--comment-prefix', '>> '], withPrefix.io)).toBe(0);
    expect(withPrefix.getStdout()).toContain('>> ');
  });

  it('forwards -d/--direction into txt and ascii rendering across render and from-mermaid', async () => {
    for (const fmt of ['txt', 'ascii'] as const) {
      const right = createMemoryIo(SAMPLE_CORAL_ARCH);
      const down = createMemoryIo(SAMPLE_CORAL_ARCH);
      const left = createMemoryIo(SAMPLE_CORAL_ARCH);
      expect(await runCoralCli(['render', '-f', fmt, '--profile', 'comment', '-d', 'RIGHT'], right.io)).toBe(0);
      expect(await runCoralCli(['render', '-f', fmt, '--profile', 'comment', '-d', 'DOWN'], down.io)).toBe(0);
      expect(await runCoralCli(['render', '-f', fmt, '--profile', 'comment', '-d', 'LEFT'], left.io)).toBe(0);
      const rightOut = right.getStdout();
      const downOut = down.getStdout();
      const leftOut = left.getStdout();
      expect(rightOut).not.toBe(downOut);
      expect(rightOut).not.toBe(leftOut);
      expect(leftOut).not.toBe(downOut);
      // RIGHT puts API before DB on the same line; LEFT puts DB before API on the same line
      const rightLine = rightOut.split('\n').find((l) => l.includes('API') && l.includes('DB'));
      const leftLine = leftOut.split('\n').find((l) => l.includes('API') && l.includes('DB'));
      const downSameLine = downOut.split('\n').find((l) => l.includes('API') && l.includes('DB'));
      expect(rightLine, `${fmt} RIGHT horizontal`).toBeDefined();
      expect(rightLine!.indexOf('API')).toBeLessThan(rightLine!.indexOf('DB'));
      expect(leftLine, `${fmt} LEFT horizontal`).toBeDefined();
      expect(leftLine!.indexOf('DB')).toBeLessThan(leftLine!.indexOf('API'));
      expect(downSameLine, `${fmt} DOWN vertical`).toBeUndefined();
    }

    // from-mermaid pr-comment (comment profile) also honors -d RIGHT vs -d DOWN vs -d LEFT
    const prRight = createMemoryIo(SAMPLE_MERMAID_FLOW);
    const prDown = createMemoryIo(SAMPLE_MERMAID_FLOW);
    const prLeft = createMemoryIo(SAMPLE_MERMAID_FLOW);
    expect(await runCoralCli(['from-mermaid', '-f', 'pr-comment', '-d', 'RIGHT', '--no-open-url'], prRight.io)).toBe(0);
    expect(await runCoralCli(['from-mermaid', '-f', 'pr-comment', '-d', 'DOWN', '--no-open-url'], prDown.io)).toBe(0);
    expect(await runCoralCli(['from-mermaid', '-f', 'pr-comment', '-d', 'LEFT', '--no-open-url'], prLeft.io)).toBe(0);
    expect(prRight.getStdout()).not.toBe(prDown.getStdout());
    expect(prRight.getStdout()).not.toBe(prLeft.getStdout());
    expect(prLeft.getStdout()).not.toBe(prDown.getStdout());
  });
});

describe('coral from-mermaid and deterministic #coral=v1. deep link', () => {
  it('validates editor base URL strictly (rejecting javascript:, file:, query, hash, credentials)', () => {
    expect(validateEditorBaseUrl(DEFAULT_CORAL_EDITOR_URL)).toEqual({
      ok: true,
      url: 'https://coreyt.github.io/coral/',
    });
    expect(validateEditorBaseUrl('http://127.0.0.1:4173/coral/')).toEqual({
      ok: true,
      url: 'http://127.0.0.1:4173/coral/',
    });

    for (const bad of [
      'javascript:alert(1)',
      'file:///etc/passwd',
      'data:text/html,hi',
      'https://coreyt.github.io/coral/?foo=bar',
      'https://coreyt.github.io/coral/#section',
      'https://user:pass@coreyt.github.io/coral/',
      'https://example.com/a)[evil](https://evil.test)/',
      'https://example.com/path with spaces',
      ' https://coreyt.github.io/coral/',
      'https://coreyt.github.io/coral/\n',
      'https://example.com/<script>',
      'https://example.com/a\\b',
      'not-a-url',
    ]) {
      expect(validateEditorBaseUrl(bad).ok, bad).toBe(false);
    }

    // formatPrCommentMarkdown guards direct callers against unsafe editorUrl injection & CRLF
    const guarded = formatPrCommentMarkdown({
      textDiagram: 'A -> B\r\n',
      coralSource: '@diagram flowchart\r\na process as "</details>"\r\n',
      editorUrl: 'https://example.com/a)[evil](https://evil.test)/#coral=v1.abc',
    });
    expect(guarded).not.toContain('[Open in Coral Editor]');
    expect(guarded).not.toContain('[evil]');
    expect(guarded).not.toContain('A -> B\r\n');
    expect(guarded).toContain('```coral\n@diagram flowchart\r\na process as "</details>"\n```\n</details>');
  });

  it('converts Mermaid to coral, svg (default anemone), html, txt, ascii, and pr-comment with pure stdout and deep link on stderr', async () => {
    // Default coral output
    const coral = createMemoryIo(SAMPLE_MERMAID_FLOW);
    expect(await runCoralCli(['from-mermaid'], coral.io)).toBe(0);
    expect(coral.getStdout()).toContain('@diagram flowchart');
    expect(coral.getStdout()).not.toContain('Open in Coral Editor:');
    expect(coral.getStderr()).toContain(`Open in Coral Editor: ${DEFAULT_CORAL_EDITOR_URL}#coral=v1.`);

    // SVG output defaults to anemone style!
    const svg = createMemoryIo(SAMPLE_MERMAID_FLOW);
    expect(await runCoralCli(['from-mermaid', '-f', 'svg'], svg.io)).toBe(0);
    expect(svg.getStdout()).toContain('<svg');
    expect(svg.getStdout()).toContain('anemone-shadow-sm');
    expect(svg.getStderr()).toContain('#coral=v1.');

    // HTML output
    const html = createMemoryIo(SAMPLE_MERMAID_FLOW);
    expect(await runCoralCli(['from-mermaid', '-f', 'html', '-t', 'dark', '-d', 'DOWN'], html.io)).toBe(0);
    expect(html.getStdout()).toContain('<!doctype html>');
    expect(html.getStdout()).toContain('<svg');

    // txt & ascii
    const txt = createMemoryIo(SAMPLE_MERMAID_FLOW);
    expect(await runCoralCli(['from-mermaid', '-f', 'txt'], txt.io)).toBe(0);
    expect(txt.getStdout()).toContain('Process Order');

    const ascii = createMemoryIo(SAMPLE_MERMAID_FLOW);
    expect(await runCoralCli(['from-mermaid', '-f', 'ascii'], ascii.io)).toBe(0);
    expect(ascii.getStdout()).toContain('Process Order');
    expect(ascii.getStdout()).not.toMatch(/[┌┐└┘─│]/);

    // pr-comment
    const pr = createMemoryIo(SAMPLE_MERMAID_FLOW);
    expect(await runCoralCli(['from-mermaid', '-f', 'pr-comment'], pr.io)).toBe(0);
    expect(pr.getStdout()).toContain('```text');
    expect(pr.getStdout()).toContain('Process Order');
    expect(pr.getStdout()).toContain('[Open in Coral Editor](https://coreyt.github.io/coral/#coral=v1.');
    expect(pr.getStdout()).toContain('<details>');
    expect(pr.getStdout()).toContain('<summary>Coral source</summary>');
    expect(pr.getStdout()).toContain('@diagram flowchart');
  });

  it('infers format from --out extension in from-mermaid (.coral/.svg/.html/.txt/.ascii/.md)', async () => {
    for (const [outFile, needle] of [
      ['out.coral', '@diagram flowchart'],
      ['out.svg', 'anemone-shadow-sm'],
      ['OUT.SVG', 'anemone-shadow-sm'],
      ['C:\\dir\\out.svg', 'anemone-shadow-sm'],
      ['out.html', '<!doctype html>'],
      ['out.txt', 'Process Order'],
      ['out.ascii', 'Process Order'],
      ['out.md', '<details>'],
    ] as const) {
      const mem = createMemoryIo(SAMPLE_MERMAID_FLOW);
      const code = await runCoralCli(['from-mermaid', '-o', outFile], mem.io);
      expect(code, `${outFile}: ${mem.getStderr()}`).toBe(0);
      expect(mem.getStdout()).toBe('');
      expect(mem.written.get(outFile)).toContain(needle);
      if (outFile.endsWith('.ascii')) {
        expect(mem.written.get(outFile)).not.toMatch(/[┌┐└┘─│]/);
      }
    }

    // -o - writes default coral output to stdout without creating "-" file
    const dashOut = createMemoryIo(SAMPLE_MERMAID_FLOW);
    expect(await runCoralCli(['from-mermaid', '-o', '-'], dashOut.io)).toBe(0);
    expect(dashOut.getStdout()).toContain('@diagram flowchart');
    expect(dashOut.written.has('-')).toBe(false);

    // Unrecognized extension without --format exits 2
    const badExt = createMemoryIo(SAMPLE_MERMAID_FLOW);
    expect(await runCoralCli(['from-mermaid', '-o', 'out.pdf'], badExt.io)).toBe(2);
    expect(badExt.getStdout()).toBe('');
    expect(badExt.getStderr()).toContain('Usage error:');

    // Failed output write must not emit Open in Coral Editor link on stderr
    const failWrite = createMemoryIo(SAMPLE_MERMAID_FLOW);
    failWrite.io.writeFileText = async () => {
      throw new Error('EACCES: read-only');
    };
    expect(await runCoralCli(['from-mermaid', '-o', 'out.svg'], failWrite.io)).toBe(1);
    expect(failWrite.getStderr()).toContain('coral.cli.io.error');
    expect(failWrite.getStderr()).not.toContain('Open in Coral Editor:');
  });

  it('supports --print-url, --no-open-url, CompressionStream fallback, and enforces the 8 KiB encoded cap honestly', async () => {
    // --print-url writes solely the URL + newline to stdout
    const printUrl = createMemoryIo(SAMPLE_MERMAID_FLOW);
    expect(await runCoralCli(['from-mermaid', '--print-url'], printUrl.io)).toBe(0);
    expect(printUrl.getStdout()).toMatch(/^https:\/\/coreyt\.github\.io\/coral\/#coral=v1\.[A-Za-z0-9_-]+\n$/);

    // CompressionStream fallback when io.deflateRaw is omitted
    const fallbackUrl = createMemoryIo(SAMPLE_MERMAID_FLOW, {}, false);
    expect(await runCoralCli(['from-mermaid', '--print-url'], fallbackUrl.io)).toBe(0);
    expect(fallbackUrl.getStdout()).toMatch(/^https:\/\/coreyt\.github\.io\/coral\/#coral=v1\.[A-Za-z0-9_-]+\n$/);

    // --no-open-url suppresses link on stderr and in pr-comment
    const noUrl = createMemoryIo(SAMPLE_MERMAID_FLOW);
    expect(await runCoralCli(['from-mermaid', '-f', 'pr-comment', '--no-open-url'], noUrl.io)).toBe(0);
    expect(noUrl.getStdout()).not.toContain('Open in Coral Editor');
    expect(noUrl.getStderr()).not.toContain('Open in Coral Editor');

    // Combining --print-url and --no-open-url is usage error exit 2
    const conflict = createMemoryIo(SAMPLE_MERMAID_FLOW);
    expect(await runCoralCli(['from-mermaid', '--print-url', '--no-open-url'], conflict.io)).toBe(2);

    // Invalid --editor-url exits 2
    const badEditor = createMemoryIo(SAMPLE_MERMAID_FLOW);
    expect(await runCoralCli(['from-mermaid', '--editor-url', 'javascript:alert(1)'], badEditor.io)).toBe(2);

    // Oversize > 8192 encoded chars: omit link honestly, never truncate!
    const hugeLines = ['flowchart LR'];
    for (let i = 0; i < 650; i += 1) {
      // Unique pseudo-randomish labels resist deflate compression past 8 KiB
      const token = `${i.toString(36)}_${((i * 2654435761) >>> 0).toString(36)}_${((i * 1597334677) >>> 0).toString(36)}`;
      hugeLines.push(`  n${i}[Node ${token} payload ${i}] --> n${i + 1}[Next ${token}]`);
    }
    const hugeMermaid = hugeLines.join('\n') + '\n';

    const hugeCoral = createMemoryIo(hugeMermaid);
    expect(await runCoralCli(['from-mermaid'], hugeCoral.io)).toBe(0);
    expect(hugeCoral.getStdout()).toContain('@diagram flowchart');
    expect(hugeCoral.getStderr()).not.toContain('#coral=v1.');
    expect(hugeCoral.getStderr()).toMatch(/8192|limit|omitted/i);

    const hugePrintUrl = createMemoryIo(hugeMermaid);
    expect(await runCoralCli(['from-mermaid', '--print-url'], hugePrintUrl.io)).toBe(1);
    expect(hugePrintUrl.getStdout()).toBe('');
    expect(hugePrintUrl.getStderr()).toMatch(/8192|limit/i);

    // Direct encoder cap check
    const encodedCheck = await encodeCoralDeepLink(
      hugeLines.join('\n'),
      DEFAULT_CORAL_EDITOR_URL,
      (b) => deflateRawSync(b, { level: 9 }),
    );
    expect(encodedCheck.ok).toBe(false);
    expect(MAX_CORAL_DEEPLINK_ENCODED_CHARS).toBe(8192);
  });

  it('safely escapes triple backticks inside pr-comment Coral source blocks', async () => {
    const backtickMermaid = 'flowchart LR\n  a["Run ```cmd``` now"] --> b[Done]\n';
    const pr = createMemoryIo(backtickMermaid);
    expect(await runCoralCli(['from-mermaid', '-f', 'pr-comment'], pr.io)).toBe(0);
    // Should wrap with 4+ backticks so embedded triple backticks cannot break the fence
    expect(pr.getStdout()).toContain('````coral');
    expect(pr.getStdout()).toContain('\n````\n</details>');
  });

  it('accepts 0.2.24 for --target-edition and --state-target-edition', async () => {
    const flow0224 = createMemoryIo(SAMPLE_MERMAID_FLOW);
    expect(
      await runCoralCli(['from-mermaid', '--target-edition', '0.2.24'], flow0224.io),
      flow0224.getStderr(),
    ).toBe(0);
    expect(flow0224.getStdout()).toContain('@coralVersion "0.2.24"');

    const state0224 = createMemoryIo('stateDiagram-v2\n  [*] --> Active\n  Active: entry / start()\n');
    expect(
      await runCoralCli(['from-mermaid', '--state-target-edition', '0.2.24'], state0224.io),
      state0224.getStderr(),
    ).toBe(0);
    expect(state0224.getStdout()).toContain('@coralVersion "0.2.24"');
  });
});
