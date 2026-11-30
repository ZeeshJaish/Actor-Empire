/* ------------------------------------------------------------------------------------------------------------------ *
 * 22 Nov 2026 (NPC names): brings a career up to the phone book (services/nameBook.ts).
 *
 * The career keeps copies of people's names in many places (cast lists, slates, deals, awards, the music charts...).
 * This walk changes the copies of the people whose book name differs from what the career shows (flags.appliedNames),
 * and marks the career with the book's stamp (flags.nameBookStamp). It is the 8 Nov satire walk's way of working
 * (services/builtinNameMigration.ts), extended to the parts that walk did not reach:
 * - a copy is changed only next to the person's id, and only when it holds one of that person's names (a custom
 *   name or another person's name is never touched);
 * - a name written with no id (older award winners, the frozen award ballot, music moments) changes by name, unless
 *   that name also belongs to someone else in the career (then it is left, and counted);
 * - money and signed records are never touched (the satire walk's exclusions: cinema snapshots, finance, ledgers,
 *   receipts, settlements, agreements, journals, transactions, licences, payments), nor any free text (news, logs,
 *   mail and post text keep the name they were written with, like an old newspaper);
 * - copy on write: a part with nothing to change stays the same object; any error leaves the career as it was;
 * - the empty book on a career that was never renamed changes nothing at all.
 * ------------------------------------------------------------------------------------------------------------------ */
import type { Player } from '../types';
import { renamedHandle } from './fictionalNames';
import {
    adoptNameBookIfMissing,
    bookHandleFor,
    cleanNameBookNames,
    getNameBook,
    getNameBookOwnerOf,
    getNameBookPeople,
    isNameBookMissing,
    tidyBookName,
    type NameBookData,
    type NameBookPerson,
} from './nameBook';

interface Rename { person: NameBookPerson; from: string; to: string; earlier: Set<string>; earlierList: string[]; earlierHandles: Set<string>; toHandle?: string }
export interface NameBookWalkReport {
    player: Player;
    /** true when the career object changed (names, or only the stamp) */
    changed: boolean;
    /** people whose name changed */
    people: number;
    /** copies changed */
    copies: number;
    /** names written without an id that were left because the name also belongs to someone else in the career */
    skippedShared: number;
    error?: string;
}

const EXCLUDED_FIELDS = new Set(['cinema', 'cinemaMarket', 'cinemaRecognition', 'cinemaCastRecognition', 'modHistory', 'installedMods', 'externalFunding', 'finance']);
const EXCLUDED_PATTERN = /ledger|receipt|settlement|agreement|journal|transaction|licen[cs]e|payment/i;
/** Free text and history never change (old news keeps its names). */
const TEXT_FIELDS = new Set(['news', 'logs', 'headline', 'subtext', 'text', 'message', 'content', 'description', 'summary', 'detail', 'caption', 'bio', 'commentList', 'comments', 'history', 'notes', 'body', 'subject', 'title']);
/** <role>Name fields that sit next to <role>Id or <role>NpcId (as in the satire walk), plus the award and music ones. */
const ROLES = ['actor', 'leadActor', 'supportingActor', 'director', 'writer', 'producer', 'owner', 'investor', 'author', 'npc', 'sender', 'creator',
    'talent', 'composer', 'cinematographer', 'nominee', 'winner', 'artist', 'previousOwner', 'newOwner', 'subject', 'star', 'host', 'person'];
/** Person-name fields that may be written with no id: changed by name when that name is not shared. */
const NAME_ONLY_FIELDS = new Set(['winnerName', 'nomineeName', 'directorName', 'leadActorName', 'actorName', 'writerName', 'composerName', 'talentName',
    'artistName', 'ownerName', 'previousOwnerName', 'newOwnerName', 'supportingActorName', 'cinematographerName']);
const NAME_ONLY_LISTS = new Set(['artistNames', 'castNames', 'nomineeNames', 'winnerNames']);
const PERSON_ID_FIELDS = ['npcId', 'actorId', 'sourceNpcId', 'personId', 'talentId', 'id'] as const;
/** Text fields of live things that can carry a person's name (an offer's mail, a project's line, a pitch). Never a
 *  title or a label: titles are matched by text elsewhere (released famous films, title reservations). */
const LIVE_TEXT_FIELDS = ['sender', 'subject', 'text', 'message', 'description', 'summary', 'detail', 'headline', 'subtext', 'logline',
    'pitch', 'premise', 'synopsis', 'tagline', 'note', 'notes', 'caption'];
