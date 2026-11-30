/* Week-speed Phase 3a (2026-11-23), the new save ("v6"): a career cut into records, and assembled back exactly.
   Plan: ae marketing/performance/2026-11-23-phase3/PLAN-3a.md, sections 2.2 and 2.3.

   A stored career (after the 2b storage encodings: packed cinema cells, the face table) is cut into ~150-200 records
   of ≤ ~2 MB, so that a save writes only the records whose bytes changed, from a worker, off the main thread.
   - The cut is decided by the rule table below and by counts only (never by sizes, which would cost a serialization),
     so it is cheap and deterministic. A value whose shape does not match its rule simply stays one record.
   - Every record is encoded exactly (encodeV6Record below: plain JSON plus tags inside strings), which keeps
     undefined, -0, NaN, ±Infinity, Date, bigint and sparse holes exactly. The live game continues from the saved
     career, and a load must give back exactly what was saved. A value that encoding cannot keep (a class instance, a
     Map, a cycle, a named property on an array) is refused, never stored lossy.
   - Record paths are arrays: string items are object keys, number items are slice or chunk indexes, so a name can
     never be mistaken for another whatever the keys contain.
   This module is pure: the main thread, the store worker, the Week Ahead worker and the audits all use it. */

/** The cut table's version. A head names the cut it was written with; the assembly does not depend on it.
 *  2 (29 Nov 2026): the face table in buckets by key (below). Every v6 build assembles either cut. */
export const V6_CUT_VERSION = 2;
/** The face table's buckets (CutRule.buckets): 64 by the key's first two hex digits, four digit pairs each. */
export const V6_FACE_BUCKETS = 64;

export type V6Path = Array<string | number>;
/** How a record assembles:
 *  - leaf: the value itself;
 *  - obj: {order, inline}: the object's own keys in order; a key held in `inline` is stored there, any other key is
 *    the child record [...path, key];
 *  - keys: {chunks, count}: the object's own keys in order, cut into chunk records [...path, i], each a plain object;
 *  - arr: {length, slices}: the array cut into slice records [...path, i], each an array (holes kept). */
export type V6RecordKind = 'leaf' | 'obj' | 'keys' | 'arr';
export interface V6CutRecord { path: V6Path; kind: V6RecordKind; value: unknown }

export class V6CodecError extends Error {
    constructor(message: string) { super(message); this.name = 'V6CodecError'; }
}

interface CutRule {
    /** 'keys': only `children` become records, the object's other keys stay inline in its record.
     *  'all': every own key becomes a record (ruled by `children[key]`, or a leaf). */
    split?: 'keys' | 'all';
    children?: Record<string, CutRule>;
    /** A plain object with more own keys than this is cut into chunks of this many keys. */
    chunk?: number;
    /** An array longer than this is cut into slices of this many items. */
    range?: number;
    /** 29 Nov 2026: a plain object keyed by content keys in key order (the face table's faces, saveFaceTable.ts) with
     *  more keys than this is cut into this many chunk records by each key's first two hex digits, so a key that comes
     *  or goes changes only its own chunk. Any other shape follows the rest of its rule (bucketParts). */
    buckets?: number;
}
const LEAF: CutRule = {};
/* Sized from the late, long and epic careers (23 Nov 2026, Step 0): every record ~0.5-2 MB as JSON. */
const CUT: CutRule = {
    split: 'keys',
    children: {
        world: {
            split: 'all',
            children: {
                cinemaMarket: {
                    split: 'all',
                    children: {
                        market: { split: 'all', children: { titles: { range: 3 }, affinities: { range: 10_000 } } },
                        weeks: { range: 13 },
                    },
                },
                industryProductions: { chunk: 250 },
                studios: { chunk: 6 },
                platforms: { split: 'all' },
                streamingPlatformEcosystem: { split: 'all', children: { operators: { chunk: 14 } } },
                worldStreamingCustomers: { split: 'all', children: { countries: { chunk: 50 } } },
                worldStreamingViewing: {
                    split: 'all',
                    children: {
                        countries: { chunk: 50 },
                        aiCatalogue: { range: 400 },
                        aiStoreEntitlements: { range: 1_000 },
                        householdBudgets: { range: 1_000 },
                    },
                },
                worldAudienceParticipation: { split: 'all', children: { countries: { chunk: 50 } } },
                worldAudienceEconomy: { split: 'all', children: { countries: { chunk: 50 } } },
                streamingRightsContracts: { chunk: 200 },
                talentBookings: { range: 2_000 },
                pastFilms: { split: 'all', children: { films: { range: 8 }, notes: { range: 8 } } },
            },
        },
        flags: { split: 'keys', children: { extraNPCs: { range: 100 }, legacyHighlights: { range: 3_000 }, legacyHighlightPages: { range: 8 } } },
        pastProjects: { range: 15 },
        instagram: LEAF,
        x: LEAF,
        youtube: LEAF,
        ownedStreamingPlatform: LEAF,
        /* 29 Nov 2026: the face table left the root record, which changes every week: ver wrote its 1,190 pictures (7.5
           MB, half of what a week put on the disk) every week for the 6-23 that came or went. In buckets only those
           buckets are written. ae marketing/performance/2026-11-28-phase5/PLAN.md, "The face table cut". */
        faceTable: { split: 'keys', children: { faces: { buckets: V6_FACE_BUCKETS } } },
    },
};

