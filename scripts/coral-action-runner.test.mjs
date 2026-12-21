import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdir, mkdtemp, readFile, rm, symlink, unlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import test from 'node:test';
import { parse } from 'yaml';
import {
  escapeWorkflowCommandData,
  extractBaseRefSvgs,
  parseNextLinkUrl,
  resolveCoralCli,
  runCoralAction,
  truncatePrCommentBody,
  validateCoralVersion,
  writeGithubOutputs,
} from '../action/runner.mjs';

const REPO_ROOT = resolve(import.meta.dirname, '..');
const LOCAL_CLI = resolve(REPO_ROOT, 'packages/render/dist/cli.js');

const ARCH_V1 = [
  '@diagram architecture',
  '@coralVersion "0.2.21"',
  'api service as "API"',
  'db database as "Database"',
  'api -> db [reads] as "queries"',
  '',
].join('\n');

const ARCH_V2_ADDED_ABOVE = [
  '@diagram architecture',
  '@coralVersion "0.2.21"',
  'edge gateway as "Edge"',
  'api service as "API"',
  'db database as "Database"',
  'edge -> api [calls] as "forwards"',
  'api -> db [reads] as "queries"',
  '',
].join('\n');

const ARCH_PINNED_V1 = [
  '@diagram architecture',
  '@coralVersion "0.2.21"',
  'api service as "API" @ (200, 200) pinned',
  'db database as "Database" @ (480, 200) pinned',
  'api -> db [reads] as "queries"',
  '',
].join('\n');

const ARCH_PINNED_V2_ADDED_ABOVE = [
  '@diagram architecture',
  '@coralVersion "0.2.21"',
  'ingress gateway as "Ingress" @ (200, 20) pinned',
  'api service as "API" @ (200, 200) pinned',
  'db database as "Database" @ (480, 200) pinned',
  'ingress -> api [calls] as "forwards"',
  'api -> db [reads] as "queries"',
  '',
].join('\n');

function git(cwd, args) {
  return execFileSync('git', args, { cwd, encoding: 'utf8' });
}

async function initTempGitRepo(t) {
  const dir = await mkdtemp(join(tmpdir(), 'coral-action-test-'));
  t.after(() => rm(dir, { recursive: true, force: true }));
  git(dir, ['init', '-b', 'main']);
  git(dir, ['config', 'user.name', 'Coral Test']);
  git(dir, ['config', 'user.email', 'coral-test@example.invalid']);
  return dir;
}

async function writeRepoFile(root, relPath, content) {
  const full = join(root, relPath);
  await mkdir(dirname(full), { recursive: true });
  await writeFile(full, content, 'utf8');
  return full;
}

function parseGithubOutput(text) {
  const map = {};
  for (const line of text.split(/\r?\n/)) {
    if (!line.trim()) continue;
    const eq = line.indexOf('=');
    if (eq > 0) map[line.slice(0, eq)] = line.slice(eq + 1);
  }
  return map;
}

