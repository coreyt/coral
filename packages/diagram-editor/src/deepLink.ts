import { resolveExample, type ExampleCatalog, type ExampleCatalogEntry } from './exampleCatalog.mjs';

export type MermaidPasteSampleId = 'flowchart' | 'sequence' | 'erd' | 'state';

export const MAX_CORAL_DEEPLINK_ENCODED_CHARS = 8192;
export const MAX_CORAL_DEEPLINK_RAW_BYTES = 65536;
const CORAL_DEEPLINK_HASH_PREFIX = '#coral=v1.';

export const MERMAID_PASTE_SAMPLES: Readonly<Record<MermaidPasteSampleId, string>> = Object.freeze({
  flowchart: [
    'flowchart LR',
    '  start([Start]) --> check{Valid?}',
    '  check -->|Yes| save[Save order]',
    '  check -.->|No| stop([End])',
    '  save --> stop',
    '',
  ].join('\n'),
  sequence: [
    'sequenceDiagram',
    '  actor User',
    '  participant API',
    '  User->>API: POST /orders',
    '  API-->>User: 201 Created',
    '',
  ].join('\n'),
  erd: [
    'erDiagram',
    '  CUSTOMER {',
    '    uuid id PK',
    '    varchar(255) email UK',
    '  }',
    '  ORDER {',
    '    uuid id PK',
    '    uuid customer_id FK',
    '  }',
    '  CUSTOMER ||--o{ ORDER : places',
    '',
  ].join('\n'),
  state: [
    'stateDiagram-v2',
    '  [*] --> Pending',
    '  Pending --> Paid : capture',
    '  Paid --> [*]',
    '',
  ].join('\n'),
});

