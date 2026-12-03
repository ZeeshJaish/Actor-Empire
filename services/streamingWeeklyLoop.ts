import { advanceOriginalPitches } from './originalsPitches';
import { getStreamingRenameBuzz } from './streamingRenameBuzz';
import { runOriginalLicenceWeek, runOriginalPitchRivalsWeek } from './originalsRivals';
import { gameWeekText } from './gameWeek';
import { processAuctionFutureFunding } from './streamingAuctionFunding';
import type {
    OwnedStreamingLedgerEntry,
    OwnedStreamingPlatformState,
    OwnedStreamingWeeklyCausalDriver,
    OwnedStreamingWeeklyDecision,
    OwnedStreamingWeeklySnapshot,
    OwnedStreamingTitleWeekPerformance,
    OwnedStreamingGrowthAttribution,
    Player,
    StreamingWeeklyPlanId,
} from '../types';
import { createDeterministicId, createDeterministicRng } from './deterministicRandom';
import { getAbsoluteWeek } from './legacyLogic';
import { getStreamingMarketCycle } from './streamingMarketSupply';
import { processHistoricalMarketRivalWeek } from './historicalMarketRivals';
import { advanceStreamingOpportunityMarket, processRivalBrokeredOpportunityWeek } from './streamingOpportunityMarket';
import {
    compactOwnedStreamingPlatformForPersistence,
    normalizeOwnedStreamingPlatformState,
} from './ownedStreamingPlatform';
import { resolveStreamingProductionReadiness } from './streamingProductionReadiness';
import { getOwnedStreamingProgramEntries } from './streamingOriginals';
import { commitStreamingQuarterSeasonCycle } from './streamingQuarterSeason';
import { evaluateStreamingRightsCompliance, processStreamingPrivateOffersWeek } from './streamingRightsMarketplace';
import { processStreamingBuyerAuctionsWeek } from './streamingBuyerAuctions';
import {
    completeDueStreamingTechnologyProjects,
    getStreamingTechnologyWeeklyCost,
} from './streamingTechnologyCampus';
import {
    completeDueStreamingProductDevelopments,
    getStreamingProductWeeklyEffects,
} from './streamingProductSuite';
import {
    getStreamingGrowthEffects,
    resolveStreamingArtworkTest,
} from './streamingPromotion';
import {
    completeDueStreamingExecutiveDevelopment,
    getStreamingGovernanceWeeklyCost,
} from './streamingLeadershipGovernance';
import {
    commitStreamingCompetitiveWorldWeek,
    getStreamingCompetitiveWeeklyEffects,
} from './streamingCompetitiveWorld';
import { creditPlatformStreamingRoyaltySeller } from './platformAi/platformAiDistress';
import { commitPlatformAiExternalCommitment } from './platformAi/platformAiExternalCommitments';
import {
    completeDueStreamingAcquisitionIntegrations,
    getStreamingAcquisitionWeeklyEffects,
} from './streamingAcquisitions';
import { commitStreamingPublicMarketWeek } from './streamingPublicMarkets';
import {
    commitStreamingCrisisSecurityWeek,
    getStreamingCrisisWeeklyEffects,
} from './streamingCrisisSecurity';
import { getStreamingEraWeeklyEffects } from './streamingLegacy';
import { advanceDueStreamingResearchPrograms } from './streamingResearchLifecycle';
import { completeDueStreamingCampusProjects } from './streamingCampusConstruction';
import {
    commitStreamingInfrastructureOperationsWeek,
    getStreamingInfrastructureOperationsEffects,
} from './streamingInfrastructureOperations';
import { commitStreamingInfrastructureProgressionWeek } from './streamingInfrastructureProgression';
import { calculateStreamingMarketOperatingCosts } from './streamingMarkets';
import {
    calculateStreamingSignedRoyaltyAllocations,
    calculateStreamingRunwayFromTrailingCosts,
    calculateStreamingSubscriptionRevenueFullCurrency,
} from './streamingEconomyCore';
import { createPlayerStreamingTitleRouteEvaluator } from './streamingContentAvailability';
import { getWorldStreamingPlayerOutcome } from './worldEconomy/worldStreamingCompetition';
import { getWorldStreamingPlayerCustomerOutcome } from './worldEconomy/worldStreamingCustomers';
import { getWorldStreamingPlayerViewingOutcome } from './worldEconomy/worldStreamingViewing';
import { processOwnedStreamingLaunchMarketingWeek } from './streamingLaunchMarketingLifecycle';
import { fibreWeeklyHoldCost } from './streamingFibreLadder';
import { recognizeStreamingContentCost } from './streamingContentAccounting';
import { getStreamingAdditionalOperatingExpense } from './streamingOperatingExpenses';
import { createStreamingMarketTaxAssessment, getStreamingCountryServedAudience } from './streamingMarketEconomics';
import { finalizeStreamingMaintenanceTax } from './streamingMarketTaxSettlement';
import { completeDueStreamingInfrastructureExpansion } from './streamingInfrastructure';
import { completeDueStreamingNetworkOrders, recountStreamingNetworkCapacity } from './streamingNetworkOrders';
import {
    calculateStreamingFundingPressure,
    getStreamingBlendedMonthlyPrice,
} from './streamingPricingEconomy';
import { streamingSharingEnforcementWeeklyCost } from './streamingSharingPolicy';
import {
    resolveStreamingDeliveryLoad,
    streamingDeliveryPhaseIn,
    streamingDeliveryWeeklyCost,
} from './streamingDeliveryLoad';
import {
    payDownStreamingTechDebt,
    resolveStreamingPlatformTechDebt,
    resolveStreamingTechTree,
    streamingTechOverloadFactor,
    streamingTechPlaybackBoost,
} from './streamingTechTreeCatalogue';
import { streamingCampaignWeekCost } from './campaigns/streamingCampaignEffects';

const clamp = (value: number, minimum: number, maximum: number): number => (
    Math.min(maximum, Math.max(minimum, Number.isFinite(value) ? value : minimum))
);

const roundMoney = (value: number): number => Math.max(0, Math.round(value));
const roundRate = (value: number): number => Math.round(value * 10_000) / 10_000;
const roundPercent = (value: number): number => Math.round(value * 100) / 100;
const distributeIntegerTotal = (total: number, weights: number[]): number[] => {
    if (!weights.length) return [];
    const safeTotal = Math.max(0, Math.round(total));
    const weightTotal = Math.max(0.0001, weights.reduce((sum, weight) => sum + Math.max(0, weight), 0));
    const exact = weights.map(weight => safeTotal * Math.max(0, weight) / weightTotal);
    const allocated = exact.map(value => Math.floor(value));
    let remainder = safeTotal - allocated.reduce((sum, value) => sum + value, 0);
    exact
        .map((value, index) => ({ index, fraction: value - Math.floor(value) }))
        .sort((left, right) => right.fraction - left.fraction || left.index - right.index)
        .forEach(item => {
            if (remainder <= 0) return;
            allocated[item.index] += 1;
            remainder -= 1;
        });
    return allocated;
};

export interface StreamingWeeklyPlanDefinition {
    id: StreamingWeeklyPlanId;
    label: string;
    kicker: string;
    description: string;
    cashCost: number;
    preview: string[];
    risk: string;
    acquisitionRateDelta: number;
    churnRateDelta: number;
    engagementRateDelta: number;
    demandMultiplier: number;
    playbackBoost: number;
}

export const STREAMING_WEEKLY_PLANS: StreamingWeeklyPlanDefinition[] = [
    {
        id: 'AUDIENCE_PUSH',
        label: 'Turn up the premiere',
        kicker: 'AUDIENCE GROWTH',
        description: 'Buy a concentrated discovery push around this week’s strongest programming beat.',
        cashCost: 1_200_000,
        preview: ['Faster subscriber acquisition', 'More premiere demand', 'Small cancellation-pressure risk'],
        risk: 'Higher demand can expose a thin delivery stack.',
        acquisitionRateDelta: 0.012,
        churnRateDelta: 0.001,
        engagementRateDelta: 0.01,
        demandMultiplier: 1.08,
        playbackBoost: 0,
    },
    {
        id: 'RELIABILITY_GUARD',
        label: 'Protect every stream',
        kicker: 'NETWORK CONTROL',
        description: 'Reserve operational headroom and put the network team on a higher-support posture.',
        cashCost: 900_000,
        preview: ['Higher playback success', 'Lower cancellation pressure', 'Slower acquisition than a campaign'],
        risk: 'The spend protects trust but creates little direct awareness.',
        acquisitionRateDelta: -0.001,
        churnRateDelta: -0.0005,
        engagementRateDelta: 0.004,
        demandMultiplier: 0.98,
        playbackBoost: 0.7,
    },
    {
        id: 'RETENTION_SPOTLIGHT',
        label: 'Give viewers a next watch',
        kicker: 'RETENTION PROGRAMMING',
        description: 'Reframe the home experience around a returning series and the deepest catalog lane.',
        cashCost: 650_000,
        preview: ['Lower weekly churn', 'Higher engagement', 'Moderate acquisition lift'],
        risk: 'Protects existing members more than it creates an opening-week spike.',
        acquisitionRateDelta: 0.003,
        churnRateDelta: -0.004,
        engagementRateDelta: 0.035,
        demandMultiplier: 1.02,
        playbackBoost: 0.08,
    },
];

export interface StreamingCeoBriefItem {
    label: string;
    title: string;
    detail: string;
    tone: 'POSITIVE' | 'WATCH' | 'CRITICAL' | 'NEUTRAL';
}

export interface StreamingWeeklyCeoLoop {
    available: boolean;
    absoluteWeek: number;
    targetAbsoluteWeek: number;
    programWeek: number;
    latestSnapshot: OwnedStreamingWeeklySnapshot | null;
    previousSnapshot: OwnedStreamingWeeklySnapshot | null;
    hasUnreviewedResult: boolean;
    urgent: StreamingCeoBriefItem;
    opportunity: StreamingCeoBriefItem;
    upcoming: StreamingCeoBriefItem;
    nextWeekHook: string;
    lockedDecision: OwnedStreamingWeeklyDecision | null;
    planOptions: StreamingWeeklyPlanDefinition[];
}

const getProgramWeek = (platform: OwnedStreamingPlatformState, absoluteWeek: number): number => (
    platform.launchCommit
        ? Math.max(1, absoluteWeek - platform.launchCommit.committedAtAbsoluteWeek + 1)
        : 0
);

const getNextSlateEntry = (platform: OwnedStreamingPlatformState, programWeek: number) => (
    platform.launchSlate?.entries
        .filter(entry => entry.launchWeek > programWeek)
        .sort((left, right) => left.launchWeek - right.launchWeek)[0] || null
);

