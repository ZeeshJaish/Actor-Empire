/* Week-speed Phase 3a (2026-11-23): the v6 save behind the existing save-generation interface.

   saveGenerations.ts (every check, status, recovery and guard of the A/B save) works through a SaveGenerationStore.
   This store routes each slot: a slot whose v6 head is live is read and written as v6, every other slot goes to the
   A/B store unchanged. For a v6 slot it shows the same logical keys as an A/B slot:
     actorEmpireSave_N              the live commit's career (assembled, checked, the stored form undone)
     actorEmpireSave_N__integrity   the live commit's manifest
     actorEmpireSave_N__previous    the previous commit, as a generation record
     actorEmpireSave_N__head        none (v6 has its own heads)
   and every other key (the format marker, the pre-change copy, import candidates) is the A/B store's, untouched. So
   loading, the recovery list, the format guard and the purchase ledger run the same code for both.

   A slot moves to v6 with its first save while the saveV6 switch is on: a full commit, with the format marker raised
   to 3 in the head's own transaction (1.0.30 then lists the slot, refuses to open it and writes nothing; checked
   23 Nov, qa/2026-11-23-phase3/old-build-v6-guard.cjs). Its A/B copies stay exactly as they were: the pre-v6
   snapshot. It leaves v6 by delete, by an import over it, or by the exit door (saveV6Exit): a tombstone in both head
   letters, written with the lowered marker. Writes go through a V6Writer: on the main thread the store worker
   (installed by App, clientWriter.ts), in a worker (Week Ahead) the engine directly. */
import type { Player } from '../../types';
import { APP_DISPLAY_VERSION } from '../appVersion';
import { createSlotFormatMarker, slotFormatKey } from '../saveFormatGuard';
import type {
    PromoteSaveGenerationBatchInput, PromoteSaveGenerationInput, PromoteStagedGenerationInput, RecoverSaveGenerationInput,
    SaveGenerationStore, SaveWriteCapture, StageVerifiedGenerationInput, StagedSaveGeneration, WriteVerifiedGenerationInput,
} from '../saveGenerations';
import type { SaveIntegrityManifest } from '../saveIntegrity';
import { materializeSaveRecord } from '../savePayloadBlocks';
import { getSaveWriterConfig } from '../saveWriterConfig';
import {
    collectV6Garbage, commitV6, endV6, loadV6Head, promoteStagedV6, readV6HeadState, recoverPreviousV6,
    v6LiveToken, v6StagedToken, writeIdOfV6LiveToken, writeIdOfV6StagedToken, V6ConflictError, type V6Head,
} from './engine';
import { toV6StoredForm } from './storedForm';

export interface V6WriteInput {
    slotKey: string;
    player: Player;
    manifest: SaveIntegrityManifest;
    needsRecoveryCheckpoint: boolean;
    expectLiveWriteId?: string | null;
    expectLiveDigest?: string;
    alsoPut?: Array<{ key: string; value: unknown }>;
    /** 24 Nov 2026: the career captured when its manifest was made; the commit writes that copy (V6Writer.capture). */
    capture?: SaveWriteCapture;
    /** Phase 5, 5-1b: a staged week's other outputs (engine.ts V6Head.stagedWeek), with stage() only. */
    stagedWeek?: unknown;
}
export interface V6Committed { writeId: string; digest: string }
export interface V6Writer {
    /** 'accepted': resolves once the commit is handed over (the main thread's week and autosave); 'durable': once its
     *  head is live. A failed 'accepted' commit is reported to the writer's failure listener instead. */
    commit(input: V6WriteInput, settle: 'accepted' | 'durable'): Promise<V6Committed>;
    stage?(input: V6WriteInput & { stageOnBasis: string }): Promise<V6Committed>;
    /** 24 Nov 2026 (the main thread's writer): hands the career over now, for a commit that follows. A writer without it
     *  (Week Ahead's, which writes its own copy in its own thread) needs none. */
    capture?(slotKey: string, player: Player, manifest: SaveIntegrityManifest): SaveWriteCapture;
    release?(capture: SaveWriteCapture): void;
    /** onLive: the commit this session knows as the slot's live one (engine.ts promoteStagedV6). */
    promote?(slotKey: string, writeId: string, onLive: { writeId: string; digest?: string } | null): Promise<V6Committed>;
    recover(slotKey: string): Promise<void>;
    end(slotKey: string, alsoPut: Array<{ key: string; value: unknown }>, purge: boolean): Promise<void>;
    settled(slotKey: string): Promise<void>;
    /** 25 Nov 2026: whether a commit of the slot is still being written (the main thread's writer). */
    inFlight?(slotKey: string): boolean;
    latest(slotKey: string): V6Committed | null;
    noteLive(slotKey: string, live: V6Committed | null): void;
}

