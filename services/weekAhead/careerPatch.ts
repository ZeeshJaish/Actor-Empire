/* Week Ahead (2026-11-12): the worker sends the main thread only what a week changed. Copying the whole career
   back took a mid-range phone about half a second on the tap and left a second, unshared copy of every text in
   memory. The worker compares the career it started from with the week it prepared and sends the changed parts;
   the main thread applies them to the same career it sent (copy on write: untouched parts stay the very same
   objects). The result is the prepared week exactly: same values, same key order, same holes, -0 and NaN, which
   the gate checks on every week (structuredClone terms, not just JSON).

   Patch kinds, applied in order (a parent's reshaping always comes before patches inside it):
   - [path, value]               the value replaces what is at path;
   - [path, keys, 'KEYS']        the record at path is rebuilt with exactly these keys in this order: a key it
                                 had keeps its value, a new key is filled by a later patch;
   - [path, spec, 'SHIFT']       the array at path is rebuilt from a run of its own items (spec.from, spec.count)
                                 placed at spec.at in an array of spec.length; the other slots are filled by later
                                 patches (news put in front, the oldest week dropped, a log grown at the end).
   - [path, spec, 'ALIGN']       Phase 5 (5-2c): the array at path is rebuilt with spec.from.length items, item i being the
                                 base's item spec.from[i]; a slot whose from is -1 is filled by a later patch, and the base's
                                 items are patched in their new places by later patches (items moved, added or dropped).
   Objects with many small changes are sent whole: a path costs more than a few numbers (but see 5-2c: number fields).

   Phase 5, 5-2c (28 Nov 2026): a taken week cost the Redmi ~1.6 s on a big career, most of it copying the message (one
   text per patch: 6-10 MB of paths on ver), unpacking it and walking every path from the top. Three changes, the week the
   same (performance/2026-11-28-phase5/PLAN.md "5-2c"):
   - lists are matched item by item: by a name that identifies the items (id, key, week, ...Id, ...Key, or two to four of
     them together), else by being the very same object. Any matching gives the exact week (a matched item is patched to
     exactly the new item); it only decides how small the message is;
   - a flat record whose changed fields are all numbers goes as those fields, not whole;
   - the message goes as a table (CareerPatchTable): each path a node of integers, numbers in a Float64Array, its integer
     lists handed over to the main thread (transferred), and applied node by node, each place copied once.
   The worker checks its own message before it is sent (checkedSentPatches): the career rebuilt from the basis must be
   exactly the prepared week, else the whole week is sent. */

export type CareerPatch =
    | [path: Array<string | number>, value: unknown]
    | [path: Array<string | number>, keys: string[], kind: 'KEYS']
    | [path: Array<string | number>, spec: { length: number; at: number; from: number; count: number }, kind: 'SHIFT']
    | [path: Array<string | number>, spec: { from: Int32Array }, kind: 'ALIGN'];

const isPlainRecord = (value: object): boolean => {
    const prototype = Object.getPrototypeOf(value);
    return prototype === Object.prototype || prototype === null;
};

const sameKeys = (left: string[], right: string[]): boolean => {
    if (left.length !== right.length) return false;
    for (let index = 0; index < left.length; index++) if (left[index] !== right[index]) return false;
    return true;
};

const hasHoles = (items: unknown[]): boolean => {
    for (let index = 0; index < items.length; index++) if (!(index in items)) return true;
    return false;
};

const sameHoles = (left: unknown[], right: unknown[]): boolean => {
    for (let index = 0; index < left.length; index++) if ((index in left) !== (index in right)) return false;
    return true;
};

/** Exact equality in structuredClone terms: values (Object.is), key order, array holes. */
export const exactlyEqual = (left: unknown, right: unknown): boolean => {
    if (Object.is(left, right)) return true;
    if (!left || !right || typeof left !== 'object' || typeof right !== 'object') return false;
    if (Array.isArray(left) !== Array.isArray(right)) return false;
    if (Array.isArray(left)) {
        const a = left, b = right as unknown[];
        if (a.length !== b.length || !sameHoles(a, b)) return false;
        for (let index = 0; index < a.length; index++) if ((index in a) && !exactlyEqual(a[index], b[index])) return false;
        return true;
    }
    if (!isPlainRecord(left) || !isPlainRecord(right)) return false;
    const a = left as Record<string, unknown>, b = right as Record<string, unknown>;
    const keys = Object.keys(a);
    if (!sameKeys(keys, Object.keys(b))) return false;
    for (const key of keys) if (!exactlyEqual(a[key], b[key])) return false;
    return true;
};

