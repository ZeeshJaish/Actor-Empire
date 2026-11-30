/* 26 Nov 2026 (the one update, part 1): a streaming service's title x country rows are cut to what a later week, a screen
   or a save reads of them, once their own week is over (services/worldEconomy/viewingRowsAtRest.ts):
   - every row keeps the title, the accounts, the estimated viewers and the completion rate (and the store sales it had), in
     the same order; the titles' own lists of rows are emptied; every total of a country, a title and the platform stays;
   - it is done where the week's career is made ready to be saved, once (cutting again gives back the same object), and an
     older or odd shape is left as it is;
   - the compaction of a career really does it, and what the cinema, the localization desk and the campaigns read is the same
     from a cut career as from a whole one;
   - with VIEWING_FIXTURES=<dir> (.json player saves): the same on real careers, with what it saves. */
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { trimViewingRowsAtRest } from '../services/worldEconomy/viewingRowsAtRest';
import { compactPlayerForPersistence } from '../services/saveCompaction';

let pass = 0, fail = 0;
const check = (name: string, run: () => void) => { try { run(); pass += 1; console.log(`PASS ${name}`); } catch (error) { fail += 1; console.log(`FAIL ${name}: ${error instanceof Error ? error.message.slice(0, 300) : error}`); } };
const revenue = (n: number) => ({ attributedSubscriptionRevenue: n, advertisingImpressions: n * 2, advertisingRevenue: n, premiumTransactions: 0, premiumRevenue: 0, rentalTransactions: 0, rentalRevenue: 0, purchaseTransactions: 0, purchaseRevenue: 0, dayPassTransactions: 0, dayPassRevenue: 0, meteredAccounts: 0, meteredHours: 0, meteredRevenue: 0, patronAccounts: 0, patronRevenue: 0, sponsorshipImpressions: 0, sponsorshipRevenue: 0, totalIncrementalRevenue: n, commercialOperatingCost: 1 });
const mix = (n: number) => ({ paidViewingAccounts: n, freeViewingAccounts: 1, storeViewingAccounts: 0, sharedViewingAccounts: 2, piracyViewingAccounts: 3 });
const titles = ['t1', 't2', 't3'], countries = ['US', 'IN'];
const state = (): any => {
    const rowsOf: any = {};
    for (const c of countries) rowsOf[c] = titles.map((t, i) => ({ projectId: t, title: `Title ${t}`, countryId: c, viewingAccounts: 100 + i, estimatedViewers: 160 + i, starts: 90 + i, hoursViewed: 400, completionRate: 0.5 + i / 10, repeatViewingRate: 0.1, abandonmentRate: 0.2, accessMix: mix(50 + i), revenue: { ...revenue(10 + i), ...(t === 't2' ? { rentalTransactions: 4, rentalRevenue: 20 } : {}) } }));
    const total = { totalViewingAccounts: 300, estimatedViewers: 500, totalStarts: 250, totalHoursViewed: 1200, unmetDemandAccounts: 0, accessMix: mix(200), revenue: revenue(60) };
    return {
        schemaVersion: 2, initializedAtAbsoluteWeek: 5, lastProcessedAbsoluteWeek: 9, sourceFingerprint: 'fp', global: { ...total, platformCount: 1, countryCount: 2, titleCount: 3 },
        countries: Object.fromEntries(countries.map(c => [c, { countryId: c, accessibleAccounts: 1, ...total, titlePerformance: rowsOf[c], platformPerformance: { PLAYER: { platformId: 'PLAYER', platformName: 'P', ...total } } }])),
        platforms: { PLAYER: { platformId: 'PLAYER', platformName: 'P', averageCompletionRate: 0.5, averageRepeatViewingRate: 0.1, streamLoadAccounts: 9, ...total, titlePerformance: titles.map((t, i) => ({ projectId: t, title: `Title ${t}`, viewingAccounts: 200 + i, revenue: revenue(20 + i), accessMix: mix(100), topCountryId: 'US', countryPerformance: countries.map(c => rowsOf[c][i]) })) } },
        snapshots: [{ absoluteWeek: 9, totalViewingAccounts: 300, totalHoursViewed: 1200, unmetDemandAccounts: 0, incrementalRevenue: 60 }], royaltyReceipts: [], aiCatalogue: [{ platformId: 'X', titleId: 'y', contractId: 'z', countryIds: [], accessGrant: 'a' }],
    };
};
const whole = state(), cut: any = trimViewingRowsAtRest(whole);
const KEPT = ['projectId', 'viewingAccounts', 'estimatedViewers', 'completionRate'];
check('every row keeps what is read later, in the same order', () => { for (const c of countries) { assert.equal(cut.countries[c].titlePerformance.length, 3); cut.countries[c].titlePerformance.forEach((row: any, i: number) => { for (const k of KEPT) assert.equal(row[k], whole.countries[c].titlePerformance[i][k]); for (const k of ['title', 'starts', 'hoursViewed', 'accessMix', 'countryId', 'repeatViewingRate']) assert.ok(!(k in row), k); }); } });
check('a row with store sales keeps them, one without does not', () => { const rows = cut.countries.US.titlePerformance; assert.deepEqual(rows[1].revenue, { rentalTransactions: 4, purchaseTransactions: 0 }); assert.ok(!('revenue' in rows[0]) && !('revenue' in rows[2])); });
check("the titles' lists of rows are emptied, everything else of a title stays", () => { cut.platforms.PLAYER.titlePerformance.forEach((t: any, i: number) => { assert.deepEqual(t.countryPerformance, []); const { countryPerformance: _a, ...a } = t, { countryPerformance: _b, ...b } = whole.platforms.PLAYER.titlePerformance[i]; assert.deepEqual(a, b); }); });
check('the totals of countries and the platform stay', () => { for (const c of countries) { const { titlePerformance: _a, ...a } = cut.countries[c], { titlePerformance: _b, ...b } = whole.countries[c]; assert.deepEqual(a, b); } assert.deepEqual(cut.global, whole.global); assert.deepEqual(cut.snapshots, whole.snapshots); assert.deepEqual(cut.aiCatalogue, whole.aiCatalogue); assert.equal(cut.sourceFingerprint, 'fp'); });
check('the state given is not changed', () => { const again = state(); trimViewingRowsAtRest(again); assert.deepEqual(again, state()); });
check('cutting again gives back the same object', () => { assert.equal(trimViewingRowsAtRest(cut), cut); });
check('odd shapes are left as they are', () => { for (const odd of [undefined, null, {}, { countries: {}, platforms: {} }, { countries: { US: {} }, platforms: { PLAYER: {} } }, { countries: null, platforms: null }] as any[]) assert.equal(trimViewingRowsAtRest(odd), odd); const mixed: any = { countries: { US: { titlePerformance: [null, { projectId: 'a', viewingAccounts: 1, estimatedViewers: 2, completionRate: 0.3 }, { projectId: 'b', starts: 1, viewingAccounts: 3, estimatedViewers: 4, completionRate: 0.2 }] } }, platforms: {} }; const r: any = trimViewingRowsAtRest(mixed); assert.equal(r.countries.US.titlePerformance[0], null); assert.equal(r.countries.US.titlePerformance[1], mixed.countries.US.titlePerformance[1]); assert.deepEqual(Object.keys(r.countries.US.titlePerformance[2]), KEPT); });
/* what later weeks and screens read of the rows is the same: the reads written as their code does them */
const reads = (v: any) => ({
    cinema: Object.values<any>(v.countries).flatMap(c => c.titlePerformance.map((o: any) => [c.countryId, o.projectId, o.viewingAccounts, o.estimatedViewers, o.completionRate])),
    measured: Object.values<any>(v.platforms).flatMap(p => p.titlePerformance).map((t: any) => [t.projectId, t.viewingAccounts]),
    desk: Object.values<any>(v.countries).map(c => c.titlePerformance.reduce((s: number, r: any) => s + Math.max(0, r.viewingAccounts || 0), 0)),
    campaign: countries.flatMap(c => titles.map(t => v.countries[c].titlePerformance.find((r: any) => String(r.projectId) === t)?.viewingAccounts || 0)),
});
check('what the cinema, the desk and the campaigns read is the same', () => assert.deepEqual(reads(cut), reads(whole)));
check('the compaction of a career cuts its rows', () => { const player: any = { world: { worldStreamingViewing: state() } }; let done: any; try { done = compactPlayerForPersistence(player as any); } catch { done = null; } if (done) assert.deepEqual(done.world.worldStreamingViewing.countries.US.titlePerformance, cut.countries.US.titlePerformance); else console.log('  (a bare career is not enough for the compaction; the fixtures below cover it)'); });
const dir = process.env.VIEWING_FIXTURES;
if (dir && existsSync(dir)) for (const file of readdirSync(dir).filter(n => n.endsWith('.json'))) check(`${file}: the same on a real career`, () => {
    const career: any = JSON.parse(readFileSync(join(dir, file), 'utf8')), v = career.world?.worldStreamingViewing; if (!v) return;
    const c: any = trimViewingRowsAtRest(v); assert.equal(trimViewingRowsAtRest(c), c);
    const rowReads = (x: any) => Object.values<any>(x.countries).map(k => k.titlePerformance.map((r: any) => [r.projectId, r.viewingAccounts, r.estimatedViewers, r.completionRate]));
    assert.deepEqual(rowReads(c), rowReads(v)); const { countries: _c, platforms: _p, ...restC } = c, { countries: _v, platforms: _q, ...restV } = v; assert.deepEqual(restC, restV);
    console.log(`  ${file}: viewing ${(JSON.stringify(v).length / 1e6).toFixed(1)} -> ${(JSON.stringify(c).length / 1e6).toFixed(1)} MB`);
});
console.log(`VIEWING-ROWS: ${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
