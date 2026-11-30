/* Week-speed Phase 3b (26 Nov 2026): finished things at rest. What is written up or given up, and what stays exactly as it was:
   - the text pages keep every character (textPages.ts), the highlights every row (highlightPages.ts);
   - a rival film at rest keeps what is read of it, gives up only its working records, and its bookings' people stay known;
   - a film that is in cinemas, unsettled, recent, or mentioned by the player's own records stays whole;
   - a past film leaves the registry and the catalogue, the press names, the studio counts and the titles a save keeps are the
     same; an heir's clock moves it exactly as it moves a production; nothing is written twice; its notes read back;
   - a company that wound down keeps the concepts a buyer inherits, and only after two years;
   - the v6 save cuts and gives back all of it exactly.
   FINISHED_FIXTURES=<dir of .json careers> runs the same on real careers. */
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { INITIAL_PLAYER, type Player } from '../types';
import { compactPlayerForPersistence } from '../services/saveCompaction';
import { migratePlayerSave } from '../services/saveMigration';
import { collectReferencedNpcIds } from '../services/npcRetention';
import { getHistoricalCatalogueTitles } from '../services/historicalCatalogue';
import { createIndustryMediaClaimNames } from '../services/industryWorld/industryMediaClaims';
import { rebaseWorldForLegacy } from '../services/legacyWorldClock';
import { getAbsoluteWeek } from '../services/legacyLogic';
import { appendLines, oneByteLine, wholeLine } from '../services/textPages';
import { HIGHLIGHT_PAGE_ROWS, readLegacyHighlights, shelveHighlights } from '../services/highlightPages';
import { closedStudioConceptsAreUnread, dropRestedBookings, isClosedStudioReadyToRest, isProductionReadyToRest, isProductionSettled, readCinemaRuns, restClosedStudio, restEcosystemMemories, restProduction } from '../services/finishedAtRest';
import { isPastFilmProduction, normalizePastFilms, readPastFilmNotes, readPastFilms, readStudioPastFilmIds, shelvePastFilms, writePastFilm } from '../services/pastFilms';
import { compactIndustryIntelligenceState } from '../services/industryIntelligence/industryIntelligenceState';
import { assembleCareer, createV6RecordEncoder, cutCareer, decodeV6Record, v6RecordName } from '../services/saveV6/records';

let pass = 0, fail = 0;
const check = (name: string, run: () => void) => { try { run(); pass += 1; console.log(`PASS ${name}`); } catch (error) { fail += 1; console.log(`FAIL ${name}: ${error instanceof Error ? error.message.slice(0, 400) : error}`); } };
const clone = <T>(value: T): T => structuredClone(value);