const WORD = /[\p{L}\p{N}]+/u;
const WORDS = /[\p{L}\p{N}]+/gu;
const WORD_CHAR = /[\p{L}\p{N}]/u;

const asText = (value: unknown): string | null => (typeof value === 'string' ? value : null);

/** The career's applied names, checked (a broken entry is dropped: that person then counts as showing the game's name). */
const appliedNamesOf = (player: Player): Record<string, string> => cleanNameBookNames((player.flags as Record<string, unknown> | undefined)?.appliedNames);
const stampOf = (player: Player): string => String((player.flags as Record<string, unknown> | undefined)?.nameBookStamp ?? '');

/** True when there is nothing to do: no renamed person in the book and none in the career. (While the book renames
 *  anyone, a career that opens is always walked: a copy an older build of the game wrote with the game's name, after
 *  this career was last brought up to the book, is found and fixed too. It costs nothing to players who rename no one.) */
export const careerMatchesNameBook = (player: Player, book: NameBookData = getNameBook()): boolean =>
    !Object.keys(book.names).length && !Object.keys(appliedNamesOf(player)).length && !stampOf(player);

const planRenames = (player: Player, book: NameBookData) => {
    const applied = appliedNamesOf(player);
    const byId = new Map<string, Rename>();
    const ids = new Set([...Object.keys(applied), ...Object.keys(book.names), ...Object.keys(book.formerNames)]);
    for (const id of ids) {
        const person = getNameBookOwnerOf(id);
        if (!person || person.id !== id) continue;
        const from = applied[id] || person.defaultName;
        const to = book.names[id] || person.defaultName;
        const earlierList = [...new Set([from, person.defaultName, person.canonical, ...(book.formerNames[id] || [])])].filter(name => name && name !== to);
        if (!earlierList.length) continue;
        const toHandle = bookHandleFor(person, to);
        const earlierHandles = new Set(earlierList.map(name => bookHandleFor(person, name)).filter((handle): handle is string => Boolean(handle) && handle !== toHandle));
        const rename: Rename = { person, from, to, earlier: new Set(earlierList), earlierList, earlierHandles, ...(toHandle ? { toHandle } : {}) };
        byId.set(id, rename);
        for (const twin of person.twinIds) byId.set(twin, rename);
    }
    const byArtistId = new Map<string, Rename>();
    for (const rename of new Set(byId.values())) if (rename.person.artistId) byArtistId.set(rename.person.artistId, rename);
    return { byId, byArtistId };
};

/** Names that belong to someone in the career who is not one of the people being renamed (a name written with no id
 *  is then not changed: it could be them). */
const sharedNamesOf = (player: Player, renames: Map<string, Rename>): Set<string> => {
    const shared = new Set<string>();
    const note = (id: unknown, name: unknown) => {
        if (typeof name !== 'string' || !name) return;
        if (typeof id === 'string' && (renames.has(id) || getNameBookOwnerOf(id))) return;
        shared.add(name);
    };
    note('player', player.name);
    for (const relationship of player.relationships || []) note((relationship as { npcId?: unknown }).npcId, relationship?.name);
    const extra = Array.isArray(player.flags?.extraNPCs) ? player.flags.extraNPCs as Array<{ id?: unknown; name?: unknown }> : [];
    for (const npc of extra) note(npc?.id, npc?.name);
    /* another book person who shows the same name (two pack actors can share a satire name) */
    const applied = appliedNamesOf(player);
    for (const person of getNameBookPeople()) {
        if (renames.has(person.id)) continue;
        shared.add(applied[person.id] || person.defaultName);
    }
    return shared;
};

/** The handle a copy should show: the game's handle for an earlier name becomes the handle for the new name exactly
 *  (a reset brings back the game's own handle, underscores and all); any other automatic handle is cut again from the
 *  new name; a custom handle stays. */
const nextHandle = (rename: Rename, current: string): string => {
    if (rename.toHandle && rename.earlierHandles.has(current)) return rename.toHandle;
    return renamedHandle(rename.earlierList, rename.to, current);
};

