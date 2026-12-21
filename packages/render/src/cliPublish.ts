/**
 * Reproducible batch publishing, CI staleness/orphan checking, and diff-base
 * reporting primitives for `coral publish` and `coral diff`.
 *
 * Pure runtime using injected {@link CoralCliIo} — zero direct Node fs imports.
 */
import {
  SvgDiffParseError,
  diffCoralSvg,
  formatDiffSummaryMarkdown,
  renderAlignedDiffOverlaySvg,
  type CoralSvgDiffResult,
} from './diff/index.js';
import { formatMarkdownCodeSpan } from './diff/svgDiff.js';
import type { CoralCliIo } from './cliMain.js';

export type PublishFormat = 'svg' | 'txt' | 'ascii';
export type PublishStyle = 'lowfi' | 'hifi' | 'anemone' | 'parrotfish';
export type PublishTheme = 'light' | 'dark' | 'both';
export type PublishDirection = 'RIGHT' | 'DOWN' | 'LEFT' | 'UP';

export interface PublishCliDiagnostic {
  severity: 'error' | 'warning' | 'info';
  code: string;
  message: string;
  line?: number;
  column?: number;
}

export type PublishArtifactRenderer = (
  source: string,
  options: {
    format: PublishFormat;
    style: PublishStyle;
    theme: 'light' | 'dark';
    direction?: PublishDirection;
    strict: boolean;
  },
) => Promise<
  | { ok: true; content: string; warnings: PublishCliDiagnostic[] }
  | { ok: false; diagnostics: PublishCliDiagnostic[] }
>;

export interface PublishManifestOutput {
  path: string;
  format: PublishFormat;
  theme?: 'light' | 'dark';
  sha256: string;
}

export interface PublishManifestEntry {
  source: string;
  outputs: PublishManifestOutput[];
}

export interface PublishManifest {
  schemaVersion: 1;
  coralVersion: string;
  options: {
    formats: PublishFormat[];
    style: PublishStyle;
    theme: PublishTheme;
    direction?: PublishDirection;
    strict?: boolean;
  };
  entries: PublishManifestEntry[];
}

export type PublishIssueStatus = 'stale' | 'missing' | 'invalid' | 'orphaned';

export interface PublishIssue {
  status: PublishIssueStatus;
  path: string;
  reason: string;
  diagnostics?: PublishCliDiagnostic[];
}

export interface PublishDiffEntry {
  path: string;
  status: CoralSvgDiffResult['status'];
  overlayPath?: string;
  diff: CoralSvgDiffResult;
}

export interface PublishDiffReport {
  changed: PublishDiffEntry[];
  frameShiftOnly: PublishDiffEntry[];
  added: string[];
  removed: string[];
  unchanged: string[];
  summaryPath?: string;
}

export interface PublishReport {
  ok: boolean;
  mode: 'publish' | 'check';
  entries: PublishManifestEntry[];
  issues: PublishIssue[];
  remedy?: string;
  manifestPath?: string;
  diffs?: PublishDiffReport;
}

const SKIP_DIRS = new Set(['.git', 'node_modules', 'dist', 'build']);

export function toPosixPath(p: string): string {
  return p.replaceAll('\\', '/');
}

export function isAbsolutePath(p: string): boolean {
  const posix = toPosixPath(p);
  return posix.startsWith('/') || /^[A-Za-z]:\//.test(posix);
}

export function normalizePosixPath(p: string): string {
  const posix = toPosixPath(p);
  const driveMatch = /^([A-Za-z]:)(\/.*)?$/.exec(posix);
  const drive = driveMatch ? driveMatch[1]! : '';
  const rest = driveMatch ? (driveMatch[2] ?? '') : posix;
  const isAbs = rest.startsWith('/');
  const parts = rest.split('/');
  const stack: string[] = [];
  for (const part of parts) {
    if (!part || part === '.') continue;
    if (part === '..') {
      if (stack.length > 0 && stack[stack.length - 1] !== '..') {
        stack.pop();
      } else if (!isAbs) {
        stack.push('..');
      }
    } else {
      stack.push(part);
    }
  }
  const joined = stack.join('/');
  if (drive) {
    return `${drive}${isAbs ? '/' : ''}${joined}`;
  }
  if (isAbs) {
    return `/${joined}`;
  }
  return joined || '.';
}

export function resolvePath(baseDir: string, target: string): string {
  if (isAbsolutePath(target)) return normalizePosixPath(target);
  return normalizePosixPath(`${toPosixPath(baseDir)}/${toPosixPath(target)}`);
}

export function joinPath(...parts: string[]): string {
  return normalizePosixPath(parts.filter((p) => p.length > 0).map(toPosixPath).join('/'));
}

