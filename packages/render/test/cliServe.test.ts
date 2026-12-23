import { afterEach, describe, expect, it } from 'vitest';
import http from 'node:http';
import { mkdtemp, mkdir, readFile, rename, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  createPathJail,
  isAllowedHostHeader,
  isAllowedOriginHeader,
  isLoopbackHost,
  normalizeRelativeCoralPath,
  resolveJailedPath,
} from '../src/serve/pathSafety.js';
import { createWorkbenchServer, type WorkbenchServerHandle } from '../src/serve/server.js';
import { runServeCli } from '../src/serve/index.js';

const SAMPLE_ARCH = [
  '@diagram architecture',
  '@coralVersion "0.2.21"',
  'api service as "API"',
  'db database as "Database"',
  'api -> db [reads]',
  '',
].join('\n');

const SAMPLE_FLOW = [
  '@diagram flowchart',
  '@coralVersion "0.2.21"',
  'start terminal [variant: "start"] as "Start"',
  'done terminal [variant: "end"] as "Done"',
  'start -> done',
  '',
].join('\n');

const INVALID_HINT_SOURCE = [
  '@diagram architecture',
  '@coralVersion "0.2.21"',
  'api servce as "API"',
  '',
].join('\n');

const tempDirs: string[] = [];
const activeServers: WorkbenchServerHandle[] = [];

async function makeTempDir(prefix = 'coral-serve-test-'): Promise<string> {
  const dir = await mkdtemp(join(tmpdir(), prefix));
  tempDirs.push(dir);
  return dir;
}

async function rawRequest(options: {
  port: number;
  method?: string;
  path: string;
  headers?: http.OutgoingHttpHeaders;
  body?: string | Buffer;
  chunkedBody?: Buffer[];
}): Promise<{ status: number; headers: http.IncomingHttpHeaders; body: string }> {
  return new Promise((resolve, reject) => {
    let settled = false;
    let responseStarted = false;
    const req = http.request(
      {
        hostname: '127.0.0.1',
        port: options.port,
        method: options.method ?? 'GET',
        path: options.path,
        headers: options.headers,
      },
      (res) => {
        responseStarted = true;
        const chunks: Buffer[] = [];
        res.on('data', (chunk: Buffer) => chunks.push(chunk));
        res.on('end', () => {
          if (settled) return;
          settled = true;
          resolve({
            status: res.statusCode ?? 0,
            headers: res.headers,
            body: Buffer.concat(chunks).toString('utf8'),
          });
        });
      },
    );
    req.on('error', (err) => {
      if (!settled && !responseStarted) {
        settled = true;
        reject(err);
      }
    });
    if (options.chunkedBody) {
      for (const chunk of options.chunkedBody) {
        if (req.destroyed) break;
        req.write(chunk);
      }
      if (!req.destroyed) req.end();
    } else {
      if (options.body !== undefined) {
        req.write(options.body);
      }
      req.end();
    }
  });
}

interface SseEvent {
  event: string;
  data: string;
}

function connectSse(port: number, sessionToken: string): Promise<{
  events: SseEvent[];
  waitForEvent: (predicate: (evt: SseEvent) => boolean, timeoutMs?: number) => Promise<SseEvent>;
  close: () => void;
}> {
  return new Promise((resolve, reject) => {
    const events: SseEvent[] = [];
    const waiters: Array<{
      predicate: (evt: SseEvent) => boolean;
      resolve: (evt: SseEvent) => void;
      reject: (err: Error) => void;
      timer: NodeJS.Timeout;
    }> = [];

    const req = http.request(
      {
        hostname: '127.0.0.1',
        port,
        method: 'GET',
        path: `/api/events?token=${encodeURIComponent(sessionToken)}`,
        headers: { Host: `127.0.0.1:${port}`, Accept: 'text/event-stream' },
      },
      (res) => {
        if (res.statusCode !== 200) {
          reject(new Error(`Unexpected SSE status ${res.statusCode}`));
          return;
        }
        let buffer = '';
        let currentEvent = 'message';
        let dataLines: string[] = [];

        res.setEncoding('utf8');
        res.on('data', (chunk: string) => {
          buffer += chunk;
          let idx = buffer.indexOf('\n');
          while (idx >= 0) {
            const line = buffer.slice(0, idx).replace(/\r$/, '');
            buffer = buffer.slice(idx + 1);
            if (line === '') {
              if (dataLines.length > 0) {
                const evt: SseEvent = { event: currentEvent, data: dataLines.join('\n') };
                events.push(evt);
                for (let i = waiters.length - 1; i >= 0; i -= 1) {
                  const w = waiters[i]!;
                  if (w.predicate(evt)) {
                    clearTimeout(w.timer);
                    waiters.splice(i, 1);
                    w.resolve(evt);
                  }
                }
              }
              currentEvent = 'message';
              dataLines = [];
            } else if (line.startsWith('event:')) {
              currentEvent = line.slice(6).trim();
            } else if (line.startsWith('data:')) {
              dataLines.push(line.slice(5).trim());
            }
            idx = buffer.indexOf('\n');
          }
        });

        resolve({
          events,
          waitForEvent: (predicate, timeoutMs = 4000) => {
            const existing = events.find(predicate);
            if (existing) return Promise.resolve(existing);
            return new Promise<SseEvent>((resEvt, rejEvt) => {
              const timer = setTimeout(() => {
                rejEvt(new Error(`Timed out waiting for SSE event after ${timeoutMs}ms`));
              }, timeoutMs);
              waiters.push({ predicate, resolve: resEvt, reject: rejEvt, timer });
            });
          },
          close: () => {
            req.destroy();
          },
        });
      },
    );
    req.on('error', reject);
    req.end();
  });
}