export const v6CommitFacts = (input: V6WriteInput) => ({
    careerId: String(input.player.id ?? ''), careerName: String(input.player.name ?? ''),
    age: Number(input.player.age) || 0, week: Number(input.player.currentWeek) || 0, appVersion: APP_DISPLAY_VERSION,
});

/** A worker's writer (Week Ahead): the engine itself, one database connection per operation. ownCopy: the careers it is
 *  given do not change until their write has settled, so a commit makes its text piece by piece (engine.ts ownCopy). */
export const createDirectV6Writer = (openDb: () => Promise<IDBDatabase>, options: { ownCopy?: boolean } = {}): V6Writer => {
    const known = new Map<string, V6Committed | null>();
    const withDb = async <T>(work: (db: IDBDatabase) => Promise<T>): Promise<T> => {
        const db = await openDb();
        try { return await work(db); } finally { db.close(); }
    };
    /** The old records go after a week went live, on a connection of their own (25 Nov 2026, evening: the commit's own
     *  connection is closed when the commit returns, so the clean-up that ran on it never got past its first read, and a
     *  week promoted from a staged one had none: a career played through Week Ahead alone kept every week's records). */
    const cleanUp = (slotKey: string) => { void withDb(db => collectV6Garbage(db, slotKey)).catch(() => 0); };
    const write = (input: V6WriteInput, stageOnBasis?: string) => withDb(async db => {
        const result = await commitV6(db, {
            slotKey: input.slotKey, stored: toV6StoredForm(input.player), manifest: input.manifest,
            needsRecoveryCheckpoint: input.needsRecoveryCheckpoint, ...v6CommitFacts(input),
            ...(options.ownCopy ? { ownCopy: true } : {}),
            ...(input.expectLiveWriteId !== undefined ? { expectLiveWriteId: input.expectLiveWriteId } : {}),
            ...(input.expectLiveDigest ? { expectLiveDigest: input.expectLiveDigest } : {}),
            ...(input.alsoPut ? { alsoPut: input.alsoPut } : {}),
            ...(stageOnBasis !== undefined ? { stageOnBasis } : {}),
            ...(stageOnBasis !== undefined && input.stagedWeek !== undefined ? { stagedWeek: input.stagedWeek } : {}),
        });
        return { writeId: result.head.writeId, digest: result.head.manifest.digest };
    });
    return {
        commit: async input => { const committed = await write(input); known.set(input.slotKey, committed); cleanUp(input.slotKey); return committed; },
        stage: input => write(input, input.stageOnBasis),
        promote: async (slotKey, writeId, onLive) => {
            const head = await withDb(db => promoteStagedV6(db, slotKey, writeId, onLive));
            const committed = { writeId: head.writeId, digest: head.manifest.digest };
            known.set(slotKey, committed);
            cleanUp(slotKey);
            return committed;
        },
        recover: slotKey => withDb(async db => { const head = await recoverPreviousV6(db, slotKey); known.set(slotKey, { writeId: head.writeId, digest: head.manifest.digest }); }),
        end: (slotKey, alsoPut, purge) => withDb(async db => {
            await endV6(db, slotKey, alsoPut);
            known.set(slotKey, null);
            if (purge) await collectV6Garbage(db, slotKey, { dropHeads: true });
        }),
        settled: async () => undefined,
        latest: slotKey => known.get(slotKey) ?? null,
        noteLive: (slotKey, live) => { known.set(slotKey, live); },
    };
};

const SLOT_KEY = /^(actorEmpireSave_\d+)(__[A-Za-z_]+)?$/;
const split = (key: string): [string | null, string] => {
    const match = SLOT_KEY.exec(key);
    return match ? [match[1], match[2] ?? ''] : [null, ''];
};
const VIRTUAL = new Set(['', '__integrity', '__previous', '__head']);
const enteringMarker = (slotKey: string) => ({ key: slotFormatKey(slotKey), value: createSlotFormatMarker(APP_DISPLAY_VERSION, 3) });
/** The marker a slot leaving v6 gets: format 2, reader 2 (1.0.30 opens it; it is never lower than what it holds). */
const leavingMarker = (slotKey: string) => ({ key: slotFormatKey(slotKey), value: createSlotFormatMarker(APP_DISPLAY_VERSION, 2) });

