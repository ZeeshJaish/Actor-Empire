/* ------------------------------------------------------------------------------------------------------------------ *
 * 22 Nov 2026 (NPC names, Zeesh): the phone book.
 *
 * The player can rename the built-in people (actors, the global pack actors, directors, writers, composers,
 * cinematographers, VFX supervisors and musicians). One book for the whole phone, outside the saves: a rename shows in
 * every career on the phone, and "Reset" or "Reset all" brings the game's own names back.
 *
 * - Ids are the people; a name is only a label. The book is { id: name }.
 * - The book lives in localStorage (a few KB). Each career also keeps the names it shows (flags.appliedNames) and the
 *   book's stamp it was brought up to (flags.nameBookStamp); services/nameBookWalk.ts brings a career up to the book.
 * - A face, a stat or a seed never comes from a shown name: faces keep their original seed (npcLogic, crewMarket,
 *   musicIndustry), and canonicalPersonName leads a book name back to the real name (fictionalNames).
 * - Bad book data never breaks anything: an unknown id or a bad name is skipped, and the game's own name shows.
 * - Typed names stay on the phone (never sent to analytics; they travel only inside a save the player sends or moves).
 * - With an empty book everything in the game is exactly as before (the 52-week gate checks it).
 * ------------------------------------------------------------------------------------------------------------------ */
import type { Gender } from '../types';
import { BUILTIN_PERSON_IDENTITIES } from './fictionalNameCatalog';
import {
    canonicalPersonName,
    fictionalPersonName,
    renamedHandle,
    satirePersonName,
    setActiveNameBook,
    type ActiveNameBookPerson,
} from './fictionalNames';
import { GLOBAL_ACTOR_PACKS, NPC_DATABASE, getBuiltinOriginalNpcName, getGlobalActorPackPeopleRows } from './npcLogic';
import { MUSIC_ARTISTS, musicArtistOriginalName } from './musicIndustry';
import { getGenderedAvatar } from './npcAvatar';
import { PROJECT_INVESTORS } from './projectInvestors';

export type NameBookGroup = 'ACTOR' | 'DIRECTOR' | 'WRITER' | 'CREW' | 'MUSICIAN';
export const NAME_BOOK_GROUPS: readonly NameBookGroup[] = ['ACTOR', 'DIRECTOR', 'WRITER', 'CREW', 'MUSICIAN'];

export interface NameBookPerson {
    id: string;
    group: NameBookGroup;
    /** the name the game gives without the book */
    defaultName: string;
    /** the real name the person is built from (also the face seed for celebrities) */
    canonical: string;
    gender: Gender;
    /** what they do, for the list (Actor, Director, Composer, ...) */
    role: 'ACTOR' | 'DIRECTOR' | 'WRITER' | 'COMPOSER' | 'CINEMATOGRAPHER' | 'VFX_SUPERVISOR' | 'MUSIC_ARTIST';
    /** a global pack actor's country */
    country?: string;
    /** a musician's artist id (saves refer to musicians by it) */
    artistId?: string;
    /** other ids of the same real person: they follow this person's book name */
    twinIds: readonly string[];
    /** the face seed when the person is not on the game's built-in list (pack actors) */
    faceSeed: string;
    /** the handle the game gives the person (when they have one) */
    originalHandle?: string;
}

export interface NameBookData {
    version: 1;
    /** changes whenever a name changes ('' when no name is changed) */
    stamp: string;
    names: Record<string, string>;
    /** names the book gave before, newest last (so old copies still lead back to the person) */
    formerNames: Record<string, string[]>;
}

export const NAME_BOOK_STORAGE_KEY = 'actorEmpire.nameBook.v1';
export const NAME_BOOK_NAME_MAX = 40;
const FORMER_NAMES_KEPT = 6;

/* ---------------------------------------------------------------- who is in the book */

