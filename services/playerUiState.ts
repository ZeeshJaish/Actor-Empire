import type { Player } from '../types';
import { sanitizeAwardRecords } from './awardLogic';
import { isSettledValue, markPlayerSettled, markScreenUpdateSettled, migratePlayerSave } from './saveMigration';
import { normalizeUniverseMap } from './universeLogic';

const finalizePlayerUiState = (player: Player): Player => ({
    ...player,
    world: {
        ...player.world,
        universes: normalizeUniverseMap(player.world?.universes),
    },
    awards: sanitizeAwardRecords(player.awards || []),
    /* C5(h): settled past projects are this step's own output from the last screen update (sanitizing is idempotent) */
    pastProjects: isSettledValue(player.pastProjects) ? player.pastProjects : (player.pastProjects || []).map(project => ({
        ...project,
        awards: sanitizeAwardRecords(project.awards || []),
    })),
});

/** Use for imported, loaded, cheat, and component-originated state that may be legacy or partial. */
export const prepareExternalPlayerUpdateForUi = (player: Player): Player => (
    markScreenUpdateSettled(finalizePlayerUiState(migratePlayerSave(player, { fromScreen: true })))
);

/** Use only after processGameWeek and persistence have produced a canonical current-schema player. */
export const prepareProcessedWeekForUi = (player: Player): Player => (
    markPlayerSettled(finalizePlayerUiState(player))
);

/** 24 Nov 2026 (X report: "when I pick something, it crashes every time a message pops up"; 22 Nov: the YouTube
 *  copyright choice restarting the game): a popup's answer is built from the live career, which is already migrated
 *  (LifeEventModal's copy-on-touch draft, applyCrisisImpact, the streaming incident / decision / Original issue
 *  services). Running the full screen migration on it cost about 300 ms and 120 MB of JS heap on a 114 MB career (Mac),
 *  then the save followed: on a 4-6 GB phone that is where the game was closed. The answer takes the market taps' path
 *  instead (1 ms). qa/2026-11-24-player-reports/tools/popup-equivalence.ts holds that both paths give the same career:
 *  the same next week and the same career after a reload. */
export const prepareQueuedEventAnswerForUi = (player: Player): Player => (
    finalizePlayerUiState(player)
);

/** Market services return a complete player derived from the already-migrated live save.
 * Keep load/import migration on the external path, not on every bid or catalogue tap. */
export const prepareTrustedMarketUpdateForUi = (player: Player): Player => (
    finalizePlayerUiState(player)
);
