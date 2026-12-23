/**
 * Local loopback-only offline HTTP + SSE workbench server for `coral serve`.
 * Strictly CLI-only — excluded from `@coral-viz/render` library build and browser bundles.
 */
import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import { watch, type FSWatcher } from 'node:fs';
import http, { type IncomingMessage, type ServerResponse } from 'node:http';
import type { AddressInfo } from 'node:net';
import path from 'node:path';
import {
  CORAL_SURFACE_CSS_029,
  getAllNotations,
  notationRegistry,
  renderText,
  splitFontFaceCss029,
  TextRenderError,
} from '../index.js';
import { renderSavedCoralSvgOrHtml, validateSavedCoralSource } from '../cliMain.js';
import type { PublishDirection, PublishStyle } from '../cliPublish.js';
import {
  createPathJail,
  discoverCoralFiles,
  formatLoopbackUrl,
  isAllowedHostHeader,
  isAllowedOriginHeader,
  isLoopbackHost,
  isSkippedDirPath,
  normalizeRelativeCoralPath,
  readRegularFileSafe,
  resolveJailedPath,
  writeRegularFileSafe,
  type LoopbackHost,
  type PathJail,
} from './pathSafety.js';
import { renderWorkbenchHtml, WORKBENCH_CSS, WORKBENCH_JS } from './workbenchAssets.js';

export interface WorkbenchServerOptions {
  readonly targetPath: string;
  readonly host?: LoopbackHost;
  readonly port?: number;
  readonly defaultStyle?: PublishStyle;
  readonly defaultTheme?: 'light' | 'dark';
}

export interface WorkbenchServerHandle {
  readonly url: string;
  readonly host: LoopbackHost;
  readonly port: number;
  readonly sessionToken: string;
  readonly mode: 'file' | 'directory';
  readonly close: () => Promise<void>;
}

const MAX_BODY_BYTES = 2 * 1024 * 1024; // 2 MiB
const MAX_SSE_CLIENTS = 32;
const WATCH_DEBOUNCE_MS = 120;
const SSE_HEARTBEAT_MS = 25_000;

const CSP_HEADER = [
  "default-src 'none'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data:",
  "font-src 'self' data:",
  "connect-src 'self'",
  "base-uri 'none'",
  "form-action 'none'",
  "frame-ancestors 'none'",
].join('; ');

interface WorkbenchDiagnostic {
  severity: 'error' | 'warning' | 'info';
  code: string;
  message: string;
  hint?: string;
  line?: number;
  column?: number;
}

function sha256Hex(content: string): string {
  return createHash('sha256').update(content, 'utf8').digest('hex');
}

