/* Week-speed Phase 3a (2026-11-23), the new save ("v6"): its commits, staged weeks, recovery, removal and clean-up in
   IndexedDB, and its load. Plan: ae marketing/performance/2026-11-23-phase3/PLAN-3a.md, sections 2.4 and 2.7-2.10.

   Layout, in the game's own database (ActorEmpireDB, version 1, store 'saves'; an older build still opens it), for a
   slot's key K (actorEmpireSave_N):
     v6:K:head:A, v6:K:head:B   two self-describing heads; the live one is the valid head with the higher commitSeq.
                                A commit writes the other letter, so the live head is never overwritten.
     v6:K:staged                a Week Ahead week written ahead, on top of a given live commit (its basis).
     v6:K:r:<writeId>:<i>       record bytes, written once and never changed (UTF-8 of records.ts's text).
   A write is named by its writeId (its start time and a random part), made by whoever starts it: the main thread's
   client names its commits when it posts them, so Week Ahead can stage a week on top of a commit still being written
   (its basis is that writeId), and a take goes live only if that very commit is live (compare-and-swap on writeId).
   A write in progress marks itself (v6:K:pending:<writeId>) before its first record and clears the mark with its head,
   so the clean-up never takes its records; a mark older than ten minutes belongs to a write that died, and goes.
   A tombstone (written into both letters) ends a slot's v6 life: delete, an import over it, the exit door.

   A commit: cut and encode the career, hash every record (a 64-bit checksum of its text), reuse every record whose
   text the live head already holds, compress and write the rest in transactions of a few MB, read each one back and
   check it (its stored bytes' checksum; one compressed record in eight is inflated too), then flip: in one transaction, read both heads again, check nobody
   else used this commit number, check every record the new head names exists, and write the head (and the slot's
   format marker with it).
   Memory (25 Nov 2026, v6-memory/FINDINGS.md): a commit used to hold all its text (126 MB for a big streaming career)
   and all of the read-back next to it. It now makes, compresses, writes and checks a little at a time (a text only
   exists until its record is compressed, in one buffer that every record uses again) and lets go of each part; the
   store worker's own copy of the career is let go record by record (ownCopy). Compression is the browser's own
   (CompressionStream, zlib 'deflate'); a device without it, or one whose compressor does not give back what it was
   given, or a record it does not make smaller, is stored plain. A career's text shrinks about 10-15x (Shreyas 126 → 8
   MB). In Chrome on the Mac one save of Shreyas took the save worker's peak from +460 to +265 MB over its level before
   the save, and two saves on top of each other from +980 to +530 MB.
   A kill at any moment leaves the old head live and complete. Records no kept head names are deleted after.

   This file runs where it is imported: the store worker and the Week Ahead worker write with it, and the main thread
   reads (loads) with it. It imports no game code. */
import type { SaveIntegrityManifest } from '../saveIntegrity';
import { sha256Fallback } from '../sha256Fallback';
import { assembleCareer, cutCareer, decodeV6Record, v6RecordName, V6_CUT_VERSION, type V6CutRecord, type V6RecordKind, createV6RecordEncoder } from './records';

export const V6_STORE = 'saves';
export const V6_HEAD_KIND = 'ACTOR_EMPIRE_V6_HEAD';
export const V6_TOMBSTONE_KIND = 'ACTOR_EMPIRE_V6_TOMBSTONE';
/** A commit writes and checks its records this many stored bytes at a time (the most it holds besides the career). */
const DEFAULT_BATCH_BYTES = 4 * 1024 * 1024;
/** Of the compressed records a commit writes, one in this many is inflated on its read-back too (all of them would bring
 *  back, as garbage, the whole text that compressing them kept out of memory). */
const INFLATE_CHECK_EVERY = 8;
/** A record this small is not worth compressing. */
const COMPRESS_FROM_BYTES = 256;

/** `sha256` (the checksum) and `bytes` are of the record's text; with `enc`, the stored value is that text compressed
 *  ('z': zlib, the browser's 'deflate') and `size` is how many bytes are stored. */
export interface V6RecordRef { name: string; key: string; sha256: string; bytes: number; enc?: 'z'; size?: number }
export interface V6Head {
    kind: typeof V6_HEAD_KIND;
    version: 1;
    slotKey: string;
    careerId: string;
    careerName: string;
    commitSeq: number;
    writeId: string;
    age: number;
    week: number;
    savedAt: number;
    appVersion: string;
    cut: number;
    /** The records' checksum: 'h64' (since 24 Nov 2026), or none for SHA-256. */
    alg?: string;
    records: V6RecordRef[];
    manifest: SaveIntegrityManifest;
    needsRecoveryCheckpoint: boolean;
    /** The live write this one was written (or, a staged week: staged, then made live) on top of. */
    basisWriteId: string | null;
    /** Phase 5, 5-1b (28 Nov 2026), a staged head only: what else the week brought (its popups, its ad break, its analytics
     *  events and non-fatals; services/weekAhead/reopenWeek.ts), kept so the week can be shown after the app was closed and
     *  opened again. Set only when the week was made from the very career of its basis commit. A promote leaves it out. */
    stagedWeek?: unknown;
}
export interface V6Tombstone { kind: typeof V6_TOMBSTONE_KIND; version: 1; slotKey: string; commitSeq: number; at: number }
type Letter = 'A' | 'B';