/* ---------- text pages and highlights ---------- */
check('a line keeps every character and is one byte a character', () => {
    for (const text of ['plain', 'a\\b', 'It’s “quoted” — ok', '\\u2019 typed by hand', 'emoji 😀 and \ud800 alone', 'ÿé¡', '\\\\\\', ''] ) {
        const line = oneByteLine(text); assert.equal(wholeLine(line), text); assert.ok(![...line].some(ch => ch.charCodeAt(0) > 255), text);
    }
});
check('pages fill up and only the last one changes', () => {
    let pages: string[] = []; const all: string[] = [];
    for (let i = 0; i < 37; i += 1) { const lines = Array.from({ length: i % 5 }, (_, k) => `row ${i}.${k}`); all.push(...lines); const before = pages.slice(0, -1); pages = appendLines(pages, lines, 10); assert.deepEqual(pages.slice(0, before.length), before); }
    assert.deepEqual(pages.flatMap(page => page.split('\n')), all); assert.ok(pages.slice(0, -1).every(page => page.split('\n').length === 10));
});
const highlight = (over: any): any => { const row = { year: 30, week: 4, title: 'Won an award', kind: 'LOG', tone: 'positive', ...over }; const absoluteWeek = (row.year - 1) * 52 + row.week - 1; return { id: `${row.kind}_log_3_${row.title}_${row.year}_${row.week}`, absoluteWeek, ...row }; };
const oddRows = [
    highlight({}), highlight({ impact: 'HIGH' }), highlight({ kind: 'NEWS', id: 'NEWS_news_17_30_4', title: '“Neon Saints” — a hit', impact: 'HIGH' }), highlight({ id: 'LOG_log_3_another text_30_4' }),
    highlight({ title: 'a tab\tinside', id: 'LOG_log_1_a tab\tinside_30_4' }), highlight({ title: 'two\nlines' }), { id: 'odd', absoluteWeek: 3, title: 'no kind', source: 'LOG', year: 1, week: 4 }, highlight({ kind: 'MESSAGE', tone: 'neutral', impact: undefined }), highlight({ extra: 1 }), highlight({ absoluteWeek: 7 }),
    highlight({ id: 'NEWS__30_4', kind: 'NEWS' }), highlight({ id: 'x' }), highlight({ title: '', id: 'LOG_log_3__30_4' }),
];
check('every highlight comes back exactly, the odd ones too', () => {
    const rows = oddRows.map((row, i) => ({ ...row, n: undefined, ...(i ? {} : {}) })); rows.forEach(row => { delete (row as any).n; });
    const { live, pages } = shelveHighlights(rows as any, undefined, 1e6); assert.equal(live.length, 0);
    const back = readLegacyHighlights({ legacyHighlights: live, legacyHighlightPages: pages });
    assert.deepEqual(JSON.parse(JSON.stringify(back)), JSON.parse(JSON.stringify(rows)));
});
check('highlights are written up once, oldest first, and read newest first', () => {
    let all: any[] = [], live: any[] = [], pages: any;
    for (let week = 0; week < 900; week += 1) { const row = { ...highlight({ title: `Week ${week}`, year: 18 + Math.floor(week / 52), week: week % 52 + 1 }) }; row.id = `LOG_log_0_${row.title}_${row.year}_${row.week}`; all = [row, ...all]; live = [row, ...live]; ({ live, pages } = shelveHighlights(live, pages, row.absoluteWeek - 104)); }
    assert.equal(live.length, 105); assert.equal(pages.length, Math.ceil((900 - 105) / HIGHLIGHT_PAGE_ROWS)); assert.deepEqual(readLegacyHighlights({ legacyHighlights: live, legacyHighlightPages: pages }), all);
    assert.deepEqual(shelveHighlights(live, pages, 0), { live, pages });
});

