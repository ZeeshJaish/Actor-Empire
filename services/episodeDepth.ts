/**
 * Episode depth (30 Nov 2026; plan and step 1 study: ae marketing/plans/2026-11-30-episode-depth-plan.md,
 * ae marketing/qa/2026-11-30-episode-depth/). Zeesh: episodes never went low; use the season's money bars, not dice.
 *
 * Every episode's script asks for money. The bars decide whether the ask is met. The genre, the effects mix and the
 * writing decide what a shortfall does. Viewers judge each episode against what the season promised so far. The season's
 * rating comes out of its episodes, within -0.7 / +0.5 of the number its quality gives today. Seeded: same choices, same season.
 *
 * Calibration: an untouched (even) season at the same money rates its base, exactly as today. Money laid out the way the
 * script asks reads better (up to about +0.15 in spectacle genres, more when money is short); starving what it needs, worse.
 */

import type { Commitment, EpisodeKind, EpisodeWhy as SavedEpisodeWhy, Player, SeasonEpisodeRatings } from '../types';
import { getEpisodeRatingVerdict, inferSeasonNumber } from './episodeRatings';
import { getSeasonRatings, groupSeriesRows } from './seriesIdentity';

export type { EpisodeKind };
export type EpisodeWhy = SavedEpisodeWhy | null;
export type SetupPacing = 'SLOW' | 'MODERATE' | 'FAST' | 'FRENETIC';

export interface EpisodeDepthInput {
    /** script id (or title id) + season, so reloading cannot re-roll it */
    seed: string;
    season: number;
    episodes: number;
    /** the series rating its quality gives today (calculateIMDbRating) */
    baseRating: number;
    genre: string;
    format?: string;
    /** 0 all practical, 100 all CGI */
    tone?: number;
    pacing?: SetupPacing;
    scriptQuality: number;
    plot?: number;
    characters?: number;
    dialogue?: number;
    scriptPacing?: number;
    directorQuality: number;
    /** the season's money against what its script needs: 1 is enough, 0.7 is tight */
    funding: number;
    /** the bars; null or missing is an even season */
    shares?: number[] | null;
    release?: 'WEEKLY' | 'ALL_AT_ONCE';
    previous?: { average: number; finale: number } | null;
    /** the map the player saw at greenlight; when missing or the wrong length it is drawn from the script */
    kinds?: EpisodeKind[] | null;
    /** off only for the calibration pass */
    calibrate?: boolean;
}

export interface EpisodeDepthEpisode {
    episode: number;
    kind: EpisodeKind;
    /** what the script asks, in even-share units (1 is an even share) */
    ask: number;
    /** what the bars gave, same units */
    money: number;
    rating: number;
    why: EpisodeWhy;
    parts: { story: number; money: number; viewers: number; dice: number };
}

export interface EpisodeDepthSeason {
    season: number;
    base: number;
    rating: number;
    episodes: EpisodeDepthEpisode[];
    /** mistakes made beyond an untouched season (weighted); two or more stack into a panned season */
    mistakes: number;
}

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));
const round1 = (value: number) => Math.round(value * 10) / 10;

const hashString = (value: string): number => {
    let hash = 2166136261;
    for (let i = 0; i < value.length; i += 1) {
        hash ^= value.charCodeAt(i);
        hash = Math.imul(hash, 16777619);
    }
    return hash >>> 0;
};