const own = (value: object, key: PropertyKey) => Object.prototype.hasOwnProperty.call(value, key);
const define = (target: object, key: string, item: unknown) => Object.defineProperty(target, key, { value: item, writable: true, enumerable: true, configurable: true });
const isPlainObject = (value: unknown): value is Record<string, unknown> => {
    if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
    const proto = Object.getPrototypeOf(value);
    return proto === Object.prototype || proto === null;
};
/** An array whose own keys are only indexes (holes allowed): safe to slice without losing anything. */
const isIndexOnlyArray = (value: unknown): value is unknown[] => {
    if (!Array.isArray(value)) return false;
    if (Object.getPrototypeOf(value) !== Array.prototype) return false;
    const keys = Object.keys(value);
    if (keys.length > value.length) return false;
    for (let i = keys.length - 1; i >= 0; i--) {
        const key = keys[i];
        if (String(Number(key)) !== key) return false;
    }
    return true;
};

/** A content key (saveFaceTable.ts: a picture's 16-hex-digit hash): never integer-like, so a chunk keeps the keys' order. */
const CONTENT_KEY = /^[0-9a-f]{16}$/;
/** The buckets of an object laid out by content key (CutRule.buckets), or null when it is not laid out so: it has more
 *  keys than buckets, every key is a content key, and each key's bucket (its first two digits, spread over `count`) is
 *  never lower than the one before it. Then the chunks, read in order, give back the very key order it had. */
const bucketParts = (value: Record<string, unknown>, count: number): Array<Record<string, unknown>> | null => {
    const keys = Object.keys(value);
    if (keys.length <= count) return null;
    const parts: Array<Record<string, unknown>> = [];
    for (let i = 0; i < count; i++) parts.push({});
    let last = 0;
    for (const key of keys) {
        if (!CONTENT_KEY.test(key)) return null;
        const at = Math.floor(parseInt(key.slice(0, 2), 16) * count / 256);
        if (at < last) return null;
        last = at;
        define(parts[at], key, value[key]);
    }
    return parts;
};

