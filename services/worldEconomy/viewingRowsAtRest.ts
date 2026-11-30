import type { WorldStreamingViewingCountryTitleRow, WorldStreamingViewingState } from '../../types';

/* 26 Nov 2026 (the one update, part 1). A streaming service's week leaves one row per title and country: 103,064 rows on
   a service of 593 titles (a 96 MB share of its career), 30,908 on one of 181 (29 MB). A row holds 35 numbers and 3 texts
   (what the week earned, how it was watched), and 82% of its text is the names of the fields.
   Who reads them, once their own week is over:
   - the next week's cinema (boxOfficeAudienceAdapters, boxOfficeStreamingAudience, boxOfficeRightsAdapter): the title, the
     accounts that watched, the estimated viewers and the completion rate (a fallback when the title has no own record);
   - the localization desk and the campaigns' results: the accounts that watched;
   - the next viewing build: none of them (priorState gives it the AI catalogue and the store entitlements).
   Everything else in a row is read in the week that makes it: the royalties, the store sales' reconciliation, the weekly
   loop, and what the country, the title and the platform show (their totals, kept as they are).
   So when the week's career is made ready to be saved (which is the career the game goes on with, saveCompaction.ts) each
   row keeps only those fields, and the titles' own lists of the same rows are emptied. The results of the game do not
   change (READ ae marketing/performance/2026-11-26-one-update). A career saved before is trimmed the first time it is
   saved; an older build reads the kept fields just the same. */
const keptRow = (row: any): WorldStreamingViewingCountryTitleRow => {
    const kept: any = {
        projectId: row.projectId,
        viewingAccounts: row.viewingAccounts,
        estimatedViewers: row.estimatedViewers,
        completionRate: row.completionRate,
    };
    /* the week's own store sales reconcile with these (worldStreamingAudienceChoice.ts); they are kept where there are any,
       so that a career saved in the middle of that week settles as it would have */
    if (row.revenue && (row.revenue.rentalTransactions || row.revenue.purchaseTransactions)) {
        kept.revenue = { rentalTransactions: row.revenue.rentalTransactions, purchaseTransactions: row.revenue.purchaseTransactions };
    }
    return kept;
};
const isWholeRow = (row: any): boolean => Boolean(row) && typeof row === 'object' && ('accessMix' in row || 'starts' in row || 'title' in row || 'countryId' in row);

/** The viewing state with its rows cut to what is kept; the same object when there is nothing to cut. */
export const trimViewingRowsAtRest = <T extends WorldStreamingViewingState | undefined | null>(viewing: T): T => {
    if (!viewing || typeof viewing !== 'object') return viewing;
    const countries = viewing.countries && typeof viewing.countries === 'object' ? viewing.countries : null;
    const platforms = viewing.platforms && typeof viewing.platforms === 'object' ? viewing.platforms : null;
    const cutCountries = countries && Object.values(countries).some(country => Array.isArray(country?.titlePerformance) && country.titlePerformance.some(isWholeRow));
    const cutTitles = platforms && Object.values(platforms).some(platform => Array.isArray(platform?.titlePerformance)
        && platform.titlePerformance.some(title => Array.isArray(title?.countryPerformance) && title.countryPerformance.length > 0));
    if (!cutCountries && !cutTitles) return viewing;
    return {
        ...viewing,
        ...(cutCountries ? {
            countries: Object.fromEntries(Object.entries(countries).map(([id, country]) => [id,
                Array.isArray(country?.titlePerformance) ? { ...country, titlePerformance: country.titlePerformance.map(row => isWholeRow(row) ? keptRow(row) : row) } : country])),
        } : {}),
        ...(cutTitles ? {
            platforms: Object.fromEntries(Object.entries(platforms).map(([id, platform]) => [id,
                Array.isArray(platform?.titlePerformance) ? { ...platform, titlePerformance: platform.titlePerformance.map(title => (
                    Array.isArray(title?.countryPerformance) && title.countryPerformance.length > 0 ? { ...title, countryPerformance: [] } : title)) } : platform])),
        } : {}),
    } as T;
};
