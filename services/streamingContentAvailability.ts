import { STREAMING_EARLY_ACCESS_MAX_WEEKS } from './streamingEarlyAccess';
import type { OwnedStreamingPlatformState, Player } from '../types';
import { getAbsoluteWeek } from './legacyLogic';
import { normalizeOwnedStreamingPlatformState } from './ownedStreamingPlatform';
import { createStreamingCatalogTitleReadIndex, getStreamingCatalogProjectIds, resolveStreamingCatalogTitle } from './streamingCatalog';
import { resolveStreamingRightsCompatibility } from './streamingRightsCompatibility';
import { normalizeStreamingDayOneMarketIds } from './streamingDayOneMarkets';
import { projectStreamingCommercialOffers } from './streamingCommercialOffers';
import { normalizeStreamingRightsAccessGrant } from './streamingRightsAccessGrant';
import { evaluateStreamingTitleRoute, evaluateStreamingTitlePlayback, type StreamingTitleAccessDecision, type StreamingTitleAccessInput, type StreamingTitleAccessRoute, type StreamingViewerProof } from './streamingTitleAccess';
import { createStreamingProductionReadIndex, resolveStreamingProductionReadiness } from './streamingProductionReadiness';
import { reuseStreamingPresentationSource } from './streamingPresentationInputs';

export const getOwnedPlatformPackageCountryIds = (platform: OwnedStreamingPlatformState): string[] => {
    const operations = (platform.marketOperations || [])
        .filter(operation => operation.scope === 'COUNTRY' && operation.countryId);
    // Once live, an explicit market record is authoritative, including an empty
    // ACTIVE set. Planned opening countries must never restore suspended billing.
    if (operations.length && platform.lifecycle === 'ACTIVE') {
        return normalizeStreamingDayOneMarketIds(operations.filter(operation => operation.status === 'ACTIVE')
            .map(operation => operation.countryId)).sort();
    }
    const available = normalizeStreamingDayOneMarketIds(operations.filter(operation =>
        operation.status === 'ACTIVE' || (operation.entryKind === 'OPENING'
            && operation.status !== 'EXITED' && operation.status !== 'SUSPENDED'))
        .map(operation => operation.countryId));
    const planned = normalizeStreamingDayOneMarketIds(platform.identity?.dayOneMarketIds || []);
    return (available.length ? available : operations.length ? [] : planned.length ? planned : ['US', 'CA', 'MX']).slice().sort();
};

export type ContentAvailability = 'IN_PRODUCTION' | 'AWAITING_AVAILABILITY' | 'READY' | 'SCHEDULED' | 'EARLY_ACCESS' | 'LIVE' | 'RIGHTS_EXPIRED' | 'RIGHTS_UNAVAILABLE';
export const CONTENT_AVAILABILITY_LABELS: Record<ContentAvailability, string> = {
    IN_PRODUCTION: 'In production', AWAITING_AVAILABILITY: 'Awaiting availability', READY: 'Ready to schedule',
    SCHEDULED: 'Scheduled', EARLY_ACCESS: 'Early access', LIVE: 'Live', RIGHTS_EXPIRED: 'Rights expired', RIGHTS_UNAVAILABLE: 'Rights unavailable',
};

export interface StreamingContentAvailabilityView {
    source: 'ORIGINAL' | 'OWNED' | 'LICENSED';
    status: ContentAvailability;
    available: boolean;
    coveredCountryIds: string[];
    hours: number;
    estimated: boolean;
    routesByCountry: Record<string, Record<string, StreamingTitleAccessDecision>>;
}

/** A single current read batch. Never persist this or carry it across mutations. */
export interface StreamingCatalogueReadContext {
    readonly player: Player;
    readonly platform: OwnedStreamingPlatformState;
    readonly absoluteWeek: number;
    readonly packageCountryIds: string[];
    readonly activeCountryIds: ReadonlySet<string>;
    readonly offer: ReturnType<typeof projectStreamingCommercialOffers>;
    readonly titleIndex: ReturnType<typeof createStreamingCatalogTitleReadIndex>;
    readonly productionIndex: ReturnType<typeof createStreamingProductionReadIndex>;
    readonly countryKeys: WeakMap<string[], number>;
    readonly titles: Map<string, ReturnType<typeof resolveStreamingCatalogTitle>>;
    readonly availability: Map<string, StreamingContentAvailabilityView>;
    readonly derivedViews: Map<object, unknown>;
    readonly catalogueViews: Map<object, unknown>;
}

