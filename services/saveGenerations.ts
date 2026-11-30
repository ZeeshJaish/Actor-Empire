import type { Player } from '../types';
import { NPC_DATABASE } from './npcLogic';
import { getMissingContractActorIds, recoverNpcProfilesFromPrevious, restoreContractActorProfiles } from './npcRetention';
import {
    SAVE_INTEGRITY_FORMAT_VERSION,
    type SaveIntegrityManifest,
    verifySaveIntegrity,
    wasManifestIssuedFor,
} from './saveIntegrity';
import { APP_DISPLAY_VERSION } from './appVersion';
import { NewerSaveFormatError, SAVE_FORMAT_GENERATION, createSlotFormatMarker, formatGenerationForWrite, isSlotFormatMarker, slotFormatKey, thisBuildCanOpen, type SlotFormatMarker } from './saveFormatGuard';

export interface SaveGenerationKeys {
    current: string;
    candidate: string;
    previous: string;
    integrity: string;
    quarantine: string;
}

export interface StoredSaveGeneration {
    kind: 'ACTOR_EMPIRE_SAVE_GENERATION';
    formatVersion: typeof SAVE_INTEGRITY_FORMAT_VERSION;
    player: Player;
    manifest: SaveIntegrityManifest;
    needsRecoveryCheckpoint: boolean;
}

export interface PromoteSaveGenerationInput {
    keys: SaveGenerationKeys;
    retainPrevious: boolean;
    expectedCandidateDigest?: string;
}

export interface WriteVerifiedGenerationInput {
    keys: SaveGenerationKeys;
    generation: StoredSaveGeneration;
    retainPrevious: boolean;
    expectedCandidateDigest: string;
    /** Phase 1 (2026-11-17), Week Ahead's tap-time write: written only on top of this exact live copy (same digest,
     *  same head token); if anything was written since, nothing is written and the write fails. */
    requireLive?: { digest: string; token: string | null };
    /** Phase 1 (2026-11-17): small records written in the same transaction (a slot's first format marker). */
    alsoPut?: Array<{ key: string; value: unknown }>;
    /** Phase 2b (2026-11-22): this is the slot's first format 2 write, so its live format 1 copy is kept as the
     *  pre-change copy first (once: a backend skips it when one is already kept). */
    keepPreChange?: PreChangeRequest;
    /** Phase 3a (2026-11-23): a v6 backend may return once the write is handed to its worker ('accepted': the week
     *  and the autosave, which the main thread need not wait for) instead of when it is durable (the default). */
    settle?: 'accepted' | 'durable';
    /** Phase 3a fix (2026-11-24): the career as it was when its manifest was made, already handed to the backend's
     *  writer (SaveGenerationStore.captureForWrite). A v6 commit writes that copy; the A/B backend ignores it. */
    capture?: SaveWriteCapture;
}

/* Phase 3a fix (2026-11-24, Redmi, a player's career): a save can wait for its turn (the save queue, iOS's background
   task) after its manifest is made, and a screen can change part of the career in place meanwhile. The A/B backend
   reads its stored copy back and checks it against the manifest, so such a write fails and is made again. A v6
   commit is checked in its worker by the bytes only, so it stored that changed career under the old manifest, and the
   next open refused it ("Safe backup found"). A capture hands the career to the writer in the same tick the manifest
   was made, so what the v6 commit writes is always the career the manifest describes. */
export interface SaveWriteCapture { readonly id: number; readonly slotKey: string; readonly digest: string }

/* Week-speed Phase 2b (2026-11-22), the pre-change copy (the plan's Phase 2 rule 3, needed before 2b ships). The first
   time a slot is written in format 2 (a 2b writer switch on: cinema receipt v2, packed cells, the face table), the
   copy that was live just before, still format 1 and verified by this session, is kept under its own key with a small
   meta record beside it. The recovery list offers it when both A/B copies fail to load, or when a flagged version
   wrote them (services/recoveryList.ts). It is written in the same transaction as that first format 2 save, so it is
   there exactly when format 2 is. Older builds never read these keys: they list only actorEmpireSave_N, the export
   takes only those, and 1.0.30's format guard reads only its own marker. The copy goes with the slot (delete, import)
   and when a different career's save lands in the slot. Kept at least one release; a later release removes it. */
export const PRE_CHANGE_COPY_SUFFIX = '__prechange';
export const PRE_CHANGE_META_SUFFIX = '__prechange_meta';
export const getPreChangeKeys = (currentKey: string): { copy: string; meta: string } => ({
    copy: `${currentKey}${PRE_CHANGE_COPY_SUFFIX}`,
    meta: `${currentKey}${PRE_CHANGE_META_SUFFIX}`,
});

export interface PreChangeRequest {
    /** The app version keeping the copy (it wrote the first format 2 save). */
    keptBy: string;
}