const buildBriefItems = (
    platform: OwnedStreamingPlatformState,
    latestSnapshot: OwnedStreamingWeeklySnapshot | null,
    programWeek: number,
): Pick<StreamingWeeklyCeoLoop, 'urgent' | 'opportunity' | 'upcoming' | 'nextWeekHook'> => {
    const operations = latestSnapshot?.operations;
    const nextEntry = getNextSlateEntry(platform, programWeek);
    const runway = latestSnapshot?.cashRunwayWeeks ?? platform.metrics.cashRunwayWeeks;
    const churn = latestSnapshot?.churnRate ?? 0;
    const capacityUtilization = operations?.capacityUtilizationPercent ?? 0;

    let urgent: StreamingCeoBriefItem = {
        label: 'URGENT ISSUE',
        title: 'Protect the founding audience',
        detail: 'The first complete cohort has not reported yet. Choose what the operating team should prioritize.',
        tone: 'WATCH',
    };
    if (runway > 0 && runway < 8) urgent = {
        label: 'URGENT ISSUE',
        title: 'Runway has entered the danger zone',
        detail: `${runway.toFixed(1)} weeks of current burn remain. Growth without cash discipline can strand the slate.`,
        tone: 'CRITICAL',
    };
    else if (capacityUtilization >= 85) urgent = {
        label: 'URGENT ISSUE',
        title: 'Peak demand is closing on capacity',
        detail: `${capacityUtilization.toFixed(0)}% of burst capacity was used last week. Another event spike needs protection.`,
        tone: capacityUtilization >= 100 ? 'CRITICAL' : 'WATCH',
    };
    else if (churn >= 0.024) urgent = {
        label: 'URGENT ISSUE',
        title: 'Cancellation pressure is visible',
        detail: `${(churn * 100).toFixed(1)}% weekly churn means viewers are not finding a strong enough next watch.`,
        tone: churn >= 0.035 ? 'CRITICAL' : 'WATCH',
    };
    else if (operations) urgent = {
        label: 'URGENT ISSUE',
        title: operations.netCashContribution < 0 ? 'The service is consuming cash' : 'Do not waste a stable week',
        detail: operations.netCashContribution < 0
            ? 'Operating cash contribution was negative. The next plan needs a clear reason to spend.'
            : 'Delivery and audience signals are controlled; the risk is losing momentum between programming beats.',
        tone: operations.netCashContribution < 0 ? 'WATCH' : 'NEUTRAL',
    };

    const opportunity: StreamingCeoBriefItem = nextEntry ? {
        label: 'OPPORTUNITY',
        title: `${nextEntry.title} can carry the next beat`,
        detail: `Program week ${nextEntry.launchWeek} is the next locked premiere. The weekly posture can build toward it now.`,
        tone: 'POSITIVE',
    } : {
        label: 'OPPORTUNITY',
        title: 'Turn the opening library into habit',
        detail: 'No later launch-slate premiere is scheduled. A retention posture can extend the catalog’s useful life.',
        tone: 'POSITIVE',
    };

    const expiringLicense = platform.catalogLicenses
        .filter(license => license.status === 'ACTIVE')
        .sort((left, right) => left.expiresAtAbsoluteWeek - right.expiresAtAbsoluteWeek)[0];
    const upcoming: StreamingCeoBriefItem = nextEntry ? {
        label: 'UPCOMING EVENT',
        title: `Premiere in ${Math.max(1, nextEntry.launchWeek - programWeek)} program week${nextEntry.launchWeek - programWeek === 1 ? '' : 's'}`,
        detail: `${nextEntry.title} is locked for week ${nextEntry.launchWeek} with a ${nextEntry.marketingPlan.toLowerCase()} marketing beat.`,
        tone: 'NEUTRAL',
    } : expiringLicense ? {
        label: 'UPCOMING EVENT',
        title: `${expiringLicense.titleAtSigning} has a rights clock`,
        detail: `The current license expires in ${Math.max(0, expiringLicense.expiresAtAbsoluteWeek - (latestSnapshot?.absoluteWeek || 0))} game weeks.`,
        tone: 'WATCH',
    } : {
        label: 'UPCOMING EVENT',
        title: 'The next weekly report',
        detail: 'Audience movement, delivery and cash contribution will close together on the next processed game week.',
        tone: 'NEUTRAL',
    };

    return {
        urgent,
        opportunity,
        upcoming,
        nextWeekHook: operations?.nextWeekHook
            || (nextEntry
                ? `${nextEntry.title} is the next programmed test of the platform promise.`
                : 'The locked twelve-week slate has no later premiere; content-gap pressure will keep rising.'),
    };
};

export const getStreamingWeeklyCeoLoop = (player: Player): StreamingWeeklyCeoLoop => {
    const platform = normalizeOwnedStreamingPlatformState(player.ownedStreamingPlatform, player.id);
    const absoluteWeek = getAbsoluteWeek(player.age, player.currentWeek);
    const programWeek = getProgramWeek(platform, absoluteWeek);
    const history = platform.weeklyHistory
        .filter(snapshot => snapshot.absoluteWeek > (platform.launchCommit?.committedAtAbsoluteWeek || Number.MAX_SAFE_INTEGER))
        .sort((left, right) => left.absoluteWeek - right.absoluteWeek);
    const latestSnapshot = history.at(-1) || null;
    const previousSnapshot = history.at(-2) || null;
    const targetAbsoluteWeek = absoluteWeek + 1;
    const lockedDecision = platform.weeklyDecisions.find(decision => (
        decision.targetAbsoluteWeek === targetAbsoluteWeek && decision.status === 'LOCKED'
    )) || null;
    const brief = buildBriefItems(platform, latestSnapshot, programWeek);

    return {
        available: platform.lifecycle === 'ACTIVE' && Boolean(platform.launchCommit),
        absoluteWeek,
        targetAbsoluteWeek,
        programWeek,
        latestSnapshot,
        previousSnapshot,
        hasUnreviewedResult: Boolean(
            latestSnapshot
            && latestSnapshot.absoluteWeek > (platform.lastAcknowledgedWeeklyReportAbsoluteWeek ?? -1)
        ),
        ...brief,
        lockedDecision,
        planOptions: STREAMING_WEEKLY_PLANS,
    };
};

export const lockStreamingWeeklyPlan = (
    player: Player,
    planId: StreamingWeeklyPlanId,
): { player: Player; changed: boolean; reason?: 'NOT_LIVE' | 'ALREADY_LOCKED' | 'INSUFFICIENT_TREASURY' | 'UNKNOWN_PLAN' } => {
    const platform = normalizeOwnedStreamingPlatformState(player.ownedStreamingPlatform, player.id);
    if (platform.lifecycle !== 'ACTIVE' || !platform.launchCommit) {
        return { player, changed: false, reason: 'NOT_LIVE' };
    }
    const plan = STREAMING_WEEKLY_PLANS.find(item => item.id === planId);
    if (!plan) return { player, changed: false, reason: 'UNKNOWN_PLAN' };
    const selectedAtAbsoluteWeek = getAbsoluteWeek(player.age, player.currentWeek);
    const targetAbsoluteWeek = selectedAtAbsoluteWeek + 1;
    if (platform.weeklyDecisions.some(decision => decision.targetAbsoluteWeek === targetAbsoluteWeek)) {
        return { player, changed: false, reason: 'ALREADY_LOCKED' };
    }
    if (platform.treasuryCash < plan.cashCost) {
        return { player, changed: false, reason: 'INSUFFICIENT_TREASURY' };
    }

    const idempotencyKey = `weekly-plan:${targetAbsoluteWeek}`;
    const decision: OwnedStreamingWeeklyDecision = {
        id: createDeterministicId('streaming_decision', platform.simulationSeed, idempotencyKey),
        idempotencyKey,
        planId: plan.id,
        label: plan.label,
        selectedAtAbsoluteWeek,
        targetAbsoluteWeek,
        cashCost: plan.cashCost,
        status: 'LOCKED',
        appliedAtAbsoluteWeek: null,
        outcomeNote: null,
    };
    const ledger: OwnedStreamingLedgerEntry = {
        id: createDeterministicId('streaming_event', platform.simulationSeed, idempotencyKey),
        idempotencyKey,
        absoluteWeek: selectedAtAbsoluteWeek,
        type: 'WEEKLY_PLAN_SELECTED',
        summary: `${plan.label} locked for the next platform week.`,
        source: 'PLAYER_ACTION',
        metadata: {
            planId: plan.id,
            targetAbsoluteWeek,
            cashCost: plan.cashCost,
        },
    };
    return {
        player: {
            ...player,
            ownedStreamingPlatform: compactOwnedStreamingPlatformForPersistence({
                ...platform,
                weeklyDecisions: [...platform.weeklyDecisions, decision],
                eventLedger: [...platform.eventLedger, ledger],
            }, player.id),
        },
        changed: true,
    };
};

export const acknowledgeStreamingWeeklyReport = (
    player: Player,
    absoluteWeek: number,
): Player => {
    const platform = normalizeOwnedStreamingPlatformState(player.ownedStreamingPlatform, player.id);
    if (!platform.weeklyHistory.some(snapshot => snapshot.absoluteWeek === absoluteWeek)) return player;
    if ((platform.lastAcknowledgedWeeklyReportAbsoluteWeek ?? -1) >= absoluteWeek) return player;
    return {
        ...player,
        ownedStreamingPlatform: compactOwnedStreamingPlatformForPersistence({
            ...platform,
            lastAcknowledgedWeeklyReportAbsoluteWeek: absoluteWeek,
        }, player.id),
    };
};

const buildNextWeekHook = (
    platform: OwnedStreamingPlatformState,
    programWeek: number,
    capacityUtilizationPercent: number,
    cashRunwayWeeks: number,
): string => {
    if (capacityUtilizationPercent >= 85) {
        return `Regional peak load is forecast to test ${Math.round(capacityUtilizationPercent)}% of current burst capacity again.`;
    }
    if (cashRunwayWeeks < 8) {
        return `${cashRunwayWeeks.toFixed(1)} weeks of current burn remain before the treasury needs a new answer.`;
    }
    const nextEntry = getNextSlateEntry(platform, programWeek);
    if (nextEntry) {
        return `${nextEntry.title} arrives in ${Math.max(1, nextEntry.launchWeek - programWeek)} program week${nextEntry.launchWeek - programWeek === 1 ? '' : 's'}.`;
    }
    const expiring = platform.catalogLicenses
        .filter(license => license.status === 'ACTIVE' && license.windowType !== 'PERMANENT')
        .sort((left, right) => left.expiresAtAbsoluteWeek - right.expiresAtAbsoluteWeek)[0];
    if (expiring) return `${expiring.titleAtSigning} is the next catalog right approaching expiry.`;
    return 'The opening slate has no later premiere; content-gap pressure will rise next week.';
};

