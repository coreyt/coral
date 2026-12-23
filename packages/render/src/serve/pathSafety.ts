/**
 * Security & cross-platform path containment helpers for `coral serve`.
 * Strictly CLI-only — excluded from `@coral-viz/render` library build and browser bundles.
 */
import { constants as fsConstants } from 'node:fs';
import { lstat, open, readdir, realpath, stat } from 'node:fs/promises';
import path from 'node:path';

export type LoopbackHost = '127.0.0.1' | '::1' | 'localhost';

export interface PathJail {
  readonly mode: 'file' | 'directory';
  readonly rootReal: string;
  readonly singleFileReal?: string;
  readonly singleFileName?: string;
}

export type JailedPathResult =
  | { readonly ok: true; readonly relPath: string; readonly realPath: string }
  | { readonly ok: false; readonly status: 400 | 403 | 404; readonly reason: string };

type SafeFileReadResult =
  | { readonly ok: true; readonly content: string }
  | { readonly ok: false; readonly status: 403 | 404 | 413; readonly reason: string };

type SafeFileWriteResult =
  | { readonly ok: true }
  | { readonly ok: false; readonly status: 403 | 404; readonly reason: string };

const SKIP_DIRS = new Set(['node_modules', '.git', 'dist', 'build']);
const WINDOWS_RESERVED_NAME_RE = /^(?:CON|PRN|AUX|NUL|COM[1-9]|LPT[1-9])(?:\.|$)/i;
const DEFAULT_MAX_DEPTH = 12;
const DEFAULT_MAX_FILES = 500;
const DEFAULT_MAX_ENTRIES = 10_000;
const O_NOFOLLOW_FLAG = typeof fsConstants.O_NOFOLLOW === 'number' ? fsConstants.O_NOFOLLOW : 0;

/** Accepts ONLY strict loopback addresses: `127.0.0.1`, `::1`, or `localhost`. */
export function isLoopbackHost(host: string): host is LoopbackHost {
  const normalized = host.trim().toLowerCase();
  return normalized === '127.0.0.1' || normalized === '::1' || normalized === 'localhost';
}

export function normalizeLoopbackHost(host: string): LoopbackHost | undefined {
  const normalized = host.trim().toLowerCase();
  if (normalized === '127.0.0.1' || normalized === '::1' || normalized === 'localhost') {
    return normalized;
  }
  return undefined;
}

export function formatLoopbackUrl(host: LoopbackHost, port: number): string {
  const hostPart = host === '::1' ? '[::1]' : host;
  return `http://${hostPart}:${port}/`;
}

function allowedHostNamesForBind(boundHost: LoopbackHost): readonly string[] {
  if (boundHost === '127.0.0.1') return ['127.0.0.1'];
  if (boundHost === '::1') return ['[::1]'];
  return ['localhost'];
}

/** DNS rebinding guard: require Host header matching ONLY the bound loopback host and port. */
export function isAllowedHostHeader(
  hostHeader: string | undefined,
  boundHost: LoopbackHost,
  port: number,
): boolean {
  if (!hostHeader) return false;
  const normalized = hostHeader.trim().toLowerCase();
  const expected = new Set<string>();
  for (const h of allowedHostNamesForBind(boundHost)) {
    expected.add(`${h}:${port}`);
    if (port === 80) expected.add(h);
  }
  return expected.has(normalized);
}

/** Same-origin guard for Origin header (when present), scoped strictly to the bound loopback host and port. */
export function isAllowedOriginHeader(
  originHeader: string | undefined,
  boundHost: LoopbackHost,
  port: number,
): boolean {
  if (originHeader === undefined) return true;
  const normalized = originHeader.trim().toLowerCase();
  const expected = new Set<string>();
  for (const h of allowedHostNamesForBind(boundHost)) {
    expected.add(`http://${h}:${port}`);
    if (port === 80) expected.add(`http://${h}`);
  }
  return expected.has(normalized);
}