/* ---------- a small world of rival films ---------- */
const NOW = getAbsoluteWeek(40, 14); // a multiple of 13
assert.equal(NOW % 13, 0);
const film = (n: number, over: any = {}): any => {
    const key = `f${String(n).padStart(6, '0')}`, released = over.released ?? NOW - 300 + n;
    const { released: _r, ...rest } = over;
    return {
        id: `studio_ai_production_${key}`, canonicalProjectId: `studio_ai_project_${key}`, title: `Film ${n}`, projectType: n % 3 ? 'MOVIE' : 'SERIES', genre: 'DRAMA', producerStudioId: n % 2 ? 'PARAMOUNT' : 'SONY_PICTURES',
        source: 'STUDIO_INDEPENDENT', status: 'RELEASED', productionCalendar: { preProductionWeeks: 4, productionWeeks: 8, postProductionWeeks: 6, totalWeeks: 18, focusWindowWeeks: 12, elapsedWeeks: 18, startedAbsoluteWeek: released - 20 },
        budgetMillions: 20 + n, paidMillions: 20 + n, talentBookingIds: [`talent:studio_ai_project_${key}:ACTOR:npc_${n}`], writerSource: 'NPC_WRITER', writerId: 'writer_npc_a', writerName: 'Zoë “Z” Ekong', writerSkill: 70,
        studioAiExecution: {
            schemaVersion: 1, source: 'STUDIO_INDEPENDENT', slateCommitmentId: `slate_${key}`, fingerprintId: `fp_${key}`, fingerprintSnapshot: { id: `fp_${key}` }, originalProducerStudioId: 'PARAMOUNT', controllerAtLastProgression: 'AI',
            selectedReleaseMode: 'WIDE_THEATRICAL', publicReleaseStrategy: 'THEATRICAL', plannedReleaseAbsoluteWeek: released, releaseBlockedReason: 'NONE', talentSelected: true,
            talent: { leadActorId: `npc_${n}`, leadActorName: `Actor ${n}`, directorId: 'celeb_dir_4', directorName: 'M. Scorsesi', packageScore: 81, estimatedCostMillions: 0.5, writerId: 'writer_npc_a', writerName: 'Z', upfrontFeesMillions: { actor: 1, director: 1, writer: 1 }, talentParticipation: { schemaVersion: 1, contracts: [], processedReceiptKeys: ['k'] } },
            finalQuality: { creativeQuality: 34.06, executionQuality: 57.98, commercialPotential: 48.27, prestigePotential: 62.9, downsideRisk: 39.16 },
            result: { ...(over.pending ? { cinemaSettlement: 'WEEKLY_PENDING' } : { cinemaSettlement: 'WEEKLY_CLOSED' }), releasedAtAbsoluteWeek: released, theatricalGrossMillions: 5.921, streamingValueMillions: 0, studioReceiptsMillions: 2.842, productionSpendMillions: 4.79, marketingSpendMillions: 0.383, netResultMillions: -2.388, rating: 4.8, outcome: 'FLOP' },
            problems: [{ id: 'p' }], paidMilestoneIds: ['DELIVERY'], processedKeys: ['a', 'b'], holdStartedAtAbsoluteWeek: null, nextReviewAbsoluteWeek: released, lastProgressedAbsoluteWeek: released,
        },
        studioAiSlateCommitmentId: `slate_${key}`, industryContentFingerprintId: `fp_${key}`, createdAtAbsoluteWeek: released - 20, updatedAtAbsoluteWeek: released, ...rest,
    };
};
const booking = (production: any): any => ({ id: production.talentBookingIds[0], npcId: production.studioAiExecution.talent.leadActorId, role: 'ACTOR', projectId: production.canonicalProjectId, projectOwner: 'INDUSTRY_PRODUCTION', producerStudioId: production.producerStudioId, startAbsoluteWeek: 1, endAbsoluteWeek: 2, status: 'RELEASED', releasedAtAbsoluteWeek: production.updatedAtAbsoluteWeek });
const noRuns = { open: new Set<string>(), closed: new Set<string>() };
const films = Array.from({ length: 40 }, (_, n) => film(n));
const worldOf = (list: any[]): any => ({ ...clone(INITIAL_PLAYER.world), projects: [], studios: {}, platforms: {}, industryProductions: Object.fromEntries(list.map(item => [item.id, item])), talentBookings: list.map(booking) });
const career = (list: any[], over: any = {}): any => ({ ...clone(INITIAL_PLAYER), id: 'finished-test', age: 40, currentWeek: 14, ...over, world: { ...worldOf(list), ...(over.world || {}) } });

