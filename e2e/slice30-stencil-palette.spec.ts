import { expect, test, type Locator, type Page } from '@playwright/test';
import {
  openBuffer,
  showProperties,
  startCleanEditor,
  waitForEditorSettled,
} from './support/user-journey.js';

function dslEditor(page: Page) {
  return page.getByLabel('DSL editor', { exact: true });
}

function stencilRegion(page: Page) {
  return page.getByRole('region', { name: 'Stencil Palette' });
}

async function runPaletteCommand(page: Page, command: string) {
  await page.keyboard.press('Control+k');
  const search = page.getByLabel('Search commands');
  await expect(search).toBeVisible();
  await search.fill(command);
  const option = page.getByRole('option', { name: command, exact: true });
  await expect(option).toBeVisible();
  await option.click();
}

async function dragStencilToPane(
  page: Page,
  tileName: string,
  target: Locator,
  options: { shift?: boolean; targetPosition?: { x: number; y: number } } = {},
) {
  const tile = stencilRegion(page).getByRole('button', { name: tileName, exact: true });
  await tile.scrollIntoViewIfNeeded();
  await expect(tile).toBeVisible();
  if (options.shift) await page.keyboard.down('Shift');
  try {
    await tile.dragTo(
      target,
      options.targetPosition ? { targetPosition: options.targetPosition } : undefined,
    );
  } finally {
    if (options.shift) await page.keyboard.up('Shift');
  }
}

test('Stencil Palette drags unpinned @ (x, y) and Shift-drops pinned in one Undo/Redo step', async ({ page }) => {
  await startCleanEditor(page);
  await openBuffer(page, {
    name: 'arch-drop.coral',
    buffer: Buffer.from('@diagram architecture\n\n'),
  });

  const region = stencilRegion(page);
  await expect(region).toBeVisible();
  const pane = page.locator('.react-flow__pane');
  await expect(pane).toBeVisible();

  await dragStencilToPane(page, 'Service', pane, { targetPosition: { x: 240, y: 180 } });
  await waitForEditorSettled(page);

  await expect(dslEditor(page)).toHaveValue(/^service1 service as "Service" @ \(\d+, \d+\)$/m);
  const afterUnpinned = await dslEditor(page).inputValue();
  expect(afterUnpinned).not.toContain('pinned');
  await expect(page.locator('.react-flow__node[data-id="service1"]')).toBeVisible();

  await page.locator('[aria-label="Diagram editor"]').click({ position: { x: 20, y: 20 } });
  await page.keyboard.press('Control+z');
  await waitForEditorSettled(page);
  await expect(dslEditor(page)).toHaveValue('@diagram architecture\n\n');

  await page.keyboard.press('Control+Shift+z');
  await waitForEditorSettled(page);
  await expect(dslEditor(page)).toHaveValue(afterUnpinned);

  await dragStencilToPane(page, 'Database', pane, {
    shift: true,
    targetPosition: { x: 340, y: 240 },
  });
  await waitForEditorSettled(page);
  await expect(dslEditor(page)).toHaveValue(/^database1 database as "Database" @ \(\d+, \d+\) pinned$/m);

  await page.locator('[aria-label="Diagram editor"]').click({ position: { x: 20, y: 20 } });
  await page.keyboard.press('Control+z');
  await waitForEditorSettled(page);
  await expect(dslEditor(page)).toHaveValue(afterUnpinned);
});

test('Infrastructure notation exposes 19 canonical symbols with category filter and vpc/k8s search', async ({ page }) => {
  await startCleanEditor(page);
  await openBuffer(page, {
    name: 'infra-palette.coral',
    buffer: Buffer.from('@diagram infrastructure\n@coralVersion "0.2.14"\n\n'),
  });

  const region = stencilRegion(page);
  await expect(region).toBeVisible();
  const bundledSection = region.locator('section').filter({ has: page.getByRole('heading', { name: 'Symbols', exact: true }) });
  await expect(bundledSection.locator('.coral-stencil-tile')).toHaveCount(19);

  const categories = region.getByRole('group', { name: 'Symbol categories' });
  await categories.getByRole('button', { name: 'Data', exact: true }).click();
  await expect(bundledSection.locator('.coral-stencil-tile')).toHaveCount(4);
  await categories.getByRole('button', { name: 'All', exact: true }).click();
  await expect(bundledSection.locator('.coral-stencil-tile')).toHaveCount(19);

  const search = region.getByLabel('Search symbols');
  await search.fill('vpc');
  await expect(bundledSection.getByRole('button', { name: 'Cloud Boundary', exact: true })).toBeVisible();

  await search.fill('k8s');
  await expect(bundledSection.getByRole('button', { name: 'Kubernetes', exact: true })).toBeVisible();

  await search.fill('');
  await expect(bundledSection.locator('.coral-stencil-tile')).toHaveCount(19);
});

