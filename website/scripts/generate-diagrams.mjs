import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SURFACE_SOURCES } from '../src/data/samples.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const websiteRoot = resolve(__dirname, '..');
const outDir = join(websiteRoot, 'public', 'diagrams');

function resolveCoralCli() {
  const entryPath = fileURLToPath(import.meta.resolve('@coral-viz/render'));
  const cliPath = join(dirname(entryPath), 'cli.js');
  if (!existsSync(cliPath)) {
    throw new Error(`Could not locate Coral CLI at ${cliPath}`);
  }
  return cliPath;
}

const cliPath = resolveCoralCli();
mkdirSync(outDir, { recursive: true });

const targets = [
  { file: 'architecture-anemone.svg', source: SURFACE_SOURCES.arch.code, style: 'anemone' },
  { file: 'sequence-hifi.svg', source: SURFACE_SOURCES.sequence.code, style: 'hifi' },
  { file: 'flowchart-lowfi.svg', source: SURFACE_SOURCES.flowchart.code, style: 'lowfi' },
];

for (const target of targets) {
  const svg = execFileSync(
    process.execPath,
    [cliPath, 'render', '--format', 'svg', '--style', target.style, '--theme', 'light'],
    {
      input: target.source + '\n',
      encoding: 'utf8',
      maxBuffer: 20 * 1024 * 1024,
    },
  );
  const dest = join(outDir, target.file);
  writeFileSync(dest, svg, 'utf8');
  const viewBox = svg.match(/viewBox="([^"]+)"/)?.[1] ?? 'unknown';
  console.log(`Generated ${target.file} (${target.style}, ${svg.length} bytes, viewBox="${viewBox}")`);
}