export function dirnamePath(p: string): string {
  const norm = normalizePosixPath(p);
  const idx = norm.lastIndexOf('/');
  if (idx < 0) return '.';
  if (idx === 0) return '/';
  if (idx === 2 && /^[A-Za-z]:/.test(norm)) return `${norm.slice(0, 2)}/`;
  return norm.slice(0, idx);
}

export function basenamePath(p: string): string {
  const norm = normalizePosixPath(p);
  const idx = norm.lastIndexOf('/');
  return idx < 0 ? norm : norm.slice(idx + 1);
}

export function relativePath(fromDir: string, toTarget: string): string {
  const from = normalizePosixPath(fromDir);
  const to = normalizePosixPath(toTarget);
  if (from === to) return '.';
  const fromDrive = /^([A-Za-z]:)/.exec(from)?.[1]?.toLowerCase() ?? '';
  const toDrive = /^([A-Za-z]:)/.exec(to)?.[1]?.toLowerCase() ?? '';
  if (fromDrive !== toDrive) return to;
  const fromParts = from === '/' ? [] : from.split('/').filter(Boolean);
  const toParts = to === '/' ? [] : to.split('/').filter(Boolean);
  let i = 0;
  while (i < fromParts.length && i < toParts.length && fromParts[i] === toParts[i]) {
    i += 1;
  }
  const ups = Array.from({ length: fromParts.length - i }, () => '..');
  const downs = toParts.slice(i);
  const rel = [...ups, ...downs].join('/');
  return rel || '.';
}

/** Returns true iff `candidatePath` is equal to or contained inside `baseDir`. */
export function isPathWithinBase(baseDir: string, candidatePath: string): boolean {
  const base = normalizePosixPath(baseDir);
  const cand = normalizePosixPath(candidatePath);
  if (base === cand) return true;
  const rel = relativePath(base, cand);
  return rel !== '..' && !rel.startsWith('../') && !isAbsolutePath(rel);
}

function commonAncestorDir(dirs: readonly string[]): string {
  if (dirs.length === 0) return '.';
  const split = dirs.map((d) => {
    const norm = normalizePosixPath(d);
    return { abs: norm.startsWith('/'), parts: norm.split('/').filter(Boolean) };
  });
  const first = split[0]!;
  let commonLen = first.parts.length;
  for (let i = 1; i < split.length; i += 1) {
    const cur = split[i]!;
    if (cur.abs !== first.abs) return first.abs ? '/' : '.';
    let k = 0;
    while (k < commonLen && k < cur.parts.length && cur.parts[k] === first.parts[k]) {
      k += 1;
    }
    commonLen = k;
  }
  const prefix = first.abs ? '/' : '';
  const body = first.parts.slice(0, commonLen).join('/');
  return `${prefix}${body}` || (first.abs ? '/' : '.');
}

