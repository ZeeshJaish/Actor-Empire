import {
    BUILTIN_CHARACTER_ALIASES,
    BUILTIN_PERSON_ALIASES,
    BUILTIN_PERSON_IDENTITIES,
    BUILTIN_PROJECT_ALIASES,
} from './fictionalNameCatalog';
import { PACK_TALENT_ALIASES } from './packTalentAliases';
import { copyPersonKeepingFace } from './npcAvatar';

// 2: the global talent packs and creator list get satire stand-ins too, so saves rename those people once.
// 3 (22 Nov 2026): the walk also covers NPC companies and rival studios (world.npcVentures, world.studios) and the
//    streaming opportunity market. Their owner names stayed real, so every new project a venture made said "backed by
//    <a real celebrity>".
export const BUILTIN_NAME_VERSION = 3;
const own = <T>(record: Readonly<Record<string, T>>, name: string): T | undefined =>
    Object.prototype.hasOwnProperty.call(record, name) ? record[name] : undefined;
/* 2026-11-16 (final break test): a project with no director name (an opening-slate Original released by B30) crashed
   the week here; a missing name is now simply no name */
const key = (value: string) => String(value ?? '').normalize('NFKC').replace(/\s+/g, ' ').trim().toLowerCase();
const escapePattern = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const reverse =(entries: Readonly<Record<string, string>>) => new Map(
    Object.entries(entries).flatMap(([canonical, display]) => [[key(canonical), canonical], [key(display), canonical]]),
);
const people = reverse({ ...PACK_TALENT_ALIASES, ...BUILTIN_PERSON_ALIASES });
const projects = reverse(BUILTIN_PROJECT_ALIASES);
const characters = reverse(BUILTIN_CHARACTER_ALIASES);

/* ------------------------------------------------------------------------------------------------------------------ *
 * 22 Nov 2026 (NPC names, Zeesh): the player's phone book. One book for the whole phone names built-in people by id
 * (services/nameBook.ts keeps it and knows who is in it); here it is only plain maps. With no book every function in
 * this file returns exactly what it returned before.
 * - A book name (and a name the book gave before) leads back to the person's real name, so anything seeded or keyed
 *   by canonicalPersonName (faces, casting styles, investor ids, pack checks) stays the same after a rename.
 * - The satire walk of 8 Nov (projectBuiltinPerson, migrateBuiltinNames) never uses the book: it gives satire names
 *   only, as before. The book's own walk (services/nameBookWalk.ts) runs after it.
 * ------------------------------------------------------------------------------------------------------------------ */
export interface ActiveNameBookPerson {
    id: string;
    /** the real name the person is built from (the face seed) */
    canonical: string;
    /** the name the game gives without the book (the satire stand-in, or the built-in name) */
    defaultName: string;
    /** the book name, when the player gave one */
    name?: string;
    /** names the book gave this person before (so old copies still lead back to them) */
    formerNames?: readonly string[];
    /** other ids of the same real person (an actor who is also an investor owner): they follow the book name */
    twinIds?: readonly string[];
}
let activeBookStamp = '';
let bookById = new Map<string, string>();
let bookByCanonical = new Map<string, string>();
let bookReverse = new Map<string, string>();
let bookDefaultPattern: RegExp | null = null;
let bookByDefault = new Map<string, string>();
let bookDefaultById = new Map<string, string>();
let bookNameToDefault = new Map<string, string>();
let bookNamePattern: RegExp | null = null;

