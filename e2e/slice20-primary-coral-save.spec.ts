import { expect, test } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { openBuffer, openSavedDocument, saveSourceCoral, saveWorkspace, startCleanEditor, waitForEditorSettled } from './support/user-journey.js';

declare global {
  interface Window {
    __slice20PickerState?: {
      calls: number;
      writes: Array<{ handleName: string; text: string }>;
    };
    __slice20ClipboardText?: string;
  }
}

test('Slice 20: primary Save, Save As, Save Workspace, and Copy CLI Render Command work cleanly in Chromium', async ({ page }) => {
  test.setTimeout(90_000);
  await page.addInitScript(() => {
    window.__slice20ClipboardText = '';
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: {
        writeText: async (text: string) => {
          window.__slice20ClipboardText = text;
        },
      },
    });
  });

  await startCleanEditor(page);
  const archCoral = '@diagram architecture\napi service as "API"\ndb database as "DB"\napi -> db\n';
  await openBuffer(page, { name: 'orders-arch.coral', buffer: Buffer.from(archCoral) });
  const editor = page.getByLabel('DSL editor', { exact: true });
  await expect(editor).toHaveValue(archCoral);

  // Primary Save button downloads raw .coral preserving basename
  const saveButton = page.getByRole('button', { name: 'Save', exact: true });
  await expect(saveButton).toHaveAttribute('title', 'Save raw .coral source (Ctrl+S)');
  const firstSaved = await saveSourceCoral(page);
  expect(firstSaved.filename).toBe('orders-arch.coral');
  expect(firstSaved.text).toBe(archCoral);

  // Edit source -> dirty badge appears -> Ctrl+S downloads raw .coral and clears dirty state
  const editedCoral = `${archCoral}cache service as "Cache"\napi -> cache\n`;
  await editor.fill(editedCoral);
  await waitForEditorSettled(page);
  await expect(page.locator('.coral-unsaved--dirty')).toBeVisible();
  const ctrlSPending = page.waitForEvent('download');
  await page.keyboard.press('Control+s');
  const ctrlSDownload = await ctrlSPending;
  expect(ctrlSDownload.suggestedFilename()).toBe('orders-arch.coral');
  expect(await readFile((await ctrlSDownload.path())!, 'utf8')).toBe(editedCoral);
  await expect(page.locator('.coral-unsaved--dirty')).toHaveCount(0);

  // Save As (.coral) via More actions writes raw .coral
  await page.getByRole('button', { name: 'More actions' }).click();
  const saveAsPending = page.waitForEvent('download');
  await page.getByRole('menuitem', { name: 'Save As (.coral)', exact: true }).click();
  const saveAsDownload = await saveAsPending;
  expect(saveAsDownload.suggestedFilename()).toBe('orders-arch.coral');
  expect(await readFile((await saveAsDownload.path())!, 'utf8')).toBe(editedCoral);

  // Save Workspace (.coral.json) preserves full workspace JSON even for source-owned Coral
  const workspace = await saveWorkspace(page);
  expect(workspace.filename).toMatch(/\.coral\.json$/);
  expect(workspace.document.schemaVersion).toBe('1.0.0');
  expect(workspace.document.content).toEqual({
    format: 'dsl',
    dslType: 'coral',
    text: editedCoral,
  });

  // Copy CLI Render Command writes valid matching coral render command
  await page.getByRole('button', { name: 'More actions' }).click();
  await page.getByRole('menuitem', { name: 'Copy CLI Render Command', exact: true }).click();
  await expect.poll(() => page.evaluate(() => window.__slice20ClipboardText ?? ''))
    .toMatch(/^coral render --format svg --style (lowfi|hifi|anemone|parrotfish) --theme (light|dark).* 'orders-arch\.coral' > 'orders-arch\.svg'$/);

  // Reopening downloaded .coral file restores exact source
  await openBuffer(page, { name: 'temp.coral', buffer: Buffer.from('@diagram flowchart\ntemp process\n') });
  await openSavedDocument(page, firstSaved.path);
  await expect(editor).toHaveValue(archCoral);
});

