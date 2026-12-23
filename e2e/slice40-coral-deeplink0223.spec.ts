import { expect, test } from '@playwright/test';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { waitForEditorSettled } from './support/user-journey.js';

const cliEntry = resolve('packages/render/dist/cli.js');
const readExample = (file: string) =>
  readFileSync(`packages/diagram-editor/src/example-sources/${file}.coral`, 'utf8');

const SAMPLE_MERMAID = [
  'flowchart LR',
  '  start([Start]) --> review{Review PR?}',
  '  review -->|Yes| merge[Merge branch]',
  '  review -.->|No| revise[Request changes]',
  '',
].join('\n');

function encodeViaCli(mermaidInput: string): { coral: string; hash: string } {
  const coralRun = spawnSync(
    process.execPath,
    [cliEntry, 'from-mermaid', '--no-open-url'],
    { input: mermaidInput, encoding: 'utf8' },
  );
  expect(coralRun.status, coralRun.stderr).toBe(0);

  const urlRun = spawnSync(
    process.execPath,
    [cliEntry, 'from-mermaid', '--print-url', '--editor-url', 'http://127.0.0.1:4173/coral/'],
    { input: mermaidInput, encoding: 'utf8' },
  );
  expect(urlRun.status, urlRun.stderr).toBe(0);
  const fullUrl = urlRun.stdout.trim();
  const hashIndex = fullUrl.indexOf('#coral=v1.');
  expect(hashIndex).toBeGreaterThan(0);
  return {
    coral: coralRun.stdout,
    hash: fullUrl.slice(hashIndex),
  };
}

test.describe('Slice 40 #coral=v1. Mermaid-in -> Anemone-out deep links', () => {
  test.use({ storageState: { cookies: [], origins: [] } });

  test('opens a CLI-encoded Mermaid-in #coral=v1. link directly in anemone with DeepLinkCue', async ({ page }) => {
    const { coral, hash } = encodeViaCli(SAMPLE_MERMAID);

    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto(`/coral/${hash}`);
    await waitForEditorSettled(page);

    await expect(page.getByRole('dialog', { name: 'Welcome to Coral' })).toHaveCount(0);
    const cue = page.getByRole('region', { name: 'Deep-link guidance' });
    await expect(cue).toBeVisible();
    await expect(cue).toContainText('Opened shared Coral diagram as a local editable copy.');

    const editor = page.getByLabel('DSL editor', { exact: true });
    await expect(editor).toHaveValue(coral);
    await expect(page.getByRole('combobox', { name: 'Diagram style' })).toHaveValue('anemone');
    await expect(page.locator('.react-flow__node')).toHaveCount(4);

    // Dismissing the cue removes it cleanly and restores focus to editor
    await cue.getByRole('button', { name: 'Dismiss notice' }).click();
    await expect(cue).toHaveCount(0);
    await expect(editor).toBeFocused();
  });

  test('protects unsaved local recovery over #coral=v1. and offers explicit Open shared diagram choice', async ({ page }) => {
    const { coral, hash } = encodeViaCli(SAMPLE_MERMAID);
    const draft = '@diagram flowchart\nlocalDraft process as "Unsaved local work"\n';
    const recoveryPayload = JSON.stringify({
      timestamp: Date.now(),
      documentName: 'Unsaved local work',
      dslType: 'coral',
      dsl: draft,
      notation: 'flowchart',
      nodePositions: {},
    });

    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/coral/');
    await page.evaluate((payload) => {
      localStorage.setItem('coral-diagram-recovery', payload);
    }, recoveryPayload);

    // Navigate away first so opening /coral/#coral=v1... performs a full document load
    // rather than an in-page hashchange on the already-loaded /coral/ tab.
    await page.goto('about:blank');
    await page.goto(`/coral/${hash}`);
    const welcome = page.getByRole('dialog', { name: 'Welcome to Coral' });
    await expect(welcome).toBeVisible();
    await expect(page.getByRole('button', { name: 'Recover your work' })).toBeFocused();
    await expect(welcome.getByRole('button', { name: 'Open shared diagram' })).toBeVisible();
    expect(await page.evaluate(() => localStorage.getItem('coral-diagram-recovery'))).toBe(recoveryPayload);

    // Opening shared diagram explicitly loads it while keeping recovery intact
    await welcome.getByRole('button', { name: 'Open shared diagram' }).click();
    await waitForEditorSettled(page);
    await expect(welcome).toHaveCount(0);
    await expect(page.getByLabel('DSL editor', { exact: true })).toHaveValue(coral);
    await expect(page.getByRole('region', { name: 'Deep-link guidance' })).toContainText(
      'Opened shared Coral diagram as a local editable copy.',
    );
    expect(await page.evaluate(() => localStorage.getItem('coral-diagram-recovery'))).toBe(recoveryPayload);

    // User can still restore their recovered diagram cleanly
    await page.getByRole('button', { name: 'Restore recovered diagram' }).click();
    await waitForEditorSettled(page);
    await expect(page.getByLabel('DSL editor', { exact: true })).toHaveValue(draft);
    await expect(page.getByRole('region', { name: 'Deep-link guidance' })).toHaveCount(0);
  });

  test('refuses corrupted or unsupported #coral= links cleanly without mutating editor source', async ({ page }) => {
    const startupFlowchart = readExample('flowchart');
    await page.setViewportSize({ width: 1280, height: 800 });

    for (const badHash of ['#coral=v2.abc123', '#coral=v1.____invalid____']) {
      await page.goto('about:blank');
      await page.goto(`/coral/${badHash}`);
      const welcome = page.getByRole('dialog', { name: 'Welcome to Coral' });
      await expect(welcome).toBeVisible();
      await expect(welcome.getByRole('alert')).toContainText('Your current work is unchanged.');
      await expect(welcome.getByRole('button', { name: 'Open shared diagram' })).toHaveCount(0);
      await expect(page.getByLabel('DSL editor', { exact: true })).toHaveValue(startupFlowchart);
    }
  });

  test('copies a round-trippable #coral=v1. link via More -> Copy share link', async ({ page }) => {
    const { coral, hash } = encodeViaCli(SAMPLE_MERMAID);
    await page.addInitScript(() => {
      let copiedText = '';
      Object.defineProperty(window, '__copiedShareLink', {
        get: () => copiedText,
        set: (val: string) => { copiedText = val; },
      });
      Object.defineProperty(navigator, 'clipboard', {
        configurable: true,
        value: {
          writeText: async (text: string) => {
            copiedText = text;
          },
          readText: async () => copiedText,
        },
      });
    });

    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto(`/coral/${hash}`);
    await waitForEditorSettled(page);

    await page.getByRole('button', { name: 'More actions' }).click();
    await page.getByRole('menuitem', { name: 'Copy share link' }).click();

    await expect.poll(async () =>
      page.evaluate(() => (window as unknown as { __copiedShareLink: string }).__copiedShareLink),
    ).toMatch(/#coral=v1\.[A-Za-z0-9_-]+$/);

    const copiedUrl = await page.evaluate(
      () => (window as unknown as { __copiedShareLink: string }).__copiedShareLink,
    );
    const copiedHash = copiedUrl.slice(copiedUrl.indexOf('#coral=v1.'));
    await page.goto('about:blank');
    await page.goto(`/coral/${copiedHash}`);
    await waitForEditorSettled(page);
    await expect(page.getByLabel('DSL editor', { exact: true })).toHaveValue(coral);
  });
});
