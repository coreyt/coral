import { expect, test, type Locator, type Page } from '@playwright/test';
import { openBuffer, startCleanEditor, waitForEditorSettled } from './support/user-journey.js';

function dslEditor(page: Page) {
  return page.getByLabel('DSL editor', { exact: true });
}

function stencilRegion(page: Page) {
  return page.getByRole('region', { name: 'Stencil Palette' });
}

async function dragStencilOnto(
  page: Page,
  tileName: string,
  target: Locator,
  targetPosition: { x: number; y: number } = { x: 20, y: 20 },
) {
  const tile = stencilRegion(page).locator('.coral-stencil-tile').and(page.getByRole('button', { name: tileName, exact: true })).first();
  await tile.scrollIntoViewIfNeeded();
  await expect(tile).toBeVisible();
  await tile.dragTo(target, { targetPosition });
}

test('parented StencilDock drop nests repeated drops distinctly inside vpc (infrastructure)', async ({ page }) => {
  await startCleanEditor(page);
  await openBuffer(page, {
    name: 'infra-parent.coral',
    buffer: Buffer.from('@diagram infrastructure\n@coralVersion "0.2.14"\nnet vpc {\n  existing compute\n}\n'),
  });
  await waitForEditorSettled(page);
  const net = page.locator('.react-flow__node[data-id="net"]');
  await dragStencilOnto(page, 'Compute / VM', net, { x: 24, y: 20 });
  await waitForEditorSettled(page);
  await expect(page.locator('[role="alert"]')).toHaveCount(0);
  // Clamping keeps compute1/existing at y >= 40, leaving net's top interior band clear for drop 2.
  const afterBox = (await net.boundingBox())!;
  await dragStencilOnto(page, 'Compute / VM', net, {
    x: Math.max(24, Math.round(afterBox.width - 24)),
    y: 20,
  });
  await waitForEditorSettled(page);
  const text = await dslEditor(page).inputValue();
  expect(text).toMatch(/net vpc(?:\s+@\s+\([^)]+\))? \{[\s\S]*compute1 compute[\s\S]*compute2 compute[\s\S]*\}/);
  await expect(page.locator('[role="alert"]')).toHaveCount(0);
});

test('parented StencilDock drop nests inside composite (uml-state)', async ({ page }) => {
  await startCleanEditor(page);
  await openBuffer(page, {
    name: 'state-parent.coral',
    buffer: Buffer.from('@diagram uml-state\n@coralVersion "0.2.17"\nActive composite @ (80, 80) {\n  Idle state @ (80, 80)\n}\n'),
  });
  await waitForEditorSettled(page);
  await dragStencilOnto(page, 'State', page.locator('.react-flow__node[data-id="Active"]'));
  await waitForEditorSettled(page);
  await expect(dslEditor(page)).toHaveValue(/Active composite @ \(80, 80\) \{[\s\S]*state\d* state[\s\S]*\}/);
  await expect(page.locator('[role="alert"]')).toHaveCount(0);
});

test('parented StencilDock drop nests inside systemBoundary (architecture)', async ({ page }) => {
  await startCleanEditor(page);
  await openBuffer(page, {
    name: 'arch-parent.coral',
    buffer: Buffer.from('@diagram architecture\n@coralVersion "0.2.14"\nsys systemBoundary @ (80, 80) {\n  api service @ (80, 80)\n}\n'),
  });
  await waitForEditorSettled(page);
  await dragStencilOnto(page, 'Service', page.locator('.react-flow__node[data-id="sys"]'));
  await waitForEditorSettled(page);
  await expect(dslEditor(page)).toHaveValue(/sys systemBoundary @ \(80, 80\) \{[\s\S]*service\d* service[\s\S]*\}/);
  await expect(page.locator('[role="alert"]')).toHaveCount(0);
});