/** The alignment (items put in front, dropped at the end, or the other way round) under which the most items of
 *  `before` reappear unchanged in `after`: after[i] corresponds to before[i - shift] on the overlap. */
const findShift = (before: unknown[], after: unknown[]): { shift: number; at: number; count: number; equal: number } | null => {
    if (before.length < 4 || after.length < 4 || hasHoles(before) || hasHoles(after)) return null;
    const grow = after.length - before.length;
    const candidates = [...new Set([grow, 0, 1, -1, 2, -2, 3, -3, grow + 1, grow - 1, grow + 2, grow - 2])];
    let best: { shift: number; at: number; count: number; equal: number } | null = null;
    for (const shift of candidates) {
        const start = Math.max(0, shift), end = Math.min(after.length, before.length + shift);
        if (end - start < 2) continue;
        // a few samples first, so a wrong alignment costs little
        let sampled = 0, sampleHits = 0;
        for (let step = 0; step < 6; step++) {
            const index = start + Math.floor(((end - start - 1) * step) / 5);
            sampled += 1;
            if (exactlyEqual(after[index], before[index - shift])) sampleHits += 1;
        }
        if (sampleHits * 3 < sampled) continue;
        let equal = 0;
        for (let index = start; index < end; index++) if (exactlyEqual(after[index], before[index - shift])) equal += 1;
        if (!best || equal > best.equal) best = { shift, at: start, count: end - start, equal };
    }
    if (!best || best.equal * 4 < Math.min(before.length, after.length)) return null;
    return { shift: best.shift, at: best.at, count: best.count, equal: best.equal };
};

/** Many changes inside one small flat record: sending it whole is cheaper than one path per change. */
const WHOLE_OBJECT_KEYS = 48;

const isFlatRecord = (record: Record<string, unknown>, keys: string[]): boolean => {
    for (const key of keys) { const value = record[key]; if (value && typeof value === 'object') return false; }
    return true;
};

/** Phase 5 (5-2c): the names that can identify an item of a list. */
const IDENTITY_NAME = /^(id|key|week)$|Id$|Key$/;
const IN_ORDER = 'IN_ORDER' as const;

const identityOf = (item: unknown, names: string[]): string | number | undefined => {
    if (!item || typeof item !== 'object' || Array.isArray(item)) return undefined;
    const record = item as Record<string, unknown>;
    if (names.length === 1) {
        const value = record[names[0]];
        return typeof value === 'string' || typeof value === 'number' ? value : undefined;
    }
    let text = '';
    for (let index = 0; index < names.length; index++) {
        const value = record[names[index]];
        if (typeof value !== 'string' && typeof value !== 'number') return undefined;
        text = index === 0 ? String(value) : text + '\u0001' + String(value);
    }
    return text;
};

/** Phase 5 (5-2c): each item of `after` matched to the item of `before` with the same identity (-1: none), by the first
 *  name (or names together) present in every item of both lists and repeated in neither. IN_ORDER: the same items in the
 *  same places (the element-wise compare is then the right one). Null: no such name. Only lists of plain records. */
