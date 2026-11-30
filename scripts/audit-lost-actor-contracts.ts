/* 24 Nov 2026: a contract whose generated actor the old 240-actor trim (up to 1.0.25) lost for good is closed once at
   load, so its upkeep stops. Everything else, every career whose actors can still come back, stays exactly as it was. */
import assert from 'node:assert/strict';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { INITIAL_PLAYER } from '../types';
import { generateNewUnknowns, NPC_DATABASE } from '../services/npcLogic';
import { createBusiness } from '../services/businessLogic';
import { createContract } from '../services/talentService';
import { migratePlayerSave, migratePlayerSaveReportingRepairs } from '../services/saveMigration';
import { StudioPage } from '../views/StudioPage';
import { closeLostActorContracts, findLostContractActorIds } from '../services/npcRetention';
import { settleTalentContractWeek } from '../services/talentRoster';

const LOST = 'npc_rnd_new_3_1775270614681';
const OLD_SESSION = 'npc_rnd_35_1778508648981';
const BUILTIN_IDS = new Set(NPC_DATABASE.map(npc => npc.id));

const fixture = (npcId = LOST, options: { paymentMode?: 'UPFRONT' | 'WEEKLY_INSTALLMENTS' } = {}) => {
    const p = structuredClone(INITIAL_PLAYER); p.age = 30; p.currentWeek = 20; p.money = 2e9;
    const studio = createBusiness('Lost QA', 'PRODUCTION_HOUSE', 'MAJOR_STUDIO', { quality: 'STANDARD', pricing: 'MARKET', marketing: 'LOW' }, '🎬', 20);
    studio.balance = 1e9; p.businesses = [studio];
    const c = { ...createContract(npcId, 'MOVIE_DEAL', options.paymentMode || 'UPFRONT', 6, 9_000_000, 9546, 4), studioId: studio.id };
    delete (c as any).accountingVersion;
    p.studio.talentRoster = [c]; studio.studioState!.talentRoster = [c];
    const filler = generateNewUnknowns(1)[0];
    p.flags.extraNPCs = [{ ...filler, id: 'npc_rnd_new_0_1790000000000', name: 'Someone Else' }];
    p.pastProjects = [{ id: 'old-film', castList: [{ actorId: npcId, name: 'Kai Wolf' }] } as any];
    return { p, studio, c };
};
const rosterOf = (p: any) => [...(p.studio?.talentRoster || []), ...p.businesses.flatMap((b: any) => b.studioState?.talentRoster || [])];
const render = (p: any, studioId: string) => renderToStaticMarkup(React.createElement(StudioPage, { player: p, studioId, onBack: () => {}, onUpdatePlayer: () => {} })).replace(/<!--.*?-->/g, '');

const cases: Array<[string, () => void]> = [];

cases.push(['a lost generated actor: the contract closes at load, in every roster copy, and the card says why', () => {
    const { p, studio, c } = fixture();
    const before = render(migratePlayerSave(structuredClone(p), { fromScreen: true }), studio.id);
    assert.ok(before.includes('Profile unavailable'), 'a screen update does not run load repairs');
    let repaired = false;
    const next = migratePlayerSave(structuredClone(p), { onRepair: () => { repaired = true; } });
    assert.equal(repaired, true, 'the open saves the closure');
    const copies = rosterOf(next).filter((x: any) => x.npcId === LOST);
    assert.ok(copies.length >= 2 && copies.every((x: any) => x.status === 'TERMINATED'));
    assert.deepEqual(copies.map((x: any) => x.moviesRemaining), copies.map(() => 6), 'the record of films left is kept');
    const closure = next.flags.lostActorContractClosures[c.id];
    assert.equal(closure.npcId, LOST); assert.equal(closure.name, 'Kai Wolf'); assert.equal(closure.maintenanceFee, 9546);
    assert.equal(next.money, migratePlayerSave(structuredClone(p), { fromScreen: true }).money, 'no money moves at load');
    const html = render(next, studio.id);
    assert.ok(html.includes('Actor left the industry') && html.includes('Kai Wolf') && html.includes('Contract terminated'));
    assert.ok(!html.includes('Restore a verified backup'));
    assert.ok(html.includes('$0/wk Upkeep'));
}]);

cases.push(['after the closure the weekly upkeep is 0 and a paid-up contract leaves the roster', () => {
    const { p } = fixture();
    const next = migratePlayerSave(p);
    const closed = rosterOf(next).find((x: any) => x.npcId === LOST);
    const settled = settleTalentContractWeek(closed, 30 * 52 + 21);
    assert.equal(settled.maintenance, 0); assert.equal(settled.installment, 0);
}]);