const MUSIC_NPC_PREFIX = 'music_npc_';
const CREW_ROLES = new Set(['COMPOSER', 'CINEMATOGRAPHER', 'VFX_SUPERVISOR']);
let catalog: { people: NameBookPerson[]; byId: Map<string, NameBookPerson>; byArtistId: Map<string, NameBookPerson>; byTwinId: Map<string, NameBookPerson> } | null = null;

const npcGroup = (id: string, occupation: string): NameBookGroup | null => {
    if (id.startsWith('celeb_act_') && occupation === 'ACTOR') return 'ACTOR';
    if (id.startsWith('celeb_dir_') && occupation === 'DIRECTOR') return 'DIRECTOR';
    if (id.startsWith('writer_npc_') && occupation === 'WRITER') return 'WRITER';
    if (/^crew_(dp|comp|vfx)_/.test(id) && CREW_ROLES.has(occupation)) return 'CREW';
    if (id.startsWith(MUSIC_NPC_PREFIX) && occupation === 'MUSIC_ARTIST') return 'MUSICIAN';
    return null;
};

/** Everyone the player can rename, built once (no person is made and no face is drawn to list them). */
export const getNameBookPeople = (): readonly NameBookPerson[] => buildCatalog().people;
export const getNameBookPerson = (id: unknown): NameBookPerson | undefined => (typeof id === 'string' ? buildCatalog().byId.get(id) : undefined);
/** The book person a save field names by a musician's artist id. */
export const getNameBookPersonByArtistId = (artistId: unknown): NameBookPerson | undefined => (typeof artistId === 'string' ? buildCatalog().byArtistId.get(artistId) : undefined);

const buildCatalog = () => {
    if (catalog) return catalog;
    const people: NameBookPerson[] = [];
    const artistById = new Map(MUSIC_ARTISTS.map(artist => [artist.id, artist]));
    for (const npc of NPC_DATABASE) {
        const group = npcGroup(npc.id, String(npc.occupation));
        if (!group) continue;
        const original = getBuiltinOriginalNpcName(npc.id);
        const artistId = group === 'MUSICIAN' ? npc.id.slice(MUSIC_NPC_PREFIX.length) : undefined;
        const artist = artistId ? artistById.get(artistId) : undefined;
        if (group === 'MUSICIAN' && !artist) continue;
        const defaultName = artist ? musicArtistOriginalName(artist) : (original?.name || npc.name);
        people.push({
            id: npc.id, group, defaultName, canonical: canonicalPersonName(defaultName), gender: npc.gender,
            role: group === 'CREW' ? npc.occupation as NameBookPerson['role'] : group === 'MUSICIAN' ? 'MUSIC_ARTIST' : group,
            ...(artistId ? { artistId } : {}), twinIds: [], faceSeed: defaultName,
            ...(typeof original?.handle === 'string' && original.handle ? { originalHandle: original.handle } : {}),
        });
    }
    for (const pack of GLOBAL_ACTOR_PACKS) {
        for (const row of getGlobalActorPackPeopleRows(pack.id)) {
            people.push({
                id: row.id, group: 'ACTOR', defaultName: row.name, canonical: row.realName, gender: row.gender, role: 'ACTOR',
                country: row.country, twinIds: [], faceSeed: row.realName, ...(row.handle ? { originalHandle: row.handle } : {}),
            });
        }
    }
    /* An actor or director who is also a built-in investor owner is one real person (the same face): the owner follows
       the person's book name. */
    const byCanonical = new Map(people.filter(person => person.id.startsWith('celeb_')).map(person => [person.canonical.toLowerCase(), person]));
    for (const [id, real] of Object.entries(BUILTIN_PERSON_IDENTITIES)) {
        if (!id.startsWith('investor_owner_')) continue;
        const person = byCanonical.get(String(real).toLowerCase());
        if (person) person.twinIds = [...person.twinIds, id];
    }
    const byId = new Map<string, NameBookPerson>();
    for (const person of people) if (!byId.has(person.id)) byId.set(person.id, person);
    const unique = [...byId.values()];
    const byArtistId = new Map(unique.filter(person => person.artistId).map(person => [person.artistId!, person]));
    const byTwinId = new Map(unique.flatMap(person => person.twinIds.map(twin => [twin, person] as const)));
    catalog = { people: unique, byId, byArtistId, byTwinId };
    return catalog;
};