export interface PreChangeMeta {
    kind: 'ACTOR_EMPIRE_PRECHANGE_META';
    version: 1;
    careerName: string;
    age: number;
    week: number;
    /** When the kept copy itself was saved (its manifest), and by which version. */
    savedAt: number | null;
    appVersion: string | null;
    digest: string;
    keptBy: string;
    keptAt: number;
}

export const isPreChangeMeta = (value: unknown): value is PreChangeMeta => Boolean(
    value && typeof value === 'object'
    && (value as PreChangeMeta).kind === 'ACTOR_EMPIRE_PRECHANGE_META'
    && (value as PreChangeMeta).version === 1
    && typeof (value as PreChangeMeta).digest === 'string'
);

/** The meta record for a kept copy, from the copy's stored player (format 1: a plain player) and its manifest. */
export const preChangeMetaOf = (player: unknown, manifest: unknown, request: PreChangeRequest): PreChangeMeta => {
    const row = (player && typeof player === 'object' ? player : {}) as { name?: unknown; age?: unknown; currentWeek?: unknown };
    const facts = (manifest && typeof manifest === 'object' ? manifest : {}) as { digest?: unknown; createdAt?: unknown; appVersion?: unknown };
    return {
        kind: 'ACTOR_EMPIRE_PRECHANGE_META',
        version: 1,
        careerName: typeof row.name === 'string' ? row.name : '',
        age: Number(row.age) || 1,
        week: Number(row.currentWeek) || 1,
        savedAt: Number.isFinite(Number(facts.createdAt)) && facts.createdAt !== null ? Number(facts.createdAt) : null,
        appVersion: typeof facts.appVersion === 'string' ? facts.appVersion : null,
        digest: typeof facts.digest === 'string' ? facts.digest : '',
        keptBy: request.keptBy,
        keptAt: Date.now(),
    };
};

/** Week Ahead (2026-11-12): a generation written ahead into the older slot, not live yet. */
export interface StagedSaveGeneration {
    slot: 'CURRENT' | 'PREVIOUS';
    digest: string;
    /** The head token when it was staged; any later write changes or removes it. */
    token: string | null;
}

export interface StageVerifiedGenerationInput {
    keys: SaveGenerationKeys;
    generation: StoredSaveGeneration;
    expectedCandidateDigest: string;
    /** The live copy this session verified: it must still be the live one, with the same head token. */
    live: { digest: string; token: string | null };
    /** Phase 2b (2026-11-22): as WriteVerifiedGenerationInput.keepPreChange (a staged week can be the first format 2 write). */
    keepPreChange?: PreChangeRequest;
    /** Phase 5, 5-1b (28 Nov 2026): the week's other outputs, kept with a v6 staged head (an A/B store ignores it). */
    stagedWeek?: unknown;
}

export interface PromoteStagedGenerationInput {
    keys: SaveGenerationKeys;
    staged: StagedSaveGeneration;
    /** 25 Nov 2026: the slot's live copy as this session knows it now. A v6 week written ahead may go live on top of it
     *  although the session saved again since; an A/B one only on the copy it was written on (a save takes its place). */
    live?: { digest: string; token: string | null } | null;
}

export interface RecoverSaveGenerationInput {
    keys: SaveGenerationKeys;
}

export interface PromoteSaveGenerationBatchInput {
    keys: SaveGenerationKeys[];
    expectedCandidateDigests?: Record<string, string>;
}

export interface SaveGenerationStore {
    read(key: string): Promise<unknown | null>;
    /** One consistent transaction snapshot, including across other tab writers. */
    readMany?(keys: readonly string[]): Promise<Array<unknown | null>>;
    write(key: string, value: unknown): Promise<void>;
    /** Optional atomic backend: verify the actual stored current/header before
     * committing either current or previous; reject a different requested digest.
     * Older backends retain the independently staged/read-back/promoted path. */
    writeVerifiedGeneration?(input: WriteVerifiedGenerationInput): Promise<void>;
    /** Optional: tells an A/B backend that this session just verified the live copy on load,
     * so its next write need not read that copy back and check it again. */
    rememberVerifiedCurrent?(currentKey: string, digest: string): void;
    /** Optional (Week Ahead): what this session verified about the live copy, to hand to another thread. */
    exportVerifiedLive?(currentKey: string): { digest: string; token: string | null } | null;
    /** Optional (Week Ahead): take over what another thread of this session verified or committed. */
    importVerifiedLive?(currentKey: string, info: { digest: string; token: string | null } | null): void;
    /** Optional (Week Ahead): write a verified generation ahead into the older slot without making it live. */
    stageVerifiedGeneration?(input: StageVerifiedGenerationInput): Promise<StagedSaveGeneration>;
    /** Optional (Week Ahead): make a staged generation live (head only), if nothing was written since. */
    promoteStagedGeneration?(input: PromoteStagedGenerationInput): Promise<{ digest: string; token: string }>;
    /** Optional (Phase 3a fix, 2026-11-24): hands this career to the backend's writer now, in the caller's tick, for
     *  the write that follows (WriteVerifiedGenerationInput.capture); null when this backend will not need it. */
    captureForWrite?(currentKey: string, player: Player, manifest: SaveIntegrityManifest): SaveWriteCapture | null;
    /** Optional: lets go of a capture no write took (a no-op for one a write took). */
    releaseCapture?(capture: SaveWriteCapture): void;
    remove(key: string): Promise<void>;
    promoteGeneration(input: PromoteSaveGenerationInput): Promise<void>;
    recoverGeneration(input: RecoverSaveGenerationInput): Promise<void>;
    promoteGenerationBatch(input: PromoteSaveGenerationBatchInput): Promise<void>;
}