/** Sets the active book (services/nameBook.ts). An empty list puts everything back to the game's own names. */
export const setActiveNameBook = (stamp: string, entries: readonly ActiveNameBookPerson[]): void => {
    const byId = new Map<string, string>();
    const byCanonical = new Map<string, string>();
    const backToCanonical = new Map<string, string>();
    const byDefault = new Map<string, string>();
    const defaultById = new Map<string, string>();
    for (const entry of entries) {
        if (!entry || typeof entry.id !== 'string' || typeof entry.canonical !== 'string') continue;
        for (const former of entry.formerNames || []) {
            const formerKey = key(former);
            if (formerKey && !people.has(formerKey) && !backToCanonical.has(formerKey)) backToCanonical.set(formerKey, entry.canonical);
        }
        if (typeof entry.name !== 'string' || !entry.name || entry.name === entry.defaultName) continue;
        byId.set(entry.id, entry.name);
        defaultById.set(entry.id, entry.defaultName);
        for (const twin of entry.twinIds || []) { byId.set(twin, entry.name); defaultById.set(twin, entry.defaultName); }
        byCanonical.set(key(entry.canonical), entry.name);
        const nameKey = key(entry.name);
        if (nameKey && !people.has(nameKey)) backToCanonical.set(nameKey, entry.canonical);
        if (entry.defaultName && entry.defaultName.length >= 4) byDefault.set(entry.defaultName, entry.name);
    }
    activeBookStamp = byId.size || backToCanonical.size ? String(stamp || '') : '';
    bookById = byId;
    bookByCanonical = byCanonical;
    bookReverse = backToCanonical;
    bookByDefault = byDefault;
    bookDefaultById = defaultById;
    bookNameToDefault = new Map([...byDefault.entries()].map(([defaultName, name]) => [name, defaultName]));
    bookNamePattern = bookNameToDefault.size
        ? new RegExp('(^|[^\\p{L}\\p{N}])(' + [...bookNameToDefault.keys()].sort((a, b) => b.length - a.length).map(escapePattern).join('|') + ')(?![\\p{L}\\p{N}])', 'gu')
        : null;
    bookDefaultPattern = byDefault.size
        ? new RegExp('(^|[^\\p{L}\\p{N}])(' + [...byDefault.keys()].sort((a, b) => b.length - a.length).map(escapePattern).join('|') + ')(?![\\p{L}\\p{N}])', 'gu')
        : null;
};
/** The stamp of the active book ('' when no name is changed). */
export const getActiveNameBookStamp = (): string => activeBookStamp;
/** The book name of this id (or of the person it is a twin of), when the player gave one. */
export const bookNameForId = (id: unknown): string | undefined => (typeof id === 'string' ? bookById.get(id) : undefined);
/** The name this person has without the book. Game logic that must not change with a rename (who is taken, who is
 *  the same person) compares these, never the shown name. */
export const originalPersonName = (id: unknown, name: string): string =>
    (typeof id === 'string' && bookDefaultById.get(id)) || name;
/** True while the book changes at least one name. */
export const hasActiveNameBook = (): boolean => bookById.size > 0;

export const canonicalPersonName = (name: string) => people.get(key(name)) || bookReverse.get(key(name)) || name;
/** The satire stand-in, never the book (the 8 Nov satire walk, and people who are not in the book). */
export const satirePersonName = (name: string) => {
    const canonical = people.get(key(name)) || name;
    return own(BUILTIN_PERSON_ALIASES, canonical) || own(PACK_TALENT_ALIASES, canonical) || name;
};
export const fictionalPersonName = (name: string) => {
    const canonical = canonicalPersonName(name);
    return bookByCanonical.get(key(canonical)) || own(BUILTIN_PERSON_ALIASES, canonical) || own(PACK_TALENT_ALIASES, canonical) || name;
};
/** The book name of whoever this name is (a real or satire name of a renamed person), else undefined. For names made
 *  up from pools that can hit a real person's name exactly (22 Nov 2026). */
export const bookNameForName = (name: string): string | undefined => (bookByCanonical.size ? bookByCanonical.get(key(canonicalPersonName(name))) : undefined);
/** Text with every book name put back to the game's name. For seeds made from text (a news account's picture drawn
 *  from a headline), so a rename never changes them. With no book: the text as it is. */
export const gameNamesInText = (text: string): string => (bookNamePattern && typeof text === 'string'
    ? text.replace(bookNamePattern, (_match, prefix: string, name: string) => prefix + (bookNameToDefault.get(name) || name))
    : text);
/** A built-in person's shown name by id: the book name, else the given name (22 Nov 2026). */
export const shownPersonName = (id: unknown, name: string): string => bookNameForId(id) || name;
/** Global-pack actors (mod_actor_<pack>_<n>) and creators (yt_global_<name>): built in, but with no identity row. */
export const isPackPersonId = (id: unknown): id is string => typeof id === 'string' && /^(mod_actor_|yt_global_)/.test(id);
export const canonicalProjectTitle = (title: string): string => {
    const direct = projects.get(key(title));
    if (direct) return direct;
    const season = title.match(/^(.*?)(:\s*Season\s+\d+|\s+\(Series\))$/i);
    return season ? canonicalProjectTitle(season[1]) + season[2] : title;
};
export const fictionalProjectTitle = (title: string): string => {
    const canonical = canonicalProjectTitle(title);
    const direct = own(BUILTIN_PROJECT_ALIASES, canonical);
    if (direct) return direct;
    const season = title.match(/^(.*?)(:\s*Season\s+\d+|\s+\(Series\))$/i);
    return season ? fictionalProjectTitle(season[1]) + season[2] : title;
};
export const canonicalCharacterName = (name: string) => characters.get(key(name)) || name;
export const fictionalCharacterName = (name: string) => own(BUILTIN_CHARACTER_ALIASES, canonicalCharacterName(name)) || name;
export const isBuiltinPersonId = (id: unknown): id is string => typeof id === 'string' && Object.prototype.hasOwnProperty.call(BUILTIN_PERSON_IDENTITIES, id);
export const isProjectablePersonId = (id: unknown): id is string => isBuiltinPersonId(id) || isPackPersonId(id);
export const builtinPersonNameForId = (id: string) => satirePersonName(own(BUILTIN_PERSON_IDENTITIES, id) || '');
const handleSlug = (name: string) => name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');

