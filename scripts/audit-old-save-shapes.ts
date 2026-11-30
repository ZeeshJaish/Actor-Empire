/**
 * 2026-11-23, a player's career that would not open ("Save Could Not Open: inconsistent stock register", F5 of 12 Nov).
 * The save was last written by a game version of early July 2026. Versions from 23 June to 13 July stored a share count
 * of 1 for a built-in company whose save had none yet, and every share issue added at least one share, so the register
 * held counts like 1 or 2 (Apple: 2 instead of 15.3 billion). Every version since 1.0.22 reads such a count as the
 * catalog count, but since 1.0.26 the open check refused it. adoptLegacyStockCounts stores the count the game reads.
 *
 * This audit holds the shapes an old save can carry into the stock register:
 * - June-July counts (1, 2), 0 or blank with a holder, a count above the issuance ceiling, a fractional count: the career
 *   opens, holdings/costs/cash are untouched, the original counts are kept in flags.legacyStockCountRepairs, it plays
 *   weeks, and opening it again changes nothing;
 * - real contradictions stay refused, and the refusal still carries the untouched original register:
 *   a holding larger than any count the game reads, two records of one holding, a holding of an unknown company;
 * - a career of today's game is not touched at all.
 * Saves built by the real old versions (April 2026 to 1.0.30) are checked by the old-save zoo in the marketing folder
 * (qa/2026-11-23-player-saves/zoo), because they need those versions' code.
 * Run: npm run audit:old-save-shapes
 */
import assert from 'node:assert/strict';
import { INITIAL_PLAYER, type Player } from '../types';
import { migratePlayerSave } from '../services/saveMigration';
import { processGameWeek } from '../services/gameLoop';
import { getStockMaximumOutstandingShares, getStockOutstandingShares, initializeStocks } from '../services/stockLogic';
import { adoptLegacyStockCounts, inspectStockSaveCompatibility, isStockSaveRecoveryError } from '../services/stockSaveCompatibility';

const pass = (label: string) => console.log(`PASS ${label}`);
const keepAlive = (p: Player): Player => ({ ...p, pendingEvent: null, pendingEvents: [], stats: { ...p.stats, health: 100 }, activeHealthConditions: [], flags: { ...(p.flags || {}), isDead: false } } as Player);
const catalog = new Map(initializeStocks().map(stock => [stock.id, stock]));
const base = (id: string) => getStockOutstandingShares({ id, outstandingShares: 0 });

/* A register as the June-July 2026 versions saved it: count 1 or 2, a quote left wild, none of today's stock fields. */
const julyStock = (id: string, count: number, price: number) => {
    const stock = catalog.get(id)!;
    return { id, symbol: stock.symbol, name: stock.name, sector: stock.sector, price, volatility: stock.volatility,
        dividendYield: stock.dividendYield, outstandingShares: count, priceHistory: [price, price], lastDividendPayoutWeek: 0,
        publicFloatPercent: stock.publicFloatPercent, relatedBrandName: stock.relatedBrandName, relatedStudioId: stock.relatedStudioId,
        lastShareIssueWeek: count > 1 ? 30 : undefined };
};

const oldCareer = (stocks: unknown[], portfolio: unknown[], money = 2_000_000): Player => ({
    ...structuredClone(INITIAL_PLAYER), id: 'old-save-shapes', name: 'Old Shapes', age: 22, currentWeek: 14, money,
    stocks, portfolio, flags: { ...structuredClone(INITIAL_PLAYER.flags), saveMigrationVersion: 13 },
} as unknown as Player);

const refused = (player: Player): { refused: boolean; codes: string[]; raw?: any } => {
    try { migratePlayerSave(structuredClone(player)); return { refused: false, codes: [] }; } catch (error: any) {
        if (!isStockSaveRecoveryError(error)) throw error;
        return { refused: true, codes: error.issues.map((issue: any) => `${issue.code}:${issue.stockId}`), raw: error.rawStockState };
    }
};