export class V6ConflictError extends Error { constructor(message: string) { super(message); this.name = 'V6ConflictError'; } }
export class V6StorageError extends Error { constructor(message: string) { super(message); this.name = 'V6StorageError'; } }

export const v6HeadKey = (slotKey: string, letter: Letter) => `v6:${slotKey}:head:${letter}`;
export const v6StagedKey = (slotKey: string) => `v6:${slotKey}:staged`;
const recordPrefix = (slotKey: string) => `v6:${slotKey}:r:`;
const recordKey = (slotKey: string, writeId: string, index: number) => `${recordPrefix(slotKey)}${writeId}:${index}`;
/** A new write's name: its start time (base 36, for the clean-up's grace) and a random part. */
export const newV6WriteId = () => `${Date.now().toString(36)}.${Math.random().toString(36).slice(2, 10)}`;
const pendingPrefix = (slotKey: string) => `v6:${slotKey}:pending:`;
const pendingKey = (slotKey: string, writeId: string) => `${pendingPrefix(slotKey)}${writeId}`;
const writeIdOfRecordKey = (slotKey: string, key: string): string => key.slice(recordPrefix(slotKey).length).split(':')[0];
const PENDING_STALE_MS = 10 * 60_000;
/** A v6 live-copy token, as the A/B store's head tokens (Week Ahead hands them between threads): the live write. */
export const v6LiveToken = (writeId: string) => `v6:${writeId}`;
export const v6StagedToken = (writeId: string) => `v6s:${writeId}`;
export const writeIdOfV6LiveToken = (token: string | null | undefined): string | null => (
    typeof token === 'string' && token.startsWith('v6:') ? token.slice(3) : null
);
export const writeIdOfV6StagedToken = (token: string | null | undefined): string | null => (
    typeof token === 'string' && token.startsWith('v6s:') ? token.slice(4) : null
);

export const isV6Head = (value: unknown): value is V6Head => Boolean(value && typeof value === 'object'
    && (value as V6Head).kind === V6_HEAD_KIND && (value as V6Head).version === 1
    && Number.isInteger((value as V6Head).commitSeq) && Array.isArray((value as V6Head).records)
    && typeof (value as V6Head).writeId === 'string' && Boolean((value as V6Head).manifest));
const isTombstone = (value: unknown): value is V6Tombstone => Boolean(value && typeof value === 'object'
    && (value as V6Tombstone).kind === V6_TOMBSTONE_KIND && Number.isInteger((value as V6Tombstone).commitSeq));

export interface V6HeadState {
    live: V6Head | null; liveLetter: Letter | null;
    previous: V6Head | null; previousLetter: Letter | null;
    staged: V6Head | null;
    /** The highest commit number either letter holds (tombstones included): a new live commit uses a higher one. A
     *  staged week's number does not count (it never blocks a commit; it is renumbered if it goes live later). */
    topSeq: number;
    /** A tombstone is newer than every head: the slot is not a v6 slot any more. */
    ended: boolean;
}
export const v6HeadState = (a: unknown, b: unknown, staged: unknown): V6HeadState => {
    const letters: Array<[Letter, unknown]> = [['A', a], ['B', b]];
    const tombSeq = Math.max(-1, ...letters.filter(([, value]) => isTombstone(value)).map(([, value]) => (value as V6Tombstone).commitSeq));
    const alive = letters.filter((entry): entry is [Letter, V6Head] => isV6Head(entry[1]) && entry[1].commitSeq > tombSeq)
        .sort((x, y) => y[1].commitSeq - x[1].commitSeq);
    const seqs = letters.map(([, value]) => (isV6Head(value) || isTombstone(value) ? (value as { commitSeq: number }).commitSeq : 0));
    const stagedHead = isV6Head(staged) && staged.commitSeq > tombSeq ? staged : null;
    return {
        live: alive[0]?.[1] ?? null, liveLetter: alive[0]?.[0] ?? null,
        previous: alive[1]?.[1] ?? null, previousLetter: alive[1]?.[0] ?? null,
        staged: stagedHead,
        topSeq: Math.max(0, tombSeq, ...seqs),
        ended: tombSeq >= 0 && alive.length === 0,
    };
};

/* ---------------- IndexedDB helpers (callbacks only inside a transaction: no await keeps one alive everywhere) */
const done = (tx: IDBTransaction, what: string) => new Promise<void>((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onabort = () => reject(tx.error || new V6StorageError(`${what}: the transaction was aborted`));
    tx.onerror = () => { /* onabort follows */ };
});
const getMany = (db: IDBDatabase, keys: string[], what: string): Promise<unknown[]> => new Promise((resolve, reject) => {
    const tx = db.transaction(V6_STORE, 'readonly');
    const store = tx.objectStore(V6_STORE);
    const out: unknown[] = new Array(keys.length);
    keys.forEach((key, index) => { const request = store.get(key); request.onsuccess = () => { out[index] = request.result; }; });
    done(tx, what).then(() => resolve(out), reject);
});
export const readV6HeadState = async (db: IDBDatabase, slotKey: string): Promise<V6HeadState> => {
    const [a, b, staged] = await getMany(db, [v6HeadKey(slotKey, 'A'), v6HeadKey(slotKey, 'B'), v6StagedKey(slotKey)], 'read the v6 heads');
    return v6HeadState(a, b, staged);
};
const toBuffer = (bytes: Uint8Array): ArrayBuffer => (bytes.byteOffset === 0 && bytes.byteLength === bytes.buffer.byteLength
    ? bytes.buffer as ArrayBuffer
    : bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer);

