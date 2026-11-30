/* Phase 5, 5-1b (28 Nov 2026): the week written ahead before the app closed, used at the first tap after it opens again
   (services/weekAhead/reopenWeek.ts). Checked here, in node, against a small in-memory IndexedDB:
   A  what else a week brought is kept with the staged head, exactly, and only there: a promote leaves it out of the live
      head, a staged week written without it has none, the clean-up keeps the staged week's records, and the staged
      career reads back exactly (the routed store's peek and load, the stored form undone);
   B  the store worker's new 'promote' message makes the staged week live on top of the commit the session knows, refuses a
      week staged on another one, and cleans up after;
   C  reopenWeekOf keeps a copy (not the week's own lists), and gives null for what is too big or cannot be stored;
   D  reopenWeekVerdict: every condition, one at a time, keeps the week from being used (and the year's last week). */
import { serializeSaveBlock } from '../services/savePayloadBlocks';

let pass = 0, fail = 0;
const check = (name: string, ok: boolean, facts?: unknown) => {
    if (ok) pass++; else fail++;
    console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${facts === undefined ? '' : ' ' + JSON.stringify(facts).slice(0, 400)}`);
};

/* ---------------- an in-memory IndexedDB (as audit-save-v6-engine.ts) */
const clone = (value: unknown): unknown => (value instanceof ArrayBuffer ? value.slice(0) : structuredClone(value));
const makeDb = () => {
    const data = new Map<string, unknown>();
    const db = {
        data,
        close() { /* nothing */ },
        transaction() {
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
                put: (value: unknown, key: string) => { const kept = clone(value); return request(() => { deletes.delete(key); puts.set(key, kept); return key; }); },
                get: (key: string) => request(() => { const value = read(key); return value === undefined ? undefined : clone(value); }),
                delete: (key: string) => request(() => { puts.delete(key); deletes.add(key); }),
                count: (key: string) => request(() => (read(key) === undefined ? 0 : 1)),
                getAllKeys: (range: { a: string; b: string }) => request(() => keys().filter(key => key >= range.a && key <= range.b)),
                getAll: (range: { a: string; b: string }) => request(() => keys().filter(key => key >= range.a && key <= range.b).map(key => clone(read(key)))),
            });
            return tx;
        },
    };
    return db as unknown as IDBDatabase & { data: Map<string, unknown> };
};
(globalThis as any).IDBKeyRange = { bound: (a: string, b: string) => ({ a, b }) };

const career = (seed: number): Record<string, unknown> => ({
    id: 'player-1', name: 'Rio Vanta', age: 40, currentWeek: 10 + seed, money: 1000 + seed, totalPlayTimeMs: 5000,
    holes: [1, , 3], odd: { neg: -0, nan: NaN, inf: Infinity, none: undefined },
    world: { rows: Array.from({ length: 1800 }, (_, i) => ({ id: `r${i}`, v: i * 1.5 + seed, note: `row ${i % 37} of ${seed}` })) },
    flags: { extraNPCs: Array.from({ length: 60 }, (_, i) => ({ id: `n${i}`, netWorth: i * 10 + seed })) },
});
const same = (a: unknown, b: unknown) => serializeSaveBlock(a) === serializeSaveBlock(b);
const SLOT = 'actorEmpireSave_2';
const inputOf = (stored: unknown, extra: Record<string, unknown> = {}) => ({
    slotKey: SLOT, stored, ownCopy: true, manifest: { digest: `d${(extra as any).tag ?? 0}` } as any, needsRecoveryCheckpoint: false,
    careerId: 'player-1', careerName: 'Rio Vanta', age: 40, week: 11, appVersion: '1.0.30', ...extra,
});
const resultOf = (extra: Record<string, unknown> = {}): any => ({
    player: career(1), manifest: { digest: 'd' }, retainPrevious: true, needsRecoveryCheckpoint: false, triggerAd: true,
    shouldTriggerBabyQa: false, babyNamingDue: { partnerId: 'p1', partnerName: 'Jordan', babyGender: 'FEMALE', suggestedFirstName: 'Mia', birthWeekAbsolute: 2000, eventWeek: 11, eventYear: 40, shouldCreateScandalNews: false },
    medicalPromptToShow: null, npcChanges: [[3, { netWorth: 9 }, 'FIELDS']], npcLength: 800,
    nonFatals: [{ name: 'Error', message: 'a check', label: 'week_check', context: { n: 1, odd: -0 } }],
    gameEvents: [['game_loop_completed', { week: 11, age: 40 }], ['marketing_reality', { spend: 1.5 }]],
    stages: [['start', 0]], timings: { simulateMs: 10, portraitsMs: 0, syncMs: 1, prepareMs: 2, totalMs: 13, portraits: 0 },
    ...extra,
});

const main = async () => {
    const engine = await import('../services/saveV6/engine');
    const { toV6StoredForm } = await import('../services/saveV6/storedForm');
    const { createDirectV6Writer, createV6RoutedStore } = await import('../services/saveV6/routedStore');
    const reopen = await import('../services/weekAhead/reopenWeek');

    /* A: the staged head keeps what else the week brought */
    {
        const db = makeDb();
        const first = await engine.commitV6(db, inputOf(toV6StoredForm(career(0)), { tag: 1 }) as any);
        const week = reopen.reopenWeekOf(resultOf(), '1.0.30');
        const staged = await engine.commitV6(db, inputOf(toV6StoredForm(career(1)), { tag: 2, stageOnBasis: first.head.writeId, stagedWeek: week }) as any);
        let state = await engine.readV6HeadState(db, SLOT);
        check('A1 the staged head holds the week\'s other outputs, as given', !!state.staged && reopen.isReopenWeek(state.staged.stagedWeek) && same(state.staged.stagedWeek, week) && state.staged.basisWriteId === first.head.writeId);
        check('A1 the live head holds none', !!state.live && state.live.writeId === first.head.writeId && !('stagedWeek' in state.live));
        db.data.set(`v6:${SLOT}:r:old.1:0`, new ArrayBuffer(8));
        await engine.collectV6Garbage(db, SLOT);
        state = await engine.readV6HeadState(db, SLOT);
        check('A2 the clean-up keeps every record of the staged week (and of the live one)', state.staged!.records.every(ref => db.data.has(ref.key)) && state.live!.records.every(ref => db.data.has(ref.key)) && !db.data.has(`v6:${SLOT}:r:old.1:0`));
        /* the routed store: peek (heads only) and load (the career, its stored form undone) */
        const abStub: any = { read: async () => null, readMany: async (keys: string[]) => keys.map(() => null), write: async () => undefined, remove: async () => undefined, promoteGeneration: async () => undefined, recoverGeneration: async () => undefined, promoteGenerationBatch: async () => undefined };
        const store = createV6RoutedStore(abStub, { openDb: async () => db, writer: () => createDirectV6Writer(async () => db, { ownCopy: true }) });
        const peek = await store.peekStagedV6(SLOT);
        check('A3 peek gives the staged head and the live commit', !!peek && peek.staged.writeId === staged.head.writeId && peek.liveWriteId === first.head.writeId);
        const loaded = await store.loadStagedV6(SLOT, staged.head.writeId);
        check('A3 load gives the staged career back exactly (values, key order, holes, -0, NaN)', !!loaded && same(loaded.player, career(1)));
        check('A3 load of a writeId that is not the staged one gives nothing', (await store.loadStagedV6(SLOT, 'other')) === null);
        /* promote: through the routed store and the direct writer (the worker's path) and through the engine */
        const promoted = await store.promoteStagedGeneration!({ keys: { current: SLOT } as any, staged: { slot: 'CURRENT', digest: 'd2', token: engine.v6StagedToken(staged.head.writeId) }, live: { digest: 'd1', token: engine.v6LiveToken(first.head.writeId) } });
        state = await engine.readV6HeadState(db, SLOT);
        check('A4 the promoted week is live, without the other outputs, and the staged head is gone', !!state.live && state.live.writeId === staged.head.writeId && !('stagedWeek' in state.live) && state.staged === null && promoted.token === engine.v6LiveToken(staged.head.writeId));
        const back = await engine.loadV6Head(db, state.live!);
        const { materializeSaveRecord } = await import('../services/savePayloadBlocks');
        check('A4 and it opens as the staged career', same(await materializeSaveRecord(back.stored), career(1)));
        check('A5 nothing more to load once it went live', (await store.peekStagedV6(SLOT)) === null && (await store.loadStagedV6(SLOT, staged.head.writeId)) === null);
        const plain = await engine.commitV6(db, inputOf(toV6StoredForm(career(2)), { tag: 3, stageOnBasis: staged.head.writeId }) as any);
        state = await engine.readV6HeadState(db, SLOT);
        check('A6 a week written ahead without them has none', !!state.staged && state.staged.writeId === plain.head.writeId && !('stagedWeek' in state.staged));
        const notStaged = await engine.commitV6(db, inputOf(toV6StoredForm(career(3)), { tag: 4, stagedWeek: week }) as any);
        state = await engine.readV6HeadState(db, SLOT);
        check('A7 a live commit never takes them, even when given', state.live!.writeId === notStaged.head.writeId && !('stagedWeek' in state.live!));
    }

    /* B: the store worker's promote */
    {
        const db = makeDb(); const posted: any[] = [];
        (globalThis as any).self = { postMessage: (m: any) => { posted.push(m); }, onmessage: null };
        (globalThis as any).indexedDB = { open: () => { const request: any = { onsuccess: null, onerror: null, onupgradeneeded: null, result: db, error: null }; setImmediate(() => request.onsuccess?.()); return request; } };
        await import('../services/saveV6/storeWorkerMain');
        const send = (message: any) => (globalThis as any).self.onmessage({ data: message });
        const until = async (id: number) => { const t = Date.now(); while (!posted.some(m => m.kind === 'reply' && m.id === id) && Date.now() - t < 20000) await new Promise(r => setTimeout(r, 5)); return posted.find(m => m.kind === 'reply' && m.id === id); };
        const first = await engine.commitV6(db, inputOf(toV6StoredForm(career(0)), { tag: 1 }) as any);
        const staged = await engine.commitV6(db, inputOf(toV6StoredForm(career(1)), { tag: 2, stageOnBasis: first.head.writeId, stagedWeek: reopen.reopenWeekOf(resultOf(), '1.0.30') }) as any);
        send({ kind: 'promote', id: 1, slotKey: SLOT, writeId: staged.head.writeId, onLive: { writeId: 'someone-else' } });
        const refused = await until(1);
        let state = await engine.readV6HeadState(db, SLOT);
        check('B1 a promote on top of a commit that is not live is refused, and the slot is as it was', !!refused && refused.ok === false && refused.error.name === 'V6ConflictError' && state.live!.writeId === first.head.writeId && state.staged!.writeId === staged.head.writeId, refused);
        db.data.set(`v6:${SLOT}:r:old.1:0`, new ArrayBuffer(8));
        send({ kind: 'promote', id: 2, slotKey: SLOT, writeId: staged.head.writeId, onLive: { writeId: first.head.writeId, digest: 'd1' } });
        const done = await until(2);
        await new Promise(r => setTimeout(r, 50));
        state = await engine.readV6HeadState(db, SLOT);
        check('B2 on the live commit it goes live (the reply names it) and the staged head is gone', !!done && done.ok === true && done.result.writeId === staged.head.writeId && done.result.digest === 'd2' && state.live!.writeId === staged.head.writeId && state.staged === null && state.previous!.writeId === first.head.writeId, done);
        check('B3 the clean-up ran after it', !db.data.has(`v6:${SLOT}:r:old.1:0`) && state.previous!.records.every(ref => db.data.has(ref.key)));
        send({ kind: 'promote', id: 3, slotKey: SLOT, writeId: staged.head.writeId, onLive: null });
        const again = await until(3);
        check('B4 a second promote of the same week is refused (it is gone)', !!again && again.ok === false && /gone or was replaced/.test(again.error.message), again);
    }

    /* C: reopenWeekOf */
    {
        const result = resultOf();
        const week = reopen.reopenWeekOf(result, '1.0.31')!;
        check('C1 it keeps the week\'s other outputs and the version that played it', reopen.isReopenWeek(week) && week.appVersion === '1.0.31' && week.triggerAd === true && week.retainPrevious === true
            && same(week.babyNamingDue, result.babyNamingDue) && week.medicalPromptToShow === null && same(week.nonFatals, result.nonFatals) && same(week.gameEvents, result.gameEvents) && same(week.timings, result.timings));
        check('C1 as a copy (the week\'s own lists stay apart)', week.nonFatals !== result.nonFatals && week.gameEvents !== result.gameEvents && week.gameEvents[0] !== result.gameEvents[0]);
        check('C1 with no career, no NPC changes and no stages in it', !('player' in week) && !('npcChanges' in week) && !('stages' in week) && !('manifest' in week));
        const big = resultOf({ gameEvents: Array.from({ length: 3000 }, (_, i) => ['e', { i, text: 'x'.repeat(30) }]) });
        check('C2 too big: none (the week is written ahead as before, and not used after a reopen)', reopen.reopenWeekOf(big, '1.0.30') === null);
        const odd = resultOf({ nonFatals: [{ name: 'Error', message: 'm', label: 'l', context: { run: () => 1 } }] });
        check('C3 something storage cannot keep (a function): none', reopen.reopenWeekOf(odd, '1.0.30') === null);
        check('C4 the check refuses what is not one', !reopen.isReopenWeek(null) && !reopen.isReopenWeek({}) && !reopen.isReopenWeek({ ...week, kind: 'X' }) && !reopen.isReopenWeek({ ...week, version: 2 }) && !reopen.isReopenWeek({ ...week, gameEvents: null }));
    }

    /* D: reopenWeekVerdict */
    {
        const week = reopen.reopenWeekOf(resultOf(), '1.0.30');
        const base = (): any => ({
            on: true, firstWeekOfOpen: true, slot: 2,
            openedClean: { slot: 2, changeCount: 7, liveWriteId: 'L1' }, changeCount: 7, knownLiveWriteId: 'L1',
            staged: { basisWriteId: 'L1', liveWriteId: 'L1', careerId: 'player-1', absoluteWeek: 2000, appVersion: '1.0.30', stagedWeek: week },
            career: { id: 'player-1', absoluteWeek: 1999 }, appVersion: '1.0.30', nameStamp: '',
        });
        check('D0 everything right: the week is used', reopen.reopenWeekVerdict(base()) === 'OK');
        const cases: Array<[string, (f: any) => void, string]> = [
            ['the switch or Week Ahead off', f => { f.on = false; }, 'OFF'],
            ['a week was shown since the open', f => { f.firstWeekOfOpen = false; }, 'NOT_FIRST_WEEK'],
            ['the open was not clean', f => { f.openedClean = null; }, 'NOT_CLEAN_OPEN'],
            ['the clean open was of another slot', f => { f.openedClean.slot = 3; }, 'NOT_CLEAN_OPEN'],
            ['the open knew no v6 live commit', f => { f.openedClean.liveWriteId = null; }, 'NOT_CLEAN_OPEN'],
            ['the career changed since the open', f => { f.changeCount = 8; }, 'CHANGED_SINCE_OPEN'],
            ['the slot was saved since the open', f => { f.knownLiveWriteId = 'L2'; }, 'SAVED_SINCE_OPEN'],
            ['no staged week', f => { f.staged = null; }, 'NO_STAGED'],
            ['a staged week without the other outputs', f => { f.staged.stagedWeek = null; }, 'NOT_MARKED'],
            ['a staged week of another app version', f => { f.staged.appVersion = '1.0.29'; }, 'OTHER_VERSION'],
            ['other outputs of another app version', f => { f.staged.stagedWeek = { ...week, appVersion: '1.0.29' }; }, 'OTHER_VERSION'],
            ['this app is another version', f => { f.appVersion = '1.0.31'; }, 'OTHER_VERSION'],
            ['a name was changed since the week was made', f => { f.nameStamp = 'book-2'; }, 'OTHER_NAMES'],
            ['the week was made with a book that is gone now', f => { f.staged.stagedWeek = { ...week, nameStamp: 'book-1' }; }, 'OTHER_NAMES'],
            ['staged on another commit', f => { f.staged.basisWriteId = 'L0'; }, 'OTHER_BASIS'],
            ['the live commit on disk is another one', f => { f.staged.liveWriteId = 'L9'; }, 'OTHER_BASIS'],
            ['another career', f => { f.staged.careerId = 'player-2'; }, 'OTHER_CAREER'],
            ['not the next week (the same week)', f => { f.staged.absoluteWeek = 1999; }, 'NOT_NEXT_WEEK'],
            ['not the next week (two ahead)', f => { f.staged.absoluteWeek = 2001; }, 'NOT_NEXT_WEEK'],
        ];
        for (const [name, change, expected] of cases) {
            const facts = base(); change(facts);
            const got = reopen.reopenWeekVerdict(facts);
            check(`D ${name}: ${expected}`, got === expected, { got });
        }
        const idNumber = base(); idNumber.career.id = 12; idNumber.staged.careerId = '12';
        check('D a career id that is a number matches its text', reopen.reopenWeekVerdict(idNumber) === 'OK');
        const { getAbsoluteWeek } = await import('../services/legacyLogic');
        const wrap = base(); wrap.career.absoluteWeek = getAbsoluteWeek(40, 52); wrap.staged.absoluteWeek = getAbsoluteWeek(41, 1);
        check('D the year\'s last week: week 1 of the next year is the next week', reopen.reopenWeekVerdict(wrap) === 'OK');
    }

    console.log(`WEEK-AHEAD-REOPEN: ${pass} pass, ${fail} fail`);
    process.exit(fail ? 1 : 0);
};
void main().catch(error => { console.log('FAIL the reopen audit stopped', error); process.exit(1); });