/** Returns true if any segment of a relative watch path enters an ignored vendor/build directory. */
export function isSkippedDirPath(rawPath: string): boolean {
  const segments = rawPath.replaceAll('\\', '/').split('/');
  return segments.some((seg) => SKIP_DIRS.has(seg));
}

/**
 * Validates and normalizes a relative `.coral` path to POSIX form (`a/b/c.coral`).
 * Rejects NUL bytes, drive letters, absolute paths, `.` / `..` segments, and non-`.coral` extensions.
 */
export function normalizeRelativeCoralPath(raw: string): string | undefined {
  if (typeof raw !== 'string' || raw.length === 0 || raw.includes('\0')) {
    return undefined;
  }
  const normalized = raw.replaceAll('\\', '/');
  if (/^[A-Za-z]:/.test(normalized) || normalized.startsWith('/')) {
    return undefined;
  }
  const segments = normalized.split('/');
  for (const segment of segments) {
    if (
      segment.length === 0 ||
      segment === '.' ||
      segment === '..' ||
      segment.includes(':') ||
      /[. ]$/.test(segment) ||
      WINDOWS_RESERVED_NAME_RE.test(segment)
    ) {
      return undefined;
    }
  }
  const filename = segments[segments.length - 1]!;
  if (!filename.toLowerCase().endsWith('.coral') || filename.length <= '.coral'.length) {
    return undefined;
  }
  return segments.join('/');
}

function isContainedInRoot(rootReal: string, targetReal: string): boolean {
  const rel = path.relative(rootReal, targetReal).replaceAll('\\', '/');
  if (
    rel === '' ||
    rel === '..' ||
    rel.startsWith('../') ||
    path.isAbsolute(rel) ||
    /^[A-Za-z]:/.test(rel)
  ) {
    return false;
  }
  return true;
}

/** Build a filesystem jail for a single `.coral` file or a directory of `.coral` files. */
export async function createPathJail(targetPath: string): Promise<
  | { readonly ok: true; readonly jail: PathJail }
  | { readonly ok: false; readonly message: string }
> {
  const resolved = path.resolve(targetPath);
  let info;
  try {
    info = await stat(resolved);
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error);
    return { ok: false, message: `Target path "${targetPath}" is not accessible: ${detail}` };
  }

  if (info.isDirectory()) {
    const rootReal = await realpath(resolved);
    return { ok: true, jail: { mode: 'directory', rootReal } };
  }

  if (info.isFile()) {
    const lower = resolved.toLowerCase();
    if (lower.endsWith('.coral.json')) {
      return {
        ok: false,
        message:
          'Workspace JSON (.coral.json) files contain editor state, not raw .coral source. Open or serve a raw .coral file instead.',
      };
    }
    if (!lower.endsWith('.coral')) {
      return {
        ok: false,
        message: `Unsupported file "${targetPath}". coral serve expects a .coral file or a directory containing .coral files.`,
      };
    }
    const singleFileReal = await realpath(resolved);
    const rootReal = path.dirname(singleFileReal);
    const singleFileName = path.basename(singleFileReal);
    if (!normalizeRelativeCoralPath(singleFileName)) {
      return {
        ok: false,
        message: `Unsupported file "${targetPath}". Resolved target "${singleFileName}" must be a valid .coral filename.`,
      };
    }
    return {
      ok: true,
      jail: { mode: 'file', rootReal, singleFileReal, singleFileName },
    };
  }

  return {
    ok: false,
    message: `Target path "${targetPath}" must be a .coral file or a directory.`,
  };
}

