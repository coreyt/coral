/**
 * Pure Node.js runner for the official Coral Render GitHub Action (`action.yml`).
 *
 * Security & correctness invariants:
 * - Strictly validates pinned semver `CORAL_VERSION`, installs with
 *   `--ignore-scripts` into a disposable temp dir (cleaned on failure too), and
 *   invokes npm via `process.execPath` + `npm-cli.js` when available.
 * - Resolves `baseRef` safely via `git rev-parse --verify --end-of-options`,
 *   reads only regular blobs (`100644`/`100755`) from `git ls-tree -r -z`, and
 *   confines extracted SVGs strictly inside the temp diff-base directory.
 * - Passes all CLI flags as `--flag=value` before `'--', ...paths`.
 * - Uses CSPRNG heredoc delimiters for `GITHUB_OUTPUT` values containing `\r`
 *   or `\n`, escapes `::notice::` workflow command data, and hardens sticky PR
 *   comments (PR-only matching, bot ownership verification, pagination,
 *   truncation < 65,536 chars, and graceful fork-PR 403 degradation).
 */
import { execFileSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { existsSync, statSync } from 'node:fs';
import { appendFile, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, isAbsolute, join, posix, relative, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const STICKY_COMMENT_MARKER = '<!-- coral-render-action -->';
const PINNED_SEMVER_RE = /^\d+\.\d+\.\d+(?:-[0-9A-Za-z]+(?:\.[0-9A-Za-z]+)*)?$/;
const COMMIT_SHA_RE = /^[0-9a-f]{40}(?:[0-9a-f]{24})?$/i;
const ALLOWED_BLOB_MODES = new Set(['100644', '100755']);
const MAX_COMMENT_PAGES = 10;
const MAX_PR_COMMENT_CHARS = 64000;

/**
 * Escapes GitHub Actions workflow command data (`::notice::`).
 */
export function escapeWorkflowCommandData(message) {
  return String(message)
    .replaceAll('%', '%25')
    .replaceAll('\r', '%0D')
    .replaceAll('\n', '%0A');
}

/**
 * Validates that `coralVersion` is an exact pinned semver version (rejecting
 * tags like `latest`, URLs, `git+`, `file:`, `npm:`, `github:`, or flags).
 */
export function validateCoralVersion(rawVersion) {
  const version = String(rawVersion ?? '0.2.22').trim() || '0.2.22';
  if (!PINNED_SEMVER_RE.test(version)) {
    throw new Error(
      `Invalid CORAL_VERSION "${version}". Expected an exact pinned semver version (for example "0.2.22").`,
    );
  }
  return version;
}

/**
 * Parses newline-separated path entries while preserving spaces inside paths.
 */
export function parsePathsInput(raw) {
  if (!raw || !String(raw).trim()) return ['.'];
  const lines = String(raw)
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
  return lines.length > 0 ? lines : ['.'];
}

function toPosix(p) {
  return p.replaceAll('\\', '/');
}

function parseBool(raw) {
  return String(raw ?? '').trim().toLowerCase() === 'true';
}

function sanitizeInlineText(text) {
  return String(text ?? '')
    .replaceAll(STICKY_COMMENT_MARKER, '[coral-marker]')
    .replaceAll('<!--', '&lt;!--')
    .replaceAll('-->', '--&gt;')
    .replace(/[\r\n]+/g, ' ')
    .trim();
}

function formatInlineCode(text) {
  const safe = sanitizeInlineText(text);
  let maxRun = 0;
  for (const match of safe.matchAll(/`+/g)) {
    if (match[0].length > maxRun) maxRun = match[0].length;
  }
  const ticks = '`'.repeat(maxRun + 1);
  const needsPad = safe.startsWith('`') || safe.endsWith('`');
  return needsPad ? `${ticks} ${safe} ${ticks}` : `${ticks}${safe}${ticks}`;
}

function formatCodeFence(lang, content) {
  const safe = String(content ?? '')
    .replaceAll(STICKY_COMMENT_MARKER, '[coral-marker]')
    .replaceAll('\r\n', '\n')
    .replaceAll('\r', '\n');
  let maxRun = 0;
  for (const match of safe.matchAll(/`+/g)) {
    if (match[0].length > maxRun) maxRun = match[0].length;
  }
  const fence = '`'.repeat(Math.max(3, maxRun + 1));
  return `${fence}${lang}\n${safe}\n${fence}`;
}

function commonAncestorPosix(dirs) {
  if (dirs.length === 0) return '';
  const split = dirs.map((d) => {
    const clean = posix.normalize(toPosix(d)).replace(/^\.\//, '');
    return clean === '.' || clean === '' ? [] : clean.split('/').filter(Boolean);
  });
  let commonLen = split[0].length;
  for (let i = 1; i < split.length; i += 1) {
    let k = 0;
    while (k < commonLen && k < split[i].length && split[i][k] === split[0][k]) {
      k += 1;
    }
    commonLen = k;
  }
  return split[0].slice(0, commonLen).join('/');
}

/**
 * Computes the repository-relative output root prefix matching `coral publish`
 * (`outDir` if specified, otherwise the common ancestor directory of `paths`).
 */
function resolveOutputRootPrefix(cwd, paths, outDir) {
  if (outDir && outDir.trim()) {
    const rel = toPosix(relative(cwd, resolve(cwd, outDir.trim())));
    return rel === '.' ? '' : rel.replace(/\/+$/, '');
  }
  const baseDirs = paths.map((entry) => {
    const full = resolve(cwd, entry);
    let isDir = false;
    try {
      isDir = statSync(full).isDirectory();
    } catch {
      isDir = !entry.endsWith('.coral');
    }
    const dirFull = isDir ? full : dirname(full);
    return toPosix(relative(cwd, dirFull));
  });
  return commonAncestorPosix(baseDirs);
}

function validateSafeRelativeSegments(relPath) {
  if (!relPath || relPath.includes('\0') || relPath.includes('\\')) {
    return null;
  }
  const segments = relPath.split('/');
  for (const seg of segments) {
    if (!seg || seg === '.' || seg === '..' || seg.includes(':')) {
      return null;
    }
  }
  return segments;
}

/**
 * Extracts committed `.svg` regular blobs (`100644`/`100755`) from `baseRef`
 * into `targetDir` with relative paths matching `coral publish --diff-base`.
 */
export async function extractBaseRefSvgs({
  cwd,
  baseRef,
  targetDir,
  paths,
  outDir,
  execFile = execFileSync,
}) {
  const ref = String(baseRef ?? '').trim();
  if (!ref || ref.startsWith('-') || /[\s\0]/.test(ref)) {
    throw new Error(`Invalid git baseRef "${baseRef}".`);
  }
  for (let i = 0; i < ref.length; i += 1) {
    const code = ref.charCodeAt(i);
    if (code <= 0x1f || code === 0x7f) {
      throw new Error(`Invalid git baseRef "${baseRef}" (control character).`);
    }
  }

  let commitSha;
  try {
    commitSha = String(
      execFile('git', ['rev-parse', '--verify', '--quiet', '--end-of-options', `${ref}^{commit}`], {
        cwd,
        encoding: 'utf8',
      }),
    ).trim();
  } catch {
    throw new Error(`Invalid git baseRef "${baseRef}": unable to resolve to a commit.`);
  }
  if (!COMMIT_SHA_RE.test(commitSha)) {
    throw new Error(`Invalid git baseRef "${baseRef}": resolved value is not a valid commit SHA.`);
  }

  const prefix = resolveOutputRootPrefix(cwd, paths, outDir);
  const rawTree = execFile('git', ['ls-tree', '-r', '-z', '--end-of-options', commitSha], {
    cwd,
    maxBuffer: 32 * 1024 * 1024,
  });
  const treeText = Buffer.isBuffer(rawTree) ? rawTree.toString('utf8') : String(rawTree);
  const records = treeText.split('\0').filter(Boolean);
  const resolvedTargetRoot = resolve(targetDir);

  let extracted = 0;
  for (const record of records) {
    const tabIdx = record.indexOf('\t');
    if (tabIdx <= 0) continue;
    const header = record.slice(0, tabIdx);
    const gitRel = record.slice(tabIdx + 1);
    const [mode, objectType] = header.split(' ');
    if (objectType !== 'blob' || !ALLOWED_BLOB_MODES.has(mode)) {
      continue;
    }
    if (!gitRel.toLowerCase().endsWith('.svg')) continue;

    let relFromRoot = gitRel;
    if (prefix) {
      if (gitRel === prefix || !gitRel.startsWith(`${prefix}/`)) {
        continue;
      }
      relFromRoot = gitRel.slice(prefix.length + 1);
    }

    const segments = validateSafeRelativeSegments(relFromRoot);
    if (!segments) continue;

    const dest = resolve(resolvedTargetRoot, ...segments);
    const containment = relative(resolvedTargetRoot, dest);
    if (
      !containment ||
      containment === '..' ||
      containment.startsWith(`..${posix.sep}`) ||
      containment.startsWith('..\\') ||
      isAbsolute(containment)
    ) {
      throw new Error(`Refusing to extract baseline SVG outside targetDir: "${gitRel}"`);
    }

    const bytes = execFile('git', ['show', '--end-of-options', `${commitSha}:${gitRel}`], {
      cwd,
      maxBuffer: 32 * 1024 * 1024,
    });
    await mkdir(dirname(dest), { recursive: true });
    await writeFile(dest, bytes);
    extracted += 1;
  }
  return extracted;
}

function resolveNpmCliScript() {
  const fromEnv = process.env.npm_execpath?.trim();
  if (fromEnv && /npm-cli\.js$/i.test(fromEnv) && existsSync(fromEnv)) {
    return fromEnv;
  }
  const nodeDir = dirname(process.execPath);
  const candidates = [
    join(nodeDir, 'node_modules', 'npm', 'bin', 'npm-cli.js'),
    join(nodeDir, '..', 'lib', 'node_modules', 'npm', 'bin', 'npm-cli.js'),
  ];
  for (const candidate of candidates) {
    if (existsSync(candidate)) return candidate;
  }
  return null;
}

/**
 * Resolves the Coral CLI script path, installing a pinned `@coral-viz/render`
 * with `--ignore-scripts` into a disposable temp directory when `localCli` is
 * omitted. Always removes the temp dir if installation fails.
 */
export async function resolveCoralCli({ cwd, localCli, coralVersion, execFile = execFileSync }) {
  if (localCli && localCli.trim()) {
    const resolved = resolve(cwd, localCli.trim());
    if (!existsSync(resolved)) {
      throw new Error(`CORAL_LOCAL_CLI does not exist: ${resolved}`);
    }
    return { cliPath: resolved, cleanupDir: null };
  }

  const version = validateCoralVersion(coralVersion);
  const tempInstallDir = await mkdtemp(join(tmpdir(), 'coral-action-cli-'));
  const installArgs = [
    'install',
    '--ignore-scripts',
    '--no-save',
    '--no-audit',
    '--no-fund',
    '--prefix',
    tempInstallDir,
    `@coral-viz/render@${version}`,
  ];

  try {
    const npmCliJs = resolveNpmCliScript();
    if (npmCliJs) {
      execFile(process.execPath, [npmCliJs, ...installArgs], {
        cwd: tempInstallDir,
        encoding: 'utf8',
      });
    } else {
      execFile('npm', installArgs, {
        cwd: tempInstallDir,
        encoding: 'utf8',
      });
    }
  } catch (error) {
    await rm(tempInstallDir, { recursive: true, force: true });
    throw error;
  }

  const cliPath = join(tempInstallDir, 'node_modules', '@coral-viz', 'render', 'dist', 'cli.js');
  if (!existsSync(cliPath)) {
    await rm(tempInstallDir, { recursive: true, force: true });
    throw new Error(`Installed @coral-viz/render@${version} did not provide dist/cli.js`);
  }
  return { cliPath, cleanupDir: tempInstallDir };
}

function formatActionSummaryMarkdown({ report, mode, counts, diffMarkdown }) {
  const lines = [
    STICKY_COMMENT_MARKER,
    '## Coral Diagram Publish Summary',
    '',
    `- **Status:** ${report.ok ? 'Passed' : 'Failed'} (${formatInlineCode(mode)})`,
    `- **Diagrams verified:** ${report.entries?.length ?? 0}`,
    `- **Changed vs base:** ${counts.changed}`,
    `- **Stale:** ${counts.stale} | **Missing:** ${counts.missing} | **Invalid:** ${counts.invalid} | **Orphaned:** ${counts.orphaned}`,
    '',
  ];

  if (Array.isArray(report.issues) && report.issues.length > 0) {
    lines.push('### Issues', '');
    for (const issue of report.issues) {
      const safeStatus = sanitizeInlineText(issue.status);
      const safePath = formatInlineCode(issue.path);
      const safeReason = sanitizeInlineText(issue.reason);
      lines.push(`- **${safeStatus}** ${safePath}: ${safeReason}`);
    }
    lines.push('');
    if (report.remedy) {
      lines.push('### Remedy', '', formatCodeFence('sh', report.remedy), '');
    }
  }

  if (diffMarkdown && diffMarkdown.trim()) {
    lines.push(diffMarkdown.replaceAll(STICKY_COMMENT_MARKER, '[coral-marker]').trim(), '');
  }

  return `${lines.join('\n').trimEnd()}\n`;
}

/**
 * Truncates PR comment bodies safely below GitHub's 65,536-char limit while
 * preserving the sticky marker and directing reviewers to `$GITHUB_STEP_SUMMARY`.
 */
export function truncatePrCommentBody(body, maxChars = MAX_PR_COMMENT_CHARS) {
  if (body.length <= maxChars) return body;
  const suffix =
    '\n\n---\n_Summary truncated to stay within GitHub PR comment size limits. ' +
    'Inspect the full diagram diff report in the workflow job summary (`$GITHUB_STEP_SUMMARY`)._\n';
  const keep = Math.max(0, maxChars - suffix.length);
  return `${body.slice(0, keep).trimEnd()}${suffix}`;
}

export async function writeGithubOutputs(outputFile, outputs) {
  if (!outputFile) return;
  const lines = [];
  for (const [key, value] of Object.entries(outputs)) {
    const str = String(value ?? '');
    if (/[\r\n]/.test(str)) {
      let delimiter = `CORAL_EOF_${randomBytes(16).toString('hex')}`;
      while (str.includes(delimiter)) {
        delimiter = `CORAL_EOF_${randomBytes(16).toString('hex')}`;
      }
      lines.push(`${key}<<${delimiter}\n${str}\n${delimiter}\n`);
    } else {
      lines.push(`${key}=${str}\n`);
    }
  }
  await appendFile(outputFile, lines.join(''), 'utf8');
}

export function parseNextLinkUrl(linkHeader, apiBase) {
  if (!linkHeader || typeof linkHeader !== 'string') return null;
  let expectedOrigin;
  try {
    const base = new URL(apiBase);
    if (base.origin === 'null') return null;
    expectedOrigin = base.origin;
  } catch {
    return null;
  }
  for (const part of linkHeader.split(',')) {
    const match = /<([^>]+)>\s*;\s*rel="next"/i.exec(part.trim());
    if (match) {
      try {
        const parsed = new URL(match[1]);
        if (parsed.origin !== expectedOrigin) return null;
        return parsed.href;
      } catch {
        return null;
      }
    }
  }
  return null;
}

function isOwnedStickyComment(comment) {
  if (!comment || typeof comment !== 'object') return false;
  if (!Number.isInteger(comment.id) || comment.id <= 0) return false;
  if (typeof comment.body !== 'string' || !comment.body.includes(STICKY_COMMENT_MARKER)) {
    return false;
  }
  const login = comment.user?.login;
  const appSlug = comment.performed_via_github_app?.slug;
  return login === 'github-actions[bot]' || appSlug === 'github-actions';
}

async function postOrUpdateStickyPrComment({
  env,
  body,
  fetchImpl,
  notices,
}) {
  const token = env.GITHUB_TOKEN?.trim();
  const repo = env.GITHUB_REPOSITORY?.trim();
  const eventPath = env.GITHUB_EVENT_PATH?.trim();

  if (!token || !repo || !eventPath || !existsSync(eventPath)) {
    notices.push(
      'Skipping PR comment because GITHUB_TOKEN, GITHUB_REPOSITORY, or pull request event payload is unavailable. See GITHUB_STEP_SUMMARY for the full diagram report.',
    );
    return 'skipped-unavailable';
  }

  let prNumber;
  try {
    const event = JSON.parse(await readFile(eventPath, 'utf8'));
    prNumber =
      event?.pull_request?.number ??
      (event?.issue?.pull_request ? event.issue.number : undefined);
  } catch {
    notices.push(
      'Skipping PR comment because GITHUB_EVENT_PATH could not be parsed. See GITHUB_STEP_SUMMARY for the full diagram report.',
    );
    return 'skipped-unavailable';
  }

  if (!Number.isInteger(prNumber) || prNumber <= 0) {
    notices.push(
      'Skipping PR comment because this event is not associated with a pull request. See GITHUB_STEP_SUMMARY for the full diagram report.',
    );
    return 'skipped-no-pr';
  }

  const apiBase = (env.GITHUB_API_URL || 'https://api.github.com').replace(/\/+$/, '');
  const headers = {
    Authorization: `Bearer ${token}`,
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
    'Content-Type': 'application/json',
    'User-Agent': 'coral-render-action',
  };

  try {
    let existing;
    let nextUrl = `${apiBase}/repos/${repo}/issues/${prNumber}/comments?per_page=100`;
    let page = 0;

    while (nextUrl && page < MAX_COMMENT_PAGES) {
      page += 1;
      const listRes = await fetchImpl(nextUrl, { method: 'GET', headers });
      if (listRes.status === 401 || listRes.status === 403 || listRes.status === 404) {
        notices.push(
          `Unable to post PR comment (HTTP ${listRes.status}, likely a read-only fork PR token). Reviewers can inspect the full diagram summary in the workflow job summary (GITHUB_STEP_SUMMARY).`,
        );
        return 'skipped-permission';
      }
      if (!listRes.ok) {
        notices.push(
          `Unable to list PR comments (HTTP ${listRes.status}). Reviewers can inspect the full diagram summary in GITHUB_STEP_SUMMARY.`,
        );
        return 'skipped-error';
      }

      const comments = await listRes.json();
      if (Array.isArray(comments)) {
        existing = comments.find(isOwnedStickyComment);
        if (existing) break;
      }
      const linkHeader = typeof listRes.headers?.get === 'function' ? listRes.headers.get('link') : null;
      nextUrl = parseNextLinkUrl(linkHeader, apiBase);
    }

    const targetUrl = existing
      ? `${apiBase}/repos/${repo}/issues/comments/${existing.id}`
      : `${apiBase}/repos/${repo}/issues/${prNumber}/comments`;
    const method = existing ? 'PATCH' : 'POST';
    const safeBody = truncatePrCommentBody(body);

    const writeRes = await fetchImpl(targetUrl, {
      method,
      headers,
      body: JSON.stringify({ body: safeBody }),
    });
    if (writeRes.status === 401 || writeRes.status === 403 || writeRes.status === 404) {
      notices.push(
        `Unable to write PR comment (HTTP ${writeRes.status}, likely a read-only fork PR token). Reviewers can inspect the full diagram summary in the workflow job summary (GITHUB_STEP_SUMMARY).`,
      );
      return 'skipped-permission';
    }
    if (!writeRes.ok) {
      notices.push(
        `Unable to write PR comment (HTTP ${writeRes.status}). Reviewers can inspect the full diagram summary in GITHUB_STEP_SUMMARY.`,
      );
      return 'skipped-error';
    }
    return existing ? 'updated' : 'created';
  } catch (error) {
    notices.push(
      `Skipping PR comment due to network/API error (${error instanceof Error ? error.message : String(error)}). See GITHUB_STEP_SUMMARY for the full diagram report.`,
    );
    return 'skipped-error';
  }
}

function rejectLeadingFlagValue(name, value) {
  if (value.startsWith('-')) {
    throw new Error(`Invalid ${name} value "${value}": option values must not start with "-".`);
  }
}

/**
 * Executes the Coral Render Action cleanly with injectable dependencies for
 * deterministic integration testing.
 */
export async function runCoralAction(env = process.env, deps = {}) {
  const cwd = resolve(env.CORAL_CWD || process.cwd());
  const paths = parsePathsInput(env.CORAL_PATHS);
  const outDir = env.CORAL_OUT_DIR?.trim() || '';
  const format = env.CORAL_FORMAT?.trim() || 'svg';
  const style = env.CORAL_STYLE?.trim() || 'anemone';
  const theme = env.CORAL_THEME?.trim() || 'light';
  rejectLeadingFlagValue('CORAL_FORMAT', format);
  rejectLeadingFlagValue('CORAL_STYLE', style);
  rejectLeadingFlagValue('CORAL_THEME', theme);

  const strict = parseBool(env.CORAL_STRICT);
  const mode = (env.CORAL_MODE?.trim() || 'check').toLowerCase();
  if (mode !== 'check' && mode !== 'publish') {
    throw new Error(`Invalid CORAL_MODE "${mode}". Expected "check" or "publish".`);
  }
  const manifest = env.CORAL_MANIFEST?.trim() || '';
  const baseRef = env.CORAL_BASE_REF?.trim() || '';
  const diffOutDirInput = env.CORAL_DIFF_OUT_DIR?.trim() || '';
  const commentEnabled = parseBool(env.CORAL_COMMENT);
  const fetchImpl = deps.fetch ?? globalThis.fetch;
  const execFile = deps.execFileSync ?? execFileSync;

  const notices = [];
  const tempDirs = [];

  try {
    const { cliPath, cleanupDir } = await resolveCoralCli({
      cwd,
      localCli: env.CORAL_LOCAL_CLI,
      coralVersion: env.CORAL_VERSION,
      execFile,
    });
    if (cleanupDir) tempDirs.push(cleanupDir);

    let diffBaseDir = '';
    let diffOutDir = '';
    let diffSummaryFile = '';

    if (baseRef) {
      const workTemp = await mkdtemp(join(tmpdir(), 'coral-action-diff-'));
      tempDirs.push(workTemp);
      diffBaseDir = join(workTemp, 'base');
      await mkdir(diffBaseDir, { recursive: true });
      await extractBaseRefSvgs({
        cwd,
        baseRef,
        targetDir: diffBaseDir,
        paths,
        outDir,
        execFile,
      });
      diffSummaryFile = join(workTemp, 'diff-summary.md');
      if (diffOutDirInput) {
        diffOutDir = resolve(cwd, diffOutDirInput);
      }
    }

    // Place every option flag (using --flag=value) before `--` so positional paths cannot inject flags.
    const cliArgs = [
      cliPath,
      'publish',
      `--format=${format}`,
      `--style=${style}`,
      `--theme=${theme}`,
      '--json',
    ];
    if (outDir) cliArgs.push(`--out-dir=${outDir}`);
    if (strict) cliArgs.push('--strict');
    if (mode === 'check') {
      cliArgs.push('--check', '--prune-check');
    }
    if (manifest) cliArgs.push(`--manifest=${manifest}`);
    if (diffBaseDir) {
      cliArgs.push(`--diff-base=${diffBaseDir}`, `--summary-out=${diffSummaryFile}`);
      if (diffOutDir) cliArgs.push(`--diff-out-dir=${diffOutDir}`);
    }
    cliArgs.push('--', ...paths);

    let exitCode = 0;
    let stdout = '';
    let stderr = '';
    try {
      stdout = execFile(process.execPath, cliArgs, {
        cwd,
        encoding: 'utf8',
        maxBuffer: 32 * 1024 * 1024,
      });
    } catch (error) {
      exitCode = typeof error?.status === 'number' ? error.status : 1;
      stdout = typeof error?.stdout === 'string' ? error.stdout : '';
      stderr = typeof error?.stderr === 'string' ? error.stderr : String(error?.message ?? error);
    }

    let report;
    try {
      const parsed = JSON.parse(stdout);
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        throw new Error('coral publish returned non-object JSON payload');
      }
      report = parsed;
    } catch {
      report = {
        ok: false,
        mode,
        entries: [],
        issues: [
          {
            status: 'invalid',
            path: paths[0] ?? '.',
            reason: stderr.trim() || `coral publish exited with code ${exitCode}`,
          },
        ],
      };
      if (exitCode === 0) exitCode = 1;
    }

    let diffMarkdown = '';
    if (diffSummaryFile && existsSync(diffSummaryFile)) {
      diffMarkdown = await readFile(diffSummaryFile, 'utf8');
    }

    const issues = Array.isArray(report.issues) ? report.issues : [];
    const diffs = report.diffs && typeof report.diffs === 'object' ? report.diffs : undefined;
    const counts = {
      changed:
        (diffs?.changed?.length ?? 0) +
        (diffs?.frameShiftOnly?.length ?? 0) +
        (diffs?.added?.length ?? 0) +
        (diffs?.removed?.length ?? 0),
      stale: issues.filter((i) => i.status === 'stale').length,
      missing: issues.filter((i) => i.status === 'missing').length,
      invalid: issues.filter((i) => i.status === 'invalid').length,
      orphaned: issues.filter((i) => i.status === 'orphaned').length,
    };

    const status = report.ok === true && exitCode === 0 ? 'ok' : 'failed';
    const summaryMarkdown = formatActionSummaryMarkdown({
      report,
      mode,
      counts,
      diffMarkdown,
    });

    const summaryPath = env.GITHUB_STEP_SUMMARY?.trim() || '';
    if (summaryPath) {
      await mkdir(dirname(summaryPath), { recursive: true });
      await appendFile(summaryPath, summaryMarkdown, 'utf8');
    }

    let commentStatus = 'disabled';
    if (commentEnabled) {
      commentStatus = await postOrUpdateStickyPrComment({
        env,
        body: summaryMarkdown,
        fetchImpl,
        notices,
      });
    }

    const outputs = {
      status,
      'changed-count': String(counts.changed),
      'stale-count': String(counts.stale),
      'missing-count': String(counts.missing),
      'invalid-count': String(counts.invalid),
      'orphaned-count': String(counts.orphaned),
      'summary-path': summaryPath,
      'diff-dir': baseRef ? diffOutDir : '',
    };

    if (env.GITHUB_OUTPUT?.trim()) {
      await writeGithubOutputs(env.GITHUB_OUTPUT.trim(), outputs);
    }

    return {
      exitCode: status === 'ok' ? 0 : 1,
      status,
      report,
      outputs,
      summaryMarkdown,
      commentStatus,
      notices,
    };
  } finally {
    for (const dir of tempDirs) {
      await rm(dir, { recursive: true, force: true });
    }
  }
}

async function main() {
  const result = await runCoralAction(process.env);
  for (const notice of result.notices) {
    process.stdout.write(`::notice::${escapeWorkflowCommandData(notice)}\n`);
  }
  if (result.exitCode !== 0) {
    process.stderr.write(result.summaryMarkdown);
  }
  process.exitCode = result.exitCode;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  await main();
}
