/* 29 Nov 2026, the face table cut (services/saveV6/records.ts: CUT faceTable, bucketParts; services/saveFaceTable.ts: the
   pictures in key order). The v6 save keeps the face table out of the root record, in 64 buckets by each picture's key,
   so a week writes only the buckets whose pictures came or went, not every picture with the root record (ver: 7.5 MB,
   about half of what a week put on the disk). Study: ae marketing/performance/2026-11-28-phase5/PLAN.md, "The face
   table cut". Run: npm run audit:save-v6-face-buckets
   F0 the writer: pictures in key order; the career comes back exactly from its stored form
   F1 the cut: no picture in the root record; the pictures in 64 bucket records, each holding only its own keys
   F2 a v6 round trip gives back the stored form exactly, key order too
   F3 one picture more, or one less: only its bucket and the small count record of the face table change
   F4 64 pictures or fewer: one record for them, still out of the root
   F5 a table not in key order, or with a key that is not a picture key: one record, exact
   F6 the engine (an in-memory IndexedDB): after one new picture a save writes 2 face table records, opens exactly
   F7 the real game, 3 weeks: each save exact through v6 and passes the open's own safety check; a face record is
      written only when one of its pictures came or went */
import { INITIAL_PLAYER, type Player } from '../types';
import { migratePlayerSave } from '../services/saveMigration';
import { processGameWeek } from '../services/gameLoop';
import { prepareVerifiedPlayerForPersistence } from '../services/savePreparation';
import { setSaveWriterConfig } from '../services/saveWriterConfig';
import { materializeSaveRecord, serializeSaveBlock } from '../services/savePayloadBlocks';
import { verifySaveIntegrity } from '../services/saveIntegrity';
import { packSaveFaceTable, resolveSaveFaceTable } from '../services/saveFaceTable';
import { toV6StoredForm } from '../services/saveV6/storedForm';
import { GLOBAL_ACTOR_PACKS } from '../services/npcLogic';
import { assembleCareer, createV6RecordEncoder, cutCareer, decodeV6Record, v6RecordName, V6_CUT_VERSION, V6_FACE_BUCKETS } from '../services/saveV6/records';

