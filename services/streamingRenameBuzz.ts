/**
 * A new name for the player's streaming service (Zeesh, 2026-12-03: "change the name of the streaming service … it
 * gonna cost us money and also we gonna hit social and news buzz either positive or negative. it might vary").
 *
 * Pure: no imports of game state, so the offer builder and the weekly loop can read it without a cycle.
 *  - The cost: a rollout across the apps, the stores and the marketing, bigger than a new look: $5M plus $1 a
 *    subscriber, up to $150M. Paid from the company's treasury.
 *  - The next rename waits a year (52 weeks).
 *  - How it lands is rolled once, at the rename, from how the service stands:
 *      a small or young service, or one coming out of a bad patch, gets a fresh start (warmer);
 *      a big, long-known name is one people miss (colder).
 *    Before launch nobody knows the name yet: it is quiet, with no buzz.
 *  - The buzz lasts 6 weeks and fades: a warm rename lifts reputation and sign-ups a little, a cold one lowers them and
 *    costs a few more cancellations, a mixed one does nothing. Small on purpose: a rename is a choice, not a trap.
 */
import type { StreamingRenameReaction } from '../types';
import { createDeterministicRng } from './deterministicRandom';

export const STREAMING_RENAME_WAIT_WEEKS = 52;
export const STREAMING_RENAME_BUZZ_WEEKS = 6;
export const STREAMING_RENAME_MIN_LENGTH = 2;
export const STREAMING_RENAME_MAX_LENGTH = 32;

export const getStreamingRenameCost = (subscribers: number): number => (
    Math.ceil(Math.max(5_000_000, Math.min(150_000_000, 5_000_000 + Math.max(0, Number(subscribers) || 0))) / 100_000) * 100_000
);

export const streamingRenameWaitWeeks = (renamedAtAbsoluteWeek: number | undefined, absoluteWeek: number): number => (
    renamedAtAbsoluteWeek === undefined || !Number.isFinite(renamedAtAbsoluteWeek)
        ? 0
        : Math.max(0, renamedAtAbsoluteWeek + STREAMING_RENAME_WAIT_WEEKS - absoluteWeek)
);

export interface StreamingRenameStanding {
    subscribers: number;
    /** weeks since launch; null before launch */
    weeksLive: number | null;
    /** 0–100 (crisis desk) */
    publicTrust: number;
    /** a crisis open now or closed in the last 26 weeks */
    recentCrisis: boolean;
}

export interface StreamingRenameOdds {
    live: boolean;
    warm: number;
    mixed: number;
    cold: number;
    /** the leaning in words, for the player before they pay */
    hint: string;
}

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));

/** −1 (people will miss the old name) … +1 (a fresh start) */
const lean = (standing: StreamingRenameStanding): number => {
    const subs = Math.max(0, standing.subscribers);
    let value = subs < 1_000_000 ? .6 : subs < 5_000_000 ? .3 : subs > 60_000_000 ? -.7 : subs > 20_000_000 ? -.4 : 0;
    if (standing.weeksLive !== null) value += standing.weeksLive < 52 ? .3 : standing.weeksLive > 260 ? -.3 : 0;
    if (standing.recentCrisis || standing.publicTrust < 55) value += .4;
    return clamp(value, -1, 1);
};

export const getStreamingRenameOdds = (standing: StreamingRenameStanding): StreamingRenameOdds => {
    if (standing.weeksLive === null) {
        return { live: false, warm: 0, mixed: 1, cold: 0, hint: 'Not launched yet: nobody knows the name, so nobody will talk about it.' };
    }
    const tilt = lean(standing);
    const warm = clamp(.4 + .25 * tilt, .1, .75);
    const cold = clamp(.25 - .25 * tilt, .1, .65);
    const mixed = Math.max(0, 1 - warm - cold);
    const subs = Math.max(0, standing.subscribers);
    const hint = tilt >= .35
        ? (standing.recentCrisis || standing.publicTrust < 55
            ? 'After a rough patch, a new name can read as a fresh start. Most people should take it well.'
            : 'Small and new: a better name is easy to love. Most people should take it well.')
        : tilt <= -.35
            ? `${subs >= 20_000_000 ? 'Millions know this name' : 'People know this name'}. Many will miss it, and critics may call it a waste.`
            : 'It could go either way: some will love it, some will miss the old name.';
    return { live: true, warm, mixed, cold, hint };
};

/** rolled once, at the rename, from the save's seed and the week: the same rename always lands the same way */
export const rollStreamingRenameReaction = (standing: StreamingRenameStanding, seed: string, absoluteWeek: number, newName: string): StreamingRenameReaction => {
    const odds = getStreamingRenameOdds(standing);
    if (!odds.live) return 'MIXED';
    const roll = createDeterministicRng(`${seed}:streaming-rename:${absoluteWeek}:${newName.toLowerCase()}`)();
    return roll < odds.warm ? 'WARM' : roll < odds.warm + odds.cold ? 'COLD' : 'MIXED';
};

export interface StreamingRenameBuzz {
    reaction: StreamingRenameReaction | null;
    weeksLeft: number;
    /** points on the service's 0–100 reputation, which customers weigh when they choose */
    reputationDelta: number;
    acquisitionRateDelta: number;
    churnRateDelta: number;
}

const NO_BUZZ: StreamingRenameBuzz = { reaction: null, weeksLeft: 0, reputationDelta: 0, acquisitionRateDelta: 0, churnRateDelta: 0 };

/** the buzz this week: strongest the week after the rename, gone after 6 weeks */
export const getStreamingRenameBuzz = (
    identity: { renamedAtAbsoluteWeek?: number; renameReaction?: StreamingRenameReaction } | null | undefined,
    absoluteWeek: number,
): StreamingRenameBuzz => {
    const since = identity?.renamedAtAbsoluteWeek;
    const reaction = identity?.renameReaction;
    if (since === undefined || !Number.isFinite(since) || !reaction || reaction === 'MIXED') return NO_BUZZ;
    const age = absoluteWeek - since;
    if (age < 1 || age > STREAMING_RENAME_BUZZ_WEEKS) return NO_BUZZ;
    const fade = (STREAMING_RENAME_BUZZ_WEEKS + 1 - age) / STREAMING_RENAME_BUZZ_WEEKS;
    const sign = reaction === 'WARM' ? 1 : -1;
    return {
        reaction,
        weeksLeft: STREAMING_RENAME_BUZZ_WEEKS - age,
        reputationDelta: Math.round(sign * 6 * fade * 10) / 10,
        acquisitionRateDelta: sign * .002 * fade,
        churnRateDelta: reaction === 'COLD' ? .0015 * fade : 0,
    };
};
