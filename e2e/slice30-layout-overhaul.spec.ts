import { expect, test, type Page } from '@playwright/test';
import { openBuffer, startCleanEditor, waitForEditorSettled } from './support/user-journey.js';

const VIEWPORTS = [
  { name: '800x600', width: 800, height: 600 },
  { name: '1024x768', width: 1024, height: 768 },
  { name: '1280x800', width: 1280, height: 800 },
  { name: '1440x900', width: 1440, height: 900 },
] as const;

async function readZoomPercent(page: Page): Promise<number> {
  const text = await page.getByLabel('Current zoom').textContent();
  return Number.parseInt((text ?? '').replace('%', ''), 10);
}

async function openWelcomeViaPalette(page: Page) {
  await page.keyboard.press('Control+k');
  await page.getByLabel('Search commands').fill('Welcome and Examples');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('dialog', { name: 'Welcome to Coral' })).toBeVisible();
}

for (const viewport of VIEWPORTS) {
  test(`startup layout defaults hold at ${viewport.width}x${viewport.height}`, async ({ page }) => {
    await page.setViewportSize({ width: viewport.width, height: viewport.height });
    await startCleanEditor(page);
    await waitForEditorSettled(page);

    const metrics = await page.evaluate(() => {
      const header = document.querySelector<HTMLElement>('.coral-app-header')!.getBoundingClientRect();
      const bottom = document.getElementById('bottom')!.getBoundingClientRect();
      const source = document.getElementById('source')!.getBoundingClientRect();
      const summary = document.querySelector<HTMLElement>('.coral-document-summary')!;
      const bar = document.querySelector<HTMLElement>('.coral-bottom-panel__bar')!;
      const tabs = [...document.querySelectorAll<HTMLElement>('.coral-bottom-panel__bar [role="tab"]')].map((tab) => ({
        text: tab.textContent,
        rect: tab.getBoundingClientRect(),
      }));
      return {
        headerHeight: header.height,
        bottomHeight: bottom.height,
        sourceWidth: source.width,
        summaryInBar: bar.contains(summary),
        summaryText: summary.textContent ?? '',
        scrollWidth: document.documentElement.scrollWidth,
        innerWidth: window.innerWidth,
        innerHeight: window.innerHeight,
        tabs,
      };
    });

    expect(metrics.headerHeight).toBeGreaterThanOrEqual(43);
    expect(metrics.headerHeight).toBeLessThanOrEqual(45);
    expect(metrics.bottomHeight).toBeGreaterThanOrEqual(29);
    expect(metrics.bottomHeight).toBeLessThanOrEqual(32);
    expect(metrics.summaryInBar).toBe(true);
    expect(metrics.summaryText).toContain('5 nodes');
    expect(metrics.scrollWidth).toBeLessThanOrEqual(metrics.innerWidth);
    for (const tab of metrics.tabs) {
      expect(tab.rect.width).toBeGreaterThan(0);
      expect(tab.rect.right).toBeLessThanOrEqual(metrics.innerWidth + 1);
      expect(tab.rect.bottom).toBeLessThanOrEqual(metrics.innerHeight + 1);
    }
    await expect(page.getByTestId('bottom-panel').getByRole('tabpanel')).toHaveCount(0);

    if (viewport.width === 800) {
      expect(metrics.sourceWidth).toBeGreaterThanOrEqual(219);
    } else {
      expect(Math.abs(metrics.sourceWidth - viewport.width * 0.26)).toBeLessThanOrEqual(4);
    }
  });
}

