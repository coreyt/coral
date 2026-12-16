import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { npmCommand } from './npm-command.mjs';

const repositoryRoot = resolve(fileURLToPath(new URL('..', import.meta.url)));
const defaultWebsiteDir = join(repositoryRoot, 'website');

function readJson(path) {
  try {
    return JSON.parse(readFileSync(path, 'utf8'));
  } catch {
    return null;
  }
}

export function isWebsiteLockfileInstalled(websiteDir = defaultWebsiteDir) {
  const lockPath = join(websiteDir, 'package-lock.json');
  const installedPath = join(websiteDir, 'node_modules', '.package-lock.json');
  if (!existsSync(lockPath) || !existsSync(installedPath)) return false;
  const lock = readJson(lockPath);
  const installed = readJson(installedPath);
  if (!lock || !installed) return false;
  if (lock.lockfileVersion !== installed.lockfileVersion
      || lock.name !== installed.name
      || lock.version !== installed.version) {
    return false;
  }
  const lockPackages = lock.packages ?? {};
  const installedPackages = installed.packages ?? {};
  const installedEntries = Object.entries(installedPackages);
  if (installedEntries.length === 0) return false;
  for (const [key, entry] of installedEntries) {
    const locked = lockPackages[key];
    if (!locked || locked.version !== entry?.version || locked.integrity !== entry?.integrity) {
      return false;
    }
  }
  for (const [key, locked] of Object.entries(lockPackages)) {
    if (!key.startsWith('node_modules/') || locked?.optional) continue;
    const entry = installedPackages[key];
    if (!entry || entry.version !== locked.version || entry.integrity !== locked.integrity) {
      return false;
    }
  }
  return true;
}

function runNpm(args, cwd) {
  const { command, args: commandArgs } = npmCommand(args);
  const result = spawnSync(command, commandArgs, { cwd, stdio: 'inherit' });
  if (result.error) throw result.error;
  if (result.status !== 0) {
    throw new Error(`npm ${args.join(' ')} failed in ${cwd} with exit code ${result.status}`);
  }
}

function resolveCandidateCli({
  repository = repositoryRoot,
  coralCliPath = process.env.CORAL_CLI_PATH,
} = {}) {
  const explicitCli = typeof coralCliPath === 'string' ? coralCliPath.trim() : '';
  if (explicitCli) {
    const resolvedExplicit = resolve(process.cwd(), explicitCli);
    if (!existsSync(resolvedExplicit)) {
      throw new Error(`CORAL_CLI_PATH does not exist: ${resolvedExplicit}`);
    }
    return resolvedExplicit;
  }

  const builtCli = join(repository, 'packages', 'render', 'dist', 'cli.js');
  return existsSync(builtCli) ? builtCli : null;
}

export function verifyWebsite({
  websiteDir = defaultWebsiteDir,
  forceInstall = false,
  coralCliPath = process.env.CORAL_CLI_PATH,
} = {}) {
  const candidateCli = resolveCandidateCli({ coralCliPath });

  if (forceInstall || !isWebsiteLockfileInstalled(websiteDir)) {
    runNpm(['ci'], websiteDir);
  }

  const generateScript = join(websiteDir, 'scripts', 'generate-diagrams.mjs');
  const modeFlag = candidateCli ? '--check' : '--validate-only';
  const generateEnv = { ...process.env };
  if (candidateCli) {
    generateEnv.CORAL_CLI_PATH = candidateCli;
  } else {
    delete generateEnv.CORAL_CLI_PATH;
  }

  const generateResult = spawnSync(process.execPath, [generateScript, modeFlag], {
    cwd: websiteDir,
    env: generateEnv,
    stdio: 'inherit',
  });
  if (generateResult.error) throw generateResult.error;
  if (generateResult.status !== 0) {
    throw new Error(`generate-diagrams.mjs ${modeFlag} failed with exit code ${generateResult.status}`);
  }

  runNpm(['run', 'build'], websiteDir);
  runNpm(['run', 'test:smoke'], websiteDir);
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const forceInstall = process.argv.includes('--install');
  verifyWebsite({ forceInstall });
}
