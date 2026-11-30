/* Week-speed Phase 3a (2026-11-23): the main thread's side of the store worker. The career is handed over in a capture
   the moment its manifest is made (24 Nov fix: until then the structured clone was taken when the commit was posted,
   after the save had waited for its turn, and a screen could change the career in place meanwhile; protocol.ts), and
   the store worker runs one slot's work in the order it was posted. The client names each commit (its writeId) when it posts
   it, so the newest commit can be handed to Week Ahead as the basis of the next staged week before it is durable;
   App's take waits for every commit to settle first (storage.runInVerifiedSaveQueue). Imported by App only, so the
   Week Ahead worker's bundle never carries a second worker. */
import { newV6WriteId } from './engine';
import type { V6CaptureToken, V6CommitRequest, V6CommitSummary, V6FromStore, V6ToStore } from './protocol';

type Waiter = { resolve: (value: unknown) => void; reject: (error: unknown) => void };
let worker: Worker | null = null;
let nextId = 0;
const waiting = new Map<number, Waiter>();
/** Captures handed to the current worker and not yet named by a commit (or let go). The worker is not stopped while
 *  there are any; a capture older than a few minutes is let go (a save that never came). */
const captures = new Map<number, { slotKey: string; at: number }>();
const CAPTURE_MAX_MS = 5 * 60 * 1000;
let nextCaptureId = 0;
/* Redmi, 24 Nov 2026: a store worker kept alive held its last career copy and buffers (~220 MB more renderer memory
   than the A/B save between weeks). It is stopped once it has had nothing to do for a moment; the next save
   starts a new one (tens of ms), so between saves the game holds no second copy.
   25 Nov 2026 (evening): 'a moment' was 4 s after the last reply, which is when Week Ahead's worker runs the next week, so
   the two copies stood next to each other. The worker now says when nothing is left to do (the clean-up after a commit
   comes after its reply, and is never cut off), and is stopped right after that; 4 s stays if it never says so. */
const IDLE_STOP_MS = 4000;
const IDLE_SAID_STOP_MS = 250;
let idleTimer: ReturnType<typeof setTimeout> | null = null;
const stopWhenIdle = (afterMs: number = IDLE_STOP_MS) => {
    if (idleTimer) clearTimeout(idleTimer);
    idleTimer = setTimeout(() => {
        idleTimer = null;
        letGoOfStrayCaptures();
        if (worker && waiting.size === 0 && captures.size === 0) { worker.terminate(); worker = null; }
    }, afterMs);
};
const letGoOfStrayCaptures = () => {
    const before = Date.now() - CAPTURE_MAX_MS;
    for (const [captureId, captured] of captures) {
        if (captured.at >= before) continue;
        captures.delete(captureId);
        worker?.postMessage({ kind: 'release', captureId } satisfies V6ToStore);
    }
};

const getWorker = (): Worker => {
    if (worker) return worker;
    const started = new Worker(new URL('./saveStore.worker.ts', import.meta.url), { type: 'module', name: 'save-store' });
    started.onmessage = (event: MessageEvent<V6FromStore>) => {
        const message = event.data;
        if (message.kind === 'idle') {
            if (worker === started && waiting.size === 0 && captures.size === 0) stopWhenIdle(IDLE_SAID_STOP_MS);
            return;
        }
        const waiter = waiting.get(message.id);
        if (!waiter) return;
        waiting.delete(message.id);
        if (waiting.size === 0) stopWhenIdle();
        if ('error' in message) waiter.reject(Object.assign(new Error(message.error.message), { name: message.error.name }));
        else waiter.resolve(message.result);
    };
    started.onerror = event => {
        const error = new Error(`The save worker stopped: ${event.message || 'unknown error'}`);
        for (const waiter of waiting.values()) waiter.reject(error);
        waiting.clear();
        /* what it held is gone: a commit naming one of these fails (and the next save writes the career again) */
        captures.clear();
        started.terminate();
        if (worker === started) worker = null;
    };
    worker = started;
    return started;
};

type Outgoing = V6ToStore extends infer M ? M extends { id: number } ? Omit<M, 'id'> : never : never;
const call = <T>(message: Outgoing): Promise<T> => new Promise<T>((resolve, reject) => {
    if (idleTimer) { clearTimeout(idleTimer); idleTimer = null; }
    const id = ++nextId;
    waiting.set(id, { resolve: value => resolve(value as T), reject });
    try {
        getWorker().postMessage({ ...message, id });
    } catch (error) {
        waiting.delete(id);
        reject(error);
    }
});

interface SlotTrack {
    inFlight: Set<Promise<unknown>>;
    /** The newest commit posted (what Week Ahead stages on). */
    latest: { writeId: string; digest: string } | null;
    /** The newest commit known durable (or loaded). */
    confirmed: { writeId: string; digest: string } | null;
}
const tracks = new Map<string, SlotTrack>();
const trackOf = (slotKey: string): SlotTrack => {
    let track = tracks.get(slotKey);
    if (!track) { track = { inFlight: new Set(), latest: null, confirmed: null }; tracks.set(slotKey, track); }
    return track;
};