test('0.2.17 uml-state placement emits @ (x, y) centered on symbol geometry', async ({ page }) => {
  await startCleanEditor(page);
  await openBuffer(page, {
    name: 'state-drop.coral',
    buffer: Buffer.from('@diagram uml-state\n@coralVersion "0.2.17"\n\n'),
  });

  const pane = page.locator('.react-flow__pane');
  const paneBox = (await pane.boundingBox())!;
  const targetOffset = {
    x: Math.round(paneBox.width * 0.45),
    y: Math.round(paneBox.height * 0.45),
  };
  const dropClientX = paneBox.x + targetOffset.x;
  const dropClientY = paneBox.y + targetOffset.y;

  await dragStencilToPane(page, 'Initial State', pane, { targetPosition: targetOffset });
  await waitForEditorSettled(page);

  await expect(dslEditor(page)).toHaveValue(/@coralVersion "0\.2\.17"/);
  await expect(dslEditor(page)).toHaveValue(/^state_initial1 initial as "Initial State" @ \(\d+, \d+\)$/m);

  const node = page.locator('.react-flow__node[data-id="state_initial1"]');
  await expect(node).toBeVisible();
  const nodeBox = (await node.boundingBox())!;
  expect(nodeBox.width).toBeLessThanOrEqual(40);
  expect(nodeBox.height).toBeLessThanOrEqual(40);
  const centerX = nodeBox.x + nodeBox.width / 2;
  const centerY = nodeBox.y + nodeBox.height / 2;
  expect(Math.abs(centerX - dropClientX)).toBeLessThanOrEqual(6);
  expect(Math.abs(centerY - dropClientY)).toBeLessThanOrEqual(6);
});

