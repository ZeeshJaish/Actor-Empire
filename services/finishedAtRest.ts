import type { IndustryContentFingerprint, IndustryIntelligenceState, IndustryProductionCommitment, IndustryTalentBooking, NPCStudioState, StreamingPlatformEcosystemState, WorldState } from '../types';

/* Week-speed Phase 3b (26 Nov 2026): finished things at rest. A long career keeps every film the rival studios ever
   released, with the records that were only needed while it was made, and every booking of the people who made them:
   1,664 films and 5,350 bookings (7.8 MB) in a 40-year career, about +0.8 MB a game year in a young one. This module is
   the rule for what such a finished record keeps. It is applied when the week's career is made ready to be saved (which is
   the career the game goes on with, saveCompaction.ts), so the save, the memory and every walk over the career get lighter
   together. Nothing that a screen, a total or a later week reads is cut (READ ae marketing/performance/2026-11-26-one-update).

   A studio film rests once it has been out for half a year, its cinema run is over and settled, and nothing of the
   player's own mentions it. It keeps its titles, studio, calendar, money, writer, the people who made it, its quality and
   its result. It gives up what only its making and its cinema run read: the content fingerprint it was planned from, the
   forecast it was greenlit on, the steps already processed, the production problems, the paid milestones, the pay terms of
   its people (the backend contracts are settled while the run lasts), and its bookings with them. */
export const REST_AFTER_WEEKS = 26;

const id = (value: unknown): string => String(value || '').trim();

/** Working records that a film at rest no longer carries. */
const hasWorkingRecords = (production: any): boolean => {
    const execution = production.studioAiExecution;
    return execution.fingerprintSnapshot !== undefined
        || execution.underwriting !== undefined
        || (Array.isArray(execution.processedKeys) && execution.processedKeys.length > 0)
        || (Array.isArray(execution.problems) && execution.problems.length > 0)
        || (Array.isArray(execution.paidMilestoneIds) && execution.paidMilestoneIds.length > 0)
        || Boolean(execution.talent && (execution.talent.talentParticipation !== undefined || execution.talent.upfrontFeesMillions !== undefined))
        || (Array.isArray(production.talentBookingIds) && production.talentBookingIds.length > 0);
};

/** What the cinema says of its titles: the runs that are not over (its open titles, and a released film still to be settled
 *  there), and the runs that are. */
export interface CinemaRuns { open: ReadonlySet<string>; closed: ReadonlySet<string> }
export const readCinemaRuns = (world: any): CinemaRuns => {
    const titles = world?.cinemaMarket?.titles || {};
    const open = new Set<string>(), closed = new Set<string>();
    for (const [titleId, title] of Object.entries(titles)) ((title as any)?.closed ? closed : open).add(titleId);
    for (const project of Array.isArray(world?.projects) ? world.projects : []) {
        if (project?.cinema?.settlementBasis === 'UNSETTLED_WEEKLY' && !closed.has(project.id)) open.add(id(project.id));
    }
    return { open, closed };
};

/** A rival film that came out a while ago, whose cinema run is over and settled (the player's own records are asked later). */
export const isProductionSettled = (production: any, absoluteWeek: number, runs: CinemaRuns, afterWeeks: number): boolean => {
    if (production?.status !== 'RELEASED' || production.source !== 'STUDIO_INDEPENDENT' || production.playerHandoff) return false;
    const execution = production.studioAiExecution;
    if (!execution || typeof execution !== 'object' || !execution.result) return false;
    const projectId = id(production.canonicalProjectId);
    if (execution.result.cinemaSettlement === 'WEEKLY_PENDING' && !runs.closed.has(projectId)) return false;
    const lastActive = Math.max(Number(production.updatedAtAbsoluteWeek) || 0, Number(production.createdAtAbsoluteWeek) || 0);
    if (absoluteWeek - lastActive <= afterWeeks) return false;
    return !runs.open.has(id(production.id)) && !runs.open.has(projectId);
};
/** ...and which still carries working records. */
export const isProductionReadyToRest = (production: any, absoluteWeek: number, runs: CinemaRuns): boolean => (
    isProductionSettled(production, absoluteWeek, runs, REST_AFTER_WEEKS) && hasWorkingRecords(production)
);

