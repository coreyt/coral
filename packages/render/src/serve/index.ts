/**
 * CLI command handler for `coral serve [file|dir]`.
 * Strictly CLI-only — excluded from `@coral-viz/render` library build and browser bundles.
 */
import { spawn } from 'node:child_process';
import path from 'node:path';
import type { PublishStyle } from '../cliPublish.js';
import { createPathJail, normalizeLoopbackHost, type LoopbackHost } from './pathSafety.js';
import { createWorkbenchServer, normalizeServeStyle } from './server.js';

export interface ServeCliIo {
  readonly cwd: () => string;
  readonly writeStdout: (text: string) => void;
  readonly writeStderr: (text: string) => void;
  readonly isTTY: boolean;
}

const SERVE_USAGE = [
  'Usage:',
  '  coral serve [file|dir] [--host 127.0.0.1|::1|localhost] [-p|--port N] [-s|--style lowfi|hifi|anemone|ane|parrotfish|pf] [-t|--theme light|dark] [--open|--no-open]',
  '',
  'Options:',
  '  --host <addr>   Loopback bind address only: 127.0.0.1 (default), ::1, or localhost.',
  '  -p, --port <N>  Port to listen on (0..65535, default 4173; 0 chooses an ephemeral port).',
  '  -s, --style     Initial diagram style (default: anemone).',
  '  -t, --theme     Initial theme: light (default) or dark.',
  '  --open          Open the workbench URL in the default browser.',
  '  --no-open       Do not open a browser window automatically.',
  '  -h, --help      Show this help message.',
  '',
  'Security: strictly loopback-only, offline, zero telemetry, zero external network requests.',
  '',
].join('\n');

interface ParsedServeOptions {
  readonly help: boolean;
  readonly host: LoopbackHost;
  readonly port: number;
  readonly style: PublishStyle;
  readonly theme: 'light' | 'dark';
  readonly open: boolean;
  readonly target?: string;
}

const VALUE_FLAGS = new Set(['--host', '--port', '--style', '--theme']);
const BOOLEAN_FLAGS = new Set(['--open', '--no-open', '--help']);
const SHORT_ALIASES: Readonly<Record<string, string>> = Object.freeze({
  '-p': '--port',
  '-s': '--style',
  '-t': '--theme',
  '-h': '--help',
});

function parseServeArgs(
  args: readonly string[],
  isTTY: boolean,
): { readonly ok: true; readonly options: ParsedServeOptions } | { readonly ok: false; readonly message: string } {
  let host: LoopbackHost = '127.0.0.1';
  let port = 4173;
  let style: PublishStyle = 'anemone';
  let theme: 'light' | 'dark' = 'light';
  let openChoice: boolean | undefined;
  let help = false;
  const positionals: string[] = [];
  let stopFlags = false;

  for (let i = 0; i < args.length; i += 1) {
    const token = args[i]!;
    if (!stopFlags && token === '--') {
      stopFlags = true;
      continue;
    }
    if (!stopFlags && token.startsWith('-') && token.length > 1) {
      const isLong = token.startsWith('--');
      const eq = token.indexOf('=');
      const rawName = eq >= 0 ? token.slice(0, eq) : token;
      const inlineValue = eq >= 0 ? token.slice(eq + 1) : undefined;
      const name = isLong ? rawName : SHORT_ALIASES[rawName];
      if (!name) {
        return { ok: false, message: `Unknown option "${rawName}".` };
      }
      if (BOOLEAN_FLAGS.has(name)) {
        if (inlineValue !== undefined) {
          return { ok: false, message: `Flag ${rawName} does not accept a value.` };
        }
        if (name === '--help') help = true;
        if (name === '--open') openChoice = true;
        if (name === '--no-open') openChoice = false;
        continue;
      }
      if (VALUE_FLAGS.has(name)) {
        let value: string;
        if (inlineValue !== undefined) {
          value = inlineValue;
        } else {
          const next = args[i + 1];
          if (next === undefined || next.startsWith('-')) {
            return { ok: false, message: `Missing value for ${rawName}.` };
          }
          value = next;
          i += 1;
        }

        if (name === '--host') {
          const normalized = normalizeLoopbackHost(value);
          if (!normalized) {
            return {
              ok: false,
              message: `Refusing non-loopback --host "${value}". Only loopback addresses (127.0.0.1, ::1, localhost) are allowed.`,
            };
          }
          host = normalized;
        } else if (name === '--port') {
          if (!/^\d+$/.test(value)) {
            return { ok: false, message: `Invalid --port "${value}". Expected integer 0..65535.` };
          }
          const parsedPort = Number(value);
          if (!Number.isInteger(parsedPort) || parsedPort < 0 || parsedPort > 65535) {
            return { ok: false, message: `Invalid --port "${value}". Expected integer 0..65535.` };
          }
          port = parsedPort;
        } else if (name === '--style') {
          const normalized = normalizeServeStyle(value);
          if (!normalized) {
            return {
              ok: false,
              message: `Unsupported --style "${value}". Expected lowfi, hifi, anemone, ane, parrotfish, or pf.`,
            };
          }
          style = normalized;
        } else if (name === '--theme') {
          if (value !== 'light' && value !== 'dark') {
            return { ok: false, message: `Unsupported --theme "${value}". Expected light or dark.` };
          }
          theme = value;
        }
        continue;
      }
      return { ok: false, message: `Unknown option "${rawName}".` };
    }
    positionals.push(token);
  }

  if (positionals.length > 1) {
    return { ok: false, message: 'serve accepts at most one [file|dir] argument.' };
  }

  return {
    ok: true,
    options: {
      help,
      host,
      port,
      style,
      theme,
      open: openChoice ?? isTTY,
      target: positionals[0],
    },
  };
}