const buildVisitor = (renames: Map<string, Rename>, byArtistId: Map<string, Rename>, shared: Set<string>, counts: { copies: number; skippedShared: number }) => {
    /* names written with no id: the old name to the new one, unless two people being renamed had it, or it is shared */
    const byOldName = new Map<string, string | null>();
    for (const rename of new Set(renames.values())) {
        for (const old of rename.earlierList) {
            if (!old || old === rename.to) continue;
            const seen = byOldName.get(old);
            byOldName.set(old, seen === undefined ? rename.to : seen === rename.to ? seen : null);
        }
    }
    const renameByName = (value: string): string | null => {
        const to = byOldName.get(value);
        if (!to) return null;
        if (shared.has(value)) { counts.skippedShared += 1; return null; }
        return to;
    };
    const personRename = (id: unknown): Rename | undefined => (typeof id === 'string' ? renames.get(id) : undefined);
    /* names inside the text of live things: found by their first word (a linear pass, however many people are renamed) */
    const byFirstWord = new Map<string, Array<[string, string]>>();
    for (const [old, to] of byOldName) {
        if (!to || shared.has(old) || (old.length < 5 && !/\s/.test(old))) continue;
        const first = old.match(WORD)?.[0];
        if (!first) continue;
        const list = byFirstWord.get(first) || [];
        list.push([old, to]);
        byFirstWord.set(first, list);
    }
    for (const list of byFirstWord.values()) list.sort((a, b) => b[0].length - a[0].length);
    const renameInText = (text: string): string => {
        if (!byFirstWord.size || text.length < 4) return text;
        let out = '';
        let last = 0;
        WORDS.lastIndex = 0;
        for (let match = WORDS.exec(text); match; match = WORDS.exec(text)) {
            const candidates = byFirstWord.get(match[0]);
            if (!candidates) continue;
            const start = match.index;
            const hit = candidates.find(([old]) => text.startsWith(old, start) && !WORD_CHAR.test(text.charAt(start + old.length)));
            if (!hit) continue;
            out += text.slice(last, start) + hit[1];
            last = start + hit[0].length;
            WORDS.lastIndex = last;
        }
        return last ? out + text.slice(last) : text;
    };

    const visit = (value: any, scopePersonId?: string, liveText = false): any => {
        if (!value || typeof value !== 'object') return value;
        if (Array.isArray(value)) {
            let next: any[] | null = null;
            for (let index = 0; index < value.length; index++) {
                const row = value[index];
                const changed = row && typeof row === 'object' ? visit(row, scopePersonId, liveText) : row;
                if (changed !== row) { next ||= value.slice(); next[index] = changed; }
            }
            return next || value;
        }
        let next: any = value;
        const put = (field: string, replacement: unknown) => {
            if (replacement === value[field]) return;
            if (next === value) next = { ...value };
            next[field] = replacement;
            counts.copies += 1;
        };
        /* the person object itself: { id/npcId/actorId/..., name, handle } */
        let self: Rename | undefined;
        for (const field of PERSON_ID_FIELDS) { self = personRename(value[field]); if (self) break; }
        self ||= personRename(scopePersonId);
        if (self) {
            const name = asText(value.name);
            if (name !== null && self.earlier.has(name)) put('name', self.to);
            const handle = asText(value.handle);
            if (handle) put('handle', nextHandle(self, handle));
        }
        /* <role>Name next to <role>Id / <role>NpcId (and the award winners' personId) */
        for (const role of ROLES) {
            const field = `${role}Name`;
            const current = asText(value[field]);
            if (current === null) continue;
            const idValue = value[`${role}Id`] ?? value[`${role}NpcId`] ?? (role === 'winner' || role === 'nominee' ? value.personId ?? value.nomineeId : undefined)
                ?? (role === 'actor' || role === 'npc' || role === 'talent' ? (value.npcId ?? value.actorId ?? value.talentId) : undefined);
            const rename = role === 'artist' ? (typeof idValue === 'string' ? byArtistId.get(idValue) || renames.get(idValue) : undefined) : personRename(idValue);
            if (rename) {
                if (rename.earlier.has(current)) put(field, rename.to);
                const handleField = `${role}Handle`;
                const handle = asText(value[handleField]);
                if (handle) put(handleField, nextHandle(rename, handle));
            } else if (idValue === undefined || idValue === null || idValue === '') {
                if (NAME_ONLY_FIELDS.has(field)) { const to = renameByName(current); if (to) put(field, to); }
            }
        }
        /* a script's author next to its writer's id */
        if (typeof value.author === 'string' && value.writerId) {
            const rename = personRename(value.writerId);
            if (rename && rename.earlier.has(value.author)) put('author', rename.to);
        }
        /* lists of names written with no ids (music moments and rivalries, outside casts) */
        for (const field of NAME_ONLY_LISTS) {
            const list = value[field];
            if (!Array.isArray(list)) continue;
            const ids = value[field.replace(/Names$/, 'Ids')];
            let changedList: any[] | null = null;
            list.forEach((entry: unknown, index: number) => {
                if (typeof entry !== 'string') return;
                const id = Array.isArray(ids) ? ids[index] : undefined;
                const byIdRename = id !== undefined ? (field === 'artistNames' ? byArtistId.get(id) || renames.get(id) : renames.get(id)) : undefined;
                const to = byIdRename ? (byIdRename.earlier.has(entry) ? byIdRename.to : null) : (id === undefined ? renameByName(entry) : null);
                if (to && to !== entry) { changedList ||= list.slice(); changedList[index] = to; }
            });
            if (changedList) put(field, changedList);
        }
        if (liveText) {
            for (const field of LIVE_TEXT_FIELDS) {
                const text = value[field];
                if (typeof text === 'string') put(field, renameInText(text));
            }
        }
        for (const [field, child] of Object.entries(value)) {
            if (!child || typeof child !== 'object') continue;
            if (EXCLUDED_FIELDS.has(field) || EXCLUDED_PATTERN.test(field) || TEXT_FIELDS.has(field)) continue;
            const childScope = getNameBookOwnerOf(field) ? field : undefined;
            const changed = visit(child, childScope, liveText);
            if (changed !== child) {
                if (next === value) next = { ...value };
                next[field] = changed;
            }
        }
        return next;
    };
    return visit;
};