export const processOwnedStreamingPlatformWeek = (
    player: Player,
): { player: Player; processed: boolean; snapshot: OwnedStreamingWeeklySnapshot | null } => {
    // A legacy career keeps every quote on its current three-week shelf. The
    // next rotation is the first one that may use the new value model.
    if (['FOUNDING', 'ACTIVE'].includes(player.ownedStreamingPlatform.lifecycle)
        && player.ownedStreamingPlatform.marketQuotePolicy?.version !== 3) {
        const priorPolicy = player.ownedStreamingPlatform.marketQuotePolicy;
        const currentCycle = getStreamingMarketCycle(getAbsoluteWeek(player.age, player.currentWeek));
        const previousVersion = priorPolicy && currentCycle >= priorPolicy.effectiveCycle ? 2 : 1;
        player = {
            ...player,
            ownedStreamingPlatform: {
                ...player.ownedStreamingPlatform,
                marketQuotePolicy: {
                    version: 3,
                    effectiveCycle: currentCycle + 1,
                    previousVersion,
                },
            },
        };
    }
    /* #294: rivals move first: what a rival takes this week is gone before the room is refilled */
    player = runOriginalLicenceWeek(runOriginalPitchRivalsWeek(player));
    player = advanceOriginalPitches(advanceStreamingOpportunityMarket(player));
    player = processRivalBrokeredOpportunityWeek(player, getAbsoluteWeek(player.age, player.currentWeek));
    player = processHistoricalMarketRivalWeek(player);
    const absoluteWeek = getAbsoluteWeek(player.age, player.currentWeek);
    const auctionSessionSnapshot = player.ownedStreamingPlatform.buyerAuctionSessions
        .map(session => `${session.id}:${session.status}`).join('|');
    player = processStreamingBuyerAuctionsWeek(player);
    player = processAuctionFutureFunding(player, absoluteWeek);
    const auctionsChanged = auctionSessionSnapshot !== player.ownedStreamingPlatform.buyerAuctionSessions
        .map(session => `${session.id}:${session.status}`).join('|');
    const privateOffers = processStreamingPrivateOffersWeek(player, absoluteWeek);
    player = privateOffers.player;
    const launchMarketing = processOwnedStreamingLaunchMarketingWeek(player);
    player = launchMarketing.player;
    const infrastructureCompletion = completeDueStreamingInfrastructureExpansion(player);
    player = infrastructureCompletion.player;
    // #89: each region's network order due this week goes into service, and a network counted before #89 is recounted once
    player = completeDueStreamingNetworkOrders(player).player;
    player = recountStreamingNetworkCapacity(player).player;
    let normalizedPlatform = normalizeOwnedStreamingPlatformState(player.ownedStreamingPlatform, player.id);

    /* Start the service-standard clock the first week anyone looks.

       The standard a market is graded against climbs with this number, and for
       a platform founded this week it is the founding week either way. The
       reason it is stamped rather than derived from the launch commit is the
       career that is already twenty years deep: deriving it would regrade every
       market it holds against two decades of drift it never lived through, and
       take away ground the player earned under the old rules. Nobody loses
       anything; the climb simply starts from here. */
    if (normalizedPlatform.serviceStandardFromWeek === undefined) {
        normalizedPlatform = { ...normalizedPlatform, serviceStandardFromWeek: absoluteWeek };
        player = {
            ...player,
            ownedStreamingPlatform: {
                ...player.ownedStreamingPlatform,
                serviceStandardFromWeek: absoluteWeek,
            },
        };
    }

    /* Start rivals' tech pace the first week a live service runs under it (#69): stamped, not derived
       from the launch, for the same reason as the service standard above. A career years deep sees
       its rivals move on from here, not jump ahead by every year it has already played. */
    if (normalizedPlatform.launchCommit && normalizedPlatform.rivalTechFromWeek === undefined) {
        normalizedPlatform = { ...normalizedPlatform, rivalTechFromWeek: absoluteWeek };
        player = {
            ...player,
            ownedStreamingPlatform: {
                ...player.ownedStreamingPlatform,
                rivalTechFromWeek: absoluteWeek,
            },
        };
    }

    const launchCommit = normalizedPlatform.launchCommit;
    const weekKey = `owned-streaming-week:${absoluteWeek}`;
    if (
        normalizedPlatform.lifecycle !== 'ACTIVE'
        || !launchCommit
        || absoluteWeek <= launchCommit.committedAtAbsoluteWeek
        || (normalizedPlatform.lastProcessedAbsoluteWeek !== null && absoluteWeek <= normalizedPlatform.lastProcessedAbsoluteWeek)
        || normalizedPlatform.processedWeekKeys.includes(weekKey)
    ) {
        /* 2026-11-12 (player report: executives trained before the launch stayed "training" and never
           levelled up): training can be bought before the launch, but it only finished in the live week
           below. It now finishes when its week comes, launched or not. */
        let trainingFinished = false;
        if (normalizedPlatform.lifecycle !== 'ACTIVE' || !launchCommit) {
            const current = normalizeOwnedStreamingPlatformState(player.ownedStreamingPlatform, player.id);
            const due = completeDueStreamingExecutiveDevelopment(current, absoluteWeek);
            if (due.completedPrograms.length) {
                trainingFinished = true;
                player = {
                    ...player,
                    ownedStreamingPlatform: compactOwnedStreamingPlatformForPersistence({
                        ...due.platform,
                        eventLedger: [...due.platform.eventLedger, ...due.ledgerEntries],
                    }, player.id),
                };
            }
        }
        return {
            player,
            processed: auctionsChanged
                || privateOffers.resolvedOfferIds.length > 0
                || launchMarketing.processed
                || infrastructureCompletion.changed
                || trainingFinished,
            snapshot: null,
        };
    }
    const leadershipCompletion = completeDueStreamingExecutiveDevelopment(normalizedPlatform, absoluteWeek);
    const researchCompletion = advanceDueStreamingResearchPrograms(leadershipCompletion.platform, absoluteWeek);
    const campusCompletion = completeDueStreamingCampusProjects(researchCompletion.platform, absoluteWeek);
    const technologyCompletion = completeDueStreamingTechnologyProjects(campusCompletion.platform, absoluteWeek);
    const productCompletion = completeDueStreamingProductDevelopments(technologyCompletion.platform, absoluteWeek);
    const acquisitionCompletion = completeDueStreamingAcquisitionIntegrations(productCompletion.platform, absoluteWeek);
    const rightsCompliance = evaluateStreamingRightsCompliance(acquisitionCompletion.platform, absoluteWeek);
    const platform = rightsCompliance.platform;
    const productEffects = getStreamingProductWeeklyEffects(platform);
    const competitiveEffects = getStreamingCompetitiveWeeklyEffects(platform, absoluteWeek);
    const acquisitionEffects = getStreamingAcquisitionWeeklyEffects(platform);
    const crisisEffects = getStreamingCrisisWeeklyEffects(platform);
    /* 2026-12-03: a rename's weeks of buzz (older saves without the world customer model read it here) */
    const renameBuzz = getStreamingRenameBuzz(platform.identity, absoluteWeek);
    const infrastructureOperationsEffects = getStreamingInfrastructureOperationsEffects(platform);
    const eraEffects = getStreamingEraWeeklyEffects(platform);

    const rng = createDeterministicRng(`${platform.simulationSeed}:weekly:${absoluteWeek}`);
    const programWeek = getProgramWeek(platform, absoluteWeek);
    const worldCustomerOutcome = player.world.worldStreamingCustomers?.lastProcessedAbsoluteWeek === absoluteWeek
        ? getWorldStreamingPlayerCustomerOutcome(player.world.worldStreamingCustomers,
            platform.marketOperations.some(operation=>operation.scope==='COUNTRY' && operation.countryId)
                || Boolean(platform.identity?.dayOneMarketIds?.length))
        : null;
    const worldViewingOutcome = player.world.worldStreamingViewing?.lastProcessedAbsoluteWeek === absoluteWeek
        ? getWorldStreamingPlayerViewingOutcome(player.world.worldStreamingViewing)
        : null;
    const previousSubscribers = worldCustomerOutcome
        ? worldCustomerOutcome.startingPaidAccounts
        : Math.max(platform.metrics.subscribers, launchCommit.initialSubscribers);
    const slateEntries = getOwnedStreamingProgramEntries({
        ...player,
        ownedStreamingPlatform: platform,
    });
    const releasesThisWeek = slateEntries.filter(entry => entry.launchWeek === programWeek);
    /* B19 (2026-11-15): a weekly series still coming out (an Original's own episode count, else 8) has an episode
       out this week: the week's line says so instead of "A quiet week" (the line only; the numbers are unchanged) */
    const weeklyDrop = slateEntries.find(entry => entry.releasePattern === 'WEEKLY' && entry.launchWeek < programWeek
        && programWeek - entry.launchWeek < (platform.originalCommissions.find(item => item.canonicalProjectId === entry.projectId)?.episodes || 8));
    const recentEntries = slateEntries.filter(entry => (
        entry.launchWeek <= programWeek && programWeek - entry.launchWeek <= (entry.releasePattern === 'WEEKLY' ? 5 : 2)
    ));
    const availableEntries = slateEntries.filter(entry => entry.launchWeek <= programWeek);
    const genreBreadth = new Set(availableEntries.map(entry => entry.genre)).size;
    const activeOriginal = availableEntries.some(entry => entry.source === 'ORIGINAL');
    const longContentGap = releasesThisWeek.length === 0
        && !slateEntries.some(entry => entry.launchWeek > programWeek && entry.launchWeek <= programWeek + 2);
    const marketingHeat = releasesThisWeek.reduce((sum, entry) => (
        sum + (entry.marketingPlan === 'EVENT' ? 14 : entry.marketingPlan === 'STANDARD' ? 8 : 4)
    ), 0);
    const contentFreshness = clamp(
        34
        + Math.min(20, platform.catalogProjectIds.length * 2.5)
        + Math.min(16, genreBreadth * 4)
        + Math.min(24, recentEntries.length * 8)
        + marketingHeat
        + (activeOriginal ? 7 : 0)
        - (longContentGap ? 18 : 0),
        20,
        100,
    );

    const decision = platform.weeklyDecisions.find(item => (
        item.status === 'LOCKED' && item.targetAbsoluteWeek === absoluteWeek
    )) || null;
    const plan = decision ? STREAMING_WEEKLY_PLANS.find(item => item.id === decision.planId) || null : null;
    const growthAction = platform.growthActions.find(item => (
        item.status === 'LOCKED' && item.targetAbsoluteWeek === absoluteWeek
    )) || null;
    const growthEffects = growthAction ? getStreamingGrowthEffects(platform, growthAction) : null;
    const legacyWeightedArpu = getStreamingBlendedMonthlyPrice(platform);
    const worldCompetitionOutcome = player.world.worldStreamingCompetition?.lastProcessedAbsoluteWeek === absoluteWeek
        ? getWorldStreamingPlayerOutcome(player.world.worldStreamingCompetition)
        : null;
    const worldCompetitionTargetSubscribers = worldCompetitionOutcome?.households;
    const worldCompetitionEffectiveMonthlyPrice = worldCompetitionOutcome && worldCompetitionOutcome.households > 0
        ? worldCompetitionOutcome.monthlySubscriptionRevenue / worldCompetitionOutcome.households
        : legacyWeightedArpu;
    const worldCompetitionPlanAllocations = worldCompetitionOutcome?.planAllocations || [];
    const worldCompetitionTopRival = (() => {
        if (!player.world.worldStreamingCompetition) return null;
        const totals = new Map<string, { name: string; households: number }>();
        Object.values(player.world.worldStreamingCompetition.countries).forEach(country => {
            country.platformAllocations.filter(row => row.platformId !== 'PLAYER').forEach(row => {
                const current = totals.get(row.platformId) || { name: row.platformName, households: 0 };
                current.households += row.households;
                totals.set(row.platformId, current);
            });
        });
        return [...totals.values()].sort((left, right) => right.households - left.households || left.name.localeCompare(right.name))[0] || null;
    })();
    const weightedArpu = worldCustomerOutcome && worldCustomerOutcome.endingPaidAccounts > 0
        ? worldCustomerOutcome.monthlySubscriptionRevenue / worldCustomerOutcome.endingPaidAccounts
        : worldCompetitionOutcome ? worldCompetitionEffectiveMonthlyPrice : legacyWeightedArpu;
    const pricePressure = clamp((weightedArpu - 11) / 350, -0.004, 0.006);
    const weeksLive = Math.max(2, programWeek);
    const launchTail = clamp(0.018 - (weeksLive - 2) * 0.0018, 0.003, 0.018);
    const acquisitionJitter = (rng() - 0.5) * 0.004;
    const organicAcquisitionRate = clamp(
        0.004
        + launchTail
        + launchCommit.openingDemandIndex / 10_000
        + contentFreshness / 12_000
        + releasesThisWeek.length * 0.003
        + (plan?.acquisitionRateDelta || 0)
        + acquisitionJitter,
        0.002,
        0.09,
    );
    const productAdjustedAcquisitionRate = clamp(
        organicAcquisitionRate + productEffects.acquisitionRateDelta,
        0.002,
        0.09,
    );
    const acquisitionRate = clamp(
        productAdjustedAcquisitionRate
        + (growthEffects?.acquisitionRateDelta || 0)
        + competitiveEffects.acquisitionRateDelta
        + acquisitionEffects.acquisitionRateDelta
        + crisisEffects.acquisitionRateDelta
        + renameBuzz.acquisitionRateDelta
        + infrastructureOperationsEffects.acquisitionRateDelta
        + eraEffects.acquisitionRateDelta,
        0.002,
        0.09,
    );
    const counterfactualAcquisitionRate = clamp(
        productAdjustedAcquisitionRate
        + competitiveEffects.acquisitionRateDelta
        + acquisitionEffects.acquisitionRateDelta
        + crisisEffects.acquisitionRateDelta
        + renameBuzz.acquisitionRateDelta
        + infrastructureOperationsEffects.acquisitionRateDelta
        + eraEffects.acquisitionRateDelta,
        0.002,
        0.09,
    );
    const peakActivityRate = clamp(
        (0.11 + contentFreshness / 900 + releasesThisWeek.length * 0.025 + (rng() - 0.5) * 0.015)
        * (plan?.demandMultiplier || 1)
        * (1 + (productEffects.peakLoadPercent + competitiveEffects.peakLoadPercent) / 100),
        0.1,
        0.42,
    );
    const accessLoadAccounts = Math.max(worldCustomerOutcome?.accessLoadAccounts ?? previousSubscribers,
        worldViewingOutcome?.streamLoadAccounts || 0);
    const peakConcurrentStreams = Math.max(1, Math.round(accessLoadAccounts * peakActivityRate));
    /* Load units (Phase 2): a viewer needs what their plan's picture streams (1080p = 1, 4K 2.4),
       after Optimisation. A save from before keeps its load through its calibration, so only what
       changes from here moves it (streamingDeliveryLoad.ts). Capacity is counted in the same units. */
    const deliveryAllocations = worldCustomerOutcome?.planAllocations.length
        ? worldCustomerOutcome.planAllocations
        : worldCompetitionPlanAllocations.map(row => ({ planId: row.planId, paidAccounts: row.households }));
    // free and store viewers stream their own quality once it is set (#46, #47)
    const deliveryLoad = resolveStreamingDeliveryLoad(platform, deliveryAllocations, worldViewingOutcome ? {
        free: worldViewingOutcome.accessMix.freeViewingAccounts || 0,
        store: worldViewingOutcome.accessMix.storeViewingAccounts || 0,
        others: worldViewingOutcome.accessMix.paidViewingAccounts + worldViewingOutcome.accessMix.sharedViewingAccounts,
    } : undefined);
    const peakLoadUnits = Math.max(1, Math.round(peakConcurrentStreams * deliveryLoad.viewerLoad));
    const burstCapacity = Math.max(1, platform.capacity.burstConcurrentStreams * infrastructureOperationsEffects.capacityMultiplier);
    const capacityUtilizationPercent = peakLoadUnits / burstCapacity * 100;
    // Load testing (Stabilization) and No buffering (Playback, #52) leave only part of an overload's harm.
    const playbackTree = resolveStreamingTechTree(platform);
    const overloadPenalty = capacityUtilizationPercent > 100
        ? Math.min(12, (capacityUtilizationPercent - 100) * 0.16) * streamingTechOverloadFactor(playbackTree)
        : 0;
    // The infrastructure's debt (campus builds) plus the tech tree's (pushing quality fast).
    const technicalDebt = resolveStreamingPlatformTechDebt(platform);
    const reliabilityTarget = platform.infrastructureSetup?.reliabilityTarget || 97;
    const playbackSuccessRate = clamp(
        reliabilityTarget
        + platform.technologyLevels.PLAYBACK_QUALITY * 0.004
        + platform.technologyLevels.RELIABILITY * 0.002
        // Playback's steps (#52): Fast start, No buffering, Low-latency streaming
        + streamingTechPlaybackBoost(playbackTree)
        - overloadPenalty
        - technicalDebt * 0.035
        + (plan?.playbackBoost || 0)
        + eraEffects.playbackBoost
        - acquisitionEffects.reliabilityRisk * 9
        + crisisEffects.playbackDelta
        + infrastructureOperationsEffects.playbackDelta
        + (rng() - 0.5) * 0.18,
        75,
        99.98,
    );
    const playbackPressure = Math.max(0, 99.2 - playbackSuccessRate) / 180;
    const freshnessProtection = Math.max(0, contentFreshness - 55) / 15_000;
    const organicChurnRate = clamp(
        0.018
        + pricePressure
        + (longContentGap ? 0.006 : 0)
        + playbackPressure
        - freshnessProtection
        + (plan?.churnRateDelta || 0)
        + (rng() - 0.5) * 0.0025,
        0.004,
        0.09,
    );
    const productAdjustedChurnRate = clamp(
        organicChurnRate + productEffects.churnRateDelta,
        0.004,
        0.09,
    );
    const churnRate = clamp(
        productAdjustedChurnRate
        + (growthEffects?.churnRateDelta || 0)
        + competitiveEffects.churnRateDelta
        + acquisitionEffects.churnRateDelta
        + crisisEffects.churnRateDelta
        + renameBuzz.churnRateDelta
        + infrastructureOperationsEffects.churnRateDelta
        + eraEffects.churnRateDelta,
        0.004,
        0.09,
    );
    const counterfactualChurnRate = clamp(
        productAdjustedChurnRate
        + competitiveEffects.churnRateDelta
        + acquisitionEffects.churnRateDelta
        + crisisEffects.churnRateDelta
        + renameBuzz.churnRateDelta
        + infrastructureOperationsEffects.churnRateDelta
        + eraEffects.churnRateDelta,
        0.004,
        0.09,
    );
    const legacyJoinedSubscribers = Math.round(previousSubscribers * acquisitionRate);
    const legacyCancellations = Math.round(previousSubscribers * churnRate);
    const legacyOrganicJoinedSubscribers = Math.round(previousSubscribers * counterfactualAcquisitionRate);
    const legacyOrganicCancellations = Math.round(previousSubscribers * counterfactualChurnRate);
    const reactivationRate = clamp(
        0.001
        + contentFreshness / 55_000
        + (releasesThisWeek.length ? 0.001 : 0)
        + (plan?.id === 'RETENTION_SPOTLIGHT' ? 0.0015 : 0),
        0.001,
        0.012,
    );
    let reactivations = Math.round(previousSubscribers * reactivationRate);
    let joinedSubscribers = legacyJoinedSubscribers;
    let cancellations = legacyCancellations;
    let organicJoinedSubscribers = legacyOrganicJoinedSubscribers;
    let organicCancellations = legacyOrganicCancellations;
    if (worldCustomerOutcome) {
        joinedSubscribers = worldCustomerOutcome.joins;
        cancellations = worldCustomerOutcome.cancellations;
        reactivations = worldCustomerOutcome.reactivations;
        organicJoinedSubscribers = joinedSubscribers;
        organicCancellations = cancellations;
    } else if (worldCompetitionOutcome && worldCompetitionTargetSubscribers !== undefined) {
        const targetGap = worldCompetitionTargetSubscribers - previousSubscribers;
        const convergenceRate = targetGap >= 0
            ? clamp(.1 + acquisitionRate * 1.6, .1, .25)
            : clamp(.12 + churnRate * 1.8, .12, .3);
        const desiredNetMovement = Math.round(targetGap * convergenceRate);
        if (desiredNetMovement >= 0) {
            cancellations = legacyCancellations;
            joinedSubscribers = Math.max(0, desiredNetMovement + cancellations - reactivations);
        } else {
            joinedSubscribers = Math.min(legacyJoinedSubscribers, Math.max(0, Math.round(previousSubscribers * .01)));
            cancellations = Math.max(0, joinedSubscribers + reactivations - desiredNetMovement);
        }
        const incrementalGrowthJoins = Math.max(0, legacyJoinedSubscribers - legacyOrganicJoinedSubscribers);
        organicJoinedSubscribers = Math.max(0, joinedSubscribers - incrementalGrowthJoins);
        organicCancellations = Math.max(0, cancellations + legacyOrganicCancellations - legacyCancellations);
    }
    const netSubscriberMovement = joinedSubscribers + reactivations - cancellations;
    const subscribers = worldCustomerOutcome
        ? worldCustomerOutcome.endingPaidAccounts
        : Math.max(0, previousSubscribers + netSubscriberMovement);
    const reportedChurnRate = worldCustomerOutcome
        ? clamp(cancellations / Math.max(1, previousSubscribers), 0, 1)
        : churnRate;
    const organicSubscribers = Math.max(
        0,
        previousSubscribers + organicJoinedSubscribers + reactivations - organicCancellations,
    );
    const organicEngagementRate = clamp(
        0.34
        + contentFreshness / 235
        + playbackSuccessRate / 550
        + (plan?.engagementRateDelta || 0)
        + (rng() - 0.5) * 0.018,
        0.3,
        0.94,
    );
    const productAdjustedEngagementRate = clamp(
        organicEngagementRate + productEffects.engagementRateDelta,
        0.3,
        0.94,
    );
    const engagementRate = clamp(
        productAdjustedEngagementRate
        + (growthEffects?.engagementRateDelta || 0)
        + crisisEffects.engagementRateDelta
        + infrastructureOperationsEffects.engagementRateDelta
        + eraEffects.engagementRateDelta,
        0.3,
        0.94,
    );
    const counterfactualEngagementRate = clamp(
        productAdjustedEngagementRate
        + crisisEffects.engagementRateDelta
        + infrastructureOperationsEffects.engagementRateDelta
        + eraEffects.engagementRateDelta,
        0.3,
        0.94,
    );
    const averageActiveSubscribers = (previousSubscribers + subscribers) / 2;
    const organicAverageActiveSubscribers = (previousSubscribers + organicSubscribers) / 2;
    // Sharing control (#56): extra members' fees are subscription money too
    const extraMemberRevenue = roundMoney((worldCustomerOutcome?.extraMemberMonthlyRevenue || 0) / 4.33);
    const subscriptionRevenue = worldCustomerOutcome
        ? roundMoney(worldCustomerOutcome.monthlySubscriptionRevenue / 4.33) + extraMemberRevenue
        : roundMoney(calculateStreamingSubscriptionRevenueFullCurrency({
            subscribers: averageActiveSubscribers,
            monthlyArpu: weightedArpu,
            paidSubscriberShare: 1,
        }));
    // Consumer product-line receipts are funded by the same household wallets
    // as subscriptions and store transactions. Free's ads settle in WE6 only.
    const productRevenue = worldViewingOutcome
        ? Math.max(0,Math.floor(player.world.worldStreamingViewing?.householdProductRevenue || 0)) : 0;
    const worldViewingIncrementalRevenue = roundMoney(worldViewingOutcome?.revenue.totalIncrementalRevenue || 0);
    const worldViewingCommercialOperatingCost = roundMoney(worldViewingOutcome?.revenue.commercialOperatingCost || 0);
    const totalOperatingRevenue = subscriptionRevenue + productRevenue + worldViewingIncrementalRevenue;
    let storeRoutes: ReturnType<typeof createPlayerStreamingTitleRouteEvaluator> | null = null;
    const contractRoyaltyAllocations = calculateStreamingSignedRoyaltyAllocations({
        licenses: platform.catalogLicenses.map(license => player.world.streamingRightsContracts?.[license.id] || license),
        receipts: [...(worldViewingOutcome ? player.world.worldStreamingViewing?.royaltyReceipts || [] : [])
            .filter(row=>row.platformId==='PLAYER' && row.contractId)
            .map(row=>({...row,contractId:row.contractId!})),
            ...(worldViewingOutcome?.titlePerformance || []).flatMap(title => title.countryPerformance.flatMap(country =>
            (['RENTAL', 'PURCHASE'] as const).flatMap(kind => {
                const grossReceipts = kind === 'RENTAL' ? country.revenue.rentalRevenue : country.revenue.purchaseRevenue;
                if (grossReceipts <= 0) return [];
                storeRoutes ??= createPlayerStreamingTitleRouteEvaluator(player, absoluteWeek);
                const route = storeRoutes(title.projectId, country.countryId, {kind});
                return route.allowed && route.contractId ? [{receiptId:JSON.stringify([absoluteWeek,country.countryId,title.projectId,kind]),
                    contractId: route.contractId, sourceKind: kind, grossReceipts}] : [];
            })))],
        absoluteWeek,
    });
    const partnerRevenueShareCost = roundMoney(contractRoyaltyAllocations.reduce((sum, row) => sum + row.royaltyPayable, 0));
    const infrastructureCost = roundMoney(platform.infrastructureSetup?.weeklyOperatingCost || 0);
    const leadershipCost = roundMoney(platform.leadership.appointments
        .filter(appointment => appointment.status === 'ACTIVE')
        .reduce((sum, appointment) => sum + appointment.weeklyCompensation, 0));
    const financingCost = roundMoney(platform.finance.loans
        .filter(loan => loan.status === 'ACTIVE')
        .reduce((sum, loan) => sum + loan.outstandingPrincipal * loan.weeklyInterestRate, 0));
    const weeklyPlanCost = plan?.cashCost || 0;
    const growthPlanCost = growthAction?.cashCost || 0;
    /* #145: what the campaign engine spent this week */
    const campaignCost = roundMoney(streamingCampaignWeekCost(platform, absoluteWeek));
    const rightsComplianceCost = rightsCompliance.complianceCost;
    const technologyCampusCost = getStreamingTechnologyWeeklyCost(platform);
    const productSuiteCost = productEffects.weeklyOperatingCost;
    const governanceCost = getStreamingGovernanceWeeklyCost(
        platform,
        totalOperatingRevenue,
    );
    const competitiveOperationsCost = roundMoney(competitiveEffects.weeklyOperatingCost);
    const acquisitionIntegrationCost = roundMoney(acquisitionEffects.weeklyOperatingCost);
    const crisisRecoveryCost = roundMoney(crisisEffects.weeklyRecoveryCost);
    const infrastructureOperationsCost = roundMoney(infrastructureOperationsEffects.weeklyOperatingCost);
    /* Nothing to police without paid access: an ad-supported or store-only
       service has no accounts to share, so it carries no sharing team. (It was
       billed the team's fixed fee every week regardless.) */
    const audienceEnforcementCost = worldCustomerOutcome && worldCustomerOutcome.accessLoadAccounts > 0
        ? roundMoney(streamingSharingEnforcementWeeklyCost(platform.audienceAccessPolicy.enforcementInvestment, worldCustomerOutcome.accessLoadAccounts))
        : 0;
    /* What the fibre costs to keep. Levels are bought once and held weekly, so
       "how high can I afford to sit" is a live question rather than a number
       you max out and forget. The generation itself carries no hold cost — that
       is what the research program's own `weeklyOperatingCost` is for. */
    const fibreHoldCost = roundMoney(fibreWeeklyHoldCost(platform.fibre));
    /* The bandwidth bill (Phase 2): the week's viewing hours by picture, after Optimisation and
       tech debt. The first close under load units fixes the calibration; a save that ran weeks
       before then pays the bill in eighths over 8 weeks. */
    const deliveryEconomics = platform.deliveryEconomics ?? {
        schemaVersion: 1 as const,
        loadCalibration: deliveryLoad.loadCalibration,
        calibratedAtAbsoluteWeek: absoluteWeek,
        ...(platform.lastProcessedAbsoluteWeek !== null ? { costPhaseInFromWeek: absoluteWeek } : {}),
    };
    const deliveryPhaseIn = streamingDeliveryPhaseIn(deliveryEconomics, absoluteWeek);
    const streamingDeliveryCost = streamingDeliveryWeeklyCost(platform, {
        hoursViewed: worldViewingOutcome?.totalHoursViewed,
        accessLoadAccounts,
        averageViewerLoad: deliveryLoad.averageViewerLoad,
        phaseIn: deliveryPhaseIn,
    });
    const contentRecognition = recognizeStreamingContentCost(platform, absoluteWeek, player.world.streamingRightsContracts, player.world);
    const contentAmortization = contentRecognition.expense;
    const deductibleOperatingCost = roundMoney(partnerRevenueShareCost+fibreHoldCost+infrastructureCost+streamingDeliveryCost+leadershipCost+financingCost
        +weeklyPlanCost+growthPlanCost+campaignCost+rightsComplianceCost+technologyCampusCost+productSuiteCost+governanceCost
        +competitiveOperationsCost+acquisitionIntegrationCost+crisisRecoveryCost+infrastructureOperationsCost
        +audienceEnforcementCost+worldViewingCommercialOperatingCost);
    const countryRevenues=Object.fromEntries(platform.marketOperations.filter(row=>row.countryId).map(row=>{
        const countryId=row.countryId!;
        const customerCountry=player.world.worldStreamingCustomers?.countries?.[countryId];
        const customer=customerCountry?.platformSummaries.find(x=>x.platformId==='PLAYER');
        const viewing=player.world.worldStreamingViewing?.countries?.[countryId]?.platformPerformance?.PLAYER;
        // extra members (#56) are billed where their host account is
        const extraMembers=(customerCountry?.cohorts||[]).reduce((sum,cohort)=>sum+cohort.planCells.reduce((cells,cell)=>cells+(cell.platformId==='PLAYER'?cell.extraMemberMonthlyRevenue||0:0),0),0);
        return [countryId,((customer?.monthlySubscriptionRevenue||0)+extraMembers)/4.33+(viewing?.revenue.totalIncrementalRevenue||0)];
    }));
    const countryActiveAudience=Object.fromEntries(platform.marketOperations.filter(row=>row.countryId).map(row=>[row.countryId!,getStreamingCountryServedAudience(player,'PLAYER',row.countryId!,absoluteWeek)]));
    const taxBasis={deductibleOperatingCost,contentAmortization,countryRevenues,countryActiveAudience,
        additionalOperatingExpense:getStreamingAdditionalOperatingExpense(platform,absoluteWeek)};
    const marketCosts=calculateStreamingMarketOperatingCosts(platform,totalOperatingRevenue,taxBasis);
    const marketPolicyCost=marketCosts.marketPolicyCost;
    const marketOperatingCost=marketCosts.marketOperatingCost;
    const totalCashCost=deductibleOperatingCost+marketOperatingCost+marketPolicyCost;
    const fundingPressure = calculateStreamingFundingPressure({
        treasuryBefore: platform.treasuryCash,
        operatingRevenue: totalOperatingRevenue,
        operatingCost: totalCashCost,
    });
    const treasuryAfter = Math.max(0, roundMoney(
        platform.treasuryCash + totalOperatingRevenue - totalCashCost,
    ));
    const netCashContribution = treasuryAfter - platform.treasuryCash;

    // A cash floor cannot erase incurred expenses from the P&L.
    const accountingContribution = totalOperatingRevenue - totalCashCost - contentAmortization;
    const cashRunwayWeeks = calculateStreamingRunwayFromTrailingCosts({
        cash: treasuryAfter,
        trailingWeeklyOperatingCost: totalCashCost,
        trailingWeeklyNetCashFlow: totalOperatingRevenue - totalCashCost,
    }).lossRunwayWeeks ?? 5_200;
    const technologyHealth = clamp(
        platform.metrics.technologyHealth * 0.58
        + playbackSuccessRate * 0.42
        + platform.technologyLevels.SECURITY * 0.018
        - technicalDebt * 0.12
        - fundingPressure.technologyHealthPenalty
        - (capacityUtilizationPercent > 100 ? 4 : 0)
        - (crisisEffects.activeCrisis
            ? crisisEffects.activeCrisis.severity === 'CRITICAL' ? 5
                : crisisEffects.activeCrisis.severity === 'MAJOR' ? 3.5
                    : crisisEffects.activeCrisis.severity === 'SERIOUS' ? 2 : 1
            : 0)
        - (infrastructureOperationsEffects.activeIncident
            ? infrastructureOperationsEffects.activeIncident.severity === 'CRITICAL' ? 5
                : infrastructureOperationsEffects.activeIncident.severity === 'MAJOR' ? 3.5
                    : infrastructureOperationsEffects.activeIncident.severity === 'SERIOUS' ? 2 : 1
            : 0),
        0,
        100,
    );

    const causalDrivers: OwnedStreamingWeeklyCausalDriver[] = [
        releasesThisWeek.length ? {
            id: 'programming',
            label: `${releasesThisWeek.map(entry => entry.title).join(' + ')} arrived`,
            detail: `Fresh programming lifted discovery and helped produce ${joinedSubscribers.toLocaleString()} joins.`,
            impact: 'POSITIVE',
        } : {
            id: 'programming-gap',
            label: longContentGap ? 'The next-watch lane is thinning' : 'Catalog carried a quiet week',
            detail: longContentGap
                ? 'No premiere is scheduled within two program weeks, increasing cancellation pressure.'
                : 'Recent titles continued to work without a new premiere spike.',
            impact: longContentGap ? 'NEGATIVE' : 'NEUTRAL',
        },
        {
            id: 'audience-balance',
            label: netSubscriberMovement >= 0 ? 'Joins stayed ahead of exits' : 'Exits overtook acquisition',
            detail: `${joinedSubscribers.toLocaleString()} joined, ${reactivations.toLocaleString()} returned and ${cancellations.toLocaleString()} cancelled.`,
            impact: netSubscriberMovement >= 0 ? 'POSITIVE' : 'NEGATIVE',
        },
        ...(worldCompetitionOutcome ? [{
            id: 'world-plan-competition',
            label: `${worldCompetitionPlanAllocations.length} plan${worldCompetitionPlanAllocations.length === 1 ? '' : 's'} competed for real households`,
            detail: worldCustomerOutcome
                ? `${worldCustomerOutcome.endingPaidAccounts.toLocaleString()} paid accounts now sit across ${worldCustomerOutcome.planAllocations.length} real plans; WE5 records the exact customer movement rather than recalculating it here.`
                : `${worldCompetitionTargetSubscribers?.toLocaleString() || '0'} households chose the platform at an effective ${worldCompetitionEffectiveMonthlyPrice.toFixed(2)} monthly price; weekly movement closes that gap gradually rather than teleporting subscribers.`,
            impact: (worldCompetitionTargetSubscribers || 0) >= previousSubscribers ? 'POSITIVE' as const : 'NEGATIVE' as const,
        }] : []),
        ...(worldCompetitionOutcome ? [{
            id: 'world-catalogue-localization-fit',
            label: 'Catalogue and local access shaped conversion',
            detail: `${availableEntries.length} available titles, ${genreBreadth} represented genres and ${platform.localizationOperations.titleLanguageAssets.length} localized title assets contributed to household fit.`,
            impact: contentFreshness >= 55 ? 'POSITIVE' as const : 'NEGATIVE' as const,
        }] : []),
        ...(worldCustomerOutcome ? [{
            id: 'world-customer-access',
            label: `${worldCustomerOutcome.externalSharedHouseholds.toLocaleString()} households watched through external sharing`,
            detail: `${worldCustomerOutcome.accessLoadAccounts.toLocaleString()} access-load accounts reached the service while ${worldCustomerOutcome.piracyReach.toLocaleString()} people used piracy; neither path was counted as a paid subscription.`,
            impact: worldCustomerOutcome.externalSharedHouseholds > worldCustomerOutcome.endingPaidAccounts * .15 ? 'NEGATIVE' as const : 'NEUTRAL' as const,
        }] : []),
        ...(worldCustomerOutcome ? [{
            id: 'world-customer-enforcement',
            label: `${platform.audienceAccessPolicy.enforcementInvestment.toLowerCase()} access enforcement is active`,
            detail: `${audienceEnforcementCost.toLocaleString()} funded this week's platform-wide enforcement posture; stricter control can reduce sharing and piracy but may raise cancellation pressure.`,
            impact: 'NEUTRAL' as const,
        }] : []),
        ...(worldViewingOutcome ? [{
            id: 'world-title-viewing',
            label: worldViewingOutcome.titlePerformance[0]
                ? `${worldViewingOutcome.titlePerformance[0].title} led this week's viewing`
                : 'The catalogue found no eligible viewing',
            detail: `${worldViewingOutcome.totalViewingAccounts.toLocaleString()} accounts watched for ${worldViewingOutcome.totalHoursViewed.toLocaleString()} hours; ${worldViewingOutcome.unmetDemandAccounts.toLocaleString()} accounts still found no eligible title and incremental products earned ${worldViewingOutcome.revenue.totalIncrementalRevenue.toLocaleString()}.`,
            impact: worldViewingOutcome.totalViewingAccounts > worldViewingOutcome.unmetDemandAccounts
                ? 'POSITIVE' as const
                : 'NEGATIVE' as const,
        }] : []),
        ...(worldCompetitionTopRival ? [{
            id: 'world-major-rival',
            label: `${worldCompetitionTopRival.name} set the largest rival benchmark`,
            detail: `${worldCompetitionTopRival.households.toLocaleString()} aggregate subscriptions made it the strongest current rival across the simulated country market.`,
            impact: 'NEGATIVE' as const,
        }] : []),
        {
            id: 'delivery',
            label: capacityUtilizationPercent < 85 ? 'The network kept breathing room' : 'Peak load tested the stack',
            detail: `${roundPercent(playbackSuccessRate).toFixed(2)}% playback success at ${roundPercent(capacityUtilizationPercent).toFixed(0)}% burst-capacity use.`,
            impact: playbackSuccessRate >= 99 && capacityUtilizationPercent < 90 ? 'POSITIVE' : 'NEGATIVE',
        },
        {
            id: 'cash-contribution',
            label: netCashContribution >= 0 ? 'Operations added cash' : 'Operations consumed cash',
            detail: `${totalOperatingRevenue.toLocaleString()} total operating revenue produced a ${netCashContribution >= 0 ? 'positive' : 'negative'} ${Math.abs(netCashContribution).toLocaleString()} treasury movement.`,
            impact: netCashContribution >= 0 ? 'POSITIVE' : 'NEGATIVE',
        },
        ...(fundingPressure.distressed ? [{
            id: 'unfunded-operations',
            label: 'The platform could not fund every weekly obligation',
            detail: `${fundingPressure.unfundedCost.toLocaleString()} of this week's operating cost went unfunded. Service health will keep deteriorating until the player raises capital or cuts costs.`,
            impact: 'NEGATIVE' as const,
        }] : []),
        ...(marketCosts.activeCountryCount ? [{
            id: 'living-market-policy',
            label: `${marketCosts.activeCountryCount} active ${marketCosts.activeCountryCount === 1 ? 'market is' : 'markets are'} shaping the P&L`,
            detail: `${marketPolicyCost.toLocaleString()} in country taxes and levies plus ${marketOperatingCost.toLocaleString()} in local weekly operations.`,
            impact: 'NEUTRAL' as const,
        }] : []),
        {
            id: `era-mandate-${eraEffects.mandate.toLowerCase()}`,
            label: `Era ${platform.legacy.currentEraNumber} is operating under ${eraEffects.mandate.toLowerCase().replaceAll('_', ' ')}`,
            detail: 'The company mandate applies a small, persistent operating bias without replacing weekly CEO decisions.',
            impact: 'NEUTRAL',
        },
        ...(growthAction ? [{
            id: 'growth-action',
            label: `${growthAction.title} entered the growth war room`,
            detail: `${growthAction.channels.length} paid channel${growthAction.channels.length === 1 ? '' : 's'}, ${growthAction.homepagePlacement.toLowerCase().replaceAll('_', ' ')} placement and a ${growthAction.recommendationObjective.toLowerCase().replaceAll('_', ' ')} recommendation objective shaped discovery.`,
            impact: 'POSITIVE' as const,
        }] : []),
        ...technologyCompletion.completedProjects.map(project => ({
            id: `technology-${project.id}`,
            label: `${project.title} entered live operations`,
            detail: `${project.branch.toLowerCase().replaceAll('_', ' ')} reached level ${project.targetLevel}; its operating cost and engineering benefits are now part of the company.`,
            impact: 'POSITIVE' as const,
        })),
        ...campusCompletion.completedStages.map(project => ({
            id: `campus-stage-${project.id}-${project.stage}`,
            label: `${project.name} construction advanced`,
            detail: project.status === 'READY_TO_OPEN'
                ? 'Commissioning is complete. Opening remains an explicit CEO decision.'
                : `${project.stage.toLowerCase().replaceAll('_', ' ')} is now the active construction gate.`,
            impact: project.status === 'DELAYED' ? 'NEGATIVE' as const : 'NEUTRAL' as const,
        })),
        ...campusCompletion.openedExpansions.map(project => ({
            id: `campus-expansion-${project.id}-${project.expansionCount}`,
            label: `${project.name} opened another data hall`,
            detail: `Installed capacity is now ${project.installedRacks} racks across ${project.hallCount} halls.`,
            impact: 'POSITIVE' as const,
        })),
        ...researchCompletion.advancedPrograms.map(program => ({
            id: `research-${program.id}-${program.stage}`,
            label: `${program.title} advanced to ${program.stage.replaceAll('_', ' ').toLowerCase()}`,
            detail: program.stage === 'AWAITING_IP'
                ? 'Testing is complete. Choose Patent or License before any installation can begin.'
                : program.stage === 'OPERATING'
                    ? `The installation in ${program.installationTargetLabel || 'live operations'} now applies its gameplay effect.`
                    : 'Research progress changed the project state without granting an installation benefit.',
            impact: program.stage === 'OPERATING' ? 'POSITIVE' as const : 'NEUTRAL' as const,
        })),
        ...leadershipCompletion.completedPrograms.map(program => {
            const executive = platform.leadership.appointments.find(item => item.executiveId === program.executiveId);
            return {
                id: `executive-development:${program.id}`,
                label: `${executive?.nameAtAppointment || 'An executive'} completed leadership development`,
                detail: `${program.track.toLowerCase().replaceAll('_', ' ')} now contributes to the persistent executive profile.`,
                impact: 'POSITIVE' as const,
            };
        }),
        ...productCompletion.launchedLines.map(line => ({
            id: `product-launch:${line.lineId}`,
            label: `${line.title} entered public operation`,
            detail: `${line.staffRequired} staff and ${line.peakLoadPercent}% added peak load now produce real weekly consequences.`,
            impact: 'POSITIVE' as const,
        })),
        ...(productEffects.activeProductIds.length > 1 ? [{
            id: 'product-suite',
            label: `${productEffects.activeProductIds.length} product lines are operating`,
            detail: `${productSuiteCost.toLocaleString()} weekly product cost and ${productEffects.peakLoadPercent.toFixed(1)}% added peak load.`,
            impact: productRevenue >= productSuiteCost ? 'POSITIVE' as const : 'NEUTRAL' as const,
        }] : []),
        ...(competitiveEffects.activeRegions.length > 1 ? [{
            id: 'global-footprint',
            label: `${competitiveEffects.activeRegions.length} regions are serving audiences`,
            detail: `${competitiveOperationsCost.toLocaleString()} in weekly regional operations created ${(competitiveEffects.acquisitionRateDelta * 100).toFixed(2)} points of net acquisition pressure.`,
            impact: competitiveEffects.acquisitionRateDelta >= 0 ? 'POSITIVE' as const : 'NEGATIVE' as const,
        }] : []),
        ...(competitiveEffects.activePressureMoves.length ? [{
            id: 'platform-war',
            label: 'A rival move reached this week',
            detail: `${competitiveEffects.activePressureMoves.length} funded competitive move${competitiveEffects.activePressureMoves.length === 1 ? '' : 's'} changed audience pressure.`,
            impact: 'NEGATIVE' as const,
        }] : []),
        ...(acquisitionEffects.activeIntegrations.length ? [{
            id: 'acquisition-integration',
            label: `${acquisitionEffects.activeIntegrations.length} acquisition integration${acquisitionEffects.activeIntegrations.length === 1 ? ' is' : 's are'} live`,
            detail: `${acquisitionIntegrationCost.toLocaleString()} in weekly integration cost is reconciling audience, catalog and technology assets.`,
            impact: acquisitionEffects.reliabilityRisk >= 0.05 ? 'NEGATIVE' as const : 'NEUTRAL' as const,
        }] : []),
        ...acquisitionCompletion.completedIntegrations.map(integration => ({
            id: `acquisition-complete:${integration.id}`,
            label: `${integration.targetPlatformName} integration completed`,
            detail: `${integration.catalogAssetCount.toLocaleString()} catalog assets and +${integration.technologyLevelDelta} technology levels are now operating assets.`,
            impact: 'POSITIVE' as const,
        })),
        ...(crisisEffects.activeCrisis ? [{
            id: `crisis:${crisisEffects.activeCrisis.id}`,
            label: `${crisisEffects.activeCrisis.title} is shaping the week`,
            detail: crisisEffects.activeCrisis.stage === 'RECOVERING'
                ? `${crisisRecoveryCost.toLocaleString()} funded recovery spend reduced, but did not erase, audience and reliability pressure.`
                : 'The incident is awaiting a leadership response and is increasing churn, trust and operating pressure.',
            impact: 'NEGATIVE' as const,
        }] : []),
        ...(infrastructureOperationsEffects.activeIncident ? [{
            id: `infrastructure-incident:${infrastructureOperationsEffects.activeIncident.id}`,
            label: `${infrastructureOperationsEffects.activeIncident.title} is affecting service`,
            detail: infrastructureOperationsEffects.activeIncident.stage === 'RECOVERING'
                ? `${infrastructureOperationsCost.toLocaleString()} in operations and insurance cost is supporting recovery.`
                : `${infrastructureOperationsEffects.activeIncident.capacityLossPercent.toFixed(0)}% of affected capacity is exposed while Incident Command waits for a response.`,
            impact: 'NEGATIVE' as const,
        }] : []),
    ];

    const headline = infrastructureOperationsEffects.activeIncident
        ? infrastructureOperationsEffects.activeIncident.stage === 'RECOVERING'
            ? `Network recovery continues: ${infrastructureOperationsEffects.activeIncident.title}.`
            : `Infrastructure response required: ${infrastructureOperationsEffects.activeIncident.title}.`
        : crisisEffects.activeCrisis
        ? crisisEffects.activeCrisis.stage === 'RECOVERING'
            ? `Recovery continues: ${crisisEffects.activeCrisis.title}.`
            : `Leadership response required: ${crisisEffects.activeCrisis.title}.`
        : playbackSuccessRate < 98.5
        ? 'Demand exposed the delivery stack.'
        : netSubscriberMovement < 0
            ? 'The audience contracted despite a working service.'
            : releasesThisWeek.length
                ? `${releasesThisWeek[0].title} moved the week.`
                : weeklyDrop
                    ? `${weeklyDrop.title}: episode ${programWeek - weeklyDrop.launchWeek + 1} came out this week.`
                : netCashContribution >= 0
                    ? 'A quiet week still strengthened the company.'
                    : 'The platform held audience but paid for it.';
    const summary = `${netSubscriberMovement >= 0 ? '+' : ''}${netSubscriberMovement.toLocaleString()} net subscribers, ${(reportedChurnRate * 100).toFixed(1)}% churn and ${playbackSuccessRate.toFixed(2)}% playback success. ${netCashContribution >= 0 ? 'Treasury gained' : 'Treasury used'} ${Math.abs(netCashContribution).toLocaleString()}.`;
    const nextWeekHook = infrastructureOperationsEffects.activeIncident
        ? infrastructureOperationsEffects.activeIncident.stage === 'RECOVERING'
            ? `Facility recovery verification is scheduled for game ${gameWeekText(infrastructureOperationsEffects.activeIncident.recoveryReadyAtAbsoluteWeek, absoluteWeek)}.`
            : 'Incident Command is waiting for an emergency action, rerouting target, insurance claim and compensation decision.'
        : crisisEffects.activeCrisis
        ? crisisEffects.activeCrisis.stage === 'RECOVERING'
            ? `Recovery verification is scheduled for game ${gameWeekText(crisisEffects.activeCrisis.recoveryReadyAtAbsoluteWeek, absoluteWeek)}.`
            : 'Incident Command is waiting for a response doctrine, compensation decision and public message.'
        : buildNextWeekHook(
            platform,
            programWeek,
            capacityUtilizationPercent,
            cashRunwayWeeks,
        );
    const causeMarkers = [
        releasesThisWeek.length ? 'FRESH_RELEASE' : longContentGap ? 'CONTENT_GAP' : 'CATALOG_WEEK',
        netSubscriberMovement >= 0 ? 'SUBSCRIBER_GROWTH' : 'SUBSCRIBER_DECLINE',
        capacityUtilizationPercent >= 90 ? 'CAPACITY_PRESSURE' : 'CAPACITY_HEALTHY',
        netCashContribution >= 0 ? 'POSITIVE_CASH_CONTRIBUTION' : 'NEGATIVE_CASH_CONTRIBUTION',
        ...(fundingPressure.distressed ? ['UNFUNDED_OPERATIONS'] : []),
        ...(plan ? [`PLAN_${plan.id}`] : ['BALANCED_AUTOPILOT']),
        ...(growthAction ? ['GROWTH_ACTION_APPLIED'] : []),
        ...(productCompletion.launchedLines.length ? ['PRODUCT_LAUNCHED'] : []),
        ...(competitiveEffects.activeRegions.length > 1 ? ['GLOBAL_REGIONS_ACTIVE'] : []),
        ...(competitiveEffects.activePressureMoves.length ? ['RIVAL_PRESSURE_ACTIVE'] : []),
        ...(acquisitionEffects.activeIntegrations.length ? ['ACQUISITION_INTEGRATION_ACTIVE'] : []),
        ...(acquisitionCompletion.completedIntegrations.length ? ['ACQUISITION_INTEGRATED'] : []),
        ...(crisisEffects.activeCrisis ? ['CRISIS_RECOVERY_ACTIVE'] : []),
        ...(infrastructureOperationsEffects.activeIncident ? ['INFRASTRUCTURE_INCIDENT_ACTIVE'] : []),
        `ERA_MANDATE_${eraEffects.mandate}`,
    ];
    const baseTitleWeights = availableEntries.map(entry => {
        const age = Math.max(0, programWeek - entry.launchWeek);
        return Math.max(0.25, 1.7 - age * 0.13)
            + (entry.releasePattern === 'WEEKLY' && age <= 6 ? 0.7 : 0)
            + (entry.marketingPlan === 'EVENT' ? 0.5 : entry.marketingPlan === 'STANDARD' ? 0.22 : 0.08)
            + (entry.source === 'ORIGINAL' ? 0.24 : 0)
            + (entry.launchWeek === programWeek ? 0.85 : 0);
    });
    const titleWeights = availableEntries.map((entry, index) => (
        Math.max(
            0.1,
            baseTitleWeights[index]
                + (growthAction?.projectId === entry.projectId ? growthEffects?.targetWeightBoost || 0 : 0)
                + (growthAction?.projectId !== entry.projectId ? growthEffects?.longTailWeightBoost || 0 : 0),
        )
    ));
    const totalViewingAccounts = Math.max(0, Math.round(averageActiveSubscribers * engagementRate));
    const organicViewingAccounts = Math.max(0, Math.round(organicAverageActiveSubscribers * counterfactualEngagementRate));
    const viewingAllocation = distributeIntegerTotal(totalViewingAccounts, titleWeights);
    const organicViewingAllocation = distributeIntegerTotal(organicViewingAccounts, baseTitleWeights);
    const revenueAllocation = distributeIntegerTotal(subscriptionRevenue, titleWeights);
    const cashCostAllocation = distributeIntegerTotal(totalCashCost, titleWeights);
    const legacyTitlePerformance: OwnedStreamingTitleWeekPerformance[] = availableEntries.map((entry, index) => {
        const titleRng = createDeterministicRng(`${platform.simulationSeed}:title:${entry.projectId}:${absoluteWeek}`);
        const weeksAvailable = Math.max(1, programWeek - entry.launchWeek + 1);
        const completionRate = clamp(
            0.52
            + (entry.projectType === 'MOVIE' ? 0.09 : 0.02)
            + (entry.source === 'ORIGINAL' ? 0.035 : 0)
            - Math.max(0, weeksAvailable - 3) * 0.008
            + (titleRng() - 0.5) * 0.08,
            0.25,
            0.94,
        );
        const repeatViewingRate = clamp(
            0.05
            + (entry.releasePattern === 'WEEKLY' ? 0.065 : 0.02)
            + (titleRng() - 0.5) * 0.025,
            0.015,
            0.24,
        );
        const isGrowthTarget = growthAction?.projectId === entry.projectId;
        const recommendationBias = growthAction
            ? (growthEffects?.targetDiscoveryBias.recommendations || 0) * (isGrowthTarget ? 1 : 0.55)
            : 0;
        const discoveryAllocation = distributeIntegerTotal(100, [
            30
                + (entry.launchWeek === programWeek ? 20 : 0)
                + (entry.marketingPlan === 'EVENT' ? 8 : 0)
                - weeksAvailable * 1.4
                + (isGrowthTarget ? growthEffects?.targetDiscoveryBias.homepage || 0 : 0),
            34 + weeksAvailable * 1.4 + recommendationBias,
            12
                + (entry.source === 'ORIGINAL' ? 3 : 0)
                + (isGrowthTarget ? growthEffects?.targetDiscoveryBias.search || 0 : 0),
            12 + (isGrowthTarget ? growthEffects?.targetDiscoveryBias.direct || 0 : 0),
        ]);
        const [homepagePercent, recommendationsPercent, searchPercent, directPercent] = discoveryAllocation;
        const attributedSubscriptionRevenue = revenueAllocation[index] || 0;
        const allocatedCashCost = cashCostAllocation[index] || 0;
        const allocatedContentAmortization = contentRecognition.byProject.get(entry.projectId)?.expense || 0;
        const cashContributionForTitle = attributedSubscriptionRevenue - allocatedCashCost;
        return {
            id: createDeterministicId('streaming_title_week', platform.simulationSeed, entry.projectId, absoluteWeek),
            projectId: entry.projectId,
            title: entry.title,
            source: entry.source,
            projectType: entry.projectType,
            genre: entry.genre,
            absoluteWeek,
            programWeek,
            weeksAvailable,
            viewingAccounts: viewingAllocation[index] || 0,
            hoursViewed: Math.round((viewingAllocation[index] || 0) * (entry.projectType === 'SERIES' ? 1.05 : 1.72)),
            completionRate: roundRate(completionRate),
            repeatViewingRate: roundRate(repeatViewingRate),
            satisfactionScore: roundPercent(clamp(
                54 + completionRate * 35 + repeatViewingRate * 35 + (titleRng() - 0.5) * 5,
                35,
                96,
            )),
            discoveryMix: {
                homepagePercent,
                recommendationsPercent,
                searchPercent,
                directPercent,
            },
            attributedSubscriptionRevenue,
            allocatedCashCost,
            allocatedContentAmortization,
            cashContribution: cashContributionForTitle,
            accountingContribution: cashContributionForTitle - allocatedContentAmortization,
            playbackSuccessRate: roundPercent(clamp(
                playbackSuccessRate + (titleRng() - 0.5) * 0.22,
                75,
                99.99,
            )),
        };
    });
    const worldViewingWeights = worldViewingOutcome?.titlePerformance.map(title => (
        Math.max(1, title.viewingAccounts)
    )) || [];
    const worldViewingCashCostAllocation = distributeIntegerTotal(totalCashCost, worldViewingWeights);
    const worldTitlePerformance: OwnedStreamingTitleWeekPerformance[] = worldViewingOutcome
        ? worldViewingOutcome.titlePerformance.map((title, index) => {
            const titleRng = createDeterministicRng(`${platform.simulationSeed}:world-title:${title.projectId}:${absoluteWeek}`);
            const attributedSubscriptionRevenue = title.revenue.attributedSubscriptionRevenue;
            const incrementalRevenue = title.revenue.totalIncrementalRevenue;
            const allocatedCashCost = worldViewingCashCostAllocation[index] || 0;
            const allocatedContentAmortization = contentRecognition.byProject.get(title.projectId)?.expense || 0;
            const cashContributionForTitle = attributedSubscriptionRevenue + incrementalRevenue - allocatedCashCost;

            return {
                id: createDeterministicId('streaming_title_week', platform.simulationSeed, title.projectId, absoluteWeek),
                projectId: title.projectId,
                title: title.title,
                source: title.source,
                projectType: title.projectType,
                genre: title.genre,
                absoluteWeek,
                programWeek,
                weeksAvailable: title.weeksAvailable,
                viewingAccounts: title.viewingAccounts,
                estimatedViewers: title.estimatedViewers,
                starts: title.starts,
                hoursViewed: title.hoursViewed,
                completionRate: title.completionRate,
                repeatViewingRate: title.repeatViewingRate,
                abandonmentRate: title.abandonmentRate,
                paidViewingAccounts: title.accessMix.paidViewingAccounts,
                sharedViewingAccounts: title.accessMix.sharedViewingAccounts,
                piracyViewingAccounts: title.accessMix.piracyViewingAccounts,
                topCountryId: title.topCountryId,
                acquisitionAttributedAccounts: title.acquisitionAttributedAccounts,
                retentionAttributedAccounts: title.retentionAttributedAccounts,
                satisfactionScore: title.satisfactionScore,
                discoveryMix: { ...title.discoveryMix },
                attributedSubscriptionRevenue,
                advertisingRevenue: title.revenue.advertisingRevenue,
                premiumRevenue: title.revenue.premiumRevenue,
                rentalRevenue: title.revenue.rentalRevenue,
                purchaseRevenue: title.revenue.purchaseRevenue,
                dayPassRevenue: title.revenue.dayPassRevenue,
                meteredRevenue: title.revenue.meteredRevenue,
                patronRevenue: title.revenue.patronRevenue,
                sponsorshipRevenue: title.revenue.sponsorshipRevenue,
                incrementalRevenue,
                allocatedCashCost,
                allocatedContentAmortization,
                cashContribution: cashContributionForTitle,
                accountingContribution: cashContributionForTitle - allocatedContentAmortization,
                playbackSuccessRate: roundPercent(clamp(
                    playbackSuccessRate + (titleRng() - 0.5) * 0.22,
                    75,
                    99.99,
                )),
            };
        })
        : [];
    const titlePerformance = worldViewingOutcome
        ? worldTitlePerformance
        : legacyTitlePerformance;
    // Expired/disposed content can still have a final write-off without views.
    for (const [projectId, { asset, expense }] of contentRecognition.byProject) {
        if (titlePerformance.some(title => title.projectId === projectId)) continue;
        titlePerformance.push({ id: createDeterministicId('streaming_title_week', platform.simulationSeed, projectId, absoluteWeek),
            projectId, title: asset.title, source: asset.source, projectType: asset.projectType, genre: asset.genre,
            absoluteWeek, programWeek, weeksAvailable: Math.max(0, absoluteWeek - (asset.startsAtAbsoluteWeek ?? absoluteWeek) + 1),
            viewingAccounts: 0, hoursViewed: 0, completionRate: 0, repeatViewingRate: 0, satisfactionScore: 0,
            discoveryMix: { homepagePercent: 0, recommendationsPercent: 0, searchPercent: 0, directPercent: 0 },
            attributedSubscriptionRevenue: 0, allocatedCashCost: 0, allocatedContentAmortization: expense,
            cashContribution: 0, accountingContribution: -expense, playbackSuccessRate });
    }
    const growthTargetIndex = growthAction
        ? availableEntries.findIndex(entry => entry.projectId === growthAction.projectId)
        : -1;
    const growthTargetEntry = growthTargetIndex >= 0 ? availableEntries[growthTargetIndex] : null;
    const growthTargetPerformance = growthTargetEntry
        ? titlePerformance.find(title => title.projectId === growthTargetEntry.projectId) || null
        : null;
    const attributedViewingAccounts = worldViewingOutcome
        ? growthTargetPerformance?.acquisitionAttributedAccounts || 0
        : growthTargetIndex >= 0
            ? Math.max(0, (viewingAllocation[growthTargetIndex] || 0) - (organicViewingAllocation[growthTargetIndex] || 0))
            : 0;
    const attributedJoins = growthAction
        ? Math.max(0, joinedSubscribers - organicJoinedSubscribers)
        : 0;
    const artworkResult = growthAction && growthTargetEntry
        ? resolveStreamingArtworkTest(platform, growthAction, growthTargetEntry, absoluteWeek)
        : { winner: null, liftPercent: null };
    const growthOutcome: OwnedStreamingGrowthAttribution | null = growthAction ? {
        attributedViewingAccounts,
        attributedJoins,
        costPerAttributedJoin: attributedJoins > 0 ? Math.round(growthAction.cashCost / attributedJoins) : null,
        artworkWinner: artworkResult.winner,
        artworkWinnerLiftPercent: artworkResult.liftPercent,
        observedDiscoveryMix: growthTargetPerformance?.discoveryMix || null,
        summary: `${growthAction.title} gained ${attributedViewingAccounts.toLocaleString()} modeled incremental viewing accounts and ${attributedJoins.toLocaleString()} attributed joins against the same week without the action.`,
    } : null;
    const reportedEngagementRate = worldViewingOutcome && worldCustomerOutcome
        ? clamp(
            worldViewingOutcome.totalViewingAccounts / Math.max(1, worldCustomerOutcome.accessLoadAccounts),
            0,
            1,
        )
        : engagementRate;
    const snapshot: OwnedStreamingWeeklySnapshot = {
        id: createDeterministicId('streaming_snapshot', platform.simulationSeed, absoluteWeek),
        absoluteWeek,
        subscribers,
        netSubscriberMovement,
        churnRate: roundRate(reportedChurnRate),
        engagementRate: roundRate(reportedEngagementRate),
        averageRevenuePerUser: roundPercent(weightedArpu),
        cashRunwayWeeks: roundPercent(cashRunwayWeeks),
        technologyHealth: roundPercent(technologyHealth),
        causeMarkers,
        operations: {
            programWeek,
            releaseTitles: releasesThisWeek.map(entry => entry.title),
            joinedSubscribers,
            cancellations,
            reactivations,
            subscriptionRevenue,
            worldCompetitionTargetSubscribers,
            worldCompetitionEffectiveMonthlyPrice: worldCompetitionOutcome
                ? roundPercent(worldCompetitionEffectiveMonthlyPrice)
                : undefined,
            worldCompetitionPlanAllocations: worldCompetitionOutcome
                ? worldCompetitionPlanAllocations.map(row => ({ ...row }))
                : undefined,
            worldCustomerStartingPaidAccounts: worldCustomerOutcome?.startingPaidAccounts,
            worldCustomerEndingPaidAccounts: worldCustomerOutcome?.endingPaidAccounts,
            worldCustomerPayingHouseholds: worldCustomerOutcome?.payingHouseholds,
            worldCustomerUpgrades: worldCustomerOutcome?.upgrades,
            worldCustomerDowngrades: worldCustomerOutcome?.downgrades,
            worldCustomerSwitchIns: worldCustomerOutcome?.switchIns,
            worldCustomerSwitchOuts: worldCustomerOutcome?.switchOuts,
            worldCustomerExternalSharedHouseholds: worldCustomerOutcome?.externalSharedHouseholds,
            worldCustomerSharedActiveViewers: worldCustomerOutcome?.sharedActiveViewers,
            worldCustomerPiracyReach: worldCustomerOutcome?.piracyReach,
            worldCustomerAccessLoadAccounts: worldCustomerOutcome?.accessLoadAccounts,
            worldCustomerMonthlySubscriptionRevenue: worldCustomerOutcome?.monthlySubscriptionRevenue,
            ...(worldCustomerOutcome?.extraMemberHouseholds ? {
                worldCustomerExtraMemberHouseholds: worldCustomerOutcome.extraMemberHouseholds,
                worldCustomerExtraMemberRevenue: extraMemberRevenue,
            } : {}),
            worldCustomerPlanAllocations: worldCustomerOutcome?.planAllocations.map(row => ({ ...row })),
            audienceEnforcementCost: worldCustomerOutcome ? audienceEnforcementCost : undefined,
            worldViewingAccounts: worldViewingOutcome?.totalViewingAccounts,
            worldViewingHours: worldViewingOutcome?.totalHoursViewed,
            worldViewingUnmetDemandAccounts: worldViewingOutcome?.unmetDemandAccounts,
            worldViewingAdvertisingRevenue: worldViewingOutcome?.revenue.advertisingRevenue,
            worldViewingTransactionRevenue: worldViewingOutcome
                ? worldViewingOutcome.revenue.premiumRevenue
                    + worldViewingOutcome.revenue.rentalRevenue
                    + worldViewingOutcome.revenue.purchaseRevenue
                    + worldViewingOutcome.revenue.dayPassRevenue
                    + (worldViewingOutcome.revenue.oneHourPassRevenue || 0)
                    + worldViewingOutcome.revenue.meteredRevenue
                    + worldViewingOutcome.revenue.patronRevenue
                : undefined,
            worldViewingSponsorshipRevenue: worldViewingOutcome?.revenue.sponsorshipRevenue,
            worldViewingIncrementalRevenue: worldViewingOutcome?.revenue.totalIncrementalRevenue,
            worldViewingCommercialOperatingCost: worldViewingOutcome?.revenue.commercialOperatingCost,
            partnerRevenueShareCost,
            contractRoyaltyStatements:contractRoyaltyAllocations,
            infrastructureCost,
            leadershipCost,
            financingCost,
            weeklyPlanCost,
            growthPlanCost,
            campaignCost,
            rightsComplianceCost,
            marketPolicyCost,
            marketIncomeTax:marketCosts.marketIncomeTax, marketRevenueLevy:marketCosts.marketRevenueLevy,
            marketTaxSettlement:{schemaVersion:1,
                ...createStreamingMarketTaxAssessment(platform.marketOperations,totalOperatingRevenue,
                    {...taxBasis,deductibleOperatingCost:deductibleOperatingCost+marketOperatingCost}),
                remainingFundedPolicyCost:Math.min(marketPolicyCost,Math.max(0,platform.treasuryCash+totalOperatingRevenue-(totalCashCost-marketPolicyCost)))},
            marketOperatingCost,
            technologyCampusCost,
            productSuiteCost,
            productRevenue,
            productPeakLoadPercent: productEffects.peakLoadPercent,
            governanceCost,
            competitiveOperationsCost,
            acquisitionIntegrationCost,
            crisisRecoveryCost,
            totalCashCost,
            netCashContribution,
            contentAmortization,
            contentAccountingVersion: contentRecognition.state.unverifiedAssetIds?.length ? undefined : 1,
            additionalOperatingExpense: getStreamingAdditionalOperatingExpense(platform, absoluteWeek),
            accountingContribution,
            peakConcurrentStreams,
            peakLoadUnits,
            viewerLoad: Math.round(deliveryLoad.viewerLoad * 10_000) / 10_000,
            streamingDeliveryCost,
            streamingDeliveryPhaseIn: deliveryPhaseIn,
            capacityUtilizationPercent: roundPercent(capacityUtilizationPercent),
            playbackSuccessRate: roundPercent(playbackSuccessRate),
            appliedDecisionId: decision?.id || null,
            appliedGrowthActionId: growthAction?.id || null,
            headline,
            summary,
            nextWeekHook,
            causalDrivers,
            titlePerformance,
        },
    };
    const checkpointKey = weekKey;
    const metricsKey = `owned-streaming-metrics:${absoluteWeek}`;
    const checkpointLedger: OwnedStreamingLedgerEntry = {
        id: createDeterministicId('streaming_event', platform.simulationSeed, checkpointKey),
        idempotencyKey: checkpointKey,
        absoluteWeek,
        type: 'WEEK_CHECKPOINT',
        summary: `Program week ${programWeek} processed exactly once.`,
        source: 'WEEK_PROCESSOR',
        metadata: {
            programWeek,
            appliedPlan: plan?.id || 'BALANCED_AUTOPILOT',
        },
    };
    const metricsLedger: OwnedStreamingLedgerEntry = {
        id: createDeterministicId('streaming_event', platform.simulationSeed, metricsKey),
        idempotencyKey: metricsKey,
        absoluteWeek,
        type: 'METRICS_COMMITTED',
        summary: headline,
        source: 'WEEK_PROCESSOR',
        metadata: {
            subscribers,
            netSubscriberMovement,
            churnRate: snapshot.churnRate,
            netCashContribution,
            playbackSuccessRate: snapshot.operations!.playbackSuccessRate,
        },
    };
    const growthLedger: OwnedStreamingLedgerEntry | null = growthAction && growthOutcome ? {
        id: createDeterministicId('streaming_event', platform.simulationSeed, `${growthAction.idempotencyKey}:applied`),
        idempotencyKey: `${growthAction.idempotencyKey}:applied`,
        absoluteWeek,
        type: 'GROWTH_ACTION_APPLIED',
        summary: growthOutcome.summary,
        source: 'WEEK_PROCESSOR',
        metadata: {
            projectId: growthAction.projectId,
            cashCost: growthAction.cashCost,
            attributedViewingAccounts: growthOutcome.attributedViewingAccounts,
            attributedJoins: growthOutcome.attributedJoins,
            artworkWinner: growthOutcome.artworkWinner || 'NO_TEST',
        },
    } : null;
    const weeklyDecisions = platform.weeklyDecisions.map(item => (
        item.id === decision?.id
            ? {
                ...item,
                status: 'APPLIED' as const,
                appliedAtAbsoluteWeek: absoluteWeek,
                outcomeNote: `${headline} ${netSubscriberMovement >= 0 ? '+' : ''}${netSubscriberMovement.toLocaleString()} net subscribers.`,
            }
            : item
    ));
    const growthActions = platform.growthActions.map(item => (
        item.id === growthAction?.id
            ? {
                ...item,
                status: 'APPLIED' as const,
                appliedAtAbsoluteWeek: absoluteWeek,
                outcome: growthOutcome,
            }
            : item
    ));
    // Stabilization pays tech debt down once a week: the tree's own first, then the infrastructure's.
    const debtPaydown = payDownStreamingTechDebt(resolveStreamingTechTree(platform), platform.infrastructureSetup?.technicalDebt || 0, absoluteWeek);
    const weeklyCommittedPlatform = compactOwnedStreamingPlatformForPersistence({
        ...platform,
        techTree: debtPaydown.tree,
        deliveryEconomics,
        infrastructureSetup: platform.infrastructureSetup
            ? { ...platform.infrastructureSetup, technicalDebt: debtPaydown.infrastructureDebt }
            : platform.infrastructureSetup,
        // Persist verified release truth so recovery does not depend on a
        // bounded event ledger retaining a legacy authorization forever.
        originalCommissions: platform.originalCommissions.map(commission =>
            commission.canonicalProjectId
                && resolveStreamingProductionReadiness(player, commission.canonicalProjectId, commission).status === 'RELEASED'
                ? { ...commission, status: 'RELEASED' as const } : commission),
        contentAccounting: contentRecognition.state,
        catalogLicenses: platform.catalogLicenses.map(license=>{
            const allocation=contractRoyaltyAllocations.find(row=>row.contractId===license.id);
            return allocation?{...license,...player.world.streamingRightsContracts?.[license.id],
                cumulativeRoyaltyAccrued:allocation.cumulativeRoyaltyAccrued,cumulativeRoyaltyPaid:allocation.cumulativeRoyaltyPaid,
                lastRoyaltyReceiptAbsoluteWeek:absoluteWeek}:license;
        }),
        treasuryCash: treasuryAfter,
        metrics: {
            subscribers,
            netSubscriberMovement,
            churnRate: snapshot.churnRate,
            engagementRate: snapshot.engagementRate,
            averageRevenuePerUser: snapshot.averageRevenuePerUser,
            cashRunwayWeeks: snapshot.cashRunwayWeeks,
            technologyHealth: snapshot.technologyHealth,
        },
        lastProcessedAbsoluteWeek: absoluteWeek,
        processedWeekKeys: [...platform.processedWeekKeys, weekKey],
        weeklyDecisions,
        growthActions,
        weeklyHistory: [...platform.weeklyHistory, snapshot],
        eventLedger: [
            ...platform.eventLedger,
            checkpointLedger,
            metricsLedger,
            ...(growthLedger ? [growthLedger] : []),
            ...campusCompletion.ledgerEntries,
            ...technologyCompletion.ledgerEntries,
            ...researchCompletion.ledgerEntries,
            ...productCompletion.ledgerEntries,
            ...leadershipCompletion.ledgerEntries,
            ...rightsCompliance.ledgerEntries,
        ],
        milestoneKeys: Array.from(new Set([...platform.milestoneKeys, 'weekly-ceo-loop-started'])),
    }, player.id);
    const rivalMoveIdsBeforeCommit = new Set(weeklyCommittedPlatform.competitiveWorld.moves.map(move => move.id));
    const competitiveCommittedPlatform = commitStreamingCompetitiveWorldWeek(
        weeklyCommittedPlatform,
        player,
        absoluteWeek,
    );
    const newRivalMoves = competitiveCommittedPlatform.competitiveWorld.moves.filter(
        move => !rivalMoveIdsBeforeCommit.has(move.id),
    );
    let platformWarsCommittedPlayer = player;
    for (const move of newRivalMoves) {
        const canonicalPlatform = platformWarsCommittedPlayer.world.platforms?.[move.platformId];
        if (!canonicalPlatform) continue;
        const committedExternalCost = commitPlatformAiExternalCommitment({
            player: platformWarsCommittedPlayer,
            platform: canonicalPlatform,
            move,
            absoluteWeek,
        });
        if (!committedExternalCost.changed) continue;
        platformWarsCommittedPlayer = {
            ...platformWarsCommittedPlayer,
            world: {
                ...platformWarsCommittedPlayer.world,
                platforms: {
                    ...platformWarsCommittedPlayer.world.platforms,
                    [move.platformId]: committedExternalCost.platform,
                },
            },
        };
    }
    const infrastructureOperationsCommittedPlatform = finalizeStreamingMaintenanceTax(commitStreamingInfrastructureOperationsWeek(
        competitiveCommittedPlatform,
        platformWarsCommittedPlayer,
        snapshot,
    ),absoluteWeek);
    const settledSnapshot = infrastructureOperationsCommittedPlatform.weeklyHistory
        .find(item => item.absoluteWeek === absoluteWeek) || snapshot;
    const quarterCommittedPlatform = commitStreamingQuarterSeasonCycle(
        infrastructureOperationsCommittedPlatform,
        platformWarsCommittedPlayer,
        settledSnapshot,
    );
    const crisisCommittedPlatform = commitStreamingCrisisSecurityWeek(
        quarterCommittedPlatform,
        platformWarsCommittedPlayer,
        settledSnapshot,
    );
    const publicMarketCommittedPlatform = commitStreamingPublicMarketWeek(
        crisisCommittedPlatform,
        platformWarsCommittedPlayer,
        settledSnapshot,
    );
    const ownedStreamingPlatform = commitStreamingInfrastructureProgressionWeek(
        publicMarketCommittedPlatform,
        platformWarsCommittedPlayer,
        settledSnapshot,
    );

    // The buyer expense is committed before the true signed platform seller is credited.
    for (const allocation of contractRoyaltyAllocations) {
        const contract = platformWarsCommittedPlayer.world.streamingRightsContracts?.[allocation.contractId];
        if (!contract || allocation.royaltyPayable <= 0 || contract.origin !== 'PLATFORM_TRADE'
            || contract.sellerType !== 'PLATFORM' || !contract.sellerPlatformId) continue;
        const seller = platformWarsCommittedPlayer.world.platforms?.[contract.sellerPlatformId];
        if (!seller?.ai) continue;
        const credited = creditPlatformStreamingRoyaltySeller(seller, 'PLAYER', contract.id, absoluteWeek, allocation.royaltyPayable / 1_000_000);
        platformWarsCommittedPlayer = {...platformWarsCommittedPlayer, world: {...platformWarsCommittedPlayer.world,
            platforms: {...platformWarsCommittedPlayer.world.platforms, [seller.id]: credited}}};
    }

    return {
        player: { ...platformWarsCommittedPlayer, ownedStreamingPlatform,
            world: {...platformWarsCommittedPlayer.world,
                streamingRightsContracts: Object.fromEntries(Object.entries(platformWarsCommittedPlayer.world.streamingRightsContracts || {})
                    .map(([id, contract]) => {
                        const allocation = contractRoyaltyAllocations.find(row => row.contractId === id);
                        // Persist before local obligation/event history is compacted. A full
                        // transfer must carry paid/breached proof even after that history rolls off.
                        const obligations = rightsCompliance.platform.rightsObligations.filter(row => row.licenseId === id);
                        const durableContract = obligations.length ? {...contract,
                            transferredObligationStates: [...new Map([...(contract.transferredObligationStates || []), ...obligations]
                                .map(row => [row.id, row])).values()],
                        } : contract;
                        return [id, allocation ? {...durableContract,
                            cumulativeRoyaltyAccrued: allocation.cumulativeRoyaltyAccrued,
                            cumulativeRoyaltyPaid: allocation.cumulativeRoyaltyPaid,
                            lastRoyaltyReceiptAbsoluteWeek:absoluteWeek} : durableContract];
                    })),
            },
        },
        processed: true,
        snapshot: ownedStreamingPlatform.weeklyHistory.find(item => item.absoluteWeek === absoluteWeek) || settledSnapshot,
    };
};