/** The book person an id belongs to, a twin id included. */
export const getNameBookOwnerOf = (id: unknown): NameBookPerson | undefined => {
    if (typeof id !== 'string') return undefined;
    return buildCatalog().byId.get(id) || buildCatalog().byTwinId.get(id);
};

/** A person's face for the Names page: the built-in face, or the pack actor's seeded face. */
let npcById: Map<string, (typeof NPC_DATABASE)[number]> | null = null;
export const getNameBookPersonFace = (person: NameBookPerson): string => {
    npcById ||= new Map(NPC_DATABASE.map(entry => [entry.id, entry]));
    const npc = npcById.get(person.id);
    if (npc?.avatar) return npc.avatar;
    return getGenderedAvatar(person.gender, person.faceSeed);
};

/** The handle a person shows with a name: the game's own handle with the game's name, else one cut from the name (a
 *  name with no Latin letters keeps the game's handle). Undefined when the person has no handle. */
export const bookHandleFor = (person: NameBookPerson, name: string): string | undefined => {
    if (!person.originalHandle) return undefined;
    if (name === person.defaultName) return person.originalHandle;
    return renamedHandle([person.defaultName, person.canonical], name, person.originalHandle);
};

/* ---------------------------------------------------------------- names: what may be given */

const CONTROL = /[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufeff]/;
/** One shape for a typed name: trimmed, inner spaces folded, Unicode composed (NFC). */
export const tidyBookName = (value: unknown): string => String(value ?? '').normalize('NFC').replace(/\s+/g, ' ').trim();
const nameKey = (value: string) => tidyBookName(value).normalize('NFKC').toLowerCase();

export type NameBookRefusal = 'EMPTY' | 'TOO_LONG' | 'BAD_CHARACTERS' | 'TAKEN_BUILTIN' | 'TAKEN_BOOK' | 'PLAYER_NAME' | 'TAKEN_CAREER' | 'UNKNOWN_PERSON';

/** Every name the game itself gives anyone (built-in people of every kind, their real and satire names, and the made-up
 *  names used without ids), so a book name can never be confused with another person. */
let reservedNames: Set<string> | null = null;
const OUTSIDE_CAST_NAMES = ['Jules Carter', 'Maya Stone', 'Rian Fox', 'Ava Quinn', 'Omar Vale', 'Lena Hart', 'Kai Brooks', 'Nico Reed'];
const getReservedNames = (): Set<string> => {
    if (reservedNames) return reservedNames;
    const names = new Set<string>();
    const add = (value: unknown) => { if (typeof value === 'string' && value.trim()) names.add(nameKey(value)); };
    for (const npc of NPC_DATABASE) { add(getBuiltinOriginalNpcName(npc.id)?.name); add(canonicalPersonName(getBuiltinOriginalNpcName(npc.id)?.name || '')); }
    for (const real of Object.values(BUILTIN_PERSON_IDENTITIES)) { add(real); add(satirePersonName(real)); }
    for (const person of buildCatalog().people) { add(person.defaultName); add(person.canonical); }
    for (const artist of MUSIC_ARTISTS) { add(musicArtistOriginalName(artist)); add(artist.realName); }
    OUTSIDE_CAST_NAMES.forEach(add);
    reservedNames = names;
    return names;
};

/** Checks a typed name for this person. `context` is the open career (its player and its own people), when there is
 *  one. Returns the tidied name, or why it is refused. */
