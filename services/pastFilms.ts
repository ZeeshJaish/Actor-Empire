import type { Genre, IndustryProductionCommitment, Player, ProjectType, StudioId, WorldState } from '../types';
import { dropRestedBookings, isProductionSettled, mentionedIds, mergeTalentIds, readCinemaRuns } from './finishedAtRest';
import { appendLines, oneByteLine, pagesOf, wholeLine } from './textPages';

/* Week-speed Phase 3b (26 Nov 2026): the rival studios' past films. Every film they ever released stayed a production record
   for ever (RELEASED was not a state that ends): 1,664 of them in a 40-year career, +120-180 a game year, 2 to 3.6 KB each,
   copied, walked and checked every week. Two years after its last week a film that is out, settled and mentioned by nothing
   of the player's own leaves world.industryProductions and is written up here, two lines of text:
   - films: what the game still reads of it: its ids, title, kind, genre, studio and the week it came out (the catalogue every
     service licenses from, historicalCatalogue.ts; the press's names; the titles a save must keep);
   - notes: its people, quality, result, money and calendar, which nothing reads today and which are kept
     (readPastFilmNotes).
   It runs four times a game year, in the week itself: a save protects the productions that are not over.
   The order in which the catalogue meets the titles is the registry's, by production id, so nothing that picks from it moves. */

export interface PastFilms { films: string[]; notes: string[] }
export interface PastFilm {
    productionId: string;
    projectId: string;
    title: string;
    projectType: ProjectType;
    genre: Genre;
    studioId: StudioId;
    releasedAtAbsoluteWeek: number;
}

export const PAST_FILM_AFTER_WEEKS = 104;
const SHELVED_EVERY_WEEKS = 13;
const FILMS_PER_PAGE = 400;
const NOTES_PER_PAGE = 100;
const PRODUCTION_PREFIX = 'studio_ai_production_';
const PROJECT_PREFIX = 'studio_ai_project_';

const suffix = (id: unknown, prefix: string): string | null => typeof id === 'string' && id.startsWith(prefix) && /^[a-z0-9]+$/.test(id.slice(prefix.length)) ? id.slice(prefix.length) : null;
const oneField = (value: unknown): value is string => typeof value === 'string' && value.length > 0 && !/[\t\n\r]/.test(value);

const filmLine = (production: IndustryProductionCommitment): string | null => {
    const productionId = suffix(production.id, PRODUCTION_PREFIX), projectId = suffix(production.canonicalProjectId, PROJECT_PREFIX);
    const releasedAt = production.studioAiExecution?.result?.releasedAtAbsoluteWeek ?? production.updatedAtAbsoluteWeek;
    if (!productionId || !projectId || !oneField(production.title) || !oneField(production.genre) || !oneField(production.producerStudioId)
        || (production.projectType !== 'MOVIE' && production.projectType !== 'SERIES') || !Number.isSafeInteger(releasedAt) || releasedAt < 0) return null;
    return `${productionId}\t${projectId}\t${production.projectType === 'SERIES' ? 'S' : 'M'}\t${production.genre}\t${production.producerStudioId}\t${releasedAt}\t${production.title}`;
};
const readFilmLine = (line: string): PastFilm => {
    const [productionId, projectId, kind, genre, studioId, releasedAt, title] = wholeLine(line).split('\t');
    return {
        productionId: PRODUCTION_PREFIX + productionId, projectId: PROJECT_PREFIX + projectId, title,
        projectType: kind === 'S' ? 'SERIES' : 'MOVIE', genre: genre as Genre, studioId: studioId as StudioId, releasedAtAbsoluteWeek: Number(releasedAt),
    };
};

/* a note is an array, in this order; what a film no longer needs to say how it was made (its steps, reviews and holds) is
   not in it */
const CALENDAR = ['preProductionWeeks', 'productionWeeks', 'postProductionWeeks', 'totalWeeks', 'focusWindowWeeks', 'elapsedWeeks', 'startedAbsoluteWeek'] as const;
const PEOPLE = ['leadActorId', 'leadActorName', 'directorId', 'directorName', 'writerId', 'writerName', 'packageScore', 'estimatedCostMillions'] as const;
const QUALITY = ['creativeQuality', 'executionQuality', 'commercialPotential', 'prestigePotential', 'downsideRisk'] as const;
const RESULT = ['theatricalGrossMillions', 'streamingValueMillions', 'studioReceiptsMillions', 'productionSpendMillions', 'marketingSpendMillions', 'netResultMillions', 'rating', 'outcome'] as const;
const values = (source: any, keys: readonly string[]): unknown[] | 0 => source ? keys.map(key => source[key] ?? null) : 0;
const named = (list: any, keys: readonly string[]): Record<string, unknown> | null => Array.isArray(list)
    ? Object.fromEntries(keys.flatMap((key, index) => list[index] === null || list[index] === undefined ? [] : [[key, list[index]]])) : null;

