/* Week-speed Phase 3a (2026-11-23): the v6 codec (services/saveV6/records.ts) gives back exactly what it was given.
   - Synthetic careers with every value the exact encoding must keep (undefined, -0, NaN, ±Infinity, Date, bigint,
     sparse holes, a '__proto__' key, integer-like keys) placed inside cut areas (chunks, slices, inline keys).
   - A fresh career played 8 weeks with the real game (processGameWeek), prepared as a save prepares it.
   - With V6_FIXTURES=<dir>: the big careers there (late, long, epic...), migrated, played 2 weeks and prepared, with
     the 2b packed cinema cells off and on. It also prints the cut's sizes and the encode/decode times.
   Exactness is checked as the tagged text of the whole career: equal text = equal values, keys in the same order,
   the same holes and the same special numbers. Values the encoding must refuse (a Map, a cycle) are refused.
   24 Nov 2026: an object reached twice inside one record must come back as one object (IndexedDB's structured clone
   keeps that sharing, and the platform AI's canonical check depends on it), and every prepared career must pass the
   open's own safety check (verifySaveIntegrity) after a v6 round trip, every week for the fresh career. */
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { INITIAL_PLAYER, type Player } from '../types';
import { migratePlayerSave } from '../services/saveMigration';
import { processGameWeek } from '../services/gameLoop';
import { prepareVerifiedPlayerForPersistence } from '../services/savePreparation';
import { packPlayerCinemaCellsForStorage } from '../services/boxOffice/boxOfficeCellStorage';
import { setSaveWriterConfig } from '../services/saveWriterConfig';
import { materializeSaveRecord, serializeSaveBlock } from '../services/savePayloadBlocks';
import { verifySaveIntegrity, type SaveIntegrityManifest } from '../services/saveIntegrity';
import { assembleCareer, createV6RecordEncoder, cutCareer, decodeV6Record, encodeV6Record, v6RecordName, V6CodecError } from '../services/saveV6/records';