function tokensEqual(provided: string | string[] | undefined, expected: string): boolean {
  if (typeof provided !== 'string') return false;
  const a = Buffer.from(provided, 'utf8');
  const b = Buffer.from(expected, 'utf8');
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

function isAllowedSecFetchSite(header: string | string[] | undefined): boolean {
  if (header === undefined) return true;
  if (typeof header !== 'string') return false;
  const normalized = header.trim().toLowerCase();
  return normalized === 'same-origin' || normalized === 'none';
}

export function normalizeServeStyle(raw: string | undefined): PublishStyle | undefined {
  if (raw === undefined) return 'anemone';
  if (raw === 'ane' || raw === 'anemone') return 'anemone';
  if (raw === 'pf' || raw === 'parrotfish') return 'parrotfish';
  if (raw === 'hifi' || raw === 'lowfi') return raw;
  return undefined;
}

function normalizeDirection(raw: unknown): PublishDirection | undefined {
  if (raw === 'RIGHT' || raw === 'DOWN' || raw === 'LEFT' || raw === 'UP') {
    return raw;
  }
  return undefined;
}

function setSecurityHeaders(res: ServerResponse): void {
  res.setHeader('Content-Security-Policy', CSP_HEADER);
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('Cache-Control', 'no-store');
}

function sendJson(
  res: ServerResponse,
  status: number,
  payload: unknown,
  closeSocketFor?: IncomingMessage,
): void {
  setSecurityHeaders(res);
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  if (closeSocketFor) {
    res.setHeader('Connection', 'close');
    res.once('finish', () => {
      const sock = closeSocketFor.socket;
      if (!sock || sock.destroyed) return;
      sock.end();
      const timer = setTimeout(() => {
        if (!sock.destroyed) sock.destroy();
      }, 500);
      timer.unref();
      sock.once('close', () => clearTimeout(timer));
    });
  }
  res.end(JSON.stringify(payload));
}

function sendText(res: ServerResponse, status: number, contentType: string, body: string): void {
  setSecurityHeaders(res);
  res.statusCode = status;
  res.setHeader('Content-Type', contentType);
  res.end(body);
}

type JsonBodyResult =
  | { readonly ok: true; readonly data: Record<string, unknown> }
  | { readonly ok: false; readonly status: 400 | 413; readonly error: string; readonly closeConnection?: boolean };

async function readJsonBody(req: IncomingMessage): Promise<JsonBodyResult> {
  const declaredLen = req.headers['content-length'];
  if (declaredLen !== undefined) {
    if (Array.isArray(declaredLen) || !/^\d+$/.test(declaredLen.trim())) {
      return { ok: false, status: 400, error: 'Invalid Content-Length header.', closeConnection: true };
    }
    const parsedLen = Number(declaredLen);
    if (!Number.isSafeInteger(parsedLen) || parsedLen > MAX_BODY_BYTES) {
      return { ok: false, status: 413, error: 'Request body exceeds 2 MiB limit.', closeConnection: true };
    }
  }

  return new Promise((resolve) => {
    const chunks: Buffer[] = [];
    let totalBytes = 0;
    let settled = false;

    const cleanup = () => {
      req.off('data', onData);
      req.off('end', onEnd);
      req.off('error', onError);
      req.off('close', onClose);
    };

    const finish = (result: JsonBodyResult) => {
      if (settled) return;
      settled = true;
      cleanup();
      resolve(result);
    };

    const onData = (chunk: Buffer | string) => {
      const buf = typeof chunk === 'string' ? Buffer.from(chunk, 'utf8') : chunk;
      totalBytes += buf.length;
      if (totalBytes > MAX_BODY_BYTES) {
        chunks.length = 0;
        req.pause();
        finish({ ok: false, status: 413, error: 'Request body exceeds 2 MiB limit.', closeConnection: true });
        return;
      }
      chunks.push(buf);
    };

    const onEnd = () => {
      const raw = Buffer.concat(chunks).toString('utf8');
      if (raw.trim().length === 0) {
        finish({ ok: true, data: {} });
        return;
      }
      try {
        const parsed: unknown = JSON.parse(raw);
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
          finish({ ok: false, status: 400, error: 'Expected JSON object body.' });
          return;
        }
        finish({ ok: true, data: parsed as Record<string, unknown> });
      } catch {
        finish({ ok: false, status: 400, error: 'Malformed JSON body.' });
      }
    };

    const onError = () => {
      finish({ ok: false, status: 400, error: 'Failed to read request body.' });
    };

    const onClose = () => {
      if (!req.readableEnded) {
        finish({ ok: false, status: 400, error: 'Request body stream aborted.' });
      }
    };

    req.on('data', onData);
    req.on('end', onEnd);
    req.on('error', onError);
    req.on('close', onClose);
  });
}

function dedupeDiagnostics(items: readonly WorkbenchDiagnostic[]): WorkbenchDiagnostic[] {
  const byKey = new Map<string, WorkbenchDiagnostic>();
  for (const item of items) {
    const key = `${item.severity}|${item.code}|${item.line ?? ''}|${item.column ?? ''}|${item.message}`;
    const existing = byKey.get(key);
    if (!existing || (!existing.hint && item.hint)) {
      byKey.set(key, item);
    }
  }
  return [...byKey.values()];
}