/* ---------------- hashing */
const hex = (bytes: Uint8Array): string => {
    let out = '';
    for (let i = 0; i < bytes.length; i++) out += (bytes[i] < 16 ? '0' : '') + bytes[i].toString(16);
    return out;
};
/* iPhone, 24 Nov 2026: the game's page is not a secure context there, so Web Crypto is missing, and the plain-code
   SHA-256 ran at ~3.5 MB/s in the phone's engine. A career's 62 MB then took 17.5 s to check at every open and ~35 s
   per commit. Records are checked against accidental damage (a torn write, a zeroed page, a flipped bit), not an
   attacker, so they carry a fast 64-bit checksum instead ('h64': two 32-bit multiply lanes over 4-byte words, length
   mixed in, avalanched). A head written with an older algorithm is still read with it (none: SHA-256). */
export const V6_HASH = 'h64';
export const hash64Hex = (bytes: Uint8Array): string => {
    const length = bytes.byteLength;
    let h1 = (0x811c9dc5 ^ length) | 0, h2 = (0x9e3779b9 ^ Math.imul(length, 31)) | 0;
    const words = length >>> 2;
    if ((bytes.byteOffset & 3) === 0) {
        const view = new Uint32Array(bytes.buffer, bytes.byteOffset, words);
        for (let i = 0; i < words; i++) {
            const w = view[i];
            h1 = Math.imul(h1 ^ w, 0x01000193);
            h2 = Math.imul(h2 ^ w, 0x85ebca6b) ^ (h2 >>> 13);
        }
    } else {
        for (let i = 0; i < words; i++) {
            const o = i << 2;
            const w = bytes[o] | (bytes[o + 1] << 8) | (bytes[o + 2] << 16) | (bytes[o + 3] << 24);
            h1 = Math.imul(h1 ^ w, 0x01000193);
            h2 = Math.imul(h2 ^ w, 0x85ebca6b) ^ (h2 >>> 13);
        }
    }
    for (let o = words << 2; o < length; o++) {
        h1 = Math.imul(h1 ^ bytes[o], 0x01000193);
        h2 = Math.imul(h2 ^ bytes[o], 0x85ebca6b) ^ (h2 >>> 13);
    }
    h1 ^= h1 >>> 16; h1 = Math.imul(h1, 0x85ebca6b); h1 ^= h1 >>> 13; h1 = Math.imul(h1, 0xc2b2ae35); h1 ^= h1 >>> 16;
    h2 ^= h2 >>> 16; h2 = Math.imul(h2, 0xc2b2ae35); h2 ^= h2 >>> 13; h2 = Math.imul(h2, 0x85ebca6b); h2 ^= h2 >>> 16;
    return (h1 >>> 0).toString(16).padStart(8, '0') + (h2 >>> 0).toString(16).padStart(8, '0');
};
/** The same checksum, over bytes that arrive a piece at a time (`length` is the total, as hash64Hex mixes it in first). */
export class Hash64 {
    private h1: number;
    private h2: number;
    private readonly part = new Uint8Array(4);
    private partLength = 0;
    seen = 0;
    constructor(length: number) {
        this.h1 = (0x811c9dc5 ^ length) | 0;
        this.h2 = (0x9e3779b9 ^ Math.imul(length, 31)) | 0;
    }
    private word(w: number) {
        this.h1 = Math.imul(this.h1 ^ w, 0x01000193);
        this.h2 = Math.imul(this.h2 ^ w, 0x85ebca6b) ^ (this.h2 >>> 13);
    }
    push(bytes: Uint8Array) {
        this.seen += bytes.byteLength;
        let at = 0;
        while (this.partLength > 0 && at < bytes.byteLength) {
            this.part[this.partLength++] = bytes[at++];
            if (this.partLength === 4) { this.word(this.part[0] | (this.part[1] << 8) | (this.part[2] << 16) | (this.part[3] << 24)); this.partLength = 0; }
        }
        const words = (bytes.byteLength - at) >>> 2;
        if (((bytes.byteOffset + at) & 3) === 0) {
            const view = new Uint32Array(bytes.buffer, bytes.byteOffset + at, words);
            let h1 = this.h1, h2 = this.h2;
            for (let i = 0; i < words; i++) { const w = view[i]; h1 = Math.imul(h1 ^ w, 0x01000193); h2 = Math.imul(h2 ^ w, 0x85ebca6b) ^ (h2 >>> 13); }
            this.h1 = h1; this.h2 = h2;
        } else {
            for (let i = 0; i < words; i++) { const o = at + (i << 2); this.word(bytes[o] | (bytes[o + 1] << 8) | (bytes[o + 2] << 16) | (bytes[o + 3] << 24)); }
        }
        at += words << 2;
        while (at < bytes.byteLength) this.part[this.partLength++] = bytes[at++];
    }
    hex(): string {
        let h1 = this.h1, h2 = this.h2;
        for (let i = 0; i < this.partLength; i++) {
            h1 = Math.imul(h1 ^ this.part[i], 0x01000193);
            h2 = Math.imul(h2 ^ this.part[i], 0x85ebca6b) ^ (h2 >>> 13);
        }
        h1 ^= h1 >>> 16; h1 = Math.imul(h1, 0x85ebca6b); h1 ^= h1 >>> 13; h1 = Math.imul(h1, 0xc2b2ae35); h1 ^= h1 >>> 16;
        h2 ^= h2 >>> 16; h2 = Math.imul(h2, 0xc2b2ae35); h2 ^= h2 >>> 13; h2 = Math.imul(h2, 0x85ebca6b); h2 ^= h2 >>> 16;
        return (h1 >>> 0).toString(16).padStart(8, '0') + (h2 >>> 0).toString(16).padStart(8, '0');
    }
}
let subtleWorks: boolean | null = null;
const sha256Hex = async (bytes: Uint8Array): Promise<string> => {
    const subtle = (globalThis as { crypto?: Crypto }).crypto?.subtle;
    if (subtle && subtleWorks !== false) {
        try {
            const digest = hex(new Uint8Array(await subtle.digest('SHA-256', bytes)));
            subtleWorks = true;
            return digest;
        } catch { subtleWorks = false; }
    }
    return hex(sha256Fallback(bytes));
};
/** A record's checksum by its head's algorithm. */
const recordHash = (bytes: Uint8Array, alg: string | undefined): Promise<string> | string => (alg === V6_HASH ? hash64Hex(bytes) : sha256Hex(bytes));

