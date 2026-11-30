import type {Player, WorldStreamingViewingState, WorldStreamingPlatformOffer, StreamingRoyaltyRevenueSource} from '../../types';
import {allocateStreamingSubscriptionReceipts} from '../streamingEconomyCore';
import {createPlayerStreamingTitleRouteEvaluator, createStreamingCatalogueReadContext} from '../streamingContentAvailability';
import type {StreamingTitleAccessRoute} from '../streamingTitleAccess';
import {createAiTitleAccessResolver} from './worldStreamingAiCatalogue';
import {allocateStreamingStoreUnits} from './worldStreamingCommercialEconomy';
import {streamingTitleFreshness, streamingTitleQuality} from './worldStreamingContentValue';
import {createRoyaltyReceiptRollup, rollUpRoyaltyReceipts} from './royaltyReceiptRollup';

type Receipts = NonNullable<WorldStreamingViewingState['royaltyReceipts']>;

/** Stable insertion order, local to one close; arbitrary IDs remain separate keys. */
const indexPlatformCountries = <T extends {platformId: string; countryId: string}>(rows: readonly T[]) => {
    const index = new Map<string, Map<string, T[]>>();
    for (const row of rows) {
        const platformId = row.platformId, countryId = row.countryId;
        let countries = index.get(platformId);
        if (!countries) index.set(platformId, countries = new Map());
        let local = countries.get(countryId);
        if (!local) countries.set(countryId, local = []);
        local.push(row);
    }
    return index;
};
/** Conserved contribution attribution; this does not create customer revenue or measure causal profit. */
export const attachStreamingRoyaltyReceipts = (
    player: Player, state: WorldStreamingViewingState, offers: WorldStreamingPlatformOffer[],
): WorldStreamingViewingState => {
    const week = state.lastProcessedAbsoluteWeek;
    /* Streaming bloat B1 (24 Nov 2026): each receipt is added to the rollup a save would make of the week's list
       (royaltyReceiptRollup.ts), instead of building the list first: a 593-title service in 193 countries made 735,000
       rows a week, about 1.5 GB at the week's peak, and everything that reads them totals them by contract
       (calculateStreamingSignedRoyaltyAllocations). Every amount is still worked out row by row, as before. With
       __AE_WEEK_MEMO_CHECK__ (the week tests) the full list is built as well, and its rollup must be the same. */
    const rollup = createRoyaltyReceiptRollup();
    const shadowReceipts: Receipts | null = (globalThis as {__AE_WEEK_MEMO_CHECK__?: boolean}).__AE_WEEK_MEMO_CHECK__ ? [] : null;
    /* only the parts the rollup reads are passed (no receipt ID text, no row object); the full row is built for the check only */
    // Preserve source order, including zero-value rows: source ordinals form
    // part of the issued receipt IDs. Index only this immutable close's inputs.
    const sourcesByPlatform = indexPlatformCountries(state.royaltySourceReceipts || []);
    const aiEntitlements = indexPlatformCountries(state.aiStoreEntitlements || []);
    const titleFacts=createStreamingCatalogueReadContext(player);
    // Facts are immutable within this close; reuse them across countries/plans.
    const qualityCache = new Map<string, number>();
    const titleQuality = (projectId: string): number => {
        const cached = qualityCache.get(projectId);
        if (cached !== undefined) return cached;
        const quality = streamingTitleQuality(player, projectId, titleFacts);
        qualityCache.set(projectId, quality);
        return quality;
    };
    const signedContractIds=new Set([...Object.keys(player.world.streamingRightsContracts || {}),
        ...player.ownedStreamingPlatform.catalogLicenses.map(row=>row.id),
        ...Object.values(player.world.platforms || {}).flatMap(platform=>platform.ai?.rightsContracts?.map(row=>row.id) || [])]);
    for (const offer of offers) {
        const summary = state.platforms[offer.platformId];
        if (!summary) continue;
        const aiResolve = offer.isPlayer ? null : createAiTitleAccessResolver(player, offer, state.aiCatalogue || [], titleFacts);
        const entitlementsByPlatform = offer.isPlayer
            ? indexPlatformCountries([
                ...(player.world.worldStreamingAudienceChoice?.entitlements || []),
                ...(state.commercialTransactions || []).map(row => ({...row, platformId: 'PLAYER',
                    expiresAtAbsoluteWeek: row.kind === 'PURCHASE' ? null : week + offer.commercialConfiguration.rentals.windowWeeks})),
            ]) : aiEntitlements;
        const titleMap = new Map(summary.titlePerformance.map(row => [row.projectId, row]));
        /* Lag round 2 (2026-11-09): only receipts the closing filter keeps are built (the player's own,
           and ones under a signed contract). The amounts are still allocated over every position, so
           the kept receipts are exactly the same; the dropped ones were thousands of throwaway rows. */
        const keepsReceipt = (contractId: string | undefined) => offer.platformId === 'PLAYER' || (!!contractId && signedContractIds.has(contractId));
        /* Lag round 2 (2026-11-09): each title's country rows are indexed once per title object (the first
           row per country, as find returned), instead of a find through ~200 countries for every title in
           every country and plan. Rows are only changed in place here, never added or removed. */
        type CountryRow = (typeof summary.titlePerformance)[number]['countryPerformance'][number];
        const countryRowIndex = new Map<object, Map<string, CountryRow>>();
        const countryRowOf = (title: (typeof summary.titlePerformance)[number], countryId: string): CountryRow | undefined => {
            let rows = countryRowIndex.get(title);
            if (!rows) {
                rows = new Map();
                for (const row of title.countryPerformance) if (!rows.has(row.countryId)) rows.set(row.countryId, row);
                countryRowIndex.set(title, rows);
            }
            return rows.get(countryId);
        };
        // Free/ad and store-only services legitimately have no subscription customer row.
        const countries = [...new Set([...Object.keys(state.countries),
            ...Object.keys(player.world.worldStreamingCustomers?.countries || {})])]
            .filter(countryId=>offer.activeCountryIds.includes(countryId)).map(countryId=>({country:{countryId},
                customer:player.world.worldStreamingCustomers?.countries[countryId]?.platformSummaries.find(row=>row.platformId===offer.platformId)
                    || {monthlySubscriptionRevenue:0,planAllocations:[],endingPaidAccounts:0,joins:0,reactivations:0}}));
        const totalWeekly = Math.max(0, Math.round(countries.reduce((sum, row) => sum + row.customer!.monthlySubscriptionRevenue, 0) / 4.33));
        const countryPools = allocateStreamingStoreUnits(totalWeekly, countries.map(row => row.customer!.monthlySubscriptionRevenue));
        // One prepared reader for the player's service: a platform normalise per
        // title × country × plan made 197-market weeks take 10 s or more.
        const playerRoute = aiResolve ? null : createPlayerStreamingTitleRouteEvaluator(player, week);
        const resolveEligible = (countryId: string, route: StreamingTitleAccessRoute) => {
            if (aiResolve) return [...new Map(aiResolve(countryId, week, route).map(row => [row.titleId, {
                projectId: row.titleId, contractId: row.contractId, startsAt: row.startsAtAbsoluteWeek}])).values()];
            return summary.titlePerformance.flatMap(title => {
                const decision = playerRoute!(title.projectId, countryId, route);
                return decision.allowed ? [{projectId: title.projectId, contractId: decision.contractId,
                    startsAt: week - title.weeksAvailable + 1}] : [];
            });
        };
        const routeCache = new Map<string, ReturnType<typeof resolveEligible>>();
        const eligible = (countryId: string, route: StreamingTitleAccessRoute) => {
            const key = JSON.stringify([countryId, route]);
            const cached = routeCache.get(key);
            if (cached) return cached;
            const positions = resolveEligible(countryId, route);
            routeCache.set(key, positions);
            return positions;
        };
        /* Round 3 (2026-11-09): a source for one title reads that title's rows through an index built once
           per cached list (same rows, same order), instead of filtering the whole list for every title, route
           and country; a source for every title reads the cached list itself, which is never changed. */
        const projectRows = new Map<object, Map<string, ReturnType<typeof eligible>>>();
        const noRows: ReturnType<typeof eligible> = [];
        const eligibleFor = (countryId: string, route: StreamingTitleAccessRoute, projectId?: string) => {
            const positions = eligible(countryId, route);
            if (!projectId) return positions;
            let index = projectRows.get(positions);
            if (!index) {
                index = new Map();
                for (const row of positions) {
                    const rows = index.get(row.projectId);
                    if (rows) rows.push(row); else index.set(row.projectId, [row]);
                }
                projectRows.set(positions, index);
            }
            return index.get(projectId) || noRows;
        };
        /* Round 3 (2026-11-09): the rows of a list that can keep a receipt are found once per list. A source's
           amounts fund receipts and nothing else, so a list with no such row is not allocated at all. */
        const keptRows = new Map<object, number[]>();
        const keptOf = (positions: ReturnType<typeof eligible>) => {
            let kept = keptRows.get(positions);
            if (!kept) {
                kept = [];
                for (let index = 0; index < positions.length; index++) if (keepsReceipt(positions[index].contractId)) kept.push(index);
                keptRows.set(positions, kept);
            }
            return kept;
        };
        if (offer.isPlayer) for (const title of summary.titlePerformance) {
            title.revenue.attributedSubscriptionRevenue = 0;
            for (const country of title.countryPerformance) country.revenue.attributedSubscriptionRevenue = 0;
        }
        countries.forEach(({country, customer}, countryIndex) => {
            const countryId = country.countryId;
            const plans = customer!.planAllocations;
            const delivered = offer.isPlayer ? state.countries[countryId] : state.countries[countryId]?.platformPerformance?.[offer.platformId];
            const countryTitle = (id: string) => { const title = titleMap.get(id); return title ? countryRowOf(title, countryId) : undefined; };
            const positionWeight = (position: ReturnType<typeof eligible>[number], route: StreamingTitleAccessRoute) => {
                const row = countryTitle(position.projectId);
                if (!offer.isPlayer) return (.15 + titleQuality(position.projectId) / 100)
                    * (.55 + .45 * streamingTitleFreshness(week - position.startsAt + 1));
                return route.kind === 'SUBSCRIPTION' ? row?.accessMix.paidViewingAccounts || 0
                    : route.kind === 'AD_SUPPORTED' ? row?.accessMix.freeViewingAccounts || 0
                    : row?.accessMix.storeViewingAccounts || 0;
            };
            /* Round 3 (2026-11-09): a list's weights for one kind of access are worked out once per country.
               Plans, advertising and sponsorship split over the same lists with the same weights, and nothing a
               weight reads (access mix, title quality, title age) changes inside this loop. */
            const listWeights = new Map<object, Map<string, number[]>>();
            const weightsOf = (positions: ReturnType<typeof eligible>, route: StreamingTitleAccessRoute) => {
                let byKind = listWeights.get(positions);
                if (!byKind) { byKind = new Map(); listWeights.set(positions, byKind); }
                let weights = byKind.get(route.kind);
                if (!weights) { weights = positions.map(position => positionWeight(position, route)); byKind.set(route.kind, weights); }
                return weights;
            };
            const planPools = allocateStreamingStoreUnits(countryPools[countryIndex] || 0, plans.map(plan => plan.monthlySubscriptionRevenue));
            const planViewers = allocateStreamingStoreUnits(delivered?.accessMix.paidViewingAccounts || 0, plans.map(plan => plan.paidAccounts));
            plans.forEach((plan, planIndex) => {
                const route: StreamingTitleAccessRoute = {kind: 'SUBSCRIPTION', planId: plan.planId};
                const positions = eligible(countryId, route);
                const accounts = allocateStreamingStoreUnits(planViewers[planIndex] || 0, weightsOf(positions, route));
                const signals = positions.map((position, index) => {
                    const title = titleMap.get(position.projectId);
                    const row = countryTitle(position.projectId);
                    const paidFraction = row ? row.accessMix.paidViewingAccounts / Math.max(1, row.viewingAccounts) : 0;
                    const accountFraction = accounts[index] / Math.max(1, planViewers[planIndex] || 0);
                    const planFraction = plan.paidAccounts / Math.max(1, customer!.endingPaidAccounts);
                    // Preserve the title's existing freshness/marketing acquisition and retention signals.
                    const titleFraction = accounts[index] / Math.max(1, title?.accessMix.paidViewingAccounts || 0);
                    return {...position, viewingAccounts: accounts[index],
                        watchHours: offer.isPlayer ? (row?.hoursViewed || 0) * paidFraction
                            * accounts[index] / Math.max(1, row?.accessMix.paidViewingAccounts || 0)
                            : (delivered?.totalHoursViewed || 0) * (delivered?.accessMix.paidViewingAccounts || 0)
                                / Math.max(1, delivered?.totalViewingAccounts || 0) * planFraction * accountFraction,
                        subscriberAcquisition: offer.isPlayer ? (title?.acquisitionAttributedAccounts || 0) * titleFraction
                            : (customer!.joins + customer!.reactivations) * planFraction * accountFraction,
                        subscriberRetention: offer.isPlayer ? (title?.retentionAttributedAccounts || 0) * titleFraction
                            : Math.max(0, customer!.endingPaidAccounts - customer!.joins - customer!.reactivations) * planFraction * accountFraction,
                        advertisingRevenue: 0, transactionalRevenue: 0, taxesRefundsAndStorefrontFees: 0};
                });
                const allocations = allocateStreamingSubscriptionReceipts({weeklySubscriptionRevenueFullCurrency: planPools[planIndex] || 0, titles: signals});
                for (const allocation of allocations) {
                    if (allocation.attributedSubscriptionRevenue <= 0) continue;
                    if (keepsReceipt(allocation.contractId)) {
                        rollup.addParts(offer.platformId, allocation.contractId, 'SUBSCRIPTION', 'SUBSCRIPTION', allocation.projectId, allocation.attributedSubscriptionRevenue);
                        shadowReceipts?.push({receiptId: JSON.stringify([week, offer.platformId, countryId, plan.planId, allocation.projectId, 'SUBSCRIPTION']),
                            platformId: offer.platformId, countryId, projectId: allocation.projectId, contractId: allocation.contractId,
                            planId: plan.planId, kind: 'SUBSCRIPTION', sourceKind: 'SUBSCRIPTION', grossReceipts: allocation.attributedSubscriptionRevenue});
                    }
                    if (offer.isPlayer) {
                        titleMap.get(allocation.projectId)!.revenue.attributedSubscriptionRevenue += allocation.attributedSubscriptionRevenue;
                        const row = countryTitle(allocation.projectId);
                        if (row) row.revenue.attributedSubscriptionRevenue += allocation.attributedSubscriptionRevenue;
                    }
                }
            });
            let sourceIndex = 0;
            const appendSource = (sourceKind: StreamingRoyaltyRevenueSource, gross: number, routes: Array<{route: StreamingTitleAccessRoute; weight: number}>, projectId?: string) => {
                const index = sourceIndex++;
                // Zero rows still consume their issued ordinal, but cannot fund
                // any title. Preserve receipt IDs without rebuilding zero routes.
                if (gross === 0) return;
                const routePools = allocateStreamingStoreUnits(gross, routes.map(row => row.weight));
                routes.forEach(({route}, routeIndex) => {
                    const positions = eligibleFor(countryId, route, projectId);
                    const kept = keptOf(positions);
                    if (!kept.length) return;
                    const amounts = allocateStreamingStoreUnits(routePools[routeIndex] || 0, weightsOf(positions, route));
                    for (const titleIndex of kept) {
                        const position = positions[titleIndex];
                        if (!(amounts[titleIndex] > 0)) continue;
                        rollup.addParts(offer.platformId, position.contractId, sourceKind, 'NON_STORE', position.projectId, amounts[titleIndex]);
                        shadowReceipts?.push({receiptId: JSON.stringify([week, offer.platformId, countryId, 'NON_STORE', index, routeIndex, position.projectId]),
                            platformId: offer.platformId, countryId, projectId: position.projectId, contractId: position.contractId,
                            kind: 'NON_STORE', sourceKind, grossReceipts: amounts[titleIndex], ...(route.kind === 'SUBSCRIPTION' ? {planId: route.planId} : {})});
                    }
                });
            };
            for (const source of sourcesByPlatform.get(offer.platformId)?.get(countryId) || []) {
                if (source.sourceKind === 'SUBSCRIPTION') appendSource('ANCILLARY', source.grossReceipts,
                    [{route: {kind: 'SUBSCRIPTION', planId: source.planId || ''}, weight: 1}], source.projectId);
                else if (source.sourceKind === 'FREE_AD') appendSource('ANCILLARY', source.grossReceipts,
                    [{route: {kind: 'AD_SUPPORTED'}, weight: 1}], source.projectId);
                else {
                    // A store customer can fund extras only against their actually delivered store title/mode.
                    const entitlements = entitlementsByPlatform.get(offer.platformId)?.get(countryId) || [];
                    const weights = (['RENTAL', 'PURCHASE'] as const).map(kind => entitlements.filter(row => (!source.projectId || row.titleId === source.projectId)
                        && row.kind === kind && (row.expiresAtAbsoluteWeek === null || row.expiresAtAbsoluteWeek > week))
                        .reduce((sum, row) => sum + row.households, 0));
                    appendSource('ANCILLARY', source.grossReceipts, [{route: {kind: 'RENTAL'}, weight: weights[0]},
                        {route: {kind: 'PURCHASE'}, weight: weights[1]}], source.projectId);
                }
            }
            // Business-funded ads follow actual ad-supported access; sponsorship follows delivered audiences.
            const businessSources = offer.isPlayer ? summary.titlePerformance.map(title => ({projectId: title.projectId,
                revenue: countryTitle(title.projectId)?.revenue, mix: countryTitle(title.projectId)?.accessMix}))
                : [{projectId: undefined, revenue: delivered?.revenue, mix: delivered?.accessMix}];
            for (const source of businessSources) {
                const paid = source.mix?.paidViewingAccounts || 0;
                const free = source.mix?.freeViewingAccounts || 0;
                const routes = [{route: {kind: 'AD_SUPPORTED'} as StreamingTitleAccessRoute, weight: free},
                    ...plans.map(plan => ({route: {kind: 'SUBSCRIPTION', planId: plan.planId} as StreamingTitleAccessRoute,
                        weight: paid * plan.paidAccounts / Math.max(1, customer!.endingPaidAccounts)}))];
                appendSource('ADVERTISING', source.revenue?.advertisingRevenue || 0, routes.map(row => ({...row,
                    weight: row.route.kind === 'SUBSCRIPTION' && !offer.plans.find(plan => plan.id === (row.route as Extract<StreamingTitleAccessRoute, {kind: 'SUBSCRIPTION'}>).planId)?.ads ? 0 : row.weight})), source.projectId);
                appendSource('SPONSORSHIP', source.revenue?.sponsorshipRevenue || 0, routes, source.projectId);
            }
        });
        if (offer.isPlayer) {
            summary.revenue.attributedSubscriptionRevenue = totalWeekly;
            for (const country of Object.values(state.countries)) country.revenue.attributedSubscriptionRevenue = summary.titlePerformance.reduce((sum, title) => sum
                + (countryRowOf(title, country.countryId)?.revenue.attributedSubscriptionRevenue || 0), 0);
        }
    }
    // Legacy AI catalogue placeholders have no signed financial obligation. They
    // still consume contribution weight, but do not need thousands of fake invoices.
    // Funding rows are transient clearing evidence; the routed result is retained.
    const {royaltySourceReceipts:_funding,...settledState}=state;
    const kept = (row: Receipts[number]) => row.platformId==='PLAYER' || !!row.contractId && signedContractIds.has(row.contractId);
    const royaltyReceipts = (rollup.rows() as Receipts).filter(kept);
    if (shadowReceipts) {
        const asBefore = rollUpRoyaltyReceipts({royaltyReceipts: shadowReceipts.filter(kept)}).royaltyReceipts || [];
        const memoGlobals = globalThis as { __AE_WEEK_MEMO_CHANGES__?: Array<{ name: string; role: string; path: string }>; __AE_WEEK_MEMO_HITS__?: Record<string, number> };
        memoGlobals.__AE_WEEK_MEMO_HITS__ = { ...(memoGlobals.__AE_WEEK_MEMO_HITS__ || {}), receiptsBuiltRolledUp: (memoGlobals.__AE_WEEK_MEMO_HITS__?.receiptsBuiltRolledUp || 0) + 1 };
        if (JSON.stringify(asBefore) !== JSON.stringify(royaltyReceipts)) {
            if (!memoGlobals.__AE_WEEK_MEMO_CHANGES__) memoGlobals.__AE_WEEK_MEMO_CHANGES__ = [];
            memoGlobals.__AE_WEEK_MEMO_CHANGES__.push({ name: 'royaltyReceipts', role: 'built-rolled-up', path: String(week) });
        }
    }
    return {...settledState, royaltyReceipts};
};
