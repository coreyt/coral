#!/usr/bin/env node
/** Standalone Coral CLI entry point (`bin.coral` on `@coral-viz/render`). */
import { access, mkdir, readdir, readFile, stat, writeFile } from 'node:fs/promises';
import { deflateRawSync } from 'node:zlib';
import { runCoralCli, type CoralCliIo } from './cliMain.js';

const argv = process.argv.slice(2);

if (argv[0] === 'serve') {
  const { runServeCli } = await import('./serve/index.js');
  const exitCode = await runServeCli(argv.slice(1));
  process.exitCode = exitCode;
} else {
  const io: CoralCliIo = {
    readStdin: async () => {
      const chunks: Buffer[] = [];
      for await (const chunk of process.stdin) {
        chunks.push(typeof chunk === 'string' ? Buffer.from(chunk, 'utf8') : chunk);
      }
      return Buffer.concat(chunks).toString('utf8');
    },
    readFileText: (filePath: string) => readFile(filePath, 'utf8'),
    writeFileText: (filePath: string, content: string) => writeFile(filePath, content, 'utf8'),
    mkdir: async (dirPath: string, options?: { recursive?: boolean }) => {
      await mkdir(dirPath, options);
    },
    readdir: async (dirPath: string) => {
      const entries = await readdir(dirPath, { withFileTypes: true });
      return entries.map((entry) => ({
        name: entry.name,
        isDirectory: entry.isDirectory(),
        isFile: entry.isFile(),
      }));
    },
    stat: async (targetPath: string) => {
      const info = await stat(targetPath);
      return { isDirectory: info.isDirectory(), isFile: info.isFile() };
    },
    exists: async (targetPath: string) => {
      try {
        await access(targetPath);
        return true;
      } catch {
        return false;
      }
    },
    cwd: () => process.cwd(),
    writeStdout: (text: string) => {
      process.stdout.write(text);
    },
    writeStderr: (text: string) => {
      process.stderr.write(text);
    },
    deflateRaw: (bytes: Uint8Array) => deflateRawSync(bytes, { level: 9 }),
  };

  const exitCode = await runCoralCli(argv, io);
  process.exitCode = exitCode;
}
