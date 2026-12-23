import { deflateRawSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import manifest from '../src/example-sources/catalog.json';
import { mermaidEntryHref } from '../src/exampleCatalog.mjs';
import {
  MAX_CORAL_DEEPLINK_ENCODED_CHARS,
  MAX_CORAL_DEEPLINK_RAW_BYTES,
  MERMAID_PASTE_SAMPLES,
  decodeCoralDeepLinkPayload,
  encodeCoralDeepLinkUrl,
  parseStartupDeepLink,
} from '../src/deepLink';
import { transpileAndVerifyMermaidToCoral } from '@coral-viz/render';
import { parseMermaid } from '@coral-viz/language';

describe('parseStartupDeepLink (OWASP allowlist URL parser)', () => {
  it('returns none when no deep-link parameters are present and ignores unrelated dev flags', () => {
    expect(parseStartupDeepLink('', manifest)).toEqual({ kind: 'none' });
    expect(parseStartupDeepLink('?controlled-provider=1&online=0.2.6', manifest)).toEqual({ kind: 'none' });
    const withFlags = parseStartupDeepLink('?example=order-service&catalog=1.0.0&controlled-provider=1&online=0.2.6', manifest);
    expect(withFlags.kind).toBe('example');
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
    'foo=bar',
    'example=order-service&catalog=1.0.0&foo=bar',
    'entry=mermaid-paste&extra=1',
    'EXAMPLE=order-service&catalog=1.0.0',
    'example=order-service&catalog=1.0.0&EXAMPLE=aiml',
    'entry=mermaid-paste&ENTRY=mermaid-paste',
    'online=0.2.6&ONLINE=0.2.7',
    'online=0.2.6&online=0.2.7',
  ])('fails closed on invalid, retired, conflicting, or raw-payload query %s', (query) => {
    const parsed = parseStartupDeepLink(`?${query}`, manifest);
    expect(parsed.kind).toBe('error');
    if (parsed.kind === 'error') {
      expect(parsed.message).toContain('Your current work is unchanged.');
    }
  });

  it('rejects hash-encoded raw DSL or graph payloads including percent-encoded and malformed hashes', () => {
    expect(parseStartupDeepLink('', manifest, '#dsl=flowchart%20LR').kind).toBe('error');
    expect(parseStartupDeepLink('', manifest, '#graph={}').kind).toBe('error');
    expect(parseStartupDeepLink('', manifest, '#%64sl=flowchart%20LR').kind).toBe('error');
    expect(parseStartupDeepLink('', manifest, '#foo=1&%67raph={}').kind).toBe('error');
    expect(parseStartupDeepLink('', manifest, '#%3Fcode=1').kind).toBe('error');
    expect(parseStartupDeepLink('', manifest, '#%ZZ').kind).toBe('error');
    expect(parseStartupDeepLink('', manifest, '#%64sl=%ZZ').kind).toBe('error');
    expect(parseStartupDeepLink('', manifest, '#canvas').kind).toBe('none');
  });
});

function nodeBase64Url(bytes: Uint8Array): string {
  return Buffer.from(bytes)
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/g, '');
}

