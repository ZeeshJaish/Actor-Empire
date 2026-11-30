/* Week-speed Phase 3a (2026-11-23): the career as v6 stores it, the same stored form the A/B save writes
   (indexedDbSaveGenerations.ts `stored`): the cinema's awareness-only audience cells packed (debt plan v2, when its
   writer is on), then 2b's face table (when its writer is on). A load turns it back with materializeSaveRecord
   (savePayloadBlocks.ts), exactly as for an A/B copy. Light imports only: this runs in the store worker. */
import { packPlayerCinemaCellsForStorage } from '../boxOffice/boxOfficeCellStorage';
import { packSaveFaceTable } from '../saveFaceTable';
import { getSaveWriterConfig } from '../saveWriterConfig';

export const toV6StoredForm = (player: unknown): unknown => {
    const cells = packPlayerCinemaCellsForStorage(player);
    return getSaveWriterConfig().faceTable && cells && typeof cells === 'object' ? packSaveFaceTable(cells as object) : cells;
};