export const createStreamingCatalogueReadContext = (
    player: Player, previous?: StreamingCatalogueReadContext,
): StreamingCatalogueReadContext => {
    const platform = normalizeOwnedStreamingPlatformState(player.ownedStreamingPlatform, player.id);
    const packageCountryIds = getOwnedPlatformPackageCountryIds(platform);
    // Only an explicitly supplied immutable UI snapshot can carry catalogue
    // results forward. Draft network drawings are not catalogue/rights inputs;
    // current launch/network models still receive a new platform and view map.
    const reusable = previous && reuseStreamingPresentationSource(previous.player, player, 'BUILD_FORECAST') === previous.player;
    return {
        player, platform, absoluteWeek: getAbsoluteWeek(player.age, player.currentWeek), packageCountryIds,
        activeCountryIds: new Set(packageCountryIds),
        offer: projectStreamingCommercialOffers(platform.serviceConfiguration.pricing),
        titleIndex: reusable ? previous.titleIndex : createStreamingCatalogTitleReadIndex(player, platform),
        productionIndex: reusable ? previous.productionIndex : createStreamingProductionReadIndex(player),
        countryKeys: reusable ? previous.countryKeys : new WeakMap(),
        titles: reusable ? previous.titles : new Map(),
        availability: reusable ? previous.availability : new Map(),
        catalogueViews: reusable ? previous.catalogueViews : new Map(),
        derivedViews: new Map(),
    };
};

/** Defaults remain fresh, including callers that mutate a fixture/save in place. */
export const getStreamingCatalogueReadContext = (player: Player, prepared?: StreamingCatalogueReadContext): StreamingCatalogueReadContext => (
    prepared?.player === player ? prepared : createStreamingCatalogueReadContext(player)
);

export const resolveStreamingCatalogueReadTitle = (context: StreamingCatalogueReadContext, projectId: string) => {
    if (!context.titles.has(projectId)) context.titles.set(projectId, resolveStreamingCatalogTitle(context.player, projectId, context.platform, context.titleIndex));
    return context.titles.get(projectId)!;
};

/** Reuse expensive derived views only inside the caller-owned current batch. */
export const readStreamingCatalogueDerivedView = <T>(
    context: StreamingCatalogueReadContext, key: object, read: () => T, catalogueOnly = false,
): T => {
    const views = catalogueOnly ? context.catalogueViews : context.derivedViews;
    if (!views.has(key)) views.set(key, read());
    return views.get(key) as T;
};

/** Re-evaluate studio access against grants elsewhere, including old saved imports. */
export const getOwnedTitleCountryAccess = (player: Player, projectId: string, countryIds: string[], absoluteWeek?: number) => {
    const week = absoluteWeek ?? getAbsoluteWeek(player.age, player.currentWeek);
    const registry = player.world.streamingRightsContracts || {};
    const buyerId = player.ownedStreamingPlatform.identity?.slug || `player-platform:${player.id}`;
    /* #244: the week a window ends and the week before one starts are the player's: asking for two weeks and counting the end week left one dark week each */
    const ownContracts = Object.values(registry).filter(c => c.sourceProjectId === projectId && (
        (c.buyer.type === 'PLAYER_PLATFORM' && c.buyer.id === buyerId)
        || (!c.permanentPurchase && c.windowType !== 'PERMANENT' && c.expiresAtAbsoluteWeek <= week))).map(c => c.id);
    return countryIds.filter(countryId => (['FIRST_WINDOW', 'SECOND_WINDOW', 'PERMANENT'] as const).every(windowType =>
        resolveStreamingRightsCompatibility({ world: player.world, sourceProjectId: projectId, buyerPlatformId: null,
            territory: 'DOMESTIC', countryIds: [countryId], startsAtAbsoluteWeek: week, expiresAtAbsoluteWeek: week,
            windowType, exclusivity: 'NON_EXCLUSIVE', excludeContractIds: ownContracts,
        }).available));
};

/** Current title-level inputs shared only within one synchronous route matrix. */
const prepareTitleRouteContext = (
    player: Player,
    projectId: string,
    absoluteWeek: number,
    platform: OwnedStreamingPlatformState,
    ownedTitle: boolean,
    readyProduction?: boolean,
    context?: StreamingCatalogueReadContext,
) => {
    const commission = context ? context.titleIndex.commissions.get(projectId) : platform.originalCommissions.find(item => item.canonicalProjectId === projectId);
    const ready = readyProduction ?? resolveStreamingProductionReadiness(player, projectId, commission, context?.productionIndex).ready;
    const slate = context ? context.titleIndex.slate.get(projectId) : platform.launchSlate?.entries.find(entry => entry.projectId === projectId);
    const slateReleaseAtAbsoluteWeek = slate && platform.launchCommit
        ? platform.launchCommit.committedAtAbsoluteWeek + slate.launchWeek - 1 : undefined;
    const licenses = [...(context ? context.titleIndex.licenses.get(projectId) || [] : platform.catalogLicenses.filter(license => license.sourceProjectId === projectId))]
        .sort((left, right) => right.startsAtAbsoluteWeek - left.startsAtAbsoluteWeek || left.id.localeCompare(right.id));
    const licensedPositions = licenses.map(licence => {
        const canonical = player.world.streamingRightsContracts?.[licence.id];
        return {
            contractId: canonical?.id || licence.id,
            territory: canonical?.territory || licence.territory,
            countryIds: canonical?.countryIds || licence.countryIds || [],
            startsAtAbsoluteWeek: canonical?.startsAtAbsoluteWeek ?? licence.startsAtAbsoluteWeek,
            expiresAtAbsoluteWeek: canonical?.expiresAtAbsoluteWeek ?? licence.expiresAtAbsoluteWeek,
            status: canonical?.status || licence.status,
            accessGrant: normalizeStreamingRightsAccessGrant(canonical?.accessGrant || licence.accessGrant) || {
                schemaVersion: 1 as const, modes: [], earlyWindowWeeks: 0,
                purchaseFulfillment: 'NONE' as const, source: 'LEGACY_SNAPSHOT' as const,
            },
        };
    });
    // Older saves can retain rights and paid ownership without an optional slate
    // entry. A current-week fallback would move release forward on every read
    // and invalidate a purchase that vested during the original licence.
    const legacyReleaseAtAbsoluteWeek = licensedPositions.length
        ? Math.min(...licensedPositions.map(position => position.startsAtAbsoluteWeek)) : absoluteWeek;
    return {
        projectId, absoluteWeek, owned: Boolean(commission || ownedTitle), licensedPositions,
        productionReadyAtAbsoluteWeek: ready ? Math.max(0, commission?.localization?.readyAtAbsoluteWeek || 0) : Number.MAX_SAFE_INTEGER,
        generalReleaseAtAbsoluteWeek: commission?.releasePlan?.premiereAtAbsoluteWeek ?? slateReleaseAtAbsoluteWeek ?? legacyReleaseAtAbsoluteWeek,
    };
};

