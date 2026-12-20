import { expect, test } from '@playwright/test';
import { openBuffer, startCleanEditor, waitForEditorSettled } from './support/user-journey.js';

test('live canvas resolves all url(#...) filter references under anemone with zero dangling IDs', async ({ page }) => {
  await startCleanEditor(page);
  await openBuffer(page, {
    name: 'filter-parity.coral',
    buffer: Buffer.from([
      '@diagram architecture',
      '@coralVersion "0.2.14"',
      'platform systemBoundary as "Core" {',
      '  api service [technology: "Node"] as "API"',
      '  db database [technology: "PG"] as "Orders DB"',
      '}',
      'platform.api -> platform.db as "query"',
      '',
    ].join('\n')),
  });
  await page.getByLabel('Diagram style', { exact: true }).selectOption('anemone');
  await waitForEditorSettled(page);

  const filterCheck = await page.evaluate(() => {
    const els = [...document.querySelectorAll('[filter]')];
    const refs: string[] = [];
    const dangling: string[] = [];
    for (const el of els) {
      const value = el.getAttribute('filter') ?? '';
      const match = /url\(#([^)]+)\)/.exec(value);
      if (!match) continue;
      const id = match[1]!;
      refs.push(id);
      if (!document.getElementById(id)) dangling.push(id);
    }
    return { count: refs.length, dangling };
  });
  expect(filterCheck.count).toBeGreaterThan(0);
  expect(filterCheck.dangling).toEqual([]);
});

test('sketch diagram uses #FAF8F4 warm paper background under anemone on live canvas', async ({ page }) => {
  await startCleanEditor(page);
  await openBuffer(page, {
    name: 'sketch-paper.coral',
    buffer: Buffer.from([
      '@diagram sketch',
      'idea cloud [symbol: "sketch-cloud"] as "Idea"',
      'next step [symbol: "sketch-step"] as "Next"',
      'idea -> next as "flow"',
      '',
    ].join('\n')),
  });
  await page.getByLabel('Diagram style', { exact: true }).selectOption('anemone');
  await waitForEditorSettled(page);

  const bg = await page.locator('.react-flow').evaluate((el) => getComputedStyle(el).backgroundColor);
  expect(bg).toBe('rgb(250, 248, 244)');
});

test('live canvas sizes crow-foot markers via markerSize028 instead of hardcoded 10x10', async ({ page }) => {
  await startCleanEditor(page);
  await openBuffer(page, {
    name: 'erd-markers.coral',
    buffer: Buffer.from([
      '@diagram erd',
      '@coralVersion "0.2.14"',
      'customers entity as "Customers" {',
      '  columns {',
      '    id uuid [pk]',
      '  }',
      '}',
      'orders entity as "Orders" {',
      '  columns {',
      '    id uuid [pk]',
      '    customer_id uuid [fk]',
      '  }',
      '}',
      'customers ||--o{ orders [firstLabel: "1", secondLabel: "0..*"] as "places"',
      '',
    ].join('\n')),
  });
  await page.getByLabel('Diagram style', { exact: true }).selectOption('anemone');
  await waitForEditorSettled(page);

  const sizes = await page.evaluate(() => {
    const markers = [...document.querySelectorAll('marker')];
    return markers.map((m) => ({
      id: m.id,
      w: Number(m.getAttribute('markerWidth')),
      h: Number(m.getAttribute('markerHeight')),
    }));
  });
  expect(sizes.length).toBeGreaterThan(0);
  expect(sizes.some((m) => m.w === 14 && m.h === 14)).toBe(true);
});

test('live canvas mounts edge-label pills above non-container nodes in viewport portal and preserves double-click editing', async ({ page }) => {
  await startCleanEditor(page);
  await openBuffer(page, {
    name: 'edge-label-zorder.coral',
    buffer: Buffer.from([
      '@diagram flowchart',
      'a process as "Start" @ (40, 120) pinned',
      'b process as "End" @ (440, 120) pinned',
      'blocker process as "Blocker" @ (240, 260) pinned',
      'a -> b as "Overlapped"',
      '',
    ].join('\n')),
  });
  await page.getByLabel('Diagram style', { exact: true }).selectOption('anemone');
  await waitForEditorSettled(page);

  const coords = await page.evaluate(() => {
    const portal = document.querySelector('.react-flow__viewport-portal');
    const layer = portal?.querySelector('svg[data-coral-edge-layer="labels"]') as SVGElement | null;
    const hit = layer?.querySelector('[data-coral-edge-label-hit]') as SVGRectElement | null;
    const blocker = document.querySelector('.react-flow__node[data-id="blocker"]') as HTMLElement | null;
    if (!portal || !layer || !hit || !blocker) return null;
    const hitRect = hit.getBoundingClientRect();
    const blockerRect = blocker.getBoundingClientRect();
    return {
      cx: hitRect.left + hitRect.width / 2,
      cy: hitRect.top + hitRect.height / 2,
      bx: blockerRect.left + blockerRect.width / 2,
      by: blockerRect.top + blockerRect.height / 2,
    };
  });
  expect(coords).not.toBeNull();
  const { cx, cy, bx, by } = coords!;

  await page.mouse.move(bx, by);
  await page.mouse.down();
  await page.mouse.move(cx, cy, { steps: 8 });

  const stacking = await page.evaluate(() => {
    const portal = document.querySelector('.react-flow__viewport-portal');
    const layer = portal?.querySelector('svg[data-coral-edge-layer="labels"]') as SVGElement | null;
    const hit = layer?.querySelector('[data-coral-edge-label-hit]') as SVGRectElement | null;
    const primary = document.querySelector('[data-coral-scene-edge]');
    if (!portal || !layer || !hit || !primary) {
      return { ok: false, reason: 'missing portal/layer/hit/primary' };
    }
    const rect = hit.getBoundingClientRect();
    const lx = rect.left + rect.width / 2;
    const ly = rect.top + rect.height / 2;
    const topStack = document.elementsFromPoint(lx, ly);
    const labelIndex = topStack.findIndex((el) => el.hasAttribute('data-coral-edge-label-hit'));
    const nodeIndex = topStack.findIndex((el) => el.classList?.contains('react-flow__node'));
    return {
      ok: true,
      primaryHasLabelBg: Boolean(primary.querySelector('[data-coral-label-background]')),
      zIndex: Number(getComputedStyle(layer).zIndex),
      labelIndex,
      nodeIndex,
    };
  });
  expect(stacking.ok, stacking.reason).toBe(true);
  expect(stacking.primaryHasLabelBg).toBe(false);
  expect(stacking.zIndex).toBeGreaterThanOrEqual(2000);
  expect(stacking.labelIndex).toBeGreaterThanOrEqual(0);
  expect(stacking.nodeIndex).toBeGreaterThanOrEqual(0);
  expect(stacking.labelIndex!).toBeLessThan(stacking.nodeIndex!);

  await page.mouse.move(bx, by, { steps: 4 });
  await page.mouse.up();
  await waitForEditorSettled(page);

  const editCenter = await page.evaluate(() => {
    const hit = document.querySelector('.react-flow__viewport-portal svg[data-coral-edge-layer="labels"] [data-coral-edge-label-hit]') as SVGRectElement | null;
    if (!hit) return null;
    const rect = hit.getBoundingClientRect();
    return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
  });
  expect(editCenter).not.toBeNull();
  await page.mouse.dblclick(editCenter!.x, editCenter!.y);
  await expect(page.getByRole('textbox', { name: /connector label for/i })).toBeVisible();
});