afterEach(async () => {
  while (activeServers.length > 0) {
    const srv = activeServers.pop()!;
    await srv.close();
  }
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop()!;
    await rm(dir, { recursive: true, force: true });
  }
});

describe('pathSafety & loopback validation', () => {
  it('accepts only strict loopback hosts and rejects non-loopback hosts', () => {
    expect(isLoopbackHost('127.0.0.1')).toBe(true);
    expect(isLoopbackHost('::1')).toBe(true);
    expect(isLoopbackHost('localhost')).toBe(true);
    expect(isLoopbackHost('LOCALHOST')).toBe(true);

    expect(isLoopbackHost('0.0.0.0')).toBe(false);
    expect(isLoopbackHost('::')).toBe(false);
    expect(isLoopbackHost('192.168.1.10')).toBe(false);
    expect(isLoopbackHost('10.0.0.1')).toBe(false);
    expect(isLoopbackHost('127.0.0.2')).toBe(false);
    expect(isLoopbackHost('example.com')).toBe(false);
    expect(isLoopbackHost('')).toBe(false);
  });

  it('scopes Host and Origin headers strictly to the bound loopback host and port', () => {
    expect(isAllowedHostHeader('127.0.0.1:4173', '127.0.0.1', 4173)).toBe(true);
    expect(isAllowedHostHeader('[::1]:4173', '127.0.0.1', 4173)).toBe(false);
    expect(isAllowedHostHeader('localhost:4173', '127.0.0.1', 4173)).toBe(false);
    expect(isAllowedHostHeader('localhost:4173', 'localhost', 4173)).toBe(true);
    expect(isAllowedHostHeader('[::1]:4173', '::1', 4173)).toBe(true);
    expect(isAllowedHostHeader('evil.example:4173', '127.0.0.1', 4173)).toBe(false);
    expect(isAllowedHostHeader('127.0.0.1:9999', '127.0.0.1', 4173)).toBe(false);
    expect(isAllowedHostHeader(undefined, '127.0.0.1', 4173)).toBe(false);

    expect(isAllowedOriginHeader(undefined, '127.0.0.1', 4173)).toBe(true);
    expect(isAllowedOriginHeader('http://127.0.0.1:4173', '127.0.0.1', 4173)).toBe(true);
    expect(isAllowedOriginHeader('http://[::1]:4173', '127.0.0.1', 4173)).toBe(false);
    expect(isAllowedOriginHeader('http://localhost:4173', '127.0.0.1', 4173)).toBe(false);
    expect(isAllowedOriginHeader('http://localhost:4173', 'localhost', 4173)).toBe(true);
    expect(isAllowedOriginHeader('http://[::1]:4173', '::1', 4173)).toBe(true);
    expect(isAllowedOriginHeader('https://evil.example', '127.0.0.1', 4173)).toBe(false);
    expect(isAllowedOriginHeader('http://127.0.0.1:9999', '127.0.0.1', 4173)).toBe(false);
    expect(isAllowedOriginHeader('null', '127.0.0.1', 4173)).toBe(false);
  });

  it('normalizes Windows backslashes and rejects traversal, drive letters, NUL bytes, and non-.coral paths', () => {
    expect(normalizeRelativeCoralPath('sub\\nested\\arch.coral')).toBe('sub/nested/arch.coral');
    expect(normalizeRelativeCoralPath('arch.coral')).toBe('arch.coral');

    expect(normalizeRelativeCoralPath('../secret.coral')).toBeUndefined();
    expect(normalizeRelativeCoralPath('sub\\..\\secret.coral')).toBeUndefined();
    expect(normalizeRelativeCoralPath('/etc/passwd.coral')).toBeUndefined();
    expect(normalizeRelativeCoralPath('C:\\diagrams\\arch.coral')).toBeUndefined();
    expect(normalizeRelativeCoralPath('d:/diagrams/arch.coral')).toBeUndefined();
    expect(normalizeRelativeCoralPath('arch.coral\0.txt')).toBeUndefined();
    expect(normalizeRelativeCoralPath('arch.coral.json')).toBeUndefined();
    expect(normalizeRelativeCoralPath('notes.txt')).toBeUndefined();
    expect(normalizeRelativeCoralPath('')).toBeUndefined();
    // Windows NTFS Alternate Data Streams, reserved device names, and trailing dot/space segments
    expect(normalizeRelativeCoralPath('arch.coral:ads.coral')).toBeUndefined();
    expect(normalizeRelativeCoralPath('sub:ads/arch.coral')).toBeUndefined();
    expect(normalizeRelativeCoralPath('sub /arch.coral')).toBeUndefined();
    expect(normalizeRelativeCoralPath('sub./arch.coral')).toBeUndefined();
    expect(normalizeRelativeCoralPath('NUL.coral')).toBeUndefined();
    expect(normalizeRelativeCoralPath('con.sub/a.coral')).toBeUndefined();
    expect(normalizeRelativeCoralPath('COM1.coral')).toBeUndefined();
  });

  it('blocks symlink escapes outside the served directory root (including via symlinked tmpdir roots)', async () => {
    const root = await makeTempDir('coral-jail-root-');
    const outside = await makeTempDir('coral-jail-outside-');
    const outsideFile = join(outside, 'secret.coral');
    await writeFile(outsideFile, SAMPLE_ARCH, 'utf8');
    await symlink(outsideFile, join(root, 'escape.coral'));
    await writeFile(join(root, 'safe.coral'), SAMPLE_ARCH, 'utf8');

    const created = await createPathJail(root);
    expect(created.ok).toBe(true);
    if (!created.ok) return;
    const safe = await resolveJailedPath(created.jail, 'safe.coral');
    expect(safe.ok).toBe(true);

    const escaped = await resolveJailedPath(created.jail, 'escape.coral');
    expect(escaped.ok).toBe(false);
    if (!escaped.ok) {
      expect(escaped.status).toBe(403);
    }
  });

  it('rejects single-file symlinks resolving to non-.coral targets and bare .coral files in createPathJail', async () => {
    const dir = await makeTempDir('coral-jail-single-');
    const secretTxt = join(dir, 'secret.txt');
    await writeFile(secretTxt, 'top secret\n', 'utf8');
    const sneakyLink = join(dir, 'sneaky.coral');
    await symlink(secretTxt, sneakyLink);

    const sneakyRes = await createPathJail(sneakyLink);
    expect(sneakyRes.ok).toBe(false);

    const bareCoral = join(dir, '.coral');
    await writeFile(bareCoral, SAMPLE_ARCH, 'utf8');
    const bareRes = await createPathJail(bareCoral);
    expect(bareRes.ok).toBe(false);
  });
});

