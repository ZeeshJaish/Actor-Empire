/* 25 Nov 2026 (v6 memory): Week Ahead's worker writes its prepared week piece by piece (services/saveV6/engine.ts ownCopy),
   so the career it writes must stay as it is until the write has settled. The worker's own code runs here (the real game
   week, the real save code) against a small, slow in-memory IndexedDB, and is asked, on purpose and against the protocol,
   to go on from a taken week while that week is still being written:
   - a week written ahead (settle) and taken, with 'continue' posted at once: what goes live is the taken week exactly, and
     the next week starts only after 'written';
   - a week taken before it was written ahead (its live write), with 'continue' posted at once: the same;
   - a newer career sent while a week is being written ahead: that week never goes live, and the newer one is prepared;
   - the records of older weeks go when a week goes live (a connection that was closed refuses to work, as a real one does);
   - an autosave of the career on screen that lands after the week was sent to the worker, or after it was written ahead (a
     popup was answered), does not spoil it: it goes live on top of that autosave, with nothing written again at the tap;
   - a save the session does not know of (another copy of the game) still stops it: nothing of it goes live. */
import { INITIAL_PLAYER, type Player } from '../types';
import { migratePlayerSave } from '../services/saveMigration';
import { serializeSaveBlock } from '../services/savePayloadBlocks';

