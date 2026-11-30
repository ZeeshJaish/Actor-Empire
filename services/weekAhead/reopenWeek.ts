import type { WeekAheadNonFatal, WeekAheadResult } from './weekAheadEngine';
import type { WeekMedicalPrompt, WeekPendingBabyNaming } from './postWeekSync';

/* Phase 5, 5-1b (28 Nov 2026): the week written ahead before the app closed, used at the first tap after it opens again.

   Week Ahead writes the prepared week ahead (a v6 staged head: the whole career after the week, every record read back
   and checked) while the player reads. When the app is closed, that week stays on disk. After the career opens again, the
   first tap used to play the whole week on the main thread (Redmi 28 Nov: ver 20-28 s), because the worker has just started
   and is still loading or preparing. Now that tap can take the week from disk: read it, check it as an open does, make it
   the live save (a head flip) and show it.

   The career on disk is not all of a week. What else it brought is kept with the staged head (ReopenWeek below): its popups
   (a baby to name, a medical prompt), its ad break, its analytics events and its non-fatals, as a taken week would hand them
   over. The NPC list's changes are not kept: that list is made again at every start of the app (npcLogic.ts) and is not
   part of a save, so after a reopen the list is the fresh one either way, exactly as when the week was taken before the app
   closed and the app was then opened again.

   It is used only when all of this holds (reopenWeekVerdict; anything else plays the week as before):
   - the switch `reopenWeek` is on, and Week Ahead is on for this slot on this device (its memory rule);
   - it is the first week since the career opened, the open changed nothing in the career (App's clean open) and nothing
     changed since (no action, no save: the live commit is the one the career opened from);
   - the staged week was made from the very career of its basis commit (the old session checked: the career on screen was
     exactly its durable save, with no save in flight), and its basis is that live commit;
   - the same app version wrote it, and it is this career's next week. */

export const REOPEN_WEEK_KIND = 'ACTOR_EMPIRE_REOPEN_WEEK';
/** What else a staged week may bring, at most (a staged head is read at every save's head check). */
export const REOPEN_WEEK_MAX_CHARS = 64 * 1024;

export interface ReopenWeek {
    kind: typeof REOPEN_WEEK_KIND;
    version: 1;
    /** The app version whose code played the week. */
    appVersion: string;
    retainPrevious: boolean;
    triggerAd: boolean;
    babyNamingDue: WeekPendingBabyNaming | null;
    medicalPromptToShow: WeekMedicalPrompt | null;
    nonFatals: WeekAheadNonFatal[];
    gameEvents: Array<[string, Record<string, unknown>]>;
    timings: WeekAheadResult['timings'];
    /** 30 Nov 2026 (NPC names): the phone book the week was played with; a week made before a rename is not used. */
    nameStamp?: string;
}

/** The worker's side: what else this week brought, as it is kept with the staged head; null when it is too big or holds
 *  something storage cannot keep (then the staged week is written as before, and not used after a reopen). */
export const reopenWeekOf = (result: WeekAheadResult, appVersion: string, nameStamp = ''): ReopenWeek | null => {
    const week: ReopenWeek = {
        kind: REOPEN_WEEK_KIND, version: 1, appVersion,
        retainPrevious: result.retainPrevious === true,
        triggerAd: result.triggerAd === true,
        babyNamingDue: result.babyNamingDue ?? null,
        medicalPromptToShow: result.medicalPromptToShow ?? null,
        nonFatals: result.nonFatals,
        gameEvents: result.gameEvents,
        timings: result.timings,
        nameStamp,
    };
    try {
        if (JSON.stringify(week).length > REOPEN_WEEK_MAX_CHARS) return null;
        // IndexedDB keeps a structured clone: a copy now, so what is stored is this moment's and the week's own lists stay apart
        return structuredClone(week);
    } catch {
        return null;
    }
};

export const isReopenWeek = (value: unknown): value is ReopenWeek => {
    if (!value || typeof value !== 'object') return false;
    const week = value as Partial<ReopenWeek>;
    return week.kind === REOPEN_WEEK_KIND && week.version === 1 && typeof week.appVersion === 'string'
        && typeof week.retainPrevious === 'boolean' && typeof week.triggerAd === 'boolean'
        && Array.isArray(week.nonFatals) && Array.isArray(week.gameEvents) && Boolean(week.timings && typeof week.timings === 'object');
};

export type ReopenWeekVerdict =
    | 'OK' | 'OFF' | 'NOT_FIRST_WEEK' | 'NOT_CLEAN_OPEN' | 'CHANGED_SINCE_OPEN' | 'SAVED_SINCE_OPEN'
    | 'NO_STAGED' | 'NOT_MARKED' | 'OTHER_VERSION' | 'OTHER_NAMES' | 'OTHER_BASIS' | 'OTHER_CAREER' | 'NOT_NEXT_WEEK';

export interface ReopenWeekFacts {
    /** the switch, and Week Ahead allowed for this slot on this device */
    on: boolean;
    /** no week was shown since the career opened */
    firstWeekOfOpen: boolean;
    slot: number;
    /** the clean open of this session: its slot, the change number then, the live commit it opened from */
    openedClean: { slot: number; changeCount: number; liveWriteId: string | null } | null;
    changeCount: number;
    /** the live commit this session knows now */
    knownLiveWriteId: string | null;
    /** the slot's staged head (storage.ts peekStagedWeek), absoluteWeek from its age and week */
    staged: { basisWriteId: string | null; liveWriteId: string | null; careerId: string; absoluteWeek: number; appVersion: string; stagedWeek: unknown } | null;
    career: { id: string; absoluteWeek: number };
    appVersion: string;
    /** the phone book now (nameBook.ts getNameBookStamp) */
    nameStamp: string;
}

export const reopenWeekVerdict = (facts: ReopenWeekFacts): ReopenWeekVerdict => {
    if (!facts.on) return 'OFF';
    if (!facts.firstWeekOfOpen) return 'NOT_FIRST_WEEK';
    const opened = facts.openedClean;
    if (!opened || opened.slot !== facts.slot || !opened.liveWriteId) return 'NOT_CLEAN_OPEN';
    if (facts.changeCount !== opened.changeCount) return 'CHANGED_SINCE_OPEN';
    if (facts.knownLiveWriteId !== opened.liveWriteId) return 'SAVED_SINCE_OPEN';
    const staged = facts.staged;
    if (!staged) return 'NO_STAGED';
    if (!isReopenWeek(staged.stagedWeek)) return 'NOT_MARKED';
    if (staged.appVersion !== facts.appVersion || staged.stagedWeek.appVersion !== facts.appVersion) return 'OTHER_VERSION';
    if ((staged.stagedWeek.nameStamp ?? '') !== facts.nameStamp) return 'OTHER_NAMES';
    if (staged.basisWriteId !== opened.liveWriteId || staged.liveWriteId !== opened.liveWriteId) return 'OTHER_BASIS';
    if (staged.careerId !== String(facts.career.id ?? '')) return 'OTHER_CAREER';
    if (staged.absoluteWeek !== facts.career.absoluteWeek + 1) return 'NOT_NEXT_WEEK';
    return 'OK';
};