export interface VerifiedSaveBatchEntry {
    currentKey: string;
    player: Player;
    manifest: SaveIntegrityManifest;
}

export interface StagedSaveBatch {
    keys: SaveGenerationKeys[];
    expectedCandidateDigests?: Record<string, string>;
    /** Phase 2b (2026-11-19): the format each imported career is written in (formatGenerationForWrite), by key. */
    formats?: Record<string, number>;
}

export type VerifiedGameLoad =
    | { status: 'MISSING'; player: null; previous: null; violations: string[] }
    | {
        status: 'CURRENT'; player: Player; previous: null; violations: string[]; needsRecoveryCheckpoint: boolean;
        /** Phase 1 (2026-11-17): when this copy was saved (its manifest), for the purchase ledger. */
        savedAt: number | null;
        /** Phase 1 (2026-11-17): the head record was not recognised; which copy was loaded instead. */
        headFallback?: 'CURRENT' | 'PREVIOUS_NEWER';
        /** Phase 2a (2026-11-17): the app version that wrote this copy (null before 2a), for the recovery list. */
        appVersion: string | null;
    }
    | { status: 'LEGACY_UNVERIFIED'; player: Player; previous: null; violations: string[] }
    | {
        status: 'RECOVERY_AVAILABLE'; player: null; previous: Player; violations: string[];
        /** Phase 2a (2026-11-17): the backup copy's save time and writer, for the recovery list. */
        previousSavedAt?: number | null; previousAppVersion?: string | null;
    }
    | { status: 'UNRECOVERABLE'; player: null; previous: null; violations: string[] }
    /** Phase 1 (2026-11-17), the format guard: a newer version wrote this slot in a format this build cannot read. */
    | { status: 'NEWER_FORMAT'; player: null; previous: null; violations: string[] };

export const getSaveGenerationKeys = (currentKey: string): SaveGenerationKeys => ({
    current: currentKey,
    candidate: `${currentKey}__candidate`,
    previous: `${currentKey}__previous`,
    integrity: `${currentKey}__integrity`,
    quarantine: `${currentKey}__quarantine`,
});

const databaseNpcIds = new Set(NPC_DATABASE.map(npc => npc.id));

/* Phase 1 (2026-11-17), the format guard (services/saveFormatGuard.ts). A slot's marker is read once per store and
   key (no newer build can write while this one runs) and written once, with the slot's first save by this build. */
const slotMarkers = new WeakMap<SaveGenerationStore, Map<string, SlotFormatMarker | null>>();
const slotMarkerCache = (store: SaveGenerationStore) => {
    let cache = slotMarkers.get(store);
    if (!cache) { cache = new Map(); slotMarkers.set(store, cache); }
    return cache;
};
export const readSlotFormatMarker = async (store: SaveGenerationStore, currentKey: string): Promise<SlotFormatMarker | null> => {
    const cache = slotMarkerCache(store);
    if (cache.has(currentKey)) return cache.get(currentKey) ?? null;
    const raw = await store.read(slotFormatKey(currentKey));
    const marker = isSlotFormatMarker(raw) ? raw : null;
    cache.set(currentKey, marker);
    return marker;
};
/** Throws NewerSaveFormatError when a newer version owns this slot; otherwise returns its marker (null: none yet). */
const guardSlotWrite = async (store: SaveGenerationStore, currentKey: string): Promise<SlotFormatMarker | null> => {
    const marker = await readSlotFormatMarker(store, currentKey);
    if (!thisBuildCanOpen(marker)) throw new NewerSaveFormatError(currentKey);
    return marker;
};
/** After a slot's first write by this build: its marker (a failed marker write is tried again with the next save).
 *  Phase 2b (2026-11-19): a marker older than what was just written (format 2) is raised too. */
const markSlotFormat = async (store: SaveGenerationStore, currentKey: string, marker: SlotFormatMarker | null, formatGeneration = SAVE_FORMAT_GENERATION): Promise<void> => {
    if (marker && Number(marker.formatGeneration) >= formatGeneration) return;
    const next = createSlotFormatMarker(APP_DISPLAY_VERSION, formatGeneration);
    try {
        await store.write(slotFormatKey(currentKey), next);
        slotMarkerCache(store).set(currentKey, next);
    } catch { /* optional now: written with the next save */ }
};

/** Phase 2b (2026-11-22): the pre-change request for a write in `writeFormat`, when it is the slot's first format 2
 *  write (its marker says an older format, or there is none yet); otherwise none. */
