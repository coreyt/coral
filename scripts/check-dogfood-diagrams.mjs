/**
 * Verifies Coral's dogfooded and example `.coral` diagrams against their
 * committed SVGs and publish manifests via `coral publish --check --manifest`.
 */
import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const cliPath = resolve(root, 'packages/render/dist/cli.js');

if (!existsSync(cliPath)) {
  console.error(
    `Missing built Coral CLI at ${cliPath}. Run "npm run build:public" before checking diagrams.`,
  );
  process.exit(1);
}

const TARGETS = [
  {
    name: 'example repository publishing layout',
    args: [
      'publish',
      'examples/repo-publishing/diagrams',
      '--style',
      'anemone',
      '--manifest',
      'examples/repo-publishing/diagrams/coral-manifest.json',
      '--check',
      '--prune-check',
      '--json',
    ],
    allowedOrphans: new Set(),
  },
  {
    name: 'internal dev diagrams',
    args: [
      'publish',
      'dev/diagrams',
      '--style',
      'anemone',
      '--manifest',
      'dev/diagrams/coral-manifest.json',
      '--check',
      '--prune-check',
      '--json',
    ],
    allowedOrphans: new Set(),
  },
  {
    name: 'docs publishing workflow figure',
    args: [
      'publish',
      'docs/figures/publishing-workflow.coral',
      '--out-dir',
      'docs/public/figures',
      '--style',
      'anemone',
      '--manifest',
      'docs/figures/coral-manifest.json',
      '--check',
      '--json',
    ],
    // docs/public/figures/coral-overview.svg is a separately manifested legacy 0.2.5 figure.
    allowedOrphans: new Set(['docs/public/figures/coral-overview.svg']),
  },
];

const failures = [];
let verifiedEntries = 0;

for (const target of TARGETS) {
  let stdout = '';
  let stderr = '';
  try {
    stdout = execFileSync(process.execPath, [cliPath, ...target.args], {
      cwd: root,
      encoding: 'utf8',
      maxBuffer: 16 * 1024 * 1024,
    });
  } catch (error) {
    stdout = typeof error?.stdout === 'string' ? error.stdout : '';
    stderr = typeof error?.stderr === 'string' ? error.stderr : String(error?.message ?? error);
  }

  let report;
  try {
    report = JSON.parse(stdout);
  } catch {
    failures.push(`${target.name}: failed to parse coral publish JSON output (${stderr.trim()})`);
    continue;
  }

  const unexpectedIssues = (report.issues ?? []).filter(
    (issue) => !(issue.status === 'orphaned' && target.allowedOrphans.has(issue.path)),
  );
  if (unexpectedIssues.length > 0) {
    for (const issue of unexpectedIssues) {
      failures.push(`${target.name}: ${issue.status} ${issue.path} — ${issue.reason}`);
    }
    if (report.remedy) {
      failures.push(`  Remedy: ${report.remedy}`);
    }
    continue;
  }

  const hasAllowedOrphan = (report.issues ?? []).some(
    (issue) => issue.status === 'orphaned' && target.allowedOrphans.has(issue.path),
  );
  if (report.ok !== true && !hasAllowedOrphan) {
    failures.push(`${target.name}: coral publish reported ok=${String(report.ok)} with no explained issues`);
    continue;
  }

  if (!Array.isArray(report.entries) || report.entries.length === 0) {
    failures.push(`${target.name}: expected at least one verified .coral diagram entry`);
    continue;
  }
  verifiedEntries += report.entries.length;
}

if (failures.length > 0) {
  console.error(['Dogfooded Coral diagram verification failed:', ...failures].join('\n'));
  process.exit(1);
}

console.log(
  `Dogfooded Coral diagrams pass (${TARGETS.length} targets, ${verifiedEntries} verified .coral sources).`,
);