test('Source collapses via pill, Ctrl+B, Command Palette, and separator Enter; persists without 0% overwrite; excludes Tab; and expands on Welcome Blank', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await startCleanEditor(page);
  await waitForEditorSettled(page);

  const sourceToggle = page.getByRole('button', { name: 'Source', exact: true });
  const sourceRegion = page.getByLabel('DSL editor region');
  const firstNode = page.locator('.react-flow__node').first();

  // Header toggle collapses Source and updates aria-pressed
  await expect(sourceToggle).toHaveAttribute('aria-pressed', 'true');
  await sourceToggle.click();
  await expect(sourceToggle).toHaveAttribute('aria-pressed', 'false');
  await expect(sourceRegion).toBeHidden();

  // Collapsed controls are completely unreachable via Tab
  await page.getByLabel('Document name').focus();
  for (let i = 0; i < 16; i += 1) {
    await page.keyboard.press('Tab');
    const inSource = await page.evaluate(() =>
      Boolean(document.activeElement?.closest('[aria-label="DSL editor region"]')));
    expect(inSource).toBe(false);
  }

  // Persistence across reload keeps sourceCollapsed: true and sourceWidthPercent: 26
  await page.reload();
  await expect(page.locator('.react-flow__node').first()).toBeVisible();
  await expect(sourceToggle).toHaveAttribute('aria-pressed', 'false');
  await expect(sourceRegion).toBeHidden();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('coral.workspace.v1') ?? '{}')))
    .toMatchObject({ sourceCollapsed: true, sourceWidthPercent: 26 });

  // Ctrl+B expands when canvas/non-editable element is focused
  await firstNode.focus();
  await page.keyboard.press('Control+b');
  await expect(sourceToggle).toHaveAttribute('aria-pressed', 'true');
  await expect(sourceRegion).toBeVisible();

  // Ctrl+B is guarded while DSL editor textarea has focus
  const dslEditor = page.getByLabel('DSL editor', { exact: true });
  await dslEditor.focus();
  await page.keyboard.press('Control+b');
  await expect(sourceToggle).toHaveAttribute('aria-pressed', 'true');
  await expect(sourceRegion).toBeVisible();

  // Command Palette Toggle Source Pane collapses Source and moves focus cleanly out of hidden region
  await page.keyboard.press('Control+k');
  await page.getByLabel('Search commands').fill('Toggle Source Pane');
  await page.keyboard.press('Enter');
  await expect(sourceToggle).toHaveAttribute('aria-pressed', 'false');
  await expect(sourceRegion).toBeHidden();

  // Separator Enter expands Source back to ~26%
  const separator = page.getByRole('separator', { name: 'Resize source' });
  await separator.focus();
  await page.keyboard.press('Enter');
  await expect(sourceToggle).toHaveAttribute('aria-pressed', 'true');
  await expect(sourceRegion).toBeVisible();
  await expect.poll(async () => (await page.locator('#source').boundingBox())?.width ?? 0).toBeGreaterThan(250);

  // Welcome -> Blank expands collapsed Source and focuses DSL editor at 100% zoom
  await firstNode.focus();
  await page.keyboard.press('Control+b');
  await expect(sourceRegion).toBeHidden();
  await openWelcomeViaPalette(page);
  await page.getByRole('button', { name: 'Blank diagram' }).click();
  await expect(sourceRegion).toBeVisible();
  await expect(dslEditor).toBeFocused();
  expect(await readZoomPercent(page)).toBe(100);
});