const noteLine = (production: IndustryProductionCommitment): string => {
    const execution = production.studioAiExecution!;
    return oneByteLine(JSON.stringify([
        production.id.slice(PRODUCTION_PREFIX.length), production.budgetMillions, production.paidMillions, production.createdAtAbsoluteWeek,
        production.writerSource, production.writerId, production.writerName, production.writerSkill,
        execution.selectedReleaseMode, execution.publicReleaseStrategy,
        values(production.productionCalendar, CALENDAR), values(execution.talent, PEOPLE), values(execution.finalQuality, QUALITY), values(execution.result, RESULT),
    ]));
};
export interface PastFilmNote {
    budgetMillions: number;
    paidMillions: number;
    createdAtAbsoluteWeek: number;
    writerSource: string;
    writerId: string | null;
    writerName: string;
    writerSkill: number;
    selectedReleaseMode: string | null;
    publicReleaseStrategy: string | null;
    productionCalendar: Record<string, unknown> | null;
    talent: Record<string, unknown> | null;
    finalQuality: Record<string, unknown> | null;
    result: Record<string, unknown> | null;
}
/** The record of each past film besides what the game still reads (by production id), as it was when it was written up. */
export const readPastFilmNotes = (past: unknown): Map<string, PastFilmNote> => new Map(pagesOf((past as PastFilms | undefined)?.notes)
    .flatMap(page => page.split('\n'))
    .map(line => {
        const [id, budgetMillions, paidMillions, createdAtAbsoluteWeek, writerSource, writerId, writerName, writerSkill, selectedReleaseMode, publicReleaseStrategy, calendar, people, quality, result] = JSON.parse(wholeLine(line));
        return [PRODUCTION_PREFIX + id, {
            budgetMillions, paidMillions, createdAtAbsoluteWeek, writerSource, writerId, writerName, writerSkill, selectedReleaseMode, publicReleaseStrategy,
            productionCalendar: named(calendar, CALENDAR), talent: named(people, PEOPLE), finalQuality: named(quality, QUALITY), result: named(result, RESULT),
        }] as const;
    }));

/* The pages are read once and kept for the career (and for one more: a page comparison, a test): they change four times a
   game year, and the text itself says whether it is the same. Nobody changes a row. */
interface ReadFilms { pages: string[]; rows: PastFilm[]; names: Map<string, string>; productionIds: Set<string>; byStudio: Map<string, string[]> }
const recent: ReadFilms[] = [];
const readFilms = (past: unknown): ReadFilms => {
    const pages = pagesOf((past as PastFilms | undefined)?.films);
    const known = recent.findIndex(entry => entry.pages.length === pages.length && entry.pages.every((page, index) => page === pages[index]));
    if (known >= 0) return recent[known];
    const rows = pages.flatMap(page => page.split('\n')).map(readFilmLine)
        .sort((left, right) => left.productionId < right.productionId ? -1 : left.productionId > right.productionId ? 1 : 0);
    const names = new Map<string, string>();
    const byStudio = new Map<string, string[]>();
    for (const row of rows) {
        names.set(row.productionId, row.title);
        names.set(row.projectId, row.title);
        const made = byStudio.get(row.studioId);
        if (made) made.push(row.productionId); else byStudio.set(row.studioId, [row.productionId]);
    }
    const entry = { pages, rows, names, productionIds: new Set(rows.map(row => row.productionId)), byStudio };
    recent.unshift(entry);
    recent.length = Math.min(recent.length, 2);
    return entry;
};
/** Every past film, in the registry's order (by production id). */
export const readPastFilms = (past: unknown): readonly PastFilm[] => past ? readFilms(past).rows : [];
/** Production and project ids of the past films, with their titles. */
export const readPastFilmNames = (past: unknown): ReadonlyMap<string, string> => past ? readFilms(past).names : new Map();
/** The production ids of a studio's past films, in order. A released film has always counted in what a studio has made or is
 *  making (the rivals' reviews, the venture rules), so it still does. */
