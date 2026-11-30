/* 29 Nov 2026 (the upgrade test of the biggest player saves, 1.0.30 -> this build): a v6 slot's format marker stays 3.
   saveGenerations' markSlotFormat compares with the marker its own store last read; the Week Ahead worker had read it before
   the slot moved to v6 and wrote 2 over the 3, and 1.0.30 (it reads up to 2) would then open the slot's A/B copy, the
   career as it was before the update. The routed store now never writes a marker below 3 over a live v6 slot. Checked:
   M1 an A/B slot takes any marker; M2 a live v6 slot keeps its 3 (a 2 or a broken marker is not written, and that is
   reported), a 3 is written; M3 once the slot left v6 (a tombstone), a 2 is written again (the exit door, an import);
   M4 other keys of a v6 slot are written as before. */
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

const marker = (formatGeneration: number) => ({ kind: 'ACTOR_EMPIRE_SLOT_FORMAT', formatGeneration, minReaderGeneration: formatGeneration, writtenBy: 'test', at: 1 });
const main = async () => {
    const engine = await import('../services/saveV6/engine');
    const { toV6StoredForm } = await import('../services/saveV6/storedForm');
    const { createDirectV6Writer, createV6RoutedStore } = await import('../services/saveV6/routedStore');
    const db = makeDb();
    const abWrites: string[] = [];
    const ab: any = {
        read: async (key: string) => db.data.get(key) ?? null,
        readMany: async (keys: string[]) => keys.map(key => db.data.get(key) ?? null),
        write: async (key: string, value: unknown) => { abWrites.push(key); db.data.set(key, structuredClone(value)); },
        remove: async (key: string) => { db.data.delete(key); },
        promoteGeneration: async () => undefined, recoverGeneration: async () => undefined, promoteGenerationBatch: async () => undefined,
    };
    const kept: string[] = [];
    const store = createV6RoutedStore(ab, { openDb: async () => db, writer: () => createDirectV6Writer(async () => db, { ownCopy: true }), onLowerMarkerKept: key => kept.push(key) });
    const K2 = 'actorEmpireSave_2', K3 = 'actorEmpireSave_3';
    await store.write(`${K2}__format`, marker(2));
    check('M1 an A/B slot takes a format 2 marker', (db.data.get(`${K2}__format`) as any)?.formatGeneration === 2);
    await store.write(`${K2}__format`, marker(1));
    check('M1 ... and a format 1 marker (an A/B slot is as before)', (db.data.get(`${K2}__format`) as any)?.formatGeneration === 1 && kept.length === 0);
    /* a v6 slot: its first commit carries the entering marker 3 in its flip */
    await engine.commitV6(db, {
        slotKey: K3, stored: toV6StoredForm({ id: 'c', name: 'n', age: 30, currentWeek: 5, money: 1, world: { rows: [1, 2, 3] } }), ownCopy: true,
        manifest: { digest: 'd1' } as any, needsRecoveryCheckpoint: false, careerId: 'c', careerName: 'n', age: 30, week: 5, appVersion: 't',
        alsoPut: [{ key: `${K3}__format`, value: marker(3) }],
    } as any);
    check('M2 the v6 slot is live, its marker 3', await store.isV6Slot(K3, true) && (db.data.get(`${K3}__format`) as any)?.formatGeneration === 3);
    await store.write(`${K3}__format`, marker(2));
    check('M2 a marker 2 is not written over it (it stays 3), and that is reported', (db.data.get(`${K3}__format`) as any)?.formatGeneration === 3 && kept.join() === K3, { kept });
    await store.write(`${K3}__format`, marker(1));
    await store.write(`${K3}__format`, { kind: 'ACTOR_EMPIRE_SLOT_FORMAT', formatGeneration: 'x' });
    await store.write(`${K3}__format`, null);
    check('M2 ... nor a marker 1, a broken one or none', (db.data.get(`${K3}__format`) as any)?.formatGeneration === 3 && kept.length === 4, { kept: kept.length });
    await store.write(`${K3}__format`, { ...marker(3), writtenBy: 'later' });
    check('M2 a marker 3 is written', (db.data.get(`${K3}__format`) as any)?.writtenBy === 'later');
    await store.write(`${K3}__prechange_meta`, { a: 1 });
    await store.write('ae.someOtherKey', { b: 2 });
    check('M4 other keys of a v6 slot are written as before', (db.data.get(`${K3}__prechange_meta`) as any)?.a === 1 && (db.data.get('ae.someOtherKey') as any)?.b === 2);
    await engine.endV6(db, K3, []);
    check('M3 the slot left v6 (a tombstone)', !(await store.isV6Slot(K3, true)));
    await store.write(`${K3}__format`, marker(2));
    check('M3 ... and takes a marker 2 again (the exit door, an import)', (db.data.get(`${K3}__format`) as any)?.formatGeneration === 2 && kept.length === 4);
    console.log(`SAVE-V6-MARKER-GUARD: ${pass} pass, ${fail} fail`);
    process.exit(fail ? 1 : 0);
};
void main().catch(error => { console.log('FAIL the marker audit stopped', error); process.exit(1); });