check('a film rests half a year after its last week, when its run is over and settled', () => {
    assert.ok(isProductionReadyToRest(film(1, { released: NOW - 27 }), NOW, noRuns)); assert.ok(!isProductionReadyToRest(film(1, { released: NOW - 26 }), NOW, noRuns));
    assert.ok(!isProductionReadyToRest(film(1, { pending: true }), NOW, noRuns)); assert.ok(isProductionReadyToRest(film(1, { pending: true }), NOW, { open: new Set(), closed: new Set([film(1).canonicalProjectId]) }));
    assert.ok(!isProductionReadyToRest(film(1), NOW, { open: new Set([film(1).canonicalProjectId]), closed: new Set() }));
    for (const over of [{ status: 'PRODUCTION' }, { source: 'PLATFORM_COMMISSION' }, { playerHandoff: { schemaVersion: 1 } }]) assert.ok(!isProductionReadyToRest(film(1, over), NOW, noRuns));
    const unmade = film(1); unmade.studioAiExecution.result = null; assert.ok(!isProductionReadyToRest(unmade, NOW, noRuns));
});
check('the cinema says which runs are over: its titles, and a released film still to be settled there', () => {
    const runs = readCinemaRuns({ cinemaMarket: { titles: { a: { closed: true }, b: { closed: false } } }, projects: [{ id: 'c', cinema: { settlementBasis: 'UNSETTLED_WEEKLY' } }, { id: 'a', cinema: { settlementBasis: 'UNSETTLED_WEEKLY' } }, { id: 'd' }] });
    assert.deepEqual([...runs.open].sort(), ['b', 'c']); assert.deepEqual([...runs.closed], ['a']);
});
check('a film at rest keeps its record and gives up its working records, once', () => {
    const whole = film(3), before = clone(whole), rest: any = restProduction(whole); assert.deepEqual(whole, before);
    for (const key of ['fingerprintSnapshot', 'underwriting']) assert.ok(!(key in rest.studioAiExecution)); for (const key of ['talentParticipation', 'upfrontFeesMillions']) assert.ok(!(key in rest.studioAiExecution.talent));
    assert.deepEqual([rest.talentBookingIds, rest.studioAiExecution.problems, rest.studioAiExecution.processedKeys, rest.studioAiExecution.paidMilestoneIds], [[], [], [], []]);
    const { talentBookingIds: _a, studioAiExecution: e1, ...top1 } = whole, { talentBookingIds: _b, studioAiExecution: e2, ...top2 } = rest; assert.deepEqual(top2, top1);
    for (const key of Object.keys(e2)) if (!['talent', 'problems', 'processedKeys', 'paidMilestoneIds'].includes(key)) assert.deepEqual(e2[key], e1[key], key);
    for (const key of Object.keys(e2.talent)) assert.deepEqual(e2.talent[key], e1.talent[key], key); assert.ok(!isProductionReadyToRest(rest, NOW, noRuns)); assert.deepEqual(restProduction(rest), rest);
});
check('a rested film loses its finished bookings only, and their people stay known', () => {
    const list = [booking(film(1)), { ...booking(film(2)), status: 'BOOKED' }, booking(film(5))]; const { kept, talentIds } = dropRestedBookings(list, new Set([list[0].id, list[1].id]));
    assert.deepEqual(kept.map(item => item.id), [list[1].id, list[2].id]); assert.deepEqual(talentIds, ['npc_1']); assert.equal(dropRestedBookings(list, new Set()).kept, list);
});
const saved = compactPlayerForPersistence(career(films)) as any;
check('a save lets them rest: light records, the people still referenced, the cinema and the mentioned ones whole', () => {
    const rest = Object.values<any>(saved.world.industryProductions); assert.equal(rest.length, 40); assert.ok(rest.every(item => item.studioAiExecution.processedKeys.length === 0 && item.talentBookingIds.length === 0));
    assert.equal(saved.world.talentBookings.length, 0); assert.equal(saved.world.pastBookedTalentIds.length, 40);
    const ids = collectReferencedNpcIds(saved as Player); for (let n = 0; n < 40; n += 1) assert.ok(ids.has(`npc_${n}`));
    const open: any = career(films, { world: { cinemaMarket: { schemaVersion: 0, titles: { [films[2].canonicalProjectId]: { titleId: films[2].canonicalProjectId, closed: false } }, weeks: [] } }, pastProjects: [{ id: 'mine', sourceProjectId: films[7].canonicalProjectId }] });
    let done: any; try { done = compactPlayerForPersistence(open); } catch (error) { throw new Error(`compaction refused: ${error}`); }
    for (const n of [2, 7]) { assert.deepEqual(done.world.industryProductions[films[n].id], films[n], `film ${n}`); assert.ok(done.world.talentBookings.some((item: any) => item.id === films[n].talentBookingIds[0])); }
    assert.equal(done.world.pastBookedTalentIds.length, 38);
});
check('a career with nothing finished is left as it is', () => { const young = [film(1, { released: NOW - 5 })]; const done: any = compactPlayerForPersistence(career(young)); assert.deepEqual(done.world.industryProductions[young[0].id], young[0]); assert.ok(!('pastBookedTalentIds' in done.world)); assert.ok(!('legacyHighlightPages' in done.flags)); });

/* ---------- past films ---------- */
const catalogue = (player: any) => getHistoricalCatalogueTitles(player);
const shelved = (player: any, week = NOW) => ({ ...player, world: shelvePastFilms(player, player.world, week) });
const mixed = [...films, film(50, { released: NOW - 60 }), film(51, { status: 'PRODUCTION' }), film(52, { universeId: 'u' }), film(53, { commissioningPlatformId: 'NETFLIX' }), film(54, { id: 'other_production', canonicalProjectId: 'other' }), film(55, { title: 'tab\there' })]
    .sort((left, right) => left.id.localeCompare(right.id));
