/* 29 Nov 2026: an installed country pack's actors stay in the save (npcRetention.ts), and the load / screen update makes
   only the missing ones (createMissingGlobalActorPackNPCs). Before: the save kept them only inside the 360 most recent
   others, and the next load or screen update made the dropped ones again with new random numbers (ver, 17 packs: 405 of
   them at every save). Study: ae marketing/performance/2026-11-28-phase5/PLAN.md, "Pack NPC re-roll".
   Run: npm run audit:pack-actors-kept */
import { readFileSync } from 'node:fs';
import { INITIAL_PLAYER } from '../types';
import { migratePlayerSave } from '../services/saveMigration';
import { prepareVerifiedPlayerForPersistence } from '../services/savePreparation';
import { prepareExternalPlayerUpdateForUi, prepareProcessedWeekForUi } from '../services/playerUiState';
import { GLOBAL_ACTOR_PACKS, createGlobalActorPackNPCs } from '../services/npcLogic';
import { isInstalledPackActorId, retainReferencedNpcProfiles } from '../services/npcRetention';
import { processGameWeek } from '../services/gameLoop';

let pass = 0, fail = 0;
const check = (name: string, ok: boolean, detail = '') => {
    if (ok) { pass++; console.log(`PASS ${name}`); } else { fail++; console.log(`FAIL ${name}${detail ? ` (${detail})` : ''}`); }
};
const ids = (p: any): string[] => (p?.flags?.extraNPCs || []).map((n: any) => String(n.id));
const packIdsOf = (packs: string[]) => new Set(packs.flatMap(id => createGlobalActorPackNPCs(id).map(n => n.id)));
const json = (v: unknown) => JSON.stringify(v);
const packActors = (p: any, wanted: Set<string>) => (p?.flags?.extraNPCs || []).filter((n: any) => wanted.has(String(n.id)));

const PACKS = GLOBAL_ACTOR_PACKS.slice(0, 8).map(p => p.id);
const wanted = packIdsOf(PACKS);
const career = (extra: any[] = [], packs = PACKS): any => {
    const p: any = structuredClone(INITIAL_PLAYER);
    p.age = 40; p.currentWeek = 10; p.money = 50_000_000;
    p.flags = { ...p.flags, enabledGlobalActorPacks: [...packs], modHistory: packs.map(id => ({ id: `mod-${id}`, type: 'GLOBAL_ACTOR_PACK', packId: id, enabledAtAge: 30, enabledAtWeek: 1 })), extraNPCs: extra };
    return p;
};
const save = (p: any, reason: any = 'PROCESS_WEEK') => prepareVerifiedPlayerForPersistence(p, reason, {}).player as any;
const unknownActor = (i: number) => ({ ...createGlobalActorPackNPCs(GLOBAL_ACTOR_PACKS[20].id)[0], id: `audit_unknown_${i}`, name: `Audit Unknown ${i}`, handle: `@auditunknown${i}` });