export const checkBookName = (
    id: string,
    typed: unknown,
    context: { book?: Readonly<Record<string, string>>; playerName?: string; careerNames?: ReadonlySet<string> } = {},
): { ok: true; name: string; isDefault: boolean } | { ok: false; reason: NameBookRefusal } => {
    const person = getNameBookPerson(id);
    if (!person) return { ok: false, reason: 'UNKNOWN_PERSON' };
    const name = tidyBookName(typed);
    if (!name) return { ok: false, reason: 'EMPTY' };
    if ([...name].length > NAME_BOOK_NAME_MAX) return { ok: false, reason: 'TOO_LONG' };
    if (CONTROL.test(name) || /[<>{}]/.test(name)) return { ok: false, reason: 'BAD_CHARACTERS' };
    const wanted = nameKey(name);
    if (wanted === nameKey(person.defaultName)) return { ok: true, name: person.defaultName, isDefault: true };
    /* The person's own real name is allowed: it stays on this phone, like a sports game's edit mode (20 Nov plan). */
    const ownRealName = wanted === nameKey(person.canonical);
    if (!ownRealName && getReservedNames().has(wanted)) return { ok: false, reason: 'TAKEN_BUILTIN' };
    for (const [otherId, other] of Object.entries(context.book || {})) {
        if (otherId !== id && nameKey(other) === wanted) return { ok: false, reason: 'TAKEN_BOOK' };
    }
    if (context.playerName && nameKey(context.playerName) === wanted) return { ok: false, reason: 'PLAYER_NAME' };
    if (context.careerNames?.has(wanted)) return { ok: false, reason: 'TAKEN_CAREER' };
    return { ok: true, name, isDefault: false };
};
/** The career's own people's names, for checkBookName (the player, their family and their extra people). */
export const careerNamesForBookCheck = (player: { name?: string; relationships?: Array<{ name?: string; npcId?: string }>; flags?: Record<string, unknown> } | null | undefined): Set<string> => {
    const names = new Set<string>();
    if (!player) return names;
    const add = (value: unknown, id?: unknown) => {
        if (typeof value !== 'string' || !value.trim()) return;
        if (typeof id === 'string' && getNameBookOwnerOf(id)) return; /* a book person's own copy is not someone else */
        names.add(nameKey(value));
    };
    for (const relationship of player.relationships || []) add(relationship?.name, relationship?.npcId);
    const extra = Array.isArray(player.flags?.extraNPCs) ? player.flags!.extraNPCs as Array<{ id?: string; name?: string }> : [];
    for (const npc of extra) add(npc?.name, npc?.id);
    return names;
};

/* ---------------------------------------------------------------- the book itself */

let current: NameBookData = { version: 1, stamp: '', names: {}, formerNames: {} };
/** false until a book was saved on this phone (or taken from a save or a transfer) */
let present = false;
const listeners = new Set<() => void>();

const fnv = (text: string) => {
    let hash = 2166136261;
    for (let index = 0; index < text.length; index++) { hash ^= text.charCodeAt(index); hash = Math.imul(hash, 16777619); }
    return (hash >>> 0).toString(16).padStart(8, '0');
};
/** The stamp of a set of names: the same names give the same stamp, no names give ''. */
export const nameBookStampOf = (names: Readonly<Record<string, string>>): string => {
    const entries = Object.entries(names).filter(([, name]) => typeof name === 'string' && name).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
    return entries.length ? `nb1-${entries.length}-${fnv(JSON.stringify(entries))}` : '';
};