function cmpCodeUnit(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

function stripCoralExt(p: string): string {
  return p.endsWith('.coral') ? p.slice(0, -'.coral'.length) : p;
}

function shellQuote(arg: string): string {
  if (/^[A-Za-z0-9._/@:=-]+$/.test(arg)) return arg;
  return `'${arg.replaceAll("'", "'\\''")}'`;
}

async function sha256Hex(content: string): Promise<string> {
  const data = new TextEncoder().encode(content);
  const digest = await globalThis.crypto.subtle.digest('SHA-256', data);
  const bytes = new Uint8Array(digest);
  let hex = '';
  for (let i = 0; i < bytes.length; i += 1) {
    hex += bytes[i]!.toString(16).padStart(2, '0');
  }
  return hex;
}

export async function writeFileCreatingParents(
  io: CoralCliIo,
  filePath: string,
  content: string,
): Promise<void> {
  if (!io.writeFileText) {
    throw new Error('CLI IO adapter does not support writing files.');
  }
  const parent = dirnamePath(filePath);
  if (io.mkdir && parent && parent !== '.' && parent !== '/') {
    await io.mkdir(parent, { recursive: true });
  }
  await io.writeFileText(filePath, content);
}

async function collectFilesMatching(
  io: CoralCliIo,
  dirPath: string,
  predicate: (name: string, fullPath: string) => boolean,
  out: string[],
  skipDirsFull: ReadonlySet<string> = new Set(),
): Promise<void> {
  if (!io.readdir) {
    throw new Error('CLI IO adapter does not support directory listing.');
  }
  const entries = await io.readdir(dirPath);
  entries.sort((a, b) => cmpCodeUnit(a.name, b.name));
  for (const entry of entries) {
    const childPath = joinPath(dirPath, entry.name);
    if (entry.isDirectory) {
      if (SKIP_DIRS.has(entry.name) || skipDirsFull.has(childPath)) continue;
      await collectFilesMatching(io, childPath, predicate, out, skipDirsFull);
    } else if (entry.isFile && predicate(entry.name, childPath)) {
      out.push(childPath);
    }
  }
}

interface DiscoveredSource {
  fullPath: string;
  relFromScanRoot: string;
  displayPath: string;
}

async function discoverCoralSources(
  io: CoralCliIo,
  cwd: string,
  rawInputs: readonly string[],
): Promise<{ sources: DiscoveredSource[]; scanRoot: string; scannedDirs: string[] }> {
  if (!io.stat || !io.readdir) {
    throw new Error('CLI IO adapter does not support directory traversal for publish.');
  }
  const inputs = rawInputs.length > 0 ? rawInputs : ['.'];
  const resolvedInputs: Array<{ full: string; isDir: boolean }> = [];
  for (const raw of inputs) {
    const full = resolvePath(cwd, raw);
    const st = await io.stat(full);
    resolvedInputs.push({ full, isDir: st.isDirectory });
  }

  const baseDirs = resolvedInputs.map((item) => (item.isDir ? item.full : dirnamePath(item.full)));
  const scanRoot = commonAncestorDir(baseDirs);
  const scannedDirs = resolvedInputs.filter((item) => item.isDir).map((item) => item.full);

  const seen = new Set<string>();
  const collected: string[] = [];
  for (const item of resolvedInputs) {
    if (item.isDir) {
      await collectFilesMatching(io, item.full, (name) => name.endsWith('.coral'), collected);
    } else if (item.full.endsWith('.coral')) {
      collected.push(item.full);
    } else {
      throw new Error(`Input file "${item.full}" does not have a .coral extension.`);
    }
  }

  const unique = collected.filter((p) => {
    if (seen.has(p)) return false;
    seen.add(p);
    return true;
  });

  const sources: DiscoveredSource[] = unique.map((fullPath) => ({
    fullPath,
    relFromScanRoot: relativePath(scanRoot, fullPath),
    displayPath: relativePath(cwd, fullPath),
  }));
  sources.sort((a, b) => cmpCodeUnit(a.relFromScanRoot, b.relFromScanRoot));
  return { sources, scanRoot, scannedDirs };
}

interface PlannedOutput {
  fullPath: string;
  relFromOutRoot: string;
  format: PublishFormat;
  theme?: 'light' | 'dark';
}

function planOutputsForSource(
  source: DiscoveredSource,
  outDirFull: string | undefined,
  formats: readonly PublishFormat[],
  theme: PublishTheme,
): PlannedOutput[] {
  const hasTxtAndAscii = formats.includes('txt') && formats.includes('ascii');
  const stemFull = outDirFull
    ? joinPath(outDirFull, stripCoralExt(source.relFromScanRoot))
    : stripCoralExt(source.fullPath);
  const stemRel = stripCoralExt(source.relFromScanRoot);
  const planned: PlannedOutput[] = [];

  for (const format of formats) {
    if (format === 'svg') {
      if (theme === 'both') {
        planned.push({
          fullPath: `${stemFull}.light.svg`,
          relFromOutRoot: `${stemRel}.light.svg`,
          format: 'svg',
          theme: 'light',
        });
        planned.push({
          fullPath: `${stemFull}.dark.svg`,
          relFromOutRoot: `${stemRel}.dark.svg`,
          format: 'svg',
          theme: 'dark',
        });
      } else {
        planned.push({
          fullPath: `${stemFull}.svg`,
          relFromOutRoot: `${stemRel}.svg`,
          format: 'svg',
          theme,
        });
      }
    } else if (format === 'txt') {
      planned.push({
        fullPath: `${stemFull}.txt`,
        relFromOutRoot: `${stemRel}.txt`,
        format: 'txt',
      });
    } else {
      const ext = hasTxtAndAscii ? '.ascii.txt' : '.txt';
      planned.push({
        fullPath: `${stemFull}${ext}`,
        relFromOutRoot: `${stemRel}${ext}`,
        format: 'ascii',
      });
    }
  }
  return planned;
}

function buildRemedyCommand(params: {
  rawInputs: readonly string[];
  outDir?: string;
  formats: readonly PublishFormat[];
  style: PublishStyle;
  theme: PublishTheme;
  direction?: PublishDirection;
  strict: boolean;
  manifest?: string;
}): string {
  const args: string[] = ['npx', 'coral', 'publish'];
  for (const input of params.rawInputs) {
    args.push(shellQuote(input));
  }
  if (params.outDir) {
    args.push('--out-dir', shellQuote(params.outDir));
  }
  if (params.formats.length !== 1 || params.formats[0] !== 'svg') {
    args.push('--format', params.formats.join(','));
  }
  if (params.style !== 'lowfi') {
    args.push('--style', params.style);
  }
  if (params.theme !== 'light') {
    args.push('--theme', params.theme);
  }
  if (params.direction) {
    args.push('--direction', params.direction);
  }
  if (params.strict) {
    args.push('--strict');
  }
  if (params.manifest) {
    args.push('--manifest', shellQuote(params.manifest));
  }
  return args.join(' ');
}

function formatCombinedDiffMarkdown(diffs: PublishDiffReport): string {
  const lines: string[] = [
    '# Coral Diagram Diff Summary',
    '',
    `- **Changed:** ${diffs.changed.length}`,
    `- **Frame shift only:** ${diffs.frameShiftOnly.length}`,
    `- **Added:** ${diffs.added.length}`,
    `- **Removed:** ${diffs.removed.length}`,
    `- **Unchanged:** ${diffs.unchanged.length}`,
    '',
  ];

  for (const entry of diffs.changed) {
    lines.push(formatDiffSummaryMarkdown(entry.diff, { heading: entry.path }));
    if (entry.overlayPath) {
      lines.push(`- **Overlay SVG:** ${formatMarkdownCodeSpan(entry.overlayPath)}`);
    }
    lines.push('');
  }
  for (const entry of diffs.frameShiftOnly) {
    lines.push(formatDiffSummaryMarkdown(entry.diff, { heading: entry.path }));
    if (entry.overlayPath) {
      lines.push(`- **Overlay SVG:** ${formatMarkdownCodeSpan(entry.overlayPath)}`);
    }
    lines.push('');
  }
  if (diffs.added.length > 0) {
    lines.push('### Added diagrams');
    lines.push('');
    for (const p of diffs.added) lines.push(`- ${formatMarkdownCodeSpan(p)}`);
    lines.push('');
  }
  if (diffs.removed.length > 0) {
    lines.push('### Removed diagrams');
    lines.push('');
    for (const p of diffs.removed) lines.push(`- ${formatMarkdownCodeSpan(p)}`);
    lines.push('');
  }

  return `${lines.join('\n').trimEnd()}\n`;
}

export interface RunDiffCommandParams {
  beforePath: string;
  afterPath: string;
  overlayOut?: string;
  markdownOut?: string;
  json: boolean;
  tolerancePx: number;
}

export async function executeDiffCommand(
  params: RunDiffCommandParams,
  io: CoralCliIo,
): Promise<number> {
  let beforeSvg: string;
  let afterSvg: string;
  try {
    beforeSvg = await io.readFileText(params.beforePath);
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error);
    io.writeStderr(`error [coral.cli.io.error]: Could not read "${params.beforePath}": ${detail}\n`);
    return 1;
  }
  try {
    afterSvg = await io.readFileText(params.afterPath);
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error);
    io.writeStderr(`error [coral.cli.io.error]: Could not read "${params.afterPath}": ${detail}\n`);
    return 1;
  }

  let diff: CoralSvgDiffResult;
  try {
    diff = diffCoralSvg(beforeSvg, afterSvg, { tolerancePx: params.tolerancePx });
  } catch (error) {
    if (error instanceof SvgDiffParseError) {
      io.writeStderr(`error [${error.code}]: ${error.message}\n`);
    } else {
      io.writeStderr(
        `error [coral.diff.failed]: ${error instanceof Error ? error.message : String(error)}\n`,
      );
    }
    return 1;
  }

  const markdown = `${formatDiffSummaryMarkdown(diff)}\n`;
  try {
    if (params.overlayOut) {
      const overlaySvg = renderAlignedDiffOverlaySvg(beforeSvg, afterSvg, diff);
      await writeFileCreatingParents(
        io,
        params.overlayOut,
        overlaySvg.endsWith('\n') ? overlaySvg : `${overlaySvg}\n`,
      );
    }
    if (params.markdownOut) {
      await writeFileCreatingParents(io, params.markdownOut, markdown);
    }
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error);
    io.writeStderr(`error [coral.cli.io.error]: Could not write diff output: ${detail}\n`);
    return 1;
  }

  if (params.json) {
    io.writeStdout(`${JSON.stringify(diff, null, 2)}\n`);
  } else {
    io.writeStdout(markdown);
  }
  return 0;
}

