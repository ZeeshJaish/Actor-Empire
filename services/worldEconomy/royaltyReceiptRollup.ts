/* #232 (plan §25.2): the week's royalty receipts were half of a company's save: one row per title × country × plan × source,
   rebuilt every week. What reads them totals them by contract (calculateStreamingSignedRoyaltyAllocations), so a save keeps one
   row per platform, contract, source and kind, in first-seen order. Only the current week is here: nothing older is lost.
   Rolling up a rolled-up list changes nothing.
   Streaming bloat B1 (24 Nov 2026): moved here from saveCompaction.ts, unchanged, and offered as an accumulator too. The week
   itself (worldStreamingRoyaltyAttribution.ts) now adds each receipt to a rollup as it is made, instead of building every
   row first (735,000 rows a week on a 593-title service in 193 countries, ~1.5 GB of memory at the week's peak); the save's
   rollup of that list then changes nothing. */
export interface RoyaltyReceiptRollup {
  /** Adds one receipt row (as rollUpRoyaltyReceipts would meet it in its list). */
  add(row: any): void;
  /** The same as add({platformId, contractId, sourceKind, kind, projectId, grossReceipts}), without building the row. */
  addParts(platformId: any, contractId: any, sourceKind: any, kind: any, projectId: any, grossReceipts: number): void;
  /** The rolled-up rows, in first-seen order. */
  rows(): any[];
}
export const createRoyaltyReceiptRollup = (): RoyaltyReceiptRollup => {
  const kept = new Map<string, any>();
  /* Round 4 (2026-11-09): a late week has ~170,000 rows over a few hundred keys. A row whose four parts are all text
     or null finds its group through maps of those parts, so the JSON key is built once per group, not per row; for
     such parts, equal keys mean equal parts. Every group still lives in `kept` under its JSON key, in first-seen
     order, so a row with any other part (keyed by JSON.stringify as before) meets the same groups. */
  const byParts = new Map<string | null, Map<string | null, Map<string | null, Map<string | null, any>>>>();
  const simple = (value: unknown): value is string | null => value === null || typeof value === 'string';
  const addParts = (rowPlatformId: any, rowContractId: any, rowSourceKind: any, rowKind: any, rowProjectId: any, grossReceipts: number) => {
      const platformId = rowPlatformId, contractId = rowContractId ?? null, sourceKind = rowSourceKind ?? null, kind = rowKind;
      let kinds: Map<string | null, any> | undefined;
      if (simple(platformId) && simple(contractId) && simple(sourceKind) && simple(kind)) {
        let contracts = byParts.get(platformId);
        if (!contracts) byParts.set(platformId, contracts = new Map());
        let sources = contracts.get(contractId);
        if (!sources) contracts.set(contractId, sources = new Map());
        kinds = sources.get(sourceKind);
        if (!kinds) sources.set(sourceKind, kinds = new Map());
        const group = kinds.get(kind);
        if (group) { group.grossReceipts += grossReceipts; return; }
      }
      const key = JSON.stringify([platformId, contractId, sourceKind, kind]);
      const had = kept.get(key);
      if (had) had.grossReceipts += grossReceipts;
      else kept.set(key, {
        receiptId: key, platformId: rowPlatformId, countryId: 'ALL', projectId: rowProjectId, contractId: rowContractId ?? null,
        kind: rowKind, ...(rowSourceKind !== undefined ? { sourceKind: rowSourceKind } : {}), grossReceipts,
      });
      kinds?.set(kind, kept.get(key));
  };
  return {
    add: (row: any) => addParts(row.platformId, row.contractId, row.sourceKind, row.kind, row.projectId, row.grossReceipts),
    addParts,
    rows: () => [...kept.values()],
  };
};
export const rollUpRoyaltyReceipts = (viewing: any) => {
  const rows = viewing?.royaltyReceipts;
  if (!Array.isArray(rows) || !rows.length) return viewing;
  const rollup = createRoyaltyReceiptRollup();
  for (const row of rows) rollup.add(row);
  return { ...viewing, royaltyReceipts: rollup.rows() };
};