let pass = 0, fail = 0;
const check = (name: string, ok: boolean, facts?: unknown) => {
    if (ok) pass++; else fail++;
    console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${facts === undefined ? '' : ' ' + JSON.stringify(facts).slice(0, 400)}`);
};

/* ---------------- an in-memory IndexedDB (as audit-save-v6-engine.ts) */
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
const load = async (engine: typeof import('../services/saveV6/engine'), db: any, slot = 'actorEmpireSave_1') => {
    const state = await engine.readV6HeadState(db, slot);
    return state.live ? (await engine.loadV6Head(db, state.live)).stored : null;
};

const inputOf = (career: unknown, extra: Record<string, unknown> = {}) => ({
    slotKey: 'actorEmpireSave_1', stored: career, manifest: { digest: 'd' } as any, needsRecoveryCheckpoint: false,
    careerId: 'c', careerName: 'n', age: 1, week: 2, appVersion: 't', ...extra,
});


/* ---------------- helpers */
const same = (a: unknown, b: unknown) => serializeSaveBlock(a) === serializeSaveBlock(b);
const FACES = '["faceTable"';
/** A commit's records: name -> text (one encoder, as a commit), and the kind of each. */
const textsOf = (stored: unknown) => {
    const encoder = createV6RecordEncoder();
    const texts = new Map<string, string>(), kinds = new Map<string, string>(), values = new Map<string, unknown>();
    for (const record of cutCareer(stored)) {
        const name = v6RecordName(record.path);
        texts.set(name, encoder.encode(name, record.kind, record.value)); kinds.set(name, record.kind); values.set(name, record.value);
    }
    return { texts, kinds, values };
};
const roundTrip = (stored: unknown) => {
    const { texts } = textsOf(stored);
    const decoded = new Map([...texts].map(([name, text]) => [name, decodeV6Record(text)]));
    return assembleCareer(name => decoded.get(name));
};
const changedFaceRecords = (a: Map<string, string>, b: Map<string, string>) => [...new Set([...a.keys(), ...b.keys()])]
    .filter(name => name.startsWith(FACES) && a.get(name) !== b.get(name)).sort();
const bucketOf = (key: string) => Math.floor(parseInt(key.slice(0, 2), 16) * V6_FACE_BUCKETS / 256);
const bucketName = (key: string) => v6RecordName(['faceTable', 'faces', bucketOf(key)]);
const picture = (i: number, salt = '') => `data:image/png;base64,${Buffer.from(`face ${salt}${i} `.repeat(40)).toString('base64')}`;
/** A small career with n people, each with a picture of their own, and a feed that shows 20 of them again. */
const facesCareer = (n: number, salt = '') => ({
    name: 'Face Audit', avatar: picture(-1, 'own'), age: 30, currentWeek: 4,
    flags: { extraNPCs: Array.from({ length: n }, (_, i) => ({ id: `npc_${i}`, name: `Person ${i}`, avatar: picture(i, salt) })) },
    instagram: { feed: Array.from({ length: 20 }, (_, i) => ({ id: `post_${i}`, authorAvatar: picture(i % n, salt) })) },
});
const facesOf = (stored: any): Record<string, string> => stored?.faceTable?.faces || {};
const keyOfPicture = (stored: any, text: string) => Object.keys(facesOf(stored)).find(key => facesOf(stored)[key] === text) as string;

const main = async () => {
    /* F0: the writer */
    const career300 = facesCareer(300);
    const stored300: any = packSaveFaceTable(career300);
    const keys300 = Object.keys(facesOf(stored300));
    check(`F0 the face table holds every different picture (${keys300.length})`, keys300.length === 300);
    check('F0 the pictures are in key order', keys300.every((key, i) => i === 0 || keys300[i - 1] < key));
    check('F0 the career comes back exactly from its stored form', same(resolveSaveFaceTable(stored300), career300));
    check('F0 the player\'s own picture stays in place', stored300.avatar === career300.avatar);

    /* F1: the cut */
    const cut300 = textsOf(stored300);
    const root: any = cut300.values.get('[]');
    const bucketNames = [...cut300.kinds.keys()].filter(name => name.startsWith('["faceTable","faces",'));
    check('F1 the root record holds no face table', !Object.prototype.hasOwnProperty.call(root.inline, 'faceTable') && root.order.includes('faceTable'));
    check('F1 the face table is a record of its own with its version inline', cut300.kinds.get('["faceTable"]') === 'obj' && same((cut300.values.get('["faceTable"]') as any).inline, { v: 1 }));
    check(`F1 its pictures are in ${V6_FACE_BUCKETS} bucket records`, cut300.kinds.get('["faceTable","faces"]') === 'keys'
        && same(cut300.values.get('["faceTable","faces"]'), { chunks: V6_FACE_BUCKETS, count: 300 }) && bucketNames.length === V6_FACE_BUCKETS, { buckets: bucketNames.length });
    check('F1 each bucket holds only the keys of its own digits', bucketNames.every(name => Object.keys(cut300.values.get(name) as object).every(key => bucketName(key) === name)));
    check('F1 no picture is in any record but its bucket', [...cut300.texts].every(([name, text]) => name.startsWith('["faceTable","faces",') || !keys300.some(key => text.includes(facesOf(stored300)[key]))));
    check(`F1 the cut is version ${V6_CUT_VERSION}`, V6_CUT_VERSION === 2);

    /* F2: exact */
    check('F2 the round trip gives back the stored form exactly (key order too)', same(roundTrip(stored300), stored300));
    check('F2 and the career from it', same(resolveSaveFaceTable(roundTrip(stored300)), career300));

    /* F3: one picture more, one less */
    const more = facesCareer(300);
    more.flags.extraNPCs.push({ id: 'npc_new', name: 'Person New', avatar: picture(999, 'new') });
    const storedMore: any = packSaveFaceTable(more);
    const newKey = keyOfPicture(storedMore, picture(999, 'new'));
    const moreChanged = changedFaceRecords(cut300.texts, textsOf(storedMore).texts);
    check('F3 one picture more changes only its bucket and the count record', same(moreChanged, [bucketName(newKey), '["faceTable","faces"]'].sort()), moreChanged);
    const less = facesCareer(300);
    const gone = less.flags.extraNPCs.splice(250, 1)[0];
    const goneKey = keyOfPicture(stored300, gone.avatar);
    const lessChanged = changedFaceRecords(cut300.texts, textsOf(packSaveFaceTable(less)).texts);
    check('F3 one picture less changes only its bucket and the count record', same(lessChanged, [bucketName(goneKey), '["faceTable","faces"]'].sort()), lessChanged);
    check('F3 a new week with the same pictures changes no face record', changedFaceRecords(cut300.texts, textsOf(packSaveFaceTable({ ...facesCareer(300), currentWeek: 5 })).texts).length === 0);

    /* F4: a small table */
    const stored64: any = packSaveFaceTable(facesCareer(64));
    const cut64 = textsOf(stored64);
    check('F4 64 pictures: one record, out of the root', cut64.kinds.get('["faceTable","faces"]') === 'leaf' && ![...cut64.kinds.keys()].some(name => name.startsWith('["faceTable","faces",'))
        && !Object.prototype.hasOwnProperty.call((cut64.values.get('[]') as any).inline, 'faceTable'));
    check('F4 and exact', same(roundTrip(stored64), stored64));
    const stored65: any = packSaveFaceTable(facesCareer(65));
    check('F4 65 pictures: buckets', textsOf(stored65).kinds.get('["faceTable","faces"]') === 'keys' && same(roundTrip(stored65), stored65));

    /* F5: shapes the buckets do not take */
    const reversed: Record<string, string> = {};
    for (const key of [...keys300].reverse()) reversed[key] = facesOf(stored300)[key];
    const storedReversed = { ...stored300, faceTable: { v: 1, faces: reversed } };
    check('F5 a table not in key order: one record, exact (its own order)', textsOf(storedReversed).kinds.get('["faceTable","faces"]') === 'leaf' && same(roundTrip(storedReversed), storedReversed));
    const storedOdd = { ...stored300, faceTable: { v: 1, faces: { ...facesOf(stored300), zz_not_a_key: picture(5, 'odd') } } };
    check('F5 a key that is not a picture key: one record, exact', textsOf(storedOdd).kinds.get('["faceTable","faces"]') === 'leaf' && same(roundTrip(storedOdd), storedOdd));
    const storedUpper = { ...stored300, faceTable: { v: 1, faces: Object.fromEntries(keys300.map(key => [key.toUpperCase(), facesOf(stored300)[key]])) } };
    check('F5 upper-case keys: one record, exact', textsOf(storedUpper).kinds.get('["faceTable","faces"]') === 'leaf' && same(roundTrip(storedUpper), storedUpper));

    /* F6: the engine */
    const engine = await import('../services/saveV6/engine');
    const db = makeDb();
    const first = await engine.commitV6(db, inputOf(structuredClone(stored300), { ownCopy: true }) as any);
    check(`F6 the first save writes every record (${first.written}) with cut ${V6_CUT_VERSION}`, first.written === first.head.records.length && first.head.cut === V6_CUT_VERSION);
    const second = await engine.commitV6(db, inputOf(structuredClone(storedMore), { ownCopy: true }) as any);
    const writtenNames = second.head.records.filter(ref => ref.key.includes(`:r:${second.head.writeId}:`)).map(ref => ref.name);
    const writtenFaces = writtenNames.filter(name => name.startsWith(FACES)).sort();
    check('F6 after one new picture the save writes only its bucket and the count record of the face table', same(writtenFaces, [bucketName(newKey), '["faceTable","faces"]'].sort()), { writtenFaces, written: second.written, reused: second.reused });
    check('F6 the save opens exactly', same(await load(engine, db), storedMore));
    const third = await engine.commitV6(db, inputOf(structuredClone(storedMore), { ownCopy: true }) as any);
    check('F6 the same career again writes nothing', third.written === 0, { written: third.written });

    /* F7: the real game */
    setSaveWriterConfig({ cinemaReceiptV2: true, faceTable: true, cinemaCellPacking: true });
    const packs = GLOBAL_ACTOR_PACKS.slice(0, 3).map(pack => pack.id);
    const start: any = structuredClone(INITIAL_PLAYER);
    start.age = 40; start.currentWeek = 10; start.money = 50_000_000;
    start.flags = { ...start.flags, enabledGlobalActorPacks: packs, modHistory: packs.map(id => ({ id: `mod-${id}`, type: 'GLOBAL_ACTOR_PACK', packId: id, enabledAtAge: 30, enabledAtWeek: 1 })), extraNPCs: [] };
    let player = migratePlayerSave(start) as Player;
    let prepared = prepareVerifiedPlayerForPersistence(player, 'IMPORT', {});
    let stored: any = toV6StoredForm(prepared.player);
    let texts = textsOf(stored).texts;
    check(`F7 the career's face table is in buckets (${Object.keys(facesOf(stored)).length} pictures)`, Object.keys(facesOf(stored)).length > V6_FACE_BUCKETS && textsOf(stored).kinds.get('["faceTable","faces"]') === 'keys');
    let exactWeeks = 0, opened = 0, onlyTouched = 0;
    const facts: unknown[] = [];
    for (let week = 1; week <= 3; week++) {
        player = (await processGameWeek(prepared.player, {})).player as Player;
        prepared = prepareVerifiedPlayerForPersistence(player, 'PROCESS_WEEK', {});
        const next: any = toV6StoredForm(prepared.player);
        const nextTexts = textsOf(next).texts;
        if (same(roundTrip(next), next)) exactWeeks++;
        const career = await materializeSaveRecord(roundTrip(next) as never);
        const result = verifySaveIntegrity(career as Player, prepared.manifest);
        if (!('violations' in result) || !result.violations.length) opened++;
        const before = facesOf(stored), after = facesOf(next);
        const cameOrWent = [...Object.keys(after).filter(key => !(key in before)), ...Object.keys(before).filter(key => !(key in after))];
        const touched = new Set(cameOrWent.map(bucketName));
        const changed = changedFaceRecords(texts, nextTexts).filter(name => name.startsWith('["faceTable","faces",'));
        if (changed.every(name => touched.has(name)) && [...touched].every(name => changed.includes(name))) onlyTouched++;
        facts.push({ week, pictures: Object.keys(after).length, cameOrWent: cameOrWent.length, buckets: changed.length });
        stored = next; texts = nextTexts;
    }
    setSaveWriterConfig(null);
    check('F7 three weeks: every save comes back exactly through v6', exactWeeks === 3, facts);
    check('F7 three weeks: every save passes the open\'s own safety check', opened === 3);
    check('F7 three weeks: a bucket is written only when one of its pictures came or went, and then it is', onlyTouched === 3, facts);

    console.log(`\nsave-v6-face-buckets: ${pass} passed, ${fail} failed`);
    if (fail) process.exit(1);
};
void main().catch(error => { console.log('FAIL audit crashed', error); process.exit(1); });
