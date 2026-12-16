import { expect, test, type Page } from '@playwright/test';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { basename, join } from 'node:path';
import { waitForEditorSettled } from './support/editorReadiness.js';

function trackPageErrors(page: Page): Error[] {
  const errors: Error[] = [];
  page.on('pageerror', (error) => errors.push(error));
  return errors;
}

async function openCleanDesktop(page: Page) {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/coral/');
  const closeWelcome = page.getByRole('button', { name: 'Close welcome' });
  if (await closeWelcome.isVisible()) {
    await closeWelcome.click();
  }
  await expect(page.locator('.react-flow__node').first()).toBeVisible({ timeout: 15_000 });
  await waitForEditorSettled(page);
}

test('clean launch renders diagram nodes with zero page errors', async ({ page }) => {
  const pageErrors = trackPageErrors(page);
  await openCleanDesktop(page);

  expect(await page.locator('.react-flow__node').count()).toBeGreaterThan(0);
  expect(pageErrors).toEqual([]);
});

test('edits .coral source, places node from Stencil Palette, and restores via 1-step Undo/Redo', async ({ page }) => {
  const pageErrors = trackPageErrors(page);
  await openCleanDesktop(page);

  const editor = page.getByLabel('DSL editor', { exact: true });
  const baseline = '@diagram architecture\n\napi service as "API"\n';
  await editor.fill(baseline);
  await waitForEditorSettled(page);
  await expect(page.locator('.react-flow__node[data-id="api"]')).toBeVisible();

  const stencilRegion = page.getByRole('region', { name: 'Stencil Palette' });
  await expect(stencilRegion).toBeVisible();
  const dbTile = stencilRegion.getByRole('button', { name: 'Database', exact: true });
  await dbTile.scrollIntoViewIfNeeded();
  await expect(dbTile).toBeVisible();

  // Attempt drag-and-drop placement on browsers where synthetic DnD delivers
  // dataTransfer; fall back to accessible tile activation if DnD is a no-op.
  const pane = page.locator('.react-flow__pane');
  await dbTile.dragTo(pane, { targetPosition: { x: 240, y: 180 } });
  await waitForEditorSettled(page);

  const afterDrag = await editor.inputValue();
  if (afterDrag === baseline) {
    await dbTile.click();
    await waitForEditorSettled(page);
  }

  await expect(editor).toHaveValue(/^database1 database as "Database" @ \(-?\d+, -?\d+\)$/m);
  const afterPlace = await editor.inputValue();
  await expect(page.locator('.react-flow__node[data-id="database1"]')).toBeVisible();

  // 1-step Undo and Redo via toolbar buttons.
  const undoButton = page.getByRole('button', { name: /^Undo / });
  const redoButton = page.getByRole('button', { name: /^Redo / });
  await expect(undoButton).toBeEnabled();
  await undoButton.click();
  await waitForEditorSettled(page);
  await expect(editor).toHaveValue(baseline);
  await expect(page.locator('.react-flow__node[data-id="database1"]')).toHaveCount(0);

  await expect(redoButton).toBeEnabled();
  await redoButton.click();
  await waitForEditorSettled(page);
  await expect(editor).toHaveValue(afterPlace);
  await expect(page.locator('.react-flow__node[data-id="database1"]')).toBeVisible();

  // 1-step Undo and Redo via keyboard shortcut outside the DSL textarea.
  await page.locator('[aria-label="Diagram editor"]').click({ position: { x: 24, y: 24 } });
  await page.keyboard.press('Control+z');
  await waitForEditorSettled(page);
  await expect(editor).toHaveValue(baseline);

  await page.keyboard.press('Control+Shift+z');
  await waitForEditorSettled(page);
  await expect(editor).toHaveValue(afterPlace);

  expect(pageErrors).toEqual([]);
});

test('primary Save triggers .coral download fallback matching authored source', async ({ page }) => {
  const pageErrors = trackPageErrors(page);
  await openCleanDesktop(page);

  const authored = '@diagram architecture\n\nclient service as "Client"\ndb database as "DB"\nclient -> db\n';
  const editor = page.getByLabel('DSL editor', { exact: true });
  await editor.fill(authored);
  await waitForEditorSettled(page);

  const saveButton = page.getByRole('button', { name: 'Save', exact: true });
  await expect(saveButton).toHaveAttribute('title', 'Save raw .coral source (Ctrl+S)');

  const dir = await mkdtemp(join(tmpdir(), 'coral-xb-save-'));
  try {
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      saveButton.click(),
    ]);
    const filename = basename(download.suggestedFilename() || 'diagram.coral');
    expect(filename).toMatch(/\.coral$/);
    const savedPath = join(dir, filename);
    await download.saveAs(savedPath);
    expect(await readFile(savedPath, 'utf8')).toBe(authored);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }

  expect(pageErrors).toEqual([]);
});