const cutNode = (path: V6Path, value: unknown, rule: CutRule, out: V6CutRecord[]): void => {
    if (rule.buckets && isPlainObject(value)) {
        const parts = bucketParts(value, rule.buckets);
        if (parts) {
            out.push({ path, kind: 'keys', value: { chunks: parts.length, count: Object.keys(value).length } });
            for (let i = 0; i < parts.length; i++) out.push({ path: [...path, i], kind: 'leaf', value: parts[i] });
            return;
        }
    }
    if (rule.range && Array.isArray(value) && value.length > rule.range && isIndexOnlyArray(value)) {
        const slices = Math.ceil(value.length / rule.range);
        out.push({ path, kind: 'arr', value: { length: value.length, slices } });
        for (let i = 0; i < slices; i++) out.push({ path: [...path, i], kind: 'leaf', value: value.slice(i * rule.range, (i + 1) * rule.range) });
        return;
    }
    if (rule.chunk && isPlainObject(value)) {
        const keys = Object.keys(value);
        if (keys.length > rule.chunk) {
            const chunks = Math.ceil(keys.length / rule.chunk);
            out.push({ path, kind: 'keys', value: { chunks, count: keys.length } });
            for (let i = 0; i < chunks; i++) {
                const part: Record<string, unknown> = {};
                for (const key of keys.slice(i * rule.chunk, (i + 1) * rule.chunk)) define(part, key, value[key]);
                out.push({ path: [...path, i], kind: 'leaf', value: part });
            }
            return;
        }
    }
    if (rule.split && isPlainObject(value)) {
        const order = Object.keys(value);
        const inline: Record<string, unknown> = {};
        const children: Array<[string, CutRule]> = [];
        for (const key of order) {
            const childRule = rule.children && own(rule.children, key) ? rule.children[key] : rule.split === 'all' ? LEAF : undefined;
            if (childRule) children.push([key, childRule]);
            else define(inline, key, value[key]);
        }
        out.push({ path, kind: 'obj', value: { order, inline } });
        for (const [key, childRule] of children) cutNode([...path, key], value[key], childRule, out);
        return;
    }
    out.push({ path, kind: 'leaf', value });
};

/** The career's records, in a stable order (the root first). */
export const cutCareer = (career: unknown): V6CutRecord[] => {
    if (!isPlainObject(career)) throw new V6CodecError('A career must be a plain object');
    const out: V6CutRecord[] = [];
    cutNode([], career, CUT, out);
    return out;
};

export const v6RecordName = (path: V6Path): string => JSON.stringify(path);

/* The record text. Step 1 (23 Nov 2026) measured the tagged encoding of savePayloadBlocks.ts: exact, but its decoder
   calls a reviver for every value, ~4x a plain parse (late career: 338-440 ms on an M4, ~2.5-3 s on the Redmi, on the
   main thread at every career open). So v6 keeps the same values exactly with tags inside strings instead: a value
   plain JSON cannot hold is written as a string that starts with U+0000, and a real string that starts with U+0000 is
   escaped. A text starts with 'P' (plain: nothing tagged, a native JSON.parse is the whole decode) or 'T' (tagged: the
   parse is followed by one walk that turns the tags back into values). The tags:
     \0u undefined (an own property, or an array item)   \0h a hole in an array
     \0n-0 \0nNaN \0nInfinity \0n-Infinity               \0d<ISO time> a Date (\0d alone: an invalid Date)
     \0b<digits> a bigint                                \0s<rest> a string that started with U+0000
     \0r<JSON path> the same object as the one at that path in this record (24 Nov 2026, below)
     \0R<JSON [record name, path]> the same object as the one at that path in an earlier record of the commit (B2, below)
   Refused: functions, symbols, cycles, class instances (Map, Set, typed arrays...) and arrays with named properties.
   24 Nov 2026 (Redmi, a player's career): an object reached twice inside one record (the same object, not an equal one)
   comes back as one object, as IndexedDB's structured clone gives it back to the A/B save. The game's platform AI
   compares a stored state with its normalized form in a way that depends on that sharing (platformAiState.ts
   isStructurallyEqual: a market operation's plannedCosts is the very object of its countryProfile.entryCosts). Two
   copies there made the loaded platform "not canonical", its intelligence was rebuilt, and the career no longer
   matched its manifest at the next open.
   Streaming bloat B2 (24 Nov 2026): sharing between records is kept too, when the records are encoded with one
   encoder (createV6RecordEncoder: a commit). A big streaming service's title × country rows sit both in each country's
   list and in the service's own list (the same objects); written twice they made a 205 MB save of what IndexedDB keeps
   in 109 MB, and a v6 open held two copies. A record's own value is always written in full (it can be pointed at,
   never be a pointer), so a split node's container is the one object whose sharing is not kept. */