export interface RunPublishCommandParams {
  rawInputs: readonly string[];
  outDir?: string;
  formats: PublishFormat[];
  style: PublishStyle;
  theme: PublishTheme;
  direction?: PublishDirection;
  strict: boolean;
  check: boolean;
  pruneCheck: boolean;
  manifest?: string;
  diffBase?: string;
  diffOutDir?: string;
  summaryOut?: string;
  tolerancePx: number;
  json: boolean;
  coralVersion: string;
}

function validateCheckWriteBoundary(params: {
  outDirFull?: string;
  manifestFull?: string;
  scannedDirs: readonly string[];
  expectedOutputPaths: ReadonlySet<string>;
  diffOutDirFull?: string;
  summaryOutFull?: string;
}): string | undefined {
  const protectedDirs: Array<{ label: string; dir: string }> = [];
  if (params.outDirFull) {
    protectedDirs.push({ label: '--out-dir', dir: params.outDirFull });
  }
  for (const scannedDir of params.scannedDirs) {
    protectedDirs.push({ label: 'scanned source directory', dir: scannedDir });
  }

  const checkArtifactTarget = (flag: '--diff-out-dir' | '--summary-out', targetFull: string): string | undefined => {
    for (const { label, dir } of protectedDirs) {
      if (isPathWithinBase(dir, targetFull)) {
        return `In --check mode, ${flag} ("${targetFull}") must not resolve inside ${label} ("${dir}").`;
      }
    }
    if (params.manifestFull && (targetFull === params.manifestFull || (flag === '--diff-out-dir' && isPathWithinBase(targetFull, params.manifestFull)))) {
      return `In --check mode, ${flag} ("${targetFull}") must not target --manifest ("${params.manifestFull}").`;
    }
    for (const outPath of params.expectedOutputPaths) {
      if (targetFull === outPath || (flag === '--diff-out-dir' && isPathWithinBase(targetFull, outPath))) {
        return `In --check mode, ${flag} ("${targetFull}") must not overwrite target output ("${outPath}").`;
      }
    }
    return undefined;
  };

  if (params.diffOutDirFull) {
    const err = checkArtifactTarget('--diff-out-dir', params.diffOutDirFull);
    if (err) return err;
  }
  if (params.summaryOutFull) {
    const err = checkArtifactTarget('--summary-out', params.summaryOutFull);
    if (err) return err;
  }
  return undefined;
}

