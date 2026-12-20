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

test('EndpointMarkerDefinitions sizes crow-foot markers via markerSize028 instead of hardcoded 10x10', async ({ page }) => {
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
