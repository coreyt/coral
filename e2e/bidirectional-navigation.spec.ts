import { expect, test, type Locator, type Page } from '@playwright/test';
import { openBuffer, startCleanEditor, waitForEditorSettled } from './support/user-journey.js';

function buildLargeNestedArchitectureSource(): string {
  const paddingLines = Array.from({ length: 45 }, (_, index) => `// padding comment line ${index + 1}`);
  return [
    '@diagram architecture',
    '@coralVersion "0.2.24"',
    'origin service as "Origin" @ (0, 0)',
    ...paddingLines,
    'platform group as "Platform" {',
    '  edge group as "Edge Tier" {',
    '    api service as "Orders API" @ (2600, 1800)',
    '    ingress service as "Ingress" @ (2600, 1980)',
    '  }',
    '  db database as "Orders DB" @ (3000, 1850)',
    '}',
    'ordersLink = platform.edge.api -> platform.db as "query"',
    'origin -> platform.edge.ingress as "route"',
  ].join('\n');
}

async function isElementInsideFlowViewport(page: Page, locator: Locator): Promise<boolean> {
  const flowBox = await page.locator('.react-flow').boundingBox();
  const targetBox = await locator.boundingBox();
  if (!flowBox || !targetBox || targetBox.width === 0 || targetBox.height === 0) return false;
  const cx = targetBox.x + targetBox.width / 2;
  const cy = targetBox.y + targetBox.height / 2;
  return cx >= flowBox.x && cx <= flowBox.x + flowBox.width
    && cy >= flowBox.y && cy <= flowBox.y + flowBox.height;
}

async function expectElementInsideFlowViewport(page: Page, locator: Locator): Promise<void> {
  await expect(locator).toBeVisible();
  await expect.poll(() => isElementInsideFlowViewport(page, locator), { timeout: 5000 }).toBe(true);
}

async function moveCaretToNeedle(editor: Locator, needle: string): Promise<number> {
  return editor.evaluate((element: HTMLTextAreaElement, search: string) => {
    const index = element.value.indexOf(search);
    if (index < 0) throw new Error(`Needle not found: ${search}`);
    element.focus();
    element.setSelectionRange(index, index);
    element.dispatchEvent(new Event('select', { bubbles: true }));
    return index;
  }, needle);
}

