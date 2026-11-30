/* Phase 5, 5-2c (28 Nov 2026), performance/2026-11-28-phase5/PLAN.md "5-2c": a week's patches with lists matched item by
   item and number fields kept, sent as a table. For every case the patches the diff makes are sent in the table form
   (copied as postMessage copies them, its lists handed over) and in the packed form, and applied to the base. Each must give
   exactly the new career (structured-clone terms: values, -0, NaN, key order, holes), must not change the base, and must
   leave untouched parts as the base's very own objects. Then: the cases where the table cannot be used, the worker's own
   check (checkedSentPatches), a table that does not fit, and 600 random careers changed at random. */
import {
    applyCareerPatches, applyCareerTable, applySentCareerPatches, careerTableTransfer, checkedSentPatches, diffCareer,
    encodeCareerTable, exactlyEqual, isCareerPatchTable, packCareerPatches, unpackCareerPatches, type CareerPatch,
} from '../services/weekAhead/careerPatch';

let pass = 0, fail = 0;
const check = (name: string, ok: boolean, detail?: unknown) => {
    if (ok) pass++; else fail++;
    if (!ok || process.env.VERBOSE === '1') console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${detail === undefined ? '' : ' ' + JSON.stringify(detail).slice(0, 300)}`);
};
type Any = any; // eslint-disable-line @typescript-eslint/no-explicit-any

/* what the main thread gets: the table copied with its lists handed over, or the packed form copied */
const sendTable = (patches: CareerPatch[]) => {
    const table = encodeCareerTable(patches);
    if (!table) return null;
    return structuredClone(table, { transfer: careerTableTransfer(table) });
};
const kinds = (patches: CareerPatch[]) => {
    const out: Record<string, number> = {};
    for (const p of patches) { const k = p.length === 2 ? (typeof p[1] === 'number' ? 'number' : 'value') : p[2]; out[k] = (out[k] || 0) + 1; }
    return out;
};

/** The round trip of one case. Returns the patches for further checks. */
const roundTrip = (label: string, before: Any, after: Any, quiet = false): CareerPatch[] => {
    const frozen = structuredClone(before);
    const patches = diffCareer(before, after);
    const moved = sendTable(patches);
    let tableExact = false, untouched = true;
    if (moved) {
        const rebuilt: Any = applyCareerTable(before, moved);
        tableExact = exactlyEqual(rebuilt, after);
        if (before && after && typeof before === 'object' && typeof after === 'object' && !Array.isArray(before) && rebuilt && typeof rebuilt === 'object') {
            for (const key of Object.keys(after)) if (Object.is(before[key], after[key]) && rebuilt[key] !== before[key]) untouched = false;
        }
        const viaEither = applySentCareerPatches(before, structuredClone(moved));
        tableExact = tableExact && exactlyEqual(viaEither, after);
    }
    const packed = packCareerPatches(patches);
    // the packed form cannot say a patch at the career itself (that week went whole before 5-2c)
    const packedExact = packed ? exactlyEqual(applyCareerPatches(before, unpackCareerPatches(structuredClone(packed))), after)
        && exactlyEqual(applySentCareerPatches(before, structuredClone(packed)), after) : patches.length === 0 || patches.some(x => x[0].length === 0);
    const baseSame = exactlyEqual(before, frozen);
    const ok = Boolean(moved) && tableExact && packedExact && baseSame && untouched;
    if (!quiet || !ok) {
        check(`${label}: the table form gives exactly the new career`, Boolean(moved) && tableExact, { table: Boolean(moved), kinds: kinds(patches) });
        check(`${label}: the packed form too`, packedExact);
        check(`${label}: the base is not changed, untouched parts are its own objects`, baseSame && untouched);
    } else pass += 3;
    return patches;
};
const hasAlign = (patches: CareerPatch[], path?: string) => patches.some(p => p[2] === 'ALIGN' && (path === undefined || p[0].join('.') === path));
const sentWhole = (patches: CareerPatch[], path: string) => patches.some(p => p.length === 2 && p[0].join('.') === path);

/* ---------- a career with every hard case ---------- */
const sharedThing = { note: 'one object, two places', n: 1 };
const base = (): Any => ({
    name: 'Test', money: 100, flags: { a: 1, b: 'x', extraNPCs: Array.from({ length: 12 }, (_, i) => ({ id: `npc_${i}`, name: `Person ${i}`, avatar: `data:image/png;base64,${'A'.repeat(40)}${i}`, stats: { fame: i * 3.5 } })) },
    numbers: { zero: 0, negZero: -0, nan: NaN, inf: Infinity, big: 1e300 },
    holes: [1, , 3], // eslint-disable-line no-sparse-arrays
    world: {
        list: ['a', 'b', 'c', 'd', 'e'].map((id, i) => ({ id, v: i + 1, nested: { x: i, tags: [id, 't'] } })),
        cohorts: Array.from({ length: 30 }, (_, i) => ({ cohortId: `C${i % 6}`, id: `T${Math.floor(i / 6)}`, people: i * 10, strength: i / 7 })),
        noKey: Array.from({ length: 10 }, (_, i) => ({ v: i, label: `n${i}` })),
        dupIds: [{ id: 'x', v: 1 }, { id: 'x', v: 2 }, { id: 'y', v: 3 }, { id: 'z', v: 4 }],
        mixedIds: [{ id: 1, v: 1 }, { id: '1', v: 2 }, { id: 2, v: 3 }, { id: '2', v: 4 }],
        weeks: Array.from({ length: 8 }, (_, i) => ({ week: 100 + i, gross: i * 1000, screens: i })),
        flatRecord: { a: 1, b: 2, c: 3, d: 4, e: 5, f: 6 },
        flatMixed: { a: 1, b: 'two', c: 3, d: 'four', e: 5, f: 6 },
        shared: sharedThing,
        alsoShared: { ref: sharedThing },
        numericKeys: { 3: 'three', 10: 'ten', '01': 'zero-one', name: 'n' } as Record<string, string>,
        swapType: [1, 2, 3] as unknown,
        undef: { a: undefined as unknown, b: null as unknown },
        ordered: { first: { deep: [1, 2] }, second: { deep: [3] }, third: 3 },
        long: Array.from({ length: 2000 }, (_, i) => ({ titleId: `title_${i}`, views: i * 7, revenue: { cents: i * 100, ads: i } })),
    },
});
const B = base();
const withWorld = (b: Any, world: Any) => ({ ...b, world: { ...b.world, ...world } });

{
    const after = withWorld(B, { list: [B.world.list[0], B.world.list[3], B.world.list[2], { ...B.world.list[1], v: 22 }, B.world.list[4]] });
    const p = roundTrip('items moved (b and d swapped, b changed)', B, after);
    check('items moved: matched by id (ALIGN), not sent whole', hasAlign(p, 'world.list') && !sentWhole(p, 'world.list') && p.length <= 3, kinds(p));
}
{
    const after = withWorld(B, { list: [B.world.list[0], B.world.list[1], { id: 'bb', v: 9, nested: { x: 9, tags: [] } }, ...B.world.list.slice(2)] });
    const p = roundTrip('an item added in the middle', B, after);
    check('an item added in the middle: only it goes whole', hasAlign(p, 'world.list') && p.filter(x => x.length === 2).length === 1, kinds(p));
}
{
    const after = withWorld(B, { list: B.world.list.filter((x: Any) => x.id !== 'c') });
    const p = roundTrip('an item dropped in the middle', B, after);
    check('an item dropped in the middle: nothing sent but the match', hasAlign(p, 'world.list') && p.length === 1, kinds(p));
}
{
    const after = withWorld(B, { list: [{ id: 'z', v: 0, nested: { x: 0, tags: [] } }, ...B.world.list.map((x: Any) => structuredClone(x))] });
    const p = roundTrip('a list rebuilt with new objects of the same value, one added in front', B, after);
    check('rebuilt list: the equal items cost nothing', hasAlign(p, 'world.list') && p.length === 2, kinds(p));
}
{
    const cohorts = B.world.cohorts.filter((_: Any, i: number) => i !== 7).map((x: Any, i: number) => (i % 5 === 0 ? { ...x, people: x.people + 1 } : x));
    cohorts.splice(12, 0, { cohortId: 'C9', id: 'T9', people: 5, strength: 0.5 });
    const p = roundTrip('matched by two names together (cohortId + id)', B, withWorld(B, { cohorts }));
    check('two names together: ALIGN', hasAlign(p, 'world.cohorts'), kinds(p));
}
{
    const noKey = B.world.noKey.filter((_: Any, i: number) => i !== 4);
    const p = roundTrip('no identifying name: the same objects kept in place', B, withWorld(B, { noKey }));
    check('no identifying name, one dropped in the middle: matched by being the same objects', hasAlign(p, 'world.noKey') && p.length === 1, kinds(p));
}
{
    const noKey = [{ v: 99, label: 'new' }, ...B.world.noKey.map((x: Any) => structuredClone(x)).filter((_: Any, i: number) => i !== 6)];
    roundTrip('no identifying name, new objects of the same value', B, withWorld(B, { noKey }));
}
roundTrip('repeated ids (not usable to match: shifted or compared element by element, as before)', B, withWorld(B, { dupIds: [B.world.dupIds[2], B.world.dupIds[0], B.world.dupIds[1], B.world.dupIds[3]] }));
roundTrip('ids 1 and "1" in one list', B, withWorld(B, { mixedIds: [B.world.mixedIds[3], B.world.mixedIds[1], B.world.mixedIds[0], { id: 3, v: 5 }] }));
roundTrip('records matched by week', B, withWorld(B, { weeks: [...B.world.weeks.slice(3), { week: 108, gross: 1, screens: 1 }] }));
{
    const p = roundTrip('a flat record whose numbers all moved', B, withWorld(B, { flatRecord: { a: 2, b: 3, c: 4, d: 5, e: 6, f: 7 } }));
    check('number fields kept: six number patches, the record not sent whole', !sentWhole(p, 'world.flatRecord') && p.filter(x => x[0][1] === 'flatRecord').length === 6, kinds(p));
}
{
    const p = roundTrip('a flat record whose texts moved', B, withWorld(B, { flatMixed: { a: 2, b: 'deux', c: 4, d: 'quatre', e: 5, f: 6 } }));
    check('texts moved: the record goes whole, as before', sentWhole(p, 'world.flatMixed'), kinds(p));
}
roundTrip('-0, NaN, Infinity', B, { ...B, numbers: { zero: -0, negZero: 0, nan: 5, inf: NaN, big: -1e300 } });
roundTrip('a hole filled, a hole made', B, { ...B, holes: [1, 2, 3], world: { ...B.world, weeks: (() => { const w = B.world.weeks.slice(); delete w[2]; return w; })() } });
roundTrip('one object in two places, changed in one', B, withWorld(B, { alsoShared: { ref: { ...sharedThing, n: 2 } } }));
roundTrip('record keys that are numbers ("3", "01")', B, withWorld(B, { numericKeys: { 3: 'THREE', 7: 'seven', 10: 'ten', '01': 'ZERO-ONE', name: 'n' } }));
{
    const before = withWorld(B, { numericNested: { 3: { x: 1 }, 10: { x: 2 }, '01': { x: 3 }, name: { x: 4 } } });
    roundTrip('records under number-like keys ("3", "01") changed inside', before, withWorld(before, { numericNested: { 3: { x: 9 }, 10: before.world.numericNested[10], '01': { x: 8 }, name: before.world.numericNested.name } }));
    const listBase = { a: [{ x: 0 }, { x: 1 }, { x: 2 }, { x: 3, y: 0 }] };
    const crafted: CareerPatch[] = [[['a', 3, 'x'], 30], [['a', '3', 'y'], 31]];   // the index 3 and the key "3": one place
    const table = encodeCareerTable(crafted);
    check('the index 3 and the key "3" are one place in the table', Boolean(table) && exactlyEqual(applyCareerTable(listBase, table!), applyCareerPatches(listBase, crafted)) && (applyCareerTable(listBase, encodeCareerTable(crafted)!) as Any).a[3].x === 30);
}
roundTrip('undefined and null set one by one', withWorld(B, { undefNested: { a: undefined, b: null, o: { k: 1 } } }), withWorld(B, { undefNested: { a: 'now', b: undefined, o: { k: 1 } } }));
roundTrip('a list becomes a record, a record becomes null', B, withWorld(B, { swapType: { 0: 1, 1: 2 }, flatMixed: null }));
roundTrip('undefined and null values', B, withWorld(B, { undef: { a: 'now', b: undefined, c: undefined } }));
roundTrip('keys reordered around nested records', B, withWorld(B, { ordered: { third: 4, second: B.world.ordered.second, first: { deep: [1, 2, 9] } } }));
{
    const extraNPCs = B.flags.extraNPCs.slice();
    extraNPCs.splice(3, 0, { id: 'npc_new', name: 'New Person', avatar: 'data:image/png;base64,BBBB', stats: { fame: 1 } });
    const after = { ...B, flags: { ...B.flags, extraNPCs: extraNPCs.map((n: Any, i: number) => (i === 8 ? { ...n, stats: { fame: 99 } } : n)) } };
    const p = roundTrip('flags.extraNPCs: one NPC added in the middle (5-2b)', B, after);
    check('extraNPCs: only the new NPC goes whole, no NPC after it is sent field by field', hasAlign(p, 'flags.extraNPCs') && p.filter(x => x.length === 2).length === 2, kinds(p));
}
{
    // a long list: 50 dropped, 40 added, 30 moved, 200 changed (seeded)
    let seed = 7; const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
    const long = B.world.long.slice();
    for (let i = 0; i < 50; i++) long.splice(Math.floor(rnd() * long.length), 1);
    for (let i = 0; i < 40; i++) long.splice(Math.floor(rnd() * long.length), 0, { titleId: `new_${i}`, views: i, revenue: { cents: 1, ads: 0 } });
    for (let i = 0; i < 30; i++) { const [x] = long.splice(Math.floor(rnd() * long.length), 1); long.splice(Math.floor(rnd() * long.length), 0, x); }
    for (let i = 0; i < 200; i++) { const j = Math.floor(rnd() * long.length); long[j] = { ...long[j], views: long[j].views + 1 }; }
    const after = withWorld(B, { long });
    const p = roundTrip('a long list: 50 dropped, 40 added, 30 moved, 200 changed', B, after);
    const before5c = JSON.stringify(after.world.long).length;
    const sent = JSON.stringify(p.filter(x => x[0][1] === 'long').map(x => [x[0], x[2] === 'ALIGN' ? (x[1] as Any).from.length : x[1]])).length;
    check('the long list: matched, and the patches are a small part of the list', hasAlign(p, 'world.long') && sent * 4 < before5c, { listKB: Math.round(before5c / 1024), patchesKB: Math.round(sent / 1024), kinds: kinds(p) });
}
{
    const after = withWorld(B, { list: B.world.list.map((x: Any, i: number) => (i === 1 ? { ...x, v: 7 } : x)) });
    const p = diffCareer(B, after);
    check('items in place: compared element by element as before (no ALIGN)', !hasAlign(p) && p.length === 1 && p[0][0].join('.') === 'world.list.1.v', p);
}

/* ---------- where the table cannot be used, and the worker's own check ---------- */
{
    const before = { a: { x: 1, y: 1 } }, after = { a: { x: 2 } };
    const crafted: CareerPatch[] = [[['a', 'x'], 5], [['a'], { x: 2 }]];  // a patch inside a place, then the place replaced
    check('a patch inside a place that is replaced after it: no table (the order the table needs)', encodeCareerTable(crafted) === null);
    const checked = checkedSentPatches(before, after, () => crafted);
    check('...the worker then sends the packed form, checked exact', checked.form === 'PACKED' && checked.sent !== null && checked.problem === null && !isCareerPatchTable(checked.sent), checked.problem);
    { const t = encodeCareerTable([[[], 1]]); check('a patch at the career itself (replaced) goes in the table too', Boolean(t) && (applyCareerTable({ a: 1 } as Any, t!) as unknown) === 1); }
}
{
    const before = { a: 1, b: [1, 2, 3] }, after = { a: 2, b: [1, 2, 3] };
    const wrong = checkedSentPatches(before, after, () => [[['a'], 3]]);
    check('the worker\'s check: patches that do not give the prepared week are not sent', wrong.sent === null && /did not rebuild/.test(String(wrong.problem)), wrong);
    const thrown = checkedSentPatches(before, after, () => { throw new Error('boom'); });
    check('the worker\'s check: a diff that fails sends nothing (the whole week goes)', thrown.sent === null && /diff: boom/.test(String(thrown.problem)), thrown);
    const right = checkedSentPatches(B, withWorld(B, { list: B.world.list.slice().reverse() }));
    check('the worker\'s check: a real diff passes in the table form', right.form === 'TABLE' && right.sent !== null && right.problem === null, { form: right.form, problem: right.problem });
    const rootChanged = checkedSentPatches({ a: 1, b: { deep: [1] } }, { b: { deep: [1, 2] }, a: 1, c: 3 });
    check('the career\'s own top-level names changed: the table says it (KEYS at the career), checked exact (it went whole before 5-2c)', rootChanged.form === 'TABLE' && rootChanged.sent !== null && rootChanged.problem === null, { form: rootChanged.form, problem: rootChanged.problem });
    roundTrip('the career\'s own top-level names added, dropped and reordered', B, (() => { const { money, ...rest } = B; return { flagsFirst: true, ...rest, money: money + 1, name: B.name }; })());
    const shared = { k: 1 };
    const keysBase = { a: shared, b: { s: shared }, c: [1, 2] };
    const keysAfter = { c: [1, 2, 3], a: shared, z: 'new', b: { s: { k: 2 } } };
    roundTrip('top-level names reshaped, with changes inside them and a shared object', keysBase, keysAfter);
    check('a patch at the career after a patch inside it: no table', encodeCareerTable([[['a'], 1], [[], ['a'], 'KEYS']]) === null);
}
{
    const after = withWorld(B, { list: B.world.list.slice().reverse(), flatRecord: { a: 9, b: 9, c: 9, d: 9, e: 9, f: 9 } });
    const patches = diffCareer(B, after);
    const table = encodeCareerTable(patches)!;
    const buffers = careerTableTransfer(table);
    const moved = structuredClone(table, { transfer: buffers });
    check('the table\'s lists are handed over, not copied (empty here afterwards)', buffers.every(b => b.byteLength === 0) && moved.patchNode.length === patches.length);
    const frozen = structuredClone(B);
    const broken = (label: string, edit: (t: Any) => void) => {
        const t: Any = structuredClone(moved); edit(t);
        let threw = false; try { applyCareerTable(B, t); } catch { threw = true; }
        check(`a table that does not fit (${label}) is refused, the base unchanged`, threw && exactlyEqual(B, frozen));
    };
    broken('a node out of range', t => { t.patchNode[0] = 1e6; });
    broken('one number too few', t => { t.numbers = t.numbers.slice(0, t.numbers.length - 1); });
    broken('a value too many', t => { t.values.push(1); });
    broken('a match out of range', t => { const i = Array.from(t.patchKind as Uint8Array).indexOf(4); let v = 0; for (let k = 0; k < i; k++) if (t.patchKind[k] !== 0) v++; t.values[v].from[0] = 99; });
    broken('a name out of range', t => { const j = Array.from(t.nodeName as Int32Array).findIndex(c => c >= 0); t.nodeName[j] = 1e6; });
}

/* ---------- 600 random careers, changed at random as a week changes things (copy on write) ---------- */
{
    let seed = 20261128;
    const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
    const int = (n: number) => Math.floor(rnd() * n);
    const pick = <T>(xs: T[]): T => xs[int(xs.length)];
    const primitives: unknown[] = [0, -0, NaN, Infinity, -Infinity, 1, 2.5, -3, 1e300, 'a', 'b', '', 'data:x', true, false, null, undefined];
    const names = ['id', 'name', 'v', 'x', 'y', '3', '01', '10', 'cohortId', 'titleId', 'week', 'kind', 'people', 'k1', 'k2'];
    const pool: object[] = [];
    let idSeq = 0;
    const value = (depth: number): unknown => {
        const r = rnd();
        if (depth > 3 || r < 0.4) return pick(primitives);
        if (pool.length && r < 0.45) return pick(pool);   // one object in two places
        const made = r < 0.72 ? record(depth + 1) : list(depth + 1);
        if (rnd() < 0.1) pool.push(made as object);
        return made;
    };
    const record = (depth: number): Record<string, unknown> => {
        const out: Record<string, unknown> = {};
        const n = int(7);
        for (let i = 0; i < n; i++) out[pick(names)] = value(depth);
        return out;
    };
    const item = (style: number, depth: number): unknown => {
        if (style === 0) return { id: `i${idSeq++}`, v: pick(primitives), nested: rnd() < 0.5 ? record(depth + 1) : [int(9), int(9)] };
        if (style === 1) return { cohortId: `c${int(4)}`, titleId: `t${idSeq++}`, people: int(1000) };
        if (style === 2) return { v: int(50), label: pick(['p', 'q', 'r']) };
        return value(depth);
    };
    const list = (depth: number): unknown[] => {
        const style = int(4), n = int(14);
        const out = Array.from({ length: n }, () => item(style, depth));
        if (rnd() < 0.1 && n > 2) delete out[int(n)];
        return out;
    };
    const change = (x: unknown, depth: number): unknown => {
        if (rnd() < 0.55) return x;                          // untouched: the very same object
        if (!x || typeof x !== 'object') return rnd() < 0.8 ? pick(primitives) : value(depth);
        if (rnd() < 0.08) return value(depth);                 // replaced by anything
        if (Array.isArray(x)) {
            const out = x.slice();
            const ops = 1 + int(4);
            for (let k = 0; k < ops; k++) {
                const op = int(7);
                if (op === 0 && out.length) out.splice(int(out.length), 1);
                else if (op === 1) out.splice(int(out.length + 1), 0, item(int(4), depth));
                else if (op === 2 && out.length > 1) { const [m] = out.splice(int(out.length), 1); out.splice(int(out.length + 1), 0, m); }
                else if (op === 3 && out.length) { const j = int(out.length); if (j in out) out[j] = structuredClone(out[j]); }
                else if (op === 4 && out.length) { const j = int(out.length); if (j in out) out[j] = change(out[j], depth + 1); }
                else if (op === 5 && out.length > 2) delete out[int(out.length)];
                else if (op === 6) out.reverse();
            }
            return out;
        }
        const out: Record<string, unknown> = {};
        const keys = Object.keys(x);
        const order = rnd() < 0.15 ? keys.slice().reverse() : keys;
        for (const key of order) { if (rnd() < 0.1) continue; out[key] = change((x as Record<string, unknown>)[key], depth + 1); }
        if (rnd() < 0.2) out[pick(names)] = value(depth);
        return out;
    };
    let aligned = 0, bad = 0;
    for (let n = 0; n < 600; n++) {
        pool.length = 0;
        // most keep the career's own top-level names; one in four changes them too (KEYS at the career)
        const before = { career: record(0), lists: [list(1), list(1), list(1)], world: { a: record(1), b: list(1) }, n };
        let after: Any = { career: change(before.career, 1), lists: change(before.lists, 1), world: change(before.world, 1), n: rnd() < 0.5 ? n : -n };
        if (rnd() < 0.25) { const changed = change(after, 0); after = changed && typeof changed === 'object' && !Array.isArray(changed) ? changed : { ...after, extra: changed }; }
        const failBefore = fail;
        const p = roundTrip(`random career ${n}`, before, after, true);
        if (fail > failBefore) { bad++; if (bad > 5) break; }
        if (hasAlign(p)) aligned++;
    }
    check('600 random careers: every one exact in both forms (failures above, if any)', bad === 0, { bad });
    check('...and items were matched in many of them', aligned > 50, { aligned });
}

console.log(`WEEK-AHEAD-PATCH-TABLE: ${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
