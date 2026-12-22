import { existsSync, globSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const repoRoot = resolve(import.meta.dirname, '../../..');
const editorSrc = resolve(repoRoot, 'packages/diagram-editor/src');

const STARTER_SENTINEL_IDS = [
  'k8s_pod',
  'k8s_deployment',
  'k8s_cluster',
  'cloud_load_balancer',
  'cloud_vpc',
  'cloud_kms_vault',
  'plat_pipeline',
  'plat_webhook',
  'plat_release_gate',
  'local.k8s_pod',
  'local.cloud_load_balancer',
  'local.plat_pipeline',
];

describe('starter icon pack isolation', () => {
  it('keeps static starter-pack JSON imports out of editor entry and non-lazy modules', () => {
    const sourceFiles = globSync('**/*.{ts,tsx}', { cwd: editorSrc })
      .map((file) => file.replaceAll('\\', '/'))
      .sort();
    for (const rel of sourceFiles) {
      const content = readFileSync(resolve(editorSrc, rel), 'utf8');
      if (rel === 'starterPacks/index.ts') {
        expect(content).not.toMatch(/import\s+[^('"]*['"]\.\/packs\//);
        expect(content).toContain("import('./packs/k8s-cncf.json')");
        expect(content).toContain("import('./packs/cloud-generic.json')");
        expect(content).toContain("import('./packs/platform-primitives.json')");
        for (const sentinel of STARTER_SENTINEL_IDS) {
          expect(content, `starterPacks/index.ts must not inline ${sentinel}`).not.toContain(sentinel);
        }
        continue;
      }
      expect(content, `${rel} must not reference starterPacks/packs`).not.toMatch(/starterPacks\/packs/);
      for (const sentinel of STARTER_SENTINEL_IDS) {
        expect(content, `${rel} must not contain starter icon ${sentinel}`).not.toContain(sentinel);
      }
    }
  });

  it('adds zero starter-pack artwork or definitions to @coral-viz/render, @coral-viz/language, and @coral-viz/browser', () => {
    for (const pkg of ['render', 'language', 'browser']) {
      const srcDir = resolve(repoRoot, 'packages', pkg, 'src');
      for (const rel of globSync('**/*.ts', { cwd: srcDir })) {
        const text = readFileSync(resolve(srcDir, rel), 'utf8');
        expect(text, `packages/${pkg}/src/${rel}`).not.toContain('starterPacks');
        for (const sentinel of STARTER_SENTINEL_IDS) {
          expect(text, `packages/${pkg}/src/${rel}: ${sentinel}`).not.toContain(sentinel);
        }
      }
      const distDir = resolve(repoRoot, 'packages', pkg, 'dist');
      if (existsSync(distDir)) {
        for (const rel of globSync('**/*.js', { cwd: distDir })) {
          const text = readFileSync(resolve(distDir, rel), 'utf8');
          for (const sentinel of STARTER_SENTINEL_IDS) {
            expect(text, `packages/${pkg}/dist/${rel}: ${sentinel}`).not.toContain(sentinel);
          }
        }
      }
    }
  });
});
