import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { chmodSync, lstatSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

export const MCP_PUBLISHER_VERSION = 'v1.8.41';
export const MCP_PUBLISHER_URL =
  `https://github.com/modelcontextprotocol/registry/releases/download/${MCP_PUBLISHER_VERSION}/mcp-publisher_linux_amd64.tar.gz`;
export const MCP_PUBLISHER_TARBALL_SHA256 =
  '19c312e8ca959461cdcd66dd64439a0cbfba0ba0ad546faf9ab2b69d66955821';
export const MCP_PUBLISHER_BINARY_SHA256 =
  '1baf73e16ad551d126967dbc4d87b7ea68f1a91df3dfcc5b91e58732a8ac2eef';
export const MCP_SERVER_NAME = 'io.github.coreyt/coral';
export const MCP_NPM_PACKAGE = '@coral-viz/mcp-server';
export const MCP_REGISTRY_BASE_URL = 'https://registry.modelcontextprotocol.io';
export const NPM_REGISTRY_URL = 'https://registry.npmjs.org';
export const TRUSTED_MCP_WORKFLOW_REF =
  'coreyt/coral/.github/workflows/mcp-registry.yml@refs/heads/main';

const SEMVER_RE = /^\d+\.\d+\.\d+$/;
const COMMIT_RE = /^[0-9a-f]{40}$/;
const FETCH_TIMEOUT_MS = 30_000;

export function sha256Hex(buffer) {
  return createHash('sha256').update(buffer).digest('hex');
}

export function validateReleaseInputs({ version, commit }) {
  if (!SEMVER_RE.test(String(version ?? ''))) {
    throw new Error(`Invalid RELEASE_VERSION: ${version ?? '(empty)'}`);
  }
  if (!COMMIT_RE.test(String(commit ?? ''))) {
    throw new Error(`Invalid RELEASE_COMMIT: ${commit ?? '(empty)'}`);
  }
}

export function validateTrustedPublishContext(env = process.env, expectedCommit = env.RELEASE_COMMIT) {
  if (env.GITHUB_ACTIONS !== 'true') {
    throw new Error('Untrusted MCP registry publish context: GITHUB_ACTIONS must be true');
  }
  if (env.GITHUB_REPOSITORY !== 'coreyt/coral') {
    throw new Error(`Untrusted MCP registry publish context: repository ${env.GITHUB_REPOSITORY}`);
  }
  if (env.GITHUB_REF !== 'refs/heads/main') {
    throw new Error(`Untrusted MCP registry publish context: ref ${env.GITHUB_REF}`);
  }
  if (env.GITHUB_EVENT_NAME !== 'workflow_dispatch') {
    throw new Error(`Untrusted MCP registry publish context: event ${env.GITHUB_EVENT_NAME}`);
  }
  if (env.GITHUB_WORKFLOW_REF !== TRUSTED_MCP_WORKFLOW_REF) {
    throw new Error(`Untrusted MCP registry publish context: workflow ${env.GITHUB_WORKFLOW_REF}`);
  }
  if (!COMMIT_RE.test(String(env.GITHUB_SHA ?? ''))) {
    throw new Error(`Untrusted MCP registry publish context: GITHUB_SHA ${env.GITHUB_SHA ?? '(empty)'}`);
  }
  if (expectedCommit !== undefined && env.GITHUB_SHA !== expectedCommit) {
    throw new Error(
      `Untrusted MCP registry publish context: GITHUB_SHA ${env.GITHUB_SHA} does not match commit ${expectedCommit}`,
    );
  }
}

export function verifyServerManifest({ root = '.', version }) {
  const pkg = JSON.parse(readFileSync(resolve(root, 'packages/mcp-server/package.json'), 'utf8'));
  const server = JSON.parse(readFileSync(resolve(root, 'packages/mcp-server/server.json'), 'utf8'));
  if (pkg.name !== MCP_NPM_PACKAGE) {
    throw new Error(`Expected package.json name ${MCP_NPM_PACKAGE}, got ${pkg.name}`);
  }
  if (pkg.version !== version) {
    throw new Error(`Expected package.json version ${version}, got ${pkg.version}`);
  }
  if (pkg.mcpName !== MCP_SERVER_NAME) {
    throw new Error(`Expected package.json mcpName ${MCP_SERVER_NAME}, got ${pkg.mcpName}`);
  }
  if (server.name !== MCP_SERVER_NAME) {
    throw new Error(`Expected server.json name ${MCP_SERVER_NAME}, got ${server.name}`);
  }
  if (server.version !== version) {
    throw new Error(`Expected server.json version ${version}, got ${server.version}`);
  }
  const npmEntry = server.packages?.[0];
  if (
    npmEntry?.registryType !== 'npm' ||
    npmEntry?.identifier !== MCP_NPM_PACKAGE ||
    npmEntry?.version !== version
  ) {
    throw new Error(`server.json packages[0] does not match ${MCP_NPM_PACKAGE}@${version}`);
  }
  return { pkg, server };
}

export function verifyGitIdentity({ commit, env = process.env, exec = execFileSync }) {
  if (env.GITHUB_ACTIONS === 'true' || env.GITHUB_SHA !== undefined) {
    if (env.GITHUB_SHA !== commit) {
      throw new Error(
        `GITHUB_SHA ${env.GITHUB_SHA ?? '(empty)'} does not match requested commit ${commit}`,
      );
    }
  }
  const head = exec('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim();
  if (head !== commit) {
    throw new Error(`Checked-out HEAD ${head} does not match requested commit ${commit}`);
  }
  const dirty = exec('git', ['status', '--porcelain'], { encoding: 'utf8' }).trim();
  if (dirty.length > 0) {
    throw new Error('Working tree must be clean before MCP Registry publication');
  }
}

export function verifyLiveNpmPackage({ version, exec = execFileSync }) {
  const observed = exec(
    'npm',
    ['view', `--registry=${NPM_REGISTRY_URL}`, `${MCP_NPM_PACKAGE}@${version}`, 'version'],
    { encoding: 'utf8' },
  ).trim();
  if (observed !== version) {
    throw new Error(`Live npm ${MCP_NPM_PACKAGE}@${version} returned version ${observed || '(empty)'}`);
  }
}

export async function verifyLiveRegistryReadback({
  version,
  fetchImpl = fetch,
  maxAttempts = 6,
  delayMs = 5000,
}) {
  const url = `${MCP_REGISTRY_BASE_URL}/v0.1/servers/${encodeURIComponent(MCP_SERVER_NAME)}/versions/${encodeURIComponent(version)}`;
  let lastError;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      const response = await fetchImpl(url, {
        headers: { accept: 'application/json' },
        signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
      });
      if (response.ok) {
        const body = await response.json();
        const server = body?.server ?? body;
        const npmPkg = server?.packages?.[0];
        if (
          server?.name === MCP_SERVER_NAME &&
          server?.version === version &&
          npmPkg?.registryType === 'npm' &&
          npmPkg?.identifier === MCP_NPM_PACKAGE &&
          npmPkg?.version === version
        ) {
          return server;
        }
        lastError = new Error(`Registry payload did not match ${MCP_SERVER_NAME}@${version} (${MCP_NPM_PACKAGE}@${version})`);
      } else {
        lastError = new Error(`Registry readback HTTP ${response.status} from ${url}`);
      }
    } catch (error) {
      lastError = error;
    }
    if (attempt < maxAttempts && delayMs > 0) {
      await new Promise((done) => setTimeout(done, delayMs));
    }
  }
  throw lastError ?? new Error(`Failed to verify ${MCP_SERVER_NAME}@${version} on MCP Registry`);
}