export const readStudioPastFilmIds = (past: unknown, studioId: string): readonly string[] => (past ? readFilms(past).byStudio.get(studioId) : undefined) || [];
export const readPastFilmsByStudio = (past: unknown): ReadonlyMap<string, readonly string[]> => past ? readFilms(past).byStudio : new Map();
export const isPastFilmProduction = (past: unknown, productionId: string): boolean => Boolean(past) && readFilms(past).productionIds.has(productionId);

/** The shelf in a save read from outside: anything that is not its two lists of pages is dropped. */
export const normalizePastFilms = (value: unknown): PastFilms | undefined => {
    const films = pagesOf((value as PastFilms | undefined)?.films), notes = pagesOf((value as PastFilms | undefined)?.notes);
    return films.length ? { films, notes } : undefined;
};

/** An heir's clock starts earlier: the weeks of the films (when each came out, and in its note when it was begun and shot)
 *  move back with the world's, as a production record's would (legacyWorldClock.ts). */
export const rebasePastFilms = (value: unknown, offsetWeeks: number): PastFilms | undefined => {
    const past = normalizePastFilms(value);
    if (!past || offsetWeeks <= 0) return past;
    const back = (week: unknown): unknown => typeof week === 'number' && Number.isFinite(week) ? Math.max(0, week - offsetWeeks) : week;
    return {
        films: past.films.map(page => page.split('\n').map(line => {
            const fields = line.split('\t');
            fields[5] = String(Math.max(0, Number(fields[5]) - offsetWeeks));
            return fields.join('\t');
        }).join('\n')),
        notes: past.notes.map(page => page.split('\n').map(line => {
            const note = JSON.parse(wholeLine(line));
            note[3] = back(note[3]);
            if (Array.isArray(note[10])) note[10] = note[10].map((item: unknown, index: number) => CALENDAR[index] === 'startedAbsoluteWeek' ? back(item) : item);
            return oneByteLine(JSON.stringify(note));
        }).join('\n')),
    };
};

/** A production's two lines (null when it is not one the shelf can hold exactly). */
export const writePastFilm = (production: IndustryProductionCommitment): { film: string; note: string } | null => {
    const film = filmLine(production);
    return film === null ? null : { film: oneByteLine(film), note: noteLine(production) };
};

const canBePast = (production: IndustryProductionCommitment, absoluteWeek: number, runs: ReturnType<typeof readCinemaRuns>): boolean => (
    isProductionSettled(production, absoluteWeek, runs, PAST_FILM_AFTER_WEEKS)
    && !production.universeId && !production.commissioningPlatformId && !production.platformContentPlanId && !production.aiExecution && filmLine(production) !== null
);

/** The world with the films that became past written up; the same world when there are none (or it is not the week for it). */
export const shelvePastFilms = (player: Player, world: WorldState, absoluteWeek: number, everyWeeks = SHELVED_EVERY_WEEKS): WorldState => {
    if (absoluteWeek % everyWeeks !== 0) return world;
    const productions = world.industryProductions || {};
    const runs = readCinemaRuns(world);
    const ready = Object.values(productions).filter(production => canBePast(production, absoluteWeek, runs));
    if (!ready.length) return world;
    const wanted = new Set(ready.flatMap(production => [production.id, production.canonicalProjectId]));
    const mentioned = new Set<string>();
    const seen = new Set<object>();
    for (const [key, item] of Object.entries(player)) if (key !== 'world') mentionedIds(item, wanted, mentioned, seen);
    const past = ready.filter(production => !mentioned.has(production.id) && !mentioned.has(production.canonicalProjectId) && !isPastFilmProduction(world.pastFilms, production.id));
    if (!past.length) return world;
    const gone = new Set<string>(past.map(production => production.id));
    const bookings = dropRestedBookings(world.talentBookings || [], new Set(past.flatMap(production => production.talentBookingIds || [])));
    const pastBookedTalentIds = mergeTalentIds(world.pastBookedTalentIds, bookings.talentIds);
    const shelf = normalizePastFilms(world.pastFilms) || { films: [], notes: [] };
    const lines = past.map(production => writePastFilm(production)!);
    return {
        ...world,
        industryProductions: Object.fromEntries(Object.entries(productions).filter(([id]) => !gone.has(id))),
        ...(world.talentBookings ? { talentBookings: bookings.kept } : {}),
        ...(pastBookedTalentIds.length ? { pastBookedTalentIds } : {}),
        pastFilms: {
            films: appendLines(shelf.films, lines.map(line => line.film), FILMS_PER_PAGE),
            notes: appendLines(shelf.notes, lines.map(line => line.note), NOTES_PER_PAGE),
        },
    };
};