test('bidirectional navigation reveals off-screen nested nodes, groups, and edges and auto-expands collapsed source', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  const source = buildLargeNestedArchitectureSource();
  await startCleanEditor(page);
  await openBuffer(page, { name: 'bidirectional.coral', buffer: Buffer.from(source) });
  await waitForEditorSettled(page);

  const editor = page.getByLabel('DSL editor', { exact: true });
  await expect(editor).toHaveValue(source);

  const viewportTransform = () => page.locator('.react-flow__viewport').evaluate(
    (element: HTMLElement) => getComputedStyle(element).transform,
  );

  // Quiet-editing invariant: moving caret & typing comment never pan, highlight, or select canvas.
  const initialTransform = await viewportTransform();
  await moveCaretToNeedle(editor, 'api service as "Orders API" @ (2600, 1800)');
  await page.waitForTimeout(120);
  expect(await viewportTransform()).toBe(initialTransform);
  expect(await page.locator('.react-flow__node.selected, .react-flow__edge.selected').count()).toBe(0);
  expect(await page.locator('[data-coral-nav-highlight="true"]').count()).toBe(0);

  // Type a real comment line and confirm quiet editing holds across text input.
  await moveCaretToNeedle(editor, '// padding comment line 1');
  await editor.press('End');
  await editor.type(' quiet check');
  await page.waitForTimeout(300);
  expect(await viewportTransform()).toBe(initialTransform);
  expect(await page.locator('.react-flow__node.selected, .react-flow__edge.selected').count()).toBe(0);
  expect(await page.locator('[data-coral-nav-highlight="true"]').count()).toBe(0);
  const editedSource = await editor.inputValue();

  // Zoom in near origin so the distant nested cluster is genuinely off-screen.
  const flowBox = (await page.locator('.react-flow').boundingBox())!;
  await page.mouse.move(flowBox.x + 120, flowBox.y + 120);
  for (let i = 0; i < 6; i++) {
    await page.mouse.wheel(0, -400);
  }
  await page.waitForTimeout(150);
  const apiNode = page.locator('.react-flow__node[data-id="platform.edge.api"]');
  await expect.poll(() => isElementInsideFlowViewport(page, apiNode), { timeout: 3000 }).toBe(false);

  // 1) Show in Diagram for off-screen leaf node via header button.
  await moveCaretToNeedle(editor, 'api service as "Orders API" @ (2600, 1800)');
  await page.getByRole('button', { name: 'Show in Diagram', exact: true }).click();
  await expectElementInsideFlowViewport(page, apiNode);
  await expect(apiNode).toHaveClass(/selected/);
  await expect(apiNode).toBeFocused();
  await expect(editor).toHaveValue(editedSource);

  // 2) Show in Diagram for nested group via Alt+Shift+D from source textarea.
  await moveCaretToNeedle(editor, 'edge group as "Edge Tier"');
  await editor.press('Alt+Shift+D');
  const edgeGroup = page.locator('.react-flow__node[data-id="platform.edge"]');
  await expectElementInsideFlowViewport(page, edgeGroup);
  await expect(edgeGroup).toHaveClass(/selected/);
  await expect(editor).toHaveValue(editedSource);

  // 3) Show in Diagram for edge via Command Palette.
  await moveCaretToNeedle(editor, 'ordersLink = platform.edge.api');
  await page.keyboard.press('Control+k');
  const paletteInput = page.getByLabel('Search commands');
  await paletteInput.fill('Show in Diagram');
  await page.getByRole('option', { name: /Show in Diagram/ }).click();
  const ordersEdge = page.locator('.react-flow__edge[data-id="ordersLink"]');
  await expectElementInsideFlowViewport(page, ordersEdge);
  await expect(ordersEdge).toHaveClass(/selected/);
  await expect(editor).toHaveValue(editedSource);

  // 4) Collapse source pane, then Show in Source via node context menu auto-expands and scrolls.
  await page.keyboard.press('Control+b');
  await expect(page.locator('.coral-source-host')).toBeHidden();
  await apiNode.click({ button: 'right' });
  await page.getByRole('menuitem', { name: /Show in Source/ }).click();
  await expect(page.locator('.coral-source-host')).toBeVisible();
  await expect(editor).toBeFocused();
  const apiSelection = await editor.evaluate((el: HTMLTextAreaElement) => ({
    start: el.selectionStart,
    end: el.selectionEnd,
    scrollTop: el.scrollTop,
    selected: el.value.slice(el.selectionStart, el.selectionEnd),
  }));
  expect(apiSelection.scrollTop).toBeGreaterThan(0);
  expect(apiSelection.selected).toBe('api service as "Orders API" @ (2600, 1800)');
  await expect(editor).toHaveValue(editedSource);

  // 5) Show in Source via Inspector button.
  await page.getByRole('button', { name: 'Toggle Properties', exact: true }).or(
    page.getByRole('button', { name: /Properties|Inspector/i }).first(),
  ).click();
  await apiNode.click();
  await page.getByRole('button', { name: 'Show in Source', exact: true }).click();
  await expect(editor).toBeFocused();
  expect(await editor.evaluate((el: HTMLTextAreaElement) => el.value.slice(el.selectionStart, el.selectionEnd)))
    .toContain('api service');
  await expect(editor).toHaveValue(editedSource);

  // 6) Show in Source via edge context menu.
  await ordersEdge.click({ button: 'right' });
  await page.getByRole('menuitem', { name: /Show in Source/ }).click();
  await expect(editor).toBeFocused();
  expect(await editor.evaluate((el: HTMLTextAreaElement) => el.value.slice(el.selectionStart, el.selectionEnd)))
    .toContain('ordersLink');
  await expect(editor).toHaveValue(editedSource);

  // 7) Show in Source via Alt+Shift+S after collapsing source again.
  await page.locator('.coral-source-toggle').click();
  await expect(page.locator('.coral-source-host')).toBeHidden();
  await ordersEdge.focus();
  await page.keyboard.press('Alt+Shift+S');
  await expect(page.locator('.coral-source-host')).toBeVisible();
  await expect(editor).toBeFocused();
  expect(await editor.evaluate((el: HTMLTextAreaElement) => el.value.slice(el.selectionStart, el.selectionEnd)))
    .toContain('ordersLink');
  await expect(editor).toHaveValue(editedSource);
});

test('sequence diagram supports round-trip navigation for participant, message, and fragment', async ({ page }) => {
  const source = [
    '@diagram uml-sequence',
    'a participant as "Alice"',
    'b participant as "Bob"',
    'frag = alt "valid" {',
    '  m1 = a -#> b as "Request"',
    '} else "invalid" {',
    '  m2 = b -.-> a as "Retry"',
    '}',
  ].join('\n');

  await startCleanEditor(page);
  await openBuffer(page, { name: 'sequence-nav.coral', buffer: Buffer.from(source) });
  await waitForEditorSettled(page);

  const editor = page.getByLabel('DSL editor', { exact: true });
  await expect(editor).toHaveValue(source);

  // Source -> Diagram for fragment
  await moveCaretToNeedle(editor, 'frag = alt "valid"');
  await editor.press('Alt+Shift+D');
  const frag = page.locator('g[data-coral-fragment-frame="frag"]');
  await expect(frag).toHaveAttribute('aria-current', 'true');
  await expect(frag).toBeFocused();

  // Source -> Diagram for message
  await moveCaretToNeedle(editor, 'm2 = b -.-> a');
  await page.getByRole('button', { name: 'Show in Diagram', exact: true }).click();
  const msg = page.locator('g[data-coral-sequence-message="m2"]');
  await expect(msg).toHaveAttribute('aria-current', 'true');
  await expect(msg).toBeFocused();

  // Diagram -> Source for participant header via context menu
  const participantHeader = page.locator('g[data-coral-sequence-participant="b"] [data-coral-interaction-hit="b"]');
  await participantHeader.click({ button: 'right' });
  await page.getByRole('menuitem', { name: /Show in Source/ }).click();
  await expect(editor).toBeFocused();
  expect(await editor.evaluate((el: HTMLTextAreaElement) => el.value.slice(el.selectionStart, el.selectionEnd)))
    .toContain('b participant');
  await expect(editor).toHaveValue(source);
});
