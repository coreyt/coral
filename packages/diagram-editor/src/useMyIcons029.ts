import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createMyIconStore029, type MyIcon029, type MyIconStore029 } from './myIcons029';
import {
  STARTER_PACK_CATALOG,
  loadStarterPack,
  planStarterPackImport029,
  type StarterPackId,
  type StarterPackImportPlan029,
} from './starterPacks';

export type StarterPackImportResolution029 = 'replace-all' | 'keep-existing' | 'cancel';

export interface StarterPackConflict029 {
  readonly packId: StarterPackId;
  readonly packName: string;
  readonly plan: StarterPackImportPlan029;
}

export type StarterPackImportOutcome029 =
  | { status: 'imported'; added: number; skipped: number; replaced: number; icons: readonly MyIcon029[] }
  | { status: 'already-installed'; skipped: number }
  | { status: 'conflict'; conflict: StarterPackConflict029 }
  | { status: 'cancelled' }
  | { status: 'failed'; error: string };

const errorMessage = (error: unknown, fallback: string) =>
  error instanceof Error && error.message ? error.message : fallback;

export function useMyIcons029(storeOverride?: MyIconStore029) {
  const store = useMemo(() => storeOverride ?? createMyIconStore029(), [storeOverride]);
  const [icons, setIcons] = useState<MyIcon029[]>([]);
  const [storageError, setStorageError] = useState('');
  const iconsRef = useRef<MyIcon029[]>(icons);
  iconsRef.current = icons;

  const refresh = useCallback(async () => {
    try {
      const next = await store.list();
      iconsRef.current = next;
      setIcons(next);
      setStorageError('');
    } catch (error) {
      setStorageError(
        errorMessage(error, 'My Icons could not be stored in this browser. Use an icon in this document or export a bundle.'),
      );
    }
  }, [store]);

  useEffect(() => { void refresh(); }, [refresh]);

  const saveWithResult = useCallback(async (entries: MyIcon029[]): Promise<{ ok: true } | { ok: false; error: string }> => {
    setStorageError('');
    try {
      await store.put(entries);
      await refresh();
      return { ok: true };
    } catch (error) {
      const message = errorMessage(
        error,
        'My Icons could not be stored. Your preview remains available for document-only use or export.',
      );
      setStorageError(message);
      return { ok: false, error: message };
    }
  }, [store, refresh]);

  const save = useCallback(async (entries: MyIcon029[]): Promise<boolean> => {
    const result = await saveWithResult(entries);
    return result.ok;
  }, [saveWithResult]);

  const remove = useCallback(async (id: string) => {
    setStorageError('');
    try {
      await store.delete(id);
      await refresh();
    } catch (error) {
      setStorageError(errorMessage(error, 'Could not delete the stored icon.'));
    }
  }, [store, refresh]);

  const importStarterPack = useCallback(async (
    packId: StarterPackId,
    options?: { signal?: AbortSignal; loader?: typeof loadStarterPack },
  ): Promise<StarterPackImportOutcome029> => {
    setStorageError('');
    const meta = STARTER_PACK_CATALOG.find((item) => item.id === packId);
    const packName = meta?.name ?? packId;
    const loader = options?.loader ?? loadStarterPack;
    const packIcons = await loader(packId);
    if (options?.signal?.aborted) return { status: 'cancelled' };

    const plan = planStarterPackImport029(packIcons, iconsRef.current);
    if (plan.conflicts.length > 0) {
      return { status: 'conflict', conflict: { packId, packName, plan } };
    }
    if (plan.toAdd.length === 0) {
      return { status: 'already-installed', skipped: plan.unchanged.length };
    }
    const result = await saveWithResult([...plan.toAdd]);
    if (!result.ok) {
      return { status: 'failed', error: result.error };
    }
    return {
      status: 'imported',
      added: plan.toAdd.length,
      skipped: plan.unchanged.length,
      replaced: 0,
      icons: plan.toAdd,
    };
  }, [saveWithResult]);

  const resolveStarterPackConflict = useCallback(async (
    conflict: StarterPackConflict029,
    resolution: StarterPackImportResolution029,
  ): Promise<StarterPackImportOutcome029> => {
    setStorageError('');
    if (resolution === 'cancel') return { status: 'cancelled' };

    const { toAdd, unchanged, conflicts } = conflict.plan;
    if (resolution === 'keep-existing') {
      if (toAdd.length === 0) {
        return { status: 'already-installed', skipped: unchanged.length + conflicts.length };
      }
      const result = await saveWithResult([...toAdd]);
      if (!result.ok) return { status: 'failed', error: result.error };
      return {
        status: 'imported',
        added: toAdd.length,
        skipped: unchanged.length + conflicts.length,
        replaced: 0,
        icons: toAdd,
      };
    }

    const entries = [...toAdd, ...conflicts.map((item) => item.incoming)];
    const result = await saveWithResult(entries);
    if (!result.ok) return { status: 'failed', error: result.error };
    return {
      status: 'imported',
      added: toAdd.length,
      skipped: unchanged.length,
      replaced: conflicts.length,
      icons: entries,
    };
  }, [saveWithResult]);

  return { icons, storageError, refresh, save, remove, importStarterPack, resolveStarterPackConflict };
}
