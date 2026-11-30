/* 25 Nov 2026 (v6-memory): the v6 save's commits and opens (services/saveV6/engine.ts) against a small in-memory IndexedDB,
   and the store worker (storeWorkerMain.ts) with its messages. It checks that a save made in pieces and compressed is
   the save it was before, and that it fails the same safe way:
   - a commit and an open give back the same career (equal text, so equal values, key order, holes, special numbers; the
     same shared objects), whether the career was the caller's own copy or not, compressed or plain;
   - what did not change is not written again, also when the last save is in the other form (plain / compressed);
   - a damaged, missing or wrong-size record is refused at the open; a compressed record that does not read back right is
     written once more as plain text; a save that fails half way leaves the live save as it was and clears its mark;
   - a device without compression stores plain records and opens them;
   - a career the game may still change is turned into text in one go, before anything is awaited; Week Ahead's prepared
     week (its worker's own copy, held still: audit:week-ahead-steady-write) and the store worker's copy piece by piece;
   - the store worker reads a message only when its turn comes, and lets go of its copy of the career.
   With V6_FIXTURES=<dir> (.json player saves, v8 .v8 dumps) the big careers go through it too. */
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { deserialize } from 'node:v8';
import { serializeSaveBlock } from '../services/savePayloadBlocks';