type Root = { path: readonly string[]; each?: 'businessStudioState'; text?: boolean };
/** Live things (offers, mail, deals, projects in the works, the next ceremony): the names in their text follow the
 *  rename too, so one card never shows two names for one person. Elsewhere only the name fields change, and text is
 *  history (news, logs, posts, past seasons keep the name they were written with). */
const LIVE_TEXT_ROOTS = new Set(['commitments', 'activeReleases', 'weeklyOpportunities', 'outsideProductions', 'applications', 'talentNegotiations',
    'inbox', 'studio', 'pendingEvent', 'pendingEvents', 'scheduledEvents', 'activeUniverseContract', 'ownedStreamingPlatform', 'businesses',
    'world.upcomingRivals', 'world.streamingOpportunityMarket']);
/** The parts of a career that hold live copies of people's names (the satire walk's, and the ones it missed). */
const ROOTS: readonly Root[] = [
    ...['relationships', 'commitments', 'activeReleases', 'pastProjects', 'weeklyOpportunities', 'outsideProductions', 'applications',
        'talentNegotiations', 'inbox', 'studio', 'instagram', 'youtube', 'x', 'awards', 'pendingEvent', 'pendingEvents', 'scheduledEvents',
        'activeUniverseContract', 'ownedStreamingPlatform'].map(field => ({ path: [field], text: LIVE_TEXT_ROOTS.has(field) })),
    { path: ['businesses'], each: 'businessStudioState', text: true },
    ...['extraNPCs', 'dynastyCareerArchives', 'dynastyCareer'].map(field => ({ path: ['flags', field] })),
    ...['projects', 'upcomingRivals', 'talentCareer', 'industryProductions', 'awardHistory', 'universes', 'musicIndustry', 'streamingOpportunityMarket',
        'studios', 'npcVentures', 'talentBookings'].map(field => ({ path: ['world', field], text: LIVE_TEXT_ROOTS.has(`world.${field}`) })),
];

const readPath = (root: any, path: readonly string[]) => path.reduce((value, key) => (value && typeof value === 'object' ? value[key] : undefined), root);

/** Works out one part (pure). */
const walkRoot = (player: Player, root: Root, visit: (value: any, scopePersonId?: string, liveText?: boolean) => any): unknown => {
    const value = readPath(player, root.path);
    if (!value || typeof value !== 'object') return value;
    if (root.each === 'businessStudioState') {
        if (!Array.isArray(value)) return value;
        let next: any[] | null = null;
        value.forEach((business: any, index: number) => {
            if (!business?.studioState) return;
            const studioState = visit(business.studioState, undefined, Boolean(root.text));
            if (studioState !== business.studioState) { next ||= value.slice(); next[index] = { ...business, studioState }; }
        });
        return next || value;
    }
    return visit(value, undefined, Boolean(root.text));
};

const assemble = (player: Player, results: Array<{ root: Root; value: unknown }>, flags: Record<string, unknown>): Player => {
    const next: any = { ...player, flags };
    let world: any = null;
    for (const { root, value } of results) {
        if (value === readPath(player, root.path)) continue;
        if (root.path[0] === 'flags') { next.flags = { ...next.flags, [root.path[1]]: value }; continue; }
        if (root.path[0] === 'world') { world ||= { ...player.world }; world[root.path[1]] = value; continue; }
        next[root.path[0]] = value;
    }
    if (world) next.world = world;
    return next as Player;
};

