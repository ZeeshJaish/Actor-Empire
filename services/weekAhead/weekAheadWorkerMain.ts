import type { Player } from '../../types';
import { NPC_DATABASE } from '../npcLogic';
import { prepareProcessedWeekForUi } from '../playerUiState';
import { restoreNpcDatabase, runWeekAhead, WeekAheadCancelled, type NpcDatabaseSnapshot, type WeekAheadPortraitRequest, type WeekAheadResult } from './weekAheadEngine';
import type { WeekAheadNameBook, WeekAheadStageRequest, WeekAheadToMain, WeekAheadToWorker, WeekAheadWriteRequest } from './weekAheadProtocol';
import { adoptIssuedManifest } from '../saveIntegrity';
import { getVerifiedLiveSave, installOwnCopyV6Writer, promoteStagedGameData, saveVerifiedGameData, setVerifiedLiveSave, stageVerifiedGameData } from '../storage';
import { exportSaveWriteRecord, importSaveWriteRecord } from '../saveWriteLimits';
import { setSaveWriterConfig } from '../saveWriterConfig';
import type { StagedSaveGeneration } from '../saveGenerations';
import { careerTableTransfer, checkedSentPatches, isCareerPatchTable, type SentCareerPatches } from './careerPatch';
import { reopenWeekOf } from './reopenWeek';
import { APP_DISPLAY_VERSION } from '../appVersion';
import { getNameBookStamp, useNameBookFromMainThread } from '../nameBook';

/* Week Ahead worker (2026-11-12): holds one private copy of the open career and prepares its next week while
   the player reads the current one. Only the newest request is worked on; an older one stops at its next step.
   Nothing here writes to storage: the main thread saves the week it takes, through its usual save path. */

/** transfer (Phase 5, 5-2c): buffers handed over to the main thread instead of copied (unusable here afterwards). */
const post = (message: WeekAheadToMain, transfer?: ArrayBuffer[]) => (self as unknown as { postMessage: (m: unknown, t?: ArrayBuffer[]) => void }).postMessage(message, transfer ?? []);

/** The main thread rolled its NPC list when its code loaded; the same people get the same numbers here. The
 *  objects stay the same (other lists made at load point at them), only their contents are replaced. */
const adoptMainNpcList = (npcs: unknown[]): string | null => {
    const list = NPC_DATABASE as unknown as Array<Record<string, unknown>>;
    if (npcs.length < list.length) return `NPC list length ${list.length} here, ${npcs.length} on the main thread`;
    for (let index = 0; index < list.length; index++) {
        const source = npcs[index] as Record<string, unknown> | null;
        if (!source || typeof source !== 'object' || source.id !== list[index]?.id) return `NPC ${index} differs`;
    }
    for (let index = 0; index < npcs.length; index++) {
        const target = list[index], source = npcs[index] as Record<string, unknown>;
        if (!target) { list[index] = source; continue; }
        // Same object, main thread's contents and key order.
        for (const key of Object.keys(target)) delete target[key];
        Object.assign(target, source);
    }
    return null;
};

