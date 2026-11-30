import assert from 'node:assert/strict';
import { INITIAL_PLAYER, type Commitment, type Player, type SeasonEpisodeRatings } from '../types';
import { migratePlayerSave } from '../services/saveMigration';
import { processGameWeek } from '../services/gameLoop';
import { generateEpisodeRatings, getEpisodeRatingsGameplayImpact, summarizeEpisodeRatings } from '../services/episodeRatings';
import { buildEpisodeDepthInput, generateEpisodeDepthSeason, getAskMatchedShares, getEpisodeKinds } from '../services/episodeDepth';

/*
 * Episode depth (30 Nov 2026): a series' episodes come out of its money bars, its script and its genre, and the season's
 * rating comes out of its episodes. Checks the real premiere (processGameWeek), Season 2's memory, the renewal rule on
 * older seasons, and that the same season comes out the same.
 */

let passed = 0;
const check = (label: string, fn: () => void | Promise<void>) => async () => {
    await fn();
    passed += 1;
    console.log(`PASS ${label}`);
};

const fresh = (): Player => {
    const player = migratePlayerSave({ ...structuredClone(INITIAL_PLAYER), id: 'episode-depth-audit', name: 'Zed Auditor', age: 30, currentWeek: 1 });
    return { ...player, energy: { current: 100, max: 100 }, flags: { ...player.flags, weeklyBaseEnergyRemaining: 100, bonusEnergyBank: 0 } };
};

const seriesJob = (id: string, over: Record<string, unknown> = {}, stats: Record<string, unknown> = {}): Commitment => ({
    careerBalanceVersion: 1, careerRewardPacingVersion: 1,
    id,
    name: 'Iron Crown',
    type: 'JOB',
    energyCost: 0,
    income: 0,
    payoutType: 'LUMPSUM',
    projectPhase: 'AWAITING_RELEASE',
    phaseWeeksLeft: 1,
    totalPhaseDuration: 1,
    promotionalBuzz: 30,
    projectDetails: {
        title: 'Iron Crown',
        sourceScriptId: `script_${id}`,
        type: 'SERIES',
        subtype: 'STANDALONE',
        genre: 'FANTASY',
        format: 'LIVE_ACTION',
        budgetTier: 'MID',
        estimatedBudget: 60_000_000,
        episodes: 10,
        tone: 75,
        pacing: 'MODERATE',
        studioId: 'npc_studio_depth',
        description: 'A crown nobody wants.',
        directorName: 'Ada Penn',
        directorId: 'npc_director',
        castList: [
            { id: 'npc_lead', name: 'Mara Quill', role: 'Lead', isPlayer: false, image: '', type: 'ACTOR', roleType: 'LEAD', actorId: 'npc_lead' },
        ],
        releaseStrategy: 'STREAMING_ONLY',
        hiddenStats: { qualityScore: 72, rawHype: 45, scriptQuality: 72, castingStrength: 65, directorQuality: 70, backendPct: 0, lockedFinances: true, finalCutRoll: 0, ...stats },
        ...over,
    },
} as unknown as Commitment);

const premiere = async (job: Commitment): Promise<{ rating: number; ratings: SeasonEpisodeRatings[] }> => {
    const start = fresh();
    const after = (await processGameWeek({ ...start, commitments: [...start.commitments, job] })).player;
    const row: any = [...(after.activeReleases || []), ...(after.pastProjects || [])].find(item => item.id === job.id);
    assert.ok(row, `${job.id}: it premiered`);
    const ratings: SeasonEpisodeRatings[] = row.projectDetails?.episodeRatings || row.episodeRatings || [];
    assert.ok(ratings.length === 1, `${job.id}: one season of ratings`);
    /* the title's rating drifts by up to 0.05 a week once it is out (an older rule, films too); the season card keeps the premiere's */
    assert.ok(Math.abs(Number(row.imdbRating) - ratings[0].averageRating) <= 0.051, `${job.id}: the title starts at its season's rating (${row.imdbRating} vs ${ratings[0].averageRating})`);
    return { rating: ratings[0].averageRating, ratings };
};

const average = (season: SeasonEpisodeRatings) => season.episodes.reduce((sum, item) => sum + item.rating, 0) / season.episodes.length;

