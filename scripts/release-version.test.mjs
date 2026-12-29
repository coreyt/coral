import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { parse as parseYaml } from 'yaml';

import { validateCoralVersion } from '../action/runner.mjs';
import { consumerCaseApplies, versionAtLeast } from './api-compat-lib.mjs';
import { requiresPackedPackage028Validation } from './candidate-artifacts.mjs';

const RELEASE = '0.2.24';
const NEXT_MINOR_OR_PATCH = '0.2.25';
const manifests = [
  'package.json',
  'packages/language/package.json',
  'packages/render/package.json',
  'packages/browser/package.json',
  'packages/viz/package.json',
  'packages/diagram-editor/package.json',
  'packages/mcp-server/package.json',
  'packages/tree-sitter-coral/package.json',
];
const internalPackages = new Set([
  '@coral-viz/language', '@coral-viz/render', '@coral-viz/browser', '@coral-viz/viz',
  '@coral-viz/diagram-editor', '@coral-viz/mcp-server', 'tree-sitter-coral',
]);
const guardedLockfilePins = new Set(['@types/node', '@graph-ir/core', 'libavoided-js']);
const tsWorkspaces = [
  'packages/language',
  'packages/render',
  'packages/viz',
  'packages/diagram-editor',
  'packages/mcp-server',
];
const exactSemver = /^\d+\.\d+\.\d+$/;

function resolveNearestLockedVersion(lock, workspaceKey, pkgName) {
  const candidates = workspaceKey
    ? [`${workspaceKey}/node_modules/${pkgName}`, `node_modules/${pkgName}`]
    : [`node_modules/${pkgName}`];
  for (const key of candidates) {
    const entry = lock.packages?.[key];
    if (!entry) continue;
    if (entry.version) return entry.version;
    if (entry.link && entry.resolved && lock.packages?.[entry.resolved]?.version) {
      return lock.packages[entry.resolved].version;
    }
  }
  return undefined;
}

function escapeRegExp(value) {
  return value.replaceAll(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function extractConsumerCaseGate(block) {
  const versionsMatch = /artifactVersions:\s*\[([^\]]*)\]/.exec(block);
  const minMatch = /minArtifactVersion:\s*'([^']+)'/.exec(block);
  return {
    artifactVersions: versionsMatch
      ? [...versionsMatch[1].matchAll(/'([^']+)'/g)].map(([, version]) => version)
      : undefined,
    minArtifactVersion: minMatch ? minMatch[1] : undefined,
  };
}