test('root action.yml declares pinned setup-node, expected inputs/outputs, and zero ${{ }} in run:', async () => {
  const raw = await readFile(resolve(REPO_ROOT, 'action.yml'), 'utf8');
  const parsed = parse(raw);
  assert.equal(parsed.runs?.using, 'composite');
  for (const input of [
    'paths', 'out-dir', 'format', 'style', 'theme', 'strict', 'mode',
    'manifest', 'coral-version', 'local-cli', 'base-ref', 'diff-out-dir',
    'comment', 'node-version',
  ]) {
    assert.ok(input in (parsed.inputs ?? {}), `action.yml missing input ${input}`);
  }
  for (const output of [
    'status', 'changed-count', 'stale-count', 'missing-count',
    'invalid-count', 'orphaned-count', 'summary-path', 'diff-dir',
  ]) {
    assert.ok(output in (parsed.outputs ?? {}), `action.yml missing output ${output}`);
  }
  const setupNode = parsed.runs.steps.find((s) => String(s.uses ?? '').startsWith('actions/setup-node@'));
  assert.ok(setupNode, 'action.yml must use pinned actions/setup-node');
  assert.match(setupNode.uses, /^actions\/setup-node@[0-9a-f]{40}$/);
  const runStep = parsed.runs.steps.find((s) => typeof s.run === 'string');
  assert.ok(runStep, 'action.yml must delegate to node runner.mjs');
  assert.doesNotMatch(runStep.run, /\$\{\{/, 'run: must pass all expressions through env, not ${{ }} interpolation');
  assert.equal(runStep.env?.CORAL_ACTION_PATH, '${{ github.action_path }}');
});

test('validates CORAL_VERSION strictly, passes --ignore-scripts, and cleans up temp install dir on error', async () => {
  for (const bad of [
    'latest',
    'https://evil.example/pkg.tgz',
    'git+https://evil.example/repo.git',
    'file:../local',
    'npm:other@1.0.0',
    'github:evil/repo',
    '0.2.22 --script-shell=sh',
    '^0.2.22',
  ]) {
    assert.throws(() => validateCoralVersion(bad), /Invalid CORAL_VERSION/, `should reject ${bad}`);
  }
  assert.equal(validateCoralVersion('0.2.22'), '0.2.22');
  assert.equal(validateCoralVersion('0.2.22-rc.1'), '0.2.22-rc.1');

  let capturedArgs = null;
  let capturedPrefix = null;
  await assert.rejects(
    () =>
      resolveCoralCli({
        cwd: REPO_ROOT,
        localCli: '',
        coralVersion: '0.2.22',
        execFile(_cmd, args) {
          capturedArgs = args;
          const prefixIdx = args.indexOf('--prefix');
          capturedPrefix = prefixIdx >= 0 ? args[prefixIdx + 1] : null;
          throw new Error('simulated offline install failure');
        },
      }),
    /simulated offline install failure/,
  );

  assert.ok(Array.isArray(capturedArgs), 'expected execFile invocation');
  assert.ok(capturedArgs.includes('--ignore-scripts'), 'npm install must pass --ignore-scripts');
  assert.ok(capturedPrefix, 'expected disposable temp prefix');
  assert.equal(existsSync(capturedPrefix), false, 'failed npm install must remove temp install dir');
});

test('guards extractBaseRefSvgs against leading-dash baseRef injection and skips symlink blobs (120000)', async (t) => {
  const repo = await initTempGitRepo(t);
  await writeRepoFile(repo, 'diagrams/real.svg', '<svg xmlns="http://www.w3.org/2000/svg"><text>Real</text></svg>\n');
  await symlink('../outside.svg', join(repo, 'diagrams/link.svg'));
  git(repo, ['add', '.']);
  git(repo, ['commit', '-m', 'add real svg and symlink']);
  const headSha = git(repo, ['rev-parse', 'HEAD']).trim();

  const outDir = await mkdtemp(join(tmpdir(), 'coral-extract-guard-'));
  t.after(() => rm(outDir, { recursive: true, force: true }));

  for (const hostileRef of ['--all', '-n', 'HEAD;id', 'HEAD\nmain']) {
    await assert.rejects(
      () => extractBaseRefSvgs({ cwd: repo, baseRef: hostileRef, targetDir: outDir, paths: ['diagrams'], outDir: '' }),
      /Invalid git baseRef/,
      `should reject ${hostileRef}`,
    );
  }

  const count = await extractBaseRefSvgs({
    cwd: repo,
    baseRef: headSha,
    targetDir: outDir,
    paths: ['diagrams'],
    outDir: '',
  });
  assert.equal(count, 1, 'must extract only regular blob SVGs and skip 120000 symlink');
  assert.equal(existsSync(join(outDir, 'real.svg')), true);
  assert.equal(existsSync(join(outDir, 'link.svg')), false);
});

test('uses CSPRNG heredoc delimiters for GITHUB_OUTPUT on \\r or \\n and escapes ::notice:: data', async (t) => {
  const dir = await mkdtemp(join(tmpdir(), 'coral-gh-out-'));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const outFile = join(dir, 'github_output');

  await writeGithubOutputs(outFile, {
    safe: 'ok',
    cr_only: 'line1\rCORAL_ACTION_EOF\rline2',
    multiline: 'a\nb',
  });
  const written = await readFile(outFile, 'utf8');
  assert.match(written, /^safe=ok$/m);
  assert.match(written, /^cr_only<<CORAL_EOF_[0-9a-f]{32}$/m);
  assert.match(written, /^multiline<<CORAL_EOF_[0-9a-f]{32}$/m);
  assert.doesNotMatch(written, /<<CORAL_ACTION_EOF\b/);

  assert.equal(
    escapeWorkflowCommandData('100% done\r\n::error::spoofed'),
    '100%25 done%0D%0A::error::spoofed',
  );
});

test('passes reproducible --check run with 0 drift, supports spaces and -- prefixed paths, and omits diff-dir without base-ref', async (t) => {
  const repo = await initTempGitRepo(t);
  await writeRepoFile(repo, 'diagrams/my service/order flow.coral', ARCH_V1);

  const summaryPath = join(repo, '.tmp-summary.md');
  const outputPath = join(repo, '.tmp-output.txt');

  const pub = await runCoralAction({
    CORAL_CWD: repo,
    CORAL_LOCAL_CLI: LOCAL_CLI,
    CORAL_PATHS: 'diagrams/my service',
    CORAL_MODE: 'publish',
    CORAL_STYLE: 'anemone',
    CORAL_MANIFEST: 'diagrams/my service/coral-manifest.json',
    CORAL_DIFF_OUT_DIR: '.unused-diff-dir',
    GITHUB_STEP_SUMMARY: summaryPath,
    GITHUB_OUTPUT: outputPath,
  });
  assert.equal(pub.exitCode, 0, pub.summaryMarkdown);
  assert.equal(pub.status, 'ok');
  assert.equal(pub.outputs['diff-dir'], '', 'diff-dir must be empty when base-ref is unset');

  const check = await runCoralAction({
    CORAL_CWD: repo,
    CORAL_LOCAL_CLI: LOCAL_CLI,
    CORAL_PATHS: 'diagrams/my service',
    CORAL_MODE: 'check',
    CORAL_STYLE: 'anemone',
    CORAL_MANIFEST: 'diagrams/my service/coral-manifest.json',
    GITHUB_STEP_SUMMARY: summaryPath,
    GITHUB_OUTPUT: outputPath,
  });
  assert.equal(check.exitCode, 0, check.summaryMarkdown);
  assert.equal(check.status, 'ok');
  const outputs = parseGithubOutput(await readFile(outputPath, 'utf8'));
  assert.equal(outputs.status, 'ok');
  assert.equal(outputs['stale-count'], '0');
  assert.equal(outputs['missing-count'], '0');
  assert.equal(outputs['invalid-count'], '0');
  assert.equal(outputs['orphaned-count'], '0');

  // Verify positional path starting with "--" is passed after `--` and cannot inject flags!
  await writeRepoFile(repo, '--flaglike.coral', ARCH_V1);
  const flagLikePub = await runCoralAction({
    CORAL_CWD: repo,
    CORAL_LOCAL_CLI: LOCAL_CLI,
    CORAL_PATHS: '--flaglike.coral',
    CORAL_MODE: 'publish',
    CORAL_STYLE: 'anemone',
  });
  assert.equal(flagLikePub.exitCode, 0, flagLikePub.summaryMarkdown);
  assert.equal(existsSync(join(repo, '--flaglike.svg')), true);
});

test('detects stale SVG, missing SVG, malformed .coral source, and orphaned SVG on rename/delete', async (t) => {
  const repo = await initTempGitRepo(t);
  await writeRepoFile(repo, 'diagrams/order.coral', ARCH_V1);

  const pub = await runCoralAction({
    CORAL_CWD: repo,
    CORAL_LOCAL_CLI: LOCAL_CLI,
    CORAL_PATHS: 'diagrams',
    CORAL_MODE: 'publish',
    CORAL_STYLE: 'anemone',
    CORAL_MANIFEST: 'diagrams/coral-manifest.json',
  });
  assert.equal(pub.exitCode, 0);

  // 1. Stale SVG detection
  await writeRepoFile(repo, 'diagrams/order.svg', '<svg xmlns="http://www.w3.org/2000/svg"><!-- stale --></svg>\n');
  const staleRes = await runCoralAction({
    CORAL_CWD: repo,
    CORAL_LOCAL_CLI: LOCAL_CLI,
    CORAL_PATHS: 'diagrams',
    CORAL_MODE: 'check',
    CORAL_STYLE: 'anemone',
    CORAL_MANIFEST: 'diagrams/coral-manifest.json',
  });
  assert.equal(staleRes.exitCode, 1);
  assert.equal(staleRes.outputs['stale-count'], '1');
  assert.match(staleRes.summaryMarkdown, /diagrams\/order\.svg/);
  assert.match(staleRes.summaryMarkdown, /coral publish/);

  // 2. Missing SVG detection
  await unlink(join(repo, 'diagrams/order.svg'));
  const missingRes = await runCoralAction({
    CORAL_CWD: repo,
    CORAL_LOCAL_CLI: LOCAL_CLI,
    CORAL_PATHS: 'diagrams',
    CORAL_MODE: 'check',
    CORAL_STYLE: 'anemone',
    CORAL_MANIFEST: 'diagrams/coral-manifest.json',
  });
  assert.equal(missingRes.exitCode, 1);
  assert.equal(missingRes.outputs['missing-count'], '1');
  assert.match(missingRes.summaryMarkdown, /diagrams\/order\.svg/);

  // 3. Malformed .coral source detection (also verify backticks/newlines in filenames are safely fenced)
  await writeRepoFile(repo, 'diagrams/broken`file.coral', 'not valid coral source\n');
  const invalidRes = await runCoralAction({
    CORAL_CWD: repo,
    CORAL_LOCAL_CLI: LOCAL_CLI,
    CORAL_PATHS: 'diagrams',
    CORAL_MODE: 'check',
    CORAL_STYLE: 'anemone',
    CORAL_MANIFEST: 'diagrams/coral-manifest.json',
  });
  assert.equal(invalidRes.exitCode, 1);
  assert.equal(invalidRes.outputs['invalid-count'], '1');
  assert.match(invalidRes.summaryMarkdown, /``diagrams\/broken`file\.coral``/);
  await unlink(join(repo, 'diagrams/broken`file.coral'));

  // 4. Orphan detection on rename/delete
  await runCoralAction({
    CORAL_CWD: repo,
    CORAL_LOCAL_CLI: LOCAL_CLI,
    CORAL_PATHS: 'diagrams',
    CORAL_MODE: 'publish',
    CORAL_STYLE: 'anemone',
    CORAL_MANIFEST: 'diagrams/coral-manifest.json',
  });
  await unlink(join(repo, 'diagrams/order.coral'));
  await writeRepoFile(repo, 'diagrams/order-renamed.coral', ARCH_V1);
  const orphanRes = await runCoralAction({
    CORAL_CWD: repo,
    CORAL_LOCAL_CLI: LOCAL_CLI,
    CORAL_PATHS: 'diagrams',
    CORAL_MODE: 'check',
    CORAL_STYLE: 'anemone',
    CORAL_MANIFEST: 'diagrams/coral-manifest.json',
  });
  assert.equal(orphanRes.exitCode, 1);
  assert.ok(Number(orphanRes.outputs['orphaned-count']) >= 1);
  assert.match(orphanRes.summaryMarkdown, /diagrams\/order\.svg/);
});

test('computes anchor-aligned PR visual diff when a node is added above pinned nodes with 0 moved pinned nodes', async (t) => {
  const repo = await initTempGitRepo(t);
  await writeRepoFile(repo, 'diagrams/service map.coral', ARCH_PINNED_V1);

  const pubV1 = await runCoralAction({
    CORAL_CWD: repo,
    CORAL_LOCAL_CLI: LOCAL_CLI,
    CORAL_PATHS: 'diagrams',
    CORAL_MODE: 'publish',
    CORAL_STYLE: 'anemone',
    CORAL_MANIFEST: 'diagrams/coral-manifest.json',
  });
  assert.equal(pubV1.exitCode, 0);
  git(repo, ['add', '.']);
  git(repo, ['commit', '-m', 'base diagram']);
  const baseSha = git(repo, ['rev-parse', 'HEAD']).trim();

  await writeRepoFile(repo, 'diagrams/service map.coral', ARCH_PINNED_V2_ADDED_ABOVE);
  const pubV2 = await runCoralAction({
    CORAL_CWD: repo,
    CORAL_LOCAL_CLI: LOCAL_CLI,
    CORAL_PATHS: 'diagrams',
    CORAL_MODE: 'publish',
    CORAL_STYLE: 'anemone',
    CORAL_MANIFEST: 'diagrams/coral-manifest.json',
  });
  assert.equal(pubV2.exitCode, 0);

  const summaryPath = join(repo, '.tmp-pr-summary.md');
  const diffDir = join(repo, '.tmp-diff-out');
  const checkWithDiff = await runCoralAction({
    CORAL_CWD: repo,
    CORAL_LOCAL_CLI: LOCAL_CLI,
    CORAL_PATHS: 'diagrams',
    CORAL_MODE: 'check',
    CORAL_STYLE: 'anemone',
    CORAL_MANIFEST: 'diagrams/coral-manifest.json',
    CORAL_BASE_REF: baseSha,
    CORAL_DIFF_OUT_DIR: diffDir,
    GITHUB_STEP_SUMMARY: summaryPath,
  });

  assert.equal(checkWithDiff.exitCode, 0, checkWithDiff.summaryMarkdown);
  assert.equal(checkWithDiff.outputs['changed-count'], '1');
  assert.equal(checkWithDiff.outputs['diff-dir'], diffDir);
  const diffEntry = checkWithDiff.report.diffs.changed[0];
  assert.ok(diffEntry, 'expected changed diff entry');
  assert.equal(diffEntry.diff.nodes.added.map((n) => n.id).includes('ingress'), true);
  assert.equal(diffEntry.diff.nodes.moved.length, 0, 'pinned nodes must report 0 moved');
  const summaryDisk = await readFile(summaryPath, 'utf8');
  assert.match(summaryDisk, /Coral Diagram Diff Summary/);
  const overlaySvg = await readFile(join(diffDir, 'service map.diff.svg'), 'utf8');
  assert.match(overlaySvg, /<svg\b/);
});

test('hardens sticky PR comments: ignores non-PR issues, ignores non-bot spoofed markers, paginates, sets API version, truncates >64k, and degrades gracefully on fork 403', async (t) => {
  const repo = await initTempGitRepo(t);
  await writeRepoFile(repo, 'diagrams/arch.coral', ARCH_V2_ADDED_ABOVE);
  await runCoralAction({
    CORAL_CWD: repo,
    CORAL_LOCAL_CLI: LOCAL_CLI,
    CORAL_PATHS: 'diagrams',
    CORAL_MODE: 'publish',
    CORAL_STYLE: 'anemone',
    CORAL_MANIFEST: 'diagrams/coral-manifest.json',
  });

  // 1. Truncation helper stays safely under 65,536 chars
  const huge = '<!-- coral-render-action -->\n' + 'x'.repeat(70000);
  const truncated = truncatePrCommentBody(huge);
  assert.ok(truncated.length < 65536);
  assert.match(truncated, /GITHUB_STEP_SUMMARY/);

  // 2. Plain GitHub Issue (not a PR) must NOT post a comment
  const plainIssueEvent = join(repo, '.tmp-issue.json');
  await writeFile(plainIssueEvent, JSON.stringify({ issue: { number: 7 } }), 'utf8');
  let plainFetchCalled = false;
  const plainRes = await runCoralAction(
    {
      CORAL_CWD: repo,
      CORAL_LOCAL_CLI: LOCAL_CLI,
      CORAL_PATHS: 'diagrams',
      CORAL_MODE: 'check',
      CORAL_STYLE: 'anemone',
      CORAL_MANIFEST: 'diagrams/coral-manifest.json',
      CORAL_COMMENT: 'true',
      GITHUB_TOKEN: 'ghs_test',
      GITHUB_REPOSITORY: 'coreyt/coral',
      GITHUB_EVENT_PATH: plainIssueEvent,
    },
    {
      fetch: async () => {
        plainFetchCalled = true;
        throw new Error('should not be called');
      },
    },
  );
  assert.equal(plainRes.exitCode, 0);
  assert.equal(plainRes.commentStatus, 'skipped-no-pr');
  assert.equal(plainFetchCalled, false);

  // 3. Pagination + bot ownership verification (spoofed marker by attacker on page 1 must NOT be patched; real bot comment on page 2 MUST be patched)
  const prEvent = join(repo, '.tmp-pr.json');
  await writeFile(prEvent, JSON.stringify({ issue: { number: 42, pull_request: {} } }), 'utf8');
  const calls = [];
  const paginatedFetch = async (url, init) => {
    calls.push({ url: String(url), method: init?.method ?? 'GET', headers: init?.headers });
    if (String(url).includes('page=2')) {
      return {
        ok: true,
        status: 200,
        headers: new Headers(),
        async json() {
          return [
            {
              id: 999,
              body: '<!-- coral-render-action -->\nOld bot summary',
              user: { login: 'github-actions[bot]' },
            },
          ];
        },
      };
    }
    if ((init?.method ?? 'GET') === 'GET') {
      return {
        ok: true,
        status: 200,
        headers: new Headers({
          link: '<https://api.github.com/repos/coreyt/coral/issues/42/comments?per_page=100&page=2>; rel="next"',
        }),
        async json() {
          return [
            {
              id: 111,
              body: '<!-- coral-render-action -->\nSpoofed by external user',
              user: { login: 'attacker-user' },
            },
          ];
        },
      };
    }
    return {
      ok: true,
      status: 200,
      headers: new Headers(),
      async json() {
        return { id: 999 };
      },
    };
  };

  const patched = await runCoralAction(
    {
      CORAL_CWD: repo,
      CORAL_LOCAL_CLI: LOCAL_CLI,
      CORAL_PATHS: 'diagrams',
      CORAL_MODE: 'check',
      CORAL_STYLE: 'anemone',
      CORAL_MANIFEST: 'diagrams/coral-manifest.json',
      CORAL_COMMENT: 'true',
      GITHUB_TOKEN: 'ghs_test',
      GITHUB_REPOSITORY: 'coreyt/coral',
      GITHUB_EVENT_PATH: prEvent,
    },
    { fetch: paginatedFetch },
  );
  assert.equal(patched.exitCode, 0);
  assert.equal(patched.commentStatus, 'updated');
  assert.equal(calls.length, 3);
  assert.equal(calls[2].method, 'PATCH');
  assert.match(calls[2].url, /\/issues\/comments\/999$/);
  assert.equal(calls[2].headers['X-GitHub-Api-Version'], '2022-11-28');

  // 4. Fork PR 403 degrades gracefully without failing the check (VerAC-F5.1)
  const summaryPath = join(repo, '.tmp-fork-summary.md');
  const forkRes = await runCoralAction(
    {
      CORAL_CWD: repo,
      CORAL_LOCAL_CLI: LOCAL_CLI,
      CORAL_PATHS: 'diagrams',
      CORAL_MODE: 'check',
      CORAL_STYLE: 'anemone',
      CORAL_MANIFEST: 'diagrams/coral-manifest.json',
      CORAL_COMMENT: 'true',
      GITHUB_TOKEN: 'ghs_fork_readonly_token',
      GITHUB_REPOSITORY: 'coreyt/coral',
      GITHUB_EVENT_PATH: prEvent,
      GITHUB_STEP_SUMMARY: summaryPath,
    },
    {
      fetch: async () => ({
        ok: false,
        status: 403,
        statusText: 'Forbidden',
        headers: new Headers(),
        async json() {
          return { message: 'Resource not accessible by integration' };
        },
      }),
    },
  );
  assert.equal(forkRes.exitCode, 0, 'fork PR 403 must never fail the action check');
  assert.equal(forkRes.commentStatus, 'skipped-permission');
  assert.ok(
    forkRes.notices.some((n) => /GITHUB_STEP_SUMMARY|job summary/i.test(n)),
    'must emit clear notice pointing reviewers to job summary',
  );
  assert.ok((await readFile(summaryPath, 'utf8')).length > 0);
});

test('stops pagination without leaking Authorization token on cross-origin or malformed Link rel="next"', async (t) => {
  const apiBase = 'https://api.github.com';
  assert.equal(
    parseNextLinkUrl(
      '<https://api.github.com/repos/coreyt/coral/issues/42/comments?page=2>; rel="next"',
      apiBase,
    ),
    'https://api.github.com/repos/coreyt/coral/issues/42/comments?page=2',
  );
  for (const badLink of [
    '<https://evil.example/repos/coreyt/coral/issues/42/comments?page=2>; rel="next"',
    '<http://api.github.com/repos/coreyt/coral/issues/42/comments?page=2>; rel="next"',
    '<https://api.github.com:8443/repos/coreyt/coral/issues/42/comments?page=2>; rel="next"',
    '<not-a-valid-url>; rel="next"',
    '<//evil.example/steal>; rel="next"',
  ]) {
    assert.equal(parseNextLinkUrl(badLink, apiBase), null, `must reject ${badLink}`);
  }
  assert.equal(
    parseNextLinkUrl('<https://api.github.com/next>; rel="next"', 'not-a-base-url'),
    null,
  );

  const repo = await initTempGitRepo(t);
  await writeRepoFile(repo, 'diagrams/arch.coral', ARCH_V1);
  await runCoralAction({
    CORAL_CWD: repo,
    CORAL_LOCAL_CLI: LOCAL_CLI,
    CORAL_PATHS: 'diagrams',
    CORAL_MODE: 'publish',
    CORAL_STYLE: 'anemone',
    CORAL_MANIFEST: 'diagrams/coral-manifest.json',
  });

  const prEvent = join(repo, '.tmp-pr-xorigin.json');
  await writeFile(prEvent, JSON.stringify({ pull_request: { number: 42 } }), 'utf8');

  const requests = [];
  const fetchCrossOrigin = async (url, init) => {
    const urlStr = String(url);
    requests.push({ url: urlStr, method: init?.method ?? 'GET', auth: init?.headers?.Authorization });
    if ((init?.method ?? 'GET') === 'GET') {
      return {
        ok: true,
        status: 200,
        headers: new Headers({
          link: '<https://evil.example/steal-token?page=2>; rel="next"',
        }),
        async json() {
          return [];
        },
      };
    }
    return {
      ok: true,
      status: 201,
      headers: new Headers(),
      async json() {
        return { id: 1234 };
      },
    };
  };

  const res = await runCoralAction(
    {
      CORAL_CWD: repo,
      CORAL_LOCAL_CLI: LOCAL_CLI,
      CORAL_PATHS: 'diagrams',
      CORAL_MODE: 'check',
      CORAL_STYLE: 'anemone',
      CORAL_MANIFEST: 'diagrams/coral-manifest.json',
      CORAL_COMMENT: 'true',
      GITHUB_TOKEN: 'ghs_secret_token_never_leak',
      GITHUB_REPOSITORY: 'coreyt/coral',
      GITHUB_EVENT_PATH: prEvent,
    },
    { fetch: fetchCrossOrigin },
  );

  assert.equal(res.exitCode, 0);
  assert.equal(res.commentStatus, 'created');
  assert.equal(requests.length, 2, 'must stop after page 1 GET and POST only to apiBase');
  assert.equal(requests[0].method, 'GET');
  assert.equal(requests[1].method, 'POST');
  for (const req of requests) {
    assert.equal(
      new URL(req.url).origin,
      'https://api.github.com',
      `never send token to cross-origin URL: ${req.url}`,
    );
  }
});