/** Adapts existing canonical/buyer-local title positions to the shared C2 rule. */
/* Streaming bloat B3 (24 Nov 2026): a big service asks this for every title × country × route each week (690,000
   times on a 593-title service in 193 countries), and each ask sorted the title's positions with a countryIds.includes
   of up to ~200 countries per comparison (21% of the week), then asked the rights check about every position. The sort
   only moves the positions that cover the country in front, keeping each group's order (a stable sort on one yes/no
   key), and the rights check never allows a position that does not cover the country (MARKET_INACTIVE or
   TERRITORY_DENIED, streamingTitleAccess.ts), so the answer is always: the first covering position that is allowed,
   else the first position's denial. For a prepared title (one per title a week) each position's countries are put in
   a Set once, the covering positions are asked in their order, and a position that does not cover the country is
   asked only when it is the first one (no covering position at all): the same answer, without the sort and without
   the asks whose answer is never used. A title whose positions are not all well-formed, and a viewer proof (box office
   playback), keep the old way exactly. With __AE_STREAMING_ROUTE_CHECK__ (the week tests) every week answer is also
   worked out the old way, and a different answer throws (createPlayerStreamingTitleRouteWeek). */
type RoutePosition = { territory: string; countryIds: string[] };
const positionsSortedAsBefore = <P extends RoutePosition>(positions: P[], countryId: string): P[] => positions
    .sort((left, right) => (
        Number(right.territory === 'GLOBAL' || right.countryIds.includes(countryId))
        - Number(left.territory === 'GLOBAL' || left.countryIds.includes(countryId))
    ));
const titlePositionPlans = new WeakMap<object, { global: boolean[]; countries: Array<ReadonlySet<string> | null> } | null>();
const positionPlanOf = (title: { licensedPositions: RoutePosition[] }) => {
    if (titlePositionPlans.has(title)) return titlePositionPlans.get(title)!;
    let plan: { global: boolean[]; countries: Array<ReadonlySet<string> | null> } | null = { global: [], countries: [] };
    for (const position of title.licensedPositions) {
        const global = position.territory === 'GLOBAL';
        if (!global && !Array.isArray(position.countryIds)) { plan = null; break; }
        plan.global.push(global);
        plan.countries.push(global ? null : new Set(position.countryIds));
    }
    titlePositionPlans.set(title, plan);
    return plan;
};
/* Phase 4 (27 Nov 2026), S2's one lever (ae marketing/performance/2026-11-27-s2/README.md). A big service asks the route
   question about every title x country x route several times a week (4.25 million asks on a 600-title service in 194
   countries), but a prepared title's answer depends only on the title's own facts (its positions, ready and release
   weeks), the offer, the route, whether the market is active, whether the owned position can be used there, and which
   licensed positions cover the country: the rights check reads the country for nothing else (TERRITORY_DENIED,
   streamingTitleAccess.ts), and a decision holds no country. So a prepared title keeps, per offer, one answer per class
   (about 13,800 a week on that service): each country is mapped once to its cover mask, and an answer worked out once
   is handed out again. Nothing changes a decision after it is returned, so one can be shared. Same answers, so the same
   game (S2: every week's career hash equal on 5 careers). With __AE_STREAMING_ROUTE_CHECK__ (the week tests) every
   answer handed out again is also worked out afresh, and a different answer throws
   (__AE_STREAMING_ROUTE_CLASS_CHECKED__ counts them). */