const matchByIdentity = (before: unknown[], after: unknown[]): Int32Array | typeof IN_ORDER | null => {
    const sample = after[0] ?? before[0];
    if (!sample || typeof sample !== 'object' || Array.isArray(sample) || !isPlainRecord(sample)) return null;
    const record = sample as Record<string, unknown>;
    const names = Object.keys(record).filter(name => IDENTITY_NAME.test(name) && (typeof record[name] === 'string' || typeof record[name] === 'number'));
    if (!names.length) return null;
    const tries: string[][] = names.map(name => [name]);
    for (let size = 2; size <= Math.min(4, names.length); size++) tries.push(names.slice(0, size));
    if (names.length > 4) tries.push(names);
    for (const keyNames of tries) {
        if (before.length === after.length) {
            // the usual case first, with nothing built: every item where it was
            let inOrder = true;
            for (let index = 0; index < after.length; index++) {
                const identity = identityOf(after[index], keyNames);
                if (identity === undefined || identity !== identityOf(before[index], keyNames)) { inOrder = false; break; }
            }
            if (inOrder) return IN_ORDER;
        }
        const where = new Map<string | number, number>();
        let usable = true;
        for (let index = 0; index < before.length; index++) {
            const identity = identityOf(before[index], keyNames);
            if (identity === undefined || where.has(identity)) { usable = false; break; }
            where.set(identity, index);
        }
        if (!usable) continue;
        const from = new Int32Array(after.length);
        const seen = new Set<string | number>();
        for (let index = 0; index < after.length; index++) {
            const identity = identityOf(after[index], keyNames);
            if (identity === undefined || seen.has(identity)) { usable = false; break; }
            seen.add(identity);
            const match = where.get(identity);
            from[index] = match === undefined ? -1 : match;
        }
        if (usable) return from;
    }
    return null;
};

/** Phase 5 (5-2c): items of `after` that are the very same objects as items of `before` (the diff already treats the same
 *  object as unchanged). Objects only: equal numbers or texts are not told apart this way. */
const matchBySameObject = (before: unknown[], after: unknown[]): { from: Int32Array; same: number } => {
    const where = new Map<object, number>();
    for (let index = before.length - 1; index >= 0; index--) {
        const item = before[index];
        if (item && typeof item === 'object') where.set(item, index);
    }
    const from = new Int32Array(after.length);
    let same = 0;
    for (let index = 0; index < after.length; index++) {
        const item = after[index];
        const match = item && typeof item === 'object' ? where.get(item) : undefined;
        from[index] = match === undefined ? -1 : match;
        if (match !== undefined) same += 1;
    }
    return { from, same };
};

const startsWithRecord = (list: unknown[]): boolean => {
    const first = list[0];
    return Boolean(first) && typeof first === 'object' && !Array.isArray(first);
};

const matchedCount = (from: Int32Array): number => {
    let count = 0;
    for (let index = 0; index < from.length; index++) if (from[index] >= 0) count += 1;
    return count;
};