/** 22 Nov 2026 (phone book): the automatic handle for a new name. A handle cut from one of the person's earlier names
 *  ('@' + the name's letters + optional digits) follows the name; a custom handle, or a name with no Latin letters
 *  (nothing to cut a handle from), keeps the handle it has. */
export const renamedHandle = (earlierNames: readonly string[], newName: string, oldHandle: string): string => {
    if (typeof oldHandle !== 'string' || !oldHandle) return oldHandle;
    const next = handleSlug(newName);
    if (!next) return oldHandle;
    const current = handleSlug(oldHandle);
    const original = earlierNames.flatMap(name => [handleSlug(name), name.toLowerCase().replace(/[^a-z0-9]/g, '')])
        .filter(Boolean).sort((a, b) => b.length - a.length).find(slug => current.startsWith(slug));
    if (!original) return oldHandle;
    const suffix = current.slice(original.length);
    if (suffix && !/^\d+$/.test(suffix)) return oldHandle;
    return '@' + next + suffix;
};

export const fictionalHandle = (canonicalName: string, oldHandle: string): string => {
    const name = satirePersonName(canonicalName);
    if (name === canonicalName) return oldHandle;
    const current = handleSlug(oldHandle);
    // Pack handles were cut with accents dropped ("@pedroalmodvar"), the catalogue's with accents folded ("almodovar").
    const original = [handleSlug(canonicalName), canonicalName.toLowerCase().replace(/[^a-z0-9]/g, '')]
        .find(slug => slug && current.startsWith(slug));
    if (!original) return oldHandle;
    const suffix = current.slice(original.length);
    // Only regenerate issued automatic handles; retain custom edits and meaningful name digits.
    if (suffix && !/^\d+$/.test(suffix)) return oldHandle;
    return '@' + handleSlug(name) + suffix;
};

/** Applies to issued built-ins and global-pack people. Custom edits and imported content keep their names. */
/* 21 Nov 2026: a renamed copy keeps a face that is not drawn yet undrawn (a spread would draw it: services/npcAvatar.ts
   drawLazyFace). Same keys, same order, same values as the spread it replaces. */
const renamedPerson = <T extends { name: string; handle?: string }>(person: T, name: string, handle: string | undefined): T => {
    const copy = copyPersonKeepingFace(person);
    copy.name = name;
    if (person.handle) copy.handle = handle;
    return copy;
};

export const projectBuiltinPerson = <T extends { id: string; name: string; handle?: string }>(person: T): T => {
    const canonical = own(BUILTIN_PERSON_IDENTITIES, person.id);
    if (!canonical) {
        // Pack actors and creators have no identity row: a saved real name moves to its stand-in once.
        if (!isPackPersonId(person.id)) return person;
        const real = canonicalPersonName(person.name);
        const name = own(PACK_TALENT_ALIASES, real);
        if (!name || name === person.name) return person;
        const handle = person.handle ? fictionalHandle(real, person.handle) : person.handle;
        return renamedPerson(person, name, handle);
    }
    if (person.name !== canonical && person.name !== satirePersonName(canonical)) return person;
    const name = satirePersonName(canonical);
    const handle = person.handle ? fictionalHandle(canonical, person.handle) : person.handle;
    if (name === person.name && handle === person.handle) return person;
    return renamedPerson(person, name, handle);
};

const textPairs: Record<string, string> = {
    ...Object.fromEntries(Object.entries(BUILTIN_PERSON_ALIASES).filter(([name]) => name.includes(' ') || name.length >= 7)),
    ...Object.fromEntries(Object.entries(BUILTIN_PROJECT_ALIASES).filter(([title]) => title.length >= 8)),
    ...BUILTIN_CHARACTER_ALIASES,
};
const escape = escapePattern;
const textPattern = new RegExp(
    '(^|[^\\p{L}\\p{N}])(' + Object.keys(textPairs).sort((a, b) => b.length - a.length).map(escape).join('|') + ')(?![\\p{L}\\p{N}])', 'gu',
);
/** Only for built-in narrative templates, never player text or imported pack content. With the phone book (22 Nov
 *  2026) a real name in a template becomes the book name, and so does a template's own satire name. */
export const fictionalBuiltinText = (text: string) => {
    const satire = text.replace(textPattern, (_match, prefix: string, name: string) => prefix + (bookByCanonical.get(key(name)) || own(textPairs, name) || name));
    return bookDefaultPattern ? satire.replace(bookDefaultPattern, (_match, prefix: string, name: string) => prefix + (bookByDefault.get(name) || name)) : satire;
};