/* ---------------- compression */
interface ByteTransform { readable: ReadableStream<Uint8Array>; writable: WritableStream<Uint8Array> }
type ByteTransformConstructor = new (format: 'deflate') => ByteTransform;
const compressionApi = (): { Deflate: ByteTransformConstructor; Inflate: ByteTransformConstructor } | null => {
    const scope = globalThis as unknown as { CompressionStream?: ByteTransformConstructor; DecompressionStream?: ByteTransformConstructor };
    return typeof scope.CompressionStream === 'function' && typeof scope.DecompressionStream === 'function'
        ? { Deflate: scope.CompressionStream, Inflate: scope.DecompressionStream } : null;
};
/** Whether this device compresses and can read back what it compressed ('deflate' needs Chrome 80 / iOS 16.4); a device
 *  without it stores plain records. */
const canCompress = (): boolean => {
    const api = compressionApi();
    if (!api) return false;
    try { void new api.Deflate('deflate'); void new api.Inflate('deflate'); return true; } catch { return false; }
};
const through = async (bytes: Uint8Array, stream: ByteTransform): Promise<Uint8Array> => {
    const writer = stream.writable.getWriter();
    const fed = writer.write(bytes).then(() => writer.close());
    fed.catch(() => undefined); // the reader below is the one that reports it
    const out = new Uint8Array(await new Response(stream.readable as unknown as ReadableStream).arrayBuffer());
    await fed;
    return out;
};
const deflateBytes = (bytes: Uint8Array): Promise<Uint8Array> => through(bytes, new (compressionApi() as { Deflate: ByteTransformConstructor }).Deflate('deflate'));
/** Whether stored bytes inflate to a text of this length and checksum: read a little at a time, never held whole. */
const inflatesTo = async (bytes: Uint8Array, length: number, sha256: string): Promise<boolean> => {
    const api = compressionApi();
    if (!api) return false;
    try {
        const stream = new api.Inflate('deflate');
        const writer = stream.writable.getWriter();
        const fed = writer.write(bytes).then(() => writer.close());
        fed.catch(() => undefined);
        const reader = stream.readable.getReader();
        const hash = new Hash64(length);
        for (;;) {
            const { done: over, value } = await reader.read();
            if (over) break;
            if (hash.seen + value.byteLength > length) { void reader.cancel(); return false; }
            hash.push(value);
        }
        await fed;
        return hash.seen === length && hash.hex() === sha256;
    } catch { return false; }
};
const inflateBytes = (bytes: Uint8Array): Promise<Uint8Array> => {
    const api = compressionApi();
    if (!api) return Promise.reject(new V6StorageError('This device cannot read a compressed v6 record.'));
    return through(bytes, new api.Inflate('deflate'));
};