type RouteAnswerClasses = {
    check: boolean;
    decisions: Array<StreamingTitleAccessDecision | undefined>;
    maskOfCountry: Map<string, number>;
    maskIds: Map<string, number>;
    planRoutes: Map<string, number>;
};
type RouteClassCheckGlobals = { __AE_STREAMING_ROUTE_CHECK__?: boolean; __AE_STREAMING_ROUTE_CLASS_CHECKED__?: number };
const routeAnswerClasses = new WeakMap<object, WeakMap<object, RouteAnswerClasses>>();
/** Route slots per class: AD_SUPPORTED, RENTAL, PURCHASE, then one per subscription plan; more plans are not kept. */
const ROUTE_SLOTS = 32;
const routeAnswerClassesOf = (title: object, offer: object): RouteAnswerClasses => {
    let byOffer = routeAnswerClasses.get(title);
    if (!byOffer) { byOffer = new WeakMap(); routeAnswerClasses.set(title, byOffer); }
    let classes = byOffer.get(offer);
    if (!classes) {
        classes = { check: Boolean((globalThis as RouteClassCheckGlobals).__AE_STREAMING_ROUTE_CHECK__),
            decisions: [], maskOfCountry: new Map(), maskIds: new Map(), planRoutes: new Map() };
        byOffer.set(offer, classes);
    }
    return classes;
};
const routeAnswerSlot = (
    classes: RouteAnswerClasses,
    plan: { global: boolean[]; countries: Array<ReadonlySet<string> | null> },
    countryId: string,
    marketActive: boolean,
    ownedUsable: boolean,
    route: StreamingTitleAccessRoute,
): number => {
    let maskId = classes.maskOfCountry.get(countryId);
    if (maskId === undefined) {
        let mask = '';
        for (let index = 0; index < plan.global.length; index++) mask += plan.global[index] || plan.countries[index]!.has(countryId) ? '1' : '0';
        maskId = classes.maskIds.get(mask);
        if (maskId === undefined) { maskId = classes.maskIds.size; classes.maskIds.set(mask, maskId); }
        classes.maskOfCountry.set(countryId, maskId);
    }
    let routeId: number;
    if (route.kind === 'SUBSCRIPTION') {
        let known = classes.planRoutes.get(route.planId);
        if (known === undefined) { known = 3 + classes.planRoutes.size; classes.planRoutes.set(route.planId, known); }
        routeId = known;
    } else routeId = route.kind === 'AD_SUPPORTED' ? 0 : route.kind === 'RENTAL' ? 1 : 2;
    if (routeId >= ROUTE_SLOTS) return -1;
    return ((maskId * 4) + (marketActive ? 2 : 0) + (ownedUsable ? 1 : 0)) * ROUTE_SLOTS + routeId;
};
export const evaluatePlayerStreamingTitleRoute = (
    player: Player,
    projectId: string,
    countryId: string,
    absoluteWeek: number,
    route: StreamingTitleAccessRoute,
    prepared?: {
        platform: OwnedStreamingPlatformState;
        ownedTitleIds: ReadonlySet<string>;
        offer?: ReturnType<typeof projectStreamingCommercialOffers>;
        activeCountryIds?: ReadonlySet<string>;
        title?: ReturnType<typeof prepareTitleRouteContext>;
        ownedCountryIds?: ReadonlySet<string>;
        /** Optional already-paid viewer proof: evaluate playback, not a second store sale. */
        viewerProof?: StreamingViewerProof;
    },
): StreamingTitleAccessDecision => {
    const platform = prepared?.platform || normalizeOwnedStreamingPlatformState(player.ownedStreamingPlatform, player.id);
    const offer = prepared?.offer || projectStreamingCommercialOffers(platform.serviceConfiguration.pricing);
    const hasPreparedTitle = prepared?.title?.projectId === projectId && prepared.title.absoluteWeek === absoluteWeek;
    const title = hasPreparedTitle ? prepared!.title! : prepareTitleRouteContext(player, projectId, absoluteWeek, platform,
        prepared ? prepared.ownedTitleIds.has(projectId) : resolveStreamingCatalogTitle(player, projectId)?.source === 'OWNED_LIBRARY');
    const canUseOwnedPosition = title.owned && (hasPreparedTitle && prepared?.ownedCountryIds
        ? prepared.ownedCountryIds.has(countryId)
        : getOwnedTitleCountryAccess(player, projectId, [countryId], absoluteWeek).includes(countryId));
    /* Phase 4 (27 Nov 2026): built only where an answer is worked out, not for an answer handed out again */
    const ownedPositionOf = () => {
    /* Streaming bloat B3 (24 Nov 2026): the modes are only read by the owned position, so they are built only with it */
    const configuredModes = canUseOwnedPosition ? [
        ...(offer.subscriptions.length ? ['SUBSCRIPTION' as const] : []),
        ...(offer.freeAdOffer ? ['AD_SUPPORTED' as const] : []),
        ...(offer.storeOffer ? ['RENTAL' as const, 'PURCHASE' as const] : []),
    ] : [];
    const ownedPosition = canUseOwnedPosition ? {
        contractId: `owned:${projectId}`,
        territory: 'GLOBAL' as const,
        countryIds: [] as string[],
        startsAtAbsoluteWeek: 0,
        expiresAtAbsoluteWeek: Number.MAX_SAFE_INTEGER,
        status: 'ACTIVE' as const,
        accessGrant: {
            schemaVersion: 1 as const,
            modes: configuredModes,
            earlyWindowWeeks: 4,
            purchaseFulfillment: 'PERPETUAL' as const,
            source: 'EXPLICIT' as const,
        },
    } : null;
        return ownedPosition;
    };
    const marketActive = prepared?.activeCountryIds
        ? prepared.activeCountryIds.has(countryId)
        : getOwnedPlatformPackageCountryIds(platform).includes(countryId);
    const plan = hasPreparedTitle && !prepared!.viewerProof ? positionPlanOf(title) : null;
    if (plan) {
        // Phase 4: the title's answer for this class, if it was worked out this week
        const classes = routeAnswerClassesOf(title, offer);
        const slot = routeAnswerSlot(classes, plan, countryId, marketActive, canUseOwnedPosition, route);
        const known = slot >= 0 ? classes.decisions[slot] : undefined;
        if (known && !classes.check) return known;
        const decision = ((): StreamingTitleAccessDecision => {
        const ownedPosition = ownedPositionOf();
        // B3: one input, its position set before each ask (the rights check reads it and keeps nothing)
        const input: StreamingTitleAccessInput = {
            titleId: projectId,
            countryId,
            absoluteWeek,
            productionReadyAtAbsoluteWeek: title.productionReadyAtAbsoluteWeek,
            generalReleaseAtAbsoluteWeek: title.generalReleaseAtAbsoluteWeek,
            marketActive,
            offer,
            route,
            viewerProof: undefined,
            position: null,
        };
        let denial: StreamingTitleAccessDecision | null = null;
        if (ownedPosition) {
            input.position = ownedPosition;
            const decision = evaluateStreamingTitleRoute(input);
            if (decision.allowed) return decision;
            denial = decision;
        }
        const licensed = title.licensedPositions;
        let firstOutside: (typeof licensed)[number] | null = null;
        for (let index = 0; index < licensed.length; index++) {
            if (plan.global[index] || plan.countries[index]!.has(countryId)) {
                input.position = licensed[index];
                const decision = evaluateStreamingTitleRoute(input);
                if (decision.allowed) return decision;
                denial ||= decision;
            } else firstOutside ||= licensed[index];
        }
        if (denial) return denial;
        input.position = firstOutside;
        return evaluateStreamingTitleRoute(input);
        })();
        if (known) {
            // the week tests: an answer handed out again must be the one worked out afresh
            if (JSON.stringify(known) !== JSON.stringify(decision)) {
                throw new Error(`Route answer class differs: ${projectId} ${countryId} ${JSON.stringify(route)}`);
            }
            const counts = globalThis as RouteClassCheckGlobals;
            counts.__AE_STREAMING_ROUTE_CLASS_CHECKED__ = (counts.__AE_STREAMING_ROUTE_CLASS_CHECKED__ || 0) + 1;
            return known;
        }
        if (slot >= 0) classes.decisions[slot] = decision;
        return decision;
    }
    const ownedPosition = ownedPositionOf();
    const positions = positionsSortedAsBefore([...(ownedPosition ? [ownedPosition] : []), ...title.licensedPositions], countryId);
    const base = {
        titleId: projectId,
        countryId,
        absoluteWeek,
        productionReadyAtAbsoluteWeek: title.productionReadyAtAbsoluteWeek,
        generalReleaseAtAbsoluteWeek: title.generalReleaseAtAbsoluteWeek,
        marketActive,
        offer,
        route,
        viewerProof:prepared?.viewerProof,
    };
    const evaluate=prepared?.viewerProof?evaluateStreamingTitlePlayback:evaluateStreamingTitleRoute;
    let denial: StreamingTitleAccessDecision | null = null;
    for (const position of positions) {
        const decision = evaluate({ ...base, position });
        if (decision.allowed) return decision;
        denial ||= decision;
    }
    return denial || evaluate({ ...base, position: null });
};