/** Keeps only entries the game knows and can show: a known id and a name the rules allow. Never throws. */
export const cleanNameBookNames = (raw: unknown): Record<string, string> => {
    const names: Record<string, string> = {};
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return names;
    const taken = new Set<string>();
    for (const [id, value] of Object.entries(raw as Record<string, unknown>)) {
        if (typeof value !== 'string') continue; /* only text is a name */
        const checked = checkBookName(id, value);
        if (!checked.ok || checked.isDefault) continue;
        const wanted = nameKey(checked.name);
        if (taken.has(wanted)) continue; /* two people may not share a book name; the first one keeps it */
        taken.add(wanted);
        names[id] = checked.name;
    }
    return names;
};
const cleanFormerNames = (raw: unknown): Record<string, string[]> => {
    const former: Record<string, string[]> = {};
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return former;
    for (const [id, list] of Object.entries(raw as Record<string, unknown>)) {
        const person = getNameBookPerson(id);
        if (!person || !Array.isArray(list)) continue;
        const kept = [...new Set(list.map(tidyBookName).filter(name => name && [...name].length <= NAME_BOOK_NAME_MAX && !CONTROL.test(name)
            && nameKey(name) !== nameKey(person.defaultName)))].slice(-FORMER_NAMES_KEPT);
        if (kept.length) former[id] = kept;
    }
    return former;
};
const makeBook = (names: Record<string, string>, formerNames: Record<string, string[]>): NameBookData =>
    ({ version: 1, stamp: nameBookStampOf(names), names, formerNames });

const storage = (): Storage | null => {
    try { return typeof localStorage === 'undefined' ? null : localStorage; } catch { return null; }
};

/** Reads the book from the phone. A broken book is set aside (kept under another key) and the game's names show. */
const readStoredBook = (): { book: NameBookData; present: boolean } => {
    const store = storage();
    let raw: string | null = null;
    try { raw = store?.getItem(NAME_BOOK_STORAGE_KEY) ?? null; } catch { raw = null; }
    if (raw === null) return { book: makeBook({}, {}), present: false };
    try {
        const parsed = JSON.parse(raw) as Partial<NameBookData>;
        if (!parsed || typeof parsed !== 'object' || parsed.version !== 1) throw new Error('not a version 1 book');
        return { book: makeBook(cleanNameBookNames(parsed.names), cleanFormerNames(parsed.formerNames)), present: true };
    } catch {
        try { store?.setItem(`${NAME_BOOK_STORAGE_KEY}.broken`, raw); store?.removeItem(NAME_BOOK_STORAGE_KEY); } catch { /* keep going */ }
        return { book: makeBook({}, {}), present: false };
    }
};

const writeStoredBook = (book: NameBookData): boolean => {
    const store = storage();
    if (!store) return false;
    try { store.setItem(NAME_BOOK_STORAGE_KEY, JSON.stringify(book)); return true; } catch { return false; }
};

/** The book as the game uses it now (a copy). */
export const getNameBook = (): NameBookData => ({ version: 1, stamp: current.stamp, names: { ...current.names }, formerNames: Object.fromEntries(Object.entries(current.formerNames).map(([id, list]) => [id, [...list]])) });
export const getNameBookStamp = (): string => current.stamp;
/** True when this phone has no book yet (never saved, or storage was cleared): a career's own names may then refill it. */
export const isNameBookMissing = (): boolean => !present;
export const subscribeNameBook = (listener: () => void): (() => void) => { listeners.add(listener); return () => { listeners.delete(listener); }; };

/** Puts a book to work: the shown-name maps, and the names on the game's built-in lists. */
const activate = (book: NameBookData) => {
    current = book;
    const entries: ActiveNameBookPerson[] = [];
    for (const person of buildCatalog().people) {
        const name = book.names[person.id];
        const formerNames = book.formerNames[person.id];
        if (!name && !formerNames?.length) continue;
        entries.push({ id: person.id, canonical: person.canonical, defaultName: person.defaultName, ...(name ? { name } : {}), ...(formerNames ? { formerNames } : {}), twinIds: person.twinIds });
    }
    setActiveNameBook(book.stamp, entries);
    applyNameBookToBuiltinLists();
    listeners.forEach(listener => { try { listener(); } catch { /* a listener never stops the book */ } });
};

/** Sets the names on the game's own lists (NPC_DATABASE, the musicians) to the book, or back to the game's names. Only
 *  `name` and `handle` (stageName for an artist) change; the same objects stay, so every list that points at them
 *  shows the new name. Faces are untouched (their seed was fixed when the person was made). */