/* ---------------- the flip: one read-write transaction that reads the heads, decides, checks and writes */
interface FlipPlan { puts: Array<[string, unknown]>; deletes: string[]; mustExist: string[] }
const flip = <T>(db: IDBDatabase, slotKey: string, what: string, decide: (state: V6HeadState) => FlipPlan & { result: T }): Promise<T> =>
    new Promise((resolve, reject) => {
        const tx = db.transaction(V6_STORE, 'readwrite');
        const store = tx.objectStore(V6_STORE);
        let failure: unknown = null;
        let result: T;
        const reads = [v6HeadKey(slotKey, 'A'), v6HeadKey(slotKey, 'B'), v6StagedKey(slotKey)].map(key => store.get(key));
        reads[2].onsuccess = () => {
            let plan: FlipPlan & { result: T };
            try { plan = decide(v6HeadState(reads[0].result, reads[1].result, reads[2].result)); } catch (error) { failure = error; tx.abort(); return; }
            result = plan.result;
            const apply = () => {
                for (const [key, value] of plan.puts) store.put(value, key);
                for (const key of plan.deletes) store.delete(key);
            };
            if (plan.mustExist.length === 0) { apply(); return; }
            let pending = plan.mustExist.length, missing = 0;
            for (const key of plan.mustExist) {
                const request = store.count(key);
                request.onsuccess = () => {
                    if (request.result !== 1) missing++;
                    if (--pending === 0) {
                        if (missing) { failure = new V6StorageError(`${what}: ${missing} record(s) the head names are missing`); tx.abort(); return; }
                        apply();
                    }
                };
            }
        };
        done(tx, what).then(() => resolve(result), error => reject(failure ?? error));
    });
const otherLetter = (letter: Letter | null): Letter => (letter === 'A' ? 'B' : 'A');

/* ---------------- commit */
export interface V6CommitInput {
    slotKey: string;
    /** The career in its stored form (storedForm.ts: the 2b encodings applied). Let go of once it is cut. */
    stored: unknown;
    /** The career is this caller's own copy and nothing changes it until the commit settles (the store worker's copy; the
     *  week Week Ahead's worker prepared, which that worker does not work on while it is being written): its records are
     *  made and let go of one by one while the commit writes. Otherwise (a career the game may still change meanwhile)
     *  every record's text is made in one go, before anything is awaited. */
    ownCopy?: boolean;
    manifest: SaveIntegrityManifest;
    needsRecoveryCheckpoint: boolean;
    careerId: string; careerName: string; age: number; week: number; appVersion: string;
    /** This write's name (the main thread's client names its commits when it posts them); default: a new one. */
    writeId?: string;
    /** Only on top of this live write (Week Ahead's tap-time write: requireLive), and this manifest digest. */
    expectLiveWriteId?: string | null;
    expectLiveDigest?: string;
    /** Written as the staged week (not live), on top of this live write (its basis). */
    stageOnBasis?: string | null;
    /** Phase 5, 5-1b: with stageOnBasis only, the staged head's `stagedWeek`. */
    stagedWeek?: unknown;
    /** Small records written in the flip's transaction (the slot's format marker). */
    alsoPut?: Array<{ key: string; value: unknown }>;
    batchBytes?: number;
    /** false: the plain bytes (tests). Default: compressed where the device can. */
    compress?: boolean;
}
export interface V6CommitResult {
    head: V6Head;
    written: number; reused: number;
    /** Text bytes of the records written, of all records, and what the written ones take in storage. */
    writtenBytes: number; totalBytes: number; storedBytes: number;
    ms: { encode: number; compress: number; write: number; verify: number; flip: number };
}
const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());

