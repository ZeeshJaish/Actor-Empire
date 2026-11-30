/* Phase 5 (28 Nov 2026), 5-1a and 5-2a of performance/2026-11-28-phase5/PLAN.md.
   5-2a: an NPC changed in place goes to the main thread as the fields that changed (npcFieldChanges), and the main thread's
   list then holds exactly the worker's list (applyNpcChangesTo), the same as when every changed NPC went whole. Checked on
   the game's own NPC list with every kind of change a week makes (net worth, nested objects, a field added or removed, a
   replaced entry, new entries, a shorter list, a drawn face, NaN / -0 / holes), exact (structured-clone terms, key order).
   5-1a: the tap's choice (tapDecision) for a week still being prepared: wait only when it is expected to be taken before
   the main thread could play the week. */
import { NPC_DATABASE } from '../services/npcLogic';
import { applyNpcChangesTo, npcChangesSince, npcFieldChanges, sameValueDeep, snapshotNpcDatabase } from '../services/weekAhead/weekAheadEngine';
import { tapDecision, TAP_WAIT_FACTOR, tapTakeCostMs } from '../services/weekAhead/weekAheadClient';

let pass = 0, fail = 0;
const check = (name: string, ok: boolean, detail?: unknown) => {
    if (ok) pass++; else fail++;
    console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${detail === undefined ? '' : ' ' + JSON.stringify(detail).slice(0, 300)}`);
};
const list = NPC_DATABASE as unknown as Record<string, unknown>[];
const original = list.slice();
const originalContents = structuredClone(list);

/* the main thread's list before the week: the same data, its own objects */
const freshMain = (): Record<string, unknown>[] => structuredClone(originalContents);
const putBack = () => { list.length = 0; for (let i = 0; i < original.length; i++) { const o = original[i]; for (const k of Object.keys(o)) delete o[k]; Object.assign(o, structuredClone(originalContents[i])); list.push(o); } };
const exactSame = (a: unknown[], b: unknown[]) => a.length === b.length && a.every((x, i) => sameValueDeep(x, b[i]));

/* a week, as the worker's code would change the list in place */
const weekOn = (variant: number) => {
    for (let i = 0; i < list.length; i++) {
        const npc = list[i];
        if (typeof npc.netWorth === 'number') npc.netWorth = (npc.netWorth as number) * 1.01 + variant;
        else npc.netWorth = 1000 + i;
    }
    const n = list.length;
    (list[3] as any).stats = { ...(((list[3] as any).stats) || {}), weekNote: `w${variant}` };
    (list[5] as any).addedThisWeek = { at: variant, tags: ['a', 'b'] };   // a key added: goes whole
    delete (list[7] as any).netWorth;                                     // a key removed: goes whole
    (list[9] as any).oddValue = NaN; (list[10] as any).oddValue2 = -0;  // new keys: whole
    if ('avatar' in list[11]) (list[11] as any).avatar = `drawn-face-${variant}`; else (list[11] as any).netWorth = 42 + variant;
    (list[12] as any).history = [1, , 3];                                   // a hole (new key: whole)
    list[15] = { ...structuredClone(list[15]), replaced: true };         // a replaced entry
    list.push({ id: `new-npc-${variant}`, name: 'New Person', netWorth: 5 });
    return n;
};

const run = (variant: number, shorten: boolean) => {
    putBack();
    const main = freshMain();
    const snapshot = snapshotNpcDatabase();
    weekOn(variant);
    if (shorten) list.length = list.length - 3;
    const changes = npcChangesSince(snapshot);
    const fields = npcFieldChanges(changes, snapshot);
    const mainWhole = freshMain();
    applyNpcChangesTo(mainWhole, changes, list.length);
    applyNpcChangesTo(main, fields, list.length);
    const label = `5-2a week ${variant}${shorten ? ' (list shortened)' : ''}`;
    check(`${label}: the main thread's list equals the worker's after the field changes (exact)`, exactSame(main, list));
    check(`${label}: and equals the list the old whole-NPC changes make`, exactSame(main, mainWhole));
    const kinds = { fields: fields.filter(c => c[2] === 'FIELDS').length, whole: fields.filter(c => c[2] === true).length, replaced: fields.filter(c => c[2] === false).length };
    const kb = (x: unknown) => Math.round(JSON.stringify(x).length / 1024);
    console.log(`   ${label}: ${changes.length} NPCs changed: ${kinds.fields} as fields, ${kinds.whole} whole (keys changed), ${kinds.replaced} replaced or new; ${kb(changes)} KB -> ${kb(fields)} KB`);
    check(`${label}: an NPC whose keys changed goes whole`, fields.some(c => c[0] === 5 && c[2] === true) && fields.some(c => c[0] === 7 && c[2] === true));
    check(`${label}: a replaced entry and a new one go whole, not as fields`, fields.some(c => c[0] === 15 && c[2] === false) && (shorten || fields.some(c => c[0] === list.length - 1 && c[2] === false)));
    check(`${label}: an NPC whose net worth alone moved goes as that one field`, fields.some(c => c[0] === 20 && c[2] === 'FIELDS' && Object.keys(c[1] as object).join() === 'netWorth'));
    check(`${label}: the field changes are smaller`, kb(fields) < kb(changes) / 2, { whole: kb(changes), fields: kb(fields) });
};
check('the game has an NPC list to test on', list.length > 100, { npcs: list.length });
run(1, false); run(2, false); run(3, true);
/* the same fields applied to the main thread's own objects: an entry object stays the same object (other lists point at it) */
{
    putBack();
    const snapshot = snapshotNpcDatabase();
    const mainObjects = freshMain(); const kept = mainObjects.slice();
    weekOn(4);
    const fields = npcFieldChanges(npcChangesSince(snapshot), snapshot);
    applyNpcChangesTo(mainObjects, fields, list.length);
    check('5-2a: an NPC changed as fields keeps its object (lists made at load still point at it)', mainObjects[20] === kept[20] && mainObjects[3] === kept[3]);
}
/* exactness of the compare itself */
check('sameValueDeep tells -0 from 0, and NaN equals NaN', !sameValueDeep(-0, 0) && sameValueDeep(NaN, NaN));
check('sameValueDeep tells a hole from undefined, and key order', !sameValueDeep([1, , 3], [1, undefined, 3]) && !sameValueDeep({ a: 1, b: 2 }, { b: 2, a: 1 }));
putBack();

/* 5-1a: the tap's choice */
const main = 20000;
const d = (elapsed: number, worker?: number, m: number | undefined = main) => tapDecision(elapsed, { mainWeekMs: m, workerWeekMs: worker });
check('5-1a: right after opening (the worker just started, slower than the main thread): stop it and play the week', !d(0, 28000).wait);
check('5-1a: the worker nearly done: wait for it', d(25000, 28000).wait && d(25000, 28000).capMs > 0);
check('5-1a: the worker half way, its rest + taking it longer than the main thread: stop it', !d(10000, 28000).wait);
check('5-1a: the worker faster than the main thread and half way: wait', d(5000, 16000).wait);
check('5-1a: the worker\'s time not known: stop it (never a double week)', !d(1000, undefined).wait);
check('5-1a: the main-path week not known: stop it', !tapDecision(1000, { mainWeekMs: undefined, workerWeekMs: 5000 }).wait);
{
    const x = d(25000, 28000);
    check('5-1a: a wait is capped near the worker\'s expected rest (not the slot\'s whole week + 0.5 s)', x.capMs === Math.round(3000 * 1.5 + 1000), x);
    check('5-1a: the rule is rest x 1.25 + taking it < the main-path week', TAP_WAIT_FACTOR === 1.25 && tapTakeCostMs(20000) === 1600 && tapTakeCostMs(1000) === 500);
}
console.log(`WEEK-AHEAD-PHASE5: ${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
