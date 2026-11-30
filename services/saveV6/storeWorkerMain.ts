/* Week-speed Phase 3a (2026-11-23): the store worker, the one writer of the main thread's v6 saves. It runs no game
   code: the stored form (storedForm.ts), the codec (records.ts) and the engine (engine.ts) only. A commit's career
   usually comes earlier, in a capture taken the moment its manifest was made (24 Nov; protocol.ts).
   25 Nov 2026 (v6-memory/FINDINGS.md): messages are handled one at a time, in the order they were posted, and each is
   read (event.data) only when its turn comes. A browser builds a posted career in this thread when its message is
   read, so a save posted while another is still being written waits as the bytes it was posted as, instead of as a
   second full career next to the one being written (Node emulation of Shreyas: +1.0 GB over the base, against +0.6).
   A commit's own cleanup of old records runs before the next message. */
import { setSaveWriterConfig } from '../saveWriterConfig';
import { collectV6Garbage, commitV6, endV6, promoteStagedV6, recoverPreviousV6, V6_STORE, type V6CommitInput } from './engine';
import type { V6CommitSummary, V6FromStore, V6ToStore } from './protocol';
import { toV6StoredForm } from './storedForm';

const post = (message: V6FromStore) => (self as unknown as { postMessage: (m: unknown) => void }).postMessage(message);
const scope = self as unknown as { onmessage: ((event: MessageEvent<V6ToStore>) => void) | null };

let opening: Promise<IDBDatabase> | null = null;
/* 25 Nov 2026: iOS now and then refuses one open of the save storage (24 Nov, storage.ts); a refused open is asked again
   twice, a moment apart, each time with a fresh request. Nothing is written by an open. */
const OPEN_RETRY_DELAYS_MS = [250, 750] as const;
const openOnce = (): Promise<IDBDatabase> => new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open('ActorEmpireDB', 1);
    request.onupgradeneeded = () => { if (!request.result.objectStoreNames.contains(V6_STORE)) request.result.createObjectStore(V6_STORE); };
    request.onsuccess = () => {
        const db = request.result;
        db.onversionchange = () => { db.close(); opening = null; };
        db.onclose = () => { opening = null; };
        resolve(db);
    };
    request.onerror = () => reject(request.error || new Error('The save database could not open'));
    request.onblocked = () => { /* waits for the other connection */ };
});
const database = (): Promise<IDBDatabase> => {
    if (opening) return opening;
    const started = (async () => {
        for (let attempt = 0; ; attempt += 1) {
            try { return await openOnce(); } catch (error) {
                if (attempt >= OPEN_RETRY_DELAYS_MS.length) throw error;
                await new Promise(resolve => setTimeout(resolve, OPEN_RETRY_DELAYS_MS[attempt]));
            }
        }
    })();
    opening = started;
    started.catch(() => { if (opening === started) opening = null; });
    return started;
};

/* 24 Nov 2026: careers captured the moment their manifest was made (client.ts captureV6Career), kept until the
   commit that names them arrives. One the client lets go of is released; a stray one is dropped after a while. */
const CAPTURE_MAX_MS = 10 * 60 * 1000;
const captures = new Map<number, { slotKey: string; player: unknown; digest: string; at: number }>();
const dropStrayCaptures = () => {
    const before = Date.now() - CAPTURE_MAX_MS;
    for (const [captureId, captured] of captures) if (captured.at < before) captures.delete(captureId);
};
const captureError = (message: string) => Object.assign(new Error(message), { name: 'V6CaptureError' });

const reply = (id: number, work: Promise<unknown>) => work.then(
    result => post({ kind: 'reply', id, ok: true, result }),
    error => post({ kind: 'reply', id, ok: false, error: { name: error instanceof Error ? error.name : 'Error', message: error instanceof Error ? error.message : String(error) } }),
);