test.describe('narrow 390x844 clean deep-link view', () => {
  test.use({ storageState: { cookies: [], origins: [] } });

  test('narrow 390x844 deep-link view shows cue, desktop notice, preview, .coral source, Dismiss focus, and zero horizontal overflow', async ({ page }) => {
    const pageErrors = trackPageErrors(page);
    await page.setViewportSize({ width: 390, height: 844 });

    await page.goto('/coral/?example=order-service&catalog=1.0.0');

    await expect(page.getByRole('dialog', { name: 'Welcome to Coral' })).toHaveCount(0);
    await expect(page.locator('.coral-narrow-readonly')).toBeVisible();
    await expect(page.locator('.coral-app-shell')).toHaveCount(0);

    const notice = page.locator('[data-coral-narrow-notice]');
    await expect(notice).toBeVisible();
    await expect(notice).toContainText(/desktop Chrome/i);

    const cue = page.getByRole('region', { name: 'Deep-link guidance' });
    await expect(cue).toBeVisible();

    const previewImg = page.locator('.coral-narrow-readonly__preview-img');
    await expect(previewImg).toBeVisible({ timeout: 15_000 });
    await expect.poll(() => page.evaluate(() => {
      const img = document.querySelector<HTMLImageElement>('.coral-narrow-readonly__preview-img');
      return img ? { complete: img.complete, positiveWidth: img.naturalWidth > 0 } : null;
    })).toEqual({ complete: true, positiveWidth: true });

    const sourceBlock = page.locator('.coral-narrow-readonly__source');
    await expect(sourceBlock).toBeVisible();
    await expect(sourceBlock).toContainText('@diagram architecture');
    await expect(page.getByRole('button', { name: 'Copy .coral', exact: true })).toBeVisible();

    const overflowBefore = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
    }));
    expect(overflowBefore.scrollWidth).toBeLessThanOrEqual(overflowBefore.innerWidth);

    const dismissButton = cue.getByRole('button', { name: 'Dismiss notice' });
    await dismissButton.click();
    await expect(cue).toHaveCount(0);
    await expect(page.locator('.coral-narrow-readonly [data-coral-narrow-focus]')).toBeFocused();

    expect(pageErrors).toEqual([]);
  });
});

test('narrow 390x844 seeded local recovery displays unclipped RecoveryBanner without horizontal overflow', async ({ page }) => {
  const pageErrors = trackPageErrors(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/coral/');

  await page.evaluate(() => {
    localStorage.setItem('coral-diagram-recovery', JSON.stringify({
      timestamp: Date.now(),
      documentName: 'Narrow Recovery Draft Checkout Pipeline',
      dslType: 'coral',
      dsl: '@diagram architecture\napi service as "API"\ndb database as "DB"\napi -> db\n',
      notation: 'architecture',
      nodePositions: {},
    }));
  });
  await page.reload();

  const closeWelcome = page.getByRole('button', { name: 'Close welcome' });
  if (await closeWelcome.isVisible()) {
    await closeWelcome.click();
  }

  const recoveryBanner = page.locator('.coral-notice--recovery');
  await expect(recoveryBanner).toBeVisible();

  const restoreBtn = page.getByRole('button', { name: 'Restore recovered diagram' });
  const discardBtn = page.getByRole('button', { name: 'Discard recovered diagram' });
  await expect(restoreBtn).toBeVisible();
  await expect(discardBtn).toBeVisible();

  const layout = await page.evaluate(() => {
    const restore = document.querySelector<HTMLElement>('button[aria-label="Restore recovered diagram"]')!.getBoundingClientRect();
    const discard = document.querySelector<HTMLElement>('button[aria-label="Discard recovered diagram"]')!.getBoundingClientRect();
    return {
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
      restore: { left: restore.left, right: restore.right, width: restore.width, height: restore.height },
      discard: { left: discard.left, right: discard.right, width: discard.width, height: discard.height },
    };
  });

  expect(layout.scrollWidth).toBeLessThanOrEqual(layout.innerWidth);
  expect(layout.restore.width).toBeGreaterThan(0);
  expect(layout.restore.height).toBeGreaterThan(0);
  expect(layout.restore.left).toBeGreaterThanOrEqual(0);
  expect(layout.restore.right).toBeLessThanOrEqual(layout.innerWidth + 1);
  expect(layout.discard.width).toBeGreaterThan(0);
  expect(layout.discard.height).toBeGreaterThan(0);
  expect(layout.discard.left).toBeGreaterThanOrEqual(0);
  expect(layout.discard.right).toBeLessThanOrEqual(layout.innerWidth + 1);

  expect(pageErrors).toEqual([]);
});