check('past films leave the registry and the catalogue is the same, in the same order', () => {
    const player: any = career(mixed), after: any = shelved(player); assert.equal(readPastFilms(after.world.pastFilms).length, 40);
    assert.deepEqual(Object.keys(after.world.industryProductions).sort(), ['other_production', ...[50, 51, 52, 53, 55].map(n => film(n).id)].sort()); assert.deepEqual(catalogue(after), catalogue(player)); assert.ok(catalogue(player).length >= 40);
    assert.equal(after.world.talentBookings.length, player.world.talentBookings.length - 40); assert.equal(after.world.pastBookedTalentIds.length, 40);
});
check('the catalogue meets them in the registry order wherever they fall', () => {
    const list = [film(1), film(2, { released: NOW - 10 }), film(3), film(4, { released: NOW - 10 }), film(5)].sort((a, b) => a.id.localeCompare(b.id)); const player: any = career(list), after: any = shelved(player);
    assert.equal(readPastFilms(after.world.pastFilms).length, 3); assert.deepEqual(catalogue(after).map(title => title.id), catalogue(player).map(title => title.id)); assert.deepEqual(catalogue(after), catalogue(player));
});
check('the press still names them, and a studio still counts them', () => {
    const player: any = career(mixed), after: any = shelved(player); const a = createIndustryMediaClaimNames(player), b = createIndustryMediaClaimNames(after);
    for (const item of mixed) for (const id of [item.id, item.canonicalProjectId]) assert.equal(b.project(id), a.project(id));
    const count = (p: any, studio: string) => Object.values<any>(p.world.industryProductions).filter(item => item.producerStudioId === studio && !['DELIVERED', 'CANCELLED'].includes(item.status)).length + readStudioPastFilmIds(p.world.pastFilms, studio).length;
    for (const studio of ['PARAMOUNT', 'SONY_PICTURES']) assert.equal(count(after, studio), count(player, studio)); assert.ok(isPastFilmProduction(after.world.pastFilms, films[0].id)); assert.ok(!isPastFilmProduction(after.world.pastFilms, 'nope')); assert.ok(!isPastFilmProduction(undefined, films[0].id));
});
check('a save keeps the same titles of the world for them', () => {
    const projects = films.slice(0, 10).map(item => ({ id: item.canonicalProjectId, title: item.title, studioId: item.producerStudioId, year: 20, weekReleased: 1, genre: 'DRAMA' })); const player: any = career(mixed, { world: { projects } }), after: any = shelved(player);
    assert.deepEqual((compactPlayerForPersistence(after) as any).world.projects.map((p: any) => p.id), (compactPlayerForPersistence(player) as any).world.projects.map((p: any) => p.id));
});
check('only in its week, only once, and never what the player mentions', () => {
    const player: any = career(mixed, { flags: { ...clone(INITIAL_PLAYER.flags || {}), note: [films[4].canonicalProjectId, films[9].id] } }); assert.equal(shelvePastFilms(player, player.world, NOW + 1), player.world);
    const after: any = shelved(player); assert.equal(readPastFilms(after.world.pastFilms).length, 38); for (const n of [4, 9]) assert.deepEqual(after.world.industryProductions[films[n].id], films[n]);
    const again: any = shelved(after); assert.equal(again.world, after.world); const back = { ...after, world: { ...after.world, industryProductions: { ...after.world.industryProductions, [films[0].id]: films[0] } } }; assert.equal(readPastFilms((shelved(back) as any).world.pastFilms).length, 38);
    const next: any = shelved({ ...after, flags: {} }, NOW + 13); assert.equal(readPastFilms(next.world.pastFilms).length, 40);
});
check('their notes read back', () => {
    const after: any = shelved(career(mixed)); const notes = readPastFilmNotes(after.world.pastFilms); assert.equal(notes.size, 40); const note: any = notes.get(films[6].id), whole = films[6];
    assert.equal(note.budgetMillions, whole.budgetMillions); assert.equal(note.writerName, whole.writerName); assert.deepEqual(note.finalQuality, whole.studioAiExecution.finalQuality); assert.deepEqual(note.productionCalendar, whole.productionCalendar);
    const { talentParticipation: _p, upfrontFeesMillions: _f, ...people } = whole.studioAiExecution.talent; assert.deepEqual(note.talent, people); const { releasedAtAbsoluteWeek: _r, cinemaSettlement: _c, ...result } = whole.studioAiExecution.result; assert.deepEqual(note.result, result); assert.equal(note.selectedReleaseMode, 'WIDE_THEATRICAL');
});
check('a light record gives the same lines as a whole one', () => assert.deepEqual(writePastFilm(restProduction(films[3])), writePastFilm(films[3])));
check("an heir's clock moves a past film as it moves a production", () => {
    const player: any = career(mixed), after: any = shelved(player); for (const offset of [0, 52, 520, NOW + 10]) {
        const a: any = { ...player, age: 25, world: rebaseWorldForLegacy(player.world, offset) }, b: any = { ...after, age: 25, world: rebaseWorldForLegacy(after.world, offset) }; assert.deepEqual(catalogue(b), catalogue(a), `offset ${offset}`);
        const note: any = readPastFilmNotes(b.world.pastFilms).get(films[6].id), moved: any = a.world.industryProductions[films[6].id]; assert.equal(note.createdAtAbsoluteWeek, moved.createdAtAbsoluteWeek); assert.deepEqual(note.productionCalendar, moved.productionCalendar);
    }
});
check('a shelf from outside: odd ones are dropped, a good one is kept', () => { for (const odd of [null, 5, {}, { films: 'x' }, { films: [] }, { films: [1, null] }]) assert.equal(normalizePastFilms(odd), undefined); const good = (shelved(career(films)) as any).world.pastFilms; assert.deepEqual(normalizePastFilms(clone(good)), good); assert.deepEqual(readPastFilms(clone(good)), readPastFilms(good)); });
check('a career with past films opens and saves the same', () => {
    const after: any = shelved(career(mixed)); const open: any = migratePlayerSave(clone(after)); assert.deepEqual(open.world.pastFilms, after.world.pastFilms); assert.deepEqual(open.world.pastBookedTalentIds, after.world.pastBookedTalentIds);
    const kept: any = compactPlayerForPersistence(open); assert.deepEqual(kept.world.pastFilms, after.world.pastFilms); assert.deepEqual(catalogue(kept), catalogue(open));
});