export async function executePublishCommand(
  params: RunPublishCommandParams,
  io: CoralCliIo,
  renderArtifact: PublishArtifactRenderer,
): Promise<number> {
  const cwd = normalizePosixPath(io.cwd ? io.cwd() : '.');
  let discovered: { sources: DiscoveredSource[]; scanRoot: string; scannedDirs: string[] };
  try {
    discovered = await discoverCoralSources(io, cwd, params.rawInputs);
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error);
    io.writeStderr(`error [coral.cli.io.error]: ${detail}\n`);
    return 1;
  }

  const outDirFull = params.outDir ? resolvePath(cwd, params.outDir) : undefined;
  const manifestFull = params.manifest ? resolvePath(cwd, params.manifest) : undefined;
  const diffOutDirFull = params.diffOutDir ? resolvePath(cwd, params.diffOutDir) : undefined;
  const summaryOutFull = params.summaryOut ? resolvePath(cwd, params.summaryOut) : undefined;
  const manifestBaseDir = manifestFull ? dirnamePath(manifestFull) : cwd;

  const plannedBySource = discovered.sources.map((source) => ({
    source,
    planned: planOutputsForSource(source, outDirFull, params.formats, params.theme),
  }));
  const expectedOutputPaths = new Set<string>();
  for (const { planned } of plannedBySource) {
    for (const out of planned) {
      expectedOutputPaths.add(out.fullPath);
    }
  }

  // Enforce strict --check write boundary before any reading/rendering/writing
  if (params.check) {
    const boundaryError = validateCheckWriteBoundary({
      outDirFull,
      manifestFull,
      scannedDirs: discovered.scannedDirs,
      expectedOutputPaths,
      diffOutDirFull,
      summaryOutFull,
    });
    if (boundaryError) {
      io.writeStderr(`Usage error: ${boundaryError}\n`);
      return 2;
    }
  }

  const manifestEntries: PublishManifestEntry[] = [];
  const issues: PublishIssue[] = [];
  const currentSvgs = new Map<string, { fullPath: string; content: string }>();
  const failedSvgRelKeys = new Set<string>();

  const fileExists = async (p: string): Promise<boolean> => {
    if (io.exists) {
      try {
        return await io.exists(p);
      } catch {
        return false;
      }
    }
    try {
      await io.readFileText(p);
      return true;
    } catch {
      return false;
    }
  };

  for (const { source, planned } of plannedBySource) {
    const markSourceSvgsFailed = () => {
      for (const out of planned) {
        if (out.format === 'svg') failedSvgRelKeys.add(out.relFromOutRoot);
      }
    };

    let sourceText: string;
    try {
      sourceText = await io.readFileText(source.fullPath);
    } catch (error) {
      const detail = error instanceof Error ? error.message : String(error);
      markSourceSvgsFailed();
      issues.push({
        status: 'invalid',
        path: source.displayPath,
        reason: `Could not read source file: ${detail}`,
      });
      continue;
    }

    const entryOutputs: PublishManifestOutput[] = [];
    let sourceFailed = false;

    for (const out of planned) {
      const rendered = await renderArtifact(sourceText, {
        format: out.format,
        style: params.style,
        theme: out.theme ?? 'light',
        direction: params.direction,
        strict: params.strict,
      });

      if (!rendered.ok) {
        markSourceSvgsFailed();
        issues.push({
          status: 'invalid',
          path: source.displayPath,
          reason: rendered.diagnostics.map((d) => `[${d.code}] ${d.message}`).join('; '),
          diagnostics: rendered.diagnostics,
        });
        sourceFailed = true;
        break;
      }

      const content = rendered.content.endsWith('\n') ? rendered.content : `${rendered.content}\n`;
      if (out.format === 'svg') {
        currentSvgs.set(out.relFromOutRoot, { fullPath: out.fullPath, content });
      }

      const hash = await sha256Hex(content);
      entryOutputs.push({
        path: relativePath(manifestBaseDir, out.fullPath),
        format: out.format,
        ...(out.theme ? { theme: out.theme } : {}),
        sha256: hash,
      });

      if (params.check) {
        const exists = await fileExists(out.fullPath);
        if (!exists) {
          issues.push({
            status: 'missing',
            path: relativePath(cwd, out.fullPath),
            reason: `Expected output for "${source.displayPath}" does not exist.`,
          });
        } else {
          try {
            const existing = await io.readFileText(out.fullPath);
            if (existing !== content) {
              issues.push({
                status: 'stale',
                path: relativePath(cwd, out.fullPath),
                reason: `Rendered output is stale compared to "${source.displayPath}".`,
              });
            }
          } catch (error) {
            const detail = error instanceof Error ? error.message : String(error);
            issues.push({
              status: 'invalid',
              path: relativePath(cwd, out.fullPath),
              reason: `Could not read existing output: ${detail}`,
            });
          }
        }
      } else {
        try {
          await writeFileCreatingParents(io, out.fullPath, content);
        } catch (error) {
          const detail = error instanceof Error ? error.message : String(error);
          issues.push({
            status: 'invalid',
            path: relativePath(cwd, out.fullPath),
            reason: `Could not write output file: ${detail}`,
          });
          sourceFailed = true;
          break;
        }
      }
    }

    if (!sourceFailed) {
      manifestEntries.push({
        source: relativePath(manifestBaseDir, source.fullPath),
        outputs: entryOutputs,
      });
    }
  }

  manifestEntries.sort((a, b) => cmpCodeUnit(a.source, b.source));

  const manifestObject: PublishManifest = {
    schemaVersion: 1,
    coralVersion: params.coralVersion,
    options: {
      formats: [...params.formats],
      style: params.style,
      theme: params.theme,
      ...(params.direction ? { direction: params.direction } : {}),
      ...(params.strict ? { strict: true } : {}),
    },
    entries: manifestEntries,
  };
  const manifestJson = `${JSON.stringify(manifestObject, null, 2)}\n`;

  // Orphan & manifest checks in --check mode (strictly read-only on sources/outputs/manifest)
  if (params.check) {
    const reportedOrphans = new Set<string>();
    const addOrphan = (fullPath: string, reason: string) => {
      if (reportedOrphans.has(fullPath)) return;
      reportedOrphans.add(fullPath);
      issues.push({
        status: 'orphaned',
        path: relativePath(cwd, fullPath),
        reason,
      });
    };

    if (manifestFull) {
      const hasManifest = await fileExists(manifestFull);
      if (!hasManifest) {
        issues.push({
          status: 'missing',
          path: relativePath(cwd, manifestFull),
          reason: 'Publish manifest file does not exist.',
        });
      } else {
        let existingManifestText: string | undefined;
        try {
          existingManifestText = await io.readFileText(manifestFull);
        } catch (error) {
          const detail = error instanceof Error ? error.message : String(error);
          issues.push({
            status: 'invalid',
            path: relativePath(cwd, manifestFull),
            reason: `Could not read publish manifest: ${detail}`,
          });
        }
        if (existingManifestText !== undefined) {
          const allowedManifestRoots = [
            manifestBaseDir,
            ...(outDirFull ? [outDirFull] : []),
            discovered.scanRoot,
          ];
          try {
            const parsed = JSON.parse(existingManifestText) as Partial<PublishManifest>;
            if (Array.isArray(parsed.entries)) {
              for (const entry of parsed.entries) {
                if (!Array.isArray(entry.outputs)) continue;
                for (const output of entry.outputs) {
                  if (typeof output?.path !== 'string') continue;
                  const trackedFull = resolvePath(manifestBaseDir, output.path);
                  const withinAllowedRoot =
                    isPathWithinBase(cwd, trackedFull) &&
                    allowedManifestRoots.some((root) => isPathWithinBase(root, trackedFull));
                  if (isAbsolutePath(output.path) || !withinAllowedRoot) {
                    issues.push({
                      status: 'invalid',
                      path: output.path,
                      reason: `Manifest output path "${output.path}" escapes the allowed manifest/output directories.`,
                    });
                    continue;
                  }
                  if (!expectedOutputPaths.has(trackedFull)) {
                    addOrphan(
                      trackedFull,
                      `Tracked in manifest for deleted or renamed source "${entry.source ?? ''}".`,
                    );
                  }
                }
              }
            }
          } catch {
            issues.push({
              status: 'invalid',
              path: relativePath(cwd, manifestFull),
              reason: 'Existing publish manifest is not valid JSON.',
            });
          }
          const hasInvalidSource = issues.some((i) => i.status === 'invalid');
          if (!hasInvalidSource && existingManifestText !== manifestJson) {
            issues.push({
              status: 'stale',
              path: relativePath(cwd, manifestFull),
              reason: 'Publish manifest is out of date.',
            });
          }
        }
      }
    }

    const orphanScanDirs: string[] = [];
    if (outDirFull) {
      if (await fileExists(outDirFull)) {
        orphanScanDirs.push(outDirFull);
      }
    } else if (params.pruneCheck) {
      orphanScanDirs.push(...discovered.scannedDirs);
    }

    const skipArtifactDirs = new Set<string>(diffOutDirFull ? [diffOutDirFull] : []);
    for (const dirToScan of orphanScanDirs) {
      const existingOutputs: string[] = [];
      try {
        await collectFilesMatching(
          io,
          dirToScan,
          (name, fullPath) => {
            if (name.endsWith('.diff.svg')) return false;
            if (summaryOutFull && fullPath === summaryOutFull) return false;
            if (diffOutDirFull && isPathWithinBase(diffOutDirFull, fullPath)) return false;
            return name.endsWith('.svg') || name.endsWith('.txt');
          },
          existingOutputs,
          skipArtifactDirs,
        );
      } catch (error) {
        const detail = error instanceof Error ? error.message : String(error);
        issues.push({
          status: 'invalid',
          path: relativePath(cwd, dirToScan),
          reason: `Could not scan directory for orphaned outputs: ${detail}`,
        });
        continue;
      }
      for (const fileFull of existingOutputs) {
        if (fileFull === manifestFull) continue;
        if (!expectedOutputPaths.has(fileFull)) {
          addOrphan(fileFull, 'Output file has no matching .coral source.');
        }
      }
    }
  } else if (manifestFull && issues.length === 0) {
    try {
      await writeFileCreatingParents(io, manifestFull, manifestJson);
    } catch (error) {
      const detail = error instanceof Error ? error.message : String(error);
      issues.push({
        status: 'invalid',
        path: relativePath(cwd, manifestFull),
        reason: `Could not write manifest: ${detail}`,
      });
    }
  }

  // Optional --diff-base comparison (SVG format only)
  let diffs: PublishDiffReport | undefined;
  if (params.diffBase) {
    if (!params.formats.includes('svg')) {
      io.writeStderr(
        'warning [coral.cli.publish.diff-skipped]: --diff-base skipped because --format does not include svg.\n',
      );
    } else {
      const diffBaseFull = resolvePath(cwd, params.diffBase);
      const baseSvgs = new Map<string, string>();
      let diffBaseReadable = true;

      if (await fileExists(diffBaseFull)) {
        try {
          if (io.stat) {
            const st = await io.stat(diffBaseFull);
            if (!st.isDirectory) {
              diffBaseReadable = false;
              issues.push({
                status: 'invalid',
                path: relativePath(cwd, diffBaseFull),
                reason: '--diff-base path must be a directory.',
              });
            }
          }
          if (diffBaseReadable) {
            const baseFiles: string[] = [];
            const skipDiffDirs = new Set<string>(diffOutDirFull ? [diffOutDirFull] : []);
            await collectFilesMatching(
              io,
              diffBaseFull,
              (name, fullPath) => {
                if (!name.endsWith('.svg') || name.endsWith('.diff.svg')) return false;
                if (diffOutDirFull && isPathWithinBase(diffOutDirFull, fullPath)) return false;
                return true;
              },
              baseFiles,
              skipDiffDirs,
            );
            for (const full of baseFiles) {
              const rel = relativePath(diffBaseFull, full);
              try {
                baseSvgs.set(rel, await io.readFileText(full));
              } catch (error) {
                const detail = error instanceof Error ? error.message : String(error);
                issues.push({
                  status: 'invalid',
                  path: relativePath(cwd, full),
                  reason: `Could not read base SVG for diff: ${detail}`,
                });
              }
            }
          }
        } catch (error) {
          diffBaseReadable = false;
          const detail = error instanceof Error ? error.message : String(error);
          issues.push({
            status: 'invalid',
            path: relativePath(cwd, diffBaseFull),
            reason: `Could not scan --diff-base directory: ${detail}`,
          });
        }
      }

      if (diffBaseReadable) {
        const allKeys = [...new Set([...baseSvgs.keys(), ...currentSvgs.keys()])].sort(cmpCodeUnit);
        diffs = {
          changed: [],
          frameShiftOnly: [],
          added: [],
          removed: [],
          unchanged: [],
          ...(summaryOutFull ? { summaryPath: relativePath(cwd, summaryOutFull) } : {}),
        };

        for (const relKey of allKeys) {
          const before = baseSvgs.get(relKey);
          const after = currentSvgs.get(relKey);
          if (before === undefined && after !== undefined) {
            diffs.added.push(relKey);
            continue;
          }
          if (before !== undefined && after === undefined) {
            if (!failedSvgRelKeys.has(relKey)) {
              diffs.removed.push(relKey);
            }
            continue;
          }
          if (before === undefined || after === undefined) continue;

          let diffResult: CoralSvgDiffResult;
          try {
            diffResult = diffCoralSvg(before, after.content, { tolerancePx: params.tolerancePx });
          } catch (error) {
            const detail =
              error instanceof SvgDiffParseError
                ? `[${error.code}] ${error.message}`
                : error instanceof Error
                  ? error.message
                  : String(error);
            issues.push({
              status: 'invalid',
              path: relKey,
              reason: `Could not diff SVG against --diff-base: ${detail}`,
            });
            continue;
          }

          if (diffResult.status === 'identical') {
            diffs.unchanged.push(relKey);
            continue;
          }

          let overlayRel: string | undefined;
          if (diffOutDirFull) {
            const overlayFileName = relKey.endsWith('.svg')
              ? `${relKey.slice(0, -'.svg'.length)}.diff.svg`
              : `${relKey}.diff.svg`;
            const overlayFull = joinPath(diffOutDirFull, overlayFileName);
            try {
              const overlaySvg = renderAlignedDiffOverlaySvg(before, after.content, diffResult, {
                title: `Visual diff: ${relKey}`,
              });
              await writeFileCreatingParents(
                io,
                overlayFull,
                overlaySvg.endsWith('\n') ? overlaySvg : `${overlaySvg}\n`,
              );
              overlayRel = relativePath(cwd, overlayFull);
            } catch (error) {
              const detail =
                error instanceof SvgDiffParseError
                  ? `[${error.code}] ${error.message}`
                  : error instanceof Error
                    ? error.message
                    : String(error);
              issues.push({
                status: 'invalid',
                path: relativePath(cwd, overlayFull),
                reason: `Could not write diff overlay SVG: ${detail}`,
              });
            }
          }

          const entry: PublishDiffEntry = {
            path: relKey,
            status: diffResult.status,
            ...(overlayRel ? { overlayPath: overlayRel } : {}),
            diff: diffResult,
          };
          if (diffResult.status === 'changed') {
            diffs.changed.push(entry);
          } else {
            diffs.frameShiftOnly.push(entry);
          }
        }

        if (summaryOutFull) {
          try {
            await writeFileCreatingParents(io, summaryOutFull, formatCombinedDiffMarkdown(diffs));
          } catch (error) {
            const detail = error instanceof Error ? error.message : String(error);
            issues.push({
              status: 'invalid',
              path: relativePath(cwd, summaryOutFull),
              reason: `Could not write diff summary Markdown: ${detail}`,
            });
          }
        }
      }
    }
  }

  const ok = issues.length === 0;
  const remedy = !ok && params.check
    ? buildRemedyCommand({
        rawInputs: params.rawInputs,
        outDir: params.outDir,
        formats: params.formats,
        style: params.style,
        theme: params.theme,
        direction: params.direction,
        strict: params.strict,
        manifest: params.manifest,
      })
    : undefined;

  const report: PublishReport = {
    ok,
    mode: params.check ? 'check' : 'publish',
    entries: manifestEntries,
    issues,
    ...(remedy ? { remedy } : {}),
    ...(manifestFull ? { manifestPath: relativePath(cwd, manifestFull) } : {}),
    ...(diffs ? { diffs } : {}),
  };

  if (params.json) {
    io.writeStdout(`${JSON.stringify(report, null, 2)}\n`);
  } else if (!ok) {
    const lines = issues.map((issue) => `${issue.status}: ${issue.path} — ${issue.reason}`);
    if (remedy) {
      lines.push(`Remedy: ${remedy}`);
    }
    io.writeStderr(`${lines.join('\n')}\n`);
  }

  return ok ? 0 : 1;
}