/** Resolve a requested relative `.coral` path inside the jail, verifying realpath containment and regular-file type. */
export async function resolveJailedPath(
  jail: PathJail,
  requestedPath: string,
): Promise<JailedPathResult> {
  const normalized = normalizeRelativeCoralPath(requestedPath);
  if (!normalized) {
    return { ok: false, status: 400, reason: 'Invalid .coral relative path.' };
  }

  if (jail.mode === 'file') {
    if (normalized !== jail.singleFileName || !jail.singleFileReal) {
      return { ok: false, status: 403, reason: 'Access outside the served .coral file is forbidden.' };
    }
    let currentReal: string;
    try {
      currentReal = await realpath(jail.singleFileReal);
    } catch {
      return { ok: false, status: 404, reason: 'Served .coral file no longer exists.' };
    }
    if (currentReal !== jail.singleFileReal || !isContainedInRoot(jail.rootReal, currentReal)) {
      return { ok: false, status: 403, reason: 'Symlink escapes served file boundary.' };
    }
    try {
      const info = await stat(currentReal);
      if (!info.isFile()) {
        return { ok: false, status: 400, reason: 'Served target is not a regular file.' };
      }
    } catch {
      return { ok: false, status: 404, reason: 'Served .coral file no longer exists.' };
    }
    return { ok: true, relPath: normalized, realPath: currentReal };
  }

  const candidate = path.resolve(jail.rootReal, normalized);
  if (!isContainedInRoot(jail.rootReal, candidate)) {
    return { ok: false, status: 403, reason: 'Path escapes served directory.' };
  }

  let targetReal: string;
  try {
    targetReal = await realpath(candidate);
  } catch (error) {
    const code = (error as NodeJS.ErrnoException).code;
    if (code === 'ENOENT' || code === 'ENOTDIR') {
      return { ok: false, status: 404, reason: 'File not found.' };
    }
    return { ok: false, status: 403, reason: 'Target path cannot be resolved safely.' };
  }

  if (!isContainedInRoot(jail.rootReal, targetReal)) {
    return { ok: false, status: 403, reason: 'Symlink escapes served directory.' };
  }
  if (!targetReal.toLowerCase().endsWith('.coral')) {
    return { ok: false, status: 403, reason: 'Target must resolve to a .coral file.' };
  }

  try {
    const info = await stat(targetReal);
    if (!info.isFile()) {
      return { ok: false, status: 400, reason: 'Target is not a regular file.' };
    }
  } catch {
    return { ok: false, status: 404, reason: 'File not found.' };
  }

  return { ok: true, relPath: normalized, realPath: targetReal };
}

/**
 * TOCTOU-hardened regular file read using `O_NOFOLLOW`, `fstat().isFile()`, and strict byte limit.
 */
export async function readRegularFileSafe(
  realPath: string,
  maxBytes: number,
): Promise<SafeFileReadResult> {
  let handle;
  try {
    handle = await open(realPath, fsConstants.O_RDONLY | O_NOFOLLOW_FLAG);
  } catch (error) {
    const code = (error as NodeJS.ErrnoException).code;
    if (code === 'ENOENT' || code === 'ENOTDIR') {
      return { ok: false, status: 404, reason: 'File not found.' };
    }
    return { ok: false, status: 403, reason: 'Refused to open target file safely.' };
  }

  try {
    const info = await handle.stat();
    if (!info.isFile()) {
      return { ok: false, status: 403, reason: 'Target is not a regular file.' };
    }
    if (info.size > maxBytes) {
      return { ok: false, status: 413, reason: 'File exceeds maximum supported size limit.' };
    }
    const buf = Buffer.alloc(maxBytes + 1);
    let offset = 0;
    while (offset < buf.length) {
      const { bytesRead } = await handle.read(buf, offset, buf.length - offset, offset);
      if (bytesRead === 0) break;
      offset += bytesRead;
    }
    if (offset > maxBytes) {
      return { ok: false, status: 413, reason: 'File exceeds maximum supported size limit.' };
    }
    return { ok: true, content: buf.subarray(0, offset).toString('utf8') };
  } finally {
    await handle.close();
  }
}

/**
 * TOCTOU-hardened regular file write using `O_NOFOLLOW` and `fstat().isFile()`.
 */