/* ---------- closed studios and comparisons ---------- */
const concept = (id: string, week: number, lifecycle = 'SELECTED'): any => ({ id, ownerCompanyId: 'S', createdAtAbsoluteWeek: week, lifecycle, noveltySignature: id });
const closed = (over: any = {}, ai: any = {}): any => ({ id: 'S', name: 'S', ai: { status: 'CLOSED', controller: 'AI', lastProcessedAbsoluteWeek: NOW - 200, ledger: [{ id: 'l' }], events: [{ id: 'e' }], slate: { commitments: [{ id: 'c' }] }, lessons: [{ id: 'x' }], ...ai, intelligence: { seed: 's', momentum: 41, processedKeys: ['k'], shadowComparisons: [{ id: 'c' }], learning: { averageOutcomeByLane: { A: 1 }, capabilityProgress: {}, repetitionFatigue: 3, franchiseFatigue: 4, samples: [{}], processedEvidenceIds: ['e'] }, proposals: [{ id: 'p1', absoluteWeek: NOW - 220, contentFingerprintId: 'a', status: 'SHADOW' }, { id: 'p2', absoluteWeek: NOW - 220, contentFingerprintId: 'b', status: 'EXECUTED' }, { id: 'p3', absoluteWeek: NOW - 220, status: 'SHADOW' }], content: { selectedFingerprints: [concept('a', NOW - 220), concept('b', NOW - 220, 'COMMITTED')], universeBlueprints: [{ id: 'u' }], recentNoveltySignatures: ['a'], materializationKeys: ['m'] }, ...over } } });
const industry = (count: number): any => ({ studios: { S: closed(), T: { id: 'T', ai: { intelligence: { content: { selectedFingerprints: Array.from({ length: count }, (_, i) => concept(`t${i}`, NOW - 5)) } } } } }, platforms: {}, industryProductions: {} });
check('a company rests two years after its last week, only when it is final and in AI hands', () => {
    assert.ok(isClosedStudioReadyToRest(closed(), NOW)); for (const ai of [{ status: 'ACTIVE' }, { status: 'DORMANT' }, { controller: 'PLAYER' }, { lastProcessedAbsoluteWeek: NOW - 104 }]) assert.ok(!isClosedStudioReadyToRest(closed({}, ai), NOW), JSON.stringify(ai));
    assert.ok(!isClosedStudioReadyToRest(closed({ proposals: [{ id: 'n', absoluteWeek: NOW - 50 }] }), NOW)); assert.ok(!isClosedStudioReadyToRest(closed({ content: { ...closed().ai.intelligence.content, selectedFingerprints: [concept('n', NOW - 50)] } }), NOW));
});
check('it keeps the unmade concepts with the ideas about them, its record and its books', () => {
    const whole = closed(), before = clone(whole), rest: any = restClosedStudio(whole); assert.deepEqual(whole, before); const i = rest.ai.intelligence;
    assert.deepEqual(i.content.selectedFingerprints.map((x: any) => x.id), ['a']); assert.deepEqual(i.proposals.map((x: any) => x.id), ['p1']); assert.deepEqual([i.shadowComparisons, i.processedKeys, i.learning.samples, i.learning.processedEvidenceIds, i.content.recentNoveltySignatures, i.content.materializationKeys], [[], [], [], [], [], []]);
    assert.equal(i.momentum, 41); assert.deepEqual(i.learning.averageOutcomeByLane, { A: 1 }); assert.deepEqual(i.content.universeBlueprints, [{ id: 'u' }]); for (const key of ['ledger', 'events', 'slate', 'lessons']) assert.deepEqual(rest.ai[key], whole.ai[key]); assert.ok(!isClosedStudioReadyToRest(rest, NOW));
});
check('only when the industry has newer concepts, and no film in the making still needs one of its own', () => {
    assert.ok(closedStudioConceptsAreUnread(closed(), industry(192), NOW)); assert.ok(!closedStudioConceptsAreUnread(closed(), industry(191), NOW));
    const needs = { ...industry(300), industryProductions: { x: { status: 'TURNAROUND', studioAiExecution: { fingerprintId: 'b' } } } }; assert.ok(!closedStudioConceptsAreUnread(closed(), needs as any, NOW));
    const has = { ...industry(300), industryProductions: { x: { status: 'TURNAROUND', studioAiExecution: { fingerprintId: 'b', fingerprintSnapshot: { id: 'b' } } }, y: { status: 'RELEASED', studioAiExecution: { fingerprintId: 'b' } } } }; assert.ok(closedStudioConceptsAreUnread(closed(), has as any, NOW));
});
check('a saved planning memory keeps everything but the week-old comparisons', () => {
    const state: any = { schemaVersion: 1, companyId: 'S', companyKind: 'PRODUCTION_STUDIO', seed: 's', lastProcessedAbsoluteWeek: 9, nextDueAbsoluteWeek: {}, decisionCycleByLane: {}, momentum: 5, learning: { averageOutcomeByLane: {}, capabilityProgress: {}, repetitionFatigue: 1, franchiseFatigue: 2, samples: [], processedEvidenceIds: ['e'] }, proposals: [{ id: 'p', lane: 'FINANCE_REVIEW', absoluteWeek: 9, status: 'SHADOW' }], processedKeys: ['k'], shadowComparisons: [{ id: 'c', lane: 'FINANCE_REVIEW', proposalId: 'p' }], content: { selectedFingerprints: [], universeBlueprints: [], recentNoveltySignatures: ['n'], materializationKeys: ['m'] } };
    const done = compactIndustryIntelligenceState(state); assert.deepEqual(done.shadowComparisons, []); assert.equal(done.proposals.length, 1); assert.deepEqual(done.processedKeys, ['k']); assert.deepEqual(done.content.recentNoveltySignatures, ['n']); assert.deepEqual(done.learning.processedEvidenceIds, ['e']);
});