const SAMPLE_IDS = new Set<string>(Object.keys(MERMAID_PASTE_SAMPLES));
const DISALLOWED_PAYLOAD_KEYS = new Set(['dsl', 'code', 'source', 'graph']);
const ALLOWED_QUERY_KEYS = new Set(['example', 'catalog', 'entry', 'sample', 'controlled-provider', 'online']);
const HASH_PAYLOAD_PATTERN = /(?:^#|[?&#])(?:dsl|code|source|graph)=/i;
const CORAL_HASH_PREFIX_CI = /^#coral=/i;
const DISALLOWED_MARKDOWN_LINK_CHARS = /[()[\]<>\\]/;
const BASE64URL_PATTERN = /^[A-Za-z0-9_-]+$/;

function hasControlOrWhitespace(value: string): boolean {
  for (let i = 0; i < value.length; i += 1) {
    const code = value.charCodeAt(i);
    if (code <= 0x20 || code === 0x7f) return true;
  }
  return /\s/.test(value);
}
const BASE64URL_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
const BASE64URL_LOOKUP = new Int16Array(128).fill(-1);
for (let i = 0; i < BASE64URL_ALPHABET.length; i += 1) {
  BASE64URL_LOOKUP[BASE64URL_ALPHABET.charCodeAt(i)] = i;
}

export type StartupDeepLink =
  | { readonly kind: 'none' }
  | { readonly kind: 'example'; readonly entry: ExampleCatalogEntry }
  | {
      readonly kind: 'mermaid-paste';
      readonly sampleId: MermaidPasteSampleId | null;
      readonly source: string;
    }
  | { readonly kind: 'coral-encoded'; readonly encoded: string }
  | { readonly kind: 'error'; readonly message: string };

export type DecodeCoralDeepLinkResult =
  | { readonly ok: true; readonly source: string }
  | { readonly ok: false; readonly message: string };

export type EncodeCoralDeepLinkUrlResult =
  | {
      readonly ok: true;
      readonly url: string;
      readonly encodedLength: number;
      readonly rawBytes: number;
    }
  | { readonly ok: false; readonly message: string };

const fail = (message: string): StartupDeepLink => ({
  kind: 'error',
  message: `${message} Your current work is unchanged.`,
});

function base64UrlEncode(bytes: Uint8Array): string {
  let out = '';
  for (let i = 0; i < bytes.length; i += 3) {
    const b0 = bytes[i]!;
    const has1 = i + 1 < bytes.length;
    const has2 = i + 2 < bytes.length;
    const b1 = has1 ? bytes[i + 1]! : 0;
    const b2 = has2 ? bytes[i + 2]! : 0;

    out += BASE64URL_ALPHABET[b0 >> 2]!;
    out += BASE64URL_ALPHABET[((b0 & 0x03) << 4) | (b1 >> 4)]!;
    if (has1) {
      out += BASE64URL_ALPHABET[((b1 & 0x0f) << 2) | (b2 >> 6)]!;
    }
    if (has2) {
      out += BASE64URL_ALPHABET[b2 & 0x3f]!;
    }
  }
  return out;
}

function base64UrlDecode(encoded: string): Uint8Array | null {
  if (!encoded || encoded.length % 4 === 1 || !BASE64URL_PATTERN.test(encoded)) {
    return null;
  }
  const outLength = Math.floor((encoded.length * 3) / 4);
  const out = new Uint8Array(outLength);
  let outIndex = 0;
  for (let i = 0; i < encoded.length; i += 4) {
    const c0 = BASE64URL_LOOKUP[encoded.charCodeAt(i)] ?? -1;
    const c1 = BASE64URL_LOOKUP[encoded.charCodeAt(i + 1)] ?? -1;
    const has2 = i + 2 < encoded.length;
    const has3 = i + 3 < encoded.length;
    const c2 = has2 ? (BASE64URL_LOOKUP[encoded.charCodeAt(i + 2)] ?? -1) : 0;
    const c3 = has3 ? (BASE64URL_LOOKUP[encoded.charCodeAt(i + 3)] ?? -1) : 0;
    if (c0 < 0 || c1 < 0 || c2 < 0 || c3 < 0) return null;

    out[outIndex++] = (c0 << 2) | (c1 >> 4);
    if (has2) {
      out[outIndex++] = ((c1 & 0x0f) << 4) | (c2 >> 2);
    }
    if (has3) {
      out[outIndex++] = ((c2 & 0x03) << 6) | c3;
    }
  }
  return out;
}

/**
 * Pure OWASP allowlist validator for editor deep-link query strings and bounded
 * `#coral=v1.<base64url>` fragments. Rejects arbitrary inline payloads,
 * conflicting parameters, unknown/retired IDs, and mismatched catalog versions
 * while preserving existing dev flags.
 */
export function parseStartupDeepLink(
  search: string,
  manifest: ExampleCatalog,
  hash = '',
): StartupDeepLink {
  let decodedHash = '';
  if (hash) {
    try {
      decodedHash = decodeURIComponent(hash);
    } catch {
      return fail('Inline diagram payloads in URLs are not supported.');
    }
    if (HASH_PAYLOAD_PATTERN.test(hash) || HASH_PAYLOAD_PATTERN.test(decodedHash)) {
      return fail('Inline diagram payloads in URLs are not supported.');
    }
  }

  const query = new URLSearchParams(search);
  const seenLowerKeys = new Set<string>();
  for (const key of query.keys()) {
    const lower = key.toLowerCase();
    if (DISALLOWED_PAYLOAD_KEYS.has(lower)) {
      return fail('Inline diagram payloads in URLs are not supported.');
    }
    if (seenLowerKeys.has(lower)) {
      return fail('Duplicate deep-link parameters are not supported.');
    }
    seenLowerKeys.add(lower);
    if (!ALLOWED_QUERY_KEYS.has(key)) {
      return fail('Unsupported deep-link parameters are not supported.');
    }
  }

  const hasExampleParam = query.has('example') || query.has('catalog');
  const hasEntryParam = query.has('entry') || query.has('sample');
  const hasCoralHash = Boolean(
    hash && (CORAL_HASH_PREFIX_CI.test(hash) || CORAL_HASH_PREFIX_CI.test(decodedHash)),
  );

  if (
    (hasExampleParam && hasEntryParam) ||
    (hasCoralHash && (hasExampleParam || hasEntryParam))
  ) {
    return fail('Conflicting deep-link parameters cannot be combined.');
  }

  if (hasCoralHash) {
    if (!hash.startsWith(CORAL_DEEPLINK_HASH_PREFIX)) {
      return fail('The shared Coral diagram link version or format is unsupported.');
    }
    const payload = hash.slice(CORAL_DEEPLINK_HASH_PREFIX.length);
    if (payload.length === 0) {
      return fail('The shared Coral diagram link is missing a diagram payload.');
    }
    if (payload.length > MAX_CORAL_DEEPLINK_ENCODED_CHARS) {
      return fail('The shared Coral diagram link exceeds the 8 KiB encoded size limit.');
    }
    if (!BASE64URL_PATTERN.test(payload)) {
      return fail('The shared Coral diagram link contains unsupported characters.');
    }
    return { kind: 'coral-encoded', encoded: payload };
  }

  if (!hasExampleParam && !hasEntryParam) {
    return { kind: 'none' };
  }

  if (hasEntryParam) {
    const entry = query.get('entry');
    if (entry !== 'mermaid-paste') {
      return fail(
        entry === null
          ? 'A sample parameter requires entry=mermaid-paste.'
          : 'The requested workspace entry is unavailable.',
      );
    }
    if (!query.has('sample')) {
      return { kind: 'mermaid-paste', sampleId: null, source: '' };
    }
    const sample = query.get('sample') ?? '';
    if (!SAMPLE_IDS.has(sample)) {
      return fail('The requested Mermaid starter sample is unavailable.');
    }
    const sampleId = sample as MermaidPasteSampleId;
    return {
      kind: 'mermaid-paste',
      sampleId,
      source: MERMAID_PASTE_SAMPLES[sampleId],
    };
  }

  try {
    const entry = resolveExample(manifest, query.get('catalog'), query.get('example'));
    return { kind: 'example', entry };
  } catch (error) {
    return {
      kind: 'error',
      message: `${error instanceof Error ? error.message : 'Invalid example link.'} Your current work is unchanged.`,
    };
  }
}

/**
 * Decodes a `#coral=v1.<base64url>` payload using native
 * `DecompressionStream('deflate-raw')` with a streaming byte counter that
 * immediately cancels decompression if output exceeds 64 KiB (anti-zip-bomb).
 */
export async function decodeCoralDeepLinkPayload(
  encoded: string,
): Promise<DecodeCoralDeepLinkResult> {
  if (!encoded || encoded.length > MAX_CORAL_DEEPLINK_ENCODED_CHARS || !BASE64URL_PATTERN.test(encoded)) {
    return {
      ok: false,
      message: 'The shared Coral diagram link is invalid or exceeds the 8 KiB limit. Your current work is unchanged.',
    };
  }
  const compressed = base64UrlDecode(encoded);
  if (!compressed || compressed.byteLength === 0) {
    return {
      ok: false,
      message: 'The shared Coral diagram link is malformed. Your current work is unchanged.',
    };
  }
  if (typeof DecompressionStream !== 'function') {
    return {
      ok: false,
      message: 'This browser does not support decoding shared Coral links. Your current work is unchanged.',
    };
  }

  const stream = new DecompressionStream('deflate-raw');
  const writer = stream.writable.getWriter();
  const reader = stream.readable.getReader();

  let writeError: unknown = null;
  const writePromise = (async () => {
    try {
      await writer.write(compressed as BufferSource);
      await writer.close();
    } catch (error) {
      writeError = error;
    }
  })();

  const chunks: Uint8Array[] = [];
  let totalBytes = 0;

  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      if (!value) continue;
      const chunk = value instanceof Uint8Array ? value : new Uint8Array(value);
      totalBytes += chunk.byteLength;
      if (totalBytes > MAX_CORAL_DEEPLINK_RAW_BYTES) {
        await reader.cancel().catch(() => {});
        await writer.abort().catch(() => {});
        await writePromise;
        return {
          ok: false,
          message: 'The shared Coral diagram exceeds the 64 KiB decompressed size limit. Your current work is unchanged.',
        };
      }
      chunks.push(chunk);
    }
    await writePromise;
    if (writeError !== null) {
      return {
        ok: false,
        message: 'The shared Coral diagram link is corrupted or unreadable. Your current work is unchanged.',
      };
    }
  } catch {
    await reader.cancel().catch(() => {});
    await writer.abort().catch(() => {});
    await writePromise;
    return {
      ok: false,
      message: 'The shared Coral diagram link is corrupted or unreadable. Your current work is unchanged.',
    };
  }

  const combined = new Uint8Array(totalBytes);
  let offset = 0;
  for (const chunk of chunks) {
    combined.set(chunk, offset);
    offset += chunk.byteLength;
  }

  let source: string;
  try {
    source = new TextDecoder('utf-8', { fatal: true }).decode(combined);
  } catch {
    return {
      ok: false,
      message: 'The shared Coral diagram link is not valid UTF-8 text. Your current work is unchanged.',
    };
  }

  if (!source.trim() || source.includes('\0')) {
    return {
      ok: false,
      message: 'The shared Coral diagram link is empty or contains invalid control bytes. Your current work is unchanged.',
    };
  }

  return { ok: true, source };
}