test('Slice 20: FS Access handle reuse, AbortError cancel, SecurityError fallback, and handle reset work', async ({ page }) => {
  test.setTimeout(90_000);
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'webdriver', { configurable: true, get: () => false });
    const state = {
      calls: 0,
      writes: [] as Array<{ handleName: string; text: string }>,
    };
    window.__slice20PickerState = state;
    const makeHandle = (handleName: string, mode: 'ok' | 'stale-on-second' = 'ok') => {
      let writeCount = 0;
      return {
        name: handleName,
        async createWritable() {
          writeCount += 1;
          if (mode === 'stale-on-second' && writeCount >= 2) {
            throw new DOMException('Permission revoked', 'SecurityError');
          }
          let buf = '';
          return {
            async write(text: string) { buf = text; },
            async close() { state.writes.push({ handleName, text: buf }); },
          };
        },
      };
    };
    window.showSaveFilePicker = async () => {
      state.calls += 1;
      if (state.calls === 1) return makeHandle('first.coral', 'stale-on-second');
      if (state.calls === 2) throw new DOMException('Cancelled', 'AbortError');
      return makeHandle('second.coral');
    };
  });

  await startCleanEditor(page);
  const src1 = '@diagram architecture\napi service as "API"\n';
  await openBuffer(page, { name: 'first.coral', buffer: Buffer.from(src1) });
  const editor = page.getByLabel('DSL editor', { exact: true });
  await expect(editor).toHaveValue(src1);

  // 1. First Save invokes picker once and writes to handle
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  await expect.poll(() => page.evaluate(() => window.__slice20PickerState?.writes.length ?? 0)).toBe(1);
  expect(await page.evaluate(() => window.__slice20PickerState)).toEqual({
    calls: 1,
    writes: [{ handleName: 'first.coral', text: src1 }],
  });

  // 2. Edit and Save As -> AbortError leaves dirty state intact and calls no download
  const edit1 = '@diagram architecture\napi service as "Dirty"\n';
  await editor.fill(edit1);
  await waitForEditorSettled(page);
  await expect(page.locator('.coral-unsaved--dirty')).toBeVisible();
  const unexpectedDownload = page.waitForEvent('download', { timeout: 600 }).then(() => true, () => false);
  await page.getByRole('button', { name: 'More actions' }).click();
  await page.getByRole('menuitem', { name: 'Save As (.coral)', exact: true }).click();
  expect(await unexpectedDownload).toBe(false);
  expect(await page.evaluate(() => window.__slice20PickerState?.calls)).toBe(2);
  await expect(page.locator('.coral-unsaved--dirty')).toBeVisible();

  // 3. Stale handle write throws SecurityError -> seamless .coral Blob download fallback
  const fallbackDownloadPromise = page.waitForEvent('download');
  await page.keyboard.press('Control+s');
  const fallbackDownload = await fallbackDownloadPromise;
  expect(fallbackDownload.suggestedFilename()).toBe('first.coral');
  expect(await readFile((await fallbackDownload.path())!, 'utf8')).toBe(edit1);
  await expect(page.locator('.coral-unsaved--dirty')).toHaveCount(0);

  // 4. Opening another .coral document resets activeFileHandle so Save opens picker again
  const src2 = '@diagram architecture\ndb database as "DB"\n';
  await openBuffer(page, { name: 'second.coral', buffer: Buffer.from(src2) });
  await expect(editor).toHaveValue(src2);
  await page.keyboard.press('Control+s');
  await expect.poll(() => page.evaluate(() => window.__slice20PickerState?.calls ?? 0)).toBe(3);
  await expect.poll(() => page.evaluate(() => window.__slice20PickerState?.writes.length ?? 0)).toBe(2);
});