const preChangeFor = (marker: SlotFormatMarker | null, writeFormat: number): PreChangeRequest | undefined => (
    writeFormat > SAVE_FORMAT_GENERATION && !(marker && Number(marker.formatGeneration) >= writeFormat)
        ? { keptBy: APP_DISPLAY_VERSION }
        : undefined
);

/** Phase 2b (2026-11-22): removes a slot's pre-change copy (its meta first, so a half-done removal is never offered). */
export const removePreChangeCopy = async (store: SaveGenerationStore, currentKey: string): Promise<void> => {
    const keys = getPreChangeKeys(currentKey);
    await store.remove(keys.meta);
    await store.remove(keys.copy);
};

/** Phase 2b (2026-11-22): a kept copy belongs to the career saved in its slot. When a different career's save lands
 *  there (a copy an older build's delete left behind, or an heir taking over), the copy goes, so it is never offered
 *  for the wrong career. Checked once per slot and session: the meta is a few bytes. */
const preChangeChecked = new WeakMap<SaveGenerationStore, Set<string>>();
const dropStalePreChange = async (store: SaveGenerationStore, currentKey: string, player: Player): Promise<void> => {
    let checked = preChangeChecked.get(store);
    if (!checked) {
        checked = new Set();
        preChangeChecked.set(store, checked);
    }
    if (checked.has(currentKey)) return;
    checked.add(currentKey);
    try {
        const meta = await store.read(getPreChangeKeys(currentKey).meta);
        if (isPreChangeMeta(meta) && meta.careerName !== String(player.name || '')) await removePreChangeCopy(store, currentKey);
    } catch { /* optional: checked again next session */ }
};

const saveQueues = new WeakMap<SaveGenerationStore, Map<string, Promise<void>>>();

const runExclusiveSave = async <T>(
    store: SaveGenerationStore,
    currentKey: string,
    operation: () => Promise<T>,
): Promise<T> => {
    let queues = saveQueues.get(store);
    if (!queues) {
        queues = new Map();
        saveQueues.set(store, queues);
    }
    const previous = queues.get(currentKey) || Promise.resolve();
    const current = previous.catch(() => undefined).then(operation);
    const marker = current.then(() => undefined, () => undefined);
    queues.set(currentKey, marker);
    try {
        return await current;
    } finally {
        if (queues.get(currentKey) === marker) queues.delete(currentKey);
    }
};

/** Week Ahead (2026-11-12): writes a prepared next week ahead (not live). Same candidate rule as a save. */
export const stageVerifiedGameData = async (
    store: SaveGenerationStore,
    currentKey: string,
    player: Player,
    manifest: SaveIntegrityManifest,
    live: { digest: string; token: string | null },
    options: { needsRecoveryCheckpoint?: boolean; stagedWeek?: unknown } = {},
): Promise<StagedSaveGeneration> => runExclusiveSave(store, currentKey, async () => {
    const formatMarker = await guardSlotWrite(store, currentKey);
    if (!store.stageVerifiedGeneration) throw new Error('This save store cannot stage a generation.');
    if (!wasManifestIssuedFor(player, manifest)) {
        const initialVerification = verifySaveIntegrity(player, manifest);
        if ('violations' in initialVerification) throw new Error(`Candidate integrity failed before staging: ${initialVerification.violations.join('; ')}`);
    }
    await dropStalePreChange(store, currentKey, player);
    const stagedFormat = formatGenerationForWrite(player);
    const keepPreChange = preChangeFor(formatMarker, stagedFormat);
    const staged = await store.stageVerifiedGeneration({
        keys: getSaveGenerationKeys(currentKey),
        generation: { kind: 'ACTOR_EMPIRE_SAVE_GENERATION', formatVersion: SAVE_INTEGRITY_FORMAT_VERSION, player, manifest, needsRecoveryCheckpoint: options.needsRecoveryCheckpoint === true },
        expectedCandidateDigest: manifest.digest,
        live,
        ...(keepPreChange ? { keepPreChange } : {}),
        ...(options.stagedWeek !== undefined ? { stagedWeek: options.stagedWeek } : {}),
    });
    /* Phase 2b (2026-11-19): a format 2 week on disk raises the slot's marker now, even before it goes live. A format 1
       stage writes no marker, as before (the slot's first real save does). */
    if (stagedFormat > SAVE_FORMAT_GENERATION) await markSlotFormat(store, currentKey, formatMarker, stagedFormat);
    return staged;
});

/** Week Ahead (2026-11-12): makes a staged week live, if nothing was written since it was staged (for v6, 25 Nov 2026:
 *  nothing but this session's own saves, `live` being the last of them). */
