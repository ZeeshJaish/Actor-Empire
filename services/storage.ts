
import { addBreadcrumb, markTraceAction, recordNonFatal, startPerformanceTrace, stopPerformanceTrace } from './firebaseService';
import type { Player } from '../types';
import { type SaveIntegrityManifest, verifySaveIntegrity } from './saveIntegrity';
import { IndexedDbOperationError, waitForIndexedDbOpen, waitForIndexedDbTransaction } from './indexedDbResilience';
import { createIndexedDbSaveGenerationStore } from './indexedDbSaveGenerations';
import { createDirectV6Writer, createV6RoutedStore, type V6Writer } from './saveV6/routedStore';
import { v6StagedToken, writeIdOfV6LiveToken } from './saveV6/engine';
import { getSaveWriterConfig } from './saveWriterConfig';
import type { Player as SavedPlayer } from '../types';
import {
  loadVerifiedGameData as loadVerifiedGeneration,
  recoverPreviousGameData as recoverPreviousGeneration,
  peekVerifiedPreviousGameData as peekPreviousGeneration,
  peekVerifiedPreviousCopy as peekPreviousCopy,
  peekPreChangeMeta as peekPreChangeMetaFor,
  peekVerifiedPreChangeCopy as peekPreChangeCopyFor,
  recoverPreChangeGameData as recoverPreChangeFor,
  saveVerifiedGameData as saveVerifiedGeneration,
  stageVerifiedGameDataBatch as stageVerifiedGenerationBatch,
  promoteStagedGameDataBatch as promoteStagedGenerationBatch,
  deleteSaveGenerationFamily,
  runInSaveQueue,
  stageVerifiedGameData as stageVerifiedGeneration,
  promoteStagedGameData as promoteStagedGeneration,
  type SaveWriteCapture,
  type StagedSaveGeneration,
  type VerifiedGameLoad,
  type VerifiedSaveBatchEntry,
} from './saveGenerations';

const DB_NAME = 'ActorEmpireDB';
const STORE_NAME = 'saves';
const DB_VERSION = 1;
const SAVE_SUMMARY_PREFIX = 'actorEmpire.saveSummary.v1.';

export type SaveSlotSummary = {
  name: string;
  age: number;
  week: number;
  fame: number;
  totalPlayTimeMs: number;
  savedAt: number;
  isPendingSummary?: boolean;
  storageKey?: string;
  storageKind?: 'indexeddb' | 'localstorage';
};

export const createSaveSlotSummary = (data: any): SaveSlotSummary => ({
  name: String(data?.name || 'Actor'),
  age: Math.max(0, Math.round(Number(data?.age) || 0)),
  week: Math.max(1, Math.round(Number(data?.currentWeek) || 1)),
  fame: Math.max(0, Number(data?.stats?.fame) || 0),
  totalPlayTimeMs: Math.max(0, Math.round(Number(data?.totalPlayTimeMs) || 0)),
  savedAt: Date.now(),
});

export const writeGameSaveSummary = (key: string, data: any) => {
  try {
    localStorage.setItem(`${SAVE_SUMMARY_PREFIX}${key}`, JSON.stringify(createSaveSlotSummary(data)));
  } catch {
    // Summary caching is optional; the full IndexedDB save remains authoritative.
  }
};