export const commitV6 = async (db: IDBDatabase, input: V6CommitInput): Promise<V6CommitResult> => {
    const before = await readV6HeadState(db, input.slotKey);
    const staging = input.stageOnBasis !== undefined;
    if (!staging && input.expectLiveWriteId !== undefined) {
        if ((before.live?.writeId ?? null) !== input.expectLiveWriteId) throw new V6ConflictError('The live save changed since this write was prepared.');
        if (input.expectLiveDigest && before.live?.manifest?.digest !== input.expectLiveDigest) throw new V6ConflictError('The live save is not the copy this write was prepared on.');
    }
    const writeId = input.writeId ?? newV6WriteId();
    /* Reuse what the live head (and, for a staged week, its basis if that is the live one) already holds. */
    const known = new Map<string, V6RecordRef>();
    if (before.live?.alg === V6_HASH) for (const ref of before.live.records) known.set(ref.name, ref);
    const encoder = new TextEncoder();
    const refs: V6RecordRef[] = [];
    let totalBytes = 0, writtenBytes = 0, storedBytes = 0, written = 0;
    let encodeMs = 0, compressMs = 0, writeMs = 0, verifyMs = 0;
    /* B2 (24 Nov 2026): one encoder for the whole commit, so objects the records share are written once (records.ts) */
    const recordEncoder = createV6RecordEncoder();
    const parts: Array<V6CutRecord | null> = cutCareer(input.stored);
    input.stored = null; // from here the records hold the career's parts, and each is let go of once its text is made
    /** The buffer every record's text is written into, in the caller's own copy: a text exists only until the next one. */
    let room = new Uint8Array(1024 * 1024);
    const nextText = (index: number): { name: string; bytes: Uint8Array } => {
        const record = parts[index] as V6CutRecord;
        parts[index] = null;
        const t = now();
        const name = v6RecordName(record.path);
        const text = recordEncoder.encode(name, record.kind, record.value);
        let bytes: Uint8Array;
        if (input.ownCopy) {
            if (room.byteLength < text.length) room = new Uint8Array(text.length + 64 * 1024);
            let made = encoder.encodeInto(text, room);
            if (made.read !== text.length) { // it holds characters of more than one byte
                room = new Uint8Array(text.length * 3 + 1024);
                made = encoder.encodeInto(text, room);
            }
            bytes = room.subarray(0, made.written);
        } else bytes = encoder.encode(text);
        encodeMs += now() - t;
        return { name, bytes };
    };
    const texts: Array<{ name: string; bytes: Uint8Array } | null> | null = input.ownCopy ? null : parts.map((_part, index) => nextText(index));
    const budget = Math.max(256 * 1024, input.batchBytes ?? DEFAULT_BATCH_BYTES);
    let compressing = input.compress !== false && canCompress();
    let compressorChecked = false;
    const pending = pendingKey(input.slotKey, writeId);
    interface Outgoing { key: string; ref: V6RecordRef; stored: Uint8Array; check: string; inflate: boolean }
    let compressed = Math.floor(Math.random() * INFLATE_CHECK_EVERY);
    let marked = false;
    let batch: Outgoing[] = [];
    let batchBytes = 0;
    /** Writes the batch, reads it back and checks it (a commit never holds more than this besides the career). */
    const flush = async (): Promise<void> => {
        if (!batch.length) return;
        const items = batch;
        batch = [];
        batchBytes = 0;
        let t = now();
        if (!marked) {
            const tx = db.transaction(V6_STORE, 'readwrite');
            tx.objectStore(V6_STORE).put({ at: Date.now() }, pending);
            await done(tx, 'mark a v6 write in progress');
            marked = true;
        }
        const tx = db.transaction(V6_STORE, 'readwrite');
        const store = tx.objectStore(V6_STORE);
        for (const item of items) store.put(toBuffer(item.stored), item.key);
        await done(tx, 'write v6 records');
        writeMs += now() - t;
        t = now();
        const back = await getMany(db, items.map(item => item.key), 'read back v6 records');
        for (let i = 0; i < items.length; i++) {
            const { ref, stored, key, check, inflate } = items[i], value = back[i];
            back[i] = undefined;
            const whole = value instanceof ArrayBuffer && value.byteLength === stored.byteLength
                && hash64Hex(new Uint8Array(value)) === check
                && (!inflate || await inflatesTo(new Uint8Array(value), ref.bytes, ref.sha256));
            if (!whole) throw new V6StorageError(`A v6 record did not read back as written (${key}).`);
        }
        verifyMs += now() - t;
    };
    const writeAll = async () => {
        for (let index = 0; index < parts.length; index++) {
            let made: { name: string; bytes: Uint8Array };
            if (texts) { made = texts[index] as { name: string; bytes: Uint8Array }; texts[index] = null; } else made = nextText(index);
            const { name, bytes } = made;
            const sha256 = hash64Hex(bytes);
            totalBytes += bytes.byteLength;
            const prior = known.get(name);
            if (prior && prior.sha256 === sha256 && prior.bytes === bytes.byteLength) { refs.push(prior); continue; }
            const ref: V6RecordRef = { name, key: recordKey(input.slotKey, writeId, written++), sha256, bytes: bytes.byteLength };
            let stored: Uint8Array | null = null;
            if (compressing && bytes.byteLength >= COMPRESS_FROM_BYTES) {
                const t = now();
                try {
                    const small = await deflateBytes(bytes);
                    if (!compressorChecked) {
                        /* the first compressed record of a commit is inflated again and compared before anything is written: a
                           device whose compressor does not give back what it was given stores plain records instead */
                        const back = await inflateBytes(small);
                        if (back.byteLength !== bytes.byteLength || hash64Hex(back) !== sha256) throw new V6StorageError('The compressor did not give back what it was given.');
                        compressorChecked = true;
                    }
                    if (small.byteLength < bytes.byteLength) { stored = small; ref.enc = 'z'; ref.size = small.byteLength; }
                } catch { compressing = false; }
                compressMs += now() - t;
            }
            if (!stored) stored = input.ownCopy ? bytes.slice() : bytes; // the buffer is used again for the next record
            refs.push(ref);
            writtenBytes += bytes.byteLength;
            storedBytes += stored.byteLength;
            const inflate = ref.enc !== undefined && compressed++ % INFLATE_CHECK_EVERY === 0;
            batch.push({ key: ref.key, ref, stored, check: ref.enc ? hash64Hex(stored) : sha256, inflate });
            batchBytes += stored.byteLength;
            if (batchBytes >= budget) await flush();
        }
        await flush();
    };
    /** A write that failed takes its mark with it (its records go with the next clean-up; a stale mark would expire). */
    const clearMark = async () => {
        if (!marked) return;
        try { const tx = db.transaction(V6_STORE, 'readwrite'); tx.objectStore(V6_STORE).delete(pending); await done(tx, 'clear a failed v6 write'); } catch { /* the stale mark expires */ }
    };
    try { await writeAll(); } catch (error) { await clearMark(); throw error; }
    const t3 = now();
    const head: V6Head = {
        kind: V6_HEAD_KIND, version: 1, slotKey: input.slotKey,
        careerId: input.careerId, careerName: input.careerName, commitSeq: 0, writeId,
        age: input.age, week: input.week, savedAt: Date.now(), appVersion: input.appVersion, cut: V6_CUT_VERSION, alg: V6_HASH,
        records: refs, manifest: input.manifest, needsRecoveryCheckpoint: input.needsRecoveryCheckpoint,
        basisWriteId: staging ? input.stageOnBasis ?? null : before.live?.writeId ?? null,
        ...(staging && input.stagedWeek !== undefined && input.stagedWeek !== null ? { stagedWeek: input.stagedWeek } : {}),
    };
    await flip(db, input.slotKey, 'flip the v6 head', state => {
        if (!staging && input.expectLiveWriteId !== undefined && (state.live?.writeId ?? null) !== input.expectLiveWriteId) {
            throw new V6ConflictError('The live save changed while this write was made.');
        }
        /* The commit number is decided here, inside the transaction: one above every head either letter holds. */
        head.commitSeq = state.topSeq + 1;
        const puts: Array<[string, unknown]> = staging
            ? [[v6StagedKey(input.slotKey), head]]
            : [[v6HeadKey(input.slotKey, otherLetter(state.liveLetter)), head]];
        for (const item of input.alsoPut ?? []) puts.push([item.key, item.value]);
        return { puts, deletes: [pending], mustExist: refs.map(ref => ref.key), result: undefined };
    }).catch(async error => {
        await clearMark();
        throw error;
    });
    const t4 = now();
    return {
        head, written, reused: refs.length - written,
        writtenBytes, totalBytes, storedBytes,
        ms: { encode: Math.round(encodeMs), compress: Math.round(compressMs), write: Math.round(writeMs), verify: Math.round(verifyMs), flip: Math.round(t4 - t3) },
    };
};