test('migrates legacy 8-key coral.workspace.v1 payloads non-destructively', async ({ page }) => {
  await page.addInitScript(() => {
    if (sessionStorage.getItem('slice30-legacy-seeded')) return;
    localStorage.setItem('coral.workspace.v1', JSON.stringify({
      version: 1,
      sourceWidthPercent: 31,
      propertiesWidthPx: 340,
      bottomHeightPx: 200,
      inspectorOpen: false,
      bottomCollapsed: false,
      bottomTab: 'activity',
      propertiesTab: 'selection',
    }));
    sessionStorage.setItem('slice30-legacy-seeded', 'true');
  });
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/coral/');
  await expect(page.locator('.react-flow__node').first()).toBeVisible();
  await expect(page.getByRole('tab', { name: 'Activity Log' })).toHaveAttribute('aria-selected', 'true');
  await expect(page.getByRole('log', { name: 'Activity log' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Source', exact: true })).toHaveAttribute('aria-pressed', 'true');
  const sourceWidth = (await page.locator('#source').boundingBox())!.width;
  expect(Math.abs(sourceWidth - 1280 * 0.31)).toBeLessThanOrEqual(4);
});

test('BottomPanel displays live severity badge while collapsed and auto-expands on tab click or Enter', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await startCleanEditor(page);
  await waitForEditorSettled(page);

  const diagTab = page.getByRole('tab', { name: /^Diagnostics/ });
  expect(await diagTab.textContent()).toBe('Diagnostics');

  // Collapse Source first, then open a syntax-error file so collapsed Source errors still surface in BottomPanel
  await page.getByRole('button', { name: 'Source', exact: true }).click();
  await expect(page.getByLabel('DSL editor region')).toBeHidden();
  await openBuffer(page, {
    name: 'broken.coral',
    buffer: Buffer.from('@diagram flowchart\na process\nfirst =\n'),
  });

  await expect(diagTab).toContainText('✗ 1');
  await expect(page.getByTestId('bottom-panel').getByRole('tabpanel')).toHaveCount(0);

  // Clicking already-selected Diagnostics tab expands BottomPanel and shows the error in Diagnostics log
  await diagTab.click();
  const log = page.getByRole('log', { name: 'Diagnostics log' });
  await expect(log).toBeVisible();
  await expect(log).toContainText('coral.syntax.node.kind-required');
  await expect(page.getByTestId('diagnostics-empty')).toHaveCount(0);

  // Collapse again via chevron button, then expand via Enter on focused Diagnostics tab
  await page.getByRole('button', { name: 'Toggle bottom panel' }).click();
  await expect(log).toBeHidden();
  await diagTab.focus();
  await page.keyboard.press('Enter');
  await expect(log).toBeVisible();
});

for (const theme of ['light', 'dark'] as const) {
  test(`${theme}: initial fitView caps zoom <= 100% clear of overlays, keeps blank zoom at 100%, preserves camera on edit, and supports uncapped Zoom in`, async ({ page }) => {
    await page.addInitScript((selectedTheme) => {
      localStorage.setItem('coral:user-preferences', JSON.stringify({ theme: selectedTheme }));
    }, theme);
    await page.setViewportSize({ width: 1280, height: 800 });
    await startCleanEditor(page);
    await waitForEditorSettled(page);

    // 5-node startup diagram opens <= 100% and clears all 4 canvas overlays
    await expect.poll(() => readZoomPercent(page)).toBeLessThanOrEqual(100);
    const initialZoom = await readZoomPercent(page);
    expect(initialZoom).toBeGreaterThan(20);

    const obstructed = await page.evaluate(() => {
      const rect = (sel: string) => document.querySelector(sel)?.getBoundingClientRect();
      const overlays = [
        rect('[aria-label="Canvas controls"]'),
        rect('.react-flow__minimap'),
        rect('[aria-label="Properties panel"]'),
        rect('[data-coral-canvas-overlay="style"]'),
      ].filter((value): value is DOMRect => Boolean(value));
      const canvas = rect('.react-flow')!;
      return [...document.querySelectorAll<HTMLElement>('.react-flow__node')].filter((node) => {
        const box = node.getBoundingClientRect();
        const cx = box.left + box.width / 2;
        const cy = box.top + box.height / 2;
        const inside = (r: DOMRect) => cx >= r.left && cx <= r.right && cy >= r.top && cy <= r.bottom;
        return !inside(canvas) || overlays.some(inside);
      }).map((node) => node.dataset.id);
    });
    expect(obstructed).toEqual([]);

    // Editing DSL does not steal camera pan/zoom
    const transformBeforeEdit = await page.locator('.react-flow__viewport').getAttribute('style');
    const editor = page.getByLabel('DSL editor', { exact: true });
    await editor.fill((await editor.inputValue()) + '\nextra process as "Extra"\nend -> extra\n');
    await expect(page.locator('.react-flow__node')).toHaveCount(6);
    await waitForEditorSettled(page);
    expect(await page.locator('.react-flow__viewport').getAttribute('style')).toBe(transformBeforeEdit);

    // Open a large 20-node diagram (zooms out < 100%), then switch to Blank -> 100% zoom
    const twentyNodes = '@diagram flowchart\n'
      + Array.from({ length: 20 }, (_, i) => `n${i + 1} process`).join('\n') + '\n'
      + Array.from({ length: 19 }, (_, i) => `n${i + 1} -> n${i + 2}`).join('\n') + '\n';
    page.once('dialog', (dialog) => dialog.accept());
    await openBuffer(page, { name: 'twenty.coral', buffer: Buffer.from(twentyNodes) });
    await expect(page.locator('.react-flow__node')).toHaveCount(20);
    await expect.poll(() => readZoomPercent(page)).toBeLessThan(100);

    await openWelcomeViaPalette(page);
    await page.getByRole('button', { name: 'Blank diagram' }).click();
    await expect(page.locator('.react-flow__node')).toHaveCount(0);
    await expect.poll(() => readZoomPercent(page)).toBe(100);

    // Interactive Zoom in still scales past 100%
    await page.getByRole('button', { name: 'Zoom in', exact: true }).click();
    await expect.poll(() => readZoomPercent(page)).toBeGreaterThan(100);
  });
}

test('fitViewOnLoad: false keeps initial load at 100% zoom', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('coral:user-preferences', JSON.stringify({ fitViewOnLoad: false }));
  });
  await page.setViewportSize({ width: 1024, height: 768 });
  await startCleanEditor(page);
  await waitForEditorSettled(page);
  expect(await readZoomPercent(page)).toBe(100);
});