cases.push(['a lost actor on installments: upkeep stops, installments still owed are left as they are', () => {
    const { p } = fixture(LOST, { paymentMode: 'WEEKLY_INSTALLMENTS' });
    const next = migratePlayerSave(p);
    const closed = rosterOf(next).find((x: any) => x.npcId === LOST);
    assert.equal(closed.status, 'TERMINATED');
    const settled = settleTalentContractWeek(closed, 30 * 52 + 21);
    assert.equal(settled.maintenance, 0); assert.ok(settled.installment > 0);
}]);

cases.push(['an old-session built-in unknown id (before #311) counts as lost too', () => {
    const { p } = fixture(OLD_SESSION);
    assert.deepEqual([...findLostContractActorIds(migratePlayerSave(p, { fromScreen: true }), BUILTIN_IDS)], [OLD_SESSION]);
}]);

cases.push(['a subsidiary studio contract with a lost actor closes in that studio', () => {
    const { p, studio, c } = fixture();
    const sub = createBusiness('Sub QA', 'PRODUCTION_HOUSE', 'MAJOR_STUDIO', { quality: 'STANDARD', pricing: 'MARKET', marketing: 'LOW' }, '🎬', 20);
    const subContract = { ...c, id: `contract_${OLD_SESSION}_1778508731345`, npcId: OLD_SESSION, studioId: sub.id };
    sub.studioState!.talentRoster = [subContract]; p.businesses = [studio, sub];
    const next = closeLostActorContracts(p as any, BUILTIN_IDS);
    assert.equal(next.businesses[1].studioState!.talentRoster[0].status, 'TERMINATED');
}]);

/* Careers that must stay exactly as they were: the very same object comes back. */
const untouched = (label: string, edit: (f: ReturnType<typeof fixture>) => void, npcId = LOST, ids: ReadonlySet<string> = BUILTIN_IDS) => {
    cases.push([`untouched: ${label}`, () => {
        const f = fixture(npcId); edit(f);
        assert.equal(closeLostActorContracts(f.p as any, ids), f.p);
    }]);
};
untouched('the actor is among the saved actors', f => { f.p.flags.extraNPCs.push({ ...f.p.flags.extraNPCs[0], id: LOST, name: 'Kai Wolf' }); });
untouched('the contract has a full snapshot of the actor', f => {
    const snap = { ...generateNewUnknowns(1)[0], id: LOST, name: 'Kai Wolf' };
    f.p.studio.talentRoster = [{ ...f.c, actorSnapshot: JSON.parse(JSON.stringify(snap)) } as any];
});
untouched('a celebrity contract whose profile is missing', () => {}, 'celeb_act_4');
untouched('a pack actor whose pack is not loaded', () => {}, 'mod_actor_united_states_21');
untouched('a music debut actor', () => {}, 'music_npc_artist_7');
untouched('a built-in unknown with its fixed id, even if missing from the catalogue', () => {}, 'npc_rnd_5_1700000000000', new Set());
untouched('a dynasty member', f => { f.p.flags.dynastyCareer = { members: { heir_1: { npcId: LOST, status: 'ALIVE' } } }; });
untouched('a deceased dynasty member', f => { f.p.flags.dynastyCareer = { members: { [LOST]: { status: 'DECEASED' } } }; });
untouched('someone in the player\'s relationships', f => { f.p.relationships = [{ id: LOST, name: 'Kai Wolf' } as any]; });
untouched('no saved-actor list at all (cannot judge)', f => { delete f.p.flags.extraNPCs; });
untouched('the contract is already used up', f => { f.p.studio.talentRoster = [{ ...f.c, moviesRemaining: 0, status: 'EXPIRED' }]; f.studio.studioState!.talentRoster = []; });
untouched('the contract was already terminated', f => { f.p.studio.talentRoster = [{ ...f.c, status: 'TERMINATED' }]; f.studio.studioState!.talentRoster = []; });

cases.push(['a career with no lost actor: the open reports no repair for it', () => {
    const { p } = fixture(); p.flags.extraNPCs.push({ ...p.flags.extraNPCs[0], id: LOST, name: 'Kai Wolf' });
    const a = migratePlayerSaveReportingRepairs(structuredClone(p));
    assert.equal(a.player.flags.lostActorContractClosures, undefined);
    assert.ok(rosterOf(a.player).every((x: any) => x.status === 'ACTIVE'));
}]);

cases.push(['closing is once: a second open changes nothing and reports no repair', () => {
    const { p } = fixture();
    const once = migratePlayerSave(p);
    const twice = migratePlayerSaveReportingRepairs(JSON.parse(JSON.stringify(once)));
    assert.equal(twice.repaired, false);
    assert.deepEqual(twice.player.flags.lostActorContractClosures, once.flags.lostActorContractClosures);
}]);

let failed = 0;
for (const [name, run] of cases) {
    try { run(); console.log(`PASS ${name}`); }
    catch (error: any) { failed += 1; console.log(`FAIL ${name}\n  ${error?.message}`); }
}
console.log(`${cases.length - failed}/${cases.length} passed`);
if (failed) process.exit(1);