export const promoteStagedGameData = async (
    store: SaveGenerationStore,
    currentKey: string,
    staged: StagedSaveGeneration,
    live: { digest: string; token: string | null } | null = null,
): Promise<{ digest: string; token: string }> => runExclusiveSave(store, currentKey, async () => {
    const marker = await guardSlotWrite(store, currentKey);
    if (!store.promoteStagedGeneration) throw new Error('This save store cannot promote a staged generation.');
    const committed = await store.promoteStagedGeneration({ keys: getSaveGenerationKeys(currentKey), staged, ...(live ? { live } : {}) });
    await markSlotFormat(store, currentKey, marker);
    return committed;
});

/** Week Ahead (2026-11-12): work on this key's save done elsewhere (the worker writes the week) waits its turn
 *  behind saves already started here, and saves started here meanwhile wait for it. */
export const runInSaveQueue = <T>(store: SaveGenerationStore, currentKey: string, operation: () => Promise<T>): Promise<T> =>
    runExclusiveSave(store, currentKey, operation);

const isPlayer = (value: unknown): value is Player => Boolean(
    value
    && typeof value === 'object'
    && !Array.isArray(value)
    && typeof (value as Record<string, unknown>).id === 'string'
    && typeof (value as Record<string, unknown>).name === 'string',
);

const isManifest = (value: unknown): value is SaveIntegrityManifest => Boolean(
    value
    && typeof value === 'object'
    && !Array.isArray(value)
    && Number((value as Record<string, unknown>).formatVersion) === SAVE_INTEGRITY_FORMAT_VERSION
    && typeof (value as Record<string, unknown>).digest === 'string',
);

const isStoredGeneration = (value: unknown): value is StoredSaveGeneration => {
    if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
    const record = value as Record<string, unknown>;
    return record.kind === 'ACTOR_EMPIRE_SAVE_GENERATION'
        && Number(record.formatVersion) === SAVE_INTEGRITY_FORMAT_VERSION
        && isPlayer(record.player)
        && isManifest(record.manifest);
};

const verifyGeneration = (value: unknown) => {
    if (!isStoredGeneration(value)) {
        return { ok: false as const, violations: ['stored generation structure is invalid'] };
    }
    const verified = verifySaveIntegrity(value.player, value.manifest);
    return 'violations' in verified
        ? { ok: false as const, violations: verified.violations }
        : { ok: true as const, generation: value };
};

/** Phase 1 (2026-11-17): the same test as the A/B store's own head check (indexedDbSaveGenerations.ts isHead). */
const isRecognisedHead = (value: unknown): boolean => Boolean(value && typeof value === 'object'
    && (value as { kind?: unknown }).kind === 'ACTOR_EMPIRE_SAVE_HEAD' && (value as { formatVersion?: unknown }).formatVersion === 1
    && ((value as { newest?: unknown }).newest === 'CURRENT' || (value as { newest?: unknown }).newest === 'PREVIOUS'));
const weekIndexOf = (player: Player): number => (Number(player.age) || 0) * 100 + (Number(player.currentWeek) || 0);

/** The write itself, run in the slot's turn (saveVerifiedGameData). */
const writeVerifiedGameDataNow = async (
    store: SaveGenerationStore,
    currentKey: string,
    player: Player,
    manifest: SaveIntegrityManifest,
    options: { retainPrevious?: boolean; needsRecoveryCheckpoint?: boolean; requireLive?: { digest: string; token: string | null }; settle?: 'accepted' | 'durable'; capture?: SaveWriteCapture } = {},
): Promise<void> => {
    const formatMarker = await guardSlotWrite(store, currentKey);
    // Lag round (2026-11-09): a manifest just issued for this exact object needs no second hash
    // here; the copy actually stored is read back and verified before it can become current.
    if (!wasManifestIssuedFor(player, manifest)) {
        const initialVerification = verifySaveIntegrity(player, manifest);
        if ('violations' in initialVerification) {
            throw new Error(`Candidate integrity failed before write: ${initialVerification.violations.join('; ')}`);
        }
    }
    const keys = getSaveGenerationKeys(currentKey);
    const candidate: StoredSaveGeneration = {
        kind: 'ACTOR_EMPIRE_SAVE_GENERATION',
        formatVersion: SAVE_INTEGRITY_FORMAT_VERSION,
        player,
        manifest,
        needsRecoveryCheckpoint: options.needsRecoveryCheckpoint === true,
    };
    if (store.writeVerifiedGeneration) {
        // A slot's first save by this build carries its format marker in the same transaction.
        // Phase 2b (2026-11-19): so does a save in a newer format than the slot's marker says (format 2).
        const writeFormat = formatGenerationForWrite(player);
        const newMarker = formatMarker && Number(formatMarker.formatGeneration) >= writeFormat ? null : createSlotFormatMarker(APP_DISPLAY_VERSION, writeFormat);
        // Phase 2b (2026-11-22): the slot's first format 2 save keeps its format 1 copy first (the pre-change copy).
        await dropStalePreChange(store, currentKey, player);
        const keepPreChange = preChangeFor(formatMarker, writeFormat);
        await store.writeVerifiedGeneration({
            keys,
            generation: candidate,
            retainPrevious: options.retainPrevious !== false,
            expectedCandidateDigest: manifest.digest,
            ...(options.requireLive ? { requireLive: options.requireLive } : {}),
            ...(newMarker ? { alsoPut: [{ key: slotFormatKey(currentKey), value: newMarker }] } : {}),
            ...(keepPreChange ? { keepPreChange } : {}),
            ...(options.settle ? { settle: options.settle } : {}),
            ...(options.capture ? { capture: options.capture } : {}),
        });
        if (newMarker) slotMarkerCache(store).set(currentKey, newMarker);
        return;
    }
    if (options.requireLive) throw new Error('This save store cannot check the live copy before writing.');
    await store.write(keys.candidate, candidate);
    const readBack = verifyGeneration(await store.read(keys.candidate));
    if (!readBack.ok) {
        throw new Error(`Candidate integrity failed after read-back: ${readBack.violations.join('; ')}`);
    }
    if (readBack.generation.manifest.digest !== manifest.digest) {
        throw new Error('Candidate read-back does not match the requested save generation.');
    }
    await store.promoteGeneration({
        keys,
        retainPrevious: options.retainPrevious !== false,
        expectedCandidateDigest: manifest.digest,
    });
    await markSlotFormat(store, currentKey, formatMarker, formatGenerationForWrite(player));
};

