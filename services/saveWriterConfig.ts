/* Week-speed plan Phase 2b (2026-11-19): which format 2 writers this session uses.

   Format 2 (services/saveFormatGuard.ts) is what the reader release (Phase 2a) reads and this phase writes:
   - cinemaReceiptV2: the live cinema week signs its receipt without the input fingerprint (receiptVersion 2), so the
     ~70 ms fingerprint of the whole week input is not made (boxOffice/boxOfficeMarket.ts, boxOfficeLiveSettlement.ts);
   - faceTable: the store keeps each face picture once (services/saveFaceTable.ts); since 26 Nov 2026 only with the v6 save;
   - cinemaCellPacking: the store packs the cinema audience cells that hold only awareness (debt plan v2,
     boxOffice/boxOfficeCellStorage.ts).
   Each is a switch that gates writes only (the plan's rule 4): reading never depends on it. It is set once per
   session, on the main thread from the session's switches (App) and in the Week Ahead worker from its init message,
   so the main-path week and the prepared week write the same. Until App sets it: every writer off (what 1.0.30 writes); App's defaults are in services/remoteSwitches.ts.
   Week-speed Phase 3a (2026-11-23): two more, for the new save (services/saveV6):
   - saveV6: saves are written as v6 records from a worker, and a slot moves to v6 with its next save (on by default;
     a slot already on v6 stays there while this is off, unless saveV6Exit is on);
   - saveV6Exit: the emergency door. A v6 slot is written back as an A/B copy when it opens, and stops being v6. */
export interface SaveWriterConfig {
    cinemaReceiptV2: boolean;
    faceTable: boolean;
    cinemaCellPacking: boolean;
    saveV6: boolean;
    saveV6Exit: boolean;
}

export const SAVE_WRITERS_OFF: Readonly<SaveWriterConfig> = Object.freeze({ cinemaReceiptV2: false, faceTable: false, cinemaCellPacking: false, saveV6: false, saveV6Exit: false });

let current: SaveWriterConfig = { ...SAVE_WRITERS_OFF };

export const setSaveWriterConfig = (next: Partial<SaveWriterConfig> | null | undefined): void => {
    current = {
        cinemaReceiptV2: next?.cinemaReceiptV2 === true,
        faceTable: next?.faceTable === true,
        cinemaCellPacking: next?.cinemaCellPacking === true,
        saveV6: next?.saveV6 === true,
        saveV6Exit: next?.saveV6Exit === true,
    };
};

export const getSaveWriterConfig = (): Readonly<SaveWriterConfig> => current;

/** A career that already carries a format 2 shape in its own content: a version 2 cinema receipt (receipts stay in
 *  the cinema history, so a career keeps them after its writer is switched off). Storage encodings (face table,
 *  packed cells) are not content: a complete player never holds them. */
export const careerHasFormat2Content = (player: unknown): boolean => {
    const weeks = (player as { world?: { cinemaMarket?: { weeks?: unknown } } } | null)?.world?.cinemaMarket?.weeks;
    return Array.isArray(weeks) && weeks.some(week => (week as { receiptVersion?: unknown } | null)?.receiptVersion === 2);
};