const MARK = '\u0000';
const HOLE = Symbol('hole');
const refuse = (what: string): never => { throw new V6CodecError(`${what} cannot be saved exactly`); };
const checkObject = (value: object): void => {
    const proto = Object.getPrototypeOf(value);
    if (Array.isArray(value) ? proto !== Array.prototype : proto !== Object.prototype && proto !== null) {
        refuse(`A ${(value as { constructor?: { name?: string } }).constructor?.name || 'non-plain'} value`);
    }
};
/** Where each object was first met in a commit: its holder and key (paths are worked out from these only for a
 *  reference), the record wrappers' names, and the objects first met in the record being encoded. */
interface EncodeContext {
    parentOf: WeakMap<object, object>;
    keyOf: WeakMap<object, string>;
    recordOf: WeakMap<object, string>;
    thisRecord: WeakSet<object>;
}
const place = (ctx: EncodeContext, value: object, holder: object, key: string) => {
    ctx.parentOf.set(value, holder); ctx.keyOf.set(value, key); ctx.thisRecord.add(value);
};
/** The path from its record's wrapper to an object (first met), and that record's name. */
const placeOf = (ctx: EncodeContext, value: object): { name: string; path: string[] } => {
    const path: string[] = [];
    let at = value;
    for (let parent = ctx.parentOf.get(at); parent; parent = ctx.parentOf.get(at)) { path.push(ctx.keyOf.get(at) as string); at = parent; }
    return { name: ctx.recordOf.get(at) ?? '', path: path.reverse() };
};
/** Whether plain JSON would lose anything in `value` (it also refuses what no encoding here can keep): a special value,
 *  or an object met before in this commit (in this record or an earlier one). Each object met first is placed. */
const needsTags = (value: unknown, ancestors: Set<object>, ctx: EncodeContext, holder: object | null, key: string): boolean => {
    switch (typeof value) {
        case 'undefined': case 'bigint': return true;
        case 'string': return value.length > 0 && value.charCodeAt(0) === 0;
        case 'number': return !Number.isFinite(value) || Object.is(value, -0);
        case 'function': case 'symbol': return refuse('A function or symbol');
        case 'boolean': return false;
    }
    if (value === null) return false;
    if (value instanceof Date) return true;
    checkObject(value as object);
    if (ancestors.has(value as object)) refuse('A cycle');
    if (ctx.parentOf.has(value as object)) return true;
    if (holder) place(ctx, value as object, holder, key);
    const keys = Object.keys(value as object);
    if (Array.isArray(value) && keys.length !== value.length) {
        if (keys.length > value.length || keys.some(key => String(Number(key)) !== key)) refuse('An array with named properties');
        return true;
    }
    ancestors.add(value as object);
    try {
        for (const child of keys) if (needsTags((value as Record<string, unknown>)[child], ancestors, ctx, value as object, child)) return true;
        return false;
    } finally { ancestors.delete(value as object); }
};
/** The replacer for one record: tags, a reference for an object already written in this record (\0r), and one for an
 *  object first written in an earlier record of the commit (\0R). The record's own value is always written here. */
