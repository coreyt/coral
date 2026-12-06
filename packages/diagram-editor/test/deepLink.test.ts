import { describe, expect, it } from 'vitest';
import manifest from '../src/example-sources/catalog.json';
import { mermaidEntryHref } from '../src/exampleCatalog.mjs';
import { MERMAID_PASTE_SAMPLES, parseStartupDeepLink } from '../src/deepLink';
import { transpileAndVerifyMermaidToCoral } from '@coral-viz/render';
import { parseMermaid } from '@coral-viz/language';

describe('parseStartupDeepLink (OWASP allowlist URL parser)', () => {
  it('returns none when no deep-link parameters are present and ignores unrelated dev flags', () => {
    expect(parseStartupDeepLink('', manifest)).toEqual({ kind: 'none' });
    expect(parseStartupDeepLink('?controlled-provider=1&online=0.2.6', manifest)).toEqual({ kind: 'none' });
  });

  it('resolves valid ?example=<id>&catalog=1.0.0 deep links against the catalog', () => {
    const parsed = parseStartupDeepLink('?example=order-service&catalog=1.0.0', manifest);
    expect(parsed.kind).toBe('example');
    if (parsed.kind === 'example') {
      expect(parsed.entry.id).toBe('order-service');
      expect(parsed.entry.notation).toBe('architecture');
    }

    for (const id of ['infrastructure', 'crows-foot-erd', 'uml-state']) {
      const result = parseStartupDeepLink(`?example=${id}&catalog=1.0.0`, manifest);
      expect(result.kind, id).toBe('example');
    }
  });

  it('resolves ?entry=mermaid-paste with empty buffer when sample is omitted', () => {
    expect(parseStartupDeepLink('?entry=mermaid-paste', manifest)).toEqual({
      kind: 'mermaid-paste',
      sampleId: null,
      source: '',
    });
    expect(mermaidEntryHref(undefined, '/coral/')).toBe('/coral/?entry=mermaid-paste');
  });

  it.each(['flowchart', 'sequence', 'erd', 'state'] as const)(
    'resolves ?entry=mermaid-paste&sample=%s to a verified, lossless Mermaid starter',
    (sampleId) => {
      const parsed = parseStartupDeepLink(`?entry=mermaid-paste&sample=${sampleId}`, manifest);
      expect(parsed).toEqual({
        kind: 'mermaid-paste',
        sampleId,
        source: MERMAID_PASTE_SAMPLES[sampleId],
      });
      expect(mermaidEntryHref(sampleId, '/coral/')).toBe(`/coral/?entry=mermaid-paste&sample=${sampleId}`);
      const pm = parseMermaid(MERMAID_PASTE_SAMPLES[sampleId]);
      expect(pm.errors).toEqual([]);
      const transpiled = transpileAndVerifyMermaidToCoral(MERMAID_PASTE_SAMPLES[sampleId]);
      expect(transpiled.ok).toBe(true);
      expect(transpiled.lossSummary.lossy).toBe(false);
    },
  );

  it.each([
    'catalog=1.0.0',
    'example=order-service',
    'example=order-service&catalog=99.0.0',
    'example=missing&catalog=1.0.0',
    'example=erd&catalog=1.0.0',
    'entry=unknown',
    'entry=mermaid-paste&sample=evil',
    'entry=mermaid-paste&sample=',
    'sample=flowchart',
    'example=order-service&catalog=1.0.0&entry=mermaid-paste',
    'example=order-service&catalog=1.0.0&example=aiml',
    'entry=mermaid-paste&entry=mermaid-paste',
    'dsl=flowchart%20LR',
    'code=malicious',
    'source=malicious',
    'graph=%7B%7D',
    'example=order-service&catalog=1.0.0&dsl=override',
    'entry=mermaid-paste&code=override',
    'DSL=evil',
  ])('fails closed on invalid, retired, conflicting, or raw-payload query %s', (query) => {
    const parsed = parseStartupDeepLink(`?${query}`, manifest);
    expect(parsed.kind).toBe('error');
    if (parsed.kind === 'error') {
      expect(parsed.message).toContain('Your current work is unchanged.');
    }
  });

  it('rejects hash-encoded raw DSL or graph payloads', () => {
    expect(parseStartupDeepLink('', manifest, '#dsl=flowchart%20LR').kind).toBe('error');
    expect(parseStartupDeepLink('', manifest, '#graph={}').kind).toBe('error');
    expect(parseStartupDeepLink('', manifest, '#canvas').kind).toBe('none');
  });
});