/** One synchronous offer/forecast read. Never persist or reuse after a mutation;
 * transactions still evaluate their current player independently. */
export const createStreamingTitleRouteReadBatch = (
    player: Player,
    absoluteWeek: number,
    platform: OwnedStreamingPlatformState,
    ownedTitleIds: ReadonlySet<string>,
    preparedContext?: StreamingCatalogueReadContext,
) => {
    const current = getStreamingCatalogueReadContext(player, preparedContext);
    // Explicit platform proposals must not read licences from another prepared
    // platform snapshot, even when the owning player is identical.
    const context = current.platform === platform ? current : {
        ...current, platform, titleIndex: createStreamingCatalogTitleReadIndex(player, platform),
    };
    const countryIds = getOwnedPlatformPackageCountryIds(platform);
    const activeCountryIds = new Set(countryIds);
    const offer = projectStreamingCommercialOffers(platform.serviceConfiguration.pricing);
    const titles = new Map<string, ReturnType<typeof prepareTitleRouteContext>>();
    const ownedCountries = new Map<string, ReadonlySet<string>>();
    const worldwideDecisions = new Map<string, Map<string, StreamingTitleAccessDecision>>();
    return (projectId: string, countryId: string, route: StreamingTitleAccessRoute) => {
        if (!titles.has(projectId)) {
            const title = prepareTitleRouteContext(player, projectId, absoluteWeek, platform, ownedTitleIds.has(projectId), undefined, context);
            titles.set(projectId, title);
            if (title.owned) ownedCountries.set(projectId, new Set(getOwnedTitleCountryAccess(player, projectId, countryIds, absoluteWeek)));
            // For exclusively GLOBAL licensed positions the only country input
            // to the canonical evaluator is marketActive. Owned or territorial
            // positions must still resolve their exact country independently.
            if (!title.owned && title.licensedPositions.every(position => position.territory === 'GLOBAL')) {
                worldwideDecisions.set(projectId, new Map());
            }
        }
        const worldwide = worldwideDecisions.get(projectId);
        const key = worldwide ? `${route.kind}:${'planId' in route ? route.planId : ''}:${activeCountryIds.has(countryId)}` : '';
        const cached = worldwide?.get(key);
        if (cached) return cached;
        const decision = evaluatePlayerStreamingTitleRoute(player, projectId, countryId, absoluteWeek, route, {
            platform, ownedTitleIds, offer, activeCountryIds, title: titles.get(projectId),
            // Outside the prepared footprint retain the canonical owned-position
            // metadata even though the market itself will deny playback.
            ownedCountryIds: activeCountryIds.has(countryId) ? ownedCountries.get(projectId) : undefined,
        });
        worldwide?.set(key, decision);
        return decision;
    };
};