const makeTagReplacer = (ctx: EncodeContext, wrapper: object) => {
    const written = new WeakSet<object>();
    return function (this: Record<string, unknown>, key: string, item: unknown): unknown {
    const original = this[key];
    switch (typeof original) {
        case 'undefined': return Array.isArray(this) && !own(this, key) ? `${MARK}h` : `${MARK}u`;
        case 'number':
            if (Object.is(original, -0)) return `${MARK}n-0`;
            return Number.isFinite(original) ? original : `${MARK}n${String(original)}`;
        case 'bigint': return `${MARK}b${String(original)}`;
        case 'string': return original.length > 0 && original.charCodeAt(0) === 0 ? `${MARK}s${original}` : original;
        case 'function': case 'symbol': return refuse('A function or symbol');
    }
    if (original instanceof Date) return Number.isNaN(original.getTime()) ? `${MARK}d` : `${MARK}d${original.toISOString()}`;
    if (original && typeof original === 'object') {
        if (original === wrapper && key === '') return item; // JSON.stringify's own first call
        checkObject(original);
        if (Array.isArray(original)) {
            const keys = Object.keys(original);
            if (keys.length > original.length || keys.some(name => String(Number(name)) !== name)) refuse('An array with named properties');
        }
        if (!(this === wrapper && key === 'v')) {
            if (written.has(original)) return `${MARK}r${JSON.stringify(placeOf(ctx, original).path)}`;
            if (ctx.parentOf.has(original) && !ctx.thisRecord.has(original)) {
                const at = placeOf(ctx, original);
                return `${MARK}R${JSON.stringify([at.name, at.path])}`;
            }
        }
        if (!ctx.parentOf.has(original)) place(ctx, original, this, key);
        written.add(original);
    }
    return item;
    };
};
const untag = (text: string): unknown => {
    const rest = text.slice(2);
    switch (text.charAt(1)) {
        case 'u': return undefined;
        case 'h': return HOLE;
        case 'n':
            if (rest === '-0') return -0;
            if (rest === 'NaN') return NaN;
            if (rest === 'Infinity') return Infinity;
            if (rest === '-Infinity') return -Infinity;
            break;
        case 'd': return rest ? new Date(rest) : new Date(NaN);
        case 'b': return BigInt(rest);
        case 's': return text.slice(2);
        case 'r': return REF;
        case 'R': return CROSS;
    }
    throw new V6CodecError('A record holds an unknown tag');
};
const REF = Symbol('ref');
const CROSS = Symbol('cross');
type PendingRef = { holder: Record<string, unknown> | unknown[]; key: string | number; path: string };
/** A reference to an object of another record, resolved when the career is assembled (assembleCareer). */
export type V6CrossRef = PendingRef;
const restoreTags = (value: unknown, refs: PendingRef[], cross: PendingRef[]): unknown => {
    if (typeof value === 'string') {
        if (value.length > 0 && value.charCodeAt(0) === 0) {
            const item = untag(value);
            if (item === HOLE) throw new V6CodecError('A hole outside an array');
            if (item === REF || item === CROSS) throw new V6CodecError('A reference outside an object');
            return item;
        }
        return value;
    }
    if (!value || typeof value !== 'object') return value;
    if (Array.isArray(value)) {
        for (let i = 0; i < value.length; i++) {
            const item = value[i];
            if (typeof item === 'string') {
                if (item.length > 0 && item.charCodeAt(0) === 0) {
                    const restored = untag(item);
                    if (restored === HOLE) delete value[i];
                    else if (restored === REF) refs.push({ holder: value, key: i, path: item.slice(2) });
                    else if (restored === CROSS) cross.push({ holder: value, key: i, path: item.slice(2) });
                    else value[i] = restored;
                }
            } else if (item && typeof item === 'object') restoreTags(item, refs, cross);
        }
        return value;
    }
    const row = value as Record<string, unknown>;
    for (const key of Object.keys(row)) {
        const item = row[key];
        if (typeof item === 'string') {
            if (item.length > 0 && item.charCodeAt(0) === 0) {
                const restored = untag(item);
                if (restored === HOLE) throw new V6CodecError('A hole outside an array');
                if (restored === REF) refs.push({ holder: row, key, path: item.slice(2) });
                else if (restored === CROSS) cross.push({ holder: row, key, path: item.slice(2) });
                else row[key] = restored;
            }
        } else if (item && typeof item === 'object') restoreTags(item, refs, cross);
    }
    return row;
};
/** Points each reference at the object written first at its path (only real objects lie on such a path). */
const resolveRefs = (root: unknown, refs: PendingRef[]): void => {
    for (const ref of refs) {
        let path: unknown;
        try { path = JSON.parse(ref.path); } catch { throw new V6CodecError('A record holds a broken reference'); }
        if (!Array.isArray(path)) throw new V6CodecError('A record holds a broken reference');
        let target: unknown = root;
        for (const step of path) {
            if (!target || typeof target !== 'object' || !own(target as object, String(step))) throw new V6CodecError('A record holds a reference to nothing');
            target = (target as Record<string, unknown>)[String(step)];
        }
        if (!target || typeof target !== 'object') throw new V6CodecError('A record holds a reference to nothing');
        (ref.holder as Record<string, unknown>)[ref.key as string] = target;
    }
};