test('Slice 20: non-source-owned documents keep .coral.json Save and refuse Save As (.coral)', async ({ page }) => {
  test.setTimeout(90_000);
  await startCleanEditor(page);

  // Foreign Mermaid source keeps primary Save as .coral.json
  const mmd = 'flowchart LR\n  A[Alpha] --> B[Beta]\n';
  await openBuffer(page, { name: 'flow.mmd', buffer: Buffer.from(mmd) });
  const mmdDownloadPromise = page.waitForEvent('download');
  await page.keyboard.press('Control+s');
  const mmdDownload = await mmdDownloadPromise;
  expect(mmdDownload.suggestedFilename()).toMatch(/\.coral\.json$/);
  const mmdSaved = JSON.parse(await readFile((await mmdDownload.path())!, 'utf8'));
  expect(mmdSaved.content).toEqual({ format: 'dsl', dslType: 'mermaid', text: mmd });

  // Save As (.coral) refuses cleanly with no download
  const unexpectedMmdDownload = page.waitForEvent('download', { timeout: 600 }).then(() => true, () => false);
  await page.getByRole('button', { name: 'More actions' }).click();
  await page.getByRole('menuitem', { name: 'Save As (.coral)', exact: true }).click();
  expect(await unexpectedMmdDownload).toBe(false);
  await expect(page.locator('[role="status"][aria-live="polite"]').filter({
    hasText: 'Save As (.coral) requires editable Coral DSL source.',
  })).toHaveCount(1);

  // GraphIR interchange preview keeps primary Save as .coral.json
  await openBuffer(page, {
    name: 'graph.coral.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify({
      schemaVersion: '1.0.0',
      metadata: { name: 'Graph Doc', created: '2026-01-01T00:00:00.000Z', modified: '2026-01-01T00:00:00.000Z' },
      content: {
        format: 'graph-ir',
        graphIR: {
          version: '3.0.0',
          id: 'graph-doc',
          nodes: [{ id: 'api', type: 'service', label: 'API' }],
          edges: [],
        },
      },
      settings: { notation: 'architecture', layout: { algorithm: 'layered', direction: 'RIGHT' } },
    })),
  });
  await expect(page.getByRole('button', { name: 'Save', exact: true }))
    .toHaveAttribute('title', 'Save diagram as .coral.json file (Ctrl+S)');
  const graphDownloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  const graphDownload = await graphDownloadPromise;
  expect(graphDownload.suggestedFilename()).toMatch(/\.coral\.json$/);
});

test('Slice 20: Mermaid conversion surfaces categorized semantic/layout/cosmetic and info drops honestly', async ({ page }) => {
  test.setTimeout(90_000);
  await startCleanEditor(page);

  // 1. Lossy diagram with layout warning + info cosmetic CSS drop opens banner with categorized notes
  const lossyMermaid = [
    'flowchart LR',
    '  subgraph Core',
    '    direction TB',
    '    a[Alpha] --> b[Beta]',
    '  end',
    '  classDef hot fill:#f96,stroke:#333,color:#111,rx:6px',
    '  class a hot',
  ].join('\n');
  await openBuffer(page, { name: 'styled-sub.mmd', buffer: Buffer.from(lossyMermaid) });
  await page.getByRole('button', { name: 'Convert to Editable Coral' }).click();

  const banner = page.getByTestId('mermaid-conversion-banner');
  await expect(banner).toBeVisible();
  await expect(banner).toContainText('1 layout');
  await expect(banner).toContainText('cosmetic');
  await expect(banner).toContainText('info');
  await expect(banner).toContainText('Layout');
  await expect(banner).toContainText('Cosmetic');
  await expect(banner).not.toContainText('0 loss');

  await page.getByRole('button', { name: 'Convert Anyway (flowchart)' }).click();
  await waitForEditorSettled(page);
  await expect(page.getByRole('radio', { name: 'Coral' })).toBeChecked();

  // Diagnostics drawer shows warning AND info drops cleanly
  const diagTab = page.getByRole('tab', { name: /^Diagnostics/ });
  await diagTab.click();
  const bottomPanel = page.getByTestId('bottom-panel');
  await expect(bottomPanel).toContainText('mermaid.flowchart.subgraph-direction.dropped');
  await expect(bottomPanel).toContainText('mermaid.style.property.dropped');

  // After conversion, primary Save now writes raw .coral
  const convertedCoral = await saveSourceCoral(page);
  expect(convertedCoral.text).toContain('@diagram flowchart');

  // 2. info-only Mermaid conversion still surfaces cosmetic count and info diagnostic in Diagnostics tab
  const infoOnlyMermaid = [
    'flowchart LR',
    '  a[Alpha] --> b[Beta]',
    '  classDef hot fill:#f96,stroke:#333,color:#111,rx:6px',
    '  class a hot',
  ].join('\n');
  await openBuffer(page, { name: 'info-css.mmd', buffer: Buffer.from(infoOnlyMermaid) });
  await page.getByRole('button', { name: 'Convert to Editable Coral' }).click();
  await waitForEditorSettled(page);
  await expect(page.getByRole('radio', { name: 'Coral' })).toBeChecked();
  await expect(page.locator('[role="status"][aria-live="polite"]').filter({
    hasText: /cosmetic notes/i,
  })).toHaveCount(1);
  await expect(diagTab).toContainText(/\([1-9]\d*\)/);
  await diagTab.click();
  await expect(bottomPanel).toContainText('ℹ');
});
