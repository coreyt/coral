import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { canvasGeometry, waitForEditorSettled } from './support/user-journey.js';

const version = JSON.parse(readFileSync('package.json', 'utf8')).version as string;
const readExample = (file: string) =>
  readFileSync(`packages/diagram-editor/src/example-sources/${file}.coral`, 'utf8');

async function readZoomPercent(page: Page): Promise<number> {
  const text = await page.getByLabel('Current zoom').textContent();
  return Number.parseInt((text ?? '').replace('%', ''), 10);
}

test.describe('Slice 40 deep links and lightweight cue', () => {
  test.use({ storageState: { cookies: [], origins: [] } });

  test('opens ?example=order-service&catalog=1.0.0 directly in anemone with pinned reflow and cue', async ({ page }) => {
    const source = readExample('order-service');
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/coral/?example=order-service&catalog=1.0.0');
    await waitForEditorSettled(page);

    await expect(page.getByRole('dialog', { name: 'Welcome to Coral' })).toHaveCount(0);
    const cue = page.getByRole('region', { name: 'Deep-link guidance' });
    await expect(cue).toBeVisible();
    await expect(cue).toContainText('An order, from request to storage');

    const editor = page.getByLabel('DSL editor', { exact: true });
    await expect(editor).toHaveValue(source);
    await expect(page.getByRole('combobox', { name: 'Diagram style' })).toHaveValue('anemone');

    const storage = await page.evaluate((key) => ({
      recovery: localStorage.getItem('coral-diagram-recovery'),
      welcomeSeen: localStorage.getItem(key),
    }), `coral-welcome-seen:${version}`);
    expect(storage.recovery).toBeNull();
    expect(storage.welcomeSeen).toBeNull();

    // Bottom panel remains collapsed and cue sits inside #canvas above .coral-canvas-stage.
    const layoutMetrics = await page.evaluate(() => {
      const bottom = document.getElementById('bottom')!.getBoundingClientRect();
      const canvasPanel = document.getElementById('canvas')!;
      const cueEl = document.querySelector<HTMLElement>('.coral-notice--cue')!;
      const stageEl = document.querySelector<HTMLElement>('.coral-canvas-stage')!;
      return {
        bottomHeight: bottom.height,
        cueInCanvas: canvasPanel.contains(cueEl),
        cueAboveStage: cueEl.getBoundingClientRect().bottom <= stageEl.getBoundingClientRect().top + 1,
      };
    });
    expect(layoutMetrics.bottomHeight).toBeLessThanOrEqual(32);
    expect(layoutMetrics.cueInCanvas).toBe(true);
    expect(layoutMetrics.cueAboveStage).toBe(true);

    // Initial fitView caps zoom <= 100% and keeps nodes clear of overlays.
    await expect.poll(() => readZoomPercent(page)).toBeLessThanOrEqual(100);
    expect(await readZoomPercent(page)).toBeGreaterThan(20);
    const obstructed = await page.evaluate(() => {
      const rect = (sel: string) => document.querySelector(sel)?.getBoundingClientRect();
      const overlays = [
        rect('[aria-label="Canvas controls"]'),
        rect('.react-flow__minimap'),
        rect('[aria-label="Properties panel"]'),
        rect('[data-coral-canvas-overlay="style"]'),
        rect('.coral-notice--cue'),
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

    const beforePositions = await canvasGeometry(page);
    expect(Object.keys(beforePositions).sort()).toEqual(['api', 'client', 'orders', 'worker']);

    // Uncomment the dead-letter queue lines and reflow via the cue button.
    const uncommented = source.replace(/^\/\/ /gm, '');
    await editor.fill(uncommented);
    await expect(page.locator('.react-flow__node')).toHaveCount(5);
    await waitForEditorSettled(page);
    await cue.getByRole('button', { name: 'Reflow', exact: true }).click();
    await waitForEditorSettled(page);

    const afterPositions = await canvasGeometry(page);
    expect(afterPositions.client).toEqual(beforePositions.client);
    expect(afterPositions.api).toEqual(beforePositions.api);
    expect(afterPositions.orders).toEqual(beforePositions.orders);
    expect(afterPositions.dlq).toBeDefined();
    expect(afterPositions.dlq!.y).toBeGreaterThan(afterPositions.worker!.y);
  });

  test('preserves <= 12-Tab reachability while cue is visible and restores focus on keyboard Dismiss', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/coral/?example=infrastructure&catalog=1.0.0');
    await waitForEditorSettled(page);

    const cue = page.getByRole('region', { name: 'Deep-link guidance' });
    await expect(cue).toBeVisible();
    await expect(page.locator('.react-flow__node').first()).toBeVisible();
    // Cue must not steal focus into itself on mount.
    expect(await page.evaluate(() => Boolean(document.activeElement?.closest('.coral-notice--cue')))).toBe(false);

    await page.getByLabel('Document name').focus();
    const reached: string[] = [];
    for (let i = 0; i < 12; i += 1) {
      await page.keyboard.press('Tab');
      reached.push(await page.evaluate(() => document.activeElement?.tagName ?? ''));
    }
    expect(reached).toContain('TEXTAREA');

    const dismiss = cue.getByRole('button', { name: 'Dismiss notice' });
    await dismiss.focus();
    await page.keyboard.press('Enter');
    await expect(cue).toHaveCount(0);
    await expect(page.getByLabel('DSL editor', { exact: true })).toBeFocused();
  });

  test('opens ?entry=mermaid-paste with 0 parse errors and ?entry=mermaid-paste&sample=sequence with 1-click convert and Undo', async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem('coral.workspace.v1', JSON.stringify({
        version: 1,
        sourceWidthPercent: 26,
        propertiesWidthPx: 320,
        bottomHeightPx: 220,
        inspectorOpen: false,
        bottomCollapsed: true,
        sourceCollapsed: true,
        bottomTab: 'diagnostics',
        propertiesTab: 'selection',
      }));
    });
    await page.setViewportSize({ width: 1280, height: 800 });

    await page.goto('/coral/?entry=mermaid-paste');
    await waitForEditorSettled(page);
    await expect(page.getByRole('dialog', { name: 'Welcome to Coral' })).toHaveCount(0);
    const editor = page.getByLabel('DSL editor', { exact: true });
    await expect(editor).toBeVisible();
    await expect(editor).toHaveValue('');
    await expect(page.getByRole('tab', { name: /^Diagnostics$/ })).toBeVisible();
    await expect(page.getByRole('radio', { name: 'Mermaid' })).toHaveAttribute('aria-checked', 'true');

    // Sequence sample must remain Mermaid (not auto-converted) even when #source was previously collapsed.
    await page.goto('/coral/?entry=mermaid-paste&sample=sequence');
    await waitForEditorSettled(page);
    await expect(editor).toBeVisible();
    await expect(editor).toHaveValue(/sequenceDiagram/);
    await expect(page.getByRole('radio', { name: 'Mermaid' })).toHaveAttribute('aria-checked', 'true');

    const externalRequests: string[] = [];
    page.on('request', (req) => {
      if (!req.url().startsWith('http://127.0.0.1:')) externalRequests.push(req.url());
    });

    const cue = page.getByRole('region', { name: 'Deep-link guidance' });
    await cue.getByRole('button', { name: 'Convert to Editable Coral', exact: true }).click();
    await waitForEditorSettled(page);

    await expect(editor).toHaveValue(/@diagram uml-sequence/);
    await expect(cue).toHaveCount(0);
    await expect(editor).toBeFocused();
    expect(externalRequests).toEqual([]);

    // Sequence diagrams use SequencePane (Command Palette / Ctrl+Z outside textarea for Undo).
    await page.keyboard.press('Control+k');
    await page.getByLabel('Search commands').fill('Undo');
    await page.getByRole('option', { name: /^Undo/ }).click();
    await waitForEditorSettled(page);
    await expect(editor).toHaveValue(/sequenceDiagram/);
  });

  test('protects coral-diagram-recovery when recovery data exists across deep links', async ({ page }) => {
    const draft = '@diagram flowchart\nrecovered process as "Keep this draft"\n';
    const recoveryPayload = JSON.stringify({
      timestamp: Date.now(),
      documentName: 'Keep this draft',
      dslType: 'coral',
      dsl: draft,
      notation: 'flowchart',
      nodePositions: {},
    });

    await page.goto('/coral/');
    await page.evaluate((payload) => {
      localStorage.setItem('coral-diagram-recovery', payload);
    }, recoveryPayload);

    await page.goto('/coral/?entry=mermaid-paste&sample=flowchart');
    const welcome = page.getByRole('dialog', { name: 'Welcome to Coral' });
    await expect(welcome).toBeVisible();
    await expect(page.getByRole('button', { name: 'Recover your work' })).toBeFocused();
    expect(await page.evaluate(() => localStorage.getItem('coral-diagram-recovery'))).toBe(recoveryPayload);

    await page.getByRole('button', { name: 'Open requested example' }).click();
    await expect(welcome).toHaveCount(0);
    await expect(page.getByLabel('DSL editor', { exact: true })).toHaveValue(/flowchart LR/);
    expect(await page.evaluate(() => localStorage.getItem('coral-diagram-recovery'))).toBe(recoveryPayload);

    await page.getByRole('button', { name: 'Restore recovered diagram' }).click();
    await waitForEditorSettled(page);
    await expect(page.getByLabel('DSL editor', { exact: true })).toHaveValue(draft);
    await expect(page.getByRole('region', { name: 'Deep-link guidance' })).toHaveCount(0);
  });

  test('refuses invalid, retired, and raw-payload queries safely without mutating source', async ({ page }) => {
    const startupFlowchart = readExample('flowchart');
    for (const query of [
      'example=erd&catalog=1.0.0',
      'entry=mermaid-paste&sample=evil',
      'example=order-service&catalog=1.0.0&dsl=evil',
    ]) {
      await page.goto(`/coral/?${query}`);
      const welcome = page.getByRole('dialog', { name: 'Welcome to Coral' });
      await expect(welcome).toBeVisible();
      await expect(welcome.getByRole('alert')).toContainText('Your current work is unchanged.');
      await expect(welcome.getByRole('button', { name: 'Open requested example' })).toHaveCount(0);
      await expect(page.getByLabel('DSL editor', { exact: true })).toHaveValue(startupFlowchart);
    }
  });

  test('opens 0.2.14 and 0.2.17 catalog examples directly in anemone', async ({ page }) => {
    for (const id of ['infrastructure', 'crows-foot-erd', 'uml-state']) {
      await page.goto(`/coral/?example=${id}&catalog=1.0.0`);
      await waitForEditorSettled(page);
      await expect(page.getByRole('dialog', { name: 'Welcome to Coral' })).toHaveCount(0);
      await expect(page.getByRole('combobox', { name: 'Diagram style' })).toHaveValue('anemone');
      await expect(page.locator('.react-flow__node').first()).toBeVisible();
    }
  });

  test('supports Escape dismissal with viewport re-fit and Ctrl+K My Icons focus restoration (Slice 52)', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/coral/?example=infrastructure&catalog=1.0.0');
    await waitForEditorSettled(page);

    const cue = page.getByRole('region', { name: 'Deep-link guidance' });
    await expect(cue).toBeVisible();
    await expect(page.locator('.react-flow__node').first()).toBeVisible();

    const beforeMetrics = await page.evaluate(() => {
      const flow = document.querySelector<HTMLElement>('.react-flow')!;
      const viewport = document.querySelector<HTMLElement>('.react-flow__viewport')!;
      return {
        flowHeight: flow.getBoundingClientRect().height,
        transform: viewport.style.transform,
      };
    });

    // Pressing Escape inside the cue dismisses it, restores focus to DSL editor, and re-fits viewport
    await cue.getByRole('button', { name: 'Open Welcome and Examples' }).focus();
    await page.keyboard.press('Escape');
    await expect(cue).toHaveCount(0);
    await expect(page.getByLabel('DSL editor', { exact: true })).toBeFocused();

    await expect.poll(async () => page.evaluate(() => {
      const flow = document.querySelector<HTMLElement>('.react-flow')!;
      return flow.getBoundingClientRect().height;
    })).toBeGreaterThan(beforeMetrics.flowHeight + 1);

    await expect.poll(async () => page.evaluate(() => {
      const viewport = document.querySelector<HTMLElement>('.react-flow__viewport')!;
      return viewport.style.transform;
    })).not.toBe(beforeMetrics.transform);
    expect(await readZoomPercent(page)).toBeLessThanOrEqual(100);

    // Ctrl+K -> My Icons opens dialog and restores focus to prior invoker on Escape
    const docName = page.getByLabel('Document name');
    await docName.focus();
    await page.keyboard.press('Control+k');
    await page.getByLabel('Search commands').fill('My Icons');
    await page.getByRole('option', { name: /^My Icons/ }).click();
    const myIconsDialog = page.getByRole('dialog', { name: 'My Icons' });
    await expect(myIconsDialog).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(myIconsDialog).toHaveCount(0);
    await expect(docName).toBeFocused();
  });
});
