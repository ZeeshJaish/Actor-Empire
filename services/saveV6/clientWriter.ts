/* Week-speed Phase 3a (2026-11-23): the main thread's v6 writer, through the store worker (client.ts). App installs it
   (storage.installV6Writer) so that only the main thread's bundle starts that worker. */
import { getSaveWriterConfig } from '../saveWriterConfig';
import { captureV6Career, endV6Slot, noteV6Live, postV6Commit, promoteV6Staged, recoverV6Previous, releaseV6Capture, v6InFlight, v6Latest, v6Settled } from './client';
import { v6CommitFacts, type V6Writer } from './routedStore';

export const createClientV6Writer = (): V6Writer => ({
    commit: async (input, settle) => {
        const { writeId, durable } = postV6Commit({
            slotKey: input.slotKey, player: input.player, manifest: input.manifest,
            needsRecoveryCheckpoint: input.needsRecoveryCheckpoint, ...v6CommitFacts(input),
            ...(input.expectLiveWriteId !== undefined ? { expectLiveWriteId: input.expectLiveWriteId } : {}),
            ...(input.expectLiveDigest ? { expectLiveDigest: input.expectLiveDigest } : {}),
            ...(input.alsoPut ? { alsoPut: input.alsoPut } : {}),
            ...(input.capture ? { capture: input.capture } : {}),
            writers: { ...getSaveWriterConfig() },
        }, settle === 'accepted');
        if (settle === 'durable') {
            const summary = await durable;
            return { writeId: summary.writeId, digest: summary.digest };
        }
        durable.catch(() => undefined);
        return { writeId, digest: input.manifest.digest };
    },
    capture: (slotKey, player, manifest) => captureV6Career(slotKey, player, manifest.digest),
    release: capture => releaseV6Capture(capture),
    recover: async slotKey => { noteV6Live(slotKey, await recoverV6Previous(slotKey)); },
    /* Phase 5, 5-1b (28 Nov 2026): the main thread makes a staged week live (the week written ahead before the app closed) */
    promote: async (slotKey, writeId, onLive) => {
        const committed = await promoteV6Staged(slotKey, writeId, onLive);
        noteV6Live(slotKey, committed);
        return committed;
    },
    end: async (slotKey, alsoPut, purge) => { await endV6Slot(slotKey, alsoPut, purge); noteV6Live(slotKey, null); },
    settled: v6Settled,
    inFlight: v6InFlight,
    latest: v6Latest,
    noteLive: noteV6Live,
});