export const saveVerifiedGameData = async (
    store: SaveGenerationStore,
    currentKey: string,
    player: Player,
    manifest: SaveIntegrityManifest,
    options: { retainPrevious?: boolean; needsRecoveryCheckpoint?: boolean; requireLive?: { digest: string; token: string | null }; settle?: 'accepted' | 'durable'; capture?: SaveWriteCapture } = {},
): Promise<void> => runExclusiveSave(store, currentKey, async () => {
    try {
        await writeVerifiedGameDataNow(store, currentKey, player, manifest, options);
    } finally {
        /* a capture no write took (an A/B write, a refused or failed one) is let go; one a v6 commit took is already gone */
        if (options.capture) store.releaseCapture?.(options.capture);
    }
});

export const loadVerifiedGameData = async (
    store: SaveGenerationStore,
    currentKey: string,
): Promise<VerifiedGameLoad> => {
    const formatMarker = await readSlotFormatMarker(store, currentKey);
    if (!thisBuildCanOpen(formatMarker)) {
        return { status: 'NEWER_FORMAT', player: null, previous: null, violations: ['saved by a newer version of the game'] };
    }
    const keys = getSaveGenerationKeys(currentKey);
    const [current, manifest] = store.readMany
        ? await store.readMany([keys.current, keys.integrity])
        : [await store.read(keys.current), await store.read(keys.integrity)];
    if (current === null || current === undefined) {
        const previous = verifyGeneration(await store.read(keys.previous));
        return previous.ok
            ? { status: 'RECOVERY_AVAILABLE', player: null, previous: previous.generation.player, violations: ['current save is missing'], ...describePreviousCopy(previous.generation) }
            : { status: 'MISSING', player: null, previous: null, violations: [] };
    }
    if (!isPlayer(current)) {
        const previous = verifyGeneration(await store.read(keys.previous));
        return previous.ok
            ? { status: 'RECOVERY_AVAILABLE', player: null, previous: previous.generation.player, violations: ['current save structure is invalid'], ...describePreviousCopy(previous.generation) }
            : { status: 'UNRECOVERABLE', player: null, previous: null, violations: ['current save structure is invalid'] };
    }
    if (!isManifest(manifest)) {
        return { status: 'LEGACY_UNVERIFIED', player: current, previous: null, violations: [] };
    }
    /* Crash fix (19 Nov 2026), FIX-PLAN item 2.1: one frame between reading the copy and checking it, so the logo,
       the loading bar and the loading screen keep moving during a big career's load. Nothing is read or written in
       between: the check runs on the copy already read, and what it remembers is tied to the head seen by the read. */
    await new Promise(resolve => setTimeout(resolve, 0));
    const currentVerification = verifySaveIntegrity(current, manifest);
    /* Phase 1 (2026-11-17), plan item 4: a head record that is there but not recognised used to fall back to the
       CURRENT slot without a word, even when the other copy was the newer week. Now the newer verified copy is
       loaded (the older one stays as the backup) and the caller is told, so it records a non-fatal. */
    let headFallback: 'CURRENT' | 'PREVIOUS_NEWER' | undefined;
    if (!('violations' in currentVerification)) {
        const rawHead = await store.read(`${currentKey}__head`);
        if (rawHead !== null && rawHead !== undefined && !isRecognisedHead(rawHead)) {
            headFallback = 'CURRENT';
            const other = verifyGeneration(await store.read(keys.previous));
            if (other.ok && weekIndexOf(other.generation.player) > weekIndexOf(current)) {
                try {
                    await recoverPreviousGameData(store, currentKey);
                    const recovered = await loadVerifiedGameData(store, currentKey);
                    if (recovered.status === 'CURRENT') return { ...recovered, headFallback: 'PREVIOUS_NEWER' };
                } catch { /* the newer copy could not be made live: the CURRENT copy opens, as before */ }
            }
        }
    }
    if (!('violations' in currentVerification)) {
        store.rememberVerifiedCurrent?.(currentKey, manifest.digest);
        let player = restoreContractActorProfiles(current);
        const missingIds = getMissingContractActorIds(player, databaseNpcIds);
        if (missingIds.size > 0) {
            // Optional profile-only repair must never make a valid current save
            // depend on the availability of its previous generation.
            try {
                const previous = verifyGeneration(await store.read(keys.previous));
                if (previous.ok) player = recoverNpcProfilesFromPrevious(player, previous.generation.player, missingIds);
            } catch { /* Keep the verified current career and its visible recovery state. */ }
        }
        return {
            status: 'CURRENT',
            player,
            previous: null,
            violations: [],
            needsRecoveryCheckpoint: manifest.needsRecoveryCheckpoint === true,
            savedAt: Number.isFinite(Number(manifest.createdAt)) ? Number(manifest.createdAt) : null,
            ...(headFallback ? { headFallback } : {}),
            appVersion: typeof manifest.appVersion === 'string' ? manifest.appVersion : null,
        };
    }
    const previous = verifyGeneration(await store.read(keys.previous));
    if (previous.ok) {
        return {
            status: 'RECOVERY_AVAILABLE',
            player: null,
            previous: previous.generation.player,
            violations: currentVerification.violations,
            ...describePreviousCopy(previous.generation),
        };
    }
    return {
        status: 'UNRECOVERABLE',
        player: null,
        previous: null,
        violations: currentVerification.violations,
    };
};

