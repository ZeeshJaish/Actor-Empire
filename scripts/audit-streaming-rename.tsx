/**
 * A new name for the player's streaming service (Zeesh, 2026-12-03: "change the name of the streaming service … it
 * gonna cost us money and also we gonna hit social and news buzz either positive or negative. it might vary"):
 *  - the cost: $5M plus $1 a subscriber, up to $150M, from the treasury; the next waits a year;
 *  - the rules: 2 to 32 characters, not the name it has, not a rival's;
 *  - the slug (the company's id) never changes, so deals and rights keep pointing at it;
 *  - how it lands is rolled once (the same rename always lands the same way), leaning on size, age and bad patches;
 *  - next week's news says how it landed: loved, split, or panned, with the old and the new name;
 *  - the buzz moves reputation, sign-ups and cancellations for 6 weeks, fading; a split one moves nothing;
 *  - the studio's Name tab: the box, the odds, the cost, a bar that waits for a valid name.
 * Run: npm run audit:streaming-rename (~2 s). Prints PASS lines; any failure throws.
 */
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { INITIAL_PLAYER, type Player } from '../types';
import { migratePlayerSave } from '../services/saveMigration';
import { getAbsoluteWeek } from '../services/legacyLogic';
import { createDefaultStreamingFoundingDraft, incorporateOwnedStreamingPlatform, saveStreamingFoundingDraft } from '../services/streamingFounding';
import { getStreamingBrandStudioView, renameStreamingPlatform } from '../services/streamingBrandStudio';
import {
    STREAMING_RENAME_BUZZ_WEEKS, STREAMING_RENAME_WAIT_WEEKS, getStreamingRenameBuzz, getStreamingRenameCost, getStreamingRenameOdds,
    rollStreamingRenameReaction,
} from '../services/streamingRenameBuzz';
import { collectOwnedStreamingPlatformFacts } from '../services/streamingPlatformNews';
import { normalizeOwnedStreamingPlatformState } from '../services/ownedStreamingPlatform';
import { StreamingBrandStudio } from '../components/streaming-transplant/StreamingBrandStudio';
import type { Brand } from '../components/streaming-transplant/StreamingBrandVisuals';

const started = performance.now();

/* ── a live service: Northstar+, $50M in the treasury, 2M subscribers ── */
const live = (() => {
    const base = migratePlayerSave({ ...structuredClone(INITIAL_PLAYER), id: 'rename', name: 'Rename Audit', age: 24, currentWeek: 10, money: 300_000_000 });
    const eligible: Player = { ...base, ownedStreamingPlatform: { ...base.ownedStreamingPlatform, lifecycle: 'ELIGIBLE', simulationSeed: 'owned-streaming:rename', milestoneKeys: ['streaming-launch-clearance'] } };
    const founded = incorporateOwnedStreamingPlatform(saveStreamingFoundingDraft(eligible, { ...createDefaultStreamingFoundingDraft(100), currentStep: 2, name: 'Northstar+' })).player;
    const platform = founded.ownedStreamingPlatform;
    const week = getAbsoluteWeek(founded.age, founded.currentWeek);
    return { ...founded, ownedStreamingPlatform: { ...platform, lifecycle: 'ACTIVE', treasuryCash: 50_000_000,
        launchCommit: { idempotencyKey: 'launch', committedAtAbsoluteWeek: week - 100 } as never,
        metrics: { ...platform.metrics, subscribers: 2_000_000 } } } as Player;
})();
const week = getAbsoluteWeek(live.age, live.currentWeek);
const identity = (player: Player) => player.ownedStreamingPlatform.identity!;
/* weeks on, across the year end (a year is 52 weeks: week 1 to 52) */
const later = (player: Player, weeks: number): Player => {
    const total = player.currentWeek - 1 + weeks;
    return { ...player, age: player.age + Math.floor(total / 52), currentWeek: (total % 52) + 1 };
};