export const restProduction = <T extends IndustryProductionCommitment>(production: T): T => {
    const { fingerprintSnapshot: _snapshot, underwriting: _underwriting, ...execution } = production.studioAiExecution!;
    let talent = execution.talent;
    if (talent && (talent.talentParticipation !== undefined || talent.upfrontFeesMillions !== undefined)) {
        const { talentParticipation: _participation, upfrontFeesMillions: _fees, ...people } = talent;
        talent = people;
    }
    return {
        ...production,
        talentBookingIds: [],
        studioAiExecution: { ...execution, talent, problems: [], paidMilestoneIds: [], processedKeys: [] },
    };
};

/** Which of these ids the value mentions anywhere (an id is a short text; long texts are skipped). */
export const mentionedIds = (value: unknown, wanted: ReadonlySet<string>, into = new Set<string>(), seen = new Set<object>()): Set<string> => {
    if (typeof value === 'string') {
        if (value.length <= 160 && wanted.has(value)) into.add(value);
        return into;
    }
    if (!value || typeof value !== 'object' || seen.has(value as object)) return into;
    seen.add(value as object);
    if (Array.isArray(value)) { for (const item of value) mentionedIds(item, wanted, into, seen); return into; }
    for (const key of Object.keys(value as object)) mentionedIds((value as Record<string, unknown>)[key], wanted, into, seen);
    return into;
};

/** The bookings a save keeps once some films have come to rest: their finished bookings go (the people stay known,
 *  world.pastBookedTalentIds, npcRetention.ts). */
export const dropRestedBookings = (bookings: readonly IndustryTalentBooking[], restedBookingIds: ReadonlySet<string>): { kept: IndustryTalentBooking[]; talentIds: string[] } => {
    if (!restedBookingIds.size) return { kept: bookings as IndustryTalentBooking[], talentIds: [] };
    const talentIds = new Set<string>();
    const kept = bookings.filter(booking => {
        if (booking?.status !== 'RELEASED' || !restedBookingIds.has(id(booking.id))) return true;
        if (booking.npcId) talentIds.add(booking.npcId);
        return false;
    });
    return { kept, talentIds: [...talentIds] };
};

export const mergeTalentIds = (known: unknown, added: readonly string[]): string[] => {
    const before = Array.isArray(known) ? known as string[] : [];
    if (!added.length) return before;
    const all = new Set(before.filter(item => typeof item === 'string' && item));
    const size = all.size;
    for (const talentId of added) all.add(talentId);
    return all.size === size && size === before.length ? before : [...all].sort();
};

/* A studio that has wound down keeps its company record for ever (28 of 50 studios in a 40-year career), and with it the
   ideas and the memory it planned with: 82 KB each, normalized several times a week. The AI never plans for it again
   (CLOSED and SOLD_MERGED are final), the press reads ideas for 8 weeks, and the rivals' planning reads only the newest 96
   concepts of the whole industry. Two years after its last week it keeps the concepts that are still unmade, with the
   ideas about them (a player who buys the company inherits those, subsidiaryOperations.ts), its momentum, its record and
   its books; the rest of its planning memory goes. This runs in the week itself (not when the career is saved), because a
   save protects the planning memory of every company. */
export const CLOSED_STUDIO_REST_AFTER_WEEKS = 104;
const FINAL_STUDIO_STATUSES = new Set(['CLOSED', 'SOLD_MERGED']);
/** the newest concepts the planning of every company reads (industryContentShadow.ts) */
const INDUSTRY_RECENT_CONCEPTS = 96;

const isUnmade = (item: IndustryContentFingerprint): boolean => item.lifecycle === 'SELECTED';