async function renderSourceForWorkbench(params: {
  source: string;
  style: PublishStyle;
  theme: 'light' | 'dark';
  direction?: PublishDirection;
}): Promise<{
  ok: boolean;
  svg?: string;
  fontCss?: string;
  surfaceCss?: string;
  diagnostics: WorkbenchDiagnostic[];
  notices: WorkbenchDiagnostic[];
}> {
  const checked = validateSavedCoralSource(params.source);
  const rendered = await renderSavedCoralSvgOrHtml(params.source, {
    format: 'svg',
    normalizedStyle: params.style,
    theme: params.theme,
    direction: params.direction,
    strict: false,
  });

  if (rendered.ok) {
    let fontCss = '';
    const svg = rendered.artifact.replace(/<style>([^<]*)<\/style>/, (_match, css: string) => {
      const split = splitFontFaceCss029(css);
      fontCss = split.faces;
      return `<style>${split.rest}</style>`;
    });
    return {
      ok: true,
      svg,
      fontCss,
      surfaceCss: CORAL_SURFACE_CSS_029,
      diagnostics: dedupeDiagnostics(checked.diagnostics),
      notices: dedupeDiagnostics(rendered.notices),
    };
  }

  return {
    ok: false,
    diagnostics: dedupeDiagnostics([...rendered.diagnostics, ...checked.diagnostics]),
    notices: [],
  };
}

function makeExportFilename(rawFilename: unknown, ext: string): string {
  const fallback = `diagram.${ext}`;
  if (typeof rawFilename !== 'string' || rawFilename.trim().length === 0) {
    return fallback;
  }
  const base = path.basename(rawFilename.replaceAll('\\', '/')).replace(/\.coral$/i, '');
  const sanitized = base
    .replace(/[^A-Za-z0-9._-]/g, '_')
    .replace(/^\.+/, '')
    .slice(0, 128);
  return sanitized.length > 0 ? `${sanitized}.${ext}` : fallback;
}