/**
 * Encodes raw `.coral` source into a bounded `#coral=v1.<base64url>` editor URL
 * using native `CompressionStream('deflate-raw')` (same 8 KiB encoded cap and
 * 64 KiB raw source cap as the CLI).
 */
export async function encodeCoralDeepLinkUrl(
  source: string,
  editorBaseUrl: string,
): Promise<EncodeCoralDeepLinkUrlResult> {
  if (
    !editorBaseUrl ||
    editorBaseUrl !== editorBaseUrl.trim() ||
    hasControlOrWhitespace(editorBaseUrl)
  ) {
    return {
      ok: false,
      message: 'Editor URL must not be empty or contain whitespace or control characters.',
    };
  }
  if (DISALLOWED_MARKDOWN_LINK_CHARS.test(editorBaseUrl)) {
    return {
      ok: false,
      message: 'Editor URL contains disallowed characters.',
    };
  }
  let parsedUrl: URL;
  try {
    parsedUrl = new URL(editorBaseUrl);
  } catch {
    return { ok: false, message: 'Cannot create share link for an invalid editor URL.' };
  }
  if (parsedUrl.protocol !== 'http:' && parsedUrl.protocol !== 'https:') {
    return { ok: false, message: 'Share links require an http:// or https:// editor URL.' };
  }
  if (parsedUrl.username !== '' || parsedUrl.password !== '') {
    return { ok: false, message: 'Share links cannot include URL credentials.' };
  }
  if (parsedUrl.search !== '' || editorBaseUrl.includes('?')) {
    return { ok: false, message: 'Share links cannot include URL query strings.' };
  }
  if (parsedUrl.hash !== '' || editorBaseUrl.includes('#')) {
    return { ok: false, message: 'Share links cannot include URL fragments.' };
  }
  const normalizedBase = `${parsedUrl.origin}${parsedUrl.pathname}`;
  if (
    hasControlOrWhitespace(normalizedBase) ||
    DISALLOWED_MARKDOWN_LINK_CHARS.test(normalizedBase)
  ) {
    return { ok: false, message: 'Normalized editor URL contains disallowed characters.' };
  }
  if (!source || !source.trim()) {
    return { ok: false, message: 'Cannot create a share link for an empty diagram.' };
  }
  if (source.includes('\0')) {
    return { ok: false, message: 'Cannot create a share link containing NUL bytes.' };
  }

  const rawBytes = new TextEncoder().encode(source);
  if (rawBytes.byteLength > MAX_CORAL_DEEPLINK_RAW_BYTES) {
    return {
      ok: false,
      message: `This diagram (${rawBytes.byteLength} bytes) exceeds the 64 KiB share-link limit.`,
    };
  }

  if (typeof CompressionStream !== 'function') {
    return {
      ok: false,
      message: 'This browser does not support creating compressed share links.',
    };
  }

  const stream = new CompressionStream('deflate-raw');
  const writer = stream.writable.getWriter();
  const reader = stream.readable.getReader();

  let writeError: unknown = null;
  const writePromise = (async () => {
    try {
      await writer.write(rawBytes as BufferSource);
      await writer.close();
    } catch (error) {
      writeError = error;
    }
  })();

  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      if (!value) continue;
      const chunk = value instanceof Uint8Array ? value : new Uint8Array(value);
      chunks.push(chunk);
      total += chunk.byteLength;
    }
  } catch {
    await reader.cancel().catch(() => {});
    await writer.abort().catch(() => {});
    await writePromise;
    return { ok: false, message: 'Could not compress diagram for a shareable link.' };
  }

  await writePromise;
  if (writeError !== null) {
    return { ok: false, message: 'Could not compress diagram for a shareable link.' };
  }

  const compressed = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    compressed.set(chunk, offset);
    offset += chunk.byteLength;
  }

  const encoded = base64UrlEncode(compressed);
  if (encoded.length > MAX_CORAL_DEEPLINK_ENCODED_CHARS) {
    return {
      ok: false,
      message: `This diagram exceeds the ${MAX_CORAL_DEEPLINK_ENCODED_CHARS}-character share-link limit.`,
    };
  }

  return {
    ok: true,
    url: `${normalizedBase}${CORAL_DEEPLINK_HASH_PREFIX}${encoded}`,
    encodedLength: encoded.length,
    rawBytes: rawBytes.byteLength,
  };
}