check("the local services keep their concepts and give up the two lists nobody reads", () => {
    const mind = (): any => ({ seed: 's', momentum: 7, processedKeys: ['k'], proposals: [{ id: 'p' }], shadowComparisons: [], learning: { repetitionFatigue: 1 }, nextDueAbsoluteWeek: { A: 4 }, content: { selectedFingerprints: [concept('a', 5)], universeBlueprints: [], recentNoveltySignatures: ['n'], materializationKeys: ['m'] } });
    const world: any = { schemaVersion: 1, operators: { A: { id: 'A', cashMillions: 5, intelligence: mind() }, B: { id: 'B' } }, markets: { IN: {} } }, before = clone(world), rest: any = restEcosystemMemories(world); assert.deepEqual(world, before);
    assert.deepEqual(rest.operators.A.intelligence, { ...mind(), proposals: [], content: { ...mind().content, recentNoveltySignatures: [] } }); assert.equal(rest.operators.B, world.operators.B); assert.equal(rest.markets, world.markets); assert.equal(restEcosystemMemories(rest), rest); assert.equal(restEcosystemMemories(undefined as any), undefined);
});

/* ---------- the v6 save ---------- */
const roundTrip = (value: any): any => { const enc = createV6RecordEncoder(); const byName = new Map(cutCareer(value).map(record => [v6RecordName(record.path), decodeV6Record(enc.encode(v6RecordName(record.path), record.kind, record.value))])); return assembleCareer((name: string) => byName.get(name)); };
check('the v6 save gives the pages and the shelf back exactly, in records of their own', () => {
    const pages = Array.from({ length: 30 }, (_, i) => `page ${i}\nline`); const value = { flags: { legacyHighlights: [], legacyHighlightPages: pages, x: 1 }, world: { pastFilms: { films: pages, notes: pages.slice(0, 3) }, pastBookedTalentIds: ['a'] } };
    assert.deepEqual(roundTrip(value), value); const names = cutCareer(value).map(record => v6RecordName(record.path)); assert.ok(names.some(name => name.includes('legacyHighlightPages') && name.endsWith(',3]'))); assert.ok(names.some(name => name.includes('pastFilms') && name.includes('films",3')));
});

