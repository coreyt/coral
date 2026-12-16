import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import {
  CATALOG_EXAMPLES,
  HERO_ORDER_SERVICE_BASELINE,
  HERO_ORDER_SERVICE_REFLOW,
  LEARN_PENETRATION_SOURCE,
  MCP_STAGE3_SOURCE,
  MERMAID_SAMPLE_INPUTS,
  SURFACE_TEXT_SOURCES,
} from '../src/data/diagram-sources.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const websiteRoot = resolve(__dirname, '..');
const outDir = join(websiteRoot, 'src', 'assets', 'diagrams');
const legacyDir = join(websiteRoot, 'public', 'diagrams');
const fixturesPath = join(websiteRoot, 'src', 'data', 'generated-text-fixtures.js');
const mermaidSamplesPath = join(websiteRoot, 'src', 'data', 'generated-mermaid-samples.js');

function parseCliMode(argv) {
  let checkMode = false;
  let validateOnlyMode = false;

  for (const arg of argv) {
    if (arg === '--check') {
      checkMode = true;
    } else if (arg === '--validate-only') {
      validateOnlyMode = true;
    } else {
      throw new Error(`Unknown flag "${arg}". Supported flags: --check, --validate-only`);
    }
  }

  if (checkMode && validateOnlyMode) {
    throw new Error('Cannot combine --check and --validate-only');
  }

  return { checkMode, validateOnlyMode };
}

function resolveCoralCli() {
  const envCliPath = process.env.CORAL_CLI_PATH?.trim();
  if (envCliPath) {
    const resolvedEnvCli = resolve(process.cwd(), envCliPath);
    if (!existsSync(resolvedEnvCli)) {
      throw new Error(`CORAL_CLI_PATH does not exist: ${resolvedEnvCli}`);
    }
    return resolvedEnvCli;
  }

  const entryPath = fileURLToPath(import.meta.resolve('@coral-viz/render'));
  const cliPath = join(dirname(entryPath), 'cli.js');
  if (!existsSync(cliPath)) {
    throw new Error(`Could not locate Coral CLI at ${cliPath}`);
  }
  return cliPath;
}

function execCoralCli(cliPath, args, source) {
  const result = spawnSync(process.execPath, [cliPath, ...args], {
    input: `${source}\n`,
    encoding: 'utf8',
    maxBuffer: 20 * 1024 * 1024,
  });
  if (result.error) {
    throw result.error;
  }
  return {
    status: result.status ?? 1,
    stdout: result.stdout ?? '',
    stderr: result.stderr ?? '',
  };
}

function runCli(cliPath, args, source, allowFail = false) {
  const result = execCoralCli(cliPath, args, source);
  if (result.status !== 0) {
    if (allowFail) {
      return (result.stderr || result.stdout).trim();
    }
    const detail = (result.stderr || result.stdout).trim() || `exit code ${result.status}`;
    throw new Error(`Coral CLI failed (${args.join(' ')}): ${detail}`);
  }
  return result.stdout;
}

function convertAndValidateMermaidSamples(cliPath) {
  const generated = {};

  for (const [key, entry] of Object.entries(MERMAID_SAMPLE_INPUTS)) {
    const convertArgs = ['convert', '--from', 'mermaid', '--to', 'coral', ...entry.convertArgs];
    const result = execCoralCli(cliPath, convertArgs, entry.input);
    const stderrText = result.stderr.trim();
    const isStrict = entry.convertArgs.includes('--strict');

    if (result.status !== 0) {
      throw new Error(
        `Mermaid conversion failed for "${key}" (exit ${result.status}): ${stderrText || result.stdout.trim()}`,
      );
    }

    let diagnosticSummary;
    const summaryMatch = stderrText.match(/^Conversion summary:\s*(.+)$/m);
    if (stderrText === '') {
      diagnosticSummary = '0 semantic, 0 layout, 0 cosmetic';
    } else if (summaryMatch) {
      diagnosticSummary = summaryMatch[1].replace(/\.$/, '').trim();
      const remainingStderr = stderrText.replace(/^Conversion summary:\s*.+$/m, '').trim();
      if (isStrict && (remainingStderr !== '' || diagnosticSummary !== '0 semantic, 0 layout, 0 cosmetic')) {
        throw new Error(`Unexpected --strict diagnostics for Mermaid sample "${key}":\n${stderrText}`);
      }
    } else {
      if (isStrict) {
        throw new Error(`Unexpected stderr during --strict conversion for "${key}":\n${stderrText}`);
      }
      diagnosticSummary = '0 semantic, 0 layout, 0 cosmetic';
    }

    const output = result.stdout.trimEnd();
    if (!output) {
      throw new Error(`Mermaid conversion produced empty output for "${key}"`);
    }

    const notationMatch = output.match(/^@diagram\s+(\S+)/m);
    if (!notationMatch) {
      throw new Error(`Converted Mermaid sample "${key}" is missing a @diagram header:\n${output}`);
    }
    const notation = notationMatch[1];
    if (entry.notation && notation !== entry.notation) {
      throw new Error(
        `Converted Mermaid sample "${key}" produced @diagram ${notation}, expected @diagram ${entry.notation}`,
      );
    }

    runCli(cliPath, ['validate'], output);

    generated[key] = {
      input: entry.input,
      output,
      notation,
      targetLabel: `@diagram ${notation}`,
      diagnosticSummary,
      command: ['coral', ...convertArgs].join(' '),
    };
  }

  return generated;
}