/** Phase 2a (2026-11-17): a verified backup copy's save time and writer, for the recovery list. */
const describePreviousCopy = (generation: StoredSaveGeneration): { previousSavedAt: number | null; previousAppVersion: string | null } => ({
    previousSavedAt: Number.isFinite(Number(generation.manifest.createdAt)) ? Number(generation.manifest.createdAt) : null,
    previousAppVersion: typeof generation.manifest.appVersion === 'string' ? generation.manifest.appVersion : null,
});

/** Phase 2a (2026-11-17): the verified backup copy with its save time and writer (read only), or null. */
export const peekVerifiedPreviousCopy = async (
    store: SaveGenerationStore,
    currentKey: string,
): Promise<{ player: Player; savedAt: number | null; appVersion: string | null } | null> => {
    const previous = verifyGeneration(await store.read(getSaveGenerationKeys(currentKey).previous));
    if (!previous.ok) return null;
    const described = describePreviousCopy(previous.generation);
    return { player: previous.generation.player, savedAt: described.previousSavedAt, appVersion: described.previousAppVersion };
};

/** Read-only recovery preview. A valid current signature can still precede an incompatible migration. */
export const peekVerifiedPreviousGameData = async (
    store: SaveGenerationStore,
    currentKey: string,
): Promise<Player | null> => {
    const previous = verifyGeneration(await store.read(getSaveGenerationKeys(currentKey).previous));
    return previous.ok ? previous.generation.player : null;
};

export const recoverPreviousGameData = async (
    store: SaveGenerationStore,
    currentKey: string,
): Promise<Player> => runExclusiveSave(store, currentKey, async () => {
    const formatMarker = await guardSlotWrite(store, currentKey);
    const keys = getSaveGenerationKeys(currentKey);
    const previous = verifyGeneration(await store.read(keys.previous));
    if (!previous.ok) throw new Error(`Previous generation is not recoverable: ${previous.violations.join('; ')}`);
    await store.recoverGeneration({ keys });
    await markSlotFormat(store, currentKey, formatMarker);
    const recovered = await loadVerifiedGameData(store, currentKey);
    if (recovered.status !== 'CURRENT') throw new Error('Recovered generation failed post-promotion verification.');
    return recovered.player;
});

/** Phase 2b (2026-11-22): the slot's pre-change copy's meta (a few bytes), or null. */
export const peekPreChangeMeta = async (store: SaveGenerationStore, currentKey: string): Promise<PreChangeMeta | null> => {
    try {
        const meta = await store.read(getPreChangeKeys(currentKey).meta);
        return isPreChangeMeta(meta) ? meta : null;
    } catch {
        return null;
    }
};

/** Phase 2b (2026-11-22): the verified pre-change copy with its save time and writer (read only), or null. It is a
 *  whole career, so it is read only when the recovery list is about to offer it. */
export const peekVerifiedPreChangeCopy = async (
    store: SaveGenerationStore,
    currentKey: string,
): Promise<{ player: Player; savedAt: number | null; appVersion: string | null } | null> => {
    const meta = await peekPreChangeMeta(store, currentKey);
    if (!meta) return null;
    const copy = verifyGeneration(await store.read(getPreChangeKeys(currentKey).copy));
    if (!copy.ok || copy.generation.manifest.digest !== meta.digest) return null;
    const described = describePreviousCopy(copy.generation);
    return { player: copy.generation.player, savedAt: described.previousSavedAt, appVersion: described.previousAppVersion };
};