export async function downloadVerifiedPublisher({
  fetchImpl = fetch,
  exec = execFileSync,
  tmpDir = mkdtempSync(join(tmpdir(), 'coral-mcp-publisher-')),
}) {
  try {
    const response = await fetchImpl(MCP_PUBLISHER_URL, {
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    });
    if (!response.ok) {
      throw new Error(`Failed to download mcp-publisher ${MCP_PUBLISHER_VERSION}: HTTP ${response.status}`);
    }
    const tarballBytes = Buffer.from(await response.arrayBuffer());
    const tarballDigest = sha256Hex(tarballBytes);
    if (tarballDigest !== MCP_PUBLISHER_TARBALL_SHA256) {
      throw new Error(
        `mcp-publisher tarball SHA-256 mismatch: expected ${MCP_PUBLISHER_TARBALL_SHA256}, got ${tarballDigest}`,
      );
    }
    const tarballPath = join(tmpDir, 'mcp-publisher.tar.gz');
    writeFileSync(tarballPath, tarballBytes);
    exec(
      'tar',
      ['-xzf', tarballPath, '--no-same-owner', '--no-same-permissions', '-C', tmpDir, 'mcp-publisher'],
      { stdio: 'inherit' },
    );
    const binaryPath = join(tmpDir, 'mcp-publisher');
    const binaryStat = lstatSync(binaryPath);
    if (binaryStat.isSymbolicLink() || !binaryStat.isFile()) {
      throw new Error('Extracted mcp-publisher must be a regular file, not a symlink or directory');
    }
    const binaryDigest = sha256Hex(readFileSync(binaryPath));
    if (binaryDigest !== MCP_PUBLISHER_BINARY_SHA256) {
      throw new Error(
        `mcp-publisher binary SHA-256 mismatch: expected ${MCP_PUBLISHER_BINARY_SHA256}, got ${binaryDigest}`,
      );
    }
    chmodSync(binaryPath, 0o755);
    return { tmpDir, binaryPath };
  } catch (error) {
    rmSync(tmpDir, { recursive: true, force: true });
    throw error;
  }
}

export async function runMode(mode, env = process.env) {
  const version = env.RELEASE_VERSION;
  const commit = env.RELEASE_COMMIT;
  validateReleaseInputs({ version, commit });
  verifyGitIdentity({ commit, env });
  verifyServerManifest({ version });
  verifyLiveNpmPackage({ version });

  if (mode === 'verify') {
    console.log(`Verified ${MCP_SERVER_NAME}@${version} (npm ${MCP_NPM_PACKAGE}@${version}, commit ${commit}).`);
    return;
  }
  if (mode !== 'publish') {
    throw new Error(`Expected verify or publish mode, got ${mode ?? '(empty)'}`);
  }

  validateTrustedPublishContext(env, commit);
  const { tmpDir, binaryPath } = await downloadVerifiedPublisher({});
  const serverDir = resolve('packages/mcp-server');
  try {
    execFileSync(binaryPath, ['login', 'github-oidc'], { cwd: serverDir, stdio: 'inherit' });
    execFileSync(binaryPath, ['publish'], { cwd: serverDir, stdio: 'inherit' });
  } finally {
    rmSync(tmpDir, { recursive: true, force: true });
  }
  await verifyLiveRegistryReadback({ version });
  console.log(`Published and verified ${MCP_SERVER_NAME}@${version} on ${MCP_REGISTRY_BASE_URL}.`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await runMode(process.argv[2]);
}
