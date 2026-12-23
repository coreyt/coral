import { describe, expect, it } from 'vitest';
import { handleValidate } from '../src/tools/validate.js';

describe('coral_validate actionable Did you mean hints', () => {
  it('preserves parser relation hint for [http] -> [sync] in @diagram infrastructure', async () => {
    const content = [
      '@diagram infrastructure',
      '@coralVersion "0.2.21"',
      'web compute as "Web"',
      'api compute as "API"',
      'web -> api [http]',
    ].join('\n');
    const response = await handleValidate({ content });
    expect(response.isError).toBeFalsy();
    const diag = response.structuredContent.diagnostics.find(
      (d) => d.code === 'coral.relation.unknown',
    );
    expect(diag).toBeDefined();
    expect(diag?.hint).toBe('Did you mean "[sync]"?');
    expect(response.content[0]?.text).toContain('  Hint: Did you mean "[sync]"?');
  });

  it('preserves U1 symbol hint for unknown symbol in structuredContent and formatted text', async () => {
    const content = [
      '@diagram architecture',
      '@coralVersion "0.2.21"',
      'db service [symbol: "arch-databse"] as "DB"',
    ].join('\n');
    const response = await handleValidate({ content });
    expect(response.isError).toBe(true);
    const diag = response.structuredContent.diagnostics.find(
      (d) => d.code === 'coral.symbol.unknown',
    );
    expect(diag).toBeDefined();
    expect(diag?.hint).toBe('Did you mean "arch-database"?');
    expect(response.content[0]?.text).toContain('  Hint: Did you mean "arch-database"?');
  });

  it('preserves near-miss node-type warning hint without failing non-strict validation', async () => {
    const content = [
      '@diagram architecture',
      '@coralVersion "0.2.21"',
      'api servce as "API"',
    ].join('\n');
    const response = await handleValidate({ content });
    expect(response.isError).toBeFalsy();
    const diag = response.structuredContent.diagnostics.find(
      (d) => d.code === 'coral.node-type.unknown',
    );
    expect(diag).toBeDefined();
    expect(diag?.severity).toBe('warning');
    expect(diag?.hint).toBe('Did you mean "service"?');
    expect(response.content[0]?.text).toContain('  Hint: Did you mean "service"?');
  });

  it('supports opt-in repair on Coral DSL while keeping default repair: false byte-identical', async () => {
    const broken = [
      '@diagram architecture',
      '@coralVersion "0.2.21"',
      'api service as "API"',
      'db database as "DB"',
      'api -> db [data,]',
    ].join('\n');

    const defaultRes = await handleValidate({ content: broken });
    expect(defaultRes.isError).toBe(true);
    expect(defaultRes.structuredContent).not.toHaveProperty('repairedSource');
    expect(defaultRes.structuredContent).not.toHaveProperty('appliedFixes');

    const repairedRes = await handleValidate({ content: broken, repair: true });
    expect(repairedRes.isError).toBeUndefined();
    expect(repairedRes.content[0]?.text).toContain('Validation: valid coral-dsl');
    expect(repairedRes.content[0]?.text).toContain('Repair: applied 1 fix');
    expect(repairedRes.structuredContent).toMatchObject({
      repairedSource: expect.stringContaining('api -> db [data]'),
      appliedFixes: [expect.objectContaining({ defectType: 'trailing-comma' })],
      unresolved: [],
    });

    const unfixable = '@diagram architecture\n!!!unfixable!!!\n';
    const unfixableRes = await handleValidate({ content: unfixable, repair: true });
    expect(unfixableRes.isError).toBe(true);
    expect(unfixableRes.structuredContent).toMatchObject({
      repairedSource: unfixable,
      appliedFixes: [],
      unresolved: expect.arrayContaining([expect.objectContaining({ severity: 'error' })]),
    });
  });

  it('preserves source warnings alongside projection errors when sequence projection fails', async () => {
    const content = [
      '@diagram uml-sequence',
      '@coralVersion "0.2.21"',
      'a participant',
      'b participant',
      'a -> b [http] as "hello"',
      'note "broken" on ghost',
      '',
    ].join('\n');
    const response = await handleValidate({ content });
    expect(response.isError).toBe(true);
    expect(response.structuredContent.diagnostics).toContainEqual(expect.objectContaining({
      severity: 'warning',
      code: 'coral.relation.unknown',
    }));
    expect(response.structuredContent.diagnostics).toContainEqual(expect.objectContaining({
      severity: 'error',
      code: 'coral.sequence.note.target-unresolved',
    }));
  });
});
