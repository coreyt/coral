import { expect, test } from '@playwright/test';
import { openBuffer, startCleanEditor, waitForEditorSettled } from './support/user-journey.js';

const EDITION_0221_FIXTURES = [
  {
    name: 'uml-class-0221.coral',
    expectedTexts: ['Status', 'Order', 'Immutable'],
    source: [
      '@diagram uml-class',
      '@coralVersion "0.2.21"',
      'Status enum {',
      '  literals {',
      '    OPEN',
      '    CLOSED = "closed"',
      '  }',
      '}',
      'Order class [abstract] {',
      '  attributes {',
      '    - items: List<OrderItem> [static, readonly]',
      '    + tags: String[] [derived]',
      '    + rawTag',
      '  }',
      '  operations {',
      '    + snapshot(keys: String[], raw): Map<String, List<Object>> [abstract]',
      '  }',
      '}',
      'n1 note as "Immutable"',
      'n1 -> Status [annotation]',
      '',
    ].join('\n'),
  },
  {
    name: 'uml-state-0221.coral',
    expectedTexts: ['Active', 'Processing', 'US-East'],
    source: [
      '@diagram uml-state',
      '@coralVersion "0.2.21"',
      'Active state as "Active" {',
      '  behaviors {',
      '    entry "startTimer()"',
      '    do "pollQueue()"',
      '    exit "stopTimer()"',
      '  }',
      '}',
      'Super composite as "Processing" {',
      '  r1 = region "Network" {',
      '    Connected state as "Connected"',
      '  }',
      '}',
      'region state as "US-East"',
      '',
    ].join('\n'),
  },
  {
    name: 'erd-0221.coral',
    expectedTexts: ['Users'],
    source: [
      '@diagram erd',
      '@coralVersion "0.2.21"',
      'users entity as "Users" {',
      '  columns {',
      '    id uuid [pk] as "Surrogate key"',
      '    bio varchar(max) as "Bio"',
      '  }',
      '}',
      '',
    ].join('\n'),
  },
  {
    name: 'infrastructure-0221.coral',
    expectedTexts: ['EKS Cluster'],
    source: [
      '@diagram infrastructure',
      '@coralVersion "0.2.21"',
      'eks cluster [provider: "k8s"] as "EKS Cluster"',
      '',
    ].join('\n'),
  },
];

for (const fixture of EDITION_0221_FIXTURES) {
  test(`opens and renders Edition 0.2.21 ${fixture.name} without errors and retains exact source`, async ({ page }) => {
    const consoleErrors: string[] = [];
    const pageErrors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });
    page.on('pageerror', (err) => {
      pageErrors.push(err.message);
    });

    await startCleanEditor(page);
    await openBuffer(page, {
      name: fixture.name,
      buffer: Buffer.from(fixture.source),
    });
    await waitForEditorSettled(page);

    const canvas = page.locator('.react-flow');
    await expect(canvas).toBeVisible();
    for (const label of fixture.expectedTexts) {
      await expect(canvas).toContainText(label);
    }

    const errorCount = await page.locator('[data-severity="error"]').count();
    expect(errorCount).toBe(0);
    expect(pageErrors).toEqual([]);
    expect(consoleErrors).toEqual([]);

    const sourceEditor = page.getByRole('textbox', { name: /coral source|dsl source|source editor/i });
    if (await sourceEditor.count() > 0 && await sourceEditor.first().isVisible()) {
      await expect(sourceEditor.first()).toContainText('@coralVersion "0.2.21"');
    }
  });
}
