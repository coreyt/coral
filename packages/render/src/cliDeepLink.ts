/**
 * Deterministic `#coral=v1.<base64url>` deep-link encoder & PR-comment Markdown
 * formatter for the Coral CLI.
 *
 * Strictly CLI-only — NEVER re-exported from `packages/render/src/index.ts`, and
 * contains zero `node:*` imports so `cliMain.ts` stays browser-safe.
 */

export const DEFAULT_CORAL_EDITOR_URL = 'https://coreyt.github.io/coral/';
const CORAL_DEEPLINK_PREFIX = '#coral=v1.';
export const MAX_CORAL_DEEPLINK_ENCODED_CHARS = 8192;
const MAX_CORAL_DEEPLINK_RAW_BYTES = 65536;

// Reject whitespace, ASCII control chars (0x00-0x1f, 0x7f), and Markdown link-breaking chars.
const DISALLOWED_MARKDOWN_LINK_CHARS = /[()[\]<>\\]/;

function hasControlOrWhitespace(value: string): boolean {
  for (let i = 0; i < value.length; i += 1) {
    const code = value.charCodeAt(i);
    if (code <= 0x20 || code === 0x7f) return true;
  }
  return /\s/.test(value);
}

export type DeflateRawFn = (bytes: Uint8Array) => Uint8Array;

export type EditorUrlValidation =
  | { readonly ok: true; readonly url: string }
  | { readonly ok: false; readonly message: string };

export type EncodeCoralDeepLinkResult =
  | {
      readonly ok: true;
      readonly url: string;
      readonly encoded: string;
      readonly encodedLength: number;
      readonly rawBytes: number;
    }
  | {
      readonly ok: false;
      readonly reason: string;
      readonly rawBytes?: number;
      readonly encodedLength?: number;
    };

const BASE64URL_ALPHABET =
  'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';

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

/**
 * Strictly validates an editor base URL:
 * - Must not contain whitespace, ASCII control characters, or Markdown link-breaking characters `()[]<>\`
 * - Must be valid `http:` or `https:` URL
 * - No credentials (`username` / `password`)
 * - No query string (`search`) and no fragment (`hash`)
 */
export function validateEditorBaseUrl(rawUrl: string): EditorUrlValidation {
  if (!rawUrl || rawUrl !== rawUrl.trim() || hasControlOrWhitespace(rawUrl)) {
    return {
      ok: false,
      message: 'Editor URL must not be empty or contain whitespace or control characters.',
    };
  }
  if (DISALLOWED_MARKDOWN_LINK_CHARS.test(rawUrl)) {
    return {
      ok: false,
      message: 'Editor URL contains disallowed characters (parentheses, brackets, angle brackets, or backslash).',
    };
  }
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return { ok: false, message: `Invalid --editor-url "${rawUrl}". Expected an http:// or https:// URL.` };
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return {
      ok: false,
      message: `Unsupported --editor-url scheme "${parsed.protocol}". Expected http: or https:.`,
    };
  }
  if (parsed.username !== '' || parsed.password !== '') {
    return {
      ok: false,
      message: 'Credentials are not allowed in --editor-url.',
    };
  }
  if (parsed.search !== '' || rawUrl.includes('?')) {
    return {
      ok: false,
      message: 'Query strings are not allowed in --editor-url.',
    };
  }
  if (parsed.hash !== '' || rawUrl.includes('#')) {
    return {
      ok: false,
      message: 'URL fragments are not allowed in --editor-url.',
    };
  }
  const normalized = `${parsed.origin}${parsed.pathname}`;
  if (
    hasControlOrWhitespace(normalized) ||
    DISALLOWED_MARKDOWN_LINK_CHARS.test(normalized)
  ) {
    return {
      ok: false,
      message: 'Normalized --editor-url contains unsafe characters.',
    };
  }
  return { ok: true, url: normalized };
}

function isSafeMarkdownEditorUrl(rawUrl: string): boolean {
  if (
    !rawUrl ||
    rawUrl !== rawUrl.trim() ||
    hasControlOrWhitespace(rawUrl) ||
    DISALLOWED_MARKDOWN_LINK_CHARS.test(rawUrl)
  ) {
    return false;
  }
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return false;
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return false;
  }
  if (parsed.username !== '' || parsed.password !== '') {
    return false;
  }
  return true;
}

interface MinimalCompressionStream {
  readonly readable: {
    getReader(): {
      read(): Promise<{ done: boolean; value?: Uint8Array }>;
      cancel?: () => Promise<void>;
    };
  };
  readonly writable: {
    getWriter(): {
      write(chunk: Uint8Array): Promise<void>;
      close(): Promise<void>;
      abort?: () => Promise<void>;
    };
  };
}