export const startWeekAheadWorker = (
    init: Extract<WeekAheadToWorker, { kind: 'init' }>,
    portraits: Map<string, string>,
    loadMisses: number,
): void => {
    const scope = self as unknown as { onmessage: ((event: MessageEvent<WeekAheadToWorker>) => void) | null };
    /* Phase 2b (2026-11-19): the main thread's format 2 writers for this session (off when it sends none) */
    setSaveWriterConfig(init.writers);
    installOwnCopyV6Writer();
    /* 22 Nov 2026 (NPC names): the main thread's phone book first, so this side's lists carry the same names */
    useNameBookFromMainThread(init.nameBook?.names, init.nameBook?.formerNames);
    const mismatch = adoptMainNpcList(init.npcs);
    if (mismatch) { post({ kind: 'unusable', reason: mismatch }); return; }

    let latestId = 0;
    /** settle: write it ahead as soon as it is prepared, there (asked for before it was). */
    let running: { id: number; cancelled: boolean; settle: { stage: WeekAheadStageRequest | null } | null } | null = null;
    let pending: { id: number; input: Player | 'CONTINUE'; settle: { stage: WeekAheadStageRequest | null } | null } | null = null;
    /** The prepared week written ahead (not live) for a request id, or being written. */
    const stagings = new Map<number, Promise<{ key: string; staged: StagedSaveGeneration } | null>>();
    /** A prepared week. Its patches and its write-ahead wait for 'settle' (basis: the career it started from). */
    let finished: {
        id: number; result: WeekAheadResult; npcBefore: NpcDatabaseSnapshot; patches: SentCareerPatches | null;
        basis: Player | null; settled: boolean;
    } | null = null;
    /** The last week the main thread took: the next run starts from it when the main thread says CONTINUE. */
    let lastTaken: WeekAheadResult | null = null;
    const takeWaiters = new Map<number, WeekAheadWriteRequest | undefined>();
    /** 25 Nov 2026 (v6 memory): weeks being written. A v6 save makes its text piece by piece, so the career it writes must
     *  not change until it has settled; the run that goes on from that very career (CONTINUE) waits for it here. The main
     *  thread already asks for that run only after 'written', so this waits only if that ever changes. */
    let writing = 0;
    const holdWhileWriting = (work: Promise<unknown>) => {
        writing += 1;
        const over = () => { writing -= 1; pump(); };
        work.then(over, over);
    };
    const portraitWaiters = new Map<number, (drawn: Record<string, string>) => void>();
    let portraitRequestSeq = 0;

    const pauseChannel = new MessageChannel();
    const pauseWaiting: Array<() => void> = [];
    pauseChannel.port1.onmessage = () => { pauseWaiting.shift()?.(); };
    const pause = () => new Promise<void>(resolve => { pauseWaiting.push(resolve); pauseChannel.port2.postMessage(0); });

    const requestPortraits = (requests: WeekAheadPortraitRequest[]) => new Promise<Record<string, string>>(resolve => {
        const requestId = ++portraitRequestSeq;
        portraitWaiters.set(requestId, resolve);
        post({ kind: 'need-portraits', requestId, requests });
    });
    /** A run waiting for portraits that are no longer needed goes on, and stops at its cancel check. */
    const releasePortraitWaiters = () => {
        for (const resolve of portraitWaiters.values()) resolve({});
        portraitWaiters.clear();
    };
    const dropFinished = () => {
        if (finished) restoreNpcDatabase(finished.npcBefore);
        finished = null;
    };
    const sendResult = (id: number, write: WeekAheadWriteRequest | undefined) => {
        if (!finished || finished.id !== id) return;
        const { result, patches } = finished;
        // Not settled: the whole week is sent (cheaper now than working out its patches while the player waits).
        finished.basis = null;
        finished = null;
        takeWaiters.delete(id);
        if (write && typeof write.totalPlayTimeMs === 'number' && write.totalPlayTimeMs !== result.player.totalPlayTimeMs) {
            // The play-time count is not part of the signed projection: the same manifest still holds.
            result.player = { ...result.player, totalPlayTimeMs: write.totalPlayTimeMs };
            adoptIssuedManifest(result.player, result.manifest);
        }
        // The main thread rebuilds the player from the career it sent; the play time it carries itself.
        try {
            // Phase 5 (5-2c): the table's integer lists and numbers are handed over, not copied.
            if (patches) post({ kind: 'result', id, result: { ...result, player: undefined }, playerPatches: patches }, isCareerPatchTable(patches) ? careerTableTransfer(patches) : undefined);
            else post({ kind: 'result', id, result });
        } catch (error) {
            // Nothing is written: the main thread plays this week itself, at once.
            post({ kind: 'failed', id, reason: 'ERROR', message: `result could not be sent: ${error instanceof Error ? error.message : String(error)}` });
            return;
        }
        lastTaken = result;
        if (!write) return;
        // The main thread is reading the week meanwhile; it shows it only after this week is the live save. When
        // it was written ahead (staged, read back and checked), only the head changes now; otherwise it is
        // written the usual way here (read back and checked).
        const started = performance.now();
        const staging = stagings.get(id);
        stagings.delete(id);
        // Phase 1 (2026-11-17): this slot's learned write limit, as the main thread knows it.
        importSaveWriteRecord(write.key, write.writeRecord);
        holdWhileWriting((async () => {
            const stage = staging ? await staging.catch(() => null) : null;
            if (stage && stage.key === write.key) {
                try {
                    const committed = await promoteStagedGameData(write.key, stage.staged, write.live);
                    return { committed, promoted: true };
                } catch { /* not promoted: written below, but only on the live copy captured at the tap */ }
            }
            /* Phase 1 (2026-11-17), strict: the week is written only on top of the live copy captured at the tap
               (write.live, same digest and head token). If anything was written since, or no live copy was
               verified, nothing is written here and the main thread writes the week itself. */
            if (!write.live) throw new Error('Week Ahead write refused: no verified live copy at the tap');
            setVerifiedLiveSave(write.key, write.live);
            await saveVerifiedGameData(write.key, result.player, result.manifest, {
                retainPrevious: result.retainPrevious,
                needsRecoveryCheckpoint: result.needsRecoveryCheckpoint,
                requireLive: write.live,
            });
            return { committed: getVerifiedLiveSave(write.key), promoted: false };
        })().then(({ committed, promoted }) => {
            post({ kind: 'written', id, ok: true, committed, promoted, ms: Math.round(performance.now() - started), writeRecord: exportSaveWriteRecord(write.key) });
        }, error => {
            post({ kind: 'written', id, ok: false, message: error instanceof Error ? `${error.name}: ${error.message}` : String(error), ms: Math.round(performance.now() - started), writeRecord: exportSaveWriteRecord(write.key) });
        }));
    };
    /** Writes the prepared week ahead, not live, so tapping only has to switch the head. */
    const stageAhead = (id: number, result: WeekAheadResult, stage: WeekAheadStageRequest | null) => {
        if (!stage || !stage.live || !result.retainPrevious) return;
        const started = performance.now();
        importSaveWriteRecord(stage.key, stage.writeRecord);
        /* Phase 5, 5-1b: what else the week brought goes with it, when it may be used after the app opens again */
        const stagedWeek = stage.reopen ? reopenWeekOf(result, APP_DISPLAY_VERSION, getNameBookStamp()) : null;
        const staging = stageVerifiedGameData(stage.key, result.player, result.manifest, stage.live, {
            needsRecoveryCheckpoint: result.needsRecoveryCheckpoint,
            ...(stagedWeek ? { stagedWeek } : {}),
        }).then(staged => {
            post({ kind: 'staged', id, ok: true, ms: Math.round(performance.now() - started), key: stage.key, writeRecord: exportSaveWriteRecord(stage.key), reopen: Boolean(stagedWeek) });
            return { key: stage.key, staged };
        }, error => {
            post({ kind: 'staged', id, ok: false, ms: Math.round(performance.now() - started), message: error instanceof Error ? error.message : String(error), key: stage.key, writeRecord: exportSaveWriteRecord(stage.key) });
            return null;
        });
        stagings.set(id, staging);
        holdWhileWriting(staging);
    };

    /** Patches against the career the week started from, then the write-ahead (on top of the live copy of now). */
    const settle = (week: NonNullable<typeof finished>, stage: WeekAheadStageRequest | null) => {
        if (week.settled) return;
        week.settled = true;
        if (week.basis) {
            /* Phase 5 (5-2c): the patches as they will be sent (the table form, else the packed form), checked here first:
               the career rebuilt from the basis with them is exactly the prepared week, or the whole week is sent and a
               non-fatal says why (sent with the week, recorded if the week is taken). */
            try {
                const checked = checkedSentPatches(week.basis, week.result.player);
                week.patches = checked.sent;
                if (checked.problem) {
                    week.result.nonFatals.push({ name: 'Error', message: checked.problem, label: 'week_ahead_patch_check', context: { form: checked.form, patches: checked.patches } });
                }
            } catch { week.patches = null; }
            week.basis = null;
        }
        stageAhead(week.id, week.result, stage);
    };

    let pendingNpcs: unknown[] | null = null;
    /* 22 Nov 2026 (NPC names): the book a request came with, put to work right before its week (after a stopped run
       has put its list back) */
    let pendingNameBook: WeekAheadNameBook | undefined;
    const pump = () => {
        if (running || !pending) return;
        if (writing > 0 && pending.input === 'CONTINUE') return; // goes on when the write has settled (holdWhileWriting)
        const job = pending;
        pending = null;
        if (pendingNameBook) { useNameBookFromMainThread(pendingNameBook.names, pendingNameBook.formerNames); pendingNameBook = undefined; }
        if (pendingNpcs) {
            const mismatch = adoptMainNpcList(pendingNpcs);
            pendingNpcs = null;
            if (mismatch) { post({ kind: 'unusable', reason: mismatch }); scope.onmessage = null; return; }
        }
        let input: Player;
        if (job.input === 'CONTINUE') {
            if (!lastTaken) { takeWaiters.delete(job.id); post({ kind: 'failed', id: job.id, reason: 'NO_TAKEN_WEEK' }); return; }
            // The main thread shows the taken week through prepareProcessedWeekForUi; the next week starts from the same.
            input = prepareProcessedWeekForUi(lastTaken.player);
            lastTaken = null;
        } else input = job.input;
        let basis: Player | null = input;
        const run = { id: job.id, cancelled: false, settle: job.settle };
        running = run;
        const startedAt = performance.now();
        void runWeekAhead(input, {
            isCancelled: () => run.cancelled || run.id !== latestId,
            pause,
            portraits,
            requestPortraits,
        }).then(({ result, npcBefore }) => {
            running = null;
            const weekBasis = basis;
            basis = null;
            if (run.cancelled || run.id !== latestId) {
                restoreNpcDatabase(npcBefore);
                takeWaiters.delete(run.id);
                post({ kind: 'failed', id: run.id, reason: 'REPLACED' });
            } else {
                finished = { id: run.id, result, npcBefore, patches: null, basis: weekBasis, settled: false };
                post({ kind: 'done', id: run.id, ms: Math.round(performance.now() - startedAt), timings: result.timings });
                // A tap is already waiting: send the week now. Otherwise settle now only when asked for already.
                if (takeWaiters.has(run.id)) sendResult(run.id, takeWaiters.get(run.id));
                else if (run.settle) settle(finished, run.settle.stage);
            }
            pump();
        }, error => {
            running = null;
            basis = null;
            takeWaiters.delete(run.id);
            const replaced = error instanceof WeekAheadCancelled;
            post({ kind: 'failed', id: run.id, reason: replaced ? 'REPLACED' : 'ERROR', message: error instanceof Error ? `${error.name}: ${error.message}` : String(error) });
            pump();
        });
    };

    scope.onmessage = (event: MessageEvent<WeekAheadToWorker>) => {
        const message = event.data;
        switch (message.kind) {
            case 'speculate':
            case 'continue': {
                latestId = message.id;
                if (running) running.cancelled = true;
                releasePortraitWaiters();
                dropFinished();
                if (message.kind === 'speculate') {
                    lastTaken = null;
                    // A run still stopping puts the list back when it ends, so it is adopted after that (pump).
                    pendingNpcs = message.npcs;
                }
                pendingNameBook = message.nameBook;
                pending = { id: message.id, input: message.kind === 'speculate' ? message.player : 'CONTINUE', settle: null };
                // Older prepared weeks will not be taken: their staging (if any) just finishes and is forgotten.
                for (const old of [...stagings.keys()]) if (old !== message.id) stagings.delete(old);
                pump();
                break;
            }
            case 'take': {
                if (finished?.id === message.id) sendResult(message.id, message.write);
                else if (running?.id === message.id || pending?.id === message.id) takeWaiters.set(message.id, message.write);
                else post({ kind: 'failed', id: message.id, reason: 'UNKNOWN' });
                break;
            }
            case 'settle': {
                if (finished?.id === message.id) settle(finished, message.stage);
                else if (running?.id === message.id) running.settle = { stage: message.stage };
                else if (pending?.id === message.id) pending.settle = { stage: message.stage };
                break;
            }
            case 'portraits': {
                const resolve = portraitWaiters.get(message.requestId);
                portraitWaiters.delete(message.requestId);
                resolve?.(message.drawn);
                break;
            }
            case 'drop': {
                latestId += 1;
                if (running) running.cancelled = true;
                releasePortraitWaiters();
                dropFinished();
                pending = null;
                lastTaken = null;
                break;
            }
            default:
                break;
        }
    };
    post({ kind: 'ready', npcs: NPC_DATABASE.length, loadMisses });
};