/* ---------- real careers ---------- */
const dir = process.env.FINISHED_FIXTURES;
if (dir && existsSync(dir)) for (const file of readdirSync(dir).filter(name => name.endsWith('.json'))) check(`${file}: the same on a real career`, () => {
    const player: any = migratePlayerSave(JSON.parse(readFileSync(join(dir, file), 'utf8'))), week = getAbsoluteWeek(player.age, player.currentWeek); const size = (value: unknown) => JSON.stringify(value).length / 1e6;
    const past: any = { ...player, world: shelvePastFilms(player, player.world, week, 1) }; assert.deepEqual(catalogue(past), catalogue(player)); const a = createIndustryMediaClaimNames(player), b = createIndustryMediaClaimNames(past); for (const item of Object.values<any>(player.world.industryProductions || {})) assert.equal(b.project(item.canonicalProjectId), a.project(item.canonicalProjectId));
    const offset = 900, c: any = { ...player, age: 20, world: rebaseWorldForLegacy(player.world, offset) }, d: any = { ...past, age: 20, world: rebaseWorldForLegacy(past.world, offset) }; assert.deepEqual(catalogue(d), catalogue(c));
    const one: any = compactPlayerForPersistence(player), two: any = compactPlayerForPersistence(past); assert.deepEqual(two.world.projects.map((p: any) => p.id), one.world.projects.map((p: any) => p.id)); assert.deepEqual((two.flags.extraNPCs || []).map((n: any) => n.id), (one.flags.extraNPCs || []).map((n: any) => n.id));
    const rows = (flags: any) => readLegacyHighlights(flags).map(row => `${row.absoluteWeek}|${row.id}`).sort(); const all = new Map<string, any>(); for (const row of player.flags?.legacyHighlights || []) all.set(row.id, row); const got = new Set(rows(one.flags)); for (const row of all.values()) assert.ok(got.has(`${row.absoluteWeek}|${row.id}`), `a highlight was lost: ${row.id}`);
    assert.deepEqual(roundTrip(JSON.parse(JSON.stringify(two))), JSON.parse(JSON.stringify(two)));
    for (const production of Object.values<any>(player.world.industryProductions || {})) if (isProductionSettled(production, week, readCinemaRuns(player.world), 104)) assert.deepEqual(writePastFilm(restProduction(production)), writePastFilm(production));
    console.log(`  ${file}: past films ${readPastFilms(two.world.pastFilms).length}, productions ${size(player.world.industryProductions).toFixed(1)} -> ${size(two.world.industryProductions).toFixed(1)} + ${size(two.world.pastFilms || {}).toFixed(1)} MB, bookings ${size(player.world.talentBookings || []).toFixed(1)} -> ${size(two.world.talentBookings).toFixed(1)}, highlights ${size(player.flags?.legacyHighlights || []).toFixed(1)} -> ${(size(two.flags.legacyHighlights) + size(two.flags.legacyHighlightPages || [])).toFixed(1)}`);
});
console.log(`FINISHED-AT-REST: ${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