async function main() {
    /* ---- 1. the player's shape: every built-in company at 1 or 2, two one-share holdings, a wild quote */
    const ids = [...catalog.keys()];
    const july = oldCareer(ids.map((id, index) => julyStock(id, index % 5 === 4 ? 1 : 2,
        id === 'stk_nflx' ? 139_477_760_401.88 : id === 'stk_dis' ? 8_071_880_867.2 : catalog.get(id)!.price * 2.7)), [
        { stockId: 'stk_apple', shares: 1, averageCost: 501.7616, totalInvested: 501.7616 },
        { stockId: 'stk_amzn', shares: 1, averageCost: 352.5242, totalInvested: 352.5242 },
    ], 2.5000055549232915e27);
    const before = refused({ ...july, stocks: july.stocks } as Player);
    assert.equal(before.refused, false, `the June-July register opens (was refused: ${before.codes.join(',')})`);
    const opened = migratePlayerSave(structuredClone(july));
    for (const id of ids) assert.equal(opened.stocks.find(s => s.id === id)!.outstandingShares, base(id), `${id} takes the catalog count`);
    assert.deepEqual(opened.portfolio.map(p => [p.stockId, p.shares, p.averageCost, p.totalInvested]),
        [['stk_apple', 1, 501.7616, 501.7616], ['stk_amzn', 1, 352.5242, 352.5242]], 'holdings and their costs are untouched');
    assert.equal(opened.money, 2.5000055549232915e27, 'cash is untouched');
    const repairs = opened.flags.legacyStockCountRepairs as Record<string, any>;
    assert.equal(Object.keys(repairs).length, ids.length, 'each adopted count is recorded');
    assert.equal(repairs.stk_apple.originalCount, '2'); assert.equal(repairs.stk_apple.adoptedCount, base('stk_apple')); assert.equal(repairs.stk_apple.heldShares, 1);
    assert.deepEqual(inspectStockSaveCompatibility(opened, opened.stocks), [], 'the opened register passes the open check');
    pass(`June-July register (${ids.length} companies at 1-2 shares): opens with the catalog counts, holdings, costs and cash untouched, originals recorded`);

    const again = migratePlayerSave(JSON.parse(JSON.stringify(opened)));
    assert.deepEqual(again.stocks.map(s => [s.id, s.outstandingShares, s.price]), opened.stocks.map(s => [s.id, s.outstandingShares, s.price]), 'a second open changes no count or quote');
    assert.deepEqual(again.flags.legacyStockCountRepairs, repairs, 'and adds no second record');
    assert.equal(Object.keys(adoptLegacyStockCounts(opened).repairs).length, 0, 'the repair has nothing left to do');
    pass('opening the repaired career again changes nothing');

    let played = opened;
    for (let week = 1; week <= 6; week += 1) played = (await processGameWeek(keepAlive(played))).player;
    assert.equal(played.portfolio.find(p => p.stockId === 'stk_apple')?.shares, 1, 'the holding survives the weeks');
    assert.deepEqual(inspectStockSaveCompatibility(played, played.stocks), [], 'the register stays valid while playing');
    assert.equal(refused(JSON.parse(JSON.stringify(played))).refused, false, 'and the saved career opens again');
    pass('the repaired career plays 6 weeks and opens again from its own save');

    /* ---- 2. other counts an old version could leave, each read the same way by today's game */
    const apple = (count: unknown, shares: number) => oldCareer([{ ...julyStock('stk_apple', 1, 190), outstandingShares: count }], [{ stockId: 'stk_apple', shares, averageCost: 190, totalInvested: 190 * shares }]);
    const ceiling = getStockMaximumOutstandingShares({ id: 'stk_apple' });
    const shapes: Array<[string, unknown, number, number]> = [
        ['zero with a holder (blank count, June-July)', 0, 5, base('stk_apple')],
        ['null with a holder (a blank count in JSON)', null, 5, base('stk_apple')],
        ['above the issuance ceiling (1.0.22-1.0.23 issued without one)', ceiling * 2, 1_000, ceiling],
        ['a fractional count', base('stk_apple') + 0.4, 10, base('stk_apple')],
    ];
    for (const [label, count, shares, expected] of shapes) {
        const result = refused(apple(count, shares));
        assert.equal(result.refused, false, `${label}: opens (was refused: ${result.codes.join(',')})`);
        const career = migratePlayerSave(structuredClone(apple(count, shares)));
        assert.equal(career.stocks.find(s => s.id === 'stk_apple')!.outstandingShares, expected, `${label}: takes the count the game reads`);
        assert.equal(career.portfolio.find(p => p.stockId === 'stk_apple')!.shares, shares, `${label}: the holding is untouched`);
        assert.equal((career.flags.legacyStockCountRepairs as any).stk_apple.originalCount, String(count), `${label}: the original is recorded`);
        pass(`${label}: opens with count ${expected}, holding ${shares} untouched`);
    }

    /* ---- 3. real contradictions stay refused, with the original register untouched in the refusal */
    const tooMany = apple(2, ceiling + 1);
    const tooManyResult = refused(tooMany);
    assert.equal(tooManyResult.refused, true, 'a holding above every count the game reads is still refused');
    assert.equal(tooManyResult.raw.stocks[0].outstandingShares, 2, 'and the refusal carries the original count, not an adopted one');
    const duplicate = oldCareer([julyStock('stk_apple', 2, 190)], [
        { stockId: 'stk_apple', shares: 1, averageCost: 190, totalInvested: 190 }, { stockId: 'stk_apple', shares: 1, averageCost: 190, totalInvested: 190 }]);
    assert.ok(refused(duplicate).codes.some(code => code.startsWith('DUPLICATE_HOLDING')), 'two records of one holding are still refused');
    const unknown = oldCareer([julyStock('stk_apple', 2, 190)], [{ stockId: 'stk_gone', shares: 3, averageCost: 10, totalInvested: 30 }]);
    assert.ok(refused(unknown).codes.some(code => code.startsWith('MISSING_STOCK')), 'a holding of an unknown company is still refused');
    pass('real contradictions (holding above any count, duplicate holding, unknown company) are still refused, originals kept');

    /* ---- 4. a career of today's game is not touched */
    const today = migratePlayerSave({ ...structuredClone(INITIAL_PLAYER), id: 'today', name: 'Today', age: 18, currentWeek: 1 } as Player);
    const none = adoptLegacyStockCounts(today);
    assert.equal(none.input, today, 'the same object comes back');
    assert.deepEqual(none.repairs, {}, 'with no repair');
    assert.equal(today.flags.legacyStockCountRepairs, undefined, 'and no record in its flags');
    const generated = oldCareer([{ id: 'stk_custom_studio', symbol: 'CSTM', name: 'Custom', sector: 'MEDIA', price: 12, volatility: 0.03, dividendYield: 0,
        outstandingShares: 300_000_123, priceHistory: [12], lastDividendPayoutWeek: 0 }], [{ stockId: 'stk_custom_studio', shares: 7, averageCost: 12, totalInvested: 84 }]);
    const custom = migratePlayerSave(structuredClone(generated));
    assert.equal(custom.stocks.find(s => s.id === 'stk_custom_studio')!.outstandingShares, 300_000_123, 'a company outside the catalog keeps its own count');
    assert.equal((custom.flags.legacyStockCountRepairs as any)?.stk_custom_studio, undefined, 'and is not recorded as repaired');
    pass("today's careers and companies outside the catalog are not touched");

    console.log('PASS audit:old-save-shapes');
}

main().catch(error => { console.error('FAIL audit:old-save-shapes', error); process.exit(1); });