const rngFrom = (seed: string) => {
    let state = hashString(seed) || 1;
    return () => {
        state = (state + 0x6D2B79F5) >>> 0;
        let t = state;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
};

/** How much a genre's episodes live on money: battles, worlds, effects. Drama lives on the page. */
const SPECTACLE: Record<string, number> = {
    SUPERHERO: 0.9, SCI_FI: 0.85, FANTASY: 0.85, ACTION: 0.8, ADVENTURE: 0.7, ANIMATION: 0.55, MUSICAL: 0.45,
    HORROR: 0.45, SPORTS: 0.4, THRILLER: 0.35, CRIME: 0.3, MYSTERY: 0.25, BIOPIC: 0.2, COMEDY: 0.15,
    ROMANCE: 0.15, DRAMA: 0.1, DOCUMENTARY: 0.1,
};

export const getSpectacleWeight = (genre: string, format?: string): number => {
    const base = SPECTACLE[genre] ?? 0.4;
    return format === 'ANIME' || format === 'ANIMATED' ? Math.max(base, 0.55) : base;
};

const BIG_PER_TEN: Record<SetupPacing, number> = { SLOW: 1, MODERATE: 2, FAST: 3, FRENETIC: 4 };

const pickWeighted = (rng: () => number, pool: number[], weightOf: (pos: number) => number): number => {
    const total = pool.reduce((sum, pos) => sum + weightOf(pos), 0);
    let roll = rng() * total;
    for (const pos of pool) {
        roll -= weightOf(pos);
        if (roll <= 0) return pos;
    }
    return pool[pool.length - 1];
};

/** The season's map, from the script: where the big episodes and the light ones fall. Decided once. */
export const getEpisodeKinds = (input: Pick<EpisodeDepthInput, 'seed' | 'season' | 'episodes' | 'pacing' | 'scriptQuality' | 'kinds'>): EpisodeKind[] => {
    const n = Math.round(clamp(input.episodes, 4, 24));
    if (Array.isArray(input.kinds) && input.kinds.length === n) return [...input.kinds];
    const kinds: EpisodeKind[] = Array.from({ length: n }, () => 'STORY');
    kinds[0] = input.season > 1 ? 'OPENER' : 'PILOT';
    kinds[n - 1] = 'FINALE';
    /* each season has its own map, so Season 2 of the same script is not Season 1 again */
    const rng = rngFrom(`${input.seed}:${input.season}:map`);

    const bigCount = clamp(Math.round(BIG_PER_TEN[input.pacing || 'MODERATE'] * n / 10), 1, Math.max(1, n - 3));
    let pool = Array.from({ length: n - 2 }, (_, i) => i + 1);
    for (let k = 0; k < bigCount && pool.length; k += 1) {
        /* seasons build: later episodes are likelier to be the big one, the one before the finale most of all */
        const pos = pickWeighted(rng, pool, p => (0.4 + p / (n - 1)) * (p === n - 2 ? 2 : 1) * (kinds[p - 1] === 'BIG' || kinds[p + 1] === 'BIG' ? 0.35 : 1));
        kinds[pos] = 'BIG';
        pool = pool.filter(p => p !== pos);
    }

    /* weaker writing and longer seasons grow filler, like a 22-episode network season */
    const fillerShare = clamp(0.05 + ((75 - input.scriptQuality) / 100) * 0.8 + Math.max(0, n - 12) * 0.025, 0, 0.5);
    const fillerCount = Math.round(fillerShare * pool.length);
    for (let k = 0; k < fillerCount && pool.length; k += 1) {
        const pos = pickWeighted(rng, pool, p => 0.2 + Math.sin(Math.PI * p / (n - 1)));
        kinds[pos] = 'LIGHT';
        pool = pool.filter(p => p !== pos);
    }
    return kinds;
};

/** What each episode's script asks for, in even-share units, so the whole season's asks add up to the money it needs */
export const getEpisodeAsks = (kinds: EpisodeKind[], spectacle: number, cgi: number): number[] => {
    const raw = kinds.map(kind => {
        switch (kind) {
            case 'PILOT': return 1.3 + 0.3 * spectacle;
            case 'OPENER': return 1.1 + 0.2 * spectacle;
            case 'BIG': return 1 + spectacle * (0.7 + 0.6 * cgi);
            case 'FINALE': return 1.1 + spectacle * (0.4 + 0.3 * cgi);
            case 'LIGHT': return 0.65;
            default: return 1;
        }
    });
    const total = raw.reduce((sum, value) => sum + value, 0);
    return raw.map(value => value * kinds.length / total);
};

const normalizeShares = (shares: number[] | null | undefined, n: number): number[] => {
    if (!shares || shares.length !== n) return Array.from({ length: n }, () => 1 / n);
    const total = shares.reduce((sum, share) => sum + Math.max(0, Number(share) || 0), 0);
    return total > 0 ? shares.map(share => Math.max(0, Number(share) || 0) / total) : Array.from({ length: n }, () => 1 / n);
};

/** Bars that follow the script's asks: what a careful producer (or an NPC studio) would lay out */
export const getAskMatchedShares = (input: Pick<EpisodeDepthInput, 'seed' | 'season' | 'episodes' | 'pacing' | 'scriptQuality' | 'genre' | 'format' | 'tone'>): number[] => {
    const kinds = getEpisodeKinds(input);
    const asks = getEpisodeAsks(kinds, getSpectacleWeight(input.genre, input.format), clamp(Number(input.tone ?? 50), 0, 100) / 100);
    return normalizeShares(asks, kinds.length);
};

/**
 * Bars a careful producer lays out when money is short: the big episodes, the pilot and the finale get what they ask
 * (up to 85% of the pot), the rest share what is left by their asks. With enough money this is the script's own ask.
 */
export const getPriorityShares = (input: Pick<EpisodeDepthInput, 'seed' | 'season' | 'episodes' | 'pacing' | 'scriptQuality' | 'genre' | 'format' | 'tone' | 'funding'>): number[] => {
    const kinds = getEpisodeKinds(input);
    const asks = getEpisodeAsks(kinds, getSpectacleWeight(input.genre, input.format), clamp(Number(input.tone ?? 50), 0, 100) / 100);
    const n = kinds.length;
    const pot = n * clamp(Number(input.funding) || 1, 0.3, 2);
    const priority = kinds.map(kind => kind === 'BIG' || kind === 'FINALE' || kind === 'PILOT' || kind === 'OPENER');
    const need = asks.reduce((sum, ask, i) => sum + (priority[i] ? ask : 0), 0);
    const give = Math.min(need, pot * 0.85);
    const restAsk = asks.reduce((sum, ask, i) => sum + (priority[i] ? 0 : ask), 0);
    const money = asks.map((ask, i) => (priority[i] ? ask * give / Math.max(0.0001, need) : ask * (pot - give) / Math.max(0.0001, restAsk)));
    const floor = 0.1 / n;
    let shares = normalizeShares(money, n);
    for (let k = 0; k < 4; k += 1) shares = normalizeShares(shares.map(share => Math.max(floor, share)), n);
    return shares;
};

const buildSeason = (input: EpisodeDepthInput, offset: number, withBottle = true): { felt: number[]; rows: Omit<EpisodeDepthEpisode, 'rating'>[]; seasonMean: number; mistakes: number } => {
    const kinds = getEpisodeKinds(input);
    const n = kinds.length;
    const spectacle = getSpectacleWeight(input.genre, input.format);
    const cgi = clamp(Number(input.tone ?? 50), 0, 100) / 100;
    const asks = getEpisodeAsks(kinds, spectacle, cgi);
    const shares = normalizeShares(input.shares, n);
    const funding = clamp(Number(input.funding) || 1, 0.3, 2);
    const sq = clamp(input.scriptQuality, 0, 100);
    const plot = clamp(input.plot ?? sq, 0, 100);
    const writing = (clamp(input.characters ?? sq, 0, 100) + clamp(input.dialogue ?? sq, 0, 100)) / 2;
    const scriptPacing = clamp(input.scriptPacing ?? sq, 0, 100);
    const director = clamp(input.directorQuality, 0, 100) / 100;

    /* the page: big episodes climb with the plot, light ones sink with weak writing; centred, because the base already holds the script */
    const plotN = clamp((plot - 60) / 40, -1.5, 1);
    const sqN = clamp((sq - 60) / 40, -1.5, 1);
    const sagDepth = 0.3 * Math.max(0, (65 - scriptPacing) / 40);
    const storyRaw = kinds.map((kind, i) => {
        switch (kind) {
            case 'BIG': return 0.55 + 0.6 * plotN;
            case 'FINALE': return 0.35 + 0.5 * plotN;
            case 'PILOT': return 0.15 + 0.2 * plotN;
            case 'OPENER': return 0.1;
            case 'LIGHT': return -0.65 + 0.25 * sqN;
            default: return -sagDepth * Math.sin(Math.PI * i / (n - 1));
        }
    });
    const storyMean = storyRaw.reduce((sum, value) => sum + value, 0) / n;

    /* the money: a good director absorbs a small gap; past that, the fall depends on what the episode is and on CGI */
    const tolerance = 0.08 + 0.12 * director;
    const cliffScale = 0.75 + 0.5 * cgi;
    const bottle = clamp((writing - 62) / 30, -1, 1);
    const moneyParts = kinds.map((kind, i) => {
        const money = shares[i] * n * funding;
        const met = money / asks[i];
        const short = Math.max(0, (1 - tolerance - met) / (1 - tolerance));
        const over = Math.max(0, met - 1);
        /* a set piece looks cheap fast (half a battle is worse than none: the curve is steep early); a talk episode gives way slowly */
        const [cliff, curve] = kind === 'BIG' ? [0.3 + 2.4 * spectacle * cliffScale, 0.7]
            : kind === 'FINALE' ? [0.3 + 1.4 * spectacle * cliffScale, 0.9]
                : kind === 'PILOT' || kind === 'OPENER' ? [0.3 + 0.9 * spectacle * cliffScale, 1]
                    : kind === 'STORY' ? [0.2 + 0.35 * spectacle, 1.3]
                        : [0.12 + 0.25 * spectacle, 1.3];
        const polishCap = kind === 'BIG' ? 0.15 + 0.3 * spectacle * (0.6 + 0.4 * cgi)
            : kind === 'LIGHT' ? 0.08
                : 0.12 + 0.1 * spectacle;
        const loss = cliff * Math.pow(short, curve);
        const gain = polishCap * (1 - Math.exp(-over * 1.5));
        /* a cut episode becomes a bottle episode: strong writers make a character piece of it, weak ones a flat hour */
        const bottleEffect = withBottle && short > 0 && (kind === 'LIGHT' || kind === 'STORY')
            ? (kind === 'LIGHT' ? 0.4 : 0.2) * bottle * Math.min(1, short / 0.4)
            : 0;
        return { money, met, short, value: gain - loss + bottleEffect };
    });

    /* the mistakes a producer can make with the money. Starving what the spectacle needs counts in full only where the
       genre lives on money (drama's big episode is a page, not a battle); cuts the writing cannot carry count anywhere. */
    const spectacleWeight = clamp(spectacle / 0.6, 0, 1);
    const STARVED = 0.35;
    let mistakes = 0;
    if (kinds.some((kind, i) => kind === 'BIG' && moneyParts[i].short >= STARVED)) mistakes += spectacleWeight;
    if (kinds[n - 1] === 'FINALE' && moneyParts[n - 1].short >= STARVED) mistakes += spectacleWeight;
    if ((kinds[0] === 'PILOT' || kinds[0] === 'OPENER') && moneyParts[0].short >= STARVED) mistakes += 0.5 * spectacleWeight;
    if (withBottle && bottle < -0.2 && kinds.some((kind, i) => (kind === 'LIGHT' || kind === 'STORY') && moneyParts[i].short > 0.2)) mistakes += 1;

    /* viewers remember: each episode is felt against what came before; dips hurt more when released weekly */
    const lambda = input.release === 'WEEKLY' ? 0.4 : 0.1;
    let expected = input.season > 1 && input.previous ? 0.5 * input.baseRating + 0.5 * input.previous.finale : input.baseRating;
    const felt: number[] = [];
    const rows: Omit<EpisodeDepthEpisode, 'rating'>[] = [];
    kinds.forEach((kind, i) => {
        const story = storyRaw[i] - storyMean;
        const dice = (((hashString(`${input.seed}:${input.season}:dice:${i}`) % 1000) / 1000) - 0.5) * 0.2;
        const raw = input.baseRating + offset + story + moneyParts[i].value + dice;
        let viewers = 0;
        const gap = raw - expected;
        if (i > 0 && gap < 0) viewers += gap * lambda;
        if (kind === 'FINALE') {
            if (gap < -0.25) viewers += (gap + 0.25) * 0.45;
            else if (gap > 0) viewers += gap * 0.2;
        }
        const value = raw + viewers;
        felt.push(value);
        expected = 0.7 * expected + 0.3 * value;

        let why: EpisodeWhy = null;
        if (kind === 'BIG' && moneyParts[i].short > 0.25) why = 'BIG_CHEAP';
        else if ((kind === 'PILOT' || kind === 'OPENER') && moneyParts[i].short > 0.25) why = 'PILOT_SHORT';
        else if ((kind === 'LIGHT' || kind === 'STORY') && moneyParts[i].short > 0.2 && bottle > 0.3) why = 'BOTTLE_HELD';
        else if ((kind === 'LIGHT' || kind === 'STORY') && moneyParts[i].short > 0.2 && bottle < -0.2) why = 'BOTTLE_FLAT';
        else if (kind === 'FINALE' && (viewers <= -0.15 || moneyParts[i].short > 0.25)) why = 'FINALE_LETDOWN';
        else if (kind === 'FINALE' && viewers >= 0.12) why = 'FINALE_PAYOFF';
        else if (kind === 'LIGHT' && story <= -0.25) why = 'FILLER';
        else if (kind === 'STORY' && viewers <= -0.2) why = 'SAG';
        else if (kind === 'BIG' && moneyParts[i].met >= 0.95 && story + moneyParts[i].value >= 0.5) why = 'BIG_DELIVERED';
        rows.push({
            episode: i + 1, kind, ask: Math.round(asks[i] * 100) / 100, money: Math.round(moneyParts[i].money * 100) / 100, why,
            parts: { story: Math.round(story * 100) / 100, money: Math.round(moneyParts[i].value * 100) / 100, viewers: Math.round(viewers * 100) / 100, dice: Math.round(dice * 100) / 100 },
        });
    });

    /* the season's verdict counts the finale more, more again when it is watched all at once */
    const finaleWeight = input.release === 'WEEKLY' ? 2 : 2.5;
    const weights = kinds.map(kind => (kind === 'FINALE' ? finaleWeight : 1));
    const seasonMean = felt.reduce((sum, value, i) => sum + value * weights[i], 0) / weights.reduce((sum, w) => sum + w, 0);
    return { felt, rows, seasonMean, mistakes };
};

/**
 * The neutral season for these inputs: the same money split evenly, as an untouched season is today. Its drift is taken off
 * every season, so a player who never moves a bar gets today's rating, with the episodes shaped by the script.
 * Same money and same release rhythm, because today's base rating already holds the budget. The bottle effect is left out
 * of the level: how a cut lands is the writers' doing, so strong writing keeps its gain and weak writing its loss.
 * Laying the money out the way the script asks then reads as better; starving what the script needs reads as worse.
 */
const getCalibration = (input: EpisodeDepthInput): { offset: number; mistakes: number } => {
    /* the same season (its own map), no memory of the last one */
    const { seasonMean, mistakes } = buildSeason({ ...input, shares: null, previous: null }, 0, false);
    return { offset: input.baseRating - seasonMean, mistakes };
};

/**
 * Bad season (Zeesh, 30 Nov 2026: "bura season -1.5 tak"). One mistake stays inside the usual -0.7. When two or more pile
 * up beyond what an untouched season already had (cheap battles AND a cheap finale, cuts weak writers cannot carry...),
 * critics and word of mouth pan the whole season: each stacked mistake takes 0.45 more, down to 1.5 under today's number.
 */
const STACK_PENALTY = 0.45;
const USUAL_FLOOR = 0.7;
const PANNED_FLOOR = 1.5;

export const generateEpisodeDepthSeason = (input: EpisodeDepthInput): EpisodeDepthSeason => {
    const calibration = input.calibrate === false ? { offset: 0, mistakes: 0 } : getCalibration(input);
    const { felt, rows, seasonMean, mistakes } = buildSeason(input, calibration.offset);
    const base = input.baseRating;
    const beyond = Math.max(0, mistakes - calibration.mistakes);
    const stacked = Math.max(0, beyond - 1);
    const floor = stacked > 0 ? PANNED_FLOOR : USUAL_FLOOR;
    const rating = round1(clamp(clamp(seasonMean - STACK_PENALTY * stacked, base - floor, base + 0.5), 1, 9.6));
    const plainMean = felt.reduce((sum, value) => sum + value, 0) / felt.length;
    const shift = rating - plainMean;
    const episodes = rows.map((row, i) => ({
        ...row,
        rating: round1(clamp(felt[i] + shift, Math.max(1, rating - 3), 9.9)),
    }));
    return { season: input.season, base, rating, episodes, mistakes: Math.round(beyond * 100) / 100 };
};

/** The one line under a notable episode on its IMDb page */
export const EPISODE_WHY_LINES: Record<SavedEpisodeWhy, string> = {
    BIG_CHEAP: 'Big episode, short of money: it looked cheap',
    BIG_DELIVERED: 'Big episode, fully paid for: it delivered',
    PILOT_SHORT: 'The opener was short of money',
    BOTTLE_HELD: 'Money was cut, but the writing carried it',
    BOTTLE_FLAT: 'Money was cut, and the writing could not carry it',
    FILLER: 'A filler hour',
    SAG: 'The middle sagged after a strong start',
    FINALE_PAYOFF: 'The finale paid off the season',
    FINALE_LETDOWN: 'The finale did not live up to the build-up',
};

/* ---------------------------------------------------------------------------------------------------------------
 * The game's side: a series commitment at its premiere.
 * ------------------------------------------------------------------------------------------------------------- */

const BUDGET_TIER_INDEX: Record<string, number> = { LOW: 0, MID: 1, HIGH: 2, BLOCKBUSTER: 3 };

/**
 * The season's money against what its genre needs. A superhero season on a low budget is tight (0.7), on a mid one
 * a little short (0.85); a drama never is. The base rating already holds the budget, so this does not lower the
 * season: it only makes where the money goes matter more.
 */
export const getEpisodeDepthFunding = (genre: string, format: string | undefined, budgetTier: string | undefined): number => {
    const spectacle = getSpectacleWeight(genre, format);
    const need = spectacle >= 0.8 ? 2 : spectacle >= 0.5 ? 1.5 : spectacle >= 0.25 ? 1 : 0;
    const tier = BUDGET_TIER_INDEX[String(budgetTier)] ?? 1;
    return clamp(1 - 0.15 * Math.max(0, need - tier), 0.55, 1);
};

const detailsOfRow = (row: any) => row?.projectDetails || row || {};
const isSeriesRow = (row: any) => (row?.type || row?.projectType || detailsOfRow(row)?.type) === 'SERIES';

/** Last season's average and finale, so a new season starts where its viewers were left */
const getPreviousSeason = (player: Player, commitment: Commitment, season: number): { average: number; finale: number } | null => {
    if (season <= 1) return null;
    const franchise = String(commitment.projectDetails?.franchiseId || '');
    if (!franchise) return null;
    const rows: any[] = [commitment, ...((player.activeReleases || []) as any[]), ...((player.pastProjects || []) as any[])]
        .filter(row => row === commitment || (isSeriesRow(row) && String(detailsOfRow(row)?.franchiseId || row?.franchiseId || '') === franchise)
            || String(row?.id || '') === franchise);
    const group = groupSeriesRows(rows).find(item => item.seasons.some(entry => entry.row === commitment));
    const previousRow = group?.seasons.filter(entry => entry.row !== commitment && entry.season < season).pop()?.row;
    const previous = previousRow ? getSeasonRatings(previousRow)[0] : undefined;
    const episodes = previous?.episodes || [];
    if (!episodes.length) return null;
    const average = episodes.reduce((sum, item) => sum + Number(item.rating || 0), 0) / episodes.length;
    return { average, finale: Number(episodes[episodes.length - 1].rating) || average };
};

/** Everything the model reads, from what the project saved at greenlight */
export const buildEpisodeDepthInput = (player: Player, commitment: Commitment, baseRating: number): EpisodeDepthInput | null => {
    const details = commitment.projectDetails;
    if (!details || details.type !== 'SERIES') return null;
    const stats = details.hiddenStats || ({} as typeof details.hiddenStats);
    const season = inferSeasonNumber({ ...details, title: details.title || commitment.name } as any);
    const episodes = Math.round(clamp(Number(details.episodes || 8), 4, 24));
    const scriptQuality = clamp(Number(stats.scriptQuality || stats.qualityScore || 50), 0, 100);
    const attributes = details.scriptAttributes;
    const shares = Array.isArray(details.episodeBudgetShares) && details.episodeBudgetShares.length === episodes
        ? details.episodeBudgetShares.map(Number)
        : null;
    const base: EpisodeDepthInput = {
        seed: String(details.sourceScriptId || commitment.id),
        season,
        episodes,
        baseRating: clamp(Number(baseRating) || 5, 1, 10),
        genre: String(details.genre || ''),
        format: details.format,
        tone: details.tone,
        pacing: details.pacing,
        scriptQuality,
        plot: attributes?.plot,
        characters: attributes?.characters,
        dialogue: attributes?.dialogue,
        scriptPacing: attributes?.pacing,
        directorQuality: clamp(Number(stats.directorQuality || stats.qualityScore || 50), 0, 100),
        funding: getEpisodeDepthFunding(String(details.genre || ''), details.format, details.budgetTier),
        shares,
        release: stats.ownedStreamingReleasePattern === 'WEEKLY' ? 'WEEKLY' : 'ALL_AT_ONCE',
        previous: getPreviousSeason(player, commitment, season),
        kinds: details.episodeDepthKinds || null,
    };
    /* no bars saved (untouched): an even season, which is the neutral one, so it rates exactly what it would have */
    return base;
};

/** A season's episodes and its rating at the premiere. Null when the project is not a series. */
export const generatePremiereEpisodeRatings = (player: Player, commitment: Commitment, baseRating: number): { rating: number; ratings: SeasonEpisodeRatings[] } | null => {
    const input = buildEpisodeDepthInput(player, commitment, baseRating);
    if (!input) return null;
    const season = generateEpisodeDepthSeason(input);
    return {
        rating: season.rating,
        ratings: [{
            season: season.season,
            episodes: season.episodes.map(item => ({ episode: item.episode, rating: item.rating, kind: item.kind, ...(item.why ? { why: item.why } : {}) })),
            averageRating: season.rating,
            verdict: getEpisodeRatingVerdict(season.rating),
            depthBase: Math.round(input.baseRating * 10) / 10,
            ...(season.mistakes > 1 ? { depthPanned: true } : {}),
        }],
    };
};
