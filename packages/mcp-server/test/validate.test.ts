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
});