const main = async () => {
    // K0: the id test
    const p0 = career([], ['united_states']);
    check('K0 a profile of an installed pack is recognised', isInstalledPackActorId(p0, 'mod_actor_united_states_3'));
    check('K0 another pack, a broken number, an empty pack are not', !isInstalledPackActorId(p0, 'mod_actor_united_kingdom_3') && !isInstalledPackActorId(p0, 'mod_actor_united_states_x') && !isInstalledPackActorId(p0, 'mod_actor__3') && !isInstalledPackActorId(p0, 'npc_3') && !isInstalledPackActorId(p0, 7));
    check(`K0 the audit's packs hold more actors than the 360 places (${wanted.size})`, wanted.size > 360);

    // K1, K2: the load makes every installed pack actor; the save keeps every one
    const loaded = migratePlayerSave(career());
    check(`K1 the load makes every installed pack actor (${packActors(loaded, wanted).length} of ${wanted.size})`, packActors(loaded, wanted).length === wanted.size);
    const saved = save(loaded, 'IMPORT');
    check(`K2 the save keeps every installed pack actor (${packActors(saved, wanted).length} of ${wanted.size})`, packActors(saved, wanted).length === wanted.size);

    // K3: screen updates and a load make none again: the same numbers
    const shown = prepareProcessedWeekForUi(saved);
    const s1 = prepareExternalPlayerUpdateForUi(shown), s2 = prepareExternalPlayerUpdateForUi(s1), s1b = prepareExternalPlayerUpdateForUi(shown);
    check('K3 two screen updates of the same career give the same pack actors', json(packActors(s1, wanted)) === json(packActors(s1b, wanted)) && json(packActors(s1, wanted)) === json(packActors(s2, wanted)));
    check('K3 a screen update keeps the saved numbers', json(packActors(s1, wanted)) === json(packActors(saved, wanted)));
    const reloaded = migratePlayerSave(structuredClone(saved));
    check('K3 a load keeps the saved numbers', json(packActors(reloaded, wanted)) === json(packActors(saved, wanted)));

    // K4: a grown actor keeps its growth through save and load
    const grown = structuredClone(saved);
    const star = grown.flags.extraNPCs.find((n: any) => wanted.has(n.id));
    star.stats.fame = 99.5; star.stats.talent = 97;
    const grownBack = migratePlayerSave(structuredClone(save(grown)));
    const back = grownBack.flags.extraNPCs.find((n: any) => n.id === star.id);
    check('K4 a pack actor\'s grown numbers survive the save and a load', back?.stats?.fame === 99.5 && back?.stats?.talent === 97);

    // K5: the other actors keep their 360 places
    const many = career(Array.from({ length: 400 }, (_, i) => unknownActor(i)));
    const manySaved = save(migratePlayerSave(many), 'IMPORT');
    const others = ids(manySaved).filter(id => id.startsWith('audit_unknown_'));
    check(`K5 the other actors keep 360 places beside the pack (${others.length})`, others.length === 360 && others[0] === 'audit_unknown_40');
    check('K5 and every installed pack actor stays too', packActors(manySaved, wanted).length === wanted.size);

    // K6: a pack no longer installed is trimmed as before
    const notInstalled = career(createGlobalActorPackNPCs(GLOBAL_ACTOR_PACKS[9].id).concat(createGlobalActorPackNPCs(GLOBAL_ACTOR_PACKS[10].id), createGlobalActorPackNPCs(GLOBAL_ACTOR_PACKS[11].id), createGlobalActorPackNPCs(GLOBAL_ACTOR_PACKS[12].id), createGlobalActorPackNPCs(GLOBAL_ACTOR_PACKS[13].id), createGlobalActorPackNPCs(GLOBAL_ACTOR_PACKS[14].id), createGlobalActorPackNPCs(GLOBAL_ACTOR_PACKS[15].id)), []);
    const before = notInstalled.flags.extraNPCs.length;
    const trimmed = retainReferencedNpcProfiles(notInstalled, notInstalled.flags.extraNPCs, 360);
    check(`K6 a pack not installed keeps only the 360 places (${before} -> ${trimmed.length})`, before > 360 && trimmed.length === 360);

    // K7: a deceased pack actor is not made again and not kept
    const dead = [...wanted][5];
    const deadCareer = structuredClone(saved);
    deadCareer.flags.extraNPCs = deadCareer.flags.extraNPCs.filter((n: any) => n.id !== dead);
    deadCareer.flags.dynastyCareer = { members: { [dead]: { npcId: dead, status: 'DECEASED' } } };
    const deadLoaded = migratePlayerSave(deadCareer);
    check('K7 the load does not make a deceased pack actor again', !ids(deadLoaded).includes(dead));
    const deadKept = structuredClone(saved);
    deadKept.flags.dynastyCareer = { members: { [dead]: { npcId: dead, status: 'DECEASED' } } };
    check('K7 the save does not keep a deceased pack actor', !retainReferencedNpcProfiles(deadKept, deadKept.flags.extraNPCs, 360).some(n => n.id === dead));

    // K8: an old trimmed save: the first load fills the missing ones once, then the save keeps them and later loads make none
    const old = structuredClone(saved);
    const keep = new Set([...wanted].slice(0, 200));
    old.flags.extraNPCs = old.flags.extraNPCs.filter((n: any) => !wanted.has(n.id) || keep.has(n.id));
    const first = migratePlayerSave(old);
    const firstSaved = save(first);
    const second = migratePlayerSave(structuredClone(firstSaved));
    check(`K8 an old trimmed save gets every pack actor at its first load (${packActors(first, wanted).length})`, packActors(first, wanted).length === wanted.size);
    check('K8 the actors it kept keep their numbers', json(packActors(first, keep)) === json(packActors(old, keep)));
    check('K8 the next load makes none again', json(packActors(second, wanted)) === json(packActors(firstSaved, wanted)));

    // K9: a screen update of a full career makes no pack profile (no dice thrown for one)
    const realRandom = Math.random;
    let draws = 0;
    Math.random = () => { draws++; return realRandom(); };
    const countDraws = (p: any) => { draws = 0; prepareExternalPlayerUpdateForUi(p); return draws; };
    const full = prepareProcessedWeekForUi(saved);
    const off = prepareProcessedWeekForUi({ ...saved, flags: { ...saved.flags, enabledGlobalActorPacks: [] } });
    const oneMissing = prepareProcessedWeekForUi({ ...saved, flags: { ...saved.flags, extraNPCs: saved.flags.extraNPCs.filter((n: any) => n.id !== [...wanted][0]) } });
    const dFull = countDraws(full), dOff = countDraws(off), dOne = countDraws(oneMissing);
    Math.random = realRandom;
    check(`K9 a full career's screen update makes no pack profile (dice ${dFull}, packs off ${dOff})`, dFull === dOff);
    check(`K9 one missing actor: only that one is made (dice ${dOne - dFull} more)`, dOne > dFull && dOne - dFull < 60);

    // K10: the week's own trims keep them, and so does the save after it
    const weekIn = structuredClone(prepareExternalPlayerUpdateForUi(prepareProcessedWeekForUi(manySaved)));
    let played: any = weekIn;
    for (let w = 0; w < 3; w++) played = (await processGameWeek(played, {})).player;
    check(`K10 three weeks keep every installed pack actor (${packActors(played, wanted).length})`, packActors(played, wanted).length === wanted.size);
    check('K10 and the save after them', packActors(save(played), wanted).length === wanted.size);

    // K11: the shape other audits read
    const migrationSource = readFileSync('services/saveMigration.ts', 'utf8');
    check('K11 the migration still reads the installed packs (audit-mod-talent-supplement)', migrationSource.includes('enabledGlobalActorPacks.flatMap'));

    console.log(`\npack-actors-kept: ${pass} passed, ${fail} failed`);
    if (fail) process.exit(1);
};
void main().catch(error => { console.log('FAIL audit crashed', error); process.exit(1); });
