import { act, renderHook, waitFor } from '@testing-library/react';
import { documentSymbolDefinition029 } from '@coral-viz/render';
import { describe, expect, it, vi } from 'vitest';
import {
  MyIconsStorageQuotaError,
  createMyIconStore029,
  defaultMyIconPlacementType029,
  iconFromImport029,
  iconRecord029,
  readIconBundle029,
  writeIconBundle029,
  type MyIcon029,
  type MyIconStore029,
} from '../src/myIcons029';
import { importIcons029 } from '../src/iconImportClient029';
import { useMyIcons029 } from '../src/useMyIcons029';

const icon = (idSuffix = '') => {
  const base = iconFromImport029({
    ok: true,
    name: `Wide${idSuffix}.svg`,
    text: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 12"><path d="M2 2h20v8H2z"/></svg>',
    viewBox: { minX: 0, minY: 0, width: 24, height: 12 },
    measures: { inputBytes: 100, canonicalBytes: 100, operations: 4, shapes: 1, depth: 0, references: 0 },
    bounds: { overhang: 0, allowance: 0.24 },
    notices: [],
    elapsedMs: 1,
  });
  return base;
};

function createMockIdbFactory(options: { initial?: MyIcon029[]; putError?: unknown } = {}): IDBFactory {
  const items = new Map<string, MyIcon029>((options.initial ?? []).map((entry) => [entry.definition.id, entry]));
  return {
    open() {
      const openReq: Record<string, any> = { result: null, error: null, onupgradeneeded: null, onsuccess: null, onerror: null, onblocked: null };
      const db = {
        createObjectStore: () => ({}),
        transaction() {
          let aborted = false;
          let finished = false;
          let scheduled = false;
          const scheduleComplete = () => {
            if (scheduled) return;
            scheduled = true;
            queueMicrotask(() => {
              queueMicrotask(() => {
                if (!aborted && !finished) {
                  finished = true;
                  tx.oncomplete?.();
                }
              });
            });
          };
          const tx: Record<string, any> = {
            error: null,
            oncomplete: null,
            onerror: null,
            onabort: null,
            abort() {
              if (aborted || finished) return;
              aborted = true;
              finished = true;
              queueMicrotask(() => tx.onabort?.());
            },
            objectStore() {
              return {
                transaction: tx,
                getAll() {
                  const req: Record<string, any> = { result: [...items.values()], error: null, onsuccess: null, onerror: null };
                  queueMicrotask(() => {
                    if (aborted) return;
                    req.onsuccess?.();
                    scheduleComplete();
                  });
                  return req;
                },
                put(value: MyIcon029) {
                  const req: Record<string, any> = { result: value.definition.id, error: null, onsuccess: null, onerror: null };
                  if (options.putError) {
                    queueMicrotask(() => {
                      if (aborted || finished) return;
                      aborted = true;
                      finished = true;
                      req.error = options.putError;
                      tx.error = options.putError;
                      req.onerror?.();
                      tx.onerror?.();
                    });
                  } else {
                    items.set(value.definition.id, value);
                    scheduleComplete();
                  }
                  return req;
                },
                delete(id: string) {
                  items.delete(id);
                  scheduleComplete();
                  return {};
                },
              };
            },
          };
          return tx;
        },
      };
      queueMicrotask(() => {
        openReq.result = db;
        openReq.onsuccess?.();
      });
      return openReq as unknown as IDBOpenDBRequest;
    },
  } as unknown as IDBFactory;
}

describe('My Icons portability and worker lifetime', () => {
  it('derives aspect-preserving 64-unit size and checks bundle digests', () => {
    const value = icon();
    expect(value.definition.size).toEqual({ width: 64, height: 32 });
    expect(readIconBundle029(writeIconBundle029([value]))).toEqual([value]);
    expect(() => readIconBundle029(writeIconBundle029([{ ...value, digest: 'tampered' }]))).toThrow(/digest/);
    expect(() => readIconBundle029(writeIconBundle029([value, value]))).toThrow(/duplicate/);
  });

  it('refuses invalid symbol identity', () => expect(() => iconRecord029({ ...icon().definition, id: '../wrong' })).toThrow());

  it('terminates on cancellation and ignores a late result', async () => {
    const worker = { onmessage: null, onerror: null, postMessage: vi.fn(), terminate: vi.fn() } as unknown as Worker;
    const controller = new AbortController();
    const promise = importIcons029([{ name: 'a.svg', text: '<svg/>' }], controller.signal, () => worker);
    controller.abort();
    await expect(promise).rejects.toMatchObject({ name: 'AbortError' });
    worker.onmessage?.({ data: { results: [] } } as MessageEvent);
    expect(worker.terminate).toHaveBeenCalledTimes(1);
  });

  it('does not fall back to unbounded main-thread import when a worker is unavailable', async () => {
    await expect(importIcons029([], new AbortController().signal, () => { throw new Error('unavailable'); })).rejects.toThrow(/browser worker/);
  });

  it('does not retain untyped bundle metadata after validating its printed source', () => {
    const value = icon();
    (value.definition.size as unknown as { width: string }).width = '64';
    value.digest = documentSymbolDefinition029(value.definition).digest;
    expect(() => readIconBundle029(writeIconBundle029([value]))).toThrow(/digest|invalid/i);
  });
});