export const isClosedStudioReadyToRest = (studio: NPCStudioState | undefined, absoluteWeek: number): boolean => {
    const ai = studio?.ai;
    if (!ai || !ai.intelligence || ai.controller !== 'AI' || !FINAL_STUDIO_STATUSES.has(String(ai.status))) return false;
    if (!(absoluteWeek - Number(ai.lastProcessedAbsoluteWeek) > CLOSED_STUDIO_REST_AFTER_WEEKS)) return false;
    const { proposals, shadowComparisons, processedKeys, learning, content } = ai.intelligence;
    const before = absoluteWeek - CLOSED_STUDIO_REST_AFTER_WEEKS;
    if (content.selectedFingerprints.some(item => item.createdAtAbsoluteWeek > before) || proposals.some(item => item.absoluteWeek > before)) return false;
    const unmade = new Set(content.selectedFingerprints.filter(isUnmade).map(item => item.id));
    return shadowComparisons.length > 0 || processedKeys.length > 0 || learning.samples.length > 0 || learning.processedEvidenceIds.length > 0
        || content.selectedFingerprints.length > unmade.size || content.recentNoveltySignatures.length > 0 || content.materializationKeys.length > 0
        || proposals.some(item => !item.contentFingerprintId || !unmade.has(item.contentFingerprintId));
};

/** None of this studio's concepts can be read again: the industry has enough newer ones that none is among the newest, and
 *  no film in the making (a project it sold, say) still finds its concept here for want of its own copy. */
export const closedStudioConceptsAreUnread = (studio: NPCStudioState, world: WorldState, absoluteWeek: number): boolean => {
    let newer = 0;
    const before = absoluteWeek - CLOSED_STUDIO_REST_AFTER_WEEKS;
    const count = (state: IndustryIntelligenceState | undefined): void => {
        for (const item of state?.content?.selectedFingerprints || []) if (item.createdAtAbsoluteWeek > before) newer += 1;
    };
    for (const other of Object.values(world.studios || {})) count(other.ai?.intelligence);
    for (const platform of Object.values(world.platforms || {})) count(platform.ai?.intelligence);
    for (const operator of Object.values(world.streamingPlatformEcosystem?.operators || {})) count(operator.intelligence);
    if (newer < INDUSTRY_RECENT_CONCEPTS * 2) return false;
    const own = new Set((studio.ai?.intelligence?.content.selectedFingerprints || []).map(item => item.id));
    return !Object.values(world.industryProductions || {}).some(production => (
        !['RELEASED', 'DELIVERED', 'CANCELLED'].includes(production.status)
        && production.studioAiExecution !== undefined
        && production.studioAiExecution.fingerprintSnapshot === undefined
        && own.has(production.studioAiExecution.fingerprintId)
    ));
};

export const restClosedStudio = (studio: NPCStudioState): NPCStudioState => {
    const intelligence = studio.ai!.intelligence!;
    const selectedFingerprints = intelligence.content.selectedFingerprints.filter(isUnmade);
    const unmade = new Set(selectedFingerprints.map(item => item.id));
    return {
        ...studio,
        ai: {
            ...studio.ai!,
            intelligence: {
                ...intelligence,
                learning: { ...intelligence.learning, samples: [], processedEvidenceIds: [] },
                proposals: intelligence.proposals.filter(item => Boolean(item.contentFingerprintId) && unmade.has(item.contentFingerprintId!)),
                shadowComparisons: [],
                processedKeys: [],
                content: { ...intelligence.content, selectedFingerprints, recentNoveltySignatures: [], materializationKeys: [] },
            },
        },
    };
};

/* The 40-60 local streaming services plan like the studios do, but nobody acts on their ideas or inherits them: their last 36
   ideas and the list of novelty marks are written and never read (the concepts they chose, the keys that keep a lane from
   running twice, their momentum and what they learned are). Kept at rest they were 1.8 MB of a 40-year career, normalized
   twice a week. A save keeps the concepts and gives up the two lists. */
export const restEcosystemMemories = <T extends StreamingPlatformEcosystemState>(ecosystem: T): T => {
    const operators = ecosystem?.operators;
    if (!operators) return ecosystem;
    let changed = false;
    const next = Object.fromEntries(Object.entries(operators).map(([operatorId, operator]) => {
        const intelligence = operator.intelligence;
        if (!intelligence || (!intelligence.proposals.length && !intelligence.shadowComparisons.length && !intelligence.content.recentNoveltySignatures.length)) return [operatorId, operator];
        changed = true;
        return [operatorId, { ...operator, intelligence: { ...intelligence, proposals: [], shadowComparisons: [], content: { ...intelligence.content, recentNoveltySignatures: [] } } }];
    }));
    return changed ? { ...ecosystem, operators: next } : ecosystem;
};