describe('#coral=v1. deep-link parser, encoder, and streaming anti-zip-bomb decoder', () => {
  it('recognizes valid #coral=v1.<base64url> hashes and preserves dev flags', () => {
    const parsed = parseStartupDeepLink('', manifest, '#coral=v1.abcDEF_012-9');
    expect(parsed).toEqual({ kind: 'coral-encoded', encoded: 'abcDEF_012-9' });

    const withDevFlag = parseStartupDeepLink('?controlled-provider=1', manifest, '#coral=v1.abcDEF_012-9');
    expect(withDevFlag).toEqual({ kind: 'coral-encoded', encoded: 'abcDEF_012-9' });
  });

  it('rejects invalid versions, oversize hashes, illegal characters, and conflicting query params', () => {
    const oversize = 'a'.repeat(MAX_CORAL_DEEPLINK_ENCODED_CHARS + 1);
    for (const [search, hash] of [
      ['', '#coral='],
      ['', '#coral=v1.'],
      ['', '#coral=v2.abc123'],
      ['', `#coral=v1.${oversize}`],
      ['', '#coral=v1.abc+def'],
      ['', '#coral=v1.abc/def='],
      ['', '#coral=v1.abc%20def'],
      ['', '#CORAL=v1.abc123'],
      ['?example=order-service&catalog=1.0.0', '#coral=v1.abc123'],
      ['?entry=mermaid-paste', '#coral=v1.abc123'],
      ['?sample=flowchart', '#coral=v1.abc123'],
      ['?catalog=1.0.0', '#coral=v1.abc123'],
    ] as const) {
      const parsed = parseStartupDeepLink(search, manifest, hash);
      expect(parsed.kind, `${search}${hash}`).toBe('error');
      if (parsed.kind === 'error') {
        expect(parsed.message).toContain('Your current work is unchanged.');
      }
    }
  });

  it('round-trips encodeCoralDeepLinkUrl and decodeCoralDeepLinkPayload cleanly including UTF-8', async () => {
    const sample = [
      '@diagram architecture',
      '@coralVersion "0.2.21"',
      'api service as "Orders — API ✓"',
      'db database as "Base de données"',
      'api -> db [reads]',
      '',
    ].join('\n');

    const encoded = await encodeCoralDeepLinkUrl(sample, 'https://coreyt.github.io/coral/');
    expect(encoded.ok).toBe(true);
    if (!encoded.ok) return;
    expect(encoded.url.startsWith('https://coreyt.github.io/coral/#coral=v1.')).toBe(true);

    const hash = encoded.url.slice(encoded.url.indexOf('#'));
    const parsed = parseStartupDeepLink('', manifest, hash);
    expect(parsed.kind).toBe('coral-encoded');
    if (parsed.kind !== 'coral-encoded') return;

    const decoded = await decodeCoralDeepLinkPayload(parsed.encoded);
    expect(decoded).toEqual({ ok: true, source: sample });
  });

  it('decodes CLI-encoded payloads produced with node:zlib deflateRawSync (CLI-to-browser parity)', async () => {
    const cliSource = [
      '@diagram flowchart',
      '@coralVersion "0.2.21"',
      'start terminal [variant: "start"] as "Start"',
      'work process as "Process"',
      'start -> work',
      '',
    ].join('\n');
    const compressed = deflateRawSync(Buffer.from(cliSource, 'utf8'), { level: 9 });
    const payload = nodeBase64Url(compressed);

    const decoded = await decodeCoralDeepLinkPayload(payload);
    expect(decoded).toEqual({ ok: true, source: cliSource });
  });

  it('aborts zip-bomb payloads exceeding 64 KiB decompressed bytes via streaming byte counter', async () => {
    // 70 KiB of spaces compresses to < 120 bytes in deflate-raw (well below the 8 KiB encoded cap!)
    const bombBytes = Buffer.alloc(MAX_CORAL_DEEPLINK_RAW_BYTES + 4096, 0x41);
    const compressed = deflateRawSync(bombBytes, { level: 9 });
    const payload = nodeBase64Url(compressed);
    expect(payload.length).toBeLessThan(200);

    const decoded = await decodeCoralDeepLinkPayload(payload);
    expect(decoded.ok).toBe(false);
    if (!decoded.ok) {
      expect(decoded.message).toMatch(/64 KiB|size limit/i);
      expect(decoded.message).toContain('Your current work is unchanged.');
    }
  });

  it('rejects corrupted deflate streams, truncated deflate, invalid base64url length, invalid UTF-8, NUL bytes, empty payloads, unsafe editor URLs, and > 8 KiB encoded outputs', async () => {
    // Invalid base64url length (% 4 === 1)
    expect((await decodeCoralDeepLinkPayload('abcde')).ok).toBe(false);

    // Corrupted deflate bytes
    const corrupted = await decodeCoralDeepLinkPayload(nodeBase64Url(Uint8Array.from([0xff, 0x00, 0xfe, 0x01])));
    expect(corrupted.ok).toBe(false);

    // Truncated deflate stream
    const validCompressed = deflateRawSync(Buffer.from('@diagram flowchart\na process as "Alpha"\nb process as "Beta"\na -> b\n', 'utf8'));
    const truncated = nodeBase64Url(validCompressed.subarray(0, Math.max(1, validCompressed.length - 4)));
    expect((await decodeCoralDeepLinkPayload(truncated)).ok).toBe(false);

    // Trailing garbage after deflate stream
    const trailingGarbage = nodeBase64Url(Buffer.concat([validCompressed, Buffer.from([0xde, 0xad, 0xbe, 0xef])]));
    expect((await decodeCoralDeepLinkPayload(trailingGarbage)).ok).toBe(false);

    // Invalid UTF-8
    const invalidUtf8 = nodeBase64Url(deflateRawSync(Uint8Array.from([0xff, 0xfe, 0xfd])));
    expect((await decodeCoralDeepLinkPayload(invalidUtf8)).ok).toBe(false);

    // NUL byte
    const withNul = nodeBase64Url(deflateRawSync(Buffer.from('@diagram flowchart\0a process\n', 'utf8')));
    expect((await decodeCoralDeepLinkPayload(withNul)).ok).toBe(false);

    // Empty / whitespace
    const empty = nodeBase64Url(deflateRawSync(Buffer.from('   \n  ', 'utf8')));
    expect((await decodeCoralDeepLinkPayload(empty)).ok).toBe(false);

    // Unsafe editorBaseUrl rejection (Markdown link injection, whitespace, control chars, query, hash, credentials)
    for (const badUrl of [
      'https://example.com/a)[evil](https://evil.test)/',
      'https://example.com/path with spaces',
      ' https://coreyt.github.io/coral/',
      'https://coreyt.github.io/coral/\n',
      'https://coreyt.github.io/coral/?foo=bar',
      'https://coreyt.github.io/coral/#section',
      'https://user:pass@coreyt.github.io/coral/',
      'javascript:alert(1)',
    ]) {
      const res = await encodeCoralDeepLinkUrl('@diagram flowchart\na process\n', badUrl);
      expect(res.ok, badUrl).toBe(false);
    }

    // Oversized > 8192 encoded payload rejected by encoder
    const lines = ['@diagram flowchart'];
    for (let i = 0; i < 650; i += 1) {
      const token = `${i.toString(36)}_${((i * 2654435761) >>> 0).toString(36)}_${((i * 1597334677) >>> 0).toString(36)}`;
      lines.push(`n${i} process as "Node ${token} payload ${i}"`);
    }
    const oversizedEncode = await encodeCoralDeepLinkUrl(lines.join('\n'), 'https://coreyt.github.io/coral/');
    expect(oversizedEncode.ok).toBe(false);
  });

  it('fails cleanly when DecompressionStream writer rejects even if reader completes normally', async () => {
    const validCompressed = deflateRawSync(Buffer.from('@diagram flowchart\na process\n', 'utf8'));
    const payload = nodeBase64Url(validCompressed);
    const original = globalThis.DecompressionStream;
    class FailingWriterDecompressionStream {
      writable = {
        getWriter: () => ({
          write: async () => {},
          close: async () => {
            throw new Error('simulated trailing write failure');
          },
          abort: async () => {},
        }),
      };
      readable = {
        getReader: () => {
          let readCount = 0;
          return {
            read: async () => {
              if (readCount++ === 0) {
                return { done: false, value: new TextEncoder().encode('@diagram flowchart\na process\n') };
              }
              return { done: true, value: undefined };
            },
            cancel: async () => {},
          };
        },
      };
    }
    try {
      (globalThis as unknown as { DecompressionStream: unknown }).DecompressionStream =
        FailingWriterDecompressionStream;
      const res = await decodeCoralDeepLinkPayload(payload);
      expect(res.ok).toBe(false);
      if (!res.ok) {
        expect(res.message).toContain('Your current work is unchanged.');
      }
    } finally {
      globalThis.DecompressionStream = original;
    }
  });
});