/* ── the cost ── */
assert.deepEqual([0, 2_000_000, 40_000_000, 1_000_000_000].map(getStreamingRenameCost), [5_000_000, 7_000_000, 45_000_000, 150_000_000],
    '$5M plus $1 a subscriber, up to $150M');
console.log('PASS cost: $5M + $1 a subscriber (≤ $150M)');

/* ── the rules ── */
for (const [name, why] of [['N', /2 to 32/], ['  ', /2 to 32/], ['---', /2 to 32/], ['Northstar+', /the name you have/], ['netflix', /rival/], ['HBO Max', /rival/]] as const) {
    const result = renameStreamingPlatform(live, name);
    assert.ok(!result.changed, `"${name}" refused`);
    assert.match(result.message, why, `"${name}": ${result.message}`);
}
const tooLong = renameStreamingPlatform(live, 'A'.repeat(50));
assert.ok(tooLong.changed && identity(tooLong.player).name.length === 32, 'A long name is cut to 32');
console.log('PASS rules: 2–32 characters, a letter or digit, not the same name, not a rival’s; a long one is cut to 32');

/* ── a rename ── */
const renamed = renameStreamingPlatform(live, '  Nova   Stream ');
assert.ok(renamed.changed && renamed.reason === 'APPLIED', renamed.message);
const after = identity(renamed.player);
assert.equal(after.name, 'Nova Stream', 'Spaces tidied');
assert.equal(after.slug, identity(live).slug, 'The slug, the company’s id, stays');
assert.equal(after.previousName, 'Northstar+');
assert.equal(after.renamedAtAbsoluteWeek, week);
assert.ok(['WARM', 'MIXED', 'COLD'].includes(after.renameReaction!));
assert.equal(renamed.player.ownedStreamingPlatform.treasuryCash, 50_000_000 - 7_000_000, 'Paid now from the treasury: $7M for 2M subscribers');
assert.equal(renamed.player.money, live.money, 'The wallet is not touched');
const entry = renamed.player.ownedStreamingPlatform.eventLedger.at(-1)!;
assert.equal(entry.summary, 'Northstar+ became Nova Stream.');
assert.deepEqual([entry.metadata?.brandChange, entry.metadata?.previousName, entry.metadata?.newName, entry.metadata?.cost], ['NAME', 'Northstar+', 'Nova Stream', 7_000_000]);
const again = renameStreamingPlatform(renamed.player, 'Nova Stream');
assert.ok(!again.changed && again.reason === 'NO_CHANGE');
console.log(`PASS rename: Northstar+ → Nova Stream for $7M, slug kept, old name kept, landed ${after.renameReaction}`);

/* ── the save keeps it ── */
const reread = normalizeOwnedStreamingPlatformState(JSON.parse(JSON.stringify(renamed.player.ownedStreamingPlatform)), renamed.player.id).identity!;
assert.deepEqual([reread.name, reread.previousName, reread.renamedAtAbsoluteWeek, reread.renameReaction], [after.name, after.previousName, after.renamedAtAbsoluteWeek, after.renameReaction],
    'A saved and reloaded service keeps the new name, the old one, the week and the reaction');
console.log('PASS save: the rename survives a save and a load');

/* ── a year's wait ── */
const tooSoon = renameStreamingPlatform(later(renamed.player, 10), 'Orbit');
assert.ok(!tooSoon.changed && tooSoon.reason === 'WAIT');
assert.match(tooSoon.message, new RegExp(`${STREAMING_RENAME_WAIT_WEEKS - 10} weeks`));
assert.equal(getStreamingBrandStudioView(later(renamed.player, 10)).renameWaitWeeks, STREAMING_RENAME_WAIT_WEEKS - 10);
const yearOn = renameStreamingPlatform(later(renamed.player, STREAMING_RENAME_WAIT_WEEKS), 'Orbit');
assert.ok(yearOn.changed, yearOn.message);
console.log(`PASS wait: the next rename waits ${STREAMING_RENAME_WAIT_WEEKS} weeks`);