/** A weekly close asks one unchanging player thousands of title × country ×
 * route questions. Normalise the platform and derive the shared inputs once;
 * each answer equals the unprepared call's (same functions, same inputs).
 * Never reuse it after a mutation. */
export const createPlayerStreamingTitleRouteEvaluator = (player: Player, absoluteWeek: number) => {
    const platform = normalizeOwnedStreamingPlatformState(player.ownedStreamingPlatform, player.id);
    const offer = projectStreamingCommercialOffers(platform.serviceConfiguration.pricing);
    const activeCountryIds = new Set(getOwnedPlatformPackageCountryIds(platform));
    const ownedTitleIds = new Set<string>();
    const titles = new Map<string, ReturnType<typeof prepareTitleRouteContext>>();
    /* 1.0.27 (2026-11-11, week speed): the unprepared title lookup rebuilt every saved release in the career
       (collectSavedReleasedTitles) and re-normalised the platform for each new title, so a late streaming
       week did that work once per title. The prepared read index gives the same title with the same
       precedence (resolveStreamingCatalogTitle's prepared branch); it is built once, on first need, from this
       same unchanging player and platform. */
    let titleIndex: ReturnType<typeof createStreamingCatalogTitleReadIndex> | undefined;
    return (projectId: string, countryId: string, route: StreamingTitleAccessRoute): StreamingTitleAccessDecision => {
        let title = titles.get(projectId);
        if (!title) {
            titleIndex ??= createStreamingCatalogTitleReadIndex(player, platform);
            const owned = resolveStreamingCatalogTitle(player, projectId, platform, titleIndex)?.source === 'OWNED_LIBRARY';
            if (owned) ownedTitleIds.add(projectId);
            title = prepareTitleRouteContext(player, projectId, absoluteWeek, platform, owned);
            titles.set(projectId, title);
        }
        return evaluatePlayerStreamingTitleRoute(player, projectId, countryId, absoluteWeek, route,
            { platform, ownedTitleIds, offer, activeCountryIds, title });
    };
};

/* 22 Nov 2026 (Kadam 2, big streaming careers). CAPTAIN444's service (194 countries, 603 titles) spent ~30 s of a 33.5 s
   week in the week's viewing, which asks evaluatePlayerStreamingTitleRoute about every title x country x route with only
   the platform and the owned titles, so each call worked the same week's facts out again: the service's market list (its
   package countries), the commercial offer, the title's rights context and the title's owned-country access. Here each is
   worked out once (the market list and the offer once a week, the rights context once a title, the owned access once a
   title and country) with exactly the expressions the evaluator would use itself, and handed over as `prepared`, so every
   decision is the same.
   Tools only: with globalThis.__AE_STREAMING_ROUTE_CHECK__ set, every call is also answered the old way, and any decision
   that differs throws (globalThis.__AE_STREAMING_ROUTE_CHECKED__ counts the calls checked). */