test('2x text scale keeps collapsed BottomPanel tabs unclipped and header reachable at 1024x768', async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 768 });
  await startCleanEditor(page);
  await waitForEditorSettled(page);

  await page.evaluate(() => {
    const targets = [...document.querySelectorAll<HTMLElement>(
      'button, input, textarea, select, label, [role="tab"], span',
    )];
    const sizes = targets.map((node, index) => {
      const size = Number.parseFloat(getComputedStyle(node).fontSize);
      node.dataset.s30TextScale = String(index);
      return { index, size };
    });
    const style = document.createElement('style');
    style.textContent = sizes.map(({ index, size }) =>
      `[data-s30-text-scale="${index}"] { font-size: ${size * 2}px !important; }`).join('\n');
    document.head.append(style);
  });

  await expect.poll(async () => page.evaluate(() => {
    const bar = document.querySelector<HTMLElement>('.coral-bottom-panel__bar')!;
    const bottom = document.getElementById('bottom')!;
    const bottomRect = bottom.getBoundingClientRect();
    const barRect = bar.getBoundingClientRect();
    const tabs = [...bar.querySelectorAll<HTMLElement>('[role="tab"]')];
    return {
      bottomFitsBar: bottomRect.height >= Math.floor(barRect.height) && bottomRect.height >= 35,
      scrollWidth: document.documentElement.scrollWidth,
      tabsClipped: tabs.some((tab) => {
        const rect = tab.getBoundingClientRect();
        return rect.width === 0
          || rect.bottom > window.innerHeight + 1
          || rect.bottom > bottomRect.bottom + 1
          || rect.right > window.innerWidth + 1;
      }),
    };
  })).toMatchObject({
    bottomFitsBar: true,
    scrollWidth: 1024,
    tabsClipped: false,
  });

  const bottomBox = (await page.locator('#bottom').boundingBox())!;
  const barBox = (await page.locator('.coral-bottom-panel__bar').boundingBox())!;
  expect(bottomBox.height).toBeGreaterThanOrEqual(Math.floor(barBox.height));
  await expect(page.getByRole('button', { name: 'Source', exact: true })).toBeVisible();
  await expect(page.locator('.coral-document-summary')).toContainText('nodes');
});
