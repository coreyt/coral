export interface CoralFileWritable {
  write(data: string): Promise<void>;
  close(): Promise<void>;
  abort?(): Promise<void>;
}

export interface CoralFileHandle {
  name?: string;
  createWritable(): Promise<CoralFileWritable>;
}

export interface CoralSavePickerOptions {
  suggestedName?: string;
  types?: Array<{
    description?: string;
    accept: Record<string, string[]>;
  }>;
}

export interface CoralSaveHostBridge {
  showSaveFilePicker?: (options?: CoralSavePickerOptions) => Promise<CoralFileHandle>;
  isWebDriver?: () => boolean;
  downloadBlob?: (content: string, filename: string, mimeType: string) => void;
  writeClipboardText?: (text: string) => Promise<void>;
}

export type CoralSaveOutcome =
  | {
    saved: true;
    method: 'fs-write' | 'fs-picker' | 'blob' | 'blob-fallback';
    handle: CoralFileHandle | null;
    filename: string;
    fallbackReason?: 'handle-error' | 'picker-error';
  }
  | {
    saved: false;
    cancelled: true;
    handle: CoralFileHandle | null;
  };

const WINDOWS_RESERVED_DEVICE_RE = /^(con|prn|aux|nul|com[1-9]|lpt[1-9])$/;
const SYNTHETIC_BLANK_FILENAME = 'Untitled Diagram.coral';

function stripControlChars(value: string): string {
  let result = '';
  for (let i = 0; i < value.length; i++) {
    const code = value.charCodeAt(i);
    if (code <= 0x1f || code === 0x7f) continue;
    result += value[i]!;
  }
  return result;
}