export async function createWorkbenchServer(
  options: WorkbenchServerOptions,
): Promise<WorkbenchServerHandle> {
  const host: LoopbackHost = options.host ?? '127.0.0.1';
  if (!isLoopbackHost(host)) {
    throw new Error(`Refusing to bind non-loopback host "${host}".`);
  }
  const requestedPort = options.port ?? 4173;
  const defaultStyle: PublishStyle = options.defaultStyle ?? 'anemone';
  const defaultTheme: 'light' | 'dark' = options.defaultTheme ?? 'light';

  const jailResult = await createPathJail(options.targetPath);
  if (!jailResult.ok) {
    throw new Error(jailResult.message);
  }
  const jail: PathJail = jailResult.jail;
  const sessionToken = randomBytes(24).toString('hex');

  const knownHashes = new Map<string, string>();
  const pathLocks = new Map<string, Promise<void>>();
  let knownFilesList: string[] = await discoverCoralFiles(jail);

  async function withPathLock<T>(key: string, fn: () => Promise<T>): Promise<T> {
    const prev = pathLocks.get(key) ?? Promise.resolve();
    let release!: () => void;
    const next = new Promise<void>((r) => {
      release = r;
    });
    const tail = prev.then(
      () => next,
      () => next,
    );
    pathLocks.set(key, tail);
    await prev;
    try {
      return await fn();
    } finally {
      release();
      if (pathLocks.get(key) === tail) {
        pathLocks.delete(key);
      }
    }
  }

  // Seed initial file hashes (bounded to avoid scanning massive repos synchronously)
  for (const rel of knownFilesList.slice(0, 64)) {
    const resolved = await resolveJailedPath(jail, rel);
    if (resolved.ok) {
      const readRes = await readRegularFileSafe(resolved.realPath, MAX_BODY_BYTES);
      if (readRes.ok) {
        knownHashes.set(resolved.realPath, sha256Hex(readRes.content));
      }
    }
  }

  const sseClients = new Set<{ res: ServerResponse; cleanup: () => void }>();
  const debounceTimers = new Map<string, NodeJS.Timeout>();
  let filesRefreshTimer: NodeJS.Timeout | undefined;
  const watchers: FSWatcher[] = [];
  let closed = false;

  function broadcastSse(eventName: string, payload: unknown): void {
    const frame = `event: ${eventName}\ndata: ${JSON.stringify(payload)}\n\n`;
    for (const client of sseClients) {
      if (!client.res.writableEnded) {
        client.res.write(frame);
      }
    }
  }

  function scheduleFileCheck(relPath: string): void {
    if (closed) return;
    const prev = debounceTimers.get(relPath);
    if (prev) clearTimeout(prev);
    const timer = setTimeout(() => {
      debounceTimers.delete(relPath);
      void checkFileChange(relPath);
    }, WATCH_DEBOUNCE_MS);
    debounceTimers.set(relPath, timer);
  }

  async function checkFileChange(relPath: string): Promise<void> {
    if (closed) return;
    const preResolved = await resolveJailedPath(jail, relPath);
    if (closed || !preResolved.ok) return;
    await withPathLock(preResolved.realPath, async () => {
      if (closed) return;
      const resolved = await resolveJailedPath(jail, relPath);
      if (closed || !resolved.ok) return;
      const readRes = await readRegularFileSafe(resolved.realPath, MAX_BODY_BYTES);
      if (closed || !readRes.ok) return;
      const nextHash = sha256Hex(readRes.content);
      if (knownHashes.get(resolved.realPath) === nextHash) {
        return;
      }
      knownHashes.set(resolved.realPath, nextHash);
      broadcastSse('file-changed', { path: resolved.relPath, content: readRes.content, etag: nextHash });
    });
  }

  function scheduleFilesListRefresh(): void {
    if (closed || jail.mode !== 'directory') return;
    if (filesRefreshTimer) clearTimeout(filesRefreshTimer);
    filesRefreshTimer = setTimeout(() => {
      filesRefreshTimer = undefined;
      void refreshFilesList();
    }, WATCH_DEBOUNCE_MS);
  }

  async function refreshFilesList(): Promise<void> {
    if (closed || jail.mode !== 'directory') return;
    const nextFiles = await discoverCoralFiles(jail);
    if (closed) return;
    const changed =
      nextFiles.length !== knownFilesList.length ||
      nextFiles.some((f, idx) => f !== knownFilesList[idx]);
    if (changed) {
      knownFilesList = nextFiles;
      broadcastSse('files-updated', { files: nextFiles });
    }
  }

  function attachWatchers(): void {
    const handleFsEvent = (_eventType: string, filename: string | Buffer | null) => {
      if (closed) return;
      if (jail.mode === 'file') {
        if (!jail.singleFileName) return;
        const changedName = filename
          ? path.basename(filename.toString().replaceAll('\\', '/'))
          : null;
        if (!changedName || changedName === jail.singleFileName) {
          scheduleFileCheck(jail.singleFileName);
        }
        return;
      }

      if (filename) {
        const rawName = filename.toString();
        if (isSkippedDirPath(rawName)) {
          return;
        }
        scheduleFilesListRefresh();
        const normalized = normalizeRelativeCoralPath(rawName);
        if (normalized) {
          scheduleFileCheck(normalized);
        }
      } else {
        scheduleFilesListRefresh();
        for (const rel of knownFilesList) {
          scheduleFileCheck(rel);
        }
      }
    };

    try {
      const watcher = watch(
        jail.rootReal,
        jail.mode === 'directory' ? { recursive: true } : undefined,
        handleFsEvent,
      );
      watcher.on('error', () => {
        // Ignore transient watcher errors
      });
      watchers.push(watcher);
    } catch {
      // Fallback for filesystems that do not support recursive watch
      try {
        const watcher = watch(jail.rootReal, handleFsEvent);
        watcher.on('error', () => {});
        watchers.push(watcher);
      } catch {
        // Non-fatal: manual reload still works even if OS watch limits are exhausted
      }
    }
  }

  let boundPort = requestedPort;

  const server = http.createServer((req, res) => {
    void handleRequest(req, res).catch((err: unknown) => {
      if (!res.headersSent) {
        sendJson(res, 500, {
          ok: false,
          error: err instanceof Error ? err.message : 'Internal server error.',
        });
      }
    });
  });

  async function handleRequest(req: IncomingMessage, res: ServerResponse): Promise<void> {
    // 1. DNS rebinding guard: require exact Host header matching bound loopback host & port
    if (!isAllowedHostHeader(req.headers.host, host, boundPort)) {
      sendJson(res, 403, { ok: false, error: 'Forbidden Host header.' });
      return;
    }

    // 2. Origin guard (when Origin header is present), scoped strictly to bound host & port
    if (!isAllowedOriginHeader(req.headers.origin, host, boundPort)) {
      sendJson(res, 403, { ok: false, error: 'Forbidden Origin header.' });
      return;
    }

    const rawUrl = req.url ?? '/';
    if (rawUrl.startsWith('//')) {
      sendJson(res, 400, { ok: false, error: 'Malformed request path.' });
      return;
    }

    let url: URL;
    try {
      url = new URL(rawUrl, formatLoopbackUrl(host, boundPort));
    } catch {
      sendJson(res, 400, { ok: false, error: 'Malformed request URL.' });
      return;
    }

    const method = (req.method ?? 'GET').toUpperCase();
    const pathname = url.pathname;

    // 3. Sec-Fetch-Site guard on all /api/* routes
    if (pathname.startsWith('/api/') && !isAllowedSecFetchSite(req.headers['sec-fetch-site'])) {
      sendJson(res, 403, { ok: false, error: 'Forbidden Sec-Fetch-Site header.' });
      return;
    }

    // 4. CSRF & local-session token guard on all POST/PUT requests and GET API endpoints
    if (method === 'GET' && pathname === '/api/events') {
      const providedToken =
        req.headers['x-coral-token'] ?? url.searchParams.get('token') ?? undefined;
      if (!tokensEqual(providedToken, sessionToken)) {
        sendJson(res, 403, { ok: false, error: 'Missing or invalid session token.' });
        return;
      }
    } else {
      const requiresToken =
        method === 'POST' ||
        method === 'PUT' ||
        (method === 'GET' && (pathname === '/api/state' || pathname === '/api/completions'));
      if (requiresToken) {
        if (!tokensEqual(req.headers['x-coral-token'], sessionToken)) {
          sendJson(res, 403, { ok: false, error: 'Missing or invalid X-Coral-Token header.' });
          return;
        }
      }
    }

    // Static self-contained offline assets
    if (method === 'GET' && pathname === '/') {
      sendText(
        res,
        200,
        'text/html; charset=utf-8',
        renderWorkbenchHtml({
          sessionToken,
          defaultStyle,
          defaultTheme,
          mode: jail.mode,
        }),
      );
      return;
    }
    if (method === 'GET' && pathname === '/workbench.css') {
      sendText(res, 200, 'text/css; charset=utf-8', WORKBENCH_CSS);
      return;
    }
    if (method === 'GET' && pathname === '/workbench.js') {
      sendText(res, 200, 'application/javascript; charset=utf-8', WORKBENCH_JS);
      return;
    }

    // GET /api/events (SSE)
    if (method === 'GET' && pathname === '/api/events') {
      if (sseClients.size >= MAX_SSE_CLIENTS) {
        sendJson(res, 503, { ok: false, error: 'Too many active SSE clients.' });
        return;
      }
      setSecurityHeaders(res);
      res.writeHead(200, {
        'Content-Type': 'text/event-stream; charset=utf-8',
        'Cache-Control': 'no-store, no-transform',
        Connection: 'keep-alive',
        'X-Accel-Buffering': 'no',
      });
      res.write(': connected\n\n');
      const heartbeat = setInterval(() => {
        if (!res.writableEnded) {
          res.write(': keepalive\n\n');
        }
      }, SSE_HEARTBEAT_MS);
      let cleanedUp = false;
      const entry = {
        res,
        cleanup: () => {
          if (cleanedUp) return;
          cleanedUp = true;
          clearInterval(heartbeat);
          sseClients.delete(entry);
          req.off('close', entry.cleanup);
          res.off('close', entry.cleanup);
          res.off('error', entry.cleanup);
        },
      };
      sseClients.add(entry);
      req.on('close', entry.cleanup);
      res.on('close', entry.cleanup);
      res.on('error', entry.cleanup);
      return;
    }

    // GET /api/state?path=<rel>
    if (method === 'GET' && pathname === '/api/state') {
      const files = await discoverCoralFiles(jail);
      knownFilesList = files;
      const requestedStyle = normalizeServeStyle(url.searchParams.get('style') ?? undefined) ?? defaultStyle;
      const rawTheme = url.searchParams.get('theme');
      const theme: 'light' | 'dark' = rawTheme === 'dark' ? 'dark' : rawTheme === 'light' ? 'light' : defaultTheme;

      const requestedPath = url.searchParams.get('path');
      let activePath: string | null = null;
      let content = '';
      let etag = sha256Hex('');

      const targetRel =
        requestedPath !== null && requestedPath.length > 0
          ? requestedPath
          : files.length > 0
            ? files[0]!
            : null;
      if (targetRel !== null) {
        const preResolved = await resolveJailedPath(jail, targetRel);
        if (!preResolved.ok) {
          if (requestedPath !== null && requestedPath.length > 0) {
            sendJson(res, preResolved.status, { ok: false, error: preResolved.reason });
            return;
          }
        } else {
          const readOutcome = await withPathLock(preResolved.realPath, async () => {
            const resolved = await resolveJailedPath(jail, targetRel);
            if (!resolved.ok) return resolved;
            const readRes = await readRegularFileSafe(resolved.realPath, MAX_BODY_BYTES);
            if (!readRes.ok) return readRes;
            const nextEtag = sha256Hex(readRes.content);
            knownHashes.set(resolved.realPath, nextEtag);
            return {
              ok: true as const,
              relPath: resolved.relPath,
              content: readRes.content,
              etag: nextEtag,
            };
          });
          if (!readOutcome.ok) {
            sendJson(res, readOutcome.status, { ok: false, error: readOutcome.reason });
            return;
          }
          activePath = readOutcome.relPath;
          content = readOutcome.content;
          etag = readOutcome.etag;
        }
      }

      const render =
        activePath !== null
          ? await renderSourceForWorkbench({ source: content, style: requestedStyle, theme })
          : {
              ok: false,
              diagnostics: [
                {
                  severity: 'info' as const,
                  code: 'coral.serve.empty',
                  message: 'No .coral files found in the served directory.',
                },
              ],
              notices: [],
            };

      sendJson(res, 200, {
        mode: jail.mode,
        files,
        activePath,
        content,
        etag,
        style: requestedStyle,
        theme,
        render,
      });
      return;
    }

    // GET /api/completions?notation=<id>&edition=<ver>
    if (method === 'GET' && pathname === '/api/completions') {
      const notation = url.searchParams.get('notation');
      const edition = url.searchParams.get('edition') ?? '0.2.21';
      if (!notation) {
        sendJson(res, 200, {
          ok: true,
          notations: getAllNotations().map((n) => n.id),
        });
        return;
      }
      const vocab = notationRegistry.getVocabulary(notation, edition);
      if (!vocab) {
        sendJson(res, 404, { ok: false, error: `Unknown notation "${notation}".` });
        return;
      }
      sendJson(res, 200, {
        ok: true,
        notation,
        edition: vocab.edition,
        nodeTypes: vocab.nodeTypes,
        containerTypes: vocab.containerTypes,
        relations: vocab.relations,
        symbols: vocab.symbols,
        symbolVariants: vocab.symbolVariants,
      });
      return;
    }

    // POST /api/render
    if (method === 'POST' && pathname === '/api/render') {
      const parsed = await readJsonBody(req);
      if (!parsed.ok) {
        sendJson(res, parsed.status, { ok: false, error: parsed.error }, parsed.closeConnection ? req : undefined);
        return;
      }
      const { source, style: rawStyle, theme: rawTheme, direction: rawDir } = parsed.data;
      if (typeof source !== 'string') {
        sendJson(res, 400, { ok: false, error: 'Field "source" must be a string.' });
        return;
      }
      const style =
        typeof rawStyle === 'string'
          ? normalizeServeStyle(rawStyle)
          : defaultStyle;
      if (!style) {
        sendJson(res, 400, { ok: false, error: `Unsupported style "${String(rawStyle)}".` });
        return;
      }
      const theme: 'light' | 'dark' =
        rawTheme === 'dark' ? 'dark' : rawTheme === 'light' ? 'light' : defaultTheme;
      const direction = normalizeDirection(rawDir);

      const result = await renderSourceForWorkbench({ source, style, theme, direction });
      sendJson(res, 200, result);
      return;
    }

    // POST /api/export
    if (method === 'POST' && pathname === '/api/export') {
      const parsed = await readJsonBody(req);
      if (!parsed.ok) {
        sendJson(res, parsed.status, { ok: false, error: parsed.error }, parsed.closeConnection ? req : undefined);
        return;
      }
      const {
        source,
        format,
        style: rawStyle,
        theme: rawTheme,
        direction: rawDir,
        filename,
      } = parsed.data;
      if (typeof source !== 'string') {
        sendJson(res, 400, { ok: false, error: 'Field "source" must be a string.' });
        return;
      }
      if (format !== 'svg' && format !== 'html' && format !== 'txt' && format !== 'ascii') {
        sendJson(res, 400, { ok: false, error: 'Field "format" must be svg, html, txt, or ascii.' });
        return;
      }
      const style =
        typeof rawStyle === 'string'
          ? normalizeServeStyle(rawStyle)
          : defaultStyle;
      if (!style) {
        sendJson(res, 400, { ok: false, error: `Unsupported style "${String(rawStyle)}".` });
        return;
      }
      const theme: 'light' | 'dark' =
        rawTheme === 'dark' ? 'dark' : rawTheme === 'light' ? 'light' : defaultTheme;
      const direction = normalizeDirection(rawDir);

      if (format === 'svg' || format === 'html') {
        const rendered = await renderSavedCoralSvgOrHtml(source, {
          format,
          normalizedStyle: style,
          theme,
          direction,
          strict: false,
        });
        if (!rendered.ok) {
          sendJson(res, 200, { ok: false, diagnostics: rendered.diagnostics });
          return;
        }
        sendJson(res, 200, {
          ok: true,
          filename: makeExportFilename(filename, format),
          mimeType: format === 'html' ? 'text/html; charset=utf-8' : 'image/svg+xml; charset=utf-8',
          content: rendered.artifact,
        });
        return;
      }

      try {
        const textResult = await renderText(source, {
          ...(format === 'ascii' ? { charset: 'ascii' as const } : {}),
          ...(direction ? { direction } : {}),
        });
        sendJson(res, 200, {
          ok: true,
          filename: makeExportFilename(filename, 'txt'),
          mimeType: 'text/plain; charset=utf-8',
          content: textResult.text,
        });
      } catch (error) {
        sendJson(res, 200, {
          ok: false,
          diagnostics:
            error instanceof TextRenderError
              ? error.diagnostics
              : [{ severity: 'error', code: 'coral.serve.export.failed', message: String(error) }],
        });
      }
      return;
    }

    // PUT /api/file (serialized per relPath with checkFileChange)
    if (method === 'PUT' && pathname === '/api/file') {
      const parsed = await readJsonBody(req);
      if (!parsed.ok) {
        sendJson(res, parsed.status, { ok: false, error: parsed.error }, parsed.closeConnection ? req : undefined);
        return;
      }
      const { path: relReqPath, content, expectedEtag, force } = parsed.data;
      if (typeof relReqPath !== 'string' || typeof content !== 'string') {
        sendJson(res, 400, { ok: false, error: 'Fields "path" and "content" must be strings.' });
        return;
      }
      const normalizedLockKey = normalizeRelativeCoralPath(relReqPath);
      if (!normalizedLockKey) {
        sendJson(res, 400, { ok: false, error: 'Invalid .coral relative path.' });
        return;
      }
      const preResolved = await resolveJailedPath(jail, normalizedLockKey);
      if (!preResolved.ok) {
        sendJson(res, preResolved.status, { ok: false, error: preResolved.reason });
        return;
      }

      await withPathLock(preResolved.realPath, async () => {
        const resolved = await resolveJailedPath(jail, normalizedLockKey);
        if (!resolved.ok) {
          sendJson(res, resolved.status, { ok: false, error: resolved.reason });
          return;
        }
        if (resolved.realPath !== preResolved.realPath) {
          sendJson(res, 403, { ok: false, error: 'Target path changed during save.' });
          return;
        }

        const diskRead = await readRegularFileSafe(resolved.realPath, MAX_BODY_BYTES);
        if (!diskRead.ok) {
          sendJson(res, diskRead.status, { ok: false, error: diskRead.reason });
          return;
        }
        const diskContent = diskRead.content;
        const diskEtag = sha256Hex(diskContent);
        const isForce = force === true;

        if (!isForce && diskEtag !== expectedEtag) {
          sendJson(res, 409, {
            ok: false,
            conflict: true,
            diskContent,
            diskEtag,
          });
          return;
        }

        const writeRes = await writeRegularFileSafe(resolved.realPath, content);
        if (!writeRes.ok) {
          sendJson(res, writeRes.status, { ok: false, error: writeRes.reason });
          return;
        }

        // Update knownHashes ONLY after write succeeds while still holding the per-path mutex
        const nextEtag = sha256Hex(content);
        knownHashes.set(resolved.realPath, nextEtag);
        sendJson(res, 200, { ok: true, path: resolved.relPath, etag: nextEtag });
      });
      return;
    }

    sendJson(res, 404, { ok: false, error: 'Not found.' });
  }

  await new Promise<void>((resolve, reject) => {
    const onError = (err: Error) => {
      server.off('listening', onListening);
      reject(err);
    };
    const onListening = () => {
      server.off('error', onError);
      const addr = server.address() as AddressInfo;
      boundPort = addr.port;
      resolve();
    };
    server.once('error', onError);
    server.once('listening', onListening);
    server.listen(requestedPort, host);
  });

  attachWatchers();

  const close = async (): Promise<void> => {
    if (closed) return;
    closed = true;
    for (const timer of debounceTimers.values()) {
      clearTimeout(timer);
    }
    debounceTimers.clear();
    if (filesRefreshTimer) {
      clearTimeout(filesRefreshTimer);
      filesRefreshTimer = undefined;
    }
    for (const watcher of watchers) {
      try {
        watcher.close();
      } catch {
        // ignore
      }
    }
    watchers.length = 0;
    for (const client of [...sseClients]) {
      client.cleanup();
      try {
        client.res.end();
      } catch {
        // ignore
      }
    }
    sseClients.clear();
    await new Promise<void>((resolve) => {
      server.close(() => resolve());
      server.closeAllConnections?.();
    });
  };

  return {
    url: formatLoopbackUrl(host, boundPort),
    host,
    port: boundPort,
    sessionToken,
    mode: jail.mode,
    close,
  };
}