export async function writeRegularFileSafe(
  realPath: string,
  content: string,
): Promise<SafeFileWriteResult> {
  let handle;
  try {
    handle = await open(realPath, fsConstants.O_WRONLY | O_NOFOLLOW_FLAG);
  } catch (error) {
    const code = (error as NodeJS.ErrnoException).code;
    if (code === 'ENOENT' || code === 'ENOTDIR') {
      return { ok: false, status: 404, reason: 'File not found.' };
    }
    return { ok: false, status: 403, reason: 'Refused to open target file safely for writing.' };
  }

  try {
    const info = await handle.stat();
    if (!info.isFile()) {
      return { ok: false, status: 403, reason: 'Target is not a regular file.' };
    }
    const data = Buffer.from(content, 'utf8');
    let offset = 0;
    while (offset < data.length) {
      const { bytesWritten } = await handle.write(data, offset, data.length - offset, offset);
      if (bytesWritten === 0) {
        throw new Error('Short write (0 bytes written) while saving target file.');
      }
      offset += bytesWritten;
    }
    await handle.truncate(data.length);
    return { ok: true };
  } finally {
    await handle.close();
  }
}

/** Recursively discover `.coral` files inside the jail with strict depth/entry/file bounds. */
export async function discoverCoralFiles(jail: PathJail): Promise<string[]> {
  if (jail.mode === 'file') {
    return jail.singleFileName ? [jail.singleFileName] : [];
  }

  const results: string[] = [];
  const visitedDirs = new Set<string>([jail.rootReal]);
  let visitedEntries = 0;

  async function walk(currentDir: string, relPrefix: string, depth: number): Promise<void> {
    if (depth > DEFAULT_MAX_DEPTH || results.length >= DEFAULT_MAX_FILES || visitedEntries >= DEFAULT_MAX_ENTRIES) {
      return;
    }
    let entries;
    try {
      entries = await readdir(currentDir, { withFileTypes: true });
    } catch {
      return;
    }
    entries.sort((a, b) => a.name.localeCompare(b.name));

    for (const entry of entries) {
      if (results.length >= DEFAULT_MAX_FILES || visitedEntries >= DEFAULT_MAX_ENTRIES) {
        return;
      }
      visitedEntries += 1;
      const name = entry.name;
      if (SKIP_DIRS.has(name)) continue;
      const fullPath = path.join(currentDir, name);
      const relPath = relPrefix ? `${relPrefix}/${name}` : name;

      let entryIsDir = entry.isDirectory();
      let entryIsFile = entry.isFile();
      if (entry.isSymbolicLink()) {
        try {
          const real = await realpath(fullPath);
          if (!isContainedInRoot(jail.rootReal, real)) continue;
          const linkTargetStat = await lstat(real);
          entryIsDir = linkTargetStat.isDirectory();
          entryIsFile = linkTargetStat.isFile();
          if (entryIsDir) {
            if (visitedDirs.has(real)) continue;
            visitedDirs.add(real);
          } else if (entryIsFile && !real.toLowerCase().endsWith('.coral')) {
            continue;
          }
        } catch {
          continue;
        }
      }

      if (entryIsDir) {
        if (depth >= DEFAULT_MAX_DEPTH) continue;
        try {
          const dirReal = await realpath(fullPath);
          if (!isContainedInRoot(jail.rootReal, dirReal)) continue;
          if (!entry.isSymbolicLink()) {
            if (visitedDirs.has(dirReal)) continue;
            visitedDirs.add(dirReal);
          }
          await walk(fullPath, relPath, depth + 1);
        } catch {
          continue;
        }
      } else if (entryIsFile && normalizeRelativeCoralPath(relPath)) {
        results.push(relPath);
      }
    }
  }

  await walk(jail.rootReal, '', 0);
  results.sort((a, b) => a.localeCompare(b));
  return results;
}