/** What turns `before` into `after`. Both are private, plain data (no Maps, Sets, Dates or class objects). */
export const diffCareer = (before: unknown, after: unknown): CareerPatch[] => {
    const patches: CareerPatch[] = [];
    const path: Array<string | number> = [];
    const replace = (value: unknown) => { patches.push([path.slice(), value]); };
    /** Phase 5 (5-2c): the array rebuilt from the base's items (from), each matched item patched in its new place. */
    const align = (a: unknown[], b: unknown[], from: Int32Array): void => {
        patches.push([path.slice(), { from }, 'ALIGN']);
        for (let index = 0; index < b.length; index++) {
            path.push(index);
            if (from[index] >= 0) visit(a[from[index]], b[index]);
            else patches.push([path.slice(), b[index]]);
            path.pop();
        }
    };
    const visitArray = (a: unknown[], b: unknown[]): void => {
        const long = a.length >= 2 && b.length >= 2;
        if (long && (startsWithRecord(b) || startsWithRecord(a)) && !hasHoles(a) && !hasHoles(b)) {
            const matched = matchByIdentity(a, b);
            if (matched && matched !== IN_ORDER && matchedCount(matched) >= 2) { align(a, b, matched); return; }
        }
        let elementWiseMark = -1, changed = 0;
        if (a.length === b.length && sameHoles(a, b)) {
            elementWiseMark = patches.length;
            for (let index = 0; index < a.length; index++) {
                if (!(index in a)) continue;
                const mark = patches.length;
                path.push(index); visit(a[index], b[index]); path.pop();
                if (patches.length > mark) changed += 1;
            }
            if (changed * 2 <= a.length) return;
        }
        const shift = findShift(a, b);
        if (!shift || (elementWiseMark >= 0 && shift.shift === 0)) {
            // Phase 5 (5-2c): no single shift: items that are the very same objects keep their place in the new list,
            // when that keeps more items untouched than the element-wise patches do.
            if (long && !hasHoles(a) && !hasHoles(b)) {
                const same = matchBySameObject(a, b);
                if (same.same >= 2 && same.same > (elementWiseMark >= 0 ? a.length - changed : 0) + 2) {
                    if (elementWiseMark >= 0) patches.length = elementWiseMark;
                    align(a, b, same.from);
                    return;
                }
            }
            if (elementWiseMark < 0) replace(b);
            return;
        }
        // Phase 5 (5-2c): a shift that leaves some of its overlap unequal (an item dropped or added in the middle, not at
        // an end): the same objects kept in their new places may keep more items untouched.
        if (shift.equal < shift.count) {
            const same = matchBySameObject(a, b);
            if (same.same >= 2 && same.same > shift.equal + 2) {
                if (elementWiseMark >= 0) patches.length = elementWiseMark;
                align(a, b, same.from);
                return;
            }
        }
        if (elementWiseMark >= 0) patches.length = elementWiseMark;
        // The new array starts with the base's items on the overlap; the rest are filled, the overlap is patched.
        patches.push([path.slice(), { length: b.length, at: shift.at, from: shift.at - shift.shift, count: shift.count }, 'SHIFT']);
        for (let index = 0; index < b.length; index++) {
            path.push(index);
            if (index >= shift.at && index < shift.at + shift.count) visit(a[index - shift.shift], b[index]);
            else patches.push([path.slice(), b[index]]);
            path.pop();
        }
    };
    /** Phase 5 (5-2c): the patches since mark only set numbers (cheap in the table form: no text, 8 bytes each). */
    const onlyNumbersSince = (mark: number): boolean => {
        for (let index = mark; index < patches.length; index++) {
            const patch = patches[index];
            if (patch.length !== 2 || typeof patch[1] !== 'number') return false;
        }
        return true;
    };
    const visit = (left: unknown, right: unknown): void => {
        if (Object.is(left, right)) return;
        if (!left || !right || typeof left !== 'object' || typeof right !== 'object') { replace(right); return; }
        const leftArray = Array.isArray(left), rightArray = Array.isArray(right);
        if (leftArray !== rightArray) { replace(right); return; }
        if (leftArray) { visitArray(left as unknown[], right as unknown[]); return; }
        if (!isPlainRecord(left) || !isPlainRecord(right)) { replace(right); return; }
        const a = left as Record<string, unknown>, b = right as Record<string, unknown>;
        const leftKeys = Object.keys(a), rightKeys = Object.keys(b);
        if (!sameKeys(leftKeys, rightKeys)) {
            // A record that gained, lost or reordered keys (a registry by id): rebuilt in the new key order.
            if (isFlatRecord(b, rightKeys) && rightKeys.length <= WHOLE_OBJECT_KEYS) { replace(right); return; }
            patches.push([path.slice(), rightKeys, 'KEYS']);
            for (const key of rightKeys) {
                path.push(key);
                if (Object.prototype.hasOwnProperty.call(a, key)) visit(a[key], b[key]);
                else patches.push([path.slice(), b[key]]);
                path.pop();
            }
            return;
        }
        const mark = patches.length;
        for (const key of rightKeys) { path.push(key); visit(a[key], b[key]); path.pop(); }
        if (patches.length - mark > Math.max(2, rightKeys.length / 3) && rightKeys.length <= WHOLE_OBJECT_KEYS && isFlatRecord(b, rightKeys)
            && !onlyNumbersSince(mark)) {
            patches.length = mark;
            replace(right);
        }
    };
    visit(before, after);
    return patches;
};

const patchDoesNotFit = (): never => { throw new Error('A week patch does not fit the career it was made for.'); };