/* ── no money, no rename ── */
const poor = { ...live, ownedStreamingPlatform: { ...live.ownedStreamingPlatform, treasuryCash: 1_000_000 } } as Player;
const refused = renameStreamingPlatform(poor, 'Orbit');
assert.ok(!refused.changed && refused.reason === 'INSUFFICIENT_TREASURY');
assert.match(refused.message, /costs \$7M; the treasury has \$1M/);
console.log('PASS money: short of the cost, nothing changes');

/* ── the odds lean ── */
const small = getStreamingRenameOdds({ subscribers: 300_000, weeksLive: 20, publicTrust: 70, recentCrisis: false });
const big = getStreamingRenameOdds({ subscribers: 80_000_000, weeksLive: 400, publicTrust: 80, recentCrisis: false });
const bruised = getStreamingRenameOdds({ subscribers: 30_000_000, weeksLive: 200, publicTrust: 40, recentCrisis: true });
const unlaunched = getStreamingRenameOdds({ subscribers: 0, weeksLive: null, publicTrust: 70, recentCrisis: false });
for (const odds of [small, big, bruised]) assert.ok(Math.abs(odds.warm + odds.mixed + odds.cold - 1) < 1e-9 && odds.warm > 0 && odds.cold > 0, 'Every outcome possible');
assert.ok(small.warm > small.cold && big.cold > big.warm, 'Small and new lean warm; big and old lean cold');
assert.ok(bruised.warm > getStreamingRenameOdds({ subscribers: 30_000_000, weeksLive: 200, publicTrust: 80, recentCrisis: false }).warm, 'A bad patch makes a fresh start warmer');
assert.ok(!unlaunched.live && unlaunched.mixed === 1, 'Before launch: quiet');
const standing = { subscribers: 2_000_000, weeksLive: 100, publicTrust: 70, recentCrisis: false };
assert.equal(rollStreamingRenameReaction(standing, 'seed', 500, 'Nova'), rollStreamingRenameReaction(standing, 'seed', 500, 'Nova'), 'Same rename, same reaction');
const spread = { WARM: 0, MIXED: 0, COLD: 0 };
for (let i = 0; i < 600; i += 1) spread[rollStreamingRenameReaction(standing, `seed-${i}`, 500, 'Nova')] += 1;
assert.ok(spread.WARM > 150 && spread.COLD > 60 && spread.MIXED > 60, `It varies: ${JSON.stringify(spread)}`);
console.log(`PASS odds: small ${Math.round(small.warm * 100)}% loved / big ${Math.round(big.cold * 100)}% panned; 600 rolls ${JSON.stringify(spread)}`);

/* ── the buzz ── */
const warm = { renamedAtAbsoluteWeek: 100, renameReaction: 'WARM' as const };
const cold = { renamedAtAbsoluteWeek: 100, renameReaction: 'COLD' as const };
assert.equal(getStreamingRenameBuzz(warm, 100).reputationDelta, 0, 'Nothing the week of the rename: the world hears next week');
assert.equal(getStreamingRenameBuzz(warm, 101).reputationDelta, 6);
assert.ok(getStreamingRenameBuzz(warm, 101).acquisitionRateDelta > getStreamingRenameBuzz(warm, 104).acquisitionRateDelta, 'It fades');
assert.equal(getStreamingRenameBuzz(warm, 100 + STREAMING_RENAME_BUZZ_WEEKS + 1).reputationDelta, 0, 'Gone after 6 weeks');
assert.ok(getStreamingRenameBuzz(cold, 101).reputationDelta < 0 && getStreamingRenameBuzz(cold, 101).churnRateDelta > 0 && getStreamingRenameBuzz(cold, 101).acquisitionRateDelta < 0, 'Panned: lower reputation and sign-ups, more cancellations');
assert.equal(getStreamingRenameBuzz({ renamedAtAbsoluteWeek: 100, renameReaction: 'MIXED' }, 101).reputationDelta, 0, 'Split: nothing moves');
console.log('PASS buzz: next week ±6 reputation, fading to nothing in 6 weeks; panned also costs cancellations');