test('uml-sequence placement supports Actor and Participant while excluding My Icons', async ({ page }) => {
  await startCleanEditor(page);
  await openBuffer(page, {
    name: 'sequence-drop.coral',
    buffer: Buffer.from('@diagram uml-sequence\n\n'),
  });

  const region = stencilRegion(page);
  await expect(region).toBeVisible();
  await expect(region.getByRole('button', { name: /^My Icons/ })).toHaveCount(0);
  await expect(region.locator('.coral-stencil-tile')).toHaveCount(2);
  await expect(region.getByRole('button', { name: 'Actor', exact: true })).toBeVisible();
  await expect(region.getByRole('button', { name: 'Participant', exact: true })).toBeVisible();

  const seqPane = page.getByLabel('Sequence diagram canvas');
  await dragStencilToPane(page, 'Actor', seqPane);
  await waitForEditorSettled(page);

  await expect(dslEditor(page)).toHaveValue(/^actor1 actor as "Actor"$/m);
  const sourceAfter = await dslEditor(page).inputValue();
  expect(sourceAfter).not.toMatch(/@ \(/);

  await seqPane.click({ position: { x: 20, y: 20 } });
  await page.keyboard.press('Control+z');
  await waitForEditorSettled(page);
  await expect(dslEditor(page)).toHaveValue('@diagram uml-sequence\n\n');
});

test('My Icons drop on 0.2.8 diagram adds @coralVersion 0.2.9 and @symbol in one Undo step', async ({ page }) => {
  await startCleanEditor(page);
  const baseline = '@diagram flowchart\nstart process as "Start"\n';
  await openBuffer(page, {
    name: 'upgrade-028.coral',
    buffer: Buffer.from(baseline),
  });

  const region = stencilRegion(page);
  await region.getByRole('button', { name: /^My Icons/ }).click();
  await region.getByRole('button', { name: 'Open My Icons', exact: true }).click();

  const dialog = page.getByRole('dialog', { name: 'My Icons' });
  await expect(dialog).toBeVisible();
  await dialog
    .getByRole('region', { name: 'Kubernetes & Cloud Native' })
    .getByRole('button', { name: 'Import pack', exact: true })
    .click();
  await expect(dialog.getByRole('status')).toHaveText(/Imported \d+ icons from Kubernetes & Cloud Native/);
  await dialog.getByRole('button', { name: 'Close My Icons', exact: true }).click();
  await expect(dialog).toHaveCount(0);

  await region.getByLabel('Search symbols').fill('pod');
  const podTile = region.getByRole('button', { name: 'Pod', exact: true });
  await expect(podTile).toBeVisible();

  await dragStencilToPane(page, 'Pod', page.locator('.react-flow__pane'), {
    targetPosition: { x: 280, y: 200 },
  });
  await waitForEditorSettled(page);

  const upgraded = await dslEditor(page).inputValue();
  expect(upgraded).toContain('@coralVersion "0.2.9"');
  expect(upgraded).toMatch(/@symbol\s+k8s_pod\b/);
  expect(upgraded).toMatch(/^k8s_pod1\s+\w+\s+\[symbol:\s+"local\.k8s_pod"\]\s+as\s+"Pod"\s+@\s+\(-?\d+,\s+-?\d+\)$/m);

  await page.locator('[aria-label="Diagram editor"]').click({ position: { x: 20, y: 20 } });
  await page.keyboard.press('Control+z');
  await waitForEditorSettled(page);
  await expect(dslEditor(page)).toHaveValue(baseline);

  await page.keyboard.press('Control+Shift+z');
  await waitForEditorSettled(page);
  await expect(dslEditor(page)).toHaveValue(upgraded);
});

test('Dropping over non-group container emits top-level declaration without parent block', async ({ page }) => {
  await startCleanEditor(page);
  await openBuffer(page, {
    name: 'boundary-drop.coral',
    buffer: Buffer.from('@diagram infrastructure\n@coralVersion "0.2.14"\n\nprod boundary as "Production" @ (60, 60) pinned\n'),
  });

  const boundaryNode = page.locator('.react-flow__node[data-id="prod"]');
  await expect(boundaryNode).toBeVisible();

  await dragStencilToPane(page, 'Database', boundaryNode);
  await waitForEditorSettled(page);

  const updated = await dslEditor(page).inputValue();
  expect(updated).toMatch(/^database1 database as "Database" @ \(\d+, \d+\)$/m);
  expect(updated).not.toMatch(/prod\s+boundary[\s\S]*\{/);
});

test('Keyboard Enter, Space, and Shift+Enter place symbols without duplicate activation', async ({ page }) => {
  await startCleanEditor(page);
  await openBuffer(page, {
    name: 'keyboard-stencil.coral',
    buffer: Buffer.from('@diagram flowchart\n\n'),
  });

  const region = stencilRegion(page);
  const processTile = region.getByRole('button', { name: 'Process', exact: true });
  await processTile.focus();
  await page.keyboard.press('Enter');
  await waitForEditorSettled(page);
  await expect(page.locator('.react-flow__node')).toHaveCount(1);

  const documentTile = region.getByRole('button', { name: 'Document', exact: true });
  await documentTile.focus();
  await page.keyboard.press('Space');
  await waitForEditorSettled(page);
  await expect(page.locator('.react-flow__node')).toHaveCount(2);

  const decisionTile = region.getByRole('button', { name: 'Decision', exact: true });
  await decisionTile.focus();
  await page.keyboard.press('Shift+Enter');
  await waitForEditorSettled(page);
  await expect(page.locator('.react-flow__node')).toHaveCount(3);

  const value = await dslEditor(page).inputValue();
  expect(value).toMatch(/^process1 process as "Process" @ \(\d+, \d+\)$/m);
  expect(value).toMatch(/^document1 document as "Document" @ \(\d+, \d+\)$/m);
  expect(value).toMatch(/^decision1 decision as "Decision" @ \(\d+, \d+\) pinned$/m);
});

test('Narrow viewport floating Stencil Palette drawer, Properties auto-collapse, Escape focus restore, and file-drop isolation', async ({ browser }) => {
  const context = await browser.newContext({
    viewport: { width: 1024, height: 768 },
    deviceScaleFactor: 2,
  });
  try {
    const page = await context.newPage();
    await startCleanEditor(page);
    const baseline = '@diagram flowchart\na process as "Alpha"\n';
    await openBuffer(page, {
      name: 'narrow-stencil.coral',
      buffer: Buffer.from(baseline),
    });

    await expect(stencilRegion(page)).toHaveCount(0);
    const showButton = page.getByRole('button', { name: 'Show Stencil Palette', exact: true });
    await expect(showButton).toBeVisible();
    await expect(showButton.locator('span')).toHaveCount(0);

    const overflow = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
    }));
    expect(overflow.scrollWidth).toBe(1024);
    expect(overflow.innerWidth).toBe(1024);

    await showButton.click();
    const drawer = page.locator('[data-coral-canvas-overlay="symbols"]');
    await expect(drawer).toBeVisible();
    expect(await drawer.evaluate((el) => getComputedStyle(el).zIndex)).toBe('35');

    await runPaletteCommand(page, 'Toggle Stencil Palette');
    await expect(drawer).toHaveCount(0);
    await runPaletteCommand(page, 'Toggle Stencil Palette');
    await expect(drawer).toBeVisible();

    await drawer.getByLabel('Search symbols').focus();
    await page.keyboard.press('Escape');
    await expect(drawer).toHaveCount(0);
    await expect(showButton).toBeFocused();

    await showButton.click();
    await expect(drawer).toBeVisible();
    await showProperties(page);
    await expect(drawer).toHaveCount(0);
    await expect(page.getByLabel('Properties panel', { exact: true })).toBeVisible();

    await page.evaluate(() => {
      const transfer = new DataTransfer();
      transfer.setData('application/x-coral-stencil', JSON.stringify({
        key: 'type:process',
        kind: 'bundled',
        typeWord: 'process',
        name: 'Process',
        defaultSize: { width: 120, height: 60 },
      }));
      const header = document.querySelector('.coral-app-header') ?? document.querySelector('.coral-app-shell')!;
      header.dispatchEvent(new DragEvent('dragover', { dataTransfer: transfer, bubbles: true, cancelable: true }));
      header.dispatchEvent(new DragEvent('drop', { dataTransfer: transfer, bubbles: true, cancelable: true }));
    });
    await expect(dslEditor(page)).toHaveValue(baseline);
    await expect(page.getByRole('alert')).toHaveCount(0);
  } finally {
    await context.close();
  }
});