const rebuildKeys = (current: object, names: string[]): Record<string, unknown> => {
    const source = current as Record<string, unknown>;
    const rebuilt: Record<string, unknown> = {};
    for (const name of names) rebuilt[name] = Object.prototype.hasOwnProperty.call(source, name) ? source[name] : undefined;
    return rebuilt;
};
const rebuildShift = (current: object, spec: { length: number; at: number; from: number; count: number }): unknown[] => {
    const source = current as unknown[];
    if (!Array.isArray(source) || spec.from < 0 || spec.from + spec.count > source.length) patchDoesNotFit();
    const rebuilt: unknown[] = new Array(spec.length).fill(undefined);
    for (let index = 0; index < spec.count; index++) rebuilt[spec.at + index] = source[spec.from + index];
    return rebuilt;
};
/** Phase 5 (5-2c): item i is the base's item from[i]; a slot whose from is -1 waits for a later patch. */
const rebuildAlign = (current: object, spec: { from: ArrayLike<number> }): unknown[] => {
    const source = current as unknown[];
    const from = spec && spec.from;
    if (!Array.isArray(source) || !from || typeof from.length !== 'number') patchDoesNotFit();
    const rebuilt: unknown[] = new Array(from.length).fill(undefined);
    for (let index = 0; index < from.length; index++) {
        const at = from[index];
        if (at === -1) continue;
        if (!Number.isInteger(at) || at < 0 || at >= source.length) patchDoesNotFit();
        rebuilt[index] = source[at];
    }
    return rebuilt;
};

/** Applies patches to `base` without changing it. Every container on a patched path is copied, once per place in
 *  the tree: an object the base holds in two places gets two copies, because patches describe places (a week may
 *  change the two places differently). */
export const applyCareerPatches = <T>(base: T, patches: readonly CareerPatch[]): T => {
    const fresh = new WeakSet<object>();
    const copyOf = (container: object): object => {
        const copy = Array.isArray(container) ? container.slice() : { ...(container as Record<string, unknown>) };
        fresh.add(copy);
        return copy;
    };
    const box: Record<string, unknown> = { root: base };
    fresh.add(box);
    const fail = () => { throw new Error('A week patch does not fit the career it was made for.'); };
    for (const patch of patches) {
        const path = patch[0];
        // Walk to the holder of the last key, copying every container on the way (the root's holder is `box`).
        let holder = box as Record<string | number, unknown>;
        let key: string | number = 'root';
        for (const step of path) {
            let child = holder[key];
            if (!child || typeof child !== 'object') fail();
            if (!fresh.has(child as object)) { child = copyOf(child as object); holder[key] = child; }
            holder = child as Record<string | number, unknown>;
            key = step;
        }
        if (patch.length === 2) { holder[key] = patch[1]; continue; }
        const current = holder[key];
        if (!current || typeof current !== 'object') fail();
        const rebuilt = patch[2] === 'KEYS' ? rebuildKeys(current as object, patch[1])
            : patch[2] === 'SHIFT' ? rebuildShift(current as object, patch[1])
                : patch[2] === 'ALIGN' ? rebuildAlign(current as object, patch[1])
                    : patchDoesNotFit();
        fresh.add(rebuilt);
        holder[key] = rebuilt;
    }
    return box.root as T;
};

/* Transport: one text per path and two flat lists copy between threads far faster than one small array per
   patch (a late week has about 100,000 patches). '\u001f' never appears in a career key; if it ever did, the
   patches travel unpacked. */