let pass = 0, fail = 0;
const check = (name: string, ok: boolean, facts?: unknown) => {
    if (ok) pass++; else fail++;
    console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${facts === undefined ? '' : ' ' + JSON.stringify(facts).slice(0, 400)}`);
};

/* ---------------- an in-memory IndexedDB, with faults to order */
interface Faults {
    /** Changes what a get answers (a damaged record); null leaves it. */
    onGet?: (key: string, value: unknown) => unknown;
    /** Aborts the transaction that puts this key. */
    failPut?: (key: string) => boolean;
    /** Called with each put, before it is kept. */
    onPut?: (key: string, value: unknown) => void;
}
const clone = (value: unknown): unknown => (value instanceof ArrayBuffer ? value.slice(0) : structuredClone(value));
const makeDb = (faults: Faults = {}) => {
    const data = new Map<string, unknown>();
    const db = {
        data, faults,
        close() { /* nothing */ },
        transaction(_store: string, mode = 'readonly') {
            const tx: any = { oncomplete: null, onabort: null, onerror: null, error: null };
            const puts = new Map<string, unknown>(); const deletes = new Set<string>();
            const queue: Array<() => void> = [];
            let ended = false;
            const pump = () => {
                if (ended) return;
                const next = queue.shift();
                if (next) { next(); setImmediate(pump); return; }
                ended = true;
                for (const key of deletes) data.delete(key);
                for (const [key, value] of puts) data.set(key, value);
                tx.oncomplete?.();
            };
            setImmediate(pump);
            const fail = (error: unknown) => { if (ended) return; ended = true; tx.error = error; tx.onabort?.(); };
            tx.abort = () => fail(null);
            const request = (run: () => unknown) => {
                const r: any = { result: undefined, onsuccess: null, onerror: null };
                queue.push(() => { try { r.result = run(); } catch (error) { fail(error); return; } r.onsuccess?.(); });
                return r;
            };
            const read = (key: string) => (puts.has(key) ? puts.get(key) : deletes.has(key) ? undefined : data.get(key));
            const keys = () => [...new Set([...data.keys(), ...puts.keys()])].filter(key => !deletes.has(key)).sort();
            tx.objectStore = () => ({
                put: (value: unknown, key: string) => { const kept = clone(value); return request(() => { if (faults.failPut?.(key)) throw new Error('the device stopped the write'); faults.onPut?.(key, kept); deletes.delete(key); puts.set(key, kept); return key; }); },
                get: (key: string) => request(() => { const value = read(key); const answered = faults.onGet ? faults.onGet(key, value) : value; return answered === undefined ? undefined : clone(answered); }),
                delete: (key: string) => request(() => { puts.delete(key); deletes.add(key); }),
                count: (key: string) => request(() => (read(key) === undefined ? 0 : 1)),
                getAllKeys: (range: { a: string; b: string }) => request(() => keys().filter(key => key >= range.a && key <= range.b)),
                getAll: (range: { a: string; b: string }) => request(() => keys().filter(key => key >= range.a && key <= range.b).map(key => clone(read(key)))),
            });
            void mode;
            return tx;
        },
    };
    return db as unknown as IDBDatabase & { data: Map<string, unknown>; faults: Faults };
};
(globalThis as any).IDBKeyRange = { bound: (a: string, b: string) => ({ a, b }) };

/* ---------------- careers */
const MB = 1048576;
const bigText = (seed: string, n: number) => Array.from({ length: n }, (_, i) => `${seed} ${i % 41} row ${i % 997}`).join('|');
const synthetic = (seed: number, sharing = true, salt = ''): Record<string, unknown> => {
    const row = (i: number) => ({ id: `t${i}`, name: `Title ${i % 60}`, countryId: `c${i % 12}`, views: i * 1.25 + seed, share: { a: i / 3, b: -0, c: NaN, w: [i, i + 1, undefined] }, revenue: { gross: i * 1000.5, net: -i, notes: bigText(`r${salt}`, 4) } });
    const rows = Array.from({ length: 2400 }, (_, i) => row(i));
    const countries: Record<string, unknown> = {};
    for (let c = 0; c < 12; c++) countries[`c${c}`] = { titlePerformance: rows.filter(r => r.countryId === `c${c}`), taxes: { rate: c / 7, until: new Date(1700000000000 + c) } };
    const platforms = { PLAYER: { titlePerformance: [{ countryPerformance: sharing ? rows.slice(0, 1500) : rows.slice(0, 1500).map(r => structuredClone(r)) }] } };
    return {
        id: 'player', name: 'A', age: 20 + seed, currentWeek: 3, money: 10n, empty: undefined, holes: [1, , 3],
        world: { worldStreamingViewing: { countries, platforms, householdBudgets: Array.from({ length: 900 }, (_, i) => ({ i, v: bigText(`b${salt}`, 3) })) }, cinemaMarket: { market: { titles: Array.from({ length: 12 }, (_, i) => ({ i, t: bigText(`t${salt}`, 300) })) }, weeks: Array.from({ length: 60 }, (_, i) => ({ i, v: bigText(`w${salt}`, 90) })) } },
        pastProjects: Array.from({ length: 40 }, (_, i) => ({ i, n: `P${i}`, note: bigText(`p${salt}`, 40) })), flags: { extraNPCs: Array.from({ length: 250 }, (_, i) => ({ id: i, g: bigText(`n${salt}`, 5) })) },
        odd: { '__proto__x': 1, 1: 'one', 2: 'two', text: '\u0000starts with a zero' },
    };
};
/* Two careers are the same when the tagged text (values, key order, holes, special numbers) is the same, and what is shared is
   shared in the same places (a later object that is the first one's own is written as one). */
const sharedShape = (career: any): string => {
    const seen = new Map<object, number>(); const out: string[] = [];
    const walk = (value: any, path: string) => {
        if (!value || typeof value !== 'object') return;
        const known = seen.get(value);
        if (known !== undefined) { out.push(`${path}=${known}`); return; }
        seen.set(value, seen.size);
        if (value instanceof Date) return;
        for (const key of Object.keys(value)) walk(value[key], `${path}.${key}`);
    };
    walk(career, '');
    return out.join('\n');
};
const same = (a: any, b: any) => serializeSaveBlock(a) === serializeSaveBlock(b);
const load = async (engine: typeof import('../services/saveV6/engine'), db: any, slot = 'actorEmpireSave_1') => {
    const state = await engine.readV6HeadState(db, slot);
    return state.live ? (await engine.loadV6Head(db, state.live)).stored : null;
};

const inputOf = (career: unknown, extra: Record<string, unknown> = {}) => ({
    slotKey: 'actorEmpireSave_1', stored: career, manifest: { digest: 'd' } as any, needsRecoveryCheckpoint: false,
    careerId: 'c', careerName: 'n', age: 1, week: 2, appVersion: 't', ...extra,
});

const main = async () => {
    const engine = await import('../services/saveV6/engine');
    const names = ['compressed', 'plain'] as const;

    /* 0: the checksum over pieces is the checksum of the whole */
    {
        let bad = 0;
        for (let n = 0; n < 120; n++) {
            const bytes = new Uint8Array(Math.floor(Math.random() * 70000) + (n % 9)); for (let i = 0; i < bytes.length; i++) bytes[i] = (i * 31 + n * 7 + (Math.random() * 256)) & 255;
            const hash = new engine.Hash64(bytes.length); let at = 0;
            while (at < bytes.length) { const size = Math.min(bytes.length - at, 1 + Math.floor(Math.random() * (n % 3 ? 5000 : 9))); hash.push(n % 2 ? bytes.slice(at, at + size) : bytes.subarray(at, at + size)); at += size; }
            if (hash.hex() !== engine.hash64Hex(bytes)) bad++;
        }
        check('0 the checksum of bytes that come in pieces is the checksum of the whole', bad === 0, { bad });
    }

    /* A: round trips, own copy and not, compressed and plain */
    for (const form of names) for (const ownCopy of [true, false]) {
        const original = synthetic(1);
        const shape = sharedShape(original), text = serializeSaveBlock(original);
        const db = makeDb();
        const result = await engine.commitV6(db, { ...inputOf(structuredClone(original), { ownCopy, batchBytes: 300 * 1024, compress: form === 'compressed' }) } as any);
        const back = await load(engine, db);
        check(`A ${form}, ${ownCopy ? 'own copy' : "another's career"}: the open gives back the same career`, same(back, original) && serializeSaveBlock(original) === text);
        check(`A ${form}, ${ownCopy ? 'own copy' : "another's career"}: what it shares is shared again`, sharedShape(back) === shape);
        check(`A ${form}: ${form === 'compressed' ? 'it is stored several times smaller' : 'it is stored as it is'}`, form === 'compressed' ? result.storedBytes * 4 < result.writtenBytes : result.storedBytes === result.writtenBytes, { written: Math.round(result.writtenBytes / 1024), stored: Math.round(result.storedBytes / 1024) });
        check(`A ${form}: the mark is gone and every record is named once`, ![...db.data.keys()].some(key => key.includes(':pending:')) && result.written === [...db.data.keys()].filter(key => key.includes(':r:')).length);
    }

    /* B: only what changed is written, in both directions between the two forms */
    for (const [first, second] of [['compressed', 'compressed'], ['plain', 'compressed'], ['compressed', 'plain']] as const) {
        const db = makeDb();
        await engine.commitV6(db, inputOf(synthetic(2), { ownCopy: true, compress: first === 'compressed' }) as any);
        const again = await engine.commitV6(db, inputOf(synthetic(2), { ownCopy: true, compress: second === 'compressed' }) as any);
        check(`B ${first} then ${second}: the same career is not written again`, again.written === 0, { written: again.written, reused: again.reused });
        const changed = synthetic(2) as any; changed.pastProjects[3].note = 'changed';
        const third = await engine.commitV6(db, inputOf(changed, { ownCopy: true, compress: second === 'compressed' }) as any);
        check(`B ${first} then ${second}: one change writes a few records, not all`, third.written >= 1 && third.written < third.reused, { written: third.written, reused: third.reused });
        check(`B ${first} then ${second}: the mixed save opens as the changed career`, same(await load(engine, db), changed));
        const before = [...db.data.keys()].filter(key => key.includes(':r:')).length;
        const removed = await engine.collectV6Garbage(db, 'actorEmpireSave_1');
        check(`B ${first} then ${second}: cleaning up keeps the live save whole`, same(await load(engine, db), changed), { before, removed });
    }

    /* C: damaged records are refused at the open (compressed and plain) */
    for (const form of names) {
        const career = synthetic(3);
        for (const [what, spoil] of [
            ['a changed byte', (b: Uint8Array) => { b[Math.floor(b.length / 2)] ^= 0x5a; return b; }],
            ['a cut record', (b: Uint8Array) => b.slice(0, b.length - 7)],
            ['a zeroed record', (b: Uint8Array) => { b.fill(0); return b; }],
        ] as Array<[string, (b: Uint8Array) => Uint8Array]>) {
            const db = makeDb();
            await engine.commitV6(db, inputOf(structuredClone(career), { ownCopy: true, compress: form === 'compressed' }) as any);
            const key = [...db.data.keys()].filter(k => k.includes(':r:'))[3];
            const spoiled = spoil(new Uint8Array((db.data.get(key) as ArrayBuffer).slice(0)));
            db.data.set(key, spoiled.buffer.slice(0, spoiled.byteLength));
            let error: any = null;
            try { await load(engine, db); } catch (e) { error = e; }
            check(`C ${form}: ${what} is refused at the open`, error?.name === 'V6StorageError', { message: error?.message });
        }
        const db = makeDb();
        await engine.commitV6(db, inputOf(structuredClone(career), { ownCopy: true, compress: form === 'compressed' }) as any);
        db.data.delete([...db.data.keys()].filter(k => k.includes(':r:'))[5]);
        let error: any = null;
        try { await load(engine, db); } catch (e) { error = e; }
        check(`C ${form}: a missing record is refused at the open`, error?.name === 'V6StorageError', { message: error?.message });
    }

    /* D: storage that does not give back what was written, and a compressor that does not either */
    for (const form of names) {
        const career = synthetic(4); const db = makeDb();
        await engine.commitV6(db, inputOf(synthetic(5), { ownCopy: true, compress: form === 'compressed' }) as any);
        const before = await load(engine, db);
        db.faults.onGet = (key, value) => (key.includes(':r:') && value instanceof ArrayBuffer ? (() => { const b = new Uint8Array(value.slice(0)); b[b.length >> 1] ^= 0x11; return b.buffer; })() : value);
        let error: any = null;
        try { await engine.commitV6(db, inputOf(structuredClone(career), { ownCopy: true, compress: form === 'compressed' }) as any); } catch (e) { error = e; }
        db.faults.onGet = undefined;
        check(`D ${form}: storage that does not read back right: the save fails, the live save stays as it was, no mark is left`, error?.name === 'V6StorageError' && same(await load(engine, db), before) && ![...db.data.keys()].some(key => key.includes(':pending:')), { message: error?.message });
        const later = await engine.commitV6(db, inputOf(structuredClone(career), { ownCopy: true, compress: form === 'compressed' }) as any);
        check(`D ${form}: the next save works`, later.written > 0 && same(await load(engine, db), career));
    }
    {
        const keep = { c: (globalThis as any).CompressionStream, d: (globalThis as any).DecompressionStream };
        const career = synthetic(4);
        for (const [what, broken] of [
            ['gives back something else', class { readable: any; writable: any; constructor() { const t = new TransformStream({ transform(chunk: Uint8Array, controller) { controller.enqueue(chunk.slice(0, Math.max(1, chunk.length >> 2))); } }); this.readable = t.readable; this.writable = t.writable; } }],
            ['throws', class { constructor() { throw new Error('no compressor'); } }],
        ] as Array<[string, any]>) {
            (globalThis as any).CompressionStream = broken;
            const db = makeDb(); let error: any = null; let result: any = null;
            try { result = await engine.commitV6(db, inputOf(structuredClone(career), { ownCopy: true }) as any); } catch (e) { error = e; }
            (globalThis as any).CompressionStream = keep.c;
            check(`D a compressor that ${what}: the save is stored plain and opens`, !error && result.storedBytes === result.writtenBytes && same(await load(engine, db), career), { error: error?.message });
        }
        /* a compressor that breaks after the first record: the first is checked, the rest is stored as it comes; a wrong one is refused at the open, never read as a career */
        let calls = 0; const Real = keep.c;
        (globalThis as any).CompressionStream = class { readable: any; writable: any; constructor(f: any) { const t = calls++ === 0 || calls < 4 ? new Real(f) : new TransformStream({ transform(chunk: Uint8Array, controller) { controller.enqueue(chunk.slice(0, 3)); } }); this.readable = (t as any).readable; this.writable = (t as any).writable; } };
        const db = makeDb(); let committed = true; try { await engine.commitV6(db, inputOf(structuredClone(career), { ownCopy: true }) as any); } catch { committed = false; }
        (globalThis as any).CompressionStream = keep.c;
        let error: any = null; let opened: any = null;
        try { opened = await load(engine, db); } catch (e) { error = e; }
        check('D a compressor that breaks half way is never read as a career: the save fails, or the open refuses it', !committed || error?.name === 'V6StorageError' || same(opened, career), { committed, message: error?.message });
        void keep.d;
    }

    /* E: a write that stops half way */
    for (const form of names) {
        const old = synthetic(6), next = synthetic(7, true, 'x') as any; next.name = 'B';
        const db = makeDb();
        await engine.commitV6(db, inputOf(structuredClone(old), { ownCopy: true, compress: form === 'compressed', batchBytes: 300 * 1024 }) as any);
        let puts = 0;
        db.faults.failPut = key => key.includes(':r:') && ++puts > 5;
        let error: any = null;
        try { await engine.commitV6(db, inputOf(structuredClone(next), { ownCopy: true, compress: form === 'compressed', batchBytes: 300 * 1024 }) as any); } catch (e) { error = e; }
        db.faults.failPut = undefined;
        check(`E ${form}: a write that stops half way leaves the live save as it was and clears its mark`, !!error && same(await load(engine, db), old) && ![...db.data.keys()].some(key => key.includes(':pending:')), { puts, message: error?.message });
        const later = await engine.commitV6(db, inputOf(structuredClone(next), { ownCopy: true, compress: form === 'compressed' }) as any);
        check(`E ${form}: the next save works, and the leftovers of the failed one are cleaned up`, same(await load(engine, db), next) && later.written > 0 && (await engine.collectV6Garbage(db, 'actorEmpireSave_1')) >= (form === 'plain' ? 1 : 0) && same(await load(engine, db), next));
    }

    /* F: a device without compression */
    {
        const keep = { c: (globalThis as any).CompressionStream, d: (globalThis as any).DecompressionStream };
        (globalThis as any).CompressionStream = undefined; (globalThis as any).DecompressionStream = undefined;
        const career = synthetic(8); const db = makeDb();
        const result = await engine.commitV6(db, inputOf(structuredClone(career), { ownCopy: true, compress: true }) as any);
        check('F a device without compression stores plain records and opens them', same(await load(engine, db), career) && result.storedBytes === result.writtenBytes, { stored: result.storedBytes === result.writtenBytes });
        (globalThis as any).CompressionStream = keep.c; (globalThis as any).DecompressionStream = keep.d;
        const readable = synthetic(9); const db2 = makeDb();
        await engine.commitV6(db2, inputOf(structuredClone(readable), { ownCopy: true }) as any);
        (globalThis as any).DecompressionStream = undefined;
        let error: any = null; try { await load(engine, db2); } catch (e) { error = e; }
        (globalThis as any).DecompressionStream = keep.d;
        check('F a compressed save cannot be read without the inflater, and says so', error?.name === 'V6StorageError', { message: error?.message });
        check('F with it back, the same save opens', same(await load(engine, db2), readable));
    }

    /* G: Week Ahead's career is turned into text in one go; the store worker's copy is let go part by part */
    {
        const career: any = synthetic(10); const db = makeDb(); const text = serializeSaveBlock(career);
        let mutated = false;
        db.faults.onPut = key => { if (!mutated && key.includes(':pending:')) { mutated = true; career.pastProjects[0].note = 'changed while it is written'; career.world.cinemaMarket.weeks[5].v = 'changed'; } };
        await engine.commitV6(db, inputOf(career, { ownCopy: false, batchBytes: 300 * 1024 }) as any);
        check("G a career another thread may still change is saved as it was when the save began", mutated && serializeSaveBlock(await load(engine, db)) === text);
        const own: any = synthetic(11); const dbOwn = makeDb(); const inputOwn: any = inputOf(own, { ownCopy: true, batchBytes: 300 * 1024 });
        await engine.commitV6(dbOwn, inputOwn);
        check('G the commit lets go of the career it was given', inputOwn.stored === null);
        /* Week Ahead's writer: piece by piece, so a change made while it is written shows (its worker makes none, see there) */
        const { createDirectV6Writer } = await import('../services/saveV6/routedStore');
        for (const ownCopy of [true, false]) {
            const prepared: any = synthetic(12); const noise = new Uint8Array(6 * MB); for (let i = 0; i < noise.length; i++) noise[i] = (Math.random() * 256) | 0;
            prepared.world.noise = Buffer.from(noise).toString('base64'); // more than one batch even when compressed
            const was = serializeSaveBlock(prepared);
            const dbWa = makeDb(); let changed = false;
            const open = async () => ({ __proto__: dbWa, transaction: (dbWa as any).transaction, close() { /* kept */ } } as any);
            dbWa.faults.onPut = key => { if (!changed && key.includes(':pending:')) { changed = true; prepared.pastProjects[0].note = 'changed while it is written'; } };
            const writer = createDirectV6Writer(open, ownCopy ? { ownCopy: true } : {});
            const done = await writer.commit({ slotKey: 'actorEmpireSave_1', player: prepared, manifest: { digest: 'wa' } as any, needsRecoveryCheckpoint: false }, 'durable');
            const back: any = await load(engine, dbWa);
            check(`G ${ownCopy ? "Week Ahead's writer makes its text as it goes" : 'the direct writer elsewhere makes its text in one go'}`,
                changed && done.digest === 'wa' && (ownCopy ? back.pastProjects[0].note === 'changed while it is written' : serializeSaveBlock(back) === was), { changed });
        }
    }

    /* G2: the clean-up and a commit in another thread: a head that lands while the clean-up runs keeps its records */
    {
        const db = makeDb();
        await engine.commitV6(db, inputOf(synthetic(13), { ownCopy: true }) as any);
        await engine.commitV6(db, inputOf(synthetic(14), { ownCopy: true }) as any);
        /* the other thread's commit, up to its flip: made on a copy of the storage, its head held back */
        const other = makeDb(); for (const [key, value] of db.data) other.data.set(key, clone(value));
        const third = await engine.commitV6(other, inputOf(synthetic(15), { ownCopy: true }) as any);
        const mark = `v6:actorEmpireSave_1:pending:${third.head.writeId}`;
        for (const ref of third.head.records) db.data.set(ref.key, clone(other.data.get(ref.key)));
        db.data.set(mark, { at: Date.now() });
        const real = (db as any).transaction.bind(db); let calls = 0;
        (db as any).transaction = (...args: unknown[]) => {
            if (++calls === 2) { for (const letter of ['A', 'B'] as const) db.data.set(engine.v6HeadKey('actorEmpireSave_1', letter), clone(other.data.get(engine.v6HeadKey('actorEmpireSave_1', letter)))); db.data.delete(mark); }
            return real(...args);
        };
        db.data.set('v6:actorEmpireSave_1:r:old.1:0', new ArrayBuffer(8)); // something to clean, so there is a second transaction
        await engine.collectV6Garbage(db, 'actorEmpireSave_1');
        (db as any).transaction = real;
        const missing = third.head.records.filter(ref => !db.data.has(ref.key)).length;
        check('G a commit that lands while old records are cleaned up keeps its records', calls >= 2 && missing === 0 && !db.data.has('v6:actorEmpireSave_1:r:old.1:0'), { missing, calls });
        let opens = false; try { opens = same(await load(engine, db), synthetic(15)); } catch { /* it does not open */ }
        check('G and that commit opens', opens);
    }

    /* G3: a week written ahead goes live on the commit it was staged on, or on the one the session knows as live now */
    {
        const db = makeDb(); const slot = 'actorEmpireSave_1';
        const first = await engine.commitV6(db, inputOf(synthetic(16), { ownCopy: true, manifest: { digest: 'd1' } as any }) as any);
        const refused = async (onLive: { writeId: string; digest?: string } | null) => { try { await engine.promoteStagedV6(db, slot, staged.head.writeId, onLive); return false; } catch (error: any) { return error?.name === 'V6ConflictError'; } };
        let staged = await engine.commitV6(db, inputOf(synthetic(17), { ownCopy: true, manifest: { digest: 'd2' } as any, stageOnBasis: first.head.writeId }) as any);
        const second = await engine.commitV6(db, inputOf(synthetic(18), { ownCopy: true, manifest: { digest: 'd3' } as any }) as any); // the session's own autosave
        check('G a week written ahead on an older copy is refused when no live copy is given', await refused(null));
        check('G ... or a live copy that is not the live one (an older one, another one, another digest)', (await refused({ writeId: first.head.writeId })) && (await refused({ writeId: 'other' })) && (await refused({ writeId: second.head.writeId, digest: 'd9' })));
        check('G a refused week leaves the live copy as it was, and stays written ahead', same(await load(engine, db), synthetic(18)) && (await engine.readV6HeadState(db, slot)).staged?.writeId === staged.head.writeId);
        const live = await engine.promoteStagedV6(db, slot, staged.head.writeId, { writeId: second.head.writeId, digest: 'd3' });
        const state = await engine.readV6HeadState(db, slot);
        check('G on the live copy the session knows, it goes live whole, the autosave being the copy before it', same(await load(engine, db), synthetic(17)) && live.basisWriteId === second.head.writeId && state.previous?.writeId === second.head.writeId && state.staged === null && live.commitSeq > second.head.commitSeq);
        await engine.collectV6Garbage(db, slot);
        check('G and the clean-up after it keeps both copies whole', same(await load(engine, db), synthetic(17)) && state.previous!.records.every(ref => db.data.has(ref.key)));
        staged = await engine.commitV6(db, inputOf(synthetic(19), { ownCopy: true, manifest: { digest: 'd4' } as any, stageOnBasis: live.writeId }) as any);
        await engine.promoteStagedV6(db, slot, staged.head.writeId);
        check('G with nothing saved since, it goes live as before', same(await load(engine, db), synthetic(19)));
    }

    /* H: the store worker: one message at a time, read when its turn comes */
    {
        const db = makeDb(); const posted: any[] = []; const reads: string[] = [];
        (globalThis as any).self = { postMessage: (m: any) => { posted.push(m); if (m.kind === 'reply') reads.push(`reply${m.id}`); }, onmessage: null };
        let opens = 0;
        (globalThis as any).indexedDB = { open: () => { opens++; const request: any = { onsuccess: null, onerror: null, onupgradeneeded: null, result: db, error: null }; setImmediate(() => { if (opens < 2) { request.error = Object.assign(new Error('Connection to Indexed Database server lost'), { name: 'UnknownError' }); request.onerror?.(); } else request.onsuccess?.(); }); return request; } };
        await import('../services/saveV6/storeWorkerMain');
        const send = (message: any, label: string) => (globalThis as any).self.onmessage({ get data() { reads.push(label); return message; } });
        const careers = [synthetic(20), synthetic(21)] as any[]; careers[1].name = 'second';
        const base = (id: number, captureId: number, digest: string) => ({ kind: 'commit', id, slotKey: 'actorEmpireSave_3', writeId: `w${id}`, captureId, manifest: { digest }, needsRecoveryCheckpoint: false, careerId: 'c', careerName: 'n', age: 1, week: id, appVersion: 't', writers: { cinemaReceiptV2: false, faceTable: false, cinemaCellPacking: false, saveV6: true, saveV6Exit: false } });
        send({ kind: 'capture', captureId: 1, slotKey: 'actorEmpireSave_3', player: structuredClone(careers[0]), digest: 'd1' }, 'capture1');
        send(base(1, 1, 'd1'), 'commit1');
        send({ kind: 'capture', captureId: 2, slotKey: 'actorEmpireSave_3', player: structuredClone(careers[1]), digest: 'd2' }, 'capture2');
        send(base(2, 2, 'd2'), 'commit2');
        const until = async (n: number) => { const t = Date.now(); while (posted.filter(m => m.kind === 'reply').length < n && Date.now() - t < 20000) await new Promise(r => setTimeout(r, 10)); };
        await until(1);
        await until(2);
        const replies = posted.filter(m => m.kind === 'reply');
        check('H the second save is read only after the first one is done', reads.indexOf('capture2') > reads.indexOf('reply1') && reads.indexOf('commit2') > reads.indexOf('capture2'), reads);
        check('H both saves are written, in the order they came', replies.length === 2 && replies.every(r => r.ok) && replies[0].id === 1 && replies[1].id === 2, replies.map(r => ({ id: r.id, ok: r.ok, error: r.error })));
        check('H the second save is the live one, and is the second career', same(await load(engine, db, 'actorEmpireSave_3'), careers[1]));
        check('H the storage opened on the second try', opens >= 2, { opens });
        send(base(3, 99, 'd9'), 'commit3'); await until(3);
        check('H a commit whose career is gone is refused, and says so', posted.some(m => m.id === 3 && m.ok === false && m.error.name === 'V6CaptureError'));
        /* the client stops a worker that says it has nothing left to do: never before the clean-up of the last commit */
        {
            const from = posted.length; const old = `v6:actorEmpireSave_3:r:old.1:0`; db.data.set(old, new ArrayBuffer(8));
            const said: Array<{ kind: string; swept: boolean }> = []; const plain = (globalThis as any).self.postMessage;
            (globalThis as any).self.postMessage = (m: any) => { said.push({ kind: m.kind, swept: !db.data.has(old) }); plain(m); };
            send({ kind: 'capture', captureId: 4, slotKey: 'actorEmpireSave_3', player: structuredClone(careers[0]), digest: 'd4' }, 'capture4');
            send(base(4, 4, 'd4'), 'commit4');
            const t = Date.now();
            while (Date.now() - t < 20000 && said.at(-1)?.kind !== 'idle') await new Promise(r => setTimeout(r, 2));
            (globalThis as any).self.postMessage = plain;
            check('H the worker says it is idle once, after its reply and the clean-up', posted.length > from && said.map(m => m.kind).join() === 'reply,idle' && said[1].swept, said);
        }
    }

    /* I: real careers */
    const dir = process.env.V6_FIXTURES;
    if (dir && existsSync(dir)) for (const file of readdirSync(dir).filter(name => /\.(json|v8)$/.test(name))) {
        const read = () => (file.endsWith('.v8') ? deserialize(readFileSync(join(dir, file))) : JSON.parse(readFileSync(join(dir, file), 'utf8')));
        const career = read();
        const text = serializeSaveBlock(career), shape = sharedShape(career);
        const db = makeDb();
        const t = performance.now();
        const result = await engine.commitV6(db, inputOf(read(), { ownCopy: true }) as any);
        const commitMs = Math.round(performance.now() - t);
        const back = await load(engine, db);
        check(`I ${file}: saved and opened exactly, its sharing kept`, serializeSaveBlock(back) === text && sharedShape(back) === shape, { textMB: Math.round(result.writtenBytes / MB), storedMB: Math.round(result.storedBytes / MB * 10) / 10, records: result.written, commitMs });
    }

    console.log(`V6-ENGINE: ${pass} pass, ${fail} fail`);
    process.exit(fail ? 1 : 0);
};
void main().catch(error => { console.log('FAIL the engine audit stopped', error); process.exit(1); });