/** Handles one message; resolves when its work (and the cleanup after it) is over. Never rejects. */
const handle = async (message: V6ToStore): Promise<void> => {
    switch (message.kind) {
        case 'capture':
            dropStrayCaptures();
            captures.set(message.captureId, { slotKey: message.slotKey, player: message.player, digest: message.digest, at: Date.now() });
            return;
        case 'release':
            captures.delete(message.captureId);
            return;
        case 'commit': {
            /* The career: the capture this commit names (taken off the list now, in the order the messages came),
               else the one posted with the commit. A capture for another slot or another manifest is never used. */
            let career: unknown = message.player;
            message.player = undefined;
            let refused: Error | null = null;
            if (message.captureId !== undefined) {
                const captured = captures.get(message.captureId);
                captures.delete(message.captureId);
                if (!captured) refused = captureError('The career captured for this save is gone (the save worker restarted); the next save writes it again.');
                else if (captured.slotKey !== message.slotKey || captured.digest !== message.manifest.digest) refused = captureError('The career captured for this save is not the one this commit is for.');
                else career = captured.player;
            }
            if (!refused && (career === undefined || career === null)) refused = captureError('A v6 commit came without a career.');
            let committed = false;
            await reply(message.id, (async () => {
                if (refused) throw refused;
                const started = performance.now();
                setSaveWriterConfig(message.writers);
                const db = await database();
                /* from here only `input` holds the career, and the commit lets go of it part by part (nothing here keeps it) */
                const input: V6CommitInput = {
                    slotKey: message.slotKey, writeId: message.writeId,
                    stored: toV6StoredForm(career), ownCopy: true,
                    manifest: message.manifest, needsRecoveryCheckpoint: message.needsRecoveryCheckpoint,
                    careerId: message.careerId, careerName: message.careerName, age: message.age, week: message.week, appVersion: message.appVersion,
                    ...(message.expectLiveWriteId !== undefined ? { expectLiveWriteId: message.expectLiveWriteId } : {}),
                    ...(message.expectLiveDigest ? { expectLiveDigest: message.expectLiveDigest } : {}),
                    ...(message.alsoPut ? { alsoPut: message.alsoPut } : {}),
                };
                career = undefined;
                const result = await commitV6(db, input);
                committed = true;
                const summary: V6CommitSummary = {
                    writeId: result.head.writeId, commitSeq: result.head.commitSeq, savedAt: result.head.savedAt, digest: result.head.manifest.digest,
                    written: result.written, reused: result.reused, writtenBytes: result.writtenBytes, totalBytes: result.totalBytes, storedBytes: result.storedBytes,
                    ms: { ...result.ms, total: Math.round(performance.now() - started) },
                };
                return summary;
            })());
            /* clean-up after the head is durable; a failure here never fails the commit */
            if (committed) { try { await collectV6Garbage(await database(), message.slotKey); } catch { /* the next commit cleans up */ } }
            return;
        }
        case 'recover':
            await reply(message.id, (async () => {
                const head = await recoverPreviousV6(await database(), message.slotKey);
                return { writeId: head.writeId, commitSeq: head.commitSeq, savedAt: head.savedAt, digest: head.manifest.digest };
            })());
            return;
        case 'promote': {
            /* Phase 5, 5-1b: the week written ahead before the app closed goes live (a head flip; its records are there) */
            let promoted = false;
            await reply(message.id, (async () => {
                const head = await promoteStagedV6(await database(), message.slotKey, message.writeId, message.onLive);
                promoted = true;
                return { writeId: head.writeId, commitSeq: head.commitSeq, savedAt: head.savedAt, digest: head.manifest.digest };
            })());
            if (promoted) { try { await collectV6Garbage(await database(), message.slotKey); } catch { /* the next commit cleans up */ } }
            return;
        }
        case 'end':
            await reply(message.id, (async () => {
                const db = await database();
                await endV6(db, message.slotKey, message.alsoPut ?? []);
                if (message.purge) await collectV6Garbage(db, message.slotKey, { dropHeads: true });
                return true;
            })());
            return;
        case 'clean':
            await reply(message.id, (async () => collectV6Garbage(await database(), message.slotKey))());
            return;
    }
};

/* One at a time, in the order posted; a message's data is read only when its turn comes. */
const inbox: Array<MessageEvent<V6ToStore>> = [];
let handling = false;
const work = async (): Promise<void> => {
    if (handling) return;
    handling = true;
    try {
        for (let event = inbox.shift(); event; event = inbox.shift()) {
            try { await handle(event.data); } catch (error) { console.error('The save worker could not handle a message:', error); }
        }
    } finally { handling = false; }
    post({ kind: 'idle' });
};
scope.onmessage = event => { inbox.push(event); void work(); };