type CompressionStreamCtor = new (format: string) => MinimalCompressionStream;

async function deflateRawWithWebStream(bytes: Uint8Array): Promise<Uint8Array> {
  const Ctor = (globalThis as unknown as { CompressionStream?: CompressionStreamCtor })
    .CompressionStream;
  if (typeof Ctor !== 'function') {
    throw new Error('CompressionStream("deflate-raw") is unavailable in this runtime.');
  }
  const stream = new Ctor('deflate-raw');
  const writer = stream.writable.getWriter();
  const reader = stream.readable.getReader();

  let writeError: unknown = null;
  const writePromise = (async () => {
    try {
      await writer.write(bytes);
      await writer.close();
    } catch (error) {
      writeError = error;
    }
  })();

  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    for (;;) {
      const step = await reader.read();
      if (step.done) break;
      if (step.value) {
        chunks.push(step.value);
        total += step.value.byteLength;
      }
    }
  } catch (error) {
    await reader.cancel?.().catch(() => {});
    await writer.abort?.().catch(() => {});
    await writePromise;
    throw error;
  }

  await writePromise;
  if (writeError !== null) {
    throw writeError;
  }

  const out = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    out.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return out;
}

export async function encodeCoralDeepLink(
  source: string,
  editorBaseUrl: string = DEFAULT_CORAL_EDITOR_URL,
  deflateRaw?: DeflateRawFn,
): Promise<EncodeCoralDeepLinkResult> {
  const validated = validateEditorBaseUrl(editorBaseUrl);
  if (!validated.ok) {
    return { ok: false, reason: validated.message };
  }
  if (!source || !source.trim()) {
    return { ok: false, reason: 'Coral source is empty; editor link omitted.' };
  }
  const rawBytes = new TextEncoder().encode(source);
  if (rawBytes.byteLength > MAX_CORAL_DEEPLINK_RAW_BYTES) {
    return {
      ok: false,
      reason: `Coral source (${rawBytes.byteLength} bytes) exceeds the ${MAX_CORAL_DEEPLINK_RAW_BYTES}-byte deep-link limit; editor link omitted.`,
      rawBytes: rawBytes.byteLength,
    };
  }

  let compressed: Uint8Array;
  try {
    compressed = deflateRaw ? deflateRaw(rawBytes) : await deflateRawWithWebStream(rawBytes);
  } catch (error) {
    return {
      ok: false,
      reason: `Could not compress Coral source for deep link: ${error instanceof Error ? error.message : String(error)}`,
      rawBytes: rawBytes.byteLength,
    };
  }

  const encoded = base64UrlEncode(compressed);
  if (encoded.length > MAX_CORAL_DEEPLINK_ENCODED_CHARS) {
    return {
      ok: false,
      reason: `Encoded diagram (${encoded.length} chars) exceeds the ${MAX_CORAL_DEEPLINK_ENCODED_CHARS}-character deep-link limit; editor link omitted.`,
      rawBytes: rawBytes.byteLength,
      encodedLength: encoded.length,
    };
  }

  return {
    ok: true,
    url: `${validated.url}${CORAL_DEEPLINK_PREFIX}${encoded}`,
    encoded,
    encodedLength: encoded.length,
    rawBytes: rawBytes.byteLength,
  };
}

function safeBacktickFence(content: string): string {
  let longest = 0;
  const matches = content.match(/`+/g);
  if (matches) {
    for (const run of matches) {
      if (run.length > longest) longest = run.length;
    }
  }
  return '`'.repeat(Math.max(3, longest + 1));
}

export function formatPrCommentMarkdown(input: {
  readonly textDiagram: string;
  readonly coralSource: string;
  readonly editorUrl?: string;
}): string {
  const textBody = input.textDiagram.replace(/\r?\n$/, '');
  const coralBody = input.coralSource.replace(/\r?\n$/, '');
  const textFence = safeBacktickFence(textBody);
  const coralFence = safeBacktickFence(coralBody);

  const parts: string[] = [
    `${textFence}text`,
    textBody,
    textFence,
  ];
  if (input.editorUrl && isSafeMarkdownEditorUrl(input.editorUrl)) {
    parts.push('', `[Open in Coral Editor](${input.editorUrl})`);
  }
  parts.push(
    '',
    '<details>',
    '<summary>Coral source</summary>',
    '',
    `${coralFence}coral`,
    coralBody,
    coralFence,
    '</details>',
    '',
  );
  return parts.join('\n');
}
