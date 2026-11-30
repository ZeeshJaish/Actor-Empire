/* Week-speed Phase 3a (2026-11-23): the messages between the main thread's v6 client (client.ts) and the store worker
   (storeWorkerMain.ts). The main thread hands over the prepared career (a structured clone); everything else (the
   stored form, the cut, the hashes, the writes, the read-back and the head) happens in the worker.
   24 Nov 2026 fix: the clone used to be taken when the commit was posted, after the save had waited for its turn, and
   a screen could change the career in place meanwhile (Redmi, a player's career: the commit then failed its safety
   check at the next open). The career is now handed over in a 'capture' message the moment its manifest is made, and
   the commit names that capture. */
import type { SaveWriteCapture } from '../saveGenerations';
import type { SaveIntegrityManifest } from '../saveIntegrity';
import type { SaveWriterConfig } from '../saveWriterConfig';

export type V6CaptureToken = SaveWriteCapture;

export interface V6CommitRequest {
    kind: 'commit';
    id: number;
    slotKey: string;
    writeId: string;
    /** The career, when it was not captured earlier (a write whose caller made no capture). */
    player?: unknown;
    /** The capture holding this commit's career, taken the moment its manifest was made. */
    captureId?: number;
    manifest: SaveIntegrityManifest;
    needsRecoveryCheckpoint: boolean;
    careerId: string; careerName: string; age: number; week: number; appVersion: string;
    expectLiveWriteId?: string | null;
    expectLiveDigest?: string;
    alsoPut?: Array<{ key: string; value: unknown }>;
    writers: SaveWriterConfig;
}
export type V6ToStore =
    | V6CommitRequest
    | { kind: 'recover'; id: number; slotKey: string }
    /** Phase 5, 5-1b (28 Nov 2026): the staged week goes live (engine.ts promoteStagedV6), on top of onLive when given. */
    | { kind: 'promote'; id: number; slotKey: string; writeId: string; onLive: { writeId: string; digest?: string } | null }
    | { kind: 'end'; id: number; slotKey: string; alsoPut?: Array<{ key: string; value: unknown }>; purge: boolean }
    | { kind: 'clean'; id: number; slotKey: string }
    /** No reply: the career (with its manifest's digest) for a commit that follows; see the note above. */
    | { kind: 'capture'; captureId: number; slotKey: string; player: unknown; digest: string }
    /** No reply: a capture no commit will take. */
    | { kind: 'release'; captureId: number };

/** What a commit hands back (the head's own facts, without its record list). */
export interface V6CommitSummary {
    writeId: string; commitSeq: number; savedAt: number; digest: string;
    written: number; reused: number;
    /** Text bytes of the records written and of all, and what the written ones take in storage (compressed). */
    writtenBytes: number; totalBytes: number; storedBytes: number;
    ms: { encode: number; compress: number; write: number; verify: number; flip: number; total: number };
}
export type V6FromStore =
    | { kind: 'reply'; id: number; ok: true; result: unknown }
    | { kind: 'reply'; id: number; ok: false; error: { name: string; message: string } }
    /** 25 Nov 2026: nothing is left to do, the clean-up after the last commit included (the client may stop the worker). */
    | { kind: 'idle' };