function buildGeneratedModule(exportName, payload) {
  return `// Auto-generated by scripts/generate-diagrams.mjs via @coral-viz/render CLI.
// Do not edit by hand; run "npm run generate:diagrams".

export const ${exportName} = ${JSON.stringify(payload, null, 2)};
`;
}

const { checkMode, validateOnlyMode } = parseCliMode(process.argv.slice(2));
const cliPath = resolveCoralCli();

const toValidate = [
  ['HERO_ORDER_SERVICE_BASELINE', HERO_ORDER_SERVICE_BASELINE],
  ['HERO_ORDER_SERVICE_REFLOW', HERO_ORDER_SERVICE_REFLOW],
  ['MCP_STAGE3_SOURCE', MCP_STAGE3_SOURCE],
  ['SURFACE_TEXT_SOURCES.arch', SURFACE_TEXT_SOURCES.arch.code],
  ['SURFACE_TEXT_SOURCES.sequence', SURFACE_TEXT_SOURCES.sequence.code],
  ['SURFACE_TEXT_SOURCES.flowchart', SURFACE_TEXT_SOURCES.flowchart.code],
  ['SURFACE_TEXT_SOURCES.ascii', SURFACE_TEXT_SOURCES.ascii.code],
  ...CATALOG_EXAMPLES.map((entry) => [`catalog:${entry.id}`, entry.code]),
];

for (const [label, source] of toValidate) {
  runCli(cliPath, ['validate'], source);
  console.log(`Validated ${label}`);
}

const convertedMermaidSamples = convertAndValidateMermaidSamples(cliPath);
for (const [key, sample] of Object.entries(convertedMermaidSamples)) {
  console.log(`Converted & validated mermaid:${key} (${sample.targetLabel}, ${sample.diagnosticSummary})`);
}

if (validateOnlyMode) {
  if (!existsSync(mermaidSamplesPath)) {
    throw new Error(`Missing committed Mermaid samples module at ${mermaidSamplesPath}`);
  }
  const { GENERATED_MERMAID_SAMPLES } = await import(pathToFileURL(mermaidSamplesPath).href);
  if (!GENERATED_MERMAID_SAMPLES || typeof GENERATED_MERMAID_SAMPLES !== 'object') {
    throw new Error(`Invalid GENERATED_MERMAID_SAMPLES export in ${mermaidSamplesPath}`);
  }
  for (const key of Object.keys(MERMAID_SAMPLE_INPUTS)) {
    const committed = GENERATED_MERMAID_SAMPLES[key];
    if (!committed || typeof committed.output !== 'string' || committed.output.trim() === '') {
      throw new Error(`Missing committed output for Mermaid sample "${key}" in ${mermaidSamplesPath}`);
    }
    runCli(cliPath, ['validate'], committed.output);
    console.log(`Validated committed mermaid:${key}`);
  }
  console.log('Diagram validation (--validate-only) passed.');
  process.exit(0);
}

const svgTargets = [
  { file: 'architecture-anemone.svg', source: SURFACE_TEXT_SOURCES.arch.code, style: 'anemone' },
  { file: 'sequence-hifi.svg', source: SURFACE_TEXT_SOURCES.sequence.code, style: 'hifi' },
  { file: 'flowchart-lowfi.svg', source: SURFACE_TEXT_SOURCES.flowchart.code, style: 'lowfi' },
  { file: 'mcp-order-idempotency.svg', source: MCP_STAGE3_SOURCE, style: 'anemone' },
  ...CATALOG_EXAMPLES.map((entry) => ({
    file: `example-${entry.id}.svg`,
    source: entry.code,
    style: entry.style,
    direction: entry.direction ?? 'RIGHT',
  })),
];

const renderedSvgs = svgTargets.map((target) => {
  const args = ['render', '--format', 'svg', '--style', target.style, '--theme', 'light'];
  if (target.direction) {
    args.push('--direction', target.direction);
  }
  const svg = runCli(cliPath, args, target.source);
  return { ...target, svg };
});