test('Stencil Palette shows read-only status cues in Mermaid mode and on source syntax errors', async ({ page }) => {
  await startCleanEditor(page);
  await openBuffer(page, {
    name: 'flow.mmd',
    buffer: Buffer.from('flowchart LR\n  A[Start] --> B[End]'),
  });

  const region = stencilRegion(page);
  await expect(region.getByRole('status')).toContainText('Convert to Editable Coral to place symbols.');
  const processTile = region.getByRole('button', { name: 'Process', exact: true });
  await expect(processTile).toHaveAttribute('aria-disabled', 'true');
  await expect(processTile).toHaveAttribute('draggable', 'false');
  const mermaidBefore = await dslEditor(page).inputValue();
  await processTile.click({ force: true });
  await expect(dslEditor(page)).toHaveValue(mermaidBefore);

  await openBuffer(page, {
    name: 'valid-coral.coral',
    buffer: Buffer.from('@diagram flowchart\na process as "Alpha"\n'),
  });
  await dslEditor(page).fill('@diagram flowchart\nbroken {');
  await expect(region.getByRole('status')).toContainText('Fix source syntax errors to place symbols.', {
    timeout: 10_000,
  });
  await expect(region.getByRole('button', { name: 'Process', exact: true })).toHaveAttribute('aria-disabled', 'true');
});