function defaultDownloadBlob(content: string, filename: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = window.document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.addEventListener('click', (event) => {
    event.stopPropagation();
  }, { once: true });
  window.document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

function defaultShowSaveFilePicker():
  | ((options?: CoralSavePickerOptions) => Promise<CoralFileHandle>)
  | undefined {
  if (typeof window === 'undefined') return undefined;
  const candidate = (window as unknown as {
    showSaveFilePicker?: (options?: CoralSavePickerOptions) => Promise<CoralFileHandle>;
  }).showSaveFilePicker;
  return typeof candidate === 'function' ? candidate.bind(window) : undefined;
}

function defaultIsWebDriver(): boolean {
  return typeof navigator !== 'undefined' && Boolean(navigator.webdriver);
}

function isAbortError(error: unknown): boolean {
  if (error instanceof Error && error.name === 'AbortError') return true;
  return (
    typeof error === 'object' &&
    error !== null &&
    (error as { name?: unknown }).name === 'AbortError'
  );
}

function sanitizeCoralStem(documentName: string): string {
  const cleaned = stripControlChars(documentName || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  const stem = cleaned || 'diagram';
  return WINDOWS_RESERVED_DEVICE_RE.test(stem) ? `diagram-${stem}` : stem;
}

function sanitizeOpenedCoralBasename(openedFileName: string): string | null {
  const clean = stripControlChars(openedFileName).trim();
  if (!clean) return null;
  const segments = clean.split(/[/\\]+/).filter(Boolean);
  const base = segments[segments.length - 1] ?? '';
  if (!base || base === SYNTHETIC_BLANK_FILENAME || !/\.coral$/i.test(base)) {
    return null;
  }
  const normalizedBase = base.replace(/\.coral$/i, '.coral').replace(/[:*?"<>|]/g, '-');
  const rawStem = normalizedBase.slice(0, -'.coral'.length);
  if (!rawStem) return null;
  if (WINDOWS_RESERVED_DEVICE_RE.test(rawStem.toLowerCase())) {
    return `diagram-${rawStem.toLowerCase()}.coral`;
  }
  return normalizedBase;
}

/**
 * Derive the `.coral` filename for a save or CLI command.
 * Preserves sanitized opened `.coral` basenames (excluding synthetic blank names)
 * and applies Windows reserved-device protection to document titles.
 */
export function deriveCoralFilename(
  documentName: string,
  openedFileName?: string | null,
): string {
  if (openedFileName) {
    const preserved = sanitizeOpenedCoralBasename(openedFileName);
    if (preserved) return preserved;
  }
  return `${sanitizeCoralStem(documentName)}.coral`;
}

/**
 * Save raw `.coral` text via File System Access API write-back/picker when
 * eligible (non-WebDriver Chromium), falling back to a `.coral` Blob download
 * on unsupported hosts or non-abort permission/IO errors.
 */
async function writeToHandle(handle: CoralFileHandle, text: string): Promise<void> {
  const writable = await handle.createWritable();
  try {
    await writable.write(text);
    await writable.close();
  } catch (error) {
    await writable.abort?.().catch(() => {});
    throw error;
  }
}

export async function saveCoralSourceFile(
  text: string,
  suggestedFilename: string,
  options: {
    activeFileHandle?: CoralFileHandle | null;
    forcePicker?: boolean;
    bridge?: CoralSaveHostBridge;
  } = {},
): Promise<CoralSaveOutcome> {
  const activeFileHandle = options.activeFileHandle ?? null;
  const forcePicker = options.forcePicker ?? false;
  const bridge = options.bridge;
  const downloadBlob = bridge?.downloadBlob ?? defaultDownloadBlob;
  const isWebDriver = bridge?.isWebDriver ?? defaultIsWebDriver;
  const showSaveFilePicker =
    bridge && 'showSaveFilePicker' in bridge
      ? bridge.showSaveFilePicker
      : defaultShowSaveFilePicker();

  if (activeFileHandle !== null && !forcePicker) {
    try {
      await writeToHandle(activeFileHandle, text);
      return {
        saved: true,
        method: 'fs-write',
        handle: activeFileHandle,
        filename: (activeFileHandle.name ? stripControlChars(activeFileHandle.name) : '') || suggestedFilename,
      };
    } catch (error) {
      if (isAbortError(error)) {
        return { saved: false, cancelled: true, handle: activeFileHandle };
      }
      downloadBlob(text, suggestedFilename, 'text/plain;charset=utf-8');
      return {
        saved: true,
        method: 'blob-fallback',
        handle: null,
        filename: suggestedFilename,
        fallbackReason: 'handle-error',
      };
    }
  }

  const pickerEligible = typeof showSaveFilePicker === 'function' && !isWebDriver();
  if (pickerEligible) {
    try {
      const handle = await showSaveFilePicker({
        suggestedName: suggestedFilename,
        types: [{ description: 'Coral Source', accept: { 'text/plain': ['.coral'] } }],
      });
      await writeToHandle(handle, text);
      return {
        saved: true,
        method: 'fs-picker',
        handle,
        filename: (handle.name ? stripControlChars(handle.name) : '') || suggestedFilename,
      };
    } catch (error) {
      if (isAbortError(error)) {
        return { saved: false, cancelled: true, handle: activeFileHandle };
      }
      downloadBlob(text, suggestedFilename, 'text/plain;charset=utf-8');
      return {
        saved: true,
        method: 'blob-fallback',
        handle: null,
        filename: suggestedFilename,
        fallbackReason: 'picker-error',
      };
    }
  }

  downloadBlob(text, suggestedFilename, 'text/plain;charset=utf-8');
  return {
    saved: true,
    method: 'blob',
    handle: null,
    filename: suggestedFilename,
  };
}

function shellSingleQuote(value: string): string {
  return `'${value.replace(/'/g, "'\\''")}'`;
}

/**
 * Build a reproducible `coral render` CLI command matching the active editor style,
 * theme, and layout direction.
 */
export function buildCliRenderCommand(params: {
  filename: string;
  style: string;
  theme: 'light' | 'dark';
  direction?: string;
}): string {
  const cleanedRaw = stripControlChars(params.filename || '').trim();
  const baseOnly = cleanedRaw.split(/[/\\]+/).filter(Boolean).pop() ?? '';
  let coralName: string;
  if (!baseOnly) {
    coralName = 'diagram.coral';
  } else if (/\.coral\.json$/i.test(baseOnly)) {
    coralName = baseOnly.replace(/\.coral\.json$/i, '.coral');
  } else if (/\.coral$/i.test(baseOnly)) {
    coralName = baseOnly.replace(/\.coral$/i, '.coral');
  } else {
    coralName = `${baseOnly}.coral`;
  }
  let stem = coralName.slice(0, -'.coral'.length);
  if (!stem) {
    stem = 'diagram';
    coralName = 'diagram.coral';
  }
  const svgName = `${stem}.svg`;

  const style = stripControlChars(params.style || 'lowfi').trim() || 'lowfi';
  const theme = params.theme === 'dark' ? 'dark' : 'light';
  const direction = params.direction ? stripControlChars(params.direction).trim() : undefined;

  const parts = ['coral', 'render', '--format', 'svg', '--style', style, '--theme', theme];
  if (direction) {
    parts.push('--direction', direction);
  }
  parts.push(shellSingleQuote(coralName), '>', shellSingleQuote(svgName));
  return parts.join(' ');
}

/**
 * Write text to the host clipboard via a testable bridge.
 */
export async function copyTextToClipboard(
  text: string,
  bridge?: Pick<CoralSaveHostBridge, 'writeClipboardText'>,
): Promise<boolean> {
  try {
    if (bridge?.writeClipboardText) {
      await bridge.writeClipboardText(text);
      return true;
    }
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
    return false;
  } catch {
    return false;
  }
}
