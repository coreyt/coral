import { admitSvgArtwork029, documentSymbolDefinition029, projectInstalledSourceToSuccessor028, printUserSymbolDefinition029,
  type SuccessorUserSymbol029 } from '@coral-viz/render';
import type { IconImportResult029 } from './iconImportClient029';
export interface MyIcon029 { definition: SuccessorUserSymbol029; digest: string }
export const ICON_BUNDLE_BYTES_029 = 5_242_880;
export const MY_ICONS_STORE_BYTES_029 = 16_777_216;

export class MyIconsStorageQuotaError extends Error {
  constructor(message = 'My Icons browser storage is full (16 MiB limit). Export a bundle or delete unused icons, then retry.') {
    super(message);
    this.name = 'MyIconsStorageQuotaError';
  }
}

const NOTATION_PLACEMENT_DEFAULTS_029: Readonly<Record<string, string>> = {
  architecture: 'service',
  block: 'block',
  flowchart: 'process',
  bpmn: 'task',
  erd: 'entity',
  'uml-class': 'class',
  'uml-sequence': 'participant',
  'uml-state': 'state',
  infrastructure: 'compute',
  code: 'function',
  aiml: 'model',
  'data-engineering': 'source',
  sketch: 'step',
};

export function defaultMyIconPlacementType029(notation: string, words: readonly string[]): string {
  if (notation === 'uml-state') return 'state';
  return words.find((word) => word !== 'group')
    ?? (words.includes('group') ? 'group' : undefined)
    ?? NOTATION_PLACEMENT_DEFAULTS_029[notation]
    ?? 'group';
}

export function iconFromImport029(item: Extract<IconImportResult029, { ok: true }>): MyIcon029 {
  const id = 'icon_' + (item.name.replace(/\.svg$/i, '').toLowerCase().replace(/[^a-z0-9_]+/g, '_').slice(0, 80) || 'untitled');
  const scale = 64 / Math.max(item.viewBox.width, item.viewBox.height);
  return iconRecord029({ id, symbolId: `local.${id}`, name: item.name.replace(/\.svg$/i, ''), tags: [],
    size: { width: item.viewBox.width * scale, height: item.viewBox.height * scale }, label: 'below',
    outline: 'rectangle', tint: 'none', anchors: [], ports: [], artwork: { format: 'svg', text: item.text } });
}
export function iconRecord029(definition: SuccessorUserSymbol029): MyIcon029 {
  if (!definition || typeof definition.id !== 'string' || !/^[a-zA-Z_]\w*$/.test(definition.id) || definition.symbolId !== `local.${definition.id}`)
    throw new Error('An icon needs a valid local symbol ID.');
  const admission = admitSvgArtwork029(definition.artwork.text);
  if (!admission.ok) throw new Error('Invalid SVG artwork.');
  definition = { ...definition, artwork: { format: 'svg', text: admission.artwork.canonicalText } };
  const text = '@diagram architecture\n@coralVersion "0.2.9"\n' + printUserSymbolDefinition029(definition);
  const parsed = projectInstalledSourceToSuccessor028(text);
  const normalized = parsed.graph?.userSymbols029?.[0];
  if (!normalized || parsed.diagnostics.length) throw new Error('Invalid icon definition.');
  return { definition: normalized, digest: documentSymbolDefinition029(normalized).digest };
}
export function readIconBundle029(text: string): MyIcon029[] {
  if (new TextEncoder().encode(text).length > ICON_BUNDLE_BYTES_029) throw new Error('Icon bundle exceeds 5 MiB.');
  const value = JSON.parse(text);
  if (value?.format !== 'coral.my-icons' || value.version !== 1 || !Array.isArray(value.icons) || value.icons.length > 256)
    throw new Error('Expected a Coral My Icons version 1 bundle with at most 256 entries.');
  const icons: MyIcon029[] = value.icons.map((item: MyIcon029) => {
    const validated = iconRecord029(item.definition);
    if (validated.digest !== item.digest) throw new Error('Icon bundle digest does not match its definition.');
    return validated;
  });
  if (new Set(icons.map((icon) => icon.definition.id)).size !== icons.length ||
    icons.reduce((n, icon) => n + new TextEncoder().encode(icon.definition.artwork.text).length, 0) > 4_194_304)
    throw new Error('Bundle has duplicate IDs or more than 4 MiB artwork.');
  return icons;
}
export const writeIconBundle029 = (icons: MyIcon029[]) => JSON.stringify({ format: 'coral.my-icons', version: 1, icons });
export interface MyIconStore029 { list(): Promise<MyIcon029[]>; put(icons: MyIcon029[]): Promise<void>; delete(id: string): Promise<void> }