test('Command Palette lists all 13 notations and preserves Architecture', async ({ page }) => {
  await startCleanEditor(page);
  await openBuffer(page, {
    name: 'palette.coral',
    buffer: Buffer.from('@diagram flowchart\na process\n'),
  });
  await waitForEditorSettled(page);
  await page.keyboard.press('Control+k');
  const search = page.getByLabel('Search commands');
  await expect(search).toBeVisible();
  await search.fill('Notation:');
  // CommandPalette hides the currently active (disabled) notation, so 12 of 13 appear.
  const options = page.getByRole('option', { name: /^Notation: / });
  await expect(options).toHaveCount(12);
  await expect(page.getByRole('option', { name: 'Notation: Architecture', exact: true })).toBeVisible();
  await expect(page.getByRole('option', { name: 'Notation: UML State', exact: true })).toBeVisible();
  await expect(page.getByRole('option', { name: 'Notation: Cloud Infrastructure Diagram', exact: true })).toBeVisible();
  await page.keyboard.press('Escape');

  // Opening an architecture document confirms Flowchart (the 13th notation) appears and Architecture is active.
  await openBuffer(page, {
    name: 'palette-arch.coral',
    buffer: Buffer.from('@diagram architecture\napi service\n'),
  });
  await waitForEditorSettled(page);
  await page.keyboard.press('Control+k');
  await page.getByLabel('Search commands').fill('Notation:');
  await expect(page.getByRole('option', { name: /^Notation: / })).toHaveCount(12);
  await expect(page.getByRole('option', { name: 'Notation: Flowchart', exact: true })).toBeVisible();
});

test('Crow\'s Foot ERD entity displays columns on live canvas without clipping', async ({ page }) => {
  await startCleanEditor(page);
  await openBuffer(page, {
    name: 'erd-table.coral',
    buffer: Buffer.from([
      '@diagram erd',
      '@coralVersion "0.2.14"',
      'orders entity as "Orders" {',
      '  columns {',
      '    id uuid [pk]',
      '    customer_id uuid [fk, not null]',
      '    total decimal(10, 2) [not null]',
      '  }',
      '}',
      '',
    ].join('\n')),
  });
  await waitForEditorSettled(page);
  const node = page.locator('.react-flow__node[data-id="orders"]');
  await expect(node).toBeVisible();
  await expect(node).toContainText('id');
  await expect(node).toContainText('customer_id');
  await expect(node).toContainText('total');
  const box = (await node.boundingBox())!;
  expect(box.height).toBeGreaterThanOrEqual(96);
});

test('BPMN event/gateway and uml-state StencilDock thumbnails render inner glyphs without errors', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (err) => errors.push(err.message));

  await startCleanEditor(page);
  await openBuffer(page, {
    name: 'bpmn-thumbs.coral',
    buffer: Buffer.from('@diagram bpmn\n@coralVersion "0.2.14"\nt task\n'),
  });
  await waitForEditorSettled(page);
  const region = stencilRegion(page);
  await expect(region).toBeVisible();
  await expect(region.locator('[data-stencil-key*="startEvent"] svg')).toHaveAttribute('viewBox', '0 0 56 56');
  await expect(region.locator('[data-stencil-key*="endEvent"] svg')).toHaveAttribute('viewBox', '0 0 56 56');
  await expect(region.locator('[data-stencil-key*="exclusiveGateway"] [data-coral-role="symbol-marker"]')).not.toHaveCount(0);
  await expect(region.locator('[data-stencil-key*="parallelGateway"] [data-coral-role="symbol-marker"]')).not.toHaveCount(0);

  await openBuffer(page, {
    name: 'state-thumbs.coral',
    buffer: Buffer.from('@diagram uml-state\n@coralVersion "0.2.17"\nIdle state\n'),
  });
  await waitForEditorSettled(page);
  await expect(region.getByRole('button', { name: 'Initial State', exact: true }).locator('path')).toHaveCount(1);
  await expect(region.getByRole('button', { name: 'Final State', exact: true }).locator('path')).toHaveCount(2);
  await expect(region.getByRole('button', { name: 'Fork Pseudostate', exact: true }).locator('path')).toHaveCount(1);
  await expect(region.getByRole('button', { name: 'Join Pseudostate', exact: true }).locator('path')).toHaveCount(1);
  expect(errors).toEqual([]);
});
