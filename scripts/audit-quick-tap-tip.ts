/* 30 Nov 2026: the read-then-tap tip (services/quickTapTip.ts). It drops only after a slow week a quick tap played itself
   while Week Ahead runs, never when something else takes the screen, at most once a session, 3 times a phone, 10 min apart. */
const store = new Map<string, string>();
(globalThis as any).localStorage = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => { store.set(k, String(v)); }, removeItem: (k: string) => { store.delete(k); } };
const tip = await import('../services/quickTapTip');
let pass = 0, fail = 0;
const check = (name: string, ok: boolean) => { if (ok) pass++; else fail++; console.log(`${ok ? 'PASS' : 'FAIL'} ${name}`); };
const base = (): any => ({ weekAheadOn: true, readingMs: 800, preparedAtTap: false, reopenUsed: false, weekMs: 9_000, somethingElseShows: false });
check('A a quick tap and a slow week with Week Ahead on: worth a tip', tip.isQuickTapWorthATip(base()));
const no: Array<[string, (w: any) => void]> = [
    ['Week Ahead off (waiting would not help)', w => { w.weekAheadOn = false; }],
    ['the first week since the open', w => { w.readingMs = null; }],
    ['the player read for 3 s or more', w => { w.readingMs = 3_000; }],
    ['a week was ready at the tap', w => { w.preparedAtTap = true; }],
    ['the week from disk was used', w => { w.reopenUsed = true; }],
    ['a quick week (under 3 s)', w => { w.weekMs = 2_999; }],
    ['the break ad or a prompt comes next', w => { w.somethingElseShows = true; }],
];
for (const [name, change] of no) { const w = base(); change(w); check(`A no tip: ${name}`, !tip.isQuickTapWorthATip(w)); }
const t0 = 1_000_000_000_000;
check('B first show', tip.takeQuickTapTip(base(), t0));
check('B not twice in one session', !tip.takeQuickTapTip(base(), t0 + 60 * 60 * 1000));
tip.resetQuickTapTipSessionForTests();
check('B a new session but within 10 min: no', !tip.takeQuickTapTip(base(), t0 + 9 * 60 * 1000));
check('B a new session after 10 min: shows (2)', tip.takeQuickTapTip(base(), t0 + 11 * 60 * 1000));
tip.resetQuickTapTipSessionForTests();
check('B third show', tip.takeQuickTapTip(base(), t0 + 30 * 60 * 1000));
tip.resetQuickTapTipSessionForTests();
check('B never a fourth time', !tip.takeQuickTapTip(base(), t0 + 24 * 60 * 60 * 1000));
check('B counted on the phone', tip.readQuickTapTipMemory().shows === 3);
store.set('actorEmpire.quickTapTip.v1', '{broken');
tip.resetQuickTapTipSessionForTests();
check('C a broken memory reads as none and the tip still works', tip.readQuickTapTipMemory().shows === 0 && tip.takeQuickTapTip(base(), t0 + 48 * 60 * 60 * 1000));
(globalThis as any).localStorage = { getItem: () => { throw new Error('blocked'); }, setItem: () => { throw new Error('blocked'); } };
tip.resetQuickTapTipSessionForTests();
check('C blocked storage never throws', (() => { try { tip.takeQuickTapTip(base(), t0); return true; } catch { return false; } })());
console.log(`QUICK-TAP-TIP: ${pass} pass, ${fail} fail`);
if (fail) process.exit(1);