let pass = 0, fail = 0;
const check = (name: string, ok: boolean, facts?: unknown) => {
    if (ok) pass++; else fail++;
    console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${facts === undefined ? '' : ' ' + JSON.stringify(facts).slice(0, 500)}`);
};
const now = () => performance.now();

const roundTrip = (career: unknown) => {
    let t = now();
    const records = cutCareer(career);
    const cutMs = now() - t;
    t = now();
    const recordEncoder = createV6RecordEncoder();
    const texts = records.map(record => recordEncoder.encode(v6RecordName(record.path), record.kind, record.value));
    const encodeMs = now() - t;
    t = now();
    let plainChars = 0;
    for (const record of records) { try { plainChars += (JSON.stringify(record.value) ?? '').length; } catch { /* plain JSON cannot hold it (bigint): timing only */ } }
    const plainJsonMs = now() - t;
    t = now();
    const decoded = new Map(texts.map((text, index) => [v6RecordName(records[index].path), decodeV6Record(text)]));
    const decodeMs = now() - t;
    t = now();
    const assembled = assembleCareer(name => decoded.get(name));
    const assembleMs = now() - t;
    const chars = texts.map(text => text.length);
    return {
        assembled, records, texts, cutMs, encodeMs, plainJsonMs, decodeMs, assembleMs,
        totalMB: Math.round(chars.reduce((a, b) => a + b, 0) / 104857.6) / 10,
        plainMB: Math.round(plainChars / 104857.6) / 10,
        tagged: texts.filter(text => text.charAt(0) === 'T').length,
        biggest: records.map((record, index) => [v6RecordName(record.path), Math.round(chars[index] / 104857.6) / 10] as const)
            .sort((a, b) => b[1] - a[1]).slice(0, 6),
    };
};
const exact = (left: unknown, right: unknown) => serializeSaveBlock(left) === serializeSaveBlock(right);
/** The open's own safety check on a career that went through the v6 records (its stored form undone). */
const opensAfterV6 = async (stored: unknown, manifest: SaveIntegrityManifest) => {
    const career = await materializeSaveRecord(roundTrip(stored).assembled as never);
    const result = verifySaveIntegrity(career as Player, manifest);
    return 'violations' in result ? result.violations : [];
};
/** B2 (24 Nov 2026): the career's sharing as a list: for each object met again (in Object.keys order, the codec's
 *  order), where it is met and where it was first met. Equal lists = the same objects shared in the same places. */
const sharingOf = (root: unknown): string[] => {
    const first = new Map<object, string>(); const out: string[] = [];
    const visit = (value: unknown, path: string) => {
        if (!value || typeof value !== 'object' || value instanceof Date) return;
        const had = first.get(value as object);
        if (had !== undefined) { out.push(`${path} = ${had}`); return; }
        first.set(value as object, path);
        for (const key of Object.keys(value as object)) visit((value as Record<string, unknown>)[key], `${path}/${key}`);
    };
    visit(root, '');
    return out;
};
/** Objects reachable by more than one path (since B2 a v6 load keeps them shared, as IndexedDB does). */
const sharedObjects = (root: unknown): number => {
    const seen = new Set<object>(); let shared = 0;
    const visit = (value: unknown) => {
        if (!value || typeof value !== 'object') return;
        if (seen.has(value as object)) { shared++; return; }
        seen.add(value as object);
        for (const key of Object.keys(value as object)) visit((value as Record<string, unknown>)[key]);
    };
    visit(root);
    return shared;
};

const tricky = (): Record<string, unknown> => {
    const holes: unknown[] = new Array(40); holes[3] = 'x'; holes[17] = undefined; holes[39] = -0;
    const productions: Record<string, unknown> = {};
    for (let i = 0; i < 600; i++) productions[`p${i}`] = { id: `p${i}`, budget: i % 7 === 0 ? undefined : i * 1.5, flag: i % 11 === 0 ? NaN : true };
    Object.defineProperty(productions, '__proto__', { value: { evil: true }, enumerable: true, writable: true, configurable: true });
    productions['42'] = 'integer-like key';
    const studios: Record<string, unknown> = {};
    for (let i = 0; i < 20; i++) studios[`s${i}`] = { cash: i === 3 ? Infinity : i === 4 ? -Infinity : i, opened: new Date(1_700_000_000_000 + i), big: BigInt(i) * 10n, maybe: undefined };
    return {
        ...INITIAL_PLAYER,
        name: 'Tricky',
        money: -0,
        topUndefined: undefined,
        world: { industryProductions: productions, studios, talentBookings: Array.from({ length: 4_500 }, (_, i) => (i % 9 === 0 ? undefined : { i })), tiny: { a: 1 } },
        flags: { extraNPCs: Array.from({ length: 250 }, (_, i) => ({ i, gone: i % 5 === 0 ? undefined : null })), legacyHighlights: holes, other: 'kept inline' },
        pastProjects: Array.from({ length: 40 }, (_, i) => ({ i, d: new Date(NaN) })),
    };
};

(async () => {
    /* 1. Synthetic values */
    const synthetic = tricky();
    const r1 = roundTrip(synthetic);
    check('synthetic: every special value comes back exactly', exact(r1.assembled, synthetic), { records: r1.records.length, tagged: r1.tagged });
    const a1 = r1.assembled as any;
    check('synthetic: -0, NaN, Infinity, Date, bigint and holes survive',
        Object.is(a1.money, -0) && Number.isNaN(a1.world.industryProductions.p11.flag) && a1.world.studios.s3.cash === Infinity
        && a1.world.studios.s1.opened instanceof Date && typeof a1.world.studios.s2.big === 'bigint'
        && !(0 in a1.flags.legacyHighlights) && (17 in a1.flags.legacyHighlights) && a1.flags.legacyHighlights.length === 40
        && Object.is(a1.flags.legacyHighlights[39], -0) && Object.prototype.hasOwnProperty.call(a1, 'topUndefined')
        && Object.getPrototypeOf(a1.world.industryProductions) === Object.prototype
        && Object.prototype.hasOwnProperty.call(a1.world.industryProductions, '__proto__'));
    check('synthetic: the cut splits what it should (chunks, slices, inline)',
        r1.records.some(r => v6RecordName(r.path) === '["world","industryProductions",2]')
        && r1.records.some(r => v6RecordName(r.path) === '["world","talentBookings",2]')
        && r1.records.some(r => v6RecordName(r.path) === '["flags","extraNPCs",2]')
        && r1.records.some(r => v6RecordName(r.path) === '["pastProjects",2]')
        && r1.records.some(r => v6RecordName(r.path) === '["world","tiny"]'));
    const missing = new Map(r1.texts.map((text, i) => [v6RecordName(r1.records[i].path), decodeV6Record(text)]));
    missing.delete('["world","industryProductions",1]');
    let refusedMissing = false; try { assembleCareer(name => missing.get(name)); } catch (error) { refusedMissing = error instanceof V6CodecError; }
    check('a missing record stops the assembly (never a partial career)', refusedMissing);
    let refusedMap = false; try { roundTrip({ ...INITIAL_PLAYER, world: { odd: new Map([[1, 2]]) } }); } catch (error) { refusedMap = error instanceof V6CodecError; }
    check('a Map is refused, not stored lossy', refusedMap);
    const cyclic: any = { ...INITIAL_PLAYER, world: { loop: {} } }; cyclic.world.loop.self = cyclic.world.loop;
    let refusedCycle = false; try { roundTrip(cyclic); } catch (error) { refusedCycle = error instanceof V6CodecError; }
    check('a cycle is refused', refusedCycle);
    /* 24 Nov 2026: sharing inside one record is kept; between two records it becomes two equal copies (as before) */
    const costs = { rights: 1, total: 1 };
    const sharing: any = { ...INITIAL_PLAYER, world: { platforms: {
        NETFLIX: { ai: { marketOperations: [
            { countryProfile: { entryCosts: costs }, plannedCosts: costs, committedCosts: costs, odd: undefined, zero: -0 },
            { countryProfile: { entryCosts: { rights: 2, total: 2 } }, plannedCosts: null, list: [costs, , costs] },
        ] } },
        HULU: { ai: { reuse: costs } },
    } } };
    const rs = roundTrip(sharing);
    const ops = (rs.assembled as any).world.platforms.NETFLIX.ai.marketOperations;
    check('sharing inside a record comes back as one object (plannedCosts is the very entryCosts object, as in memory)',
        exact(rs.assembled, sharing) && ops[0].plannedCosts === ops[0].countryProfile.entryCosts && ops[0].committedCosts === ops[0].plannedCosts
        && ops[1].list[0] === ops[0].plannedCosts && ops[1].list[2] === ops[1].list[0] && !(1 in ops[1].list)
        && Object.prototype.hasOwnProperty.call(ops[0], 'odd') && ops[0].odd === undefined && Object.is(ops[0].zero, -0),
        { tagged: rs.tagged, records: rs.records.length });
    const hulu = (rs.assembled as any).world.platforms.HULU.ai.reuse;
    check('B2: sharing between two records comes back as one object too', hulu === ops[0].plannedCosts && exact(hulu, costs)
        && JSON.stringify(sharingOf(rs.assembled)) === JSON.stringify(sharingOf(sharing)), { after: sharingOf(rs.assembled), before: sharingOf(sharing) });
    let brokenCross = false; try { assembleCareer(name => name === '[]' ? { kind: 'leaf', value: { a: {} }, cross: [{ holder: {}, key: 'x', path: '["[\\"gone\\"]",["v","a"]]' }] } : undefined); } catch (error) { brokenCross = error instanceof V6CodecError; }
    check('B2: a reference to nothing in another record is refused', brokenCross);
    let brokenRef = false; try { decodeV6Record('T{"k":"leaf","v":{"a":"\u0000r[\"v\",\"nothing\"]"}}'); } catch (error) { brokenRef = error instanceof V6CodecError; }
    check('a reference to nothing is refused (never a half-linked career)', brokenRef);

    /* 2. A fresh career played by the real game */
    let player = migratePlayerSave({ ...INITIAL_PLAYER, name: 'Codec Fresh' }) as Player;
    const weeklyFailures: Array<{ week: number; violations: string[] }> = [];
    for (let week = 0; week < 8; week++) {
        player = (await processGameWeek(player)).player;
        const weekly = prepareVerifiedPlayerForPersistence(player, 'PROCESS_WEEK');
        const violations = await opensAfterV6(weekly.player, weekly.manifest);
        if (violations.length) weeklyFailures.push({ week: week + 1, violations });
        player = weekly.player;
    }
    check('fresh career: every week\'s save passes the open\'s own safety check after a v6 round trip', weeklyFailures.length === 0, weeklyFailures);
    const preparedFresh = prepareVerifiedPlayerForPersistence(player, 'AUTOSAVE');
    const prepared = preparedFresh.player;
    const r2 = roundTrip(prepared);
    check('fresh career, 8 weeks, prepared: exact', exact(r2.assembled, prepared), { records: r2.records.length, MB: r2.totalMB, tagged: r2.tagged, shared: sharedObjects(prepared), sharedAfter: sharedObjects(r2.assembled) });
    check('B2: fresh career: every object shared before is shared after, in the same places', JSON.stringify(sharingOf(r2.assembled)) === JSON.stringify(sharingOf(prepared)), { before: sharingOf(prepared).length, after: sharingOf(r2.assembled).length });

    /* 3. The big careers (optional) */
    const dir = process.env.V6_FIXTURES;
    if (dir && existsSync(dir)) {
        for (const file of readdirSync(dir).filter(name => name.endsWith('.json')).sort()) {
            const raw = JSON.parse(readFileSync(join(dir, file), 'utf8'));
            let career = migratePlayerSave(raw) as Player;
            for (let week = 0; week < 2; week++) career = (await processGameWeek(career)).player;
            const preparedBig = prepareVerifiedPlayerForPersistence(career, 'AUTOSAVE');
            const ready = preparedBig.player;
            for (const packing of [false, true]) {
                setSaveWriterConfig({ cinemaCellPacking: packing });
                const stored = packPlayerCinemaCellsForStorage(ready);
                const r = roundTrip(stored);
                check(`${file} (2 weeks, prepared, packed cells ${packing ? 'on' : 'off'}): exact`, exact(r.assembled, stored), {
                    records: r.records.length, MB: r.totalMB, plainMB: r.plainMB, tagged: r.tagged,
                    ms: { cut: Math.round(r.cutMs), encode: Math.round(r.encodeMs), plainJson: Math.round(r.plainJsonMs), decode: Math.round(r.decodeMs), assemble: Math.round(r.assembleMs) },
                    biggest: r.biggest, shared: packing ? undefined : sharedObjects(stored), sharedAfter: packing ? undefined : sharedObjects(r.assembled),
                });
                if (!packing) {
                    const before = sharingOf(stored), after = sharingOf(r.assembled);
                    const lost = before.filter(line => !after.includes(line)).slice(0, 4);
                    check(`B2: ${file}: every object shared before is shared after, in the same places`, JSON.stringify(before) === JSON.stringify(after), { before: before.length, after: after.length, lost });
                }
                const violations = await opensAfterV6(stored, preparedBig.manifest);
                check(`${file} (packed cells ${packing ? 'on' : 'off'}): passes the open's own safety check after a v6 round trip`, violations.length === 0, violations);
            }
            setSaveWriterConfig(null);
        }
    } else {
        console.log('(no V6_FIXTURES: the big careers were not checked)');
    }
    console.log(`V6-CODEC: ${pass} pass, ${fail} fail`);
    if (fail) process.exit(1);
})().catch(error => { console.log('FAIL the codec audit stopped:', error instanceof Error ? error.stack : error); process.exit(1); });
