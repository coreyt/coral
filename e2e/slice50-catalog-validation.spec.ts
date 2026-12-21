import { expect, test } from '@playwright/test';
import { openBuffer, showProperties, startCleanEditor, waitForEditorSettled } from './support/user-journey.js';

test('Slice 50: uml-state 0.2.21 renders pseudostates, region, StencilDock entries, and State behaviors inspector', async ({ page }) => {
  const consoleErrors: string[] = [];
  const pageErrors: string[] = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') consoleErrors.push(msg.text());
  });
  page.on('pageerror', (err) => pageErrors.push(err.message));

  const source = [
    '@diagram uml-state',
    '@coralVersion "0.2.21"',
    's0 initial',
    'active state as "Active" {',
    '  behaviors {',
    '    entry "open()"',
    '    do "run()"',
    '    exit "close()"',
    '  }',
    '}',
    'work composite as "Work" {',
    '  r1 region as "Lane A" {',
    '    h history as "H"',
    '    dh deepHistory as "H*"',
    '    ep entryPoint as "In"',
    '    xp exitPoint as "Out"',
    '  }',
    '}',
    'boom terminate',
    's0 -> active',
    'active -> work',
    'work -> boom',
    '',
  ].join('\n');

  await startCleanEditor(page);
  await openBuffer(page, { name: 'state-slice50.coral', buffer: Buffer.from(source) });
  await waitForEditorSettled(page);

  const canvas = page.locator('.react-flow');
  await expect(canvas).toBeVisible();
  await expect(canvas).toContainText('Active');
  await expect(canvas).toContainText('entry / open()');
  await expect(canvas).toContainText('Work');
  await expect(canvas).toContainText('Lane A');

  // Verify 0.2.21 stencil entries appear in the dock when opened/visible
  const stencilDock = page.locator('[aria-label*="Stencil" i], [data-testid*="stencil" i]');
  if (await stencilDock.count() > 0 && await stencilDock.first().isVisible()) {
    const dockText = await stencilDock.first().innerText();
    expect(dockText).toMatch(/history|terminate|region/i);
  }

  // Open Properties Inspector, click the Active state node, and verify State behaviors renders
  await showProperties(page);
  await canvas.locator('[role="group"][aria-label*="Active"]').first().click();
  const behaviorsSection = page.locator('section[aria-label="State behaviors"]');
  await expect(behaviorsSection.first()).toBeVisible();
  await expect(behaviorsSection.first()).toContainText('entry / open()');

  expect(await page.locator('[data-severity="error"]').count()).toBe(0);
  expect(pageErrors).toEqual([]);
  expect(consoleErrors).toEqual([]);
});

test('Slice 50: uml-sequence 0.2.21 renders lost and found black dot circles with accessible labels', async ({ page }) => {
  const consoleErrors: string[] = [];
  const pageErrors: string[] = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') consoleErrors.push(msg.text());
  });
  page.on('pageerror', (err) => pageErrors.push(err.message));

  const source = [
    '@diagram uml-sequence',
    '@coralVersion "0.2.21"',
    'client participant as "Client"',
    'server participant as "Server"',
    'm1 = * -> client as "Inbound"',
    'm2 = client -> server as "Request"',
    'm3 = server -> * as "Audit drop"',
    '',
  ].join('\n');

  await startCleanEditor(page);
  await openBuffer(page, { name: 'sequence-lost-found.coral', buffer: Buffer.from(source) });
  await waitForEditorSettled(page);

  const foundDot = page.locator('circle[data-coral-sequence-found="m1"]');
  const lostDot = page.locator('circle[data-coral-sequence-lost="m3"]');
  await expect(foundDot).toBeVisible();
  await expect(lostDot).toBeVisible();

  await expect(page.locator('[data-coral-sequence-message="m1"]')).toHaveAttribute('aria-label', /Found message m1/);
  await expect(page.locator('[data-coral-sequence-message="m3"]')).toHaveAttribute('aria-label', /Lost message m3/);

  expect(await page.locator('[data-severity="error"]').count()).toBe(0);
  expect(pageErrors).toEqual([]);
  expect(consoleErrors).toEqual([]);
});

test('Slice 50: Crow\'s Foot erd 0.2.21 relationship renders cleanly without edge compatibility errors', async ({ page }) => {
  const consoleErrors: string[] = [];
  const pageErrors: string[] = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') consoleErrors.push(msg.text());
  });
  page.on('pageerror', (err) => pageErrors.push(err.message));

  const source = [
    '@diagram erd',
    '@coralVersion "0.2.21"',
    'users entity as "Users" {',
    '  columns {',
    '    id uuid [pk] as "Primary key"',
    '    email varchar(255) [uk]',
    '  }',
    '}',
    'orders entity as "Orders" {',
    '  columns {',
    '    id uuid [pk]',
    '    user_id uuid [fk]',
    '  }',
    '}',
    'users ||--o{ orders as "places"',
    '',
  ].join('\n');

  await startCleanEditor(page);
  await openBuffer(page, { name: 'erd-slice50.coral', buffer: Buffer.from(source) });
  await waitForEditorSettled(page);

  const canvas = page.locator('.react-flow');
  await expect(canvas).toContainText('Users');
  await expect(canvas).toContainText('Orders');
  expect(await page.locator('[data-severity="error"]').count()).toBe(0);
  expect(await page.locator('[data-edge-status="incompatible"], [data-incompatible="true"]').count()).toBe(0);
  expect(pageErrors).toEqual([]);
  expect(consoleErrors).toEqual([]);
});

test('Slice 50: infrastructure/aiml Option B cards and 3-tier architecture card render cleanly', async ({ page }) => {
  const consoleErrors: string[] = [];
  const pageErrors: string[] = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') consoleErrors.push(msg.text());
  });
  page.on('pageerror', (err) => pageErrors.push(err.message));

  await startCleanEditor(page);

  await openBuffer(page, {
    name: 'aiml-slice50.coral',
    buffer: Buffer.from([
      '@diagram aiml',
      '@coralVersion "0.2.21"',
      'm model as "Embedder"',
      'g guardrail as "Safety Gate"',
      'm -> g',
      '',
    ].join('\n')),
  });
  await waitForEditorSettled(page);
  await expect(page.locator('.react-flow')).toContainText('Embedder');
  await expect(page.locator('.react-flow')).toContainText('Safety Gate');

  await openBuffer(page, {
    name: 'arch-slice50.coral',
    buffer: Buffer.from([
      '@diagram architecture',
      '@coralVersion "0.2.21"',
      'api service [technology: "Node 22", description: "Public HTTP gateway"] as "Orders API"',
      'db database [technology: "PostgreSQL 16", description: "Primary ledger"] as "Orders DB"',
      'api -> db as "SQL"',
      '',
    ].join('\n')),
  });
  await waitForEditorSettled(page);
  const canvas = page.locator('.react-flow');
  await expect(canvas).toContainText('Orders API');
  await expect(canvas).toContainText('Orders DB');

  expect(await page.locator('[data-severity="error"]').count()).toBe(0);
  expect(pageErrors).toEqual([]);
  expect(consoleErrors).toEqual([]);
});