/** A commit's encoder: its records, encoded in cut order, keep the objects they share (B2). */
export interface V6RecordEncoder { encode(name: string, kind: V6RecordKind, value: unknown): string }
export const createV6RecordEncoder = (): V6RecordEncoder => {
    const ctx: EncodeContext = { parentOf: new WeakMap(), keyOf: new WeakMap(), recordOf: new WeakMap(), thisRecord: new WeakSet() };
    return {
        encode(name, kind, value) {
            const wrapper = { k: kind, v: value };
            ctx.recordOf.set(wrapper, name);
            ctx.thisRecord = new WeakSet();
            let tagged: boolean;
            try { tagged = needsTags(wrapper, new Set(), ctx, null, ''); } catch (error) {
                if (error instanceof V6CodecError) throw error;
                throw new V6CodecError(`A record could not be checked: ${error instanceof Error ? error.message : String(error)}`);
            }
            try {
                return tagged ? `T${JSON.stringify(wrapper, makeTagReplacer(ctx, wrapper))}` : `P${JSON.stringify(wrapper)}`;
            } catch (error) {
                if (error instanceof V6CodecError) throw error;
                throw new V6CodecError(`A record could not be encoded exactly: ${error instanceof Error ? error.message : String(error)}`);
            }
        },
    };
};
/** One record's canonical text on its own (exact; see above; sharing inside it is kept). Throws V6CodecError for a value
 *  it cannot keep. A commit encodes its records with one createV6RecordEncoder so that sharing between them is kept. */
export const encodeV6Record = (kind: V6RecordKind, value: unknown): string => createV6RecordEncoder().encode('', kind, value);
export const decodeV6Record = (text: string): { kind: V6RecordKind; value: unknown; cross?: V6CrossRef[] } => {
    const flag = text.charAt(0);
    if (flag !== 'P' && flag !== 'T') throw new V6CodecError('A record is not a v6 record');
    let parsed: { k?: unknown; v?: unknown } | null;
    try { parsed = JSON.parse(text.slice(1)); } catch { throw new V6CodecError('A record is not valid JSON'); }
    let cross: PendingRef[] = [];
    if (flag === 'T') {
        const refs: PendingRef[] = [];
        parsed = restoreTags(parsed, refs, cross) as typeof parsed;
        if (refs.length) resolveRefs(parsed, refs);
    }
    if (!parsed || typeof parsed !== 'object' || (parsed.k !== 'leaf' && parsed.k !== 'obj' && parsed.k !== 'keys' && parsed.k !== 'arr')) {
        throw new V6CodecError('A record is not a v6 record');
    }
    return cross.length ? { kind: parsed.k, value: parsed.v, cross } : { kind: parsed.k, value: parsed.v };
};