function isQuotaError(error: unknown): boolean {
  return Boolean(error && typeof error === 'object' && 'name' in error && error.name === 'QuotaExceededError');
}

function normalizeStorageError(abortReason: Error | undefined, error: unknown): Error {
  if (abortReason) return abortReason;
  if (isQuotaError(error)) {
    return new MyIconsStorageQuotaError('My Icons browser storage quota was exceeded (QuotaExceededError). Export a bundle or delete unused icons, then retry.');
  }
  if (error instanceof Error || (typeof DOMException !== 'undefined' && error instanceof DOMException)) {
    return error as Error;
  }
  return new Error('My Icons write failed.');
}

export function createMyIconStore029(factory: IDBFactory = globalThis.indexedDB): MyIconStore029 {
  const database = new Promise<IDBDatabase>((resolve, reject) => {
    if (!factory) { reject(new Error('My Icons storage is unavailable. Use the icon in this document or export a bundle.')); return; }
    const request = factory.open('coral.my-icons.v1', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('icons', { keyPath: 'definition.id' });
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
    request.onblocked = () => reject(new Error('My Icons storage is blocked by another tab.'));
  });
  // Capture rejection immediately, while retaining it for every operation.
  void database.catch(() => {});
  const run = async <T>(
    mode: IDBTransactionMode,
    action: (store: IDBObjectStore, done: (value: T) => void, fail: (reason: Error) => void) => void,
  ): Promise<T> => {
    const db = await database;
    return new Promise<T>((resolve, reject) => {
      const tx = db.transaction('icons', mode);
      let result: T;
      let hasResult = false;
      let txComplete = false;
      let settled = false;
      let abortReason: Error | undefined;
      const settleResolve = (value: T) => {
        if (settled) return;
        settled = true;
        resolve(value);
      };
      const settleReject = (reason: Error) => {
        if (settled) return;
        settled = true;
        reject(reason);
      };
      const fail = (reason: Error) => {
        abortReason = reason;
        try { tx.abort(); } catch { /* ignore */ }
        settleReject(reason);
      };
      tx.oncomplete = () => {
        txComplete = true;
        if (hasResult) settleResolve(result!);
      };
      tx.onerror = () => settleReject(normalizeStorageError(abortReason, tx.error));
      tx.onabort = () => settleReject(normalizeStorageError(abortReason, tx.error));
      try {
        action(tx.objectStore('icons'), (value) => {
          result = value;
          hasResult = true;
          if (txComplete) settleResolve(result);
        }, fail);
      } catch (error) {
        abortReason = normalizeStorageError(undefined, error);
        try { tx.abort(); } catch { /* ignore */ }
        settleReject(abortReason);
      }
    });
  };
  return {
    list: () => run('readonly', (store, done, fail) => {
      const r = store.getAll();
      r.onsuccess = () => done(r.result);
      r.onerror = () => fail(normalizeStorageError(undefined, r.error));
    }),
    delete: (id) => run('readwrite', (store, done, fail) => {
      const deleteReq = store.delete(id);
      if (deleteReq && typeof deleteReq === 'object' && ('onsuccess' in deleteReq || 'onerror' in deleteReq)) {
        deleteReq.onsuccess = () => done(undefined);
        deleteReq.onerror = () => fail(normalizeStorageError(undefined, deleteReq.error));
      } else {
        done(undefined);
      }
    }),
    put: (icons) => run('readwrite', (store, done, fail) => {
      const r = store.getAll();
      r.onerror = () => fail(normalizeStorageError(undefined, r.error));
      r.onsuccess = () => {
        const merged = new Map<string, MyIcon029>(r.result.map((icon: MyIcon029) => [icon.definition.id, icon]));
        for (const icon of icons) merged.set(icon.definition.id, icon);
        if ([...merged.values()].reduce((n, icon) => n + new TextEncoder().encode(icon.definition.artwork.text).length, 0) > MY_ICONS_STORE_BYTES_029) {
          fail(new MyIconsStorageQuotaError());
          return;
        }
        for (const icon of icons) {
          const putReq = store.put(icon);
          if (putReq && typeof putReq === 'object') {
            putReq.onerror = () => {
              fail(normalizeStorageError(undefined, putReq.error));
            };
          }
        }
        done(undefined);
      };
    }),
  };
}
