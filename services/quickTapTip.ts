/* 30 Nov 2026 (Zeesh): players who tap Age Up the moment a week shows feel the week is still slow; players who read first get
   a week Week Ahead prepared, which opens in about a second (Redmi: a 3-5 s read). So after a slow week that a quick tap
   played itself, a small tip drops from the top: give the week a few seconds. It never covers the screen, it goes by
   itself, and it is rare: at most once per app session, at most 3 times on a phone, and never within 10 minutes of the last.

   Shown only when waiting would have helped: Week Ahead is on for this career on this device (otherwise there is nothing
   to wait for), the tap came quickly, nothing was prepared at the tap, and the week took long enough to notice. */

export const QUICK_TAP_TIP_RULES = {
    /** a tap this soon after the week showed is a quick tap */
    quickTapMs: 3_000,
    /** a week shorter than this is not worth a tip */
    slowWeekMs: 3_000,
    maxShows: 3,
    minGapMs: 10 * 60 * 1000,
    /** how long it stays */
    visibleMs: 7_000,
} as const;

const STORAGE_KEY = 'actorEmpire.quickTapTip.v1';

export interface QuickTapWeek {
    /** Week Ahead runs for this career on this device */
    weekAheadOn: boolean;
    /** time from the last week on screen to this tap; null for the first week since the career opened */
    readingMs: number | null;
    /** a week was ready at the tap */
    preparedAtTap: boolean;
    /** the week waiting on disk from before the app closed was used */
    reopenUsed: boolean;
    /** tap to the week on screen */
    weekMs: number;
    /** something else takes the screen right after this week (the break ad, a medical prompt, a baby to name) */
    somethingElseShows: boolean;
}

export interface QuickTapTipMemory { shows: number; lastAt: number }

export const isQuickTapWorthATip = (week: QuickTapWeek): boolean => (
    week.weekAheadOn
    && week.readingMs !== null
    && week.readingMs < QUICK_TAP_TIP_RULES.quickTapMs
    && !week.preparedAtTap
    && !week.reopenUsed
    && week.weekMs >= QUICK_TAP_TIP_RULES.slowWeekMs
    && !week.somethingElseShows
);

export const quickTapTipAllowed = (memory: QuickTapTipMemory, shownThisSession: boolean, now: number): boolean => (
    !shownThisSession
    && memory.shows < QUICK_TAP_TIP_RULES.maxShows
    && (memory.lastAt <= 0 || now - memory.lastAt >= QUICK_TAP_TIP_RULES.minGapMs)
);

export const readQuickTapTipMemory = (): QuickTapTipMemory => {
    try {
        const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null') as Partial<QuickTapTipMemory> | null;
        return { shows: Math.max(0, Number(raw?.shows) || 0), lastAt: Math.max(0, Number(raw?.lastAt) || 0) };
    } catch {
        return { shows: 0, lastAt: 0 };
    }
};

const writeQuickTapTipMemory = (memory: QuickTapTipMemory) => {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(memory)); } catch { /* the tip is a nicety */ }
};

let shownThisSession = false;

/** After a week is on screen: true when the tip should drop now (and it is counted as shown). */
export const takeQuickTapTip = (week: QuickTapWeek, now = Date.now()): boolean => {
    if (!isQuickTapWorthATip(week)) return false;
    const memory = readQuickTapTipMemory();
    if (!quickTapTipAllowed(memory, shownThisSession, now)) return false;
    shownThisSession = true;
    writeQuickTapTipMemory({ shows: memory.shows + 1, lastAt: now });
    return true;
};

/** Tests only. */
export const resetQuickTapTipSessionForTests = () => { shownThisSession = false; };