/** Week Ahead: makes the staged week live, if it is still the given one and the live commit is the one it may go on top
 *  of. That is the commit it was staged on, or (25 Nov 2026, night) `onLive`: the commit the main thread's session knew as
 *  the slot's live one when the player tapped, with the slot's save queue held. The session itself may have written since
 *  the week was staged: an autosave of the very career on screen (a popup was answered). The staged week is a whole career
 *  of its own, made from that career (the tap checks it), and a staged head's records are never cleaned up, so it is as
 *  good as before; it was thrown away and the whole week was written again at the tap (Redmi: 5.4 s). Anything written
 *  by anyone else is not the commit the session knows, and still refuses it. */
export const promoteStagedV6 = (
    db: IDBDatabase, slotKey: string, writeId: string, onLive: { writeId: string; digest?: string } | null = null,
): Promise<V6Head> =>
    flip(db, slotKey, 'promote the staged v6 week', state => {
        const staged = state.staged;
        if (!staged || staged.writeId !== writeId) throw new V6ConflictError('The staged week is gone or was replaced.');
        const liveWriteId = state.live?.writeId ?? null;
        const asKnown = onLive !== null && liveWriteId === onLive.writeId && (onLive.digest === undefined || state.live?.manifest?.digest === onLive.digest);
        if (!(onLive !== null ? asKnown : liveWriteId === staged.basisWriteId)) throw new V6ConflictError('The live save changed since the week was staged.');
        /* 5-1b: what else the staged week brought stays with the staged head only (a live head never carries it) */
        const { stagedWeek: _stagedWeek, ...stagedCommit } = staged;
        const head: V6Head = { ...stagedCommit, basisWriteId: liveWriteId, commitSeq: state.topSeq + 1, savedAt: staged.savedAt };
        const puts: Array<[string, unknown]> = [[v6HeadKey(slotKey, otherLetter(state.liveLetter)), head]];
        return { puts, deletes: [v6StagedKey(slotKey)], mustExist: head.records.map(ref => ref.key), result: head };
    });

/** The previous commit becomes live again (a new commit number, the same records); the bad one stays as previous. */
export const recoverPreviousV6 = (db: IDBDatabase, slotKey: string): Promise<V6Head> =>
    flip(db, slotKey, 'recover the previous v6 commit', state => {
        if (!state.live || !state.previous || !state.previousLetter) throw new V6StorageError('There is no previous v6 commit to recover.');
        const head: V6Head = { ...state.previous, commitSeq: state.topSeq + 1, writeId: newV6WriteId(), basisWriteId: state.live.writeId };
        return { puts: [[v6HeadKey(slotKey, state.previousLetter), head]], deletes: [v6StagedKey(slotKey)], mustExist: head.records.map(ref => ref.key), result: head };
    });

/** Ends the slot's v6 life (delete, import, the exit door): a tombstone in both letters, written with `alsoPut`. */
export const endV6 = (db: IDBDatabase, slotKey: string, alsoPut: Array<{ key: string; value: unknown }> = []): Promise<void> =>
    flip(db, slotKey, 'end the v6 slot', state => {
        const tombstone: V6Tombstone = { kind: V6_TOMBSTONE_KIND, version: 1, slotKey, commitSeq: state.topSeq + 1, at: Date.now() };
        const puts: Array<[string, unknown]> = [[v6HeadKey(slotKey, 'A'), tombstone], [v6HeadKey(slotKey, 'B'), tombstone]];
        for (const item of alsoPut) puts.push([item.key, item.value]);
        return { puts, deletes: [v6StagedKey(slotKey)], mustExist: [], result: undefined };
    });

/** Deletes every record key of the slot that no kept head names and no write in progress owns (once the slot has
 *  ended: all of them, and every mark). With `dropHeads`, an ended slot's heads go too (the last step of a delete).
 *  25 Nov 2026 (evening): the heads, the keys and the marks are read in one transaction. Week Ahead's worker and the store
 *  worker are two threads: a commit whose head landed between two reads was in neither list (not yet a head in the first,
 *  no longer a write in progress in the second), and its records would have gone. */