export interface V6RoutedStore extends SaveGenerationStore {
    /** Whether the slot's live save is v6 (`fresh`: read the heads now rather than what this store last saw). */
    isV6Slot(slotKey: string, fresh?: boolean): Promise<boolean>;
    /** Leaves v6 (the exit door): writes the given verified copy as A/B first, then ends v6 with the lowered marker. */
    exitV6(slotKey: string, player: Player, manifest: SaveIntegrityManifest): Promise<void>;
    /** Waits until every v6 commit posted for the slot has settled. */
    settled(slotKey: string): Promise<void>;
    /** Phase 5, 5-1b: the slot's staged week as it is stored: its head and the live commit's writeId, without its career. */
    peekStagedV6(slotKey: string): Promise<{ staged: V6Head; liveWriteId: string | null } | null>;
    /** Phase 5, 5-1b: the staged week's career (assembled, checked, the stored form undone), if the staged head is still
     *  this writeId; null otherwise. Throws when a record is missing or damaged. */
    loadStagedV6(slotKey: string, writeId: string): Promise<{ staged: V6Head; player: unknown } | null>;
}

export const createV6RoutedStore = (
    ab: SaveGenerationStore,
    deps: {
        openDb: () => Promise<IDBDatabase>; writer: () => V6Writer; onMigrationSkipped?: (slotKey: string, error: unknown) => void;
        /** 29 Nov 2026: a marker below 3 that was not written over a live v6 slot's marker (a breadcrumb; nothing to do) */
        onLowerMarkerKept?: (slotKey: string) => void;
    },
): V6RoutedStore => {
    const v6Slots = new Map<string, boolean>();
    const verified = new Map<string, { digest: string; token: string }>();
    const withDb = async <T>(work: (db: IDBDatabase) => Promise<T>): Promise<T> => {
        const db = await deps.openDb();
        try { return await work(db); } finally { db.close(); }
    };
    const heads = (slotKey: string) => withDb(db => readV6HeadState(db, slotKey));
    /** Reads (loads) may use what this store last saw; every write path asks the heads afresh (`fresh`), because
     *  another thread may have moved the slot to v6 or out of it meanwhile (a few ms: three small records). */
    const isV6Slot = async (slotKey: string, fresh = false): Promise<boolean> => {
        const cached = v6Slots.get(slotKey);
        if (cached !== undefined && !fresh) return cached;
        const state = await heads(slotKey);
        v6Slots.set(slotKey, Boolean(state.live));
        return Boolean(state.live);
    };
    /** A head's career, assembled, checked and turned back from its stored form; an unreadable one is an invalid
     *  payload (the A/B store's same answer), so the usual recovery takes over. */
    const careerOf = async (head: V6Head): Promise<unknown> => {
        try {
            const started = Date.now();
            const loaded = await withDb(db => loadV6Head(db, head));
            const career = await materializeSaveRecord(loaded.stored);
            /* the last load's stage times, kept in the page for support and the phone tests (numbers only) */
            (globalThis as Record<string, unknown>).__aeV6LastLoad = { ...loaded.ms, materialize: Date.now() - started - (loaded.ms.read + loaded.ms.check + loaded.ms.decode + loaded.ms.assemble), totalMs: Date.now() - started };
            return career;
        } catch (error) {
            return { kind: 'ACTOR_EMPIRE_INVALID_PAYLOAD', message: error instanceof Error ? error.message : String(error) };
        }
    };
    const readVirtual = async (slotKey: string, suffixes: string[]): Promise<Map<string, unknown>> => {
        const state = await heads(slotKey);
        const out = new Map<string, unknown>();
        if (!state.live) { v6Slots.set(slotKey, false); return out; }
        for (const suffix of suffixes) {
            if (suffix === '') out.set(suffix, await careerOf(state.live));
            else if (suffix === '__integrity') out.set(suffix, state.live.manifest);
            else if (suffix === '__previous') {
                const previous = state.previous;
                if (!previous) { out.set(suffix, null); continue; }
                const player = await careerOf(previous);
                out.set(suffix, player && typeof player === 'object' && (player as { kind?: unknown }).kind === 'ACTOR_EMPIRE_INVALID_PAYLOAD'
                    ? null
                    : { kind: 'ACTOR_EMPIRE_SAVE_GENERATION', formatVersion: 1, player, manifest: previous.manifest, needsRecoveryCheckpoint: previous.needsRecoveryCheckpoint === true });
            } else out.set(suffix, null);
        }
        if (suffixes.includes('')) verified.set(slotKey, { digest: state.live.manifest.digest, token: v6LiveToken(state.live.writeId) });
        return out;
    };
    const writeV6 = async (input: WriteVerifiedGenerationInput, migrating: boolean): Promise<void> => {
        const slotKey = input.keys.current;
        const generation = input.generation;
        let expectLiveWriteId: string | null | undefined;
        if (input.requireLive) {
            expectLiveWriteId = writeIdOfV6LiveToken(input.requireLive.token);
            if (expectLiveWriteId === null) throw new V6ConflictError('The live copy this write was prepared on is not this slot\'s v6 save.');
        }
        const committed = await deps.writer().commit({
            slotKey, player: generation.player, manifest: generation.manifest,
            needsRecoveryCheckpoint: generation.needsRecoveryCheckpoint === true,
            ...(expectLiveWriteId !== undefined ? { expectLiveWriteId, expectLiveDigest: input.requireLive?.digest } : {}),
            ...(migrating ? { alsoPut: [enteringMarker(slotKey)] } : {}),
            ...(input.capture ? { capture: input.capture } : {}),
        }, migrating ? 'durable' : input.settle ?? 'durable');
        v6Slots.set(slotKey, true);
        verified.set(slotKey, { digest: committed.digest, token: v6LiveToken(committed.writeId) });
    };
    const exitV6 = async (slotKey: string, player: Player, manifest: SaveIntegrityManifest): Promise<void> => {
        await deps.writer().settled(slotKey);
        if (!ab.writeVerifiedGeneration) throw new Error('The A/B store cannot take the exit door.');
        await ab.writeVerifiedGeneration({
            keys: { current: slotKey, candidate: `${slotKey}__candidate`, previous: `${slotKey}__previous`, integrity: `${slotKey}__integrity`, quarantine: `${slotKey}__quarantine` },
            generation: { kind: 'ACTOR_EMPIRE_SAVE_GENERATION', formatVersion: 1, player, manifest, needsRecoveryCheckpoint: false },
            retainPrevious: true, expectedCandidateDigest: manifest.digest,
        });
        await deps.writer().end(slotKey, [leavingMarker(slotKey)], true);
        v6Slots.set(slotKey, false);
        verified.delete(slotKey);
    };

    const store: V6RoutedStore = {
        isV6Slot,
        exitV6,
        peekStagedV6: async slotKey => {
            const state = await heads(slotKey);
            if (!state.live || !state.staged) return null;
            return { staged: state.staged, liveWriteId: state.live.writeId };
        },
        loadStagedV6: async (slotKey, writeId) => {
            const state = await heads(slotKey);
            if (!state.live || !state.staged || state.staged.writeId !== writeId) return null;
            const staged = state.staged;
            const loaded = await withDb(db => loadV6Head(db, staged));
            return { staged, player: await materializeSaveRecord(loaded.stored) };
        },
        settled: slotKey => deps.writer().settled(slotKey),
        /* 24 Nov 2026: a slot whose next write will be v6 (it is a v6 slot, or the switch moves it with this write) gets its
           career captured now; an A/B write (and the exit door) reads its own stored copy back and checks it instead.
           A capture that cannot be made leaves the write as it was (the commit carries the career itself). */
        captureForWrite: (key, player, manifest) => {
            const [slotKey, suffix] = split(key);
            if (!slotKey || suffix !== '') return null;
            const writers = getSaveWriterConfig();
            if (writers.saveV6Exit || !(v6Slots.get(slotKey) === true || writers.saveV6)) return null;
            const writer = deps.writer();
            if (!writer.capture) return null;
            try { return writer.capture(slotKey, player, manifest); } catch { return null; }
        },
        releaseCapture: capture => { deps.writer().release?.(capture); },
        read: async key => {
            const [slotKey, suffix] = split(key);
            if (!slotKey || !VIRTUAL.has(suffix) || !(await isV6Slot(slotKey))) return ab.read(key);
            const values = await readVirtual(slotKey, [suffix]);
            if (!v6Slots.get(slotKey)) return ab.read(key);
            return values.get(suffix) ?? null;
        },
        readMany: async keys => {
            const out: Array<unknown | null> = new Array(keys.length);
            const groups = new Map<string, Array<[number, string]>>();
            const plain: Array<[number, string]> = [];
            for (let index = 0; index < keys.length; index++) {
                const [slotKey, suffix] = split(keys[index]);
                if (slotKey && VIRTUAL.has(suffix) && await isV6Slot(slotKey)) {
                    const group = groups.get(slotKey) ?? [];
                    group.push([index, suffix]);
                    groups.set(slotKey, group);
                } else plain.push([index, keys[index]]);
            }
            for (const [slotKey, entries] of groups) {
                const values = await readVirtual(slotKey, entries.map(([, suffix]) => suffix));
                if (!v6Slots.get(slotKey)) { for (const [index, suffix] of entries) plain.push([index, `${slotKey}${suffix}`]); continue; }
                for (const [index, suffix] of entries) out[index] = values.get(suffix) ?? null;
            }
            if (plain.length) {
                const values = ab.readMany ? await ab.readMany(plain.map(([, key]) => key)) : await Promise.all(plain.map(([, key]) => ab.read(key)));
                plain.forEach(([index], position) => { out[index] = values[position]; });
            }
            return out;
        },
        write: async (key, value) => {
            const [slotKey, suffix] = split(key);
            if (slotKey && VIRTUAL.has(suffix) && await isV6Slot(slotKey, true)) throw new Error(`A v6 slot is written by its commits, not by key (${key}).`);
            /* 29 Nov 2026 (the upgrade test, a 1.0.30 career opened in this build): a v6 slot's format marker is 3, written with
               its heads (the entering marker in the migration's flip; the lowered one only with the tombstone that ends it). A
               marker write from saveGenerations' markSlotFormat compares with the marker its own store last read, and the Week
               Ahead worker read it before the slot moved to v6 (it had staged a week into the A/B copy first), so it wrote 2
               over the 3: 1.0.30 (it reads up to 2) would then open the slot's A/B copy, the career as it was before the update,
               and save over it. A marker below 3 is never written on a slot whose v6 head is live. */
            if (slotKey && suffix === '__format' && !(Number((value as { formatGeneration?: unknown } | null)?.formatGeneration) >= 3) && await isV6Slot(slotKey, true)) {
                deps.onLowerMarkerKept?.(slotKey);
                return;
            }
            return ab.write(key, value);
        },
        writeVerifiedGeneration: async input => {
            const slotKey = input.keys.current;
            const writers = getSaveWriterConfig();
            if (await isV6Slot(slotKey, true)) {
                if (writers.saveV6Exit) return exitV6(slotKey, input.generation.player, input.generation.manifest);
                return writeV6(input, false);
            }
            if (writers.saveV6 && !writers.saveV6Exit && SLOT_KEY.test(slotKey)) {
                try { return await writeV6(input, true); } catch (error) {
                    if (error instanceof V6ConflictError) throw error;
                    /* A career the v6 codec refuses (V6CodecError), or a store that could not take it, stays on A/B
                       (reported); its A/B copies were never touched. */
                    deps.onMigrationSkipped?.(slotKey, error);
                }
            }
            if (!ab.writeVerifiedGeneration) throw new Error('The A/B store has no atomic write.');
            return ab.writeVerifiedGeneration(input);
        },
        rememberVerifiedCurrent: (key, digest) => {
            const [slotKey] = split(key);
            if (slotKey && v6Slots.get(slotKey)) {
                const known = verified.get(slotKey);
                if (known && known.digest === digest) deps.writer().noteLive(slotKey, { writeId: writeIdOfV6LiveToken(known.token) ?? '', digest });
                return;
            }
            ab.rememberVerifiedCurrent?.(key, digest);
        },
        exportVerifiedLive: key => {
            const [slotKey] = split(key);
            if (slotKey && v6Slots.get(slotKey)) {
                const latest = deps.writer().latest(slotKey);
                if (latest && latest.writeId) return { digest: latest.digest, token: v6LiveToken(latest.writeId) };
                return verified.get(slotKey) ?? null;
            }
            return ab.exportVerifiedLive?.(key) ?? null;
        },
        importVerifiedLive: (key, info) => {
            const [slotKey] = split(key);
            const writeId = writeIdOfV6LiveToken(info?.token);
            if (slotKey && writeId && info) {
                v6Slots.set(slotKey, true);
                verified.set(slotKey, { digest: info.digest, token: info.token as string });
                deps.writer().noteLive(slotKey, { writeId, digest: info.digest });
                return;
            }
            if (slotKey && info === null && v6Slots.get(slotKey)) { verified.delete(slotKey); return; }
            ab.importVerifiedLive?.(key, info);
        },
        stageVerifiedGeneration: async (input: StageVerifiedGenerationInput): Promise<StagedSaveGeneration> => {
            const slotKey = input.keys.current;
            const v6Token = writeIdOfV6LiveToken(input.live.token) !== null;
            if (!(await isV6Slot(slotKey, true))) {
                if (v6Token) throw new V6ConflictError('The slot is not a v6 slot any more.');
                if (!ab.stageVerifiedGeneration) throw new Error('The A/B store cannot stage a generation.');
                return ab.stageVerifiedGeneration(input);
            }
            const writer = deps.writer();
            if (!writer.stage) throw new Error('This thread cannot stage a v6 week.');
            const basis = writeIdOfV6LiveToken(input.live.token);
            if (!basis) throw new V6ConflictError('The live copy given for staging is not this slot\'s v6 save.');
            const staged = await writer.stage({
                slotKey, player: input.generation.player, manifest: input.generation.manifest,
                needsRecoveryCheckpoint: input.generation.needsRecoveryCheckpoint === true, stageOnBasis: basis,
                ...(input.stagedWeek !== undefined ? { stagedWeek: input.stagedWeek } : {}),
            });
            return { slot: 'CURRENT', digest: staged.digest, token: v6StagedToken(staged.writeId) };
        },
        promoteStagedGeneration: async (input: PromoteStagedGenerationInput) => {
            const slotKey = input.keys.current;
            const writeId = writeIdOfV6StagedToken(input.staged.token);
            const isV6 = await isV6Slot(slotKey, true);
            if (writeId === null) {
                /* An A/B staged week must never go live under a slot that moved to v6 since: it would not be what loads. */
                if (isV6) throw new V6ConflictError('The slot moved to the v6 save since this week was staged.');
                if (!ab.promoteStagedGeneration) throw new Error('The A/B store cannot promote a staged generation.');
                return ab.promoteStagedGeneration(input);
            }
            if (!isV6) throw new V6ConflictError('The slot is not a v6 slot any more.');
            const writer = deps.writer();
            if (!writer.promote) throw new Error('This thread cannot promote a v6 week.');
            /* the session's own live copy of the tap (a v6 commit), if one was given: an autosave may have landed since */
            const onLiveId = writeIdOfV6LiveToken(input.live?.token);
            const committed = await writer.promote(slotKey, writeId, onLiveId ? { writeId: onLiveId, digest: input.live?.digest } : null);
            const token = v6LiveToken(committed.writeId);
            verified.set(slotKey, { digest: committed.digest, token });
            return { digest: committed.digest, token };
        },
        remove: async key => {
            const [slotKey, suffix] = split(key);
            if (slotKey && suffix === '' && await isV6Slot(slotKey, true)) {
                await deps.writer().settled(slotKey);
                await deps.writer().end(slotKey, [], true);
                v6Slots.set(slotKey, false);
                verified.delete(slotKey);
            }
            return ab.remove(key);
        },
        promoteGeneration: (input: PromoteSaveGenerationInput) => ab.promoteGeneration(input),
        recoverGeneration: async (input: RecoverSaveGenerationInput) => {
            const slotKey = input.keys.current;
            if (await isV6Slot(slotKey, true)) {
                await deps.writer().settled(slotKey);
                await deps.writer().recover(slotKey);
                return;
            }
            return ab.recoverGeneration(input);
        },
        promoteGenerationBatch: async (input: PromoteSaveGenerationBatchInput) => {
            /* An import replaces the slot: a v6 slot ends first (its marker lowered with the tombstone), then the
               imported A/B copies go live as before; the next save moves the slot to v6 again (switch on). */
            for (const keys of input.keys) {
                if (await isV6Slot(keys.current, true)) {
                    await deps.writer().settled(keys.current);
                    await deps.writer().end(keys.current, [leavingMarker(keys.current)], true);
                    v6Slots.set(keys.current, false);
                    verified.delete(keys.current);
                }
            }
            return ab.promoteGenerationBatch(input);
        },
    };
    return store;
};