export const getGameSaveSummary = (key: string): SaveSlotSummary | null => {
  try {
    const raw = localStorage.getItem(`${SAVE_SUMMARY_PREFIX}${key}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SaveSlotSummary>;
    if (!parsed || typeof parsed.name !== 'string' || !Number.isFinite(parsed.age)) return null;
    return {
      name: parsed.name,
      age: Math.max(0, Math.round(Number(parsed.age) || 0)),
      week: Math.max(1, Math.round(Number(parsed.week) || 1)),
      fame: Math.max(0, Number(parsed.fame) || 0),
      totalPlayTimeMs: Math.max(0, Math.round(Number(parsed.totalPlayTimeMs) || 0)),
      savedAt: Math.max(0, Math.round(Number(parsed.savedAt) || 0)),
      isPendingSummary: false,
      storageKey: key,
      storageKind: 'indexeddb',
    };
  } catch {
    return null;
  }
};

export const createDeferredSaveSlotSummary = (
  key: string,
  storageKind: 'indexeddb' | 'localstorage',
): SaveSlotSummary => {
  try {
    const raw = localStorage.getItem(`${key}_meta`);
    const metadata = raw ? JSON.parse(raw) as Record<string, unknown> : {};
    return {
      name: String(metadata.playerName || 'Saved Career'),
      age: Math.max(0, Math.round(Number(metadata.age) || 0)),
      week: Math.max(1, Math.round(Number(metadata.week) || 1)),
      fame: Math.max(0, Number(metadata.fame) || 0),
      totalPlayTimeMs: Math.max(0, Math.round(Number(metadata.totalPlayTimeMs) || 0)),
      savedAt: Math.max(0, Math.round(Number(metadata.savedAt) || 0)),
      isPendingSummary: true,
      storageKey: key,
      storageKind,
    };
  } catch {
    return {
      name: 'Saved Career',
      age: 0,
      week: 1,
      fame: 0,
      totalPlayTimeMs: 0,
      savedAt: 0,
      isPendingSummary: true,
      storageKey: key,
      storageKind,
    };
  }
};

const getSaveStats = (data: any) => ({
  age: data?.age,
  week: data?.currentWeek,
  logs: data?.logs?.length || 0,
  news: data?.news?.length || 0,
  pendingEvents: data?.pendingEvents?.length || 0,
  commitments: data?.commitments?.length || 0,
  releases: data?.activeReleases?.length || 0,
});

// Open (or create) the database
const openDBOnce = (): Promise<IDBDatabase> => {
  const request = indexedDB.open(DB_NAME, DB_VERSION);
  request.onupgradeneeded = (event) => {
    const db = (event.target as IDBOpenDBRequest).result;
    if (!db.objectStoreNames.contains(STORE_NAME)) {
      db.createObjectStore(STORE_NAME);
    }
  };
  return waitForIndexedDbOpen(request, { operation: 'open Actor Empire saves' });
};

/* 24 Nov 2026 (players on iPhone: "Save Could Not Open — The device storage operation failed. (open Actor Empire saves)",
   and the same refusal throwing a played week away): iOS now and then refuses one open of the save storage. The game gave
   up on that first refusal. A refused open is asked again twice, a moment apart, each time with a fresh request. Only a
   refusal is retried: a blocked or timed-out open has already waited its full limit. Nothing is written by an open. */
const OPEN_RETRY_DELAYS_MS = [250, 750] as const;

const openDB = async (): Promise<IDBDatabase> => {
  for (let attempt = 0; ; attempt += 1) {
    try {
      return await openDBOnce();
    } catch (error) {
      const refused = error instanceof IndexedDbOperationError && error.code === 'FAILED';
      if (!refused || attempt >= OPEN_RETRY_DELAYS_MS.length) {
        if (error instanceof IndexedDbOperationError) error.attempts = attempt + 1;
        throw error;
      }
      addBreadcrumb('save_storage_open_retry', { attempt: attempt + 1, device_error: (error as IndexedDbOperationError).deviceError || '' });
      await new Promise(resolve => setTimeout(resolve, OPEN_RETRY_DELAYS_MS[attempt]));
    }
  }
};

/* Week-speed Phase 3a (2026-11-23): every save goes through the routed store (services/saveV6/routedStore.ts): a slot
   on the new save (v6) is read and written as v6, any other slot by the A/B store below, unchanged. The v6 writer is
   the engine itself in a worker (Week Ahead); the main thread's App installs the store worker's writer instead. */
const abGenerationStore = createIndexedDbSaveGenerationStore(openDB, STORE_NAME);
let v6Writer: V6Writer = createDirectV6Writer(openDB);
/** App (main thread): the store worker's writer, before any save. */
export const installV6Writer = (writer: V6Writer) => { v6Writer = writer; };
/** Week Ahead's worker, before any save (25 Nov 2026): its careers are its own copies, and it works on none of them while
 *  one is being written (weekAheadWorkerMain.ts), so its v6 saves are made piece by piece, as the store worker's are. */
export const installOwnCopyV6Writer = () => { v6Writer = createDirectV6Writer(openDB, { ownCopy: true }); };
const indexedDbGenerationStore = createV6RoutedStore(abGenerationStore, {
  openDb: openDB,
  writer: () => v6Writer,
  onMigrationSkipped: (key, error) => recordNonFatal(error, 'v6_migration_skipped', { key }),
  onLowerMarkerKept: key => addBreadcrumb('save_v6:lower_marker_kept', { key }),
});

export const saveVerifiedGameData = async (
  key: string,
  player: Player,
  manifest: SaveIntegrityManifest,
  options: { retainPrevious?: boolean; needsRecoveryCheckpoint?: boolean; requireLive?: { digest: string; token: string | null }; settle?: 'accepted' | 'durable'; capture?: SaveWriteCapture } = {},
): Promise<void> => saveVerifiedGeneration(indexedDbGenerationStore, key, player, manifest, options);
/* Phase 3a fix (2026-11-24): call right after the manifest is made, in the same tick, and pass the result to
   saveVerifiedGameData's `capture` (saveGenerations.ts SaveWriteCapture says why); release it when the save is over. */
export const captureVerifiedSave = (key: string, player: Player, manifest: SaveIntegrityManifest): SaveWriteCapture | null =>
  indexedDbGenerationStore.captureForWrite?.(key, player, manifest) ?? null;
export const releaseVerifiedSaveCapture = (capture: SaveWriteCapture): void => { indexedDbGenerationStore.releaseCapture?.(capture); };

/* Week Ahead (2026-11-12): the worker writes the week's save with its own store (services/weekAhead). */
export const getVerifiedLiveSave = (key: string) => indexedDbGenerationStore.exportVerifiedLive?.(key) ?? null;
export const setVerifiedLiveSave = (key: string, info: { digest: string; token: string | null } | null) => {
  indexedDbGenerationStore.importVerifiedLive?.(key, info);
};
export const runInVerifiedSaveQueue = <T,>(key: string, operation: () => Promise<T>): Promise<T> => (
  /* Phase 3a: work done elsewhere on this slot (Week Ahead's take) also waits for the v6 commits already handed over */
  runInSaveQueue(indexedDbGenerationStore, key, async () => { await indexedDbGenerationStore.settled(key); return operation(); })
);
export const stageVerifiedGameData = (
  key: string, player: Player, manifest: SaveIntegrityManifest, live: { digest: string; token: string | null },
  options: { needsRecoveryCheckpoint?: boolean; stagedWeek?: unknown } = {},
): Promise<StagedSaveGeneration> => stageVerifiedGeneration(indexedDbGenerationStore, key, player, manifest, live, options);
export const promoteStagedGameData = (key: string, staged: StagedSaveGeneration, live: { digest: string; token: string | null } | null = null) => (
  promoteStagedGeneration(indexedDbGenerationStore, key, staged, live)
);

/* Phase 5, 5-1b (28 Nov 2026): the week Week Ahead wrote ahead before the app closed, for the first tap after the career
   opens again (App.tsx tryReopenWeek; services/weekAhead/reopenWeek.ts). peekStagedWeek reads the slot's three small heads
   only. loadStagedWeek reads the staged career, checks every record (engine.ts loadV6Head) and the career against its
   manifest, as an open does, and gives it back. promoteStagedWeek makes it live through the save worker, in the slot's
   save queue, only on top of the live copy this session knows. A v6 slot only: an A/B staged week is never used after a
   reopen (its older copy is the slot's backup). */
export interface StagedWeekPeek {
  writeId: string; basisWriteId: string | null; liveWriteId: string | null;
  careerId: string; age: number; week: number; appVersion: string; digest: string; stagedWeek: unknown;
}
export const peekStagedWeek = async (key: string): Promise<StagedWeekPeek | null> => {
  if (!/^actorEmpireSave_\d+$/.test(key) || !(await indexedDbGenerationStore.isV6Slot(key, true))) return null;
  const found = await indexedDbGenerationStore.peekStagedV6(key);
  if (!found) return null;
  const { staged } = found;
  return {
    writeId: staged.writeId, basisWriteId: staged.basisWriteId, liveWriteId: found.liveWriteId,
    careerId: staged.careerId, age: staged.age, week: staged.week, appVersion: staged.appVersion,
    digest: staged.manifest.digest, stagedWeek: staged.stagedWeek ?? null,
  };
};
export const loadStagedWeek = async (key: string, writeId: string): Promise<{
  player: Player; manifest: SaveIntegrityManifest; needsRecoveryCheckpoint: boolean; ms: { load: number; verify: number };
} | null> => {
  const started = performance.now();
  const loaded = await indexedDbGenerationStore.loadStagedV6(key, writeId);
  if (!loaded) return null;
  const read = performance.now();
  const player = loaded.player as Player;
  const verification = verifySaveIntegrity(player, loaded.staged.manifest);
  if ('violations' in verification) throw new Error(`The week written ahead failed its check: ${verification.violations.slice(0, 3).join('; ')}`);
  return {
    player, manifest: loaded.staged.manifest, needsRecoveryCheckpoint: loaded.staged.needsRecoveryCheckpoint === true,
    ms: { load: Math.round(read - started), verify: Math.round(performance.now() - read) },
  };
};
/** The v6 commit this session knows as the slot's live one (null: none known, or an A/B slot). */
export const knownLiveWriteIdOf = (key: string): string | null => writeIdOfV6LiveToken(getVerifiedLiveSave(key)?.token);
export const promoteStagedWeek = (key: string, writeId: string, digest: string, live: { digest: string; token: string | null } | null) => (
  promoteStagedGeneration(indexedDbGenerationStore, key, { slot: 'CURRENT', digest, token: v6StagedToken(writeId) }, live)
);

export const loadVerifiedGameData = async (key: string): Promise<VerifiedGameLoad> => {
  /* Phase 3a, the exit door (saveV6Exit): a v6 slot is written back as an A/B copy before it opens, and leaves v6.
     A failure leaves it on v6 (it opens as v6 and the door is tried again next time). */
  if (getSaveWriterConfig().saveV6Exit && /^actorEmpireSave_\d+$/.test(key) && await indexedDbGenerationStore.isV6Slot(key, true)) {
    try {
      const [player, manifest] = await indexedDbGenerationStore.readMany!([key, `${key}__integrity`]);
      if (player && typeof player === 'object' && (player as { kind?: unknown }).kind !== 'ACTOR_EMPIRE_INVALID_PAYLOAD' && manifest) {
        await indexedDbGenerationStore.exitV6(key, player as SavedPlayer, manifest as SaveIntegrityManifest);
        addBreadcrumb('save_v6:exit_door', { key });
      }
    } catch (error) {
      recordNonFatal(error, 'v6_exit_door_failed', { key });
    }
  }
  return loadVerifiedGeneration(indexedDbGenerationStore, key);
};

/** Phase 3a: whether the slot's live save is the new save (v6). */
export const isV6SaveSlot = (key: string): Promise<boolean> => indexedDbGenerationStore.isV6Slot(key, true);

/** Phase 3a: a v6 slot's pre-v6 snapshot (its A/B copies, kept untouched when it moved to v6), read only, or null. */
export const peekPreV6Snapshot = async (key: string): Promise<{ player: SavedPlayer; savedAt: number | null; appVersion: string | null } | null> => {
  if (!(await indexedDbGenerationStore.isV6Slot(key, true))) return null;
  try {
    const load = await loadVerifiedGeneration(abGenerationStore, key);
    return load.status === 'CURRENT' ? { player: load.player, savedAt: load.savedAt, appVersion: load.appVersion } : null;
  } catch {
    return null;
  }
};
/** Phase 3a: restores the pre-v6 snapshot as the slot's newest v6 commit (the snapshot itself stays). */
export const recoverPreV6Snapshot = async (key: string): Promise<SavedPlayer> => {
  const [player, manifest] = await (abGenerationStore.readMany ? abGenerationStore.readMany([key, `${key}__integrity`]) : Promise.all([abGenerationStore.read(key), abGenerationStore.read(`${key}__integrity`)]));
  if (!player || typeof player !== 'object' || !manifest) throw new Error('The copy from before the new save could not be read.');
  await saveVerifiedGeneration(indexedDbGenerationStore, key, player as SavedPlayer, manifest as SaveIntegrityManifest, { retainPrevious: true });
  const reloaded = await loadVerifiedGeneration(indexedDbGenerationStore, key);
  if (reloaded.status !== 'CURRENT') throw new Error('The restored copy failed its check after the restore.');
  return reloaded.player;
};
/** Phase 3a: waits for every v6 commit already handed over for this slot (an export reads what is saved). */
export const waitForSavedGameData = (key: string): Promise<void> => indexedDbGenerationStore.settled(key);
/** 25 Nov 2026: whether a v6 save of this slot is still being written by the save worker. */
export const isSavedGameDataInFlight = (key: string): boolean => v6Writer.inFlight?.(key) === true;

export const peekVerifiedPreviousGameData = async (key: string): Promise<Player | null> => (
  peekPreviousGeneration(indexedDbGenerationStore, key)
);

/** Phase 2a (2026-11-17): the verified backup copy with its save time and writer (read only), or null. */
export const peekVerifiedPreviousCopy = async (key: string) => (
  peekPreviousCopy(indexedDbGenerationStore, key)
);

export const recoverPreviousGameData = async (key: string): Promise<Player> => (
  recoverPreviousGeneration(indexedDbGenerationStore, key)
);

/** Week-speed Phase 2b (2026-11-22): the slot's pre-change copy (its meta is a few bytes; the copy is a whole career,
 *  read only when it is about to be offered), and its restore (services/saveGenerations.ts). */
export const peekPreChangeMeta = async (key: string) => (
  peekPreChangeMetaFor(indexedDbGenerationStore, key)
);
export const peekVerifiedPreChangeCopy = async (key: string) => (
  peekPreChangeCopyFor(indexedDbGenerationStore, key)
);
export const recoverPreChangeGameData = async (key: string): Promise<Player> => (
  recoverPreChangeFor(indexedDbGenerationStore, key)
);

/* Phase 1 of the week-speed plan (2026-11-17), the purchase ledger (plan rule 5), on today's A/B save. Each paid
   consumable the game grants is written here, outside every slot, before the save that carries it, so a restored
   backup (Recover Safe Save, the bad-head fallback) or any older copy can get it back: when a career opens, each
   entry for that slot and career that the career has not processed, and that came after the opened copy was
   saved, is granted again once and saved (App.tsx). Play and StoreKit never hand over a finished or consumed
   purchase again, so nothing else could. Older builds never read this key (they list only actorEmpireSave_N). */
export interface PurchaseLedgerEntry {
  transactionId: string;
  productId: string;
  slot: number;
  careerId: string;
  /** When the grant was applied (before the save that carries it was prepared). */
  at: number;
}
const PURCHASE_LEDGER_KEY = 'actorEmpirePurchaseLedger';
const PURCHASE_LEDGER_LIMIT = 300;
const readLedgerEntries = (value: unknown): PurchaseLedgerEntry[] => {
  const entries = value && typeof value === 'object' && (value as { kind?: unknown }).kind === 'ACTOR_EMPIRE_PURCHASE_LEDGER'
    ? (value as { entries?: unknown }).entries : null;
  return Array.isArray(entries)
    ? entries.filter((entry): entry is PurchaseLedgerEntry => Boolean(entry && typeof entry.transactionId === 'string'
      && typeof entry.productId === 'string' && typeof entry.careerId === 'string' && Number.isFinite(entry.slot) && Number.isFinite(entry.at)))
    : [];
};
/** Adds grants to the ledger in one small transaction (read, merge by transaction id, write). */
export const addPurchaseLedgerEntries = async (entries: PurchaseLedgerEntry[]): Promise<void> => {
  if (entries.length === 0) return;
  const db = await openDB();
  try {
    const transaction = db.transaction(STORE_NAME, 'readwrite');
    const store = transaction.objectStore(STORE_NAME);
    const request = store.get(PURCHASE_LEDGER_KEY);
    request.onsuccess = () => {
      const current = readLedgerEntries(request.result);
      const known = new Set(current.map(entry => entry.transactionId));
      const merged = [...current, ...entries.filter(entry => !known.has(entry.transactionId))].slice(-PURCHASE_LEDGER_LIMIT);
      store.put({ kind: 'ACTOR_EMPIRE_PURCHASE_LEDGER', version: 1, entries: merged }, PURCHASE_LEDGER_KEY);
    };
    await waitForIndexedDbTransaction(transaction, { operation: 'record purchase ledger' });
  } finally {
    db.close();
  }
};
export const readPurchaseLedger = async (): Promise<PurchaseLedgerEntry[]> => {
  const db = await openDB();
  try {
    const transaction = db.transaction(STORE_NAME, 'readonly');
    const request = transaction.objectStore(STORE_NAME).get(PURCHASE_LEDGER_KEY);
    await waitForIndexedDbTransaction(transaction, { operation: 'read purchase ledger' });
    return readLedgerEntries(request.result);
  } finally {
    db.close();
  }
};

export const replaceAllVerifiedGameData = async (entries: VerifiedSaveBatchEntry[]): Promise<void> => {
  const staged = await stageVerifiedGenerationBatch(indexedDbGenerationStore, entries);
  await promoteStagedGenerationBatch(indexedDbGenerationStore, staged);
};

export const deleteVerifiedGameData = async (key: string): Promise<void> => {
  await deleteSaveGenerationFamily(indexedDbGenerationStore, key);
  try {
    localStorage.removeItem(`${SAVE_SUMMARY_PREFIX}${key}`);
  } catch {
    // IndexedDB deletion remains authoritative.
  }
};

export const saveGameData = async (
  key: string,
  data: any,
  options: { rethrow?: boolean } = {}
): Promise<void> => {
  const traceName = 'save_game_data';
  markTraceAction('save_write_started', {
    save_key: key,
    save_slot: data?.flags?.lastLoadedSlot || key,
  });
  startPerformanceTrace(traceName, { key });
  const startedAt = performance.now();
  try {
      const db = await openDB();
      try {
        const transaction = db.transaction(STORE_NAME, 'readwrite');
        const store = transaction.objectStore(STORE_NAME);
        // IndexedDB already performs a structured clone. Avoid an extra JSON
        // stringify/parse here because large long-running saves can stutter
        // mobile WebViews when autosave runs.
        store.put(data, key);
        await waitForIndexedDbTransaction(transaction, { operation: `save game data ${key}` });
        writeGameSaveSummary(key, data);
        markTraceAction('save_write_completed', { save_key: key, save_slot: data?.flags?.lastLoadedSlot || key });
        addBreadcrumb('save_game:success', { key, ...getSaveStats(data) });
      } finally {
        db.close();
      }
  } catch (err) {
      console.error("Failed to save game data", err);
      markTraceAction('save_write_failed', { save_key: key, save_slot: data?.flags?.lastLoadedSlot || key });
      recordNonFatal(err, 'save_game_failed', { key, ...getSaveStats(data) });
      if (options.rethrow) throw err;
  } finally {
      stopPerformanceTrace(traceName, { duration_ms: Math.round(performance.now() - startedAt) });
  }
};

export const loadGameData = async (key: string): Promise<any> => {
  const traceName = 'load_game_data';
  markTraceAction('save_load_started', {
    save_key: key,
    save_slot: key,
  });
  startPerformanceTrace(traceName, { key });
  const startedAt = performance.now();
  try {
      /* Phase 3a: Send to dev reads what is saved, after the v6 commits already handed over */
      await indexedDbGenerationStore.settled(key).catch(() => undefined);
      const result = await indexedDbGenerationStore.read(key);
      if (result && typeof result === 'object' && (result as any).kind === 'ACTOR_EMPIRE_INVALID_PAYLOAD') {
        throw new Error('Saved payload failed its content verification.');
      }
      markTraceAction('save_load_completed', { save_key: key, save_slot: (result as any)?.flags?.lastLoadedSlot || key });
      addBreadcrumb('load_game:success', { key, found: !!result, ...getSaveStats(result) });
      return result;
  } catch (err) {
      console.error("Failed to load game data", err);
      markTraceAction('save_load_failed', { save_key: key, save_slot: key });
      recordNonFatal(err, 'load_game_failed', { key });
      return null;
  } finally {
      stopPerformanceTrace(traceName, { duration_ms: Math.round(performance.now() - startedAt) });
  }
};

export const deleteGameData = async (key: string): Promise<void> => {
  try {
      const db = await openDB();
      try {
        const transaction = db.transaction(STORE_NAME, 'readwrite');
        const store = transaction.objectStore(STORE_NAME);
        store.delete(key);
        await waitForIndexedDbTransaction(transaction, { operation: `delete game data ${key}` });
        try {
          localStorage.removeItem(`${SAVE_SUMMARY_PREFIX}${key}`);
        } catch {
          // IndexedDB deletion already succeeded.
        }
        addBreadcrumb('delete_game:success', { key });
      } finally {
        db.close();
      }
  } catch (err) {
      console.error("Failed to delete game data", err);
      recordNonFatal(err, 'delete_game_failed', { key });
  }
};

export const listGameDataKeys = async (): Promise<string[]> => {
  try {
    const db = await openDB();
    try {
      const transaction = db.transaction(STORE_NAME, 'readonly');
      const request = transaction.objectStore(STORE_NAME).getAllKeys();
      await waitForIndexedDbTransaction(transaction, { operation: 'list game save keys' });
      return request.result.map(key => String(key));
    } finally {
      db.close();
    }
  } catch (error) {
    recordNonFatal(error, 'indexeddb_list_keys_failed');
    return [];
  }
};

export const exportPublicGameData = async (): Promise<Array<{ key: string; value: any }>> => {
  try {
      /* Phase 3a: a slot on the new save may hold no A/B key at all (a career started after the switch): its v6 heads
         list it. Every slot's saves already handed over are waited for, so the export holds what was saved. */
      const all = await listGameDataKeys();
      const keys = [...new Set([
        ...all.filter(key => key === 'actorEmpireSave' || /^actorEmpireSave_[1-3]$/.test(key)),
        ...all.map(key => /^v6:(actorEmpireSave_[1-3]):head:[AB]$/.exec(key)?.[1]).filter((key): key is string => Boolean(key)),
      ])].sort();
      await Promise.all(keys.map(key => indexedDbGenerationStore.settled(key).catch(() => undefined)));
      const entries = await Promise.all(keys.map(async key => ({
          key,
          value: await loadGameData(key),
      })));
      return entries.filter(entry => entry.value !== undefined && entry.value !== null);
  } catch (err) {
      console.error("Failed to export game data", err);
      recordNonFatal(err, 'export_game_data_failed');
      return [];
  }
};