export const collectV6Garbage = async (db: IDBDatabase, slotKey: string, options: { dropHeads?: boolean } = {}): Promise<number> => {
    const [state, keys, marks]: [V6HeadState, string[], Array<[string, unknown]>] = await new Promise((resolve, reject) => {
        const tx = db.transaction(V6_STORE, 'readonly');
        const store = tx.objectStore(V6_STORE);
        const heads = [v6HeadKey(slotKey, 'A'), v6HeadKey(slotKey, 'B'), v6StagedKey(slotKey)].map(key => store.get(key));
        const records = store.getAllKeys(IDBKeyRange.bound(recordPrefix(slotKey), `${recordPrefix(slotKey)}￿`));
        const markRange = IDBKeyRange.bound(pendingPrefix(slotKey), `${pendingPrefix(slotKey)}￿`);
        const markKeys = store.getAllKeys(markRange);
        const markValues = store.getAll(markRange);
        done(tx, 'list v6 records').then(() => resolve([
            v6HeadState(heads[0].result, heads[1].result, heads[2].result),
            (records.result as IDBValidKey[]).map(String),
            (markKeys.result as IDBValidKey[]).map((key, index) => [String(key), (markValues.result as unknown[])[index]] as [string, unknown]),
        ]), reject);
    });
    const keep = new Set<string>();
    for (const head of [state.live, state.previous, state.staged]) for (const ref of head?.records ?? []) keep.add(ref.key);
    const staleBefore = Date.now() - PENDING_STALE_MS;
    const inProgress = new Set<string>();
    const staleMarks: string[] = [];
    for (const [key, value] of marks) {
        const at = Number((value as { at?: unknown } | null)?.at);
        if (!state.ended && Number.isFinite(at) && at > staleBefore) inProgress.add(key.slice(pendingPrefix(slotKey).length));
        else staleMarks.push(key);
    }
    const doomed = [...keys.filter(key => !keep.has(key) && !inProgress.has(writeIdOfRecordKey(slotKey, key))), ...staleMarks];
    for (let start = 0; start < doomed.length; start += 500) {
        const tx = db.transaction(V6_STORE, 'readwrite');
        const store = tx.objectStore(V6_STORE);
        for (const key of doomed.slice(start, start + 500)) store.delete(key);
        await done(tx, 'delete old v6 records');
    }
    if (options.dropHeads && state.ended) {
        await flip(db, slotKey, 'drop the ended v6 heads', current => {
            if (!current.ended) throw new V6ConflictError('The slot is a v6 slot again.');
            return { puts: [], deletes: [v6HeadKey(slotKey, 'A'), v6HeadKey(slotKey, 'B'), v6StagedKey(slotKey)], mustExist: [], result: undefined };
        });
    }
    return doomed.length;
};

/* ---------------- load (any thread) */
export interface V6Loaded { head: V6Head; stored: Record<string, unknown>; ms: { read: number; check: number; decode: number; assemble: number } }
/** Reads, checks and assembles a head's career in its stored form. Throws on any missing or damaged record. The records
 *  are read in one transaction (one moment of the slot), then inflated, checked and turned back into objects one by one,
 *  each stored copy let go as soon as it is used (25 Nov 2026: an open held every record's bytes and text at once). */
export const loadV6Head = async (db: IDBDatabase, head: V6Head): Promise<V6Loaded> => {
    const t0 = now();
    const values = await getMany(db, head.records.map(ref => ref.key), 'read v6 records');
    const t1 = now();
    const decoder = new TextDecoder();
    const byName = new Map<string, { kind: V6RecordKind; value: unknown }>();
    let checkMs = 0, decodeMs = 0;
    for (let i = 0; i < head.records.length; i++) {
        const ref = head.records[i], value = values[i];
        values[i] = undefined;
        let t = now();
        if (!(value instanceof ArrayBuffer) || value.byteLength !== (ref.enc ? ref.size : ref.bytes)) throw new V6StorageError(`A v6 record is missing or the wrong size (${ref.name}).`);
        let bytes: Uint8Array = new Uint8Array(value);
        if (ref.enc) {
            if (ref.enc !== 'z') throw new V6StorageError(`A v6 record is stored in a form this build cannot read (${ref.name}).`);
            try { bytes = await inflateBytes(bytes); } catch { throw new V6StorageError(`A v6 record is damaged (${ref.name}).`); }
            if (bytes.byteLength !== ref.bytes) throw new V6StorageError(`A v6 record is damaged (${ref.name}).`);
        }
        if (await recordHash(bytes, head.alg) !== ref.sha256) throw new V6StorageError(`A v6 record is damaged (${ref.name}).`);
        checkMs += now() - t;
        t = now();
        byName.set(ref.name, decodeV6Record(decoder.decode(bytes)));
        decodeMs += now() - t;
    }
    const t3 = now();
    const stored = assembleCareer(name => byName.get(name));
    const t4 = now();
    return { head, stored, ms: { read: Math.round(t1 - t0), check: Math.round(checkMs), decode: Math.round(decodeMs), assemble: Math.round(t4 - t3) } };
};