const assembleNode = (path: V6Path, get: (name: string) => { kind: V6RecordKind; value: unknown } | undefined, depth: number): unknown => {
    if (depth > 64) throw new V6CodecError('Records nest too deep');
    const record = get(v6RecordName(path));
    if (!record) throw new V6CodecError(`A record is missing: ${v6RecordName(path)}`);
    switch (record.kind) {
        case 'leaf':
            return record.value;
        case 'obj': {
            const node = record.value as { order?: unknown; inline?: unknown };
            if (!Array.isArray(node?.order) || !isPlainObject(node.inline)) throw new V6CodecError(`An object record is malformed: ${v6RecordName(path)}`);
            const out: Record<string, unknown> = {};
            for (const key of node.order as string[]) {
                if (typeof key !== 'string') throw new V6CodecError(`An object record has a bad key: ${v6RecordName(path)}`);
                define(out, key, own(node.inline, key) ? node.inline[key] : assembleNode([...path, key], get, depth + 1));
            }
            return out;
        }
        case 'keys': {
            const node = record.value as { chunks?: unknown; count?: unknown };
            const chunks = Number(node?.chunks), count = Number(node?.count);
            if (!Number.isInteger(chunks) || chunks < 1 || !Number.isInteger(count)) throw new V6CodecError(`A keys record is malformed: ${v6RecordName(path)}`);
            const out: Record<string, unknown> = {};
            let seen = 0;
            for (let i = 0; i < chunks; i++) {
                const part = assembleNode([...path, i], get, depth + 1);
                if (!isPlainObject(part)) throw new V6CodecError(`A chunk is not an object: ${v6RecordName([...path, i])}`);
                for (const key of Object.keys(part)) { define(out, key, part[key]); seen++; }
            }
            if (seen !== count || Object.keys(out).length !== count) throw new V6CodecError(`A keys record lost keys: ${v6RecordName(path)}`);
            return out;
        }
        case 'arr': {
            const node = record.value as { length?: unknown; slices?: unknown };
            const length = Number(node?.length), slices = Number(node?.slices);
            if (!Number.isInteger(length) || length < 0 || !Number.isInteger(slices) || slices < 1) throw new V6CodecError(`An array record is malformed: ${v6RecordName(path)}`);
            const out: unknown[] = new Array(length);
            let base = 0;
            for (let i = 0; i < slices; i++) {
                const slice = assembleNode([...path, i], get, depth + 1);
                if (!Array.isArray(slice)) throw new V6CodecError(`A slice is not an array: ${v6RecordName([...path, i])}`);
                for (let j = 0; j < slice.length; j++) if (j in slice) out[base + j] = slice[j];
                base += slice.length;
            }
            if (base !== length) throw new V6CodecError(`An array record lost items: ${v6RecordName(path)}`);
            return out;
        }
        default:
            throw new V6CodecError(`A record has an unknown kind: ${v6RecordName(path)}`);
    }
};

/** The career, from its records by name (every record the root reaches must be there). A record's references to objects
 *  of other records (B2) are pointed at those objects when the record is first taken, before assembly copies its
 *  values into the career's containers (a slice's items, a chunk's keys, an object's inline values). */
export const assembleCareer = (get: (name: string) => { kind: V6RecordKind; value: unknown; cross?: V6CrossRef[] } | undefined): Record<string, unknown> => {
    const linked = new WeakSet<object>();
    const link = (record: { value: unknown; cross?: V6CrossRef[] }) => {
        if (!record.cross || linked.has(record)) return;
        linked.add(record);
        for (const ref of record.cross) {
            let target: unknown;
            try {
                const [name, path] = JSON.parse(ref.path) as [unknown, unknown];
                if (typeof name !== 'string' || !Array.isArray(path) || path[0] !== 'v') throw new Error('shape');
                target = get(name)?.value;
                for (const step of path.slice(1)) {
                    if (!target || typeof target !== 'object' || !own(target as object, String(step))) throw new Error('nothing');
                    target = (target as Record<string, unknown>)[String(step)];
                }
            } catch { throw new V6CodecError('A record holds a reference to nothing in another record'); }
            if (!target || typeof target !== 'object') throw new V6CodecError('A record holds a reference to nothing in another record');
            (ref.holder as Record<string, unknown>)[ref.key as string] = target;
        }
    };
    const career = assembleNode([], name => { const record = get(name); if (record) link(record); return record; }, 0);
    if (!isPlainObject(career)) throw new V6CodecError('The assembled career is not an object');
    return career;
};