const tests = [
    check('D1 untouched bars: the season rates what its quality gives today, episodes shaped by the script', async () => {
        const { rating, ratings } = await premiere(seriesJob('d1'));
        const season = ratings[0];
        assert.equal(typeof season.depthBase, 'number', 'the base is kept');
        assert.ok(Math.abs(rating - Number(season.depthBase)) <= 0.051, `untouched = today (${rating} vs ${season.depthBase})`);
        assert.ok(Math.abs(average(season) - rating) <= 0.051, 'the episodes average to the title rating');
        assert.ok(season.episodes.every(item => item.kind), 'every episode has a kind');
        assert.ok(!season.depthPanned, 'an untouched season is never panned');
        assert.equal(season.episodes[0].kind, 'PILOT');
        assert.equal(season.episodes[season.episodes.length - 1].kind, 'FINALE');
        assert.ok(season.episodes.some(item => item.kind === 'BIG'), 'a fantasy season has a big episode');
        /* even money in a CGI fantasy: the battles get less than they ask, so they read weaker than the talk episodes */
        const meanOf = (kind: string) => { const rows = season.episodes.filter(item => item.kind === kind); return rows.reduce((sum, item) => sum + item.rating, 0) / Math.max(1, rows.length); };
        assert.ok(meanOf('BIG') <= meanOf('STORY') - 0.2, `untouched battles look cheaper (${meanOf('BIG').toFixed(2)} vs ${meanOf('STORY').toFixed(2)})`);
    }),
    check('D2 big episodes and finale starved: two mistakes stack, the season is panned', async () => {
        const probe = seriesJob('d2');
        const input = buildEpisodeDepthInput(fresh(), probe, 7.5)!;
        const kinds = getEpisodeKinds(input);
        const shares = kinds.map(kind => (kind === 'BIG' || kind === 'FINALE' ? 0.02 : 1));
        const { rating, ratings } = await premiere(seriesJob('d2', { episodeBudgetShares: shares }));
        const season = ratings[0];
        assert.ok(rating <= Number(season.depthBase) - 0.8, `two stacked mistakes go past -0.7 (${rating} vs ${season.depthBase})`);
        assert.ok(rating >= Number(season.depthBase) - 1.5 - 1e-9, 'never more than 1.5');
        assert.equal(season.depthPanned, true, 'the season is marked panned');
        assert.equal(season.episodes[season.episodes.length - 1].why, 'FINALE_LETDOWN', 'a starved finale says so');
        assert.ok(season.episodes.some(item => item.why === 'BIG_CHEAP'), 'a big episode says it looked cheap');
        assert.ok(season.episodes.every(item => item.rating >= rating - 3.01), 'no episode more than 3 under its season');
    }),
    check('D11 one mistake alone stays inside -0.7; untouched Season 2 = today', () => {
        const input = buildEpisodeDepthInput(fresh(), seriesJob('d11'), 7.5)!;
        const kinds = getEpisodeKinds(input);
        const one = generateEpisodeDepthSeason({ ...input, shares: kinds.map(kind => (kind === 'BIG' ? 0.02 : 1)) });
        assert.ok(one.rating >= 7.5 - 0.7 - 1e-9, `battles alone starved: ${one.rating}`);
        const s2 = generateEpisodeDepthSeason({ ...input, season: 2, kinds: null, shares: null });
        assert.ok(Math.abs(s2.rating - 7.5) <= 0.051, `untouched Season 2 rates today's number (${s2.rating})`);
    }),
    check('D3 bars that follow the script: a spectacle season gains', async () => {
        const probe = seriesJob('d3');
        const shares = getAskMatchedShares(buildEpisodeDepthInput(fresh(), probe, 7.5)!);
        const { rating, ratings } = await premiere(seriesJob('d3', { episodeBudgetShares: shares }));
        assert.ok(rating >= Number(ratings[0].depthBase) + 0.05, `following the script helps (${rating} vs ${ratings[0].depthBase})`);
        const meanOf = (kind: string) => { const rows = ratings[0].episodes.filter(item => item.kind === kind); return rows.reduce((sum, item) => sum + item.rating, 0) / Math.max(1, rows.length); };
        assert.ok(meanOf('BIG') >= meanOf('STORY') + 0.5, `paid-for battles are the season's peaks (${meanOf('BIG').toFixed(2)} vs ${meanOf('STORY').toFixed(2)})`);
        assert.ok(rating <= Number(ratings[0].depthBase) + 0.5 + 1e-9, 'never more than 0.5');
    }),
    check('D4 the map shown at greenlight is the map used', async () => {
        const kinds = ['PILOT', 'STORY', 'BIG', 'STORY', 'LIGHT', 'STORY', 'STORY', 'BIG', 'STORY', 'FINALE'] as const;
        const { ratings } = await premiere(seriesJob('d4', { episodeDepthKinds: [...kinds] }));
        assert.deepEqual(ratings[0].episodes.map(item => item.kind), [...kinds]);
    }),
    check('D5 drama: money barely matters', async () => {
        const drama = { genre: 'DRAMA', tone: 10, pacing: 'SLOW' };
        const even = await premiere(seriesJob('d5', drama));
        const probe = seriesJob('d5', drama);
        const kinds = getEpisodeKinds(buildEpisodeDepthInput(fresh(), probe, 7.5)!);
        const skewed = await premiere(seriesJob('d5', { ...drama, episodeBudgetShares: kinds.map((_, i) => (i === kinds.length - 1 ? 3 : 1)) }));
        /* the base itself can differ between two premieres (the release pipeline has its own luck), so each move is read against its own base */
        const evenMove = even.rating - Number(even.ratings[0].depthBase);
        const skewedMove = skewed.rating - Number(skewed.ratings[0].depthBase);
        assert.ok(Math.abs(evenMove) <= 0.051, `untouched drama = today (${evenMove.toFixed(2)})`);
        assert.ok(Math.abs(skewedMove - evenMove) <= 0.21, `drama moves 0.2 at most (${even.rating}/${even.ratings[0].depthBase} → ${skewed.rating}/${skewed.ratings[0].depthBase})`);
    }),
    check('D6 the same season comes out the same', async () => {
        const job = seriesJob('d6');
        const input = buildEpisodeDepthInput(fresh(), job, 7.3)!;
        assert.deepEqual(generateEpisodeDepthSeason(input), generateEpisodeDepthSeason(structuredClone(input)), 'same input, same season');
        /* two premieres: whatever base the pipeline gives, the season's shape around it is the same */
        const a = await premiere(job);
        const b = await premiere(seriesJob('d6'));
        const shape = (r: SeasonEpisodeRatings) => r.episodes.map(item => [item.kind, item.why || '', Math.round((item.rating - Number(r.depthBase)) * 10) / 10]);
        const close = shape(a.ratings[0]).every((row, i) => row[0] === shape(b.ratings[0])[i][0] && Math.abs(Number(row[2]) - Number(shape(b.ratings[0])[i][2])) <= 0.11);
        assert.ok(close, 'the same shape both times');
    }),
    check('D7 authored classics keep the old episodes', async () => {
        const { ratings } = await premiere(seriesJob('d7', { isFamous: true }));
        assert.ok(ratings[0].episodes.every(item => item.kind === undefined), 'no depth on an authored classic');
    }),
    check('D8 Season 2 remembers how Season 1 ended', () => {
        const player = fresh();
        const s1 = { id: 'show_s1', name: 'Iron Crown', type: 'SERIES', projectType: 'SERIES', imdbRating: 8.4, projectDetails: { title: 'Iron Crown', type: 'SERIES', franchiseId: 'show_s1', installmentNumber: 1, episodeRatings: [{ season: 1, episodes: [8.0, 8.2, 8.4, 9.3].map((rating, i) => ({ episode: i + 1, rating })), averageRating: 8.5, verdict: 'GREAT' }] } };
        const withS1: Player = { ...player, pastProjects: [...(player.pastProjects || []), s1 as any] };
        const s2 = seriesJob('d8', { title: 'Iron Crown: Season 2', franchiseId: 'show_s1', installmentNumber: 2 });
        const input = buildEpisodeDepthInput(withS1, s2, 7.6)!;
        assert.equal(input.season, 2);
        assert.ok(input.previous, 'the last season is found');
        assert.equal(input.previous!.finale, 9.3, 'its finale is read');
        const lone = buildEpisodeDepthInput(player, s2, 7.6)!;
        assert.equal(lone.previous, null, 'no last season, no memory');
        const kinds1 = getEpisodeKinds({ ...input, season: 1, kinds: null });
        const kinds2 = getEpisodeKinds({ ...input, kinds: null });
        assert.equal(kinds1.length, kinds2.length);
    }),
    check('D9 older seasons renew exactly as before (weak-episode rule)', () => {
        let changed = 0;
        for (let i = 0; i < 2000; i += 1) {
            const rating = 5 + (i % 45) / 10;
            const season = generateEpisodeRatings({ id: `old_${i}`, type: 'SERIES', imdbRating: rating, projectDetails: { episodes: 6 + (i % 17), hiddenStats: { qualityScore: rating * 10 } } } as any);
            const oldWeak = season[0].episodes.filter(item => item.rating < 6.2).length;
            if (summarizeEpisodeRatings(season).weakEpisodeCount !== oldWeak) changed += 1;
        }
        assert.equal(changed, 0, `${changed} older seasons read differently`);
        const oneBad = [{ season: 1, episodes: [7.7, 7.6, 7.8, 7.7, 5.9, 7.6, 7.7, 7.8, 7.6, 8.0].map((rating, i) => ({ episode: i + 1, rating })), averageRating: 7.5, verdict: 'GOOD' as const }];
        assert.equal(summarizeEpisodeRatings(oneBad).weakEpisodeCount, 0, 'one bad hour in a 7.5 season is not counted');
        const deep = [{ season: 1, episodes: [7.7, 7.6, 7.8, 7.7, 5.2, 7.6, 7.7, 7.8, 7.6, 8.0].map((rating, i) => ({ episode: i + 1, rating })), averageRating: 7.4, verdict: 'GOOD' as const }];
        assert.equal(summarizeEpisodeRatings(deep).weakEpisodeCount, 1, 'a 2-point fall still counts');
        assert.ok(getEpisodeRatingsGameplayImpact(oneBad).renewalModifier >= getEpisodeRatingsGameplayImpact(deep).renewalModifier);
    }),
    check('D10 the model holds its limits on 2,000 random seasons', () => {
        let r = 7;
        const rand = () => { r = (r * 16807) % 2147483647; return r / 2147483647; };
        const genres = ['SUPERHERO', 'FANTASY', 'ACTION', 'DRAMA', 'COMEDY', 'THRILLER', 'HORROR', 'SCI_FI'];
        for (let i = 0; i < 2000; i += 1) {
            const episodes = 4 + Math.floor(rand() * 21);
            const base = 4 + rand() * 5.5;
            const season = generateEpisodeDepthSeason({
                seed: `r${i}`, season: 1 + Math.floor(rand() * 3), episodes, baseRating: base, genre: genres[i % genres.length], tone: Math.round(rand() * 100),
                pacing: (['SLOW', 'MODERATE', 'FAST', 'FRENETIC'] as const)[i % 4], scriptQuality: 30 + rand() * 65, directorQuality: 30 + rand() * 65,
                funding: 0.55 + rand() * 0.45, shares: rand() < 0.3 ? null : Array.from({ length: episodes }, () => 0.05 + rand() * 2),
                release: rand() < 0.5 ? 'WEEKLY' : 'ALL_AT_ONCE', previous: rand() < 0.3 ? { average: base, finale: base + (rand() - 0.5) * 2 } : null,
            });
            assert.equal(season.episodes.length, Math.round(Math.max(4, Math.min(24, episodes))));
            const floor = season.mistakes > 1 ? 1.5 : 0.7;
            assert.ok(season.rating >= Math.round((base - floor) * 10) / 10 - 0.051 && season.rating <= Math.min(9.6, Math.round((base + 0.5) * 10) / 10 + 0.051), `season ${i} within its limits`);
            assert.ok(season.episodes.every(item => Number.isFinite(item.rating) && item.rating >= 1 && item.rating <= 9.9), `season ${i} episodes in range`);
            assert.ok(season.episodes.every(item => item.rating >= season.rating - 3.01), `season ${i} no episode 3+ under`);
        }
    }),
];

const run = async () => {
    for (const test of tests) await test();
    console.log(`\n${passed}/${tests.length} PASS`);
};

run().catch(error => {
    console.error(`FAIL ${error?.message || error}`);
    process.exitCode = 1;
});