export const applyNameBookToBuiltinLists = (): void => {
    const people = buildCatalog();
    for (const npc of NPC_DATABASE) {
        const person = people.byId.get(npc.id) || people.byTwinId.get(npc.id);
        if (!person) continue;
        const original = getBuiltinOriginalNpcName(npc.id);
        if (!original) continue;
        const booked = current.names[person.id];
        const name = booked || original.name;
        if (npc.name !== name) npc.name = name;
        if (typeof original.handle === 'string') {
            const handle = booked ? renamedHandle([original.name, person.defaultName, person.canonical], booked, original.handle) : original.handle;
            if (npc.handle !== handle) npc.handle = handle;
        }
    }
    for (const artist of MUSIC_ARTISTS) {
        const person = people.byArtistId.get(artist.id);
        if (!person) continue;
        const name = current.names[person.id] || musicArtistOriginalName(artist);
        if (artist.stageName !== name) artist.stageName = name;
    }
    /* the investor companies owned by a renamed real person (the twins): their owner line follows the person */
    investorOwnerOriginals ||= new Map(PROJECT_INVESTORS.map(investor => [investor.id, investor.ownerName] as const));
    for (const investor of PROJECT_INVESTORS) {
        const original = investorOwnerOriginals.get(investor.id);
        if (!original) continue;
        const name = fictionalPersonName(original);
        if (investor.ownerName !== name) investor.ownerName = name;
    }
};
let investorOwnerOriginals: Map<string, string | undefined> | null = null;

/** Reads the phone's book and puts it to work. Called once when the game starts, before any career opens. */
export const initNameBook = (): NameBookData => {
    const stored = readStoredBook();
    present = stored.present;
    activate(stored.book);
    return getNameBook();
};

/** The Week Ahead worker has no storage: it gets the main thread's book with each week. */
export const useNameBookFromMainThread = (names: Record<string, string> | undefined, formerNames: Record<string, string[]> | undefined): void => {
    const book = makeBook(cleanNameBookNames(names), cleanFormerNames(formerNames));
    present = true;
    /* the same book: the lists are set again anyway (a stopped week may have put back the list it started from) */
    if (book.stamp === current.stamp && JSON.stringify(book.formerNames) === JSON.stringify(current.formerNames)) { applyNameBookToBuiltinLists(); return; }
    activate(book);
};

/** Saves new names (the whole set, as the Names page has them) and puts them to work. A changed or reset name goes to
 *  the person's former names. Returns false when the phone would not store it (the names still apply this session). */
export const saveNameBook = (names: Record<string, string>): { stored: boolean; book: NameBookData } => {
    const clean = cleanNameBookNames(names);
    const formerNames: Record<string, string[]> = Object.fromEntries(Object.entries(current.formerNames).map(([id, list]) => [id, [...list]]));
    for (const [id, previous] of Object.entries(current.names)) {
        if (clean[id] === previous) continue;
        formerNames[id] = [...(formerNames[id] || []).filter(name => name !== previous), previous].slice(-FORMER_NAMES_KEPT);
    }
    const book = makeBook(clean, cleanFormerNames(formerNames));
    const stored = writeStoredBook(book);
    present = true;
    activate(book);
    return { stored, book: getNameBook() };
};

/** A phone with no book takes one in (from a career that shows renamed people, or from a moved save). Never replaces a
 *  book the player has. */
export const adoptNameBookIfMissing = (names: unknown, formerNames?: unknown): boolean => {
    if (present) return false;
    const clean = cleanNameBookNames(names);
    if (!Object.keys(clean).length) return false;
    const book = makeBook(clean, cleanFormerNames(formerNames));
    writeStoredBook(book);
    present = true;
    activate(book);
    return true;
};

/** For tests only: start from a given book without storage. */
export const setNameBookForTests = (names: Record<string, string>, formerNames: Record<string, string[]> = {}): NameBookData => {
    present = true;
    activate(makeBook(cleanNameBookNames(names), cleanFormerNames(formerNames)));
    return getNameBook();
};