const textFixtures = {
  homeAsciiComment: runCli(
    cliPath,
    ['render', '--format', 'ascii', '--profile', 'comment', '--comment', 'slash'],
    SURFACE_TEXT_SOURCES.ascii.code,
  ).trimEnd(),
  spatialCommentArch: runCli(
    cliPath,
    ['render', '--format', 'ascii', '--profile', 'comment', '--comment', 'slash'],
    SURFACE_TEXT_SOURCES.arch.code,
  ).trimEnd(),
  spatialDocArch: runCli(
    cliPath,
    ['render', '--format', 'ascii'],
    SURFACE_TEXT_SOURCES.arch.code,
  ).trimEnd(),
  spatialCommentFlowchart: runCli(
    cliPath,
    ['render', '--format', 'ascii', '--profile', 'comment', '--comment', 'slash'],
    SURFACE_TEXT_SOURCES.flowchart.code,
  ).trimEnd(),
  spatialDocFlowchart: runCli(
    cliPath,
    ['render', '--format', 'ascii'],
    SURFACE_TEXT_SOURCES.flowchart.code,
  ).trimEnd(),
  spatialCommentSequence: runCli(
    cliPath,
    ['render', '--format', 'ascii', '--profile', 'comment', '--comment', 'slash'],
    SURFACE_TEXT_SOURCES.sequence.code,
  ).trimEnd(),
  spatialDocSequence: runCli(
    cliPath,
    ['render', '--format', 'ascii'],
    SURFACE_TEXT_SOURCES.sequence.code,
  ).trimEnd(),
  penetrationRefusalOutput: runCli(
    cliPath,
    ['render', '--format', 'svg'],
    LEARN_PENETRATION_SOURCE,
    true,
  ),
};

const fixtureModule = buildGeneratedModule(
  'GENERATED_TEXT_FIXTURES',
  textFixtures,
);
const mermaidModule = buildGeneratedModule(
  'GENERATED_MERMAID_SAMPLES',
  convertedMermaidSamples,
);

if (checkMode) {
  const failures = [];

  if (existsSync(legacyDir)) {
    failures.push(`Legacy diagrams directory must not exist: ${legacyDir}`);
  }

  const expectedSvgFiles = new Set(renderedSvgs.map((t) => t.file));
  if (!existsSync(outDir)) {
    failures.push(`Missing diagrams output directory: ${outDir}`);
  } else {
    for (const entry of readdirSync(outDir, { withFileTypes: true })) {
      if (!entry.isDirectory() && !expectedSvgFiles.has(entry.name)) {
        failures.push(`Unexpected file in ${outDir}: ${entry.name}`);
      }
    }
  }

  for (const { file, svg } of renderedSvgs) {
    const dest = join(outDir, file);
    if (!existsSync(dest)) {
      failures.push(`Missing diagram SVG: ${dest}`);
      continue;
    }
    const actual = readFileSync(dest, 'utf8');
    if (actual !== svg) {
      failures.push(`Diagram SVG out of sync: ${dest}`);
    }
  }

  for (const [label, filePath, expected] of [
    ['generated-text-fixtures.js', fixturesPath, fixtureModule],
    ['generated-mermaid-samples.js', mermaidSamplesPath, mermaidModule],
  ]) {
    if (!existsSync(filePath)) {
      failures.push(`Missing generated module: ${filePath}`);
      continue;
    }
    const actual = readFileSync(filePath, 'utf8');
    if (actual !== expected) {
      failures.push(`${label} out of sync: ${filePath}`);
    }
  }

  if (failures.length > 0) {
    throw new Error(`Diagram parity check failed:\n- ${failures.join('\n- ')}`);
  }

  console.log(
    `Verified ${renderedSvgs.length} SVGs, generated-text-fixtures.js, and generated-mermaid-samples.js (--check).`,
  );
  process.exit(0);
}

if (existsSync(legacyDir)) {
  rmSync(legacyDir, { recursive: true, force: true });
}
mkdirSync(outDir, { recursive: true });

for (const { file, svg } of renderedSvgs) {
  const dest = join(outDir, file);
  writeFileSync(dest, svg, 'utf8');
  const viewBox = svg.match(/viewBox="([^"]+)"/)?.[1] ?? 'unknown';
  console.log(`Generated ${file} (${svg.length} bytes, viewBox="${viewBox}")`);
}

writeFileSync(fixturesPath, fixtureModule, 'utf8');
console.log(`Generated ${fixturesPath}`);
writeFileSync(mermaidSamplesPath, mermaidModule, 'utf8');
console.log(`Generated ${mermaidSamplesPath}`);