/* ── next week's news ── */
const forced = (reaction: 'WARM' | 'MIXED' | 'COLD'): Player => {
    const platform = renamed.player.ownedStreamingPlatform;
    const ledger = platform.eventLedger.map(item => (item === platform.eventLedger.at(-1) ? { ...item, metadata: { ...item.metadata, reaction } } : item));
    return { ...renamed.player, ownedStreamingPlatform: { ...platform, eventLedger: ledger, identity: { ...platform.identity!, renameReaction: reaction } } };
};
const news = (player: Player) => collectOwnedStreamingPlatformFacts(player, week, week + 1).filter(fact => /RENAME/.test(fact.type));
const [loved] = news(forced('WARM'));
const [split] = news(forced('MIXED'));
const [panned] = news(forced('COLD'));
assert.deepEqual([loved?.type, split?.type, panned?.type], ['PLATFORM_RENAME_PRAISED', 'PLATFORM_RENAMED', 'PLATFORM_RENAME_PANNED']);
assert.equal(loved.headline, 'Northstar+ is now Nova Stream, and fans love it');
assert.equal(split.headline, 'Northstar+ is now Nova Stream');
assert.equal(panned.headline, 'Northstar+ is now Nova Stream, and fans are not happy');
assert.ok([loved, split, panned].every(fact => fact.importance === 'HIGH'), 'Big news: News, X and Instagram');
const beforeLaunch = { ...renamed.player, ownedStreamingPlatform: { ...renamed.player.ownedStreamingPlatform, launchCommit: null } } as Player;
assert.equal(news(beforeLaunch).length, 0, 'Before launch: no story');
console.log(`PASS news: "${loved.headline}" / "${split.headline}" / "${panned.headline}"`);

/* ── the studio's Name tab ── */
const brand: Brand = { name: 'Northstar+', markId: 'BOLT', customMark: null, hue: 214, sat: 80, accentHue: 30, typeId: 'GROTESK', lockupId: 'SIDE' } as Brand;
const nameTab = renderToStaticMarkup(createElement(StreamingBrandStudio, {
    brand, view: { ...getStreamingBrandStudioView(live), look: null }, initialTab: 'NAME',
    ident: { soundIdentKey: 'PULSE', packageId: 'STANDARD' }, identLocks: {}, frontPage: { currentId: 'cinema', layouts: [] },
    onApplyLook: () => ({ ok: true, message: '' }), onApplyIdent: () => ({ ok: true, message: '' }), onRename: () => ({ ok: true, message: '' }), onClose: () => undefined,
}));
assert.match(nameTab, />Look<[\s\S]*>Name<[\s\S]*>Ident<[\s\S]*>Front page</, 'Four tabs, Name second');
assert.match(nameTab, /aria-label="New name for your service"/);
assert.match(nameTab, /HOW PEOPLE MAY TAKE IT[\s\S]*Love it[\s\S]*Split[\s\S]*Miss the old/);
assert.match(nameTab, /YOUR NAME[\s\S]*Type a new name above/, 'The bar waits for a name');
const waiting = renderToStaticMarkup(createElement(StreamingBrandStudio, {
    brand, view: { ...getStreamingBrandStudioView(later(renamed.player, 3)), look: null }, initialTab: 'NAME',
    ident: { soundIdentKey: 'PULSE', packageId: 'STANDARD' }, identLocks: {}, frontPage: { currentId: 'cinema', layouts: [] },
    onApplyLook: () => ({ ok: true, message: '' }), onApplyIdent: () => ({ ok: true, message: '' }), onRename: () => ({ ok: true, message: '' }), onClose: () => undefined,
}));
assert.match(waiting, /Next rename in 49 weeks/);
assert.match(waiting, /Was <b>Northstar\+<\/b>/);
console.log('PASS studio: Name tab with the box, the odds and the bar; after a rename it says when the next can come');

console.log(`ALL PASS (${Math.round(performance.now() - started)} ms)`);