const PATH_SEPARATOR = '\u001f';
export interface PackedCareerPatches { paths: string[]; values: unknown[]; kinds: number[] }
export const packCareerPatches = (patches: readonly CareerPatch[]): PackedCareerPatches | null => {
    const paths: string[] = new Array(patches.length), values: unknown[] = new Array(patches.length), kinds: number[] = new Array(patches.length);
    for (let index = 0; index < patches.length; index++) {
        const patch = patches[index], path = patch[0];
        if (path.length === 0) return null;
        let text = '';
        for (let step = 0; step < path.length; step++) {
            const part = String(path[step]);
            if (part.includes(PATH_SEPARATOR)) return null;
            text = step === 0 ? part : text + PATH_SEPARATOR + part;
        }
        paths[index] = text;
        values[index] = patch[1];
        kinds[index] = patch.length === 2 ? 0 : patch[2] === 'KEYS' ? 1 : patch[2] === 'SHIFT' ? 2 : 3;
    }
    return { paths, values, kinds };
};
export const unpackCareerPatches = (packed: PackedCareerPatches): CareerPatch[] => {
    const patches: CareerPatch[] = new Array(packed.paths.length);
    for (let index = 0; index < packed.paths.length; index++) {
        const path = packed.paths[index].split(PATH_SEPARATOR);
        const kind = packed.kinds[index];
        patches[index] = kind === 0 ? [path, packed.values[index]]
            : kind === 1 ? [path, packed.values[index] as string[], 'KEYS']
                : kind === 2 ? [path, packed.values[index] as { length: number; at: number; from: number; count: number }, 'SHIFT']
                    : [path, packed.values[index] as { from: Int32Array }, 'ALIGN'];
    }
    return patches;
};

/* Phase 5, 5-2c (28 Nov 2026): the table form. Each place a patch touches is a node: its parent node (-1: the career)
   and its name (>= 0: names[code]; < 0: the array index -(code + 1)). A patch is its node (-1: the career itself, e.g.
   KEYS when a week adds or drops one of its top-level names: the packed form cannot say that, so such a week was sent
   whole before 5-2c) and its kind; a number it sets
   is the next of `numbers`, anything else (other values, KEYS names, SHIFT and ALIGN specs) the next of `values`. The
   integer lists and the numbers are handed over (careerTableTransfer), not copied; only names and values are copied. */
export interface CareerPatchTable {
    form: 'TABLE';
    names: string[];
    nodeParent: Int32Array;
    nodeName: Int32Array;
    patchNode: Int32Array;
    /** 0: a number (next of numbers); 1: a value; 2: KEYS; 3: SHIFT; 4: ALIGN (the next of values) */
    patchKind: Uint8Array;
    numbers: Float64Array;
    values: unknown[];
}
export type SentCareerPatches = PackedCareerPatches | CareerPatchTable;
export const isCareerPatchTable = (sent: unknown): sent is CareerPatchTable => Boolean(sent && typeof sent === 'object' && (sent as { form?: unknown }).form === 'TABLE');

const MAX_INDEX = 0x7ffffffe;
/** A record key that is also an array index ('3') is the same place as the index 3: one node for both. */
const CANONICAL_INDEX = /^(0|[1-9][0-9]{0,9})$/;

/** Null when a patch cannot go in the table (a step that is not a key, or a patch at a place that already had a patch
 *  inside it: the table copies each place once, so the diff's order, a place before what is inside it, is required). */
