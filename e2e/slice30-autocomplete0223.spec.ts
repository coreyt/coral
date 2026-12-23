import { expect, test } from '@playwright/test';
import { openBuffer, startCleanEditor } from './support/user-journey.js';

const UML_CLASS_SOURCE = [
  '@diagram uml-class',
  '@coralVersion "0.2.21"',
  'Order class as "Order"',
  'Item class as "Item"',
  '',
].join('\n');

test.describe('Slice 30: notation-aware configurable hybrid editor autocomplete', () => {
  test('contextual [ relation completion, no Enter hijack, Escape without sourceExitArmed, and Preferences auto-open toggle', async ({ page }) => {
    test.setTimeout(90_000);
    await startCleanEditor(page);
    await openBuffer(page, {
      name: 'autocomplete-uml.coral',
      buffer: Buffer.from(UML_CLASS_SOURCE),
    });

    const editor = page.getByLabel('DSL editor', { exact: true });
    await expect(editor).toHaveValue(UML_CLASS_SOURCE);
    await editor.click();
    await editor.evaluate((el: HTMLTextAreaElement) => {
      el.setSelectionRange(el.value.length, el.value.length);
    });

    // 1. Contextual `[` auto-open on an edge line opens passively (no pre-selected item)
    await page.keyboard.type('Order -> Item [');
    const listbox = page.getByRole('listbox', { name: 'Autocomplete suggestions' });
    await expect(listbox).toBeVisible();
    await expect(listbox.locator('[role="option"][data-autocomplete-label="association"]')).toBeVisible();
    await expect(listbox.locator('[role="option"][aria-selected="true"]')).toHaveCount(0);

    // 2. Escape dismisses autocomplete without arming sourceExitArmed Tab exit
    await page.keyboard.press('Escape');
    await expect(listbox).toHaveCount(0);
    await page.keyboard.press('Tab');
    await expect(editor).toBeFocused();

    // Clean back to `Order -> Item [` and type `comp` to filter relations passively
    await page.keyboard.press('Backspace');
    await page.keyboard.press('Backspace');
    await page.keyboard.type('comp');
    await expect(listbox).toBeVisible();
    await expect(listbox.locator('[role="option"][data-autocomplete-label="composition"]')).toBeVisible();

    // Passive Enter must NOT hijack newline: test Enter inserts newline and dismisses
    await page.keyboard.press('Enter');
    await expect(listbox).toHaveCount(0);
    await expect(editor).toHaveValue(`${UML_CLASS_SOURCE}Order -> Item [comp\n`);

    // Undo that newline, reopen explicitly with Ctrl+Space, and press Enter to accept `composition`
    await page.keyboard.press('Backspace');
    await page.keyboard.press('Control+Space');
    await expect(listbox).toBeVisible();
    const firstOption = listbox.locator('[role="option"]').first();
    await expect(firstOption).toHaveAttribute('aria-selected', 'true');
    await expect(firstOption).toHaveAttribute('data-autocomplete-label', 'composition');
    await page.keyboard.press('Enter');
    await expect(listbox).toHaveCount(0);
    await expect(editor).toHaveValue(`${UML_CLASS_SOURCE}Order -> Item [composition`);
    await page.keyboard.type(']\n');

    // 3. Disable auto-open in Preferences -> typing `[` no longer auto-opens, Ctrl+Space still works
    await page.getByRole('button', { name: 'Preferences', exact: true }).click();
    const preferences = page.getByRole('dialog', { name: 'Preferences' });
    await expect(preferences).toBeVisible();
    await expect(preferences.getByText('Ctrl+Space remains available when disabled')).toBeVisible();
    const autoOpenCheckbox = preferences.getByRole('checkbox', {
      name: 'Auto-open editor autocomplete while typing',
    });
    await expect(autoOpenCheckbox).toBeChecked();
    await autoOpenCheckbox.click();
    await expect(autoOpenCheckbox).not.toBeChecked();
    await page.getByLabel('Close preferences').click();
    await expect(preferences).toHaveCount(0);

    await editor.click();
    await editor.evaluate((el: HTMLTextAreaElement) => {
      el.setSelectionRange(el.value.length, el.value.length);
    });
    await page.keyboard.type('Order -- Item [dep');
    await expect(listbox).toHaveCount(0);

    // Explicit Ctrl+Space still opens even when auto-open is disabled, and Tab accepts immediately
    await page.keyboard.press('Control+Space');
    await expect(listbox).toBeVisible();
    await expect(listbox.locator('[role="option"]').first()).toHaveAttribute('data-autocomplete-label', 'dependency');
    await page.keyboard.press('Tab');
    await expect(listbox).toHaveCount(0);
    await expect(editor).toHaveValue(`${UML_CLASS_SOURCE}Order -> Item [composition]\nOrder -- Item [dependency`);
  });
});