const flagsFor = (player: Player, book: NameBookData, base: Record<string, unknown> = (player.flags || {}) as Record<string, unknown>): Record<string, unknown> => {
    const { appliedNames: _applied, nameBookStamp: _stamp, ...rest } = base;
    return Object.keys(book.names).length ? { ...rest, appliedNames: { ...book.names }, nameBookStamp: book.stamp } : rest;
};
const sameFlags = (player: Player, flags: Record<string, unknown>): boolean => {
    const before = (player.flags || {}) as Record<string, unknown>;
    return stampOf(player) === String(flags.nameBookStamp ?? '') && ('appliedNames' in before) === ('appliedNames' in flags)
        && JSON.stringify(before.appliedNames ?? null) === JSON.stringify(flags.appliedNames ?? null);
};

const prepare = (player: Player, book: NameBookData) => {
    const { byId, byArtistId } = planRenames(player, book);
    const counts = { copies: 0, skippedShared: 0 };
    const visit = buildVisitor(byId, byArtistId, sharedNamesOf(player, byId), counts);
    return { byId, counts, visit, people: new Set(byId.values()).size };
};

/** Brings a career up to the book in one go (a career that opens). Never throws: on any error the career stays as it was. */
export const applyNameBookToSave = (player: Player, book: NameBookData = getNameBook()): NameBookWalkReport => {
    const unchanged = (error?: string): NameBookWalkReport => ({ player, changed: false, people: 0, copies: 0, skippedShared: 0, ...(error ? { error } : {}) });
    try {
        if (!player || typeof player !== 'object' || careerMatchesNameBook(player, book)) return unchanged();
        const { counts, visit, people } = prepare(player, book);
        const results = ROOTS.map(root => ({ root, value: walkRoot(player, root, visit) }));
        const flags = flagsFor(player, book);
        if (!counts.copies && sameFlags(player, flags)) return { ...unchanged(), skippedShared: counts.skippedShared };
        const next = assemble(player, results, flags);
        return { player: next, changed: true, people, copies: counts.copies, skippedShared: counts.skippedShared };
    } catch (error) {
        return unchanged(error instanceof Error ? `${error.name}: ${error.message}` : String(error));
    }
};

/** The same walk in short slices with a pause between them, so the screen never freezes (the Names page uses it when it
 *  closes). `onProgress` gets 0..1. Resolves with the finished career, or the career unchanged on an error. */
export const applyNameBookToSaveInSlices = async (
    player: Player,
    book: NameBookData = getNameBook(),
    onProgress?: (share: number) => void,
    pause: () => Promise<void> = () => new Promise(resolve => setTimeout(resolve, 0)),
): Promise<NameBookWalkReport> => {
    const unchanged = (error?: string): NameBookWalkReport => ({ player, changed: false, people: 0, copies: 0, skippedShared: 0, ...(error ? { error } : {}) });
    try {
        if (!player || typeof player !== 'object' || careerMatchesNameBook(player, book)) return unchanged();
        const { counts, visit, people } = prepare(player, book);
        const results: Array<{ root: Root; value: unknown }> = [];
        for (let index = 0; index < ROOTS.length; index++) {
            results.push({ root: ROOTS[index], value: walkRoot(player, ROOTS[index], visit) });
            onProgress?.((index + 1) / ROOTS.length);
            await pause();
        }
        const flags = flagsFor(player, book);
        if (!counts.copies && sameFlags(player, flags)) return { ...unchanged(), skippedShared: counts.skippedShared };
        const next = assemble(player, results, flags);
        return { player: next, changed: true, people, copies: counts.copies, skippedShared: counts.skippedShared };
    } catch (error) {
        return unchanged(error instanceof Error ? `${error.name}: ${error.message}` : String(error));
    }
};

/** When a career opens: a phone with no book takes the career's names (a cleared phone, a moved save), then the career
 *  is brought up to the book. */
export const bringCareerToNameBook = (player: Player): NameBookWalkReport => {
    try {
        if (isNameBookMissing()) {
            const flags = (player?.flags || {}) as Record<string, unknown>;
            adoptNameBookIfMissing(flags.appliedNames);
        }
    } catch { /* the book is never in the way of a career opening */ }
    return applyNameBookToSave(player);
};

/** For tests: the name a career shows for a person id (its applied name, else the game's). */
export const careerShownName = (player: Player, person: NameBookPerson): string => appliedNamesOf(player)[person.id] || person.defaultName;
export { tidyBookName };