describe('coral serve CLI argument validation', () => {
  it('rejects non-loopback --host values with exit code 2', async () => {
    for (const host of ['0.0.0.0', '::', '192.168.1.5', 'evil.local']) {
      let stderr = '';
      const code = await runServeCli(['--no-open', '--host', host], {
        cwd: () => process.cwd(),
        writeStdout: () => {},
        writeStderr: (s) => { stderr += s; },
        isTTY: false,
      });
      expect(code, host).toBe(2);
      expect(stderr, host).toMatch(/loopback/i);
    }
  });

  it('prints help with exit 0 and rejects invalid ports / missing files / .coral.json / non-.coral files', async () => {
    let helpOut = '';
    const helpCode = await runServeCli(['--help'], {
      cwd: () => process.cwd(),
      writeStdout: (s) => { helpOut += s; },
      writeStderr: () => {},
      isTTY: false,
    });
    expect(helpCode).toBe(0);
    expect(helpOut).toContain('coral serve');

    const badPortCode = await runServeCli(['--no-open', '--port', '99999'], {
      cwd: () => process.cwd(),
      writeStdout: () => {},
      writeStderr: () => {},
      isTTY: false,
    });
    expect(badPortCode).toBe(2);

    const dir = await makeTempDir();
    const missingCode = await runServeCli(['--no-open', join(dir, 'does-not-exist.coral')], {
      cwd: () => dir,
      writeStdout: () => {},
      writeStderr: () => {},
      isTTY: false,
    });
    expect(missingCode).toBe(1);

    const workspaceJson = join(dir, 'state.coral.json');
    await writeFile(workspaceJson, '{}', 'utf8');
    let jsonErr = '';
    const jsonCode = await runServeCli(['--no-open', workspaceJson], {
      cwd: () => dir,
      writeStdout: () => {},
      writeStderr: (s) => { jsonErr += s; },
      isTTY: false,
    });
    expect(jsonCode).toBe(1);
    expect(jsonErr).toMatch(/workspace|\.coral\.json/i);

    const nonCoral = join(dir, 'readme.md');
    await writeFile(nonCoral, '# hi\n', 'utf8');
    const nonCoralCode = await runServeCli(['--no-open', nonCoral], {
      cwd: () => dir,
      writeStdout: () => {},
      writeStderr: () => {},
      isTTY: false,
    });
    expect(nonCoralCode).toBe(1);
  });
});

