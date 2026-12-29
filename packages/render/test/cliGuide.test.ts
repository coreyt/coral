import { describe, expect, it } from 'vitest';
import { getAllNotations, notationRegistry, renderText } from '../src/index.js';
import {
  runCoralCli,
  validateSavedCoralSource,
  renderSavedCoralSvgOrHtml,
  type CoralCliIo,
} from '../src/cliMain.js';
import { buildNotationGuide, buildNotationList } from '../src/cliGuide.js';

function createMemoryIo(stdinText = '', files: Record<string, string> = {}) {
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

describe('coral guide CLI command', () => {
  it('lists all 13 notations with no arguments and with --list, with zero C4 mentions', async () => {
    const allNotations = getAllNotations();
    expect(allNotations).toHaveLength(13);

    for (const argv of [['guide'], ['guide', '--list']]) {
      const mem = createMemoryIo();
      const code = await runCoralCli(argv, mem.io);
      expect(code, `argv=${argv.join(' ')} stderr=${mem.getStderr()}`).toBe(0);
      expect(mem.getStderr()).toBe('');
      const out = mem.getStdout();
      for (const notation of allNotations) {
        expect(out).toContain(notation.id);
        expect(out).toContain(notation.name);
      }
      expect(out).not.toMatch(/\bC4\b/i);
    }

    const listJson = createMemoryIo();
    expect(await runCoralCli(['guide', '--list', '--json'], listJson.io)).toBe(0);
    const parsed = JSON.parse(listJson.getStdout()) as {
      notations: Array<{ id: string; name: string; defaultEdition: string; description: string }>;
    };
    expect(parsed.notations).toHaveLength(13);
    expect(parsed.notations.map((n) => n.id)).toEqual(allNotations.map((n) => n.id));
    expect(listJson.getStdout()).not.toMatch(/\bC4\b/i);
  });

  it('derives guide vocabulary strictly from notationRegistry.getVocabulary across all 13 notations and editions', async () => {
    const allNotations = getAllNotations();
    expect(buildNotationList()).toHaveLength(13);

    for (const notation of allNotations) {
      const expectedVocab = notationRegistry.getVocabulary(notation.id, '0.2.21')!;
      const guide = buildNotationGuide(notation.id, '0.2.21');
      expect(guide).toBeDefined();
      expect(guide!.id).toBe(notation.id);
      expect(guide!.nodeTypes).toEqual(expectedVocab.nodeTypes);
      expect(guide!.containerTypes).toEqual(expectedVocab.containerTypes);
      expect(guide!.relations).toEqual(expectedVocab.relations);
      expect(guide!.symbols).toEqual(expectedVocab.symbols);
      expect(guide!.symbolVariants).toEqual(expectedVocab.symbolVariants);

      const cliText = createMemoryIo();
      expect(await runCoralCli(['guide', notation.id], cliText.io)).toBe(0);
      expect(cliText.getStderr()).toBe('');
      expect(cliText.getStdout()).toContain(notation.id);
      expect(cliText.getStdout()).toContain(`@diagram ${notation.id}`);
      expect(cliText.getStdout()).not.toMatch(/\bC4\b/i);

      const cliJson = createMemoryIo();
      expect(await runCoralCli(['guide', notation.id, '--json'], cliJson.io)).toBe(0);
      const parsed = JSON.parse(cliJson.getStdout()) as {
        id: string;
        edition: string;
        nodeTypes: string[];
        containerTypes: string[];
        relations: string[];
        symbols: string[];
        symbolVariants: Record<string, string[]>;
        snippet: string;
      };
      expect(parsed.id).toBe(notation.id);
      expect(parsed.edition).toBe('0.2.24');
      expect(parsed.snippet).toContain('@coralVersion "0.2.24"');
      expect(parsed.nodeTypes).toEqual([...expectedVocab.nodeTypes]);
      expect(parsed.containerTypes).toEqual([...expectedVocab.containerTypes]);
      expect(parsed.relations).toEqual([...expectedVocab.relations]);
      expect(parsed.symbols).toEqual([...expectedVocab.symbols]);
      expect(cliJson.getStdout()).not.toMatch(/\bC4\b/i);
    }

    // Explicit --edition 0.2.24 preserves edition 0.2.24 (reusing 0.2.21 catalog vocabulary)
    const arch0224 = createMemoryIo();
    expect(await runCoralCli(['guide', 'architecture', '--edition', '0.2.24', '--json'], arch0224.io)).toBe(0);
    const parsed0224 = JSON.parse(arch0224.getStdout()) as {
      edition: string;
      nodeTypes: string[];
      snippet?: string;
    };
    expect(parsed0224.edition).toBe('0.2.24');
    expect(parsed0224.nodeTypes).toEqual([...notationRegistry.getVocabulary('architecture', '0.2.21')!.nodeTypes]);
    expect(parsed0224.snippet).toContain('@coralVersion "0.2.24"');
    expect(validateSavedCoralSource(parsed0224.snippet!).valid).toBe(true);

    // Explicit --edition 0.2.21 stays pinned to 0.2.21
    const arch0221 = createMemoryIo();
    expect(await runCoralCli(['guide', 'architecture', '--edition', '0.2.21', '--json'], arch0221.io)).toBe(0);
    const parsed0221 = JSON.parse(arch0221.getStdout()) as {
      edition: string;
      snippet?: string;
    };
    expect(parsed0221.edition).toBe('0.2.21');
    expect(parsed0221.snippet).toContain('@coralVersion "0.2.21"');

    // Edition override reflects exact vocabulary and accurate 0.2.8/0.2.9 snippets
    const arch028 = createMemoryIo();
    expect(await runCoralCli(['guide', 'architecture', '--edition', '0.2.8', '--json'], arch028.io)).toBe(0);
    const parsed028 = JSON.parse(arch028.getStdout()) as {
      edition: string;
      nodeTypes: string[];
      snippet?: string;
    };
    expect(parsed028.edition).toBe('0.2.8');
    expect(parsed028.nodeTypes).toEqual([...notationRegistry.getVocabulary('architecture', '0.2.8')!.nodeTypes]);
    expect(parsed028.snippet).toBeDefined();
    expect(parsed028.snippet).toContain('@coralVersion "0.2.8"');
    expect(parsed028.snippet).not.toContain('technology:');
    expect(parsed028.snippet).not.toContain('person');
    expect(parsed028.snippet).not.toContain('[reads]');
    expect(validateSavedCoralSource(parsed028.snippet!).valid).toBe(true);

    // erd and infrastructure are unavailable in 0.2.8/0.2.9 — never emit a contradictory 0.2.21 snippet
    for (const notationId of ['erd', 'infrastructure'] as const) {
      for (const ed of ['0.2.8', '0.2.9'] as const) {
        const jsonRun = createMemoryIo();
        expect(await runCoralCli(['guide', notationId, '--edition', ed, '--json'], jsonRun.io)).toBe(0);
        const parsedUnavail = JSON.parse(jsonRun.getStdout()) as {
          edition: string;
          snippet?: string;
          availabilityNote?: string;
        };
        expect(parsedUnavail.edition).toBe(ed);
        expect(parsedUnavail.snippet).toBeUndefined();
        expect(parsedUnavail.availabilityNote).toContain('0.2.14');

        const textRun = createMemoryIo();
        expect(await runCoralCli(['guide', notationId, '--edition', ed], textRun.io)).toBe(0);
        expect(textRun.getStdout()).toContain('0.2.14');
        expect(textRun.getStdout()).not.toContain('@coralVersion "0.2.21"');
      }
    }
  });

  it('provides a verified runnable starter snippet for every one of the 13 notations (validate + SVG + text)', async () => {
    const allNotations = getAllNotations();
    for (const notation of allNotations) {
      const guide = buildNotationGuide(notation.id);
      expect(guide, notation.id).toBeDefined();
      const snippet = guide!.snippet!;
      expect(snippet, notation.id).toBeDefined();
      expect(snippet, notation.id).toContain(`@diagram ${notation.id}`);
      expect(snippet, notation.id).not.toMatch(/\bC4\b/i);

      const checked = validateSavedCoralSource(snippet);
      expect(
        checked.diagnostics,
        `${notation.id} validate diagnostics: ${JSON.stringify(checked.diagnostics)}`,
      ).toEqual([]);
      expect(checked.valid, notation.id).toBe(true);

      const svg = await renderSavedCoralSvgOrHtml(snippet, {
        format: 'svg',
        normalizedStyle: 'anemone',
        theme: 'light',
        strict: notation.id !== 'erd',
      });
      expect(
        svg.ok,
        `${notation.id} svg render: ${!svg.ok ? JSON.stringify(svg.diagnostics) : ''}`,
      ).toBe(true);
      if (svg.ok) {
        expect(svg.artifact, notation.id).toContain('<svg');
      }

      const txt = await renderText(snippet);
      expect(txt.text.trim().length, `${notation.id} renderText`).toBeGreaterThan(0);
    }
  }, 30_000);

  it('exits 2 with Did you mean hint on unknown notation and invalid flags/editions', async () => {
    const typo = createMemoryIo();
    expect(await runCoralCli(['guide', 'architectur'], typo.io)).toBe(2);
    expect(typo.getStdout()).toBe('');
    expect(typo.getStderr()).toContain('Did you mean "architecture"?');
    expect(typo.getStderr()).not.toMatch(/\bC4\b/i);

    const bogus = createMemoryIo();
    expect(await runCoralCli(['guide', 'totally-unknown-notation'], bogus.io)).toBe(2);
    expect(bogus.getStdout()).toBe('');
    expect(bogus.getStderr()).toContain('architecture');

    const badEdition = createMemoryIo();
    expect(await runCoralCli(['guide', 'flowchart', '--edition', '9.9.9'], badEdition.io)).toBe(2);
    expect(badEdition.getStdout()).toBe('');
    expect(badEdition.getStderr()).toContain('Usage error:');

    const help = createMemoryIo();
    expect(await runCoralCli(['guide', '-h'], help.io)).toBe(0);
    expect(help.getStdout()).toContain('coral guide');
    expect(help.getStdout()).not.toMatch(/\bC4\b/i);
  });
});