type StreamingRouteCheckGlobals = { __AE_STREAMING_ROUTE_CHECK__?: boolean; __AE_STREAMING_ROUTE_CHECKED__?: number };
export const createPlayerStreamingTitleRouteWeek = (
    player: Player,
    absoluteWeek: number,
    platform: OwnedStreamingPlatformState,
    ownedTitleIds: ReadonlySet<string>,
) => {
    const offer = projectStreamingCommercialOffers(platform.serviceConfiguration.pricing);
    const activeCountryIds = new Set(getOwnedPlatformPackageCountryIds(platform));
    const titles = new Map<string, ReturnType<typeof prepareTitleRouteContext>>();
    const ownedAccess = new Map<string, ReadonlySet<string>>();
    const checkGlobals = globalThis as StreamingRouteCheckGlobals;
    const check = Boolean(checkGlobals.__AE_STREAMING_ROUTE_CHECK__);
    // the evaluator asks only `has(country)`; each answer is getOwnedTitleCountryAccess for that one country, as before
    const ownedCountriesOf = (projectId: string): ReadonlySet<string> => {
        let known = ownedAccess.get(projectId);
        if (!known) {
            const answers = new Map<string, boolean>();
            known = {
                has: (countryId: string) => {
                    let answer = answers.get(countryId);
                    if (answer === undefined) {
                        answer = getOwnedTitleCountryAccess(player, projectId, [countryId], absoluteWeek).includes(countryId);
                        answers.set(countryId, answer);
                    }
                    return answer;
                },
            } as unknown as ReadonlySet<string>;
            ownedAccess.set(projectId, known);
        }
        return known;
    };
    return (projectId: string, countryId: string, route: StreamingTitleAccessRoute): StreamingTitleAccessDecision => {
        let title = titles.get(projectId);
        if (!title) {
            title = prepareTitleRouteContext(player, projectId, absoluteWeek, platform, ownedTitleIds.has(projectId));
            titles.set(projectId, title);
        }
        const decision = evaluatePlayerStreamingTitleRoute(player, projectId, countryId, absoluteWeek, route, {
            platform, ownedTitleIds, offer, activeCountryIds, title, ownedCountryIds: ownedCountriesOf(projectId),
        });
        if (check) {
            const before = evaluatePlayerStreamingTitleRoute(player, projectId, countryId, absoluteWeek, route, { platform, ownedTitleIds });
            if (JSON.stringify(before) !== JSON.stringify(decision)) {
                throw new Error(`Streaming route check: ${projectId} ${countryId} ${JSON.stringify(route)} gave ${JSON.stringify(decision)}, before ${JSON.stringify(before)}`);
            }
            checkGlobals.__AE_STREAMING_ROUTE_CHECKED__ = (checkGlobals.__AE_STREAMING_ROUTE_CHECKED__ || 0) + 1;
        }
        return decision;
    };
};

export const getStreamingContentAvailability = (
    player: Player,
    projectId: string,
    countries?: string[],
    includeRoutes = true,
    preparedContext?: StreamingCatalogueReadContext,
): StreamingContentAvailabilityView => {
    const context = getStreamingCatalogueReadContext(player, preparedContext);
    const { platform, absoluteWeek: week } = context;
    // Preserve explicit caller order: legacy domestic coverage uses its first country.
    countries ??= context.packageCountryIds;
    let countryKey = context.countryKeys.get(countries);
    if (countryKey === undefined) {
        // Array identities are stable only inside this explicitly prepared batch.
        countryKey = context.availability.size;
        context.countryKeys.set(countries, countryKey);
    }
    const key = `${projectId}:${countryKey}:${includeRoutes}`;
    const existing = context.availability.get(key);
    if (existing) return existing;
    const commission = context.titleIndex.commissions.get(projectId);
    const title = resolveStreamingCatalogueReadTitle(context, projectId);
    const source = commission ? 'ORIGINAL' as const : title?.source === 'OWNED_LIBRARY' ? 'OWNED' as const : 'LICENSED' as const;
    const licenses = context.titleIndex.licenses.get(projectId) || [];
    const active = licenses.filter(l => l.status === 'ACTIVE' && l.startsAtAbsoluteWeek <= week && l.expiresAtAbsoluteWeek > week);
    const owned = source !== 'LICENSED';
    const coveredCountryIds = owned ? getOwnedTitleCountryAccess(player, projectId, countries) : countries.filter(country => active.some(l =>
        l.territory === 'GLOBAL' || (l.countryIds?.length ? l.countryIds.includes(country)
            : l.territory === 'MULTI_REGION' || country === countries[0])));
    const readiness = resolveStreamingProductionReadiness(player, projectId, commission, context.productionIndex);
    const readyProduction = readiness.ready;
    /* #292: an Original on licence goes back when its three years are up */
    const licenceOver = Boolean(commission?.licenceEndsAtAbsoluteWeek && commission.licenceEndsAtAbsoluteWeek <= week);
    const available = readyProduction && !licenceOver && (owned || active.length > 0) && (!countries.length || coveredCountryIds.length > 0);
    const slate = context.titleIndex.slate.get(projectId);
    const programWeek = platform.launchCommit
        ? Math.max(1, week - platform.launchCommit.committedAtAbsoluteWeek + 1)
        : platform.weeklyHistory.at(-1)?.operations?.programWeek || 0;
    const released = commission?.releasePlan
        ? platform.lifecycle === 'ACTIVE' && commission.releasePlan.premiereAtAbsoluteWeek <= week
        : Boolean(commission && readiness.status === 'RELEASED') || Boolean(slate && platform.lifecycle === 'ACTIVE' && slate.launchWeek <= programWeek);
    /* #245: a premium plan is already watching a title the slate has ahead */
    const generalAt = commission?.releasePlan?.premiereAtAbsoluteWeek ?? (slate && platform.launchCommit ? platform.launchCommit.committedAtAbsoluteWeek + slate.launchWeek - 1 : undefined);
    const earlyWindow = released || generalAt === undefined || platform.lifecycle !== 'ACTIVE' ? 0 : Math.min(
        Math.max(0, ...context.offer.subscriptions.map(plan => (plan.benefits?.premiumAccess ? plan.benefits.earlyAccessWeeks : 0))),
        owned ? STREAMING_EARLY_ACCESS_MAX_WEEKS : Math.max(0, ...active.map(licence => normalizeStreamingRightsAccessGrant(player.world.streamingRightsContracts?.[licence.id]?.accessGrant || licence.accessGrant)?.earlyWindowWeeks || 0)),
    );
    const inEarlyAccess = earlyWindow > 0 && week < generalAt! && week >= generalAt! - earlyWindow;
    const status: ContentAvailability = !readyProduction ? 'IN_PRODUCTION'
        : licenceOver ? 'RIGHTS_EXPIRED'
        : !owned && !active.length ? licenses.some(l => l.status === 'ACTIVE' && l.startsAtAbsoluteWeek > week)
            ? 'AWAITING_AVAILABILITY' : 'RIGHTS_EXPIRED'
        : !available ? 'RIGHTS_UNAVAILABLE'
        : released ? 'LIVE' : inEarlyAccess ? 'EARLY_ACCESS' : slate || commission?.releasePlan ? 'SCHEDULED' : 'READY';
    const raw = context.titleIndex.pastProjects.get(projectId) as any
        || context.titleIndex.worldProjects.get(projectId) as any;
    const runtime = Number(raw?.runtimeMinutes || raw?.projectDetails?.runtimeMinutes || 0);
    const episodeMinutes = Number(raw?.episodeRuntimeMinutes || raw?.projectDetails?.episodeRuntimeMinutes || 0);
    const episodes = Number(raw?.episodes || commission?.episodes || 8);
    const isSeries = (title?.projectType || commission?.projectType) === 'SERIES';
    const estimated = !(runtime > 0 || (isSeries && episodeMinutes > 0));
    const hours = runtime > 0 ? runtime / 60 : isSeries ? Math.max(1, episodes) * (episodeMinutes || 45) / 60 : 2;
    const routesByCountry: Record<string, Record<string, StreamingTitleAccessDecision>> = {};
    // All plans/countries in this read share one current platform snapshot.
    // Re-normalizing its 197 countries for each route made even a one-title HQ
    // take seconds. Nothing is cached across reads or rights/configuration changes.
    if (includeRoutes) {
        const offer = context.offer;
        const prepared = {
            platform,
            ownedTitleIds: new Set(owned ? [projectId] : []),
            offer,
            activeCountryIds: context.activeCountryIds,
            title: prepareTitleRouteContext(player, projectId, week, platform, owned, readyProduction, context),
            ownedCountryIds: new Set(owned ? coveredCountryIds : []),
        };
        for (const countryId of countries) {
            const routeRows: Record<string, StreamingTitleAccessDecision> = {};
            for (const plan of offer.subscriptions) {
                routeRows[`SUBSCRIPTION:${plan.id}`] = evaluatePlayerStreamingTitleRoute(player, projectId, countryId, week,
                    { kind: 'SUBSCRIPTION', planId: plan.id }, prepared);
            }
            routeRows.SUBSCRIPTION = routeRows[`SUBSCRIPTION:${offer.subscriptions[0]?.id}`]
                || evaluatePlayerStreamingTitleRoute(player, projectId, countryId, week,
                    { kind: 'SUBSCRIPTION', planId: '' }, prepared);
            for (const kind of ['AD_SUPPORTED', 'RENTAL', 'PURCHASE'] as const) {
                routeRows[kind] = evaluatePlayerStreamingTitleRoute(player, projectId, countryId, week, { kind }, prepared);
            }
            routesByCountry[countryId] = routeRows;
        }
    }
    const result = { source, status, available, coveredCountryIds, hours, estimated, routesByCountry };
    context.availability.set(key, result);
    return result;
};

