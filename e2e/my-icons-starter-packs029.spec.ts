import { expect, test } from '@playwright/test';
import {
  downloadFromPalette,
  openBuffer,
  openSavedDocument,
  saveWorkspace,
  startCleanEditor,
  waitForEditorSettled,
} from './support/user-journey.js';

const normalizeSvgScope = (svg: string): string => {
  const ids = new Map<string, string>();
  return svg.replace(/(?:coral-instance|coral-glyph-title)-[0-9a-f]+(?:-[0-9a-f]+)*/g, (id) => {
    if (!ids.has(id)) ids.set(id, `DOM-SCOPE-${ids.size + 1}`);
    return ids.get(id)!;
  });
};

test('Starter icon packs lazy-load, skip idempotently, persist across reloads, reopen in a clean profile, and work in 0.2.14/0.2.17', async ({ page, browser }) => {
  const assetRequests: string[] = [];
  const offOriginRequests: string[] = [];
  const baseOrigin = new URL(page.url() === 'about:blank' ? 'http://127.0.0.1:4173' : page.url()).origin;

  await page.route('**/*', (route) => {
    const reqUrl = new URL(route.request().url());
    if (reqUrl.origin !== baseOrigin && reqUrl.protocol !== 'data:' && reqUrl.protocol !== 'blob:') {
      offOriginRequests.push(route.request().url());
      return route.abort();
    }
    return route.continue();
  });
  page.on('request', (request) => {
    const reqUrl = new URL(request.url());
    if (reqUrl.pathname.includes('/assets/')) {
      assetRequests.push(reqUrl.pathname);
    }
  });

  await startCleanEditor(page);
  await openBuffer(page, {
    name: 'starter.coral',
    buffer: Buffer.from('@diagram architecture\n@coralVersion "0.2.9"\na service\nb service\na -> b\n'),
  });
  await waitForEditorSettled(page);

  expect(assetRequests.some((p) => /k8s-cncf|cloud-generic|platform-primitives/.test(p))).toBe(false);

  let confirmDialogs = 0;
  const onDialog = async (dialog: import('@playwright/test').Dialog) => {
    confirmDialogs += 1;
    await dialog.dismiss();
  };
  page.on('dialog', onDialog);

  await page.getByRole('button', { name: 'More actions' }).click();
  await page.getByRole('menuitem', { name: 'My Icons', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: 'My Icons', exact: true });

  const k8sCard = dialog.getByRole('region', { name: 'Kubernetes & Cloud Native' });
  await k8sCard.getByRole('button', { name: 'Import pack' }).click();
  await expect(dialog.getByRole('status')).toContainText('Imported 26 icons');
  await expect(dialog.getByRole('button', { name: 'Pod', exact: true })).toBeVisible();

  expect(assetRequests.some((p) => /k8s-cncf/.test(p))).toBe(true);
  expect(assetRequests.some((p) => /cloud-generic|platform-primitives/.test(p))).toBe(false);

  // Idempotent re-import skips without confirmation dialogs
  await k8sCard.getByRole('button', { name: 'Import pack' }).click();
  await expect(dialog.getByRole('status')).toContainText('All 26 icons already in My Icons');
  expect(confirmDialogs).toBe(0);

  page.off('dialog', onDialog);

  // Place Pod onto diagram and verify Undo / Redo
  await dialog.getByRole('button', { name: 'Pod', exact: true }).click();
  await dialog.getByRole('button', { name: 'Place in diagram', exact: true }).click();
  await expect(dialog).not.toBeVisible();
  await expect(page.locator('.react-flow__node')).toHaveCount(3, { timeout: 15_000 });
  await expect(page.locator('.react-flow__node [data-coral-artwork="local.k8s_pod"] use')).toHaveCount(1, { timeout: 15_000 });
  await waitForEditorSettled(page);

  await page.keyboard.press('Control+z');
  await expect(page.locator('.react-flow__node')).toHaveCount(2, { timeout: 15_000 });
  await page.keyboard.press('Control+Shift+z');
  await expect(page.locator('.react-flow__node')).toHaveCount(3, { timeout: 15_000 });
  await expect(page.locator('.react-flow__node [data-coral-artwork="local.k8s_pod"] use')).toHaveCount(1, { timeout: 15_000 });
  await waitForEditorSettled(page);

  const originalSvg = (await downloadFromPalette(page, 'Export SVG')).bytes.toString('utf8');
  const saved = await saveWorkspace(page);
  expect(saved.document.content.text).toContain('@symbol k8s_pod');

  // Reload and confirm IndexedDB persistence
  await page.reload();
  const welcomeAfterReload = page.getByRole('button', { name: 'Close welcome' });
  if (await welcomeAfterReload.isVisible()) await welcomeAfterReload.click();
  await page.getByRole('button', { name: 'More actions' }).click();
  await page.getByRole('menuitem', { name: 'My Icons', exact: true }).click();
  await expect(dialog.getByRole('button', { name: 'Pod', exact: true })).toBeVisible();
  await dialog.getByRole('button', { name: 'Close My Icons' }).click();

  // Reopen saved document in a brand-new clean browser context with empty storage and zero pack chunk fetches
  const cleanContext = await browser.newContext();
  try {
    const cleanPage = await cleanContext.newPage();
    const cleanAssetRequests: string[] = [];
    const cleanOffOrigin: string[] = [];
    await cleanPage.route('**/*', (route) => {
      const reqUrl = new URL(route.request().url());
      if (reqUrl.origin !== baseOrigin && reqUrl.protocol !== 'data:' && reqUrl.protocol !== 'blob:') {
        cleanOffOrigin.push(route.request().url());
        return route.abort();
      }
      return route.continue();
    });
    cleanPage.on('request', (request) => {
      const reqUrl = new URL(request.url());
      if (reqUrl.pathname.includes('/assets/')) cleanAssetRequests.push(reqUrl.pathname);
    });

    await cleanPage.goto('/coral/');
    const closeWelcome = cleanPage.getByRole('button', { name: 'Close welcome' });
    if (await closeWelcome.isVisible()) await closeWelcome.click();
    await expect(cleanPage.locator('.react-flow__node').first()).toBeVisible();

    await openSavedDocument(cleanPage, saved.path);
    await expect(cleanPage.locator('.react-flow__node')).toHaveCount(3);
    await expect(cleanPage.locator('.react-flow__node [data-coral-artwork="local.k8s_pod"] use')).toHaveCount(1);

    const reopenedSvg = (await downloadFromPalette(cleanPage, 'Export SVG')).bytes.toString('utf8');
    expect(normalizeSvgScope(reopenedSvg)).toBe(normalizeSvgScope(originalSvg));
    expect(cleanOffOrigin).toEqual([]);
    expect(cleanAssetRequests.some((p) => /k8s-cncf|cloud-generic|platform-primitives/.test(p))).toBe(false);
  } finally {
    await cleanContext.close();
  }

  // Multi-edition placement on 0.2.14 (@diagram infrastructure) and 0.2.17 (@diagram uml-state)
  await openBuffer(page, {
    name: 'infra0214.coral',
    buffer: Buffer.from('@diagram infrastructure\n@coralVersion "0.2.14"\napi compute\n'),
  });
  await page.getByRole('button', { name: 'More actions' }).click();
  await page.getByRole('menuitem', { name: 'My Icons', exact: true }).click();
  await dialog.getByRole('button', { name: 'Pod', exact: true }).click();
  await dialog.getByRole('button', { name: 'Place in diagram', exact: true }).click();
  await expect(dialog).not.toBeVisible();
  await expect(page.locator('.react-flow__node')).toHaveCount(2);
  await expect(page.locator('.react-flow__node [data-coral-artwork="local.k8s_pod"] use')).toHaveCount(1);
  await expect(page.getByLabel('DSL editor', { exact: true })).toHaveValue(/@coralVersion "0\.2\.14"/);

  page.once('dialog', (confirmDialog) => confirmDialog.accept());
  await openBuffer(page, {
    name: 'state0217.coral',
    buffer: Buffer.from('@diagram uml-state\n@coralVersion "0.2.17"\ns1 state\n'),
  });
  await page.getByRole('button', { name: 'More actions' }).click();
  await page.getByRole('menuitem', { name: 'My Icons', exact: true }).click();
  await dialog.getByRole('button', { name: 'Pod', exact: true }).click();
  await dialog.getByRole('button', { name: 'Place in diagram', exact: true }).click();
  await expect(dialog).not.toBeVisible();
  await expect(page.locator('.react-flow__node')).toHaveCount(2);
  await expect(page.locator('.react-flow__node [data-coral-artwork="local.k8s_pod"] use')).toHaveCount(1);
  await expect(page.getByLabel('DSL editor', { exact: true })).toHaveValue(/@coralVersion "0\.2\.17"/);

  expect(offOriginRequests).toEqual([]);
});