let failureListener: ((slotKey: string, error: unknown) => void) | null = null;
/** App's handler for a commit that fails after the save call returned (an 'accepted' save). */
export const setV6FailureListener = (listener: ((slotKey: string, error: unknown) => void) | null) => { failureListener = listener; };

/** Hands this career to the store worker now (a structured clone, taken in this tick, while the manifest made for it
 *  still matches it); the commit that follows names it (postV6Commit's `capture`). */
export const captureV6Career = (slotKey: string, player: unknown, digest: string): V6CaptureToken => {
    if (idleTimer) { clearTimeout(idleTimer); idleTimer = null; }
    letGoOfStrayCaptures();
    const captureId = ++nextCaptureId;
    getWorker().postMessage({ kind: 'capture', captureId, slotKey, player, digest } satisfies V6ToStore);
    captures.set(captureId, { slotKey, at: Date.now() });
    return { id: captureId, slotKey, digest };
};
/** Lets go of a capture no commit took (a no-op for one a commit took). */
export const releaseV6Capture = (capture: V6CaptureToken): void => {
    if (!captures.delete(capture.id)) return;
    worker?.postMessage({ kind: 'release', captureId: capture.id } satisfies V6ToStore);
    if (waiting.size === 0 && captures.size === 0) stopWhenIdle();
};

export type V6ClientCommit = Omit<V6CommitRequest, 'kind' | 'id' | 'writeId' | 'captureId'> & { capture?: V6CaptureToken };
/** Posts a commit; `durable` settles when its head is live (or the commit failed). With a capture, the commit writes the
 *  captured career (the career posted with it is not sent). */
export const postV6Commit = (request: V6ClientCommit, reportFailure = true): { writeId: string; durable: Promise<V6CommitSummary> } => {
    const writeId = newV6WriteId();
    const track = trackOf(request.slotKey);
    const { capture, player, ...rest } = request;
    let durable: Promise<V6CommitSummary>;
    if (!capture) durable = call<V6CommitSummary>({ kind: 'commit', ...rest, player, writeId });
    else if (capture.slotKey !== request.slotKey || capture.digest !== request.manifest.digest) {
        releaseV6Capture(capture);
        durable = Promise.reject(Object.assign(new Error('The career captured for this save is not the one this commit is for.'), { name: 'V6CaptureError' }));
    } else if (!captures.delete(capture.id)) {
        durable = Promise.reject(Object.assign(new Error('The career captured for this save is gone (the save worker restarted); the next save writes it again.'), { name: 'V6CaptureError' }));
    } else durable = call<V6CommitSummary>({ kind: 'commit', ...rest, captureId: capture.id, writeId });
    track.latest = { writeId, digest: request.manifest.digest };
    track.inFlight.add(durable);
    const postedAt = Date.now();
    durable.then(
        summary => {
            track.confirmed = { writeId: summary.writeId, digest: summary.digest };
            /* the last commits' stage times, kept in the page for support and the phone tests (no data, numbers only) */
            const kept = ((globalThis as Record<string, unknown>).__aeV6Commits as unknown[] | undefined) ?? [];
            kept.push({ slotKey: request.slotKey, durableAfterMs: Date.now() - postedAt, ...summary.ms, written: summary.written, reused: summary.reused, writtenMB: Math.round(summary.writtenBytes / 104857.6) / 10, storedMB: Math.round(summary.storedBytes / 104857.6) / 10 });
            (globalThis as Record<string, unknown>).__aeV6Commits = kept.slice(-10);
        },
        error => {
            if (track.latest?.writeId === writeId) track.latest = track.confirmed;
            if (reportFailure) failureListener?.(request.slotKey, error);
        },
    ).finally(() => track.inFlight.delete(durable));
    return { writeId, durable };
};
/** Every commit posted for this slot so far has settled. */
export const v6Settled = async (slotKey: string): Promise<void> => {
    const track = tracks.get(slotKey);
    while (track && track.inFlight.size) await Promise.allSettled([...track.inFlight]);
};
/** Whether a commit of this slot is still being written (posted, not yet settled). */
export const v6InFlight = (slotKey: string): boolean => (tracks.get(slotKey)?.inFlight.size ?? 0) > 0;
export const v6Latest = (slotKey: string) => tracks.get(slotKey)?.latest ?? null;
export const noteV6Live = (slotKey: string, live: { writeId: string; digest: string } | null) => {
    const track = trackOf(slotKey);
    track.latest = live;
    track.confirmed = live;
};
export const recoverV6Previous = (slotKey: string) => call<{ writeId: string; digest: string }>({ kind: 'recover', slotKey });
/** Phase 5, 5-1b: the staged week goes live in the store worker, after every commit posted before it (onLive: the commit
 *  this session knows as live). */
export const promoteV6Staged = (slotKey: string, writeId: string, onLive: { writeId: string; digest?: string } | null) => (
    call<{ writeId: string; digest: string }>({ kind: 'promote', slotKey, writeId, onLive })
);
export const endV6Slot = (slotKey: string, alsoPut: Array<{ key: string; value: unknown }>, purge: boolean) => call<boolean>({ kind: 'end', slotKey, alsoPut, purge });