export const encodeCareerTable = (patches: readonly CareerPatch[]): CareerPatchTable | null => {
    const names: string[] = [];
    const nameCodes = new Map<string, number>();
    const nodeParent: number[] = [], nodeName: number[] = [];
    const children: Array<Map<number, number> | undefined> = [];   // by node + 1 (0: the career)
    const hasPatchInside: number[] = [];
    const patchNode = new Int32Array(patches.length), patchKind = new Uint8Array(patches.length);
    const numbers: number[] = [], values: unknown[] = [];
    const codeOf = (step: string | number): number | null => {
        if (typeof step === 'number') return Number.isInteger(step) && step >= 0 && step <= MAX_INDEX ? -(step + 1) : null;
        if (typeof step !== 'string') return null;
        if (CANONICAL_INDEX.test(step)) { const index = Number(step); if (index <= MAX_INDEX) return -(index + 1); }
        let code = nameCodes.get(step);
        if (code === undefined) { code = names.length; names.push(step); nameCodes.set(step, code); }
        return code;
    };
    // consecutive patches share most of their path (the diff walks the career in order): only the rest is looked up
    let lastPath: ReadonlyArray<string | number> = [];
    const lastNodes: number[] = [];
    let careerHasPatchInside = false;
    for (let index = 0; index < patches.length; index++) {
        const patch = patches[index], path = patch[0];
        if (!Array.isArray(path)) return null;
        if (path.length === 0) { if (careerHasPatchInside) return null; } else careerHasPatchInside = true;
        let depth = 0;
        const shared = Math.min(path.length, lastPath.length);
        while (depth < shared && path[depth] === lastPath[depth]) depth += 1;
        let node = depth > 0 ? lastNodes[depth - 1] : -1;
        for (let step = depth; step < path.length; step++) {
            const code = codeOf(path[step]);
            if (code === null) return null;
            let map = children[node + 1];
            if (!map) { map = new Map(); children[node + 1] = map; }
            let child = map.get(code);
            if (child === undefined) {
                child = nodeParent.length;
                nodeParent.push(node); nodeName.push(code); hasPatchInside.push(0);
                map.set(code, child);
            }
            node = child;
            lastNodes[step] = node;
        }
        lastNodes.length = path.length;
        lastPath = path;
        if (node >= 0 && hasPatchInside[node]) return null;
        for (let parent = nodeParent[node]; parent >= 0 && !hasPatchInside[parent]; parent = nodeParent[parent]) hasPatchInside[parent] = 1;
        patchNode[index] = node;
        if (patch.length === 2) {
            const value: unknown = patch[1];
            if (typeof value === 'number') { patchKind[index] = 0; numbers.push(value); }
            else { patchKind[index] = 1; values.push(value); }
        } else {
            patchKind[index] = patch[2] === 'KEYS' ? 2 : patch[2] === 'SHIFT' ? 3 : patch[2] === 'ALIGN' ? 4 : 255;
            if (patchKind[index] === 255) return null;
            values.push(patch[1]);
        }
    }
    return {
        form: 'TABLE', names,
        nodeParent: Int32Array.from(nodeParent), nodeName: Int32Array.from(nodeName),
        patchNode, patchKind, numbers: Float64Array.from(numbers), values,
    };
};

/** What postMessage can hand over instead of copying (the table's lists are unusable here afterwards). */
export const careerTableTransfer = (table: CareerPatchTable): ArrayBuffer[] => [
    table.nodeParent.buffer, table.nodeName.buffer, table.patchNode.buffer, table.patchKind.buffer, table.numbers.buffer,
] as ArrayBuffer[];

/** The same as applyCareerPatches for the same patches: `base` is not changed, every container on a patched place is
 *  copied once for that place, untouched parts stay the very same objects. */
