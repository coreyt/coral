import { spawnSync } from 'node:child_process';
import { mkdir, mkdtemp, readFile, rm, stat, unlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { runCoralCli, type CoralCliDirEntry, type CoralCliIo } from '../src/cliMain.js';

const ARCH_V1 = [
  '@diagram architecture',
  'api service as "API"',
  'db database as "Database"',
  'api -> db [reads]',
  '',
].join('\n');

const ARCH_V2 = [
  '@diagram architecture',
  'edge gateway as "Edge"',
  'api service as "API"',
  'db database as "Database"',
  'edge -> api [routes]',
  'api -> db [reads]',
  '',
].join('\n');

const FLOW_VALID = [
  '@diagram flowchart',
  'start terminal [variant: "start"] as "Start"',
  'work process as "Work"',
  'done terminal [variant: "end"] as "Done"',
  'start -> work',
  'work -> done',
  '',
].join('\n');

function createRealFsIo(cwdPath: string) {
  let stdout = '';
  let stderr = '';
  const resolveLocal = (p: string) => resolve(cwdPath, p);
  const io: CoralCliIo = {
    readStdin: async () => '',
    readFileText: async (p) => readFile(resolveLocal(p), 'utf8'),
    writeFileText: async (p, content) => {
      const full = resolveLocal(p);
      await mkdir(dirname(full), { recursive: true });
      await writeFile(full, content, 'utf8');
    },
    mkdir: async (p, opts) => {
      await mkdir(resolveLocal(p), opts);
    },
    readdir: async (p): Promise<CoralCliDirEntry[]> => {
      const { readdir } = await import('node:fs/promises');
      const entries = await readdir(resolveLocal(p), { withFileTypes: true });
      return entries.map((e) => ({
        name: e.name,
        isDirectory: e.isDirectory(),
        isFile: e.isFile(),
      }));
    },
    stat: async (p) => {
      const s = await stat(resolveLocal(p));
      return { isDirectory: s.isDirectory(), isFile: s.isFile() };
    },
    exists: async (p) => {
      try {
        await stat(resolveLocal(p));
        return true;
      } catch {
        return false;
      }
    },
    cwd: () => cwdPath,
    writeStdout: (text) => {
      stdout += text;
    },
    writeStderr: (text) => {
      stderr += text;
    },
  };
  return {
    io,
    getStdout: () => stdout,
    getStderr: () => stderr,
  };
}

describe('CLI reproducible publishing primitives (render --out, diff, publish)', () => {
  it('supports coral render --out <file> with parent dir creation, spaces, and Unicode paths', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'coral-render-out-'));
    try {
      const srcPath = join(dir, 'my diagrams', 'arch café.coral');
      const outPath = join(dir, 'nested out', 'résumé diagram.svg');
      await mkdir(dirname(srcPath), { recursive: true });
      await writeFile(srcPath, ARCH_V1, 'utf8');

      const run = createRealFsIo(dir);
      const code = await runCoralCli(
        ['render', '--format', 'svg', '--style', 'anemone', '--out', outPath, srcPath],
        run.io,
      );
      expect(code, run.getStderr()).toBe(0);
      expect(run.getStdout()).toBe('');
      const svg = await readFile(outPath, 'utf8');
      expect(svg).toContain('<svg');
      expect(svg).toContain('Database');
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });

  it('runs coral diff <before.svg> <after.svg> with --overlay-out, --markdown-out, and --json', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'coral-cli-diff-'));
    try {
      const v1Coral = join(dir, 'v1.coral');
      const v2Coral = join(dir, 'v2.coral');
      const v1Svg = join(dir, 'v1.svg');
      const v2Svg = join(dir, 'v2.svg');
      const overlayPath = join(dir, 'overlays', 'diff.svg');
      const mdPath = join(dir, 'overlays', 'diff.md');
      await writeFile(v1Coral, ARCH_V1, 'utf8');
      await writeFile(v2Coral, ARCH_V2, 'utf8');

      const r1 = createRealFsIo(dir);
      expect(await runCoralCli(['render', '--format', 'svg', '--style', 'anemone', '--out', v1Svg, v1Coral], r1.io)).toBe(0);
      const r2 = createRealFsIo(dir);
      expect(await runCoralCli(['render', '--format', 'svg', '--style', 'anemone', '--out', v2Svg, v2Coral], r2.io)).toBe(0);

      const diffRun = createRealFsIo(dir);
      const code = await runCoralCli(
        ['diff', v1Svg, v2Svg, '--overlay-out', overlayPath, '--markdown-out', mdPath, '--json'],
        diffRun.io,
      );
      expect(code, diffRun.getStderr()).toBe(0);
      const parsed = JSON.parse(diffRun.getStdout());
      expect(parsed.status).toBe('changed');
      expect(parsed.nodes.added.map((n: { id: string }) => n.id)).toEqual(['edge']);
      expect(parsed.nodes.moved).toEqual([]);

      const overlayXml = await readFile(overlayPath, 'utf8');
      expect(overlayXml).toContain('data-coral-diff-layer="before"');
      expect(overlayXml).toContain('data-coral-diff-layer="annotations"');

      const md = await readFile(mdPath, 'utf8');
      expect(md).toContain('Edge');

      // Bad XML exits 1
      const badSvg = join(dir, 'bad.svg');
      await writeFile(badSvg, '<svg><broken></svg>', 'utf8');
      const badRun = createRealFsIo(dir);
      expect(await runCoralCli(['diff', badSvg, v2Svg], badRun.io)).toBe(1);
      expect(badRun.getStderr()).toContain('coral.diff');

      // Usage error exits 2
      const usageRun = createRealFsIo(dir);
      expect(await runCoralCli(['diff', v1Svg], usageRun.io)).toBe(2);
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });

  it('publishes recursively with --theme both, multiple formats, --manifest, spaces/Unicode, and passes --check', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'coral-publish-'));
    try {
      const srcDir = join(dir, 'docs diagrams');
      const outDir = join(dir, 'rendered');
      const manifestPath = join(dir, 'coral-manifest.json');
      await mkdir(join(srcDir, 'sub folder'), { recursive: true });
      await writeFile(join(srcDir, 'overview.coral'), ARCH_V1, 'utf8');
      await writeFile(join(srcDir, 'sub folder', 'flow café.coral'), FLOW_VALID, 'utf8');
      // .coral.json must be ignored by discovery
      await writeFile(join(srcDir, 'editor-state.coral.json'), '{"schemaVersion":"1.0.0"}', 'utf8');

      const pub = createRealFsIo(dir);
      const code = await runCoralCli(
        [
          'publish',
          srcDir,
          '--out-dir',
          outDir,
          '--format',
          'svg,txt',
          '--style',
          'anemone',
          '--theme',
          'both',
          '--manifest',
          manifestPath,
          '--json',
        ],
        pub.io,
      );
      expect(code, pub.getStderr()).toBe(0);
      const report = JSON.parse(pub.getStdout());
      expect(report.ok).toBe(true);
      expect(report.entries).toHaveLength(2);

      // Verify both light & dark SVGs + txt exist
      expect(await readFile(join(outDir, 'overview.light.svg'), 'utf8')).toContain('<svg');
      expect(await readFile(join(outDir, 'overview.dark.svg'), 'utf8')).toContain('<svg');
      expect(await readFile(join(outDir, 'overview.txt'), 'utf8')).toContain('API');
      expect(await readFile(join(outDir, 'sub folder', 'flow café.light.svg'), 'utf8')).toContain('Start');

      // Verify deterministic manifest structure
      const manifest = JSON.parse(await readFile(manifestPath, 'utf8'));
      expect(manifest.schemaVersion).toBe(1);
      expect(manifest.entries).toHaveLength(2);
      expect(manifest.entries[0].source).toBe('docs diagrams/overview.coral');
      expect(manifest.entries[1].source).toBe('docs diagrams/sub folder/flow café.coral');
      expect(manifest.entries[0].outputs.every((o: { sha256: string }) => /^[0-9a-f]{64}$/.test(o.sha256))).toBe(true);

      // --check passes with exit 0 when fresh
      const checkOk = createRealFsIo(dir);
      expect(
        await runCoralCli(
          [
            'publish',
            srcDir,
            '--out-dir',
            outDir,
            '--format',
            'svg,txt',
            '--style',
            'anemone',
            '--theme',
            'both',
            '--manifest',
            manifestPath,
            '--check',
          ],
          checkOk.io,
        ),
        checkOk.getStderr(),
      ).toBe(0);
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });

  it('fails --check without modifying files on stale, missing, invalid, and orphaned outputs with remedy command', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'coral-publish-check-'));
    try {
      const srcDir = join(dir, 'diagrams');
      const outDir = join(dir, 'out');
      const manifestPath = join(dir, 'manifest.json');
      await mkdir(srcDir, { recursive: true });
      await writeFile(join(srcDir, 'a.coral'), ARCH_V1, 'utf8');
      await writeFile(join(srcDir, 'b.coral'), FLOW_VALID, 'utf8');

      // Initial publish
      const init = createRealFsIo(dir);
      expect(
        await runCoralCli(
          ['publish', srcDir, '--out-dir', outDir, '--style', 'anemone', '--manifest', manifestPath],
          init.io,
        ),
      ).toBe(0);

      // 1. Stale output: mutate a.svg
      const aSvgPath = join(outDir, 'a.svg');
      const staleMarker = '<!-- manually mutated -->\n';
      await writeFile(aSvgPath, staleMarker, 'utf8');

      // 2. Delete b.coral -> b.svg becomes orphaned!
      await unlink(join(srcDir, 'b.coral'));

      // 3. Add a new valid source c.coral -> c.svg is missing!
      await writeFile(join(srcDir, 'c.coral'), ARCH_V2, 'utf8');

      // 4. Add an invalid source broken.coral -> invalid!
      await writeFile(join(srcDir, 'broken.coral'), 'not a valid coral file\n', 'utf8');

      const check = createRealFsIo(dir);
      const code = await runCoralCli(
        ['publish', srcDir, '--out-dir', outDir, '--style', 'anemone', '--manifest', manifestPath, '--check', '--json'],
        check.io,
      );
      expect(code).toBe(1);

      // Verify --check did NOT overwrite the stale file
      expect(await readFile(aSvgPath, 'utf8')).toBe(staleMarker);

      const json = JSON.parse(check.getStdout());
      expect(json.ok).toBe(false);
      const statuses = new Set(json.issues.map((i: { status: string }) => i.status));
      expect(statuses.has('stale')).toBe(true);
      expect(statuses.has('missing')).toBe(true);
      expect(statuses.has('orphaned')).toBe(true);
      expect(statuses.has('invalid')).toBe(true);
      expect(json.remedy).toContain('coral publish');
      expect(json.remedy).not.toContain('--check');
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });

  it('generates diff overlays and combined PR Markdown summary with --diff-base, --diff-out-dir, and --summary-out', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'coral-publish-diff-'));
    try {
      const baseSrc = join(dir, 'base-src');
      const headSrc = join(dir, 'head-src');
      const baseOut = join(dir, 'base-out');
      const headOut = join(dir, 'head-out');
      const diffOut = join(dir, 'diff-out');
      const summaryPath = join(dir, 'pr-summary.md');

      await mkdir(baseSrc, { recursive: true });
      await mkdir(headSrc, { recursive: true });
      await writeFile(join(baseSrc, 'arch.coral'), ARCH_V1, 'utf8');
      await writeFile(join(baseSrc, 'removed.coral'), FLOW_VALID, 'utf8');

      await writeFile(join(headSrc, 'arch.coral'), ARCH_V2, 'utf8');
      await writeFile(join(headSrc, 'added.coral'), FLOW_VALID, 'utf8');

      // Render base
      const pubBase = createRealFsIo(dir);
      expect(
        await runCoralCli(['publish', baseSrc, '--out-dir', baseOut, '--style', 'anemone'], pubBase.io),
      ).toBe(0);

      // Render head with --diff-base
      const pubHead = createRealFsIo(dir);
      const code = await runCoralCli(
        [
          'publish',
          headSrc,
          '--out-dir',
          headOut,
          '--style',
          'anemone',
          '--diff-base',
          baseOut,
          '--diff-out-dir',
          diffOut,
          '--summary-out',
          summaryPath,
          '--json',
        ],
        pubHead.io,
      );
      expect(code, pubHead.getStderr()).toBe(0);

      const result = JSON.parse(pubHead.getStdout());
      expect(result.diffs.changed).toHaveLength(1);
      expect(result.diffs.added).toHaveLength(1);
      expect(result.diffs.removed).toHaveLength(1);

      const overlay = await readFile(join(diffOut, 'arch.diff.svg'), 'utf8');
      expect(overlay).toContain('data-coral-diff-layer="annotations"');

      const summary = await readFile(summaryPath, 'utf8');
      expect(summary).toContain('arch.svg');
      expect(summary).toContain('added.svg');
      expect(summary).toContain('removed.svg');
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });

  it('executes built dist/cli.js publish and diff end-to-end via child process', async () => {
    const cliEntry = resolve(import.meta.dirname, '../dist/cli.js');
    const dir = await mkdtemp(join(tmpdir(), 'coral-cli-e2e-'));
    try {
      const srcDir = join(dir, 'my docs');
      await mkdir(srcDir, { recursive: true });
      await writeFile(join(srcDir, 'system.coral'), ARCH_V1, 'utf8');

      const pub = spawnSync(
        process.execPath,
        [cliEntry, 'publish', srcDir, '--style', 'anemone'],
        { encoding: 'utf8', cwd: dir },
      );
      expect(pub.status, pub.stderr).toBe(0);
      expect(await readFile(join(srcDir, 'system.svg'), 'utf8')).toContain('<svg');

      const check = spawnSync(
        process.execPath,
        [cliEntry, 'publish', srcDir, '--style', 'anemone', '--check'],
        { encoding: 'utf8', cwd: dir },
      );
      expect(check.status, check.stderr).toBe(0);
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });

  it('detects orphaned outputs in --out-dir without a manifest and enforces --strict on warnings', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'coral-publish-orphan-strict-'));
    try {
      const srcDir = join(dir, 'src');
      const outDir = join(dir, 'out');
      await mkdir(srcDir, { recursive: true });
      await writeFile(join(srcDir, 'keep.coral'), ARCH_V1, 'utf8');
      await writeFile(join(srcDir, 'drop.coral'), FLOW_VALID, 'utf8');

      const pub = createRealFsIo(dir);
      expect(await runCoralCli(['publish', srcDir, '--out-dir', outDir], pub.io)).toBe(0);

      // Remove drop.coral without a manifest; --out-dir --check must catch drop.svg as orphaned
      await unlink(join(srcDir, 'drop.coral'));
      const checkOrphan = createRealFsIo(dir);
      const orphanCode = await runCoralCli(
        ['publish', srcDir, '--out-dir', outDir, '--check', '--json'],
        checkOrphan.io,
      );
      expect(orphanCode).toBe(1);
      const orphanReport = JSON.parse(checkOrphan.getStdout());
      expect(orphanReport.issues).toEqual([
        expect.objectContaining({ status: 'orphaned', path: 'out/drop.svg' }),
      ]);

      // Repeatable --format flag works identically to comma-separated --format
      const multiFmt = createRealFsIo(dir);
      expect(
        await runCoralCli(
          ['publish', srcDir, '--out-dir', join(dir, 'multi'), '--format', 'svg', '--format', 'ascii'],
          multiFmt.io,
        ),
        multiFmt.getStderr(),
      ).toBe(0);
      expect(await readFile(join(dir, 'multi', 'keep.svg'), 'utf8')).toContain('<svg');
      expect(await readFile(join(dir, 'multi', 'keep.txt'), 'utf8')).toContain('API');

      // --strict fails on warning diagnostics (SVG proximity self-loop warning) while non-strict succeeds
      const warnDir = join(dir, 'warn-src');
      await mkdir(warnDir, { recursive: true });
      const warnSource = [
        '@diagram architecture',
        'api service as "API"',
        'api ---> api',
        '',
      ].join('\n');
      await writeFile(join(warnDir, 'self.coral'), warnSource, 'utf8');

      const nonStrict = createRealFsIo(dir);
      expect(
        await runCoralCli(['publish', warnDir, '--out-dir', join(dir, 'warn-out')], nonStrict.io),
        nonStrict.getStderr(),
      ).toBe(0);

      const strictSvg = createRealFsIo(dir);
      const strictCode = await runCoralCli(
        ['publish', warnDir, '--out-dir', join(dir, 'warn-strict-out'), '--strict', '--json'],
        strictSvg.io,
      );
      expect(strictCode).toBe(1);
      const strictReport = JSON.parse(strictSvg.getStdout());
      expect(strictReport.issues[0]?.status).toBe('invalid');
      expect(strictReport.issues[0]?.reason).toContain('coral.layout.proximity.unapplied');

      // --strict on txt/ascii runs validateSavedCoralSource before rendering
      const unpinnedInfra = '@diagram infrastructure\nweb compute as "Web"\n';
      const strictTxtDir = join(dir, 'strict-txt');
      await mkdir(strictTxtDir, { recursive: true });
      await writeFile(join(strictTxtDir, 'infra.coral'), unpinnedInfra, 'utf8');
      const strictTxt = createRealFsIo(dir);
      expect(
        await runCoralCli(
          ['publish', strictTxtDir, '--out-dir', join(dir, 'strict-txt-out'), '--format', 'txt', '--strict'],
          strictTxt.io,
        ),
      ).toBe(1);
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });

  it('enforces --check write boundary, handles corrupt diff-base and manifest traversal cleanly, and avoids false removals', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'coral-publish-hardening-'));
    try {
      const srcDir = join(dir, 'diagrams');
      const outDir = join(dir, 'out');
      const baseDir = join(dir, 'base');
      const extDiffDir = join(dir, 'ext-diffs');
      await mkdir(srcDir, { recursive: true });
      await writeFile(join(srcDir, 'a.coral'), ARCH_V1, 'utf8');
      await writeFile(join(srcDir, 'README.txt'), 'human readme\n', 'utf8');

      // 1. --help documents --check write boundary contract
      const help = createRealFsIo(dir);
      expect(await runCoralCli(['--help'], help.io)).toBe(0);
      expect(help.getStdout()).toContain('strictly read-only');

      // 2. --check rejects --diff-out-dir / --summary-out inside --out-dir or scanned source dir (exit 2)
      for (const badArgs of [
        ['publish', srcDir, '--out-dir', outDir, '--check', '--diff-base', baseDir, '--diff-out-dir', join(outDir, 'diffs')],
        ['publish', srcDir, '--out-dir', outDir, '--check', '--diff-base', baseDir, '--summary-out', join(outDir, 'summary.md')],
        ['publish', srcDir, '--check', '--diff-base', baseDir, '--diff-out-dir', join(srcDir, 'diffs')],
        ['publish', srcDir, '--check', '--diff-base', baseDir, '--summary-out', join(srcDir, 'summary.md')],
      ]) {
        const res = createRealFsIo(dir);
        expect(await runCoralCli(badArgs, res.io), badArgs.join(' ')).toBe(2);
        expect(res.getStderr()).toContain('Usage error:');
      }

      // 3. Missing --out-dir with --prune-check must NOT fall through to scan source dir and flag README.txt
      const missingOutCheck = createRealFsIo(dir);
      const missingOutCode = await runCoralCli(
        ['publish', srcDir, '--out-dir', join(dir, 'does-not-exist'), '--check', '--prune-check', '--json'],
        missingOutCheck.io,
      );
      expect(missingOutCode).toBe(1);
      const missingOutReport = JSON.parse(missingOutCheck.getStdout());
      expect(missingOutReport.issues.some((i: { path: string }) => i.path.includes('README.txt'))).toBe(false);

      // 4. Manifest path traversal ("../escape.svg" and "/etc/passwd") reported as invalid
      const pub = createRealFsIo(dir);
      expect(await runCoralCli(['publish', srcDir, '--out-dir', outDir], pub.io)).toBe(0);
      const badManifestPath = join(dir, 'bad-manifest.json');
      await writeFile(
        badManifestPath,
        JSON.stringify({
          schemaVersion: 1,
          coralVersion: '0.2.21',
          options: { formats: ['svg'], style: 'lowfi', theme: 'light' },
          entries: [
            {
              source: 'diagrams/a.coral',
              outputs: [
                { path: '../escape.svg', format: 'svg', theme: 'light', sha256: '0'.repeat(64) },
                { path: '/etc/passwd', format: 'svg', theme: 'light', sha256: '0'.repeat(64) },
              ],
            },
          ],
        }),
        'utf8',
      );
      const traversalCheck = createRealFsIo(dir);
      expect(
        await runCoralCli(
          ['publish', srcDir, '--out-dir', outDir, '--manifest', badManifestPath, '--check', '--json'],
          traversalCheck.io,
        ),
      ).toBe(1);
      const traversalReport = JSON.parse(traversalCheck.getStdout());
      expect(
        traversalReport.issues.filter((i: { status: string; reason: string }) =>
          i.status === 'invalid' && i.reason.includes('escapes the allowed manifest/output directories'),
        ),
      ).toHaveLength(2);

      // 5. Corrupt base SVG and non-directory --diff-base handled cleanly with exit 1 (no unhandled rejection)
      await mkdir(baseDir, { recursive: true });
      await writeFile(join(baseDir, 'a.svg'), '<svg><unclosed></svg>', 'utf8');
      await writeFile(join(baseDir, 'ignored.diff.svg'), '<svg/>', 'utf8');
      const corruptDiff = createRealFsIo(dir);
      const corruptCode = await runCoralCli(
        [
          'publish',
          srcDir,
          '--out-dir',
          outDir,
          '--check',
          '--diff-base',
          baseDir,
          '--diff-out-dir',
          extDiffDir,
          '--json',
        ],
        corruptDiff.io,
      );
      expect(corruptCode).toBe(1);
      const corruptReport = JSON.parse(corruptDiff.getStdout());
      expect(corruptReport.issues.some((i: { status: string; reason: string }) =>
        i.status === 'invalid' && i.reason.includes('coral.diff.xml.invalid'),
      )).toBe(true);
      // ignored.diff.svg must not appear in diffs.removed
      expect(corruptReport.diffs.removed).not.toContain('ignored.diff.svg');

      const fileAsBase = createRealFsIo(dir);
      expect(
        await runCoralCli(
          ['publish', srcDir, '--out-dir', outDir, '--check', '--diff-base', join(baseDir, 'a.svg'), '--json'],
          fileAsBase.io,
        ),
      ).toBe(1);
      expect(JSON.parse(fileAsBase.getStdout()).issues[0]?.reason).toContain('must be a directory');

      // 6. Broken .coral source must NOT falsely report its base SVG in diffs.removed
      const validSvg = await readFile(join(outDir, 'a.svg'), 'utf8');
      await writeFile(join(baseDir, 'a.svg'), validSvg, 'utf8');
      await writeFile(join(srcDir, 'a.coral'), 'broken coral content\n', 'utf8');
      const brokenSrcDiff = createRealFsIo(dir);
      const brokenCode = await runCoralCli(
        ['publish', srcDir, '--out-dir', outDir, '--check', '--diff-base', baseDir, '--json'],
        brokenSrcDiff.io,
      );
      expect(brokenCode).toBe(1);
      const brokenReport = JSON.parse(brokenSrcDiff.getStdout());
      expect(brokenReport.diffs.removed).toEqual([]);

      // 7. Non-SVG format with --diff-base skips SVG diff cleanly instead of reporting all base SVGs removed
      await writeFile(join(srcDir, 'a.coral'), ARCH_V1, 'utf8');
      const txtOnlyDiff = createRealFsIo(dir);
      const txtCode = await runCoralCli(
        ['publish', srcDir, '--out-dir', join(dir, 'txt-out'), '--format', 'txt', '--diff-base', baseDir, '--json'],
        txtOnlyDiff.io,
      );
      expect(txtCode).toBe(0);
      expect(txtOnlyDiff.getStderr()).toContain('coral.cli.publish.diff-skipped');
      expect(JSON.parse(txtOnlyDiff.getStdout()).diffs).toBeUndefined();
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });
});