describe('My Icons quota preservation and edition placement defaults', () => {
  it('preserves MyIconsStorageQuotaError across tx.abort when store exceeds 16 MiB', async () => {
    const huge = {
      ...icon('_huge'),
      definition: {
        ...icon('_huge').definition,
        artwork: { format: 'svg' as const, text: `<svg>${' '.repeat(17_000_000)}</svg>` },
      },
    };
    const store = createMyIconStore029(createMockIdbFactory());
    await expect(store.put([huge])).rejects.toBeInstanceOf(MyIconsStorageQuotaError);
  });

  it('converts DOM QuotaExceededError on transaction error into MyIconsStorageQuotaError', async () => {
    const quotaDomError = new DOMException('Quota exceeded', 'QuotaExceededError');
    const store = createMyIconStore029(createMockIdbFactory({ putError: quotaDomError }));
    await expect(store.put([icon()])).rejects.toBeInstanceOf(MyIconsStorageQuotaError);
  });

  it('exposes storageError verbatim and orchestrates starter pack import and 3-way conflict resolution', async () => {
    const quotaMessage = 'My Icons browser storage is full (16 MiB limit). Export a bundle or delete unused icons, then retry.';
    const stored: MyIcon029[] = [];
    let failPutWith: Error | undefined;
    const store: MyIconStore029 = {
      list: async () => [...stored],
      put: async (entries) => {
        if (failPutWith) throw failPutWith;
        for (const entry of entries) {
          const idx = stored.findIndex((item) => item.definition.id === entry.definition.id);
          if (idx >= 0) stored[idx] = entry;
          else stored.push(entry);
        }
      },
      delete: async (id) => {
        const idx = stored.findIndex((item) => item.definition.id === id);
        if (idx >= 0) stored.splice(idx, 1);
      },
    };

    const { result } = renderHook(() => useMyIcons029(store));
    await waitFor(() => expect(result.current.icons).toEqual([]));

    // Fresh starter pack import
    let outcome: Awaited<ReturnType<typeof result.current.importStarterPack>> | undefined;
    await act(async () => {
      outcome = await result.current.importStarterPack('k8s-cncf');
    });
    expect(outcome?.status).toBe('imported');
    expect(result.current.icons.length).toBeGreaterThanOrEqual(24);

    // Idempotent re-import skips all unmodified entries
    await act(async () => {
      outcome = await result.current.importStarterPack('k8s-cncf');
    });
    expect(outcome).toEqual({ status: 'already-installed', skipped: result.current.icons.length });

    // Modify one stored icon and trigger 3-way conflict detection & resolution
    const first = result.current.icons[0]!;
    const customized = iconRecord029({ ...first.definition, name: 'Custom Pod' });
    await act(async () => {
      await result.current.save([customized]);
    });
    await act(async () => {
      outcome = await result.current.importStarterPack('k8s-cncf');
    });
    expect(outcome?.status).toBe('conflict');
    if (outcome?.status === 'conflict') {
      const conflict = outcome.conflict;
      expect(conflict.plan.conflicts).toHaveLength(1);

      await act(async () => {
        outcome = await result.current.resolveStarterPackConflict(conflict, 'cancel');
      });
      expect(outcome).toEqual({ status: 'cancelled' });
      expect(result.current.icons.find((i) => i.definition.id === first.definition.id)?.definition.name).toBe('Custom Pod');

      await act(async () => {
        outcome = await result.current.resolveStarterPackConflict(conflict, 'keep-existing');
      });
      expect(outcome?.status).toBe('already-installed');
      expect(result.current.icons.find((i) => i.definition.id === first.definition.id)?.definition.name).toBe('Custom Pod');

      await act(async () => {
        outcome = await result.current.resolveStarterPackConflict(conflict, 'replace-all');
      });
      expect(outcome?.status).toBe('imported');
      expect(result.current.icons.find((i) => i.definition.id === first.definition.id)?.definition.name).toBe(first.definition.name);
    }

    // Verbatim quota error propagation
    failPutWith = new MyIconsStorageQuotaError(quotaMessage);
    let saved = true;
    await act(async () => {
      saved = await result.current.save([icon('_new')]);
    });
    expect(saved).toBe(false);
    expect(result.current.storageError).toBe(quotaMessage);
  });

  it('selects state for uml-state and first non-group word otherwise in defaultMyIconPlacementType029', () => {
    expect(defaultMyIconPlacementType029('uml-state', ['group'])).toBe('state');
    expect(defaultMyIconPlacementType029('uml-state', [])).toBe('state');
    expect(defaultMyIconPlacementType029('uml-state', ['service'])).toBe('state');
    expect(defaultMyIconPlacementType029('architecture', ['group', 'service', 'database'])).toBe('service');
    expect(defaultMyIconPlacementType029('infrastructure', ['compute', 'vm'])).toBe('compute');
    expect(defaultMyIconPlacementType029('block', ['group'])).toBe('service');
  });
});