export const applyCareerTable = <T>(base: T, table: CareerPatchTable): T => {
    const { names, nodeParent, nodeName, patchNode, patchKind, numbers, values } = table;
    const nodes = nodeParent.length;
    if (nodeName.length !== nodes || patchKind.length !== patchNode.length) patchDoesNotFit();
    if (patchNode.length === 0) return base;
    const copyOf = (container: object): Record<string | number, unknown> => (
        Array.isArray(container) ? container.slice() : { ...(container as Record<string, unknown>) }
    ) as Record<string | number, unknown>;
    const placed: Array<Record<string | number, unknown> | undefined> = new Array(nodes);
    /** The career as it is now, and whether it is this apply's own copy (only then may patches write into it). */
    let root: unknown = base;
    let rootCopied = false;
    const nameOf = (node: number): string | number => {
        const code = nodeName[node];
        if (code >= 0) { if (code >= names.length) patchDoesNotFit(); return names[code]; }
        return -(code + 1);
    };
    const containerAt = (node: number): Record<string | number, unknown> => {
        if (node === -1) {
            if (!rootCopied) {
                if (!root || typeof root !== 'object') patchDoesNotFit();
                root = copyOf(root as object);
                rootCopied = true;
            }
            return root as Record<string | number, unknown>;
        }
        if (node < -1 || node >= nodes) patchDoesNotFit();
        const known = placed[node];
        if (known) return known;
        const parent = nodeParent[node];
        if (parent >= node) patchDoesNotFit();
        const holder = containerAt(parent);
        const name = nameOf(node);
        const value = holder[name];
        if (!value || typeof value !== 'object') patchDoesNotFit();
        const copy = copyOf(value as object);
        holder[name] = copy;
        placed[node] = copy;
        return copy;
    };
    let nextNumber = 0, nextValue = 0;
    for (let index = 0; index < patchNode.length; index++) {
        const node = patchNode[index];
        if (node < -1 || node >= nodes) patchDoesNotFit();
        if (node === -1) {
            // the career itself: replaced, or reshaped (its top-level names); nothing inside it was patched before this
            const kind = patchKind[index];
            if (kind === 0) { if (nextNumber >= numbers.length) patchDoesNotFit(); root = numbers[nextNumber++]; rootCopied = false; continue; }
            if (nextValue >= values.length) patchDoesNotFit();
            const value = values[nextValue++];
            if (kind === 1) { root = value; rootCopied = false; continue; }
            if (!root || typeof root !== 'object') patchDoesNotFit();
            root = kind === 2 ? rebuildKeys(root as object, value as string[])
                : kind === 3 ? rebuildShift(root as object, value as { length: number; at: number; from: number; count: number })
                    : kind === 4 ? rebuildAlign(root as object, value as { from: Int32Array })
                        : patchDoesNotFit();
            rootCopied = true;
            continue;
        }
        const holder = containerAt(nodeParent[node]);
        const name = nameOf(node);
        const kind = patchKind[index];
        if (kind === 0) {
            if (nextNumber >= numbers.length) patchDoesNotFit();
            holder[name] = numbers[nextNumber++];
            placed[node] = undefined;
            continue;
        }
        if (nextValue >= values.length) patchDoesNotFit();
        const value = values[nextValue++];
        if (kind === 1) { holder[name] = value; placed[node] = undefined; continue; }
        const current = holder[name];
        if (!current || typeof current !== 'object') patchDoesNotFit();
        const rebuilt = kind === 2 ? rebuildKeys(current as object, value as string[])
            : kind === 3 ? rebuildShift(current as object, value as { length: number; at: number; from: number; count: number })
                : kind === 4 ? rebuildAlign(current as object, value as { from: Int32Array })
                    : patchDoesNotFit();
        holder[name] = rebuilt;
        placed[node] = rebuilt as Record<string | number, unknown>;
    }
    if (nextNumber !== numbers.length || nextValue !== values.length) patchDoesNotFit();
    return root as T;
};

/** The main thread's side: either form. */
export const applySentCareerPatches = <T>(base: T, sent: SentCareerPatches): T => (
    isCareerPatchTable(sent) ? applyCareerTable(base, sent) : applyCareerPatches(base, unpackCareerPatches(sent))
);

/** Phase 5 (5-2c), the worker's side: the week's patches as they will be sent (the table, else the packed form), checked
 *  first: the career rebuilt from the basis with them must be exactly the prepared week. Null (and a problem) when they
 *  cannot be made or do not pass: the whole week is sent then. */
export const checkedSentPatches = (
    basis: unknown,
    prepared: unknown,
    diff: (before: unknown, after: unknown) => CareerPatch[] = diffCareer,
): { sent: SentCareerPatches | null; problem: string | null; form: 'TABLE' | 'PACKED' | null; patches: number } => {
    let patches: CareerPatch[];
    try { patches = diff(basis, prepared); } catch (error) {
        return { sent: null, problem: `diff: ${error instanceof Error ? error.message : String(error)}`, form: null, patches: 0 };
    }
    const table = encodeCareerTable(patches);
    const sent: SentCareerPatches | null = table ?? packCareerPatches(patches);
    if (!sent) return { sent: null, problem: null, form: null, patches: patches.length };
    const form = table ? 'TABLE' as const : 'PACKED' as const;
    try {
        const rebuilt = table ? applyCareerTable(basis, table) : applyCareerPatches(basis, patches);
        if (!exactlyEqual(rebuilt, prepared)) return { sent: null, problem: 'the patches did not rebuild the prepared week', form, patches: patches.length };
    } catch (error) {
        return { sent: null, problem: `apply: ${error instanceof Error ? error.message : String(error)}`, form, patches: patches.length };
    }
    return { sent, problem: null, form, patches: patches.length };
};