describe('coral serve HTTP security & API integration', () => {
  it('enforces CSP, Host, bound-host Origin, Sec-Fetch-Site, X-Coral-Token on GET/POST/PUT, path jail, and declared/chunked 2 MiB caps', async () => {
    const dir = await makeTempDir();
    const outside = await makeTempDir();
    await writeFile(join(dir, 'arch.coral'), SAMPLE_ARCH, 'utf8');
    await writeFile(join(outside, 'secret.coral'), SAMPLE_FLOW, 'utf8');
    await symlink(join(outside, 'secret.coral'), join(dir, 'link.coral'));

    const srv = await createWorkbenchServer({ targetPath: dir, port: 0, host: '127.0.0.1' });
    activeServers.push(srv);

    // 1. GET / serves HTML with strict CSP, session token meta, no inline script, no external URLs
    const home = await rawRequest({
      port: srv.port,
      path: '/',
      headers: { Host: `127.0.0.1:${srv.port}` },
    });
    expect(home.status).toBe(200);
    expect(home.headers['content-security-policy']).toContain("default-src 'none'");
    expect(home.headers['content-security-policy']).toContain("script-src 'self'");
    expect(home.headers['x-content-type-options']).toBe('nosniff');
    expect(home.headers['referrer-policy']).toBe('no-referrer');
    expect(home.headers['cache-control']).toBe('no-store');
    expect(home.body).toContain(`<meta name="coral-session-token" content="${srv.sessionToken}">`);
    expect(home.body).not.toMatch(/https?:\/\//);
    expect(home.body).not.toMatch(/<script(?![^>]*src="\/workbench\.js")/i);

    const js = await rawRequest({
      port: srv.port,
      path: '/workbench.js',
      headers: { Host: `127.0.0.1:${srv.port}` },
    });
    expect(js.status).toBe(200);
    expect(js.headers['content-type']).toContain('javascript');
    expect(js.body).not.toMatch(/https?:\/\/(?!www\.w3\.org\/2000\/svg)/);

    // 2. Bad Host header -> 403
    const badHost = await rawRequest({
      port: srv.port,
      path: '/api/state',
      headers: { Host: `attacker.example:${srv.port}`, 'X-Coral-Token': srv.sessionToken },
    });
    expect(badHost.status).toBe(403);

    // 3. Cross-loopback Origin ([::1]:<port> against 127.0.0.1 server) -> 403
    const ipv6OriginOnIpv4 = await rawRequest({
      port: srv.port,
      path: '/api/state',
      headers: {
        Host: `127.0.0.1:${srv.port}`,
        Origin: `http://[::1]:${srv.port}`,
        'X-Coral-Token': srv.sessionToken,
      },
    });
    expect(ipv6OriginOnIpv4.status).toBe(403);

    // 4. Sec-Fetch-Site: cross-site on /api/* -> 403
    const crossSiteFetch = await rawRequest({
      port: srv.port,
      path: '/api/state',
      headers: {
        Host: `127.0.0.1:${srv.port}`,
        'Sec-Fetch-Site': 'cross-site',
        'X-Coral-Token': srv.sessionToken,
      },
    });
    expect(crossSiteFetch.status).toBe(403);

    // 5. Missing X-Coral-Token on GET /api/state and GET /api/completions -> 403
    const missingGetStateToken = await rawRequest({
      port: srv.port,
      path: '/api/state',
      headers: { Host: `127.0.0.1:${srv.port}` },
    });
    expect(missingGetStateToken.status).toBe(403);

    const missingGetCompToken = await rawRequest({
      port: srv.port,
      path: '/api/completions?notation=architecture',
      headers: { Host: `127.0.0.1:${srv.port}` },
    });
    expect(missingGetCompToken.status).toBe(403);

    const missingSseToken = await rawRequest({
      port: srv.port,
      path: '/api/events',
      headers: { Host: `127.0.0.1:${srv.port}` },
    });
    expect(missingSseToken.status).toBe(403);

    const wrongSseToken = await rawRequest({
      port: srv.port,
      path: '/api/events?token=' + '0'.repeat(48),
      headers: { Host: `127.0.0.1:${srv.port}` },
    });
    expect(wrongSseToken.status).toBe(403);

    // 6. Missing, wrong, or duplicate X-Coral-Token on POST -> 403
    const missingToken = await rawRequest({
      port: srv.port,
      method: 'POST',
      path: '/api/render',
      headers: { Host: `127.0.0.1:${srv.port}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ source: SAMPLE_ARCH }),
    });
    expect(missingToken.status).toBe(403);

    const wrongToken = await rawRequest({
      port: srv.port,
      method: 'POST',
      path: '/api/render',
      headers: {
        Host: `127.0.0.1:${srv.port}`,
        'Content-Type': 'application/json',
        'X-Coral-Token': '0'.repeat(48),
      },
      body: JSON.stringify({ source: SAMPLE_ARCH }),
    });
    expect(wrongToken.status).toBe(403);

    // 7. Cross-origin Origin header -> 403 even with valid token
    const badOrigin = await rawRequest({
      port: srv.port,
      method: 'POST',
      path: '/api/render',
      headers: {
        Host: `127.0.0.1:${srv.port}`,
        Origin: 'https://evil.example',
        'Content-Type': 'application/json',
        'X-Coral-Token': srv.sessionToken,
      },
      body: JSON.stringify({ source: SAMPLE_ARCH }),
    });
    expect(badOrigin.status).toBe(403);

    // 8. Protocol-relative // path -> 400
    const doubleSlash = await rawRequest({
      port: srv.port,
      path: '//evil.example/api/state',
      headers: { Host: `127.0.0.1:${srv.port}`, 'X-Coral-Token': srv.sessionToken },
    });
    expect(doubleSlash.status).toBe(400);

    // 9. Traversal & symlink escape via /api/state -> 400 / 403
    const traversal = await rawRequest({
      port: srv.port,
      path: '/api/state?path=../secret.coral',
      headers: { Host: `127.0.0.1:${srv.port}`, 'X-Coral-Token': srv.sessionToken },
    });
    expect([400, 403]).toContain(traversal.status);

    const symlinkRes = await rawRequest({
      port: srv.port,
      path: '/api/state?path=link.coral',
      headers: { Host: `127.0.0.1:${srv.port}`, 'X-Coral-Token': srv.sessionToken },
    });
    expect(symlinkRes.status).toBe(403);

    const adsRes = await rawRequest({
      port: srv.port,
      path: '/api/state?path=arch.coral:ads.coral',
      headers: { Host: `127.0.0.1:${srv.port}`, 'X-Coral-Token': srv.sessionToken },
    });
    expect(adsRes.status).toBe(400);

    const trailSpaceRes = await rawRequest({
      port: srv.port,
      path: '/api/state?path=sub%20/arch.coral',
      headers: { Host: `127.0.0.1:${srv.port}`, 'X-Coral-Token': srv.sessionToken },
    });
    expect(trailSpaceRes.status).toBe(400);

    const reservedRes = await rawRequest({
      port: srv.port,
      path: '/api/state?path=NUL.coral',
      headers: { Host: `127.0.0.1:${srv.port}`, 'X-Coral-Token': srv.sessionToken },
    });
    expect(reservedRes.status).toBe(400);

    // 10. Spoofed Content-Length > 2 MiB (without sending 2 MiB body) -> 413 with Connection: close
    const spoofedTooBig = await rawRequest({
      port: srv.port,
      method: 'POST',
      path: '/api/render',
      headers: {
        Host: `127.0.0.1:${srv.port}`,
        'Content-Type': 'application/json',
        'Content-Length': String(3 * 1024 * 1024),
        'X-Coral-Token': srv.sessionToken,
      },
      body: '{}',
    });
    expect(spoofedTooBig.status).toBe(413);

    // 11. Chunked body > 2 MiB (no Content-Length) -> 413
    const chunk = Buffer.alloc(256 * 1024, 0x61);
    const chunkedTooBig = await rawRequest({
      port: srv.port,
      method: 'POST',
      path: '/api/render',
      headers: {
        Host: `127.0.0.1:${srv.port}`,
        'Content-Type': 'application/json',
        'Transfer-Encoding': 'chunked',
        'X-Coral-Token': srv.sessionToken,
      },
      chunkedBody: Array.from({ length: 9 }, () => chunk),
    });
    expect(chunkedTooBig.status).toBe(413);
  });

  it('handles full API round-trip, concurrent PUT serialization (200 + 409), force overwrite, and SSE without self-echo', async () => {
    const dir = await makeTempDir();
    await mkdir(join(dir, 'nested'));
    await mkdir(join(dir, 'node_modules'));
    const fileA = join(dir, 'arch.coral');
    const fileB = join(dir, 'nested', 'flow.coral');
    await writeFile(fileA, SAMPLE_ARCH, 'utf8');
    await writeFile(fileB, SAMPLE_FLOW, 'utf8');
    await writeFile(join(dir, 'node_modules', 'ignored.coral'), SAMPLE_FLOW, 'utf8');

    const srv = await createWorkbenchServer({ targetPath: dir, port: 0, host: '127.0.0.1' });
    activeServers.push(srv);
    const getHeaders = {
      Host: `127.0.0.1:${srv.port}`,
      'Sec-Fetch-Site': 'same-origin',
      'X-Coral-Token': srv.sessionToken,
    };
    const authHeaders = {
      ...getHeaders,
      Origin: `http://127.0.0.1:${srv.port}`,
      'Content-Type': 'application/json',
    };

    // GET /api/state discovers .coral files and skips node_modules
    const stateRes = await rawRequest({
      port: srv.port,
      path: '/api/state',
      headers: getHeaders,
    });
    expect(stateRes.status).toBe(200);
    const state = JSON.parse(stateRes.body);
    expect(state.mode).toBe('directory');
    expect(state.files).toEqual(['arch.coral', 'nested/flow.coral']);
    expect(state.activePath).toBe('arch.coral');
    expect(state.content).toBe(SAMPLE_ARCH);
    expect(state.etag).toMatch(/^[a-f0-9]{64}$/);
    expect(state.render.ok).toBe(true);
    expect(state.render.svg).toContain('<svg');

    // Concurrent PUT /api/file with the SAME expectedEtag -> strictly ONE 200 and ONE 409 Conflict!
    const raceContentA = SAMPLE_ARCH.replace('"API"', '"Race Winner A"');
    const raceContentB = SAMPLE_ARCH.replace('"API"', '"Race Winner B"');
    const [raceResA, raceResB] = await Promise.all([
      rawRequest({
        port: srv.port,
        method: 'PUT',
        path: '/api/file',
        headers: authHeaders,
        body: JSON.stringify({ path: 'arch.coral', content: raceContentA, expectedEtag: state.etag }),
      }),
      rawRequest({
        port: srv.port,
        method: 'PUT',
        path: '/api/file',
        headers: authHeaders,
        body: JSON.stringify({ path: 'arch.coral', content: raceContentB, expectedEtag: state.etag }),
      }),
    ]);
    expect([raceResA.status, raceResB.status].sort((a, b) => a - b)).toEqual([200, 409]);
    const winnerRes = raceResA.status === 200 ? raceResA : raceResB;
    const loserRes = raceResA.status === 409 ? raceResA : raceResB;
    const winnerEtag = JSON.parse(winnerRes.body).etag as string;
    const loserJson = JSON.parse(loserRes.body);
    expect(loserJson.conflict).toBe(true);
    expect(loserJson.diskEtag).toBe(winnerEtag);

    // POST /api/render valid + invalid with "Did you mean" hint
    const renderOk = await rawRequest({
      port: srv.port,
      method: 'POST',
      path: '/api/render',
      headers: authHeaders,
      body: JSON.stringify({ source: SAMPLE_ARCH, style: 'anemone', theme: 'dark' }),
    });
    expect(renderOk.status).toBe(200);
    const renderOkJson = JSON.parse(renderOk.body);
    expect(renderOkJson.ok).toBe(true);
    expect(renderOkJson.svg).toContain('<svg');
    expect(renderOkJson.surfaceCss).toContain('svg{');

    const renderHint = await rawRequest({
      port: srv.port,
      method: 'POST',
      path: '/api/render',
      headers: authHeaders,
      body: JSON.stringify({ source: INVALID_HINT_SOURCE }),
    });
    expect(renderHint.status).toBe(200);
    const renderHintJson = JSON.parse(renderHint.body);
    expect(
      renderHintJson.diagnostics.some(
        (d: { hint?: string; message?: string }) =>
          (d.hint ?? '').includes('service') || (d.message ?? '').includes('service'),
      ),
    ).toBe(true);

    // POST /api/export svg, html, txt
    for (const [format, expectedMime, needle] of [
      ['svg', 'image/svg+xml', '<svg'],
      ['html', 'text/html', '<!doctype html>'],
      ['txt', 'text/plain', 'API'],
    ] as const) {
      const expRes = await rawRequest({
        port: srv.port,
        method: 'POST',
        path: '/api/export',
        headers: authHeaders,
        body: JSON.stringify({ source: SAMPLE_ARCH, format, filename: '...arch.coral' }),
      });
      expect(expRes.status, format).toBe(200);
      const expJson = JSON.parse(expRes.body);
      expect(expJson.ok, format).toBe(true);
      expect(expJson.filename, format).not.toMatch(/^\./);
      expect(expJson.mimeType, format).toContain(expectedMime);
      expect(expJson.content, format).toContain(needle);
    }

    // POST /api/export honors direction for txt/ascii
    const positionedSource = [
      '@diagram flowchart',
      'a process as "RightBottom" @ (200, 10)',
      'b process as "LeftTop" @ (10, 200)',
      'a -> b',
      '',
    ].join('\n');
    const expTxtRight = await rawRequest({
      port: srv.port,
      method: 'POST',
      path: '/api/export',
      headers: authHeaders,
      body: JSON.stringify({ source: positionedSource, format: 'txt', direction: 'RIGHT' }),
    });
    const expTxtDown = await rawRequest({
      port: srv.port,
      method: 'POST',
      path: '/api/export',
      headers: authHeaders,
      body: JSON.stringify({ source: positionedSource, format: 'txt', direction: 'DOWN' }),
    });
    expect(expTxtRight.status).toBe(200);
    expect(expTxtDown.status).toBe(200);
    expect(JSON.parse(expTxtRight.body).content).not.toBe(JSON.parse(expTxtDown.body).content);

    // GET /api/completions
    const compRes = await rawRequest({
      port: srv.port,
      path: '/api/completions?notation=architecture&edition=0.2.21',
      headers: getHeaders,
    });
    expect(compRes.status).toBe(200);
    const compJson = JSON.parse(compRes.body);
    expect(compJson.ok).toBe(true);
    expect(compJson.nodeTypes).toContain('service');
    expect(compJson.relations).toContain('reads');

    // SSE connection
    const sse = await connectSse(srv.port, srv.sessionToken);
    try {
      // PUT /api/file save (should NOT emit self-echo SSE event)
      const updated = SAMPLE_ARCH.replace('"API"', '"API Gateway"');
      const saveRes = await rawRequest({
        port: srv.port,
        method: 'PUT',
        path: '/api/file',
        headers: authHeaders,
        body: JSON.stringify({ path: 'arch.coral', content: updated, expectedEtag: winnerEtag }),
      });
      expect(saveRes.status).toBe(200);
      const saveJson = JSON.parse(saveRes.body);
      expect(saveJson.ok).toBe(true);
      expect(saveJson.etag).not.toBe(winnerEtag);
      expect(await readFile(fileA, 'utf8')).toBe(updated);

      // Wait briefly past debounce to verify NO self-echo file-changed event arrived
      await new Promise((r) => setTimeout(r, 350));
      expect(sse.events.filter((e) => e.event === 'file-changed')).toHaveLength(0);

      // External disk edit -> MUST emit file-changed SSE event
      const externalEdit = updated.replace('"Database"', '"Primary DB"');
      await writeFile(fileA, externalEdit, 'utf8');
      const changedEvt = await sse.waitForEvent((e) => e.event === 'file-changed');
      const payload = JSON.parse(changedEvt.data);
      expect(payload.path).toBe('arch.coral');
      expect(payload.content).toBe(externalEdit);
      expect(payload.etag).toMatch(/^[a-f0-9]{64}$/);

      // PUT /api/file with stale etag -> 409 Conflict
      const conflictRes = await rawRequest({
        port: srv.port,
        method: 'PUT',
        path: '/api/file',
        headers: authHeaders,
        body: JSON.stringify({
          path: 'arch.coral',
          content: updated.replace('"API Gateway"', '"My Local Edit"'),
          expectedEtag: saveJson.etag,
        }),
      });
      expect(conflictRes.status).toBe(409);
      const conflictJson = JSON.parse(conflictRes.body);
      expect(conflictJson.conflict).toBe(true);
      expect(conflictJson.diskContent).toBe(externalEdit);
      expect(conflictJson.diskEtag).toBe(payload.etag);

      // PUT /api/file with force: true -> 200 Overwrite
      const forcedContent = updated.replace('"API Gateway"', '"Forced Save"');
      const forceRes = await rawRequest({
        port: srv.port,
        method: 'PUT',
        path: '/api/file',
        headers: authHeaders,
        body: JSON.stringify({
          path: 'arch.coral',
          content: forcedContent,
          expectedEtag: saveJson.etag,
          force: true,
        }),
      });
      expect(forceRes.status).toBe(200);
      expect(await readFile(fileA, 'utf8')).toBe(forcedContent);

      // Adding a new .coral file in directory mode emits files-updated SSE event
      const newFile = join(dir, 'extra.coral');
      await writeFile(newFile, SAMPLE_FLOW, 'utf8');
      const filesEvt = await sse.waitForEvent((e) => e.event === 'files-updated');
      const filesPayload = JSON.parse(filesEvt.data);
      expect(filesPayload.files).toContain('extra.coral');
    } finally {
      sse.close();
    }
  });

  it('jails single-file mode strictly to the served file and detects atomic-rename disk updates', async () => {
    const dir = await makeTempDir();
    const targetFile = join(dir, 'target.coral');
    const siblingFile = join(dir, 'sibling.coral');
    await writeFile(targetFile, SAMPLE_ARCH, 'utf8');
    await writeFile(siblingFile, SAMPLE_FLOW, 'utf8');

    const srv = await createWorkbenchServer({ targetPath: targetFile, port: 0, host: '127.0.0.1' });
    activeServers.push(srv);
    const getHeaders = {
      Host: `127.0.0.1:${srv.port}`,
      'X-Coral-Token': srv.sessionToken,
    };
    const authHeaders = {
      ...getHeaders,
      'Content-Type': 'application/json',
    };

    const stateRes = await rawRequest({
      port: srv.port,
      path: '/api/state',
      headers: getHeaders,
    });
    expect(stateRes.status).toBe(200);
    const state = JSON.parse(stateRes.body);
    expect(state.mode).toBe('file');
    expect(state.files).toEqual(['target.coral']);

    // Reading or writing a sibling .coral file in the same directory MUST be 403
    const siblingRead = await rawRequest({
      port: srv.port,
      path: '/api/state?path=sibling.coral',
      headers: getHeaders,
    });
    expect(siblingRead.status).toBe(403);

    const siblingWrite = await rawRequest({
      port: srv.port,
      method: 'PUT',
      path: '/api/file',
      headers: authHeaders,
      body: JSON.stringify({ path: 'sibling.coral', content: SAMPLE_ARCH, force: true }),
    });
    expect(siblingWrite.status).toBe(403);

    // Atomic rename swap on targetFile MUST still emit SSE file-changed
    const sse = await connectSse(srv.port, srv.sessionToken);
    try {
      const atomicContent = SAMPLE_ARCH.replace('"Database"', '"Atomic DB"');
      const swapFile = join(dir, '.target.coral.tmp');
      await writeFile(swapFile, atomicContent, 'utf8');
      await rename(swapFile, targetFile);
      const evt = await sse.waitForEvent((e) => e.event === 'file-changed');
      const payload = JSON.parse(evt.data);
      expect(payload.path).toBe('target.coral');
      expect(payload.content).toBe(atomicContent);
    } finally {
      sse.close();
    }
  });

  it('serializes concurrent PUT /api/file and GET /api/state so GET never observes an empty truncated file', async () => {
    const dir = await makeTempDir('coral-serve-concurrency-');
    const fileA = join(dir, 'arch.coral');
    await writeFile(fileA, SAMPLE_ARCH, 'utf8');

    const srv = await createWorkbenchServer({ targetPath: dir, port: 0, host: '127.0.0.1' });
    activeServers.push(srv);
    const getHeaders = {
      Host: `127.0.0.1:${srv.port}`,
      'X-Coral-Token': srv.sessionToken,
    };
    const authHeaders = {
      ...getHeaders,
      'Content-Type': 'application/json',
    };

    const payloadA = SAMPLE_ARCH.replace('"API"', '"Alpha Service"');
    const payloadB = SAMPLE_ARCH.replace('"API"', '"Beta Service Longer Label"');

    const tasks: Array<Promise<void>> = [];
    for (let i = 0; i < 20; i += 1) {
      const nextContent = i % 2 === 0 ? payloadA : payloadB;
      tasks.push(
        rawRequest({
          port: srv.port,
          method: 'PUT',
          path: '/api/file',
          headers: authHeaders,
          body: JSON.stringify({ path: 'arch.coral', content: nextContent, force: true }),
        }).then((res) => {
          expect(res.status).toBe(200);
        }),
      );
      tasks.push(
        rawRequest({
          port: srv.port,
          path: '/api/state?path=arch.coral',
          headers: getHeaders,
        }).then((res) => {
          expect(res.status).toBe(200);
          const json = JSON.parse(res.body);
          expect(json.content).not.toBe('');
          expect([SAMPLE_ARCH, payloadA, payloadB]).toContain(json.content);
        }),
      );
    }
    await Promise.all(tasks);
  });
});