let pass = 0, fail = 0;
const check = (name: string, ok: boolean, facts?: unknown) => {
    if (ok) pass++; else fail++;
    console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${facts === undefined ? '' : ' ' + JSON.stringify(facts).slice(0, 400)}`);
};
const sleep = (ms: number) => new Promise<void>(resolve => setTimeout(resolve, ms));

/* ---------------- a slow in-memory IndexedDB */
const data = new Map<string, unknown>();
let putDelayMs = 0; let onPut: ((key: string) => void) | null = null;
const copy = (value: unknown): unknown => (value instanceof ArrayBuffer ? value.slice(0) : structuredClone(value));
const makeDb = () => { let closed = false; const db: any = {
    close() { closed = true; }, objectStoreNames: { contains: () => true }, onversionchange: null, onclose: null,
    transaction(_store: string) {
        if (closed) throw Object.assign(new Error('The database connection is closing.'), { name: 'InvalidStateError' });
        const tx: any = { oncomplete: null, onabort: null, onerror: null, error: null };
        const listeners: Record<string, Array<() => void>> = {};
        const emit = (type: string) => { (tx as any)[`on${type}`]?.({ target: tx }); for (const f of listeners[type] ?? []) f(); };
        tx.addEventListener = (type: string, f: () => void) => { (listeners[type] ??= []).push(f); };
        tx.removeEventListener = () => undefined;
        const puts = new Map<string, unknown>(); const deletes = new Set<string>(); const queue: Array<{ slow: boolean; run: () => void }> = [];
        let ended = false;
        const pump = () => {
            if (ended) return;
            const next = queue.shift();
            if (next) { const go = () => { next.run(); setImmediate(pump); }; if (next.slow && putDelayMs) setTimeout(go, putDelayMs); else go(); return; }
            ended = true;
            for (const key of deletes) data.delete(key);
            for (const [key, value] of puts) data.set(key, value);
            emit('complete');
        };
        setImmediate(pump);
        tx.abort = () => { if (!ended) { ended = true; emit('abort'); } };
        tx.commit = () => undefined;
        const request = (run: () => unknown, slow = false) => {
            const r: any = { result: undefined, error: null, onsuccess: null, onerror: null, readyState: 'pending' };
            const rl: Record<string, Array<() => void>> = {};
            r.addEventListener = (type: string, f: () => void) => { (rl[type] ??= []).push(f); };
            queue.push({ slow, run: () => { r.result = run(); r.readyState = 'done'; r.onsuccess?.({ target: r }); for (const f of rl.success ?? []) f(); } });
            return r;
        };
        const read = (key: string) => (puts.has(key) ? puts.get(key) : deletes.has(key) ? undefined : data.get(key));
        const keys = () => [...new Set([...data.keys(), ...puts.keys()])].filter(key => !deletes.has(key)).sort();
        tx.objectStore = () => ({
            put: (value: unknown, key: string) => { const kept = copy(value); return request(() => { onPut?.(key); deletes.delete(key); puts.set(key, kept); return key; }, true); },
            get: (key: string) => request(() => { const v = read(key); return v === undefined ? undefined : copy(v); }),
            delete: (key: string) => request(() => { puts.delete(key); deletes.add(key); }),
            count: (key: string) => request(() => (read(key) === undefined ? 0 : 1)),
            getKey: (key: string) => request(() => (read(key) === undefined ? undefined : key)),
            getAllKeys: (range?: { a: string; b: string }) => request(() => keys().filter(key => !range || (key >= range.a && key <= range.b))),
            getAll: (range?: { a: string; b: string }) => request(() => keys().filter(key => !range || (key >= range.a && key <= range.b)).map(key => copy(read(key)))),
        });
        tx.db = db;
        return tx;
    },
}; return db; };
const db: any = makeDb();
(globalThis as any).IDBKeyRange = { bound: (a: string, b: string) => ({ a, b }) };
(globalThis as any).indexedDB = {
    open: () => { const r: any = { onsuccess: null, onerror: null, onupgradeneeded: null, onblocked: null, result: makeDb(), error: null }; const rl: Record<string, Array<() => void>> = {}; r.addEventListener = (t: string, f: () => void) => { (rl[t] ??= []).push(f); }; setImmediate(() => { r.onsuccess?.({ target: r }); for (const f of rl.success ?? []) f(); }); return r; },
};

const main = async () => {
    const storage = await import('../services/storage');
    const engine = await import('../services/saveV6/engine');
    const { prepareVerifiedPlayerForPersistence } = await import('../services/savePreparation');
    const { setSaveWriterConfig, getSaveWriterConfig } = await import('../services/saveWriterConfig');
    const { NPC_DATABASE } = await import('../services/npcLogic');
    setSaveWriterConfig({ ...getSaveWriterConfig(), saveV6: true } as any);
    const KEY = 'actorEmpireSave_1';

    const career = migratePlayerSave({ ...structuredClone(INITIAL_PLAYER), id: 'steady-write', name: 'Steady Write', age: 21, currentWeek: 5 } as Player);
    const prepared = prepareVerifiedPlayerForPersistence(career, 'PROCESS_WEEK', { currentIsUnverified: false, sourceByteEstimate: undefined } as any);
    await storage.saveVerifiedGameData(KEY, prepared.player, prepared.manifest, { retainPrevious: true });
    const liveText = async () => { const state = await engine.readV6HeadState(db, KEY); return state.live ? serializeSaveBlock((await engine.loadV6Head(db, state.live)).stored) : null; };
    check('the slot starts as a v6 save', (await liveText()) !== null && storage.getVerifiedLiveSave(KEY) !== null);

    /* 0: the main thread's side: the worker is told to write on the live copy of the moment the week is settled */
    {
        const { createWeekAheadClient } = await import('../services/weekAhead/weekAheadClient');
        const sent: any[] = []; const worker: any = { onmessage: null, postMessage: (m: unknown) => { sent.push(structuredClone(m)); }, terminate() { /* nothing */ } };
        let target: any = { key: KEY, live: { digest: 'd1', token: 'v6:w1' } };
        const client = createWeekAheadClient(() => worker, () => undefined, () => target, { quietMs: 1, settleAfterMs: 1, homeOnly: false });
        client.noteCareer(career);
        worker.onmessage({ data: { kind: 'ready', npcs: 0, loadMisses: 0 } });
        for (let i = 0; i < 100 && !sent.some(m => m.kind === 'speculate'); i++) await sleep(5);
        target = { key: KEY, live: { digest: 'd2', token: 'v6:w2' } }; // an autosave landed while the week is being prepared
        worker.onmessage({ data: { kind: 'done', id: 1, ms: 1, timings: {} } });
        for (let i = 0; i < 100 && !sent.some(m => m.kind === 'settle'); i++) await sleep(5);
        const settle = sent.find(m => m.kind === 'settle');
        check('0 the prepared week is written ahead on the live copy of the moment it is settled', settle?.stage?.live?.token === 'v6:w2' && settle?.stage?.key === KEY, settle);
        target = null;
        client.committed({ ...career, currentWeek: 6 } as Player);
        worker.onmessage({ data: { kind: 'done', id: 2, ms: 1, timings: {} } });
        for (let i = 0; i < 100 && sent.filter(m => m.kind === 'settle').length < 2; i++) await sleep(5);
        const second = sent.filter(m => m.kind === 'settle')[1];
        check('0 with no live copy known then, it is told not to write ahead', !!second && second.stage === null, second);
        client.dispose();
    }

    /* ---------------- the worker, in this process */
    const posted: any[] = [];
    const scope: any = { onmessage: null, postMessage: (m: unknown) => { posted.push(structuredClone(m)); const message = m as any; if (message.kind === 'need-portraits') setImmediate(() => scope.onmessage({ data: { kind: 'portraits', requestId: message.requestId, drawn: Object.fromEntries(message.requests.map((r: any) => [r.cacheKey, `data:image/png;base64,${r.cacheKey}`])) } })); } };
    (globalThis as any).self = scope;
    const { startWeekAheadWorker } = await import('../services/weekAhead/weekAheadWorkerMain');
    startWeekAheadWorker({ kind: 'init', portraits: [], npcs: structuredClone(NPC_DATABASE) as unknown[], writers: { ...getSaveWriterConfig() } } as any, new Map(), 0);
    const send = (message: any) => scope.onmessage({ data: structuredClone(message) });
    const until = async (what: string, test: () => boolean, ms = 120_000) => { const t = Date.now(); while (!test()) { if (Date.now() - t > ms) { check(`${what} (timed out)`, false, posted.map(m => [m.kind, m.id, m.message, m.reason]).slice(-12)); return false; } await sleep(5); } return true; };
    const at = (kind: string, id: number) => posted.findIndex(m => m.kind === kind && m.id === id);
    const of = (kind: string, id: number) => posted.find(m => m.kind === kind && m.id === id);
    const { applySentCareerPatches } = await import('../services/weekAhead/careerPatch');
    // Phase 5 (5-2c): either form the worker sends (table or packed)
    const playerOf = (id: number, basis: Player): Player => { const m = of('result', id); return m.playerPatches ? applySentCareerPatches(basis, m.playerPatches) : m.result.player; };
    const live = () => storage.getVerifiedLiveSave(KEY);

    /* 1: written ahead, taken, 'continue' at once */
    const basis1 = structuredClone(prepared.player);
    const npcs0 = structuredClone(NPC_DATABASE) as unknown[];
    send({ kind: 'speculate', id: 1, player: basis1, npcs: npcs0 });
    if (!await until('1 the first week is prepared', () => at('done', 1) >= 0)) return;
    let puts = 0, went = false; putDelayMs = 4;
    const liveBefore1 = live();
    onPut = key => { if (!key.startsWith('v6:')) return; puts += 1; if (puts === 2 && !went) { went = true; send({ kind: 'take', id: 1, write: { key: KEY, live: liveBefore1 } }); send({ kind: 'continue', id: 2 }); } };
    send({ kind: 'settle', id: 1, stage: { key: KEY, live: liveBefore1 } });
    if (!await until('1 the taken week is written', () => at('written', 1) >= 0)) return;
    await until('1 the next week is prepared', () => at('done', 2) >= 0);
    onPut = null;
    const written1 = of('written', 1);
    const week1 = playerOf(1, structuredClone(basis1));
    check('1 the week was taken while it was being written ahead', went && puts > 2, { puts });
    check('1 the week written ahead went live', written1.ok === true && written1.promoted === true, written1);
    check('1 what is live is the taken week, exactly', (await liveText()) === serializeSaveBlock(week1));
    check('1 the next week was prepared only after the week was written', at('done', 2) > at('written', 1), { done2: at('done', 2), written1: at('written', 1) });

    /* 2: the next week taken before it was written ahead: its live write, 'continue' at once */
    const shown1 = of('written', 1).committed;
    storage.setVerifiedLiveSave(KEY, shown1);
    puts = 0; went = false;
    onPut = key => { if (!key.startsWith('v6:')) return; puts += 1; if (puts === 2 && !went) { went = true; send({ kind: 'continue', id: 3 }); } };
    const { prepareProcessedWeekForUi } = await import('../services/playerUiState');
    const basis2 = prepareProcessedWeekForUi(structuredClone(week1));
    send({ kind: 'take', id: 2, write: { key: KEY, live: shown1 } });
    if (!await until('2 the taken week is written', () => at('written', 2) >= 0)) return;
    await until('2 the next week is prepared', () => at('done', 3) >= 0);
    onPut = null;
    const written2 = of('written', 2); const week2 = playerOf(2, basis2);
    check('2 the week was written here (not ahead)', written2.ok === true && written2.promoted === false, written2);
    check('2 what is live is the taken week, exactly', (await liveText()) === serializeSaveBlock(week2));
    check('2 the next week was prepared only after the week was written', went && at('done', 3) > at('written', 2));
    check('2 the weeks go on', Number((week2 as any).currentWeek) !== Number((week1 as any).currentWeek), { week1: week1.currentWeek, week2: week2.currentWeek });

    /* 3: a newer career while a week is being written ahead */
    const liveIs = await liveText();
    storage.setVerifiedLiveSave(KEY, of('written', 2).committed);
    puts = 0; went = false;
    const changed = structuredClone(week2) as any; changed.money = Number(changed.money || 0) + 12345;
    onPut = key => { if (!key.startsWith('v6:')) return; puts += 1; if (puts === 2 && !went) { went = true; send({ kind: 'speculate', id: 4, player: changed, npcs: npcs0 }); } };
    send({ kind: 'speculate', id: 31, player: structuredClone(week2), npcs: npcs0 });
    await until('3 a week is prepared', () => at('done', 31) >= 0);
    send({ kind: 'settle', id: 31, stage: { key: KEY, live: live() } });
    await until('3 the newer week is prepared', () => at('done', 4) >= 0);
    await until('3 the older week\'s write is over', () => at('staged', 31) >= 0);
    onPut = null;
    check('3 the older week never went live', (await liveText()) === liveIs);
    send({ kind: 'take', id: 31, write: { key: KEY, live: live() } });
    await until('3 the older week is refused', () => posted.some(m => m.kind === 'failed' && m.id === 31));
    send({ kind: 'settle', id: 4, stage: { key: KEY, live: live() } }); await until('3 the newer week is written ahead', () => at('staged', 4) >= 0);
    const basis4 = structuredClone(changed);
    send({ kind: 'take', id: 4, write: { key: KEY, live: live() } });
    await until('3 the newer week is written', () => at('written', 4) >= 0);
    const week4 = playerOf(4, basis4);
    check('3 the newer week went live, exactly', of('written', 4).ok === true && of('written', 4).promoted === true && (await liveText()) === serializeSaveBlock(week4), of('written', 4));
    /* 4: an autosave between the week's start and its write-ahead (the live copy of the moment it is settled is the one that counts) */
    const { prepareProcessedWeekForUi: forUi } = await import('../services/playerUiState');
    const liveHead = async () => (await engine.readV6HeadState(db, KEY)).live;
    const previousText = async () => { const s = await engine.readV6HeadState(db, KEY); return s.previous ? serializeSaveBlock((await engine.loadV6Head(db, s.previous)).stored) : null; };
    const autosave = async (player: Player) => {
        const made = prepareVerifiedPlayerForPersistence(player, 'AUTOSAVE', { currentIsUnverified: false, sourceByteEstimate: undefined } as any);
        await storage.saveVerifiedGameData(KEY, made.player, made.manifest, { retainPrevious: made.retainPrevious, needsRecoveryCheckpoint: made.needsRecoveryCheckpoint });
        return serializeSaveBlock(made.player);
    };
    storage.setVerifiedLiveSave(KEY, of('written', 4).committed);
    const screen4 = forUi(structuredClone(week4)) as any; screen4.money = Number(screen4.money || 0) + 777; // a popup's answer
    send({ kind: 'speculate', id: 5, player: screen4, npcs: npcs0 });
    if (!await until('4 a week is prepared', () => at('done', 5) >= 0)) return;
    const saved4 = await autosave(structuredClone(screen4));
    send({ kind: 'settle', id: 5, stage: { key: KEY, live: live() } });
    await until('4 the week is written ahead', () => at('staged', 5) >= 0);
    putDelayMs = 0; let written = 0; onPut = key => { if (key.startsWith(`v6:${KEY}:r:`)) written += 1; };
    send({ kind: 'take', id: 5, write: { key: KEY, live: live() } });
    await until('4 the week is live', () => at('written', 5) >= 0); onPut = null;
    const week5 = playerOf(5, structuredClone(screen4));
    check('4 an autosave before the write-ahead: the week written ahead goes live, nothing is written again', of('written', 5).ok === true && of('written', 5).promoted === true && written === 0 && (await liveText()) === serializeSaveBlock(week5), { ...of('written', 5), writtenAtTheTap: written });
    check('4 the autosave is the copy before it', (await previousText()) === saved4);

    /* 5: an autosave after the write-ahead (the career on screen is the same: the week stays good) */
    storage.setVerifiedLiveSave(KEY, of('written', 5).committed);
    const screen5 = forUi(structuredClone(week5)) as any;
    send({ kind: 'speculate', id: 6, player: screen5, npcs: npcs0 });
    if (!await until('5 a week is prepared', () => at('done', 6) >= 0)) return;
    send({ kind: 'settle', id: 6, stage: { key: KEY, live: live() } });
    await until('5 the week is written ahead', () => at('staged', 6) >= 0);
    check('5 the week was written ahead', of('staged', 6).ok === true, of('staged', 6));
    const stagedRecords = (await engine.readV6HeadState(db, KEY)).staged?.records.length ?? 0;
    const saved5 = await autosave(structuredClone(screen5));
    await autosave(structuredClone(screen5)); // and one more: the copy the week was written on is not even the previous one now
    for (let i = 0; i < 10; i++) await sleep(20); // their clean-up of old records
    const state6 = await engine.readV6HeadState(db, KEY);
    check('5 two autosaves and their clean-up leave the week written ahead whole', stagedRecords > 0 && state6.staged !== null && state6.staged.records.every(ref => data.has(ref.key)) && state6.staged.basisWriteId !== state6.live?.writeId && state6.staged.basisWriteId !== state6.previous?.writeId, { records: stagedRecords });
    written = 0; onPut = key => { if (key.startsWith(`v6:${KEY}:r:`)) written += 1; };
    send({ kind: 'take', id: 6, write: { key: KEY, live: live() } });
    await until('5 the week is live', () => at('written', 6) >= 0); onPut = null;
    const week6 = playerOf(6, structuredClone(screen5));
    check('5 an autosave after the write-ahead: the week still goes live, nothing is written again', of('written', 6).ok === true && of('written', 6).promoted === true && written === 0 && (await liveText()) === serializeSaveBlock(week6), { ...of('written', 6), writtenAtTheTap: written });
    check('5 the autosave is the copy before it', (await previousText()) === saved5);
    check('5 the number of the commit rises', ((await liveHead())?.commitSeq ?? 0) > (state6.live?.commitSeq ?? 0));

    /* a week that went live takes the old weeks' records with it: nothing is kept that no head names */
    const named = async () => { const s = await engine.readV6HeadState(db, KEY); return new Set([s.live, s.previous, s.staged].flatMap(h => h?.records ?? []).map(r => r.key)); };
    let left: string[] = [];
    for (let i = 0; i < 60; i++) { const keep = await named(); left = [...data.keys()].filter(key => key.startsWith(`v6:${KEY}:r:`) && !keep.has(key)); if (!left.length) break; await sleep(50); }
    check('the records of older weeks are cleaned up', left.length === 0, { kept: (await named()).size, left: left.length });
    /* 6: a save this session does not know of (another copy of the game): nothing of the prepared week goes live */
    storage.setVerifiedLiveSave(KEY, of('written', 6).committed);
    const screen6 = forUi(structuredClone(week6)) as any;
    send({ kind: 'speculate', id: 7, player: screen6, npcs: npcs0 });
    if (!await until('6 a week is prepared', () => at('done', 7) >= 0)) return;
    const known = live();
    send({ kind: 'settle', id: 7, stage: { key: KEY, live: known } });
    await until('6 the week is written ahead', () => at('staged', 7) >= 0);
    const foreign = structuredClone(week6) as any; foreign.money = 1;
    await engine.commitV6(db, { slotKey: KEY, stored: foreign, ownCopy: true, manifest: { ...(await liveHead())!.manifest, digest: 'foreign' } as any, needsRecoveryCheckpoint: false, careerId: 'c', careerName: 'n', age: 1, week: 1, appVersion: 't' });
    const foreignText = await liveText();
    send({ kind: 'take', id: 7, write: { key: KEY, live: known } });
    await until('6 the write is answered', () => at('written', 7) >= 0);
    check('6 a save from elsewhere: the prepared week is refused and the other save stays', of('written', 7).ok === false && (await liveText()) === foreignText && (await liveHead())?.manifest.digest === 'foreign', of('written', 7));

    /* no mark of an unfinished write is left behind */
    check('no unfinished write is marked', ![...data.keys()].some(key => key.includes(':pending:')), [...data.keys()].filter(key => key.includes(':pending:')));
};
main().then(() => { console.log(`WEEK-AHEAD-STEADY-WRITE: ${pass} pass, ${fail} fail`); process.exit(fail ? 1 : 0); }, error => { console.log('FAIL the audit stopped', error); process.exit(1); });