/** Viewer previews obey the same current rights, premiere and delivery gates as gameplay. */
export const getStreamingPlayableCatalogProjectIds = (
    player: Player, preparedContext?: StreamingCatalogueReadContext, limit = Infinity,
): string[] => {
    if (limit <= 0 || Number.isNaN(limit)) return [];
    const context = getStreamingCatalogueReadContext(player, preparedContext);
    const { platform } = context;
    const ownedIds = new Set<string>();
    const readRoute = createStreamingTitleRouteReadBatch(player, context.absoluteWeek, platform, ownedIds, context);
    const routes: StreamingTitleAccessRoute[] = [
        ...(context.offer.subscriptions.length ? context.offer.subscriptions.map(plan => (
            { kind: 'SUBSCRIPTION' as const, planId: plan.id }
        )) : [{ kind: 'SUBSCRIPTION' as const, planId: '' }]),
        { kind: 'AD_SUPPORTED' }, { kind: 'RENTAL' }, { kind: 'PURCHASE' },
    ];
    const playable: string[] = [];
    for (const projectId of getStreamingCatalogProjectIds(platform)) {
        const availability = getStreamingContentAvailability(player, projectId, undefined, false, context);
        if (!availability.available) continue;
        if (availability.source !== 'LICENSED') ownedIds.add(projectId);
        // This consumer needs any playable route, not a full matrix for every
        // title/country. Every attempted route still uses canonical validation.
        if (context.packageCountryIds.some(countryId => routes.some(route => readRoute(projectId, countryId, route).allowed))) {
            playable.push(projectId);
            if (playable.length >= limit) break;
        }
    }
    return playable;
};