function openBrowserUrl(url: string, writeStderr: (text: string) => void): void {
  const cmd =
    process.platform === 'darwin'
      ? { bin: 'open', args: [url] }
      : process.platform === 'win32'
        ? { bin: 'rundll32', args: ['url.dll,FileProtocolHandler', url] }
        : { bin: 'xdg-open', args: [url] };
  const child = spawn(cmd.bin, cmd.args, { detached: true, stdio: 'ignore' });
  child.on('error', (err) => {
    writeStderr(`Notice: could not automatically open browser (${err.message}). Open ${url} manually.\n`);
  });
  child.unref();
}

export async function runServeCli(
  args: readonly string[],
  io: ServeCliIo = {
    cwd: () => process.cwd(),
    writeStdout: (text) => { process.stdout.write(text); },
    writeStderr: (text) => { process.stderr.write(text); },
    isTTY: Boolean(process.stdout.isTTY),
  },
): Promise<number> {
  const parsed = parseServeArgs(args, io.isTTY);
  if (!parsed.ok) {
    io.writeStderr(`Usage error: ${parsed.message}\n${SERVE_USAGE}`);
    return 2;
  }
  const opts = parsed.options;
  if (opts.help) {
    io.writeStdout(SERVE_USAGE);
    return 0;
  }

  const targetArg = opts.target ?? '.';
  const resolvedTarget = path.resolve(io.cwd(), targetArg);
  const jailCheck = await createPathJail(resolvedTarget);
  if (!jailCheck.ok) {
    io.writeStderr(`error [coral.serve.target.invalid]: ${jailCheck.message}\n`);
    return 1;
  }

  let handle;
  try {
    handle = await createWorkbenchServer({
      targetPath: resolvedTarget,
      host: opts.host,
      port: opts.port,
      defaultStyle: opts.style,
      defaultTheme: opts.theme,
    });
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error);
    io.writeStderr(`error [coral.serve.start.failed]: ${detail}\n`);
    return 1;
  }

  io.writeStdout(
    `Coral local workbench serving ${targetArg} at ${handle.url} (loopback-only, offline)\n`,
  );

  if (opts.open) {
    openBrowserUrl(handle.url, io.writeStderr);
  }

  await new Promise<void>((resolve) => {
    let shuttingDown = false;
    const shutdown = () => {
      if (shuttingDown) return;
      shuttingDown = true;
      process.off('SIGINT', shutdown);
      process.off('SIGTERM', shutdown);
      void handle.close().finally(() => resolve());
    };
    process.on('SIGINT', shutdown);
    process.on('SIGTERM', shutdown);
  });

  return 0;
}