test('the complete workspace is an atomic 0.2.24 release candidate', async () => {
  for (const path of manifests) {
    const manifest = JSON.parse(await readFile(path, 'utf8'));
    assert.equal(manifest.version, RELEASE, `${path} version`);
    for (const field of ['dependencies', 'devDependencies', 'optionalDependencies', 'peerDependencies']) {
      for (const [name, range] of Object.entries(manifest[field] ?? {})) {
        if (internalPackages.has(name)) assert.equal(range, RELEASE, `${path} ${field}.${name}`);
      }
    }
  }
  const releasePattern = escapeRegExp(RELEASE);
  const server = await readFile('packages/mcp-server/src/server.ts', 'utf8');
  assert.match(server, new RegExp(`version:\\s*["']${releasePattern}["']`));
  const mcpManifest = JSON.parse(await readFile('packages/mcp-server/package.json', 'utf8'));
  assert.equal(mcpManifest.mcpName, 'io.github.coreyt/coral', 'mcp-server mcpName');
  assert.ok(mcpManifest.files?.includes('server.json'), 'mcp-server files must include server.json');
  const mcpRegistry = JSON.parse(await readFile('packages/mcp-server/server.json', 'utf8'));
  assert.equal(
    mcpRegistry.$schema,
    'https://static.modelcontextprotocol.io/schemas/2025-12-11/server.schema.json',
    'mcp-server server.json $schema',
  );
  assert.equal(mcpRegistry.name, 'io.github.coreyt/coral', 'mcp-server server.json name');
  assert.ok(
    typeof mcpRegistry.description === 'string' && mcpRegistry.description.length > 0 && mcpRegistry.description.length <= 100,
    'mcp-server server.json description length',
  );
  assert.equal(mcpRegistry.version, RELEASE, 'mcp-server server.json version');
  assert.deepEqual(
    {
      registryType: mcpRegistry.packages?.[0]?.registryType,
      identifier: mcpRegistry.packages?.[0]?.identifier,
      version: mcpRegistry.packages?.[0]?.version,
      transport: mcpRegistry.packages?.[0]?.transport,
    },
    {
      registryType: 'npm',
      identifier: '@coral-viz/mcp-server',
      version: RELEASE,
      transport: { type: 'stdio' },
    },
    'mcp-server server.json packages[0]',
  );
  const browser = await readFile('packages/browser/src/version.ts', 'utf8');
  assert.match(browser, new RegExp(`version\\s*=\\s*["']${releasePattern}["']`));
  const cliMain = await readFile('packages/render/src/cliMain.ts', 'utf8');
  assert.match(cliMain, new RegExp(`CLI_VERSION\\s*=\\s*["']${releasePattern}["']`));
  const actionYml = parseYaml(await readFile('action.yml', 'utf8'));
  assert.equal(
    actionYml?.inputs?.['coral-version']?.default,
    RELEASE,
    'action.yml inputs.coral-version.default',
  );
  const examplePublishManifest = JSON.parse(
    await readFile('examples/repo-publishing/diagrams/coral-manifest.json', 'utf8'),
  );
  assert.equal(
    examplePublishManifest.coralVersion,
    RELEASE,
    'examples/repo-publishing/diagrams/coral-manifest.json coralVersion',
  );
  const examplePublishReadme = await readFile('examples/repo-publishing/README.md', 'utf8');
  const readmePins = [...examplePublishReadme.matchAll(/@coral-viz\/render@(\d+\.\d+\.\d+)/g)].map((m) => m[1]);
  assert.equal(readmePins.length, 2, 'examples/repo-publishing/README.md render pins');
  for (const pin of readmePins) {
    assert.equal(pin, RELEASE, 'examples/repo-publishing/README.md @coral-viz/render version');
  }
  const examplePublishWorkflow = parseYaml(
    await readFile('examples/repo-publishing/workflows/coral-diagrams.yml', 'utf8'),
  );
  const publishStep = examplePublishWorkflow?.jobs?.['check-diagrams']?.steps?.[1];
  assert.equal(publishStep?.uses, `coreyt/coral@v${RELEASE}`, 'examples/repo-publishing workflow action ref');
  assert.equal(publishStep?.with?.['coral-version'], RELEASE, 'examples/repo-publishing workflow coral-version');
  assert.equal(
    validateCoralVersion(undefined),
    RELEASE,
    'action/runner.mjs validateCoralVersion(undefined) default',
  );
  const guidance = await readFile('packages/diagram-editor/src/guidanceContent.ts', 'utf8');
  assert.match(guidance, new RegExp(`EXPECTED_RELEASE_VERSION\\s*=\\s*["']${releasePattern}["']`));
  const editorController = await readFile(
    'packages/diagram-editor/src/useEditorController.ts', 'utf8',
  );
  assert.match(editorController, new RegExp(`coral-welcome-seen:${releasePattern}`));
  const exampleCatalogModule = await readFile('packages/diagram-editor/src/exampleCatalog.mjs', 'utf8');
  assert.match(exampleCatalogModule, new RegExp(`runtimeVersion:\\s*["']${releasePattern}["']`));
  const exampleCatalogJson = JSON.parse(
    await readFile('packages/diagram-editor/src/example-sources/catalog.json', 'utf8'),
  );
  assert.equal(exampleCatalogJson.runtimeVersion, RELEASE, 'example catalog.json runtimeVersion');

  const pagesRestore = await readFile('scripts/pages-restore.mjs', 'utf8');
  assert.match(
    pagesRestore,
    new RegExp(`supportedRestoreVersions\\s*=\\s*new Set\\(\\[[^\\]]*'${releasePattern}'`),
    'pages-restore.mjs supportedRestoreVersions must include active RELEASE',
  );

  assert.equal(requiresPackedPackage028Validation(RELEASE), true, `candidate-artifacts must validate ${RELEASE}`);
  assert.equal(requiresPackedPackage028Validation(NEXT_MINOR_OR_PATCH), true, 'candidate-artifacts must validate 0.2.21+');
  assert.equal(requiresPackedPackage028Validation('0.2.6'), false, 'candidate-artifacts must preserve pre-0.2.8 gate');

  const installedRenderer = await readFile('scripts/installed-renderer-runtime.mjs', 'utf8');
  assert.doesNotMatch(installedRenderer, /mcpManifest\.version\s*===\s*['"]0\.2\.17['"]/);
  assert.match(installedRenderer, /versionAtLeast0217\(mcpManifest\.version\)/);

  const lock = JSON.parse(await readFile('package-lock.json', 'utf8'));
  assert.equal(lock.version, RELEASE, 'package-lock root version');
  for (const path of manifests) {
    const key = path === 'package.json' ? '' : path.replace('/package.json', '');
    const locked = lock.packages[key];
    assert.equal(locked?.version, RELEASE, `package-lock ${key || 'root'} version`);
    for (const field of ['dependencies', 'devDependencies', 'optionalDependencies', 'peerDependencies']) {
      for (const [name, range] of Object.entries(locked[field] ?? {})) {
        if (internalPackages.has(name)) assert.equal(range, RELEASE, `package-lock ${key || 'root'} ${field}.${name}`);
      }
    }
  }
});

// P7-02: resolve workspace exact pins offline via nearest-ancestor lookup
// (packages/<ws>/node_modules/<pkg> before hoisted node_modules/<pkg>).
test('workspace exact pins resolve in package-lock.json via nearest-ancestor lookup (P7-02)', async () => {
  const lock = JSON.parse(await readFile('package-lock.json', 'utf8'));
  for (const path of manifests) {
    const workspaceKey = path === 'package.json' ? '' : path.replace('/package.json', '');
    const manifest = JSON.parse(await readFile(path, 'utf8'));
    for (const field of ['dependencies', 'devDependencies', 'optionalDependencies']) {
      for (const [name, declared] of Object.entries(manifest[field] ?? {})) {
        if (!guardedLockfilePins.has(name) && !internalPackages.has(name)) continue;
        assert.match(declared, exactSemver, `${path} ${field}.${name} must be an exact semver pin`);
        const resolved = resolveNearestLockedVersion(lock, workspaceKey, name);
        assert.equal(
          resolved,
          declared,
          `package-lock nearest-ancestor resolution for ${workspaceKey || 'root'} -> ${name} (${resolved}) must equal ${declared}`,
        );
      }
    }
  }
  for (const ws of tsWorkspaces) {
    const manifest = JSON.parse(await readFile(`${ws}/package.json`, 'utf8'));
    const declaredTypesNode = manifest.devDependencies?.['@types/node'];
    assert.ok(declaredTypesNode, `${ws} must declare @types/node`);
    assert.equal(
      resolveNearestLockedVersion(lock, ws, '@types/node'),
      declaredTypesNode,
      `${ws} @types/node must resolve via nearest-ancestor lockfile entry`,
    );
  }
});

// HIGH-2: root and standalone website must stay on the exact same Playwright version.
test('root and website/package.json pin the exact same @playwright/test version (HIGH-2)', async () => {
  const rootManifest = JSON.parse(await readFile('package.json', 'utf8'));
  const websiteManifest = JSON.parse(await readFile('website/package.json', 'utf8'));
  const rootPlaywright = rootManifest.devDependencies?.['@playwright/test'];
  const websitePlaywright = websiteManifest.devDependencies?.['@playwright/test'];
  assert.match(String(rootPlaywright ?? ''), exactSemver, 'root @playwright/test must be an exact pin');
  assert.match(String(websitePlaywright ?? ''), exactSemver, 'website @playwright/test must be an exact pin');
  assert.equal(websitePlaywright, rootPlaywright, 'website @playwright/test must match root');
});

// A consumer case gated to the previous release silently disappears from the
// candidate run. Every case introduced for 0.2.5+ must apply to the active
// candidate and 0.2.21+ via 0.2.17+ / minArtifactVersion predicates.
test('current-API consumer cases apply to the active release and 0.2.21+ via minArtifactVersion', async () => {
  const smoke = await readFile('scripts/consumer-smoke.mjs', 'utf8');
  const gatedBlocks = [...smoke.matchAll(/artifactVersions:\s*\[[^\]]*\][\s\S]{0,120}?minArtifactVersion:\s*'[^']+'/g)]
    .map((match) => match[0]);
  assert.ok(gatedBlocks.length >= 4, 'expected version-gated consumer cases with minArtifactVersion');
  for (const block of gatedBlocks) {
    const gate = extractConsumerCaseGate(block);
    assert.equal(gate.minArtifactVersion, '0.2.17', `expected minArtifactVersion 0.2.17 in ${block}`);
    for (const version of [RELEASE, NEXT_MINOR_OR_PATCH]) {
      assert.equal(
        consumerCaseApplies(gate, { artifactVersion: version, browserPublished: true, coreVersion: '0.2.5' }),
        true,
        `gate ${JSON.stringify(gate)} skips ${version}`,
      );
    }
  }
  for (const name of ['viz', 'viz-graphir-migration', 'library-docs-render', 'installed-renderer']) {
    const index = smoke.indexOf(`name: '${name}',`);
    assert.ok(index >= 0, name);
    const gate = extractConsumerCaseGate(smoke.slice(index, index + 240));
    assert.equal(gate.minArtifactVersion, '0.2.17', `${name} must use minArtifactVersion 0.2.17`);
    for (const version of [RELEASE, NEXT_MINOR_OR_PATCH]) {
      assert.equal(
        consumerCaseApplies(gate, { artifactVersion: version, browserPublished: true, coreVersion: '0.2.5' }),
        true,
        `${name} must apply to ${version}`,
      );
    }
  }
  const renderCase = smoke.slice(smoke.indexOf("name: 'render',"), smoke.indexOf("name: 'render',") + 115);
  assert.match(renderCase, /install: \['@coral-viz\/render', '@coral-viz\/language'\]/,
    'render consumer must install the candidate language dependency');
});

// Every packed Coral dependency of an installed package must come from the
// candidate artifact set; otherwise npm resolves an unpublished version from
// the registry (ETARGET) or silently substitutes a published one.
test('consumer cases install every internal Coral dependency from the candidate set', async () => {
  const smoke = await readFile('scripts/consumer-smoke.mjs', 'utf8');
  const dependencies = {};
  for (const name of ['language', 'render', 'browser', 'viz', 'mcp-server']) {
    const manifest = JSON.parse(await readFile(`packages/${name}/package.json`, 'utf8'));
    dependencies[manifest.name] = Object.keys(manifest.dependencies ?? {}).filter(dep => dep.startsWith('@coral-viz/'));
  }
  const gated = [...smoke.matchAll(/minArtifactVersion:\s*'([^']+)'[\s\S]*?install:\s*\[([^\]]*)\]/g)]
    .map((match) => [match[1], match[2]]);
  assert.ok(gated.length >= 6, 'expected all current 0.2.17+ consumer cases');
  for (const [minVersion, block] of gated) {
    assert.equal(versionAtLeast(RELEASE, minVersion), true, `${RELEASE} must satisfy ${minVersion}`);
    const installed = [...block.matchAll(/'([^']+)'/g)].map(([, name]) => name);
    for (const name of installed) {
      for (const dependency of dependencies[name] ?? []) {
        assert.ok(installed.includes(dependency), `${installed.join(', ')} omits ${dependency}`);
      }
    }
  }
});

// Package identity changes must not select historical source or skip current
// installed consumers. Source028 remains an independent source edition.
test('0.2.17+ consumers retain source028 readers, writers and semantic assertions', async () => {
  const smoke = await readFile('scripts/consumer-smoke.mjs', 'utf8');
  assert.doesNotMatch(smoke, /expectedArtifactVersion\s*===\s*'0\.2\.8'/);
  assert.doesNotMatch(smoke, /expectedArtifactVersion\s*===\s*'0\.2\.17'/);
  assert.match(smoke, /const isAtLeast0217 = versionAtLeast\(expectedArtifactVersion, '0\.2\.17'\);/);
  assert.match(
    smoke,
    /const source028 = \['0\.2\.8', '0\.2\.9', '0\.2\.11', '0\.2\.12', '0\.2\.14', '0\.2\.15'\]\.includes\(expectedArtifactVersion\) \|\| isAtLeast0217;/,
  );
  assert.match(smoke, /HEADER_MANIFEST_028\['0\.2\.8'\]/);
  assert.match(smoke, /currentVersion: '0\.2\.8'/);
});