/** Phase 2b (2026-11-22): makes the pre-change copy the slot's live copy through an ordinary verified save (the
 *  copy that was live becomes the backup, or is replaced when it fails its own check). The kept copy stays kept. */
export const recoverPreChangeGameData = async (
    store: SaveGenerationStore,
    currentKey: string,
): Promise<Player> => {
    const copy = verifyGeneration(await store.read(getPreChangeKeys(currentKey).copy));
    const meta = await peekPreChangeMeta(store, currentKey);
    if (!copy.ok || !meta || copy.generation.manifest.digest !== meta.digest) throw new Error('The pre-change copy is not recoverable.');
    await saveVerifiedGameData(store, currentKey, copy.generation.player, copy.generation.manifest, { retainPrevious: true });
    const recovered = await loadVerifiedGameData(store, currentKey);
    if (recovered.status !== 'CURRENT' || recovered.player.name !== copy.generation.player.name) {
        throw new Error('The restored pre-change copy failed post-write verification.');
    }
    return recovered.player;
};

export const stageVerifiedGameDataBatch = async (
    store: SaveGenerationStore,
    entries: VerifiedSaveBatchEntry[],
): Promise<StagedSaveBatch> => {
    if (entries.length === 0) throw new Error('Cannot stage an empty save batch.');
    const uniqueKeys = new Set(entries.map(entry => entry.currentKey));
    if (uniqueKeys.size !== entries.length) throw new Error('Save batch contains duplicate public keys.');
    // Phase 1 (2026-11-17), the format guard: an import never replaces a slot a newer version owns.
    for (const entry of entries) await guardSlotWrite(store, entry.currentKey);
    const stagedKeys: SaveGenerationKeys[] = [];
    try {
        for (const entry of entries) {
            const verification = verifySaveIntegrity(entry.player, entry.manifest);
            if ('violations' in verification) throw new Error(`Import candidate integrity failed: ${verification.violations.join('; ')}`);
            const keys = getSaveGenerationKeys(entry.currentKey);
            const generation: StoredSaveGeneration = {
                kind: 'ACTOR_EMPIRE_SAVE_GENERATION',
                formatVersion: SAVE_INTEGRITY_FORMAT_VERSION,
                player: entry.player,
                manifest: entry.manifest,
                needsRecoveryCheckpoint: false,
            };
            await store.write(keys.candidate, generation);
            const readBack = verifyGeneration(await store.read(keys.candidate));
            if (!readBack.ok) throw new Error(`Import candidate read-back failed: ${readBack.violations.join('; ')}`);
            if (readBack.generation.manifest.digest !== entry.manifest.digest) throw new Error('Import candidate read-back does not match the requested generation.');
            stagedKeys.push(keys);
        }
        return { keys: stagedKeys, expectedCandidateDigests: Object.fromEntries(entries.map(entry => [entry.currentKey, entry.manifest.digest])),
            formats: Object.fromEntries(entries.map(entry => [entry.currentKey, formatGenerationForWrite(entry.player)])) };
    } catch (error) {
        const candidateKeys = new Set([
            ...stagedKeys.map(keys => keys.candidate),
            ...entries.map(entry => getSaveGenerationKeys(entry.currentKey).candidate),
        ]);
        await Promise.allSettled(Array.from(candidateKeys).map(key => store.remove(key)));
        throw error;
    }
};

export const promoteStagedGameDataBatch = async (
    store: SaveGenerationStore,
    batch: StagedSaveBatch,
): Promise<void> => {
    if (batch.keys.length === 0) throw new Error('Cannot promote an empty save batch.');
    const markers = await Promise.all(batch.keys.map(keys => guardSlotWrite(store, keys.current)));
    await store.promoteGenerationBatch({ keys: batch.keys, expectedCandidateDigests: batch.expectedCandidateDigests });
    await Promise.all(batch.keys.map((keys, index) => markSlotFormat(store, keys.current, markers[index], batch.formats?.[keys.current] ?? SAVE_FORMAT_GENERATION)));
    // Phase 2b (2026-11-22): an imported career replaces the slot, so a copy kept for the career before it goes.
    await Promise.all(batch.keys.map(keys => removePreChangeCopy(store, keys.current).catch(() => undefined)));
};

export const deleteSaveGenerationFamily = async (
    store: SaveGenerationStore,
    currentKey: string,
): Promise<void> => {
    await guardSlotWrite(store, currentKey);
    const keys = getSaveGenerationKeys(currentKey);
    await Promise.all(Object.values(keys).map(key => store.remove(key)));
    // Phase 2b (2026-11-22): so does the pre-change copy (before the marker: a slot without its marker lists nothing).
    await removePreChangeCopy(store, currentKey);
    // Phase 1 (2026-11-17): the marker goes with the slot, so startup never lists a deleted slot.
    await store.remove(slotFormatKey(currentKey));
    slotMarkerCache(store).set(currentKey, null);
};
