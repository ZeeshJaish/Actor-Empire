import type {Player} from '../types';
import type {SaveGenerationStore, SaveGenerationKeys, StoredSaveGeneration, WriteVerifiedGenerationInput, StageVerifiedGenerationInput, StagedSaveGeneration, PromoteStagedGenerationInput, PreChangeRequest} from './saveGenerations';
import {getPreChangeKeys, isPreChangeMeta, preChangeMetaOf} from './saveGenerations';
import {verifySaveIntegrity, type SaveIntegrityManifest} from './saveIntegrity';
import {waitForIndexedDbTransaction,watchIndexedDbTransaction} from './indexedDbResilience';
import {learnSaveWrite,saveSizeUnits,saveWriteLimitMs} from './saveWriteLimits';
import {packSavePlayer, materializeSaveRecord, createImmutableSaveRecordReadBatch, SavePayloadCorruptionError} from './savePayloadBlocks';
import {packPlayerCinemaCellsForStorage} from './boxOffice/boxOfficeCellStorage';
import {packSaveFaceTable} from './saveFaceTable';
import {getSaveWriterConfig} from './saveWriterConfig';

/* Lag round (2026-11-09): A/B save copies.

   Before: every save read the old current back (76 MB on a late career), checked it, wrote it
   again as `__previous`, wrote the new current and read that back: 2 reads, 2 writes, 2 checks.

   Now the two copies take turns. The new week goes into the slot that holds the older copy, is
   read back and checked, and a tiny `__head` record says which slot is the newest. The other copy
   stays on disk untouched, so a week costs 1 write, 1 read back and 1 check.

   - The physical keys are the old ones: `K` + `K__integrity` (slot CURRENT) and `K__previous`
     (slot PREVIOUS, a generation record). Without a head, or with newest CURRENT, the layout is
     exactly the old one. Readers always get the logical view: current = newest, previous = other.
   - The old live copy is trusted without reading it only when this session verified it (on load
     or by the read-back of its own write) and nothing has rewritten the head since. Otherwise it
     is read and checked as before, and a copy that fails never pushes out the good backup.
   - Every write is still read back and verified inside the same transaction, and the head flips
     in that transaction too: a crash or failure leaves both copies and the old head as they were. */
const HEAD_SUFFIX = '__head';
type SlotName = 'CURRENT' | 'PREVIOUS';
interface SaveHead {
    kind: 'ACTOR_EMPIRE_SAVE_HEAD';
    formatVersion: 1;
    newest: SlotName;
    /** Manifest digest of the copy in each slot, as written by this layer. */
    digests: Partial<Record<SlotName, string>>;
    /** Changes on every head write, so a session can tell its own last head from anyone else's.
     *  (A staged next week, below, keeps the token: only digests gains the staged slot.) */
    token: string|null;
}
const isHead = (value: unknown): value is SaveHead => Boolean(value && typeof value === 'object'
    && (value as SaveHead).kind === 'ACTOR_EMPIRE_SAVE_HEAD' && (value as SaveHead).formatVersion === 1
    && ((value as SaveHead).newest === 'CURRENT' || (value as SaveHead).newest === 'PREVIOUS'));
const newToken = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
const SUFFIXES = ['__integrity', '__previous', '__candidate', '__quarantine', HEAD_SUFFIX] as const;
const splitKey = (key: string): [string, string] => {
    for (const suffix of SUFFIXES) if (key.endsWith(suffix)) return [key.slice(0, -suffix.length), suffix];
    return [key, ''];
};
/** Keys whose meaning depends on the head. */
const LOGICAL_SUFFIXES = new Set(['', '__integrity', '__previous']);

/** Keep async Blob reads inside the locked snapshot; mutations run in an active
 * IDB request callback, including on WebKit. The existing transaction timeout
 * still aborts stalled work. No preflight-only or cached verification token. */
const prepareInTransaction=(store:IDBObjectStore,prepare:()=>Promise<()=>void>):void=>{
    let ready:(()=>void)|undefined,failed=false;
    void prepare().then(commit=>{ready=commit;},()=>{failed=true;});
    const tick=()=>{
        const request=store.count('__actor_save_transaction_lifetime__');
        request.onsuccess=()=>{
            if(failed){store.transaction.abort();return;}
            if(ready){try{ready();}catch{store.transaction.abort();}return;}
            tick();
        };
    };
    tick();
};
const readSnapshot=(store:IDBObjectStore,keys:readonly string[],done:(values:any[])=>void)=>{
    if(keys.length===0){
        // Stay inside the transaction: answer from a request callback, never synchronously.
        const request=store.count('__actor_save_transaction_lifetime__');request.onsuccess=()=>done([]);return;
    }
    const values:any[]=new Array(keys.length);let pending=keys.length;
    for(let index=0;index<keys.length;index++){
        const request=store.get(keys[index]);request.onsuccess=()=>{values[index]=request.result??null;if(--pending===0)done(values);};
    }
};
/* 19 Nov 2026 (debt plan v2): every player this layer stores packs the cinema's audience cells that hold nothing
   but awareness (boxOffice/boxOfficeCellStorage.ts); materializeSaveRecord rebuilds them before any copy is read or checked. */
/* Week-speed Phase 2b (2026-11-19): with its writer switch on, the face table keeps each face picture once
   (services/saveFaceTable.ts). It is packed last because materializeSaveRecord resolves it first. */
const stored=(player:unknown):unknown=>{
    const cells=packPlayerCinemaCellsForStorage(player);
    return getSaveWriterConfig().faceTable&&cells&&typeof cells==='object'?packSaveFaceTable(cells as object):cells;
};
const generation=(player:unknown,manifest:unknown,needsRecoveryCheckpoint=false):unknown=>({kind:'ACTOR_EMPIRE_SAVE_GENERATION',formatVersion:1,player:stored(player),manifest,needsRecoveryCheckpoint});
/** The physical keys of one slot: CURRENT is the player and its manifest, PREVIOUS a generation record. */
const slotKeys=(keys:SaveGenerationKeys,slot:SlotName):string[]=>slot==='CURRENT'?[keys.current,keys.integrity]:[keys.previous];
/* Week-speed Phase 2b (2026-11-22), the pre-change copy (saveGenerations.ts getPreChangeKeys): the slot's first format 2
   write keeps the live copy as it is stored (raw, just read in this same transaction) under its own key as a generation
   record, with its meta. The live copy is format 1, which holds no 2b encoding, so the kept copy reads back exactly as
   the live copy did. A value that is not a whole generation is not kept (the next first-format-2 attempt tries again). */
const putPreChangeCopy=(store:IDBObjectStore,preKeys:{copy:string;meta:string},request:PreChangeRequest,slot:SlotName,raw:unknown[])=>{
    const record=slot==='CURRENT'
        ?{kind:'ACTOR_EMPIRE_SAVE_GENERATION',formatVersion:1,player:raw[0],manifest:raw[1],needsRecoveryCheckpoint:false}
        :raw[0];
    if(!isGenerationRecord(record)||!digestOf(record.manifest))return;
    store.put(record,preKeys.copy);
    store.put(preChangeMetaOf(record.player,record.manifest,request),preKeys.meta);
};
const valid=(player:unknown,manifest:unknown):boolean=>{
    if(!player||typeof player!=='object'||typeof (player as Player).id!=='string'||typeof (player as Player).name!=='string'||!manifest)return false;
    try{return verifySaveIntegrity(player as Player,manifest as SaveIntegrityManifest).ok;}catch{return false;}
};
const materializeOrInvalid=async(record:unknown,decode=materializeSaveRecord)=>{
    try{return await decode(record);}catch(error){
        if(error instanceof SavePayloadCorruptionError)return {kind:'ACTOR_EMPIRE_INVALID_PAYLOAD',message:error.message};
        throw error;
    }
};
const digestOf=(manifest:unknown):string|undefined=>manifest&&typeof manifest==='object'&&typeof (manifest as SaveIntegrityManifest).digest==='string'
    ?(manifest as SaveIntegrityManifest).digest:undefined;
const isGenerationRecord=(value:unknown):value is {player:unknown;manifest:unknown;needsRecoveryCheckpoint?:boolean}=>Boolean(value&&typeof value==='object'
    &&(value as StoredSaveGeneration).kind==='ACTOR_EMPIRE_SAVE_GENERATION'&&(value as StoredSaveGeneration).player);
/** The head only counts when its newest slot really holds a generation record. */
const liveSlotOf=(head:SaveHead|null,previousRecord:unknown):SlotName=>head?.newest==='PREVIOUS'&&isGenerationRecord(previousRecord)?'PREVIOUS':'CURRENT';

/** Logical view inside one transaction: current/integrity/previous follow the head. */
const readLogical=(store:IDBObjectStore,keys:readonly string[],done:(values:unknown[],heads:Map<string,SaveHead|null>)=>void)=>{
    const families=[...new Set(keys.map(splitKey).filter(([,suffix])=>LOGICAL_SUFFIXES.has(suffix)).map(([base])=>base))];
    readSnapshot(store,families.map(base=>base+HEAD_SUFFIX),rawHeads=>{
        const heads=new Map(families.map((base,index)=>[base,isHead(rawHeads[index])?rawHeads[index] as SaveHead:null]));
        type Plan={kind:'plain'|'wrapperPlayer'|'wrapperManifest'|'pairAsGeneration';keys:string[]};
        const plans:Plan[]=keys.map(key=>{
            const [base,suffix]=splitKey(key),head=heads.get(base);
            if(!head||head.newest!=='PREVIOUS'||!LOGICAL_SUFFIXES.has(suffix))return {kind:'plain',keys:[key]};
            if(suffix==='')return {kind:'wrapperPlayer',keys:[base+'__previous',key]};
            if(suffix==='__integrity')return {kind:'wrapperManifest',keys:[base+'__previous',key]};
            return {kind:'pairAsGeneration',keys:[base,base+'__integrity',key]};
        });
        /* Crash fix (19 Nov 2026): a wrapper plan's fallback (the CURRENT copy K, or its manifest) is read only when the
           PREVIOUS record is not a generation record. Before, both full careers were deserialized on about half of all
           loads (head PREVIOUS) and the older one was thrown away. Both reads run in this one readonly transaction, so
           they see the same snapshot and every result is the same as before. */
        const isWrapper=(plan:Plan)=>plan.kind==='wrapperPlayer'||plan.kind==='wrapperManifest';
        const physical=[...new Set(plans.flatMap(plan=>isWrapper(plan)?[plan.keys[0]]:plan.keys))];
        readSnapshot(store,physical,values=>{
            const byKey=new Map(physical.map((key,index)=>[key,values[index]]));
            const fallback=[...new Set(plans.filter(plan=>isWrapper(plan)&&!isGenerationRecord(byKey.get(plan.keys[0])))
                .map(plan=>plan.keys[1]).filter(key=>!byKey.has(key)))];
            readSnapshot(store,fallback,more=>{
            fallback.forEach((key,index)=>byKey.set(key,more[index]));
            done(plans.map(plan=>{
                const first=byKey.get(plan.keys[0]);
                if(plan.kind==='plain')return first??null;
                if(plan.kind==='wrapperPlayer'||plan.kind==='wrapperManifest'){
                    // A head that points at a missing record falls back to the old layout.
                    if(!isGenerationRecord(first))return byKey.get(plan.keys[1])??null;
                    return (plan.kind==='wrapperPlayer'?first.player:first.manifest)??null;
                }
                const wrapper=byKey.get(plan.keys[2]);
                if(!isGenerationRecord(wrapper))return wrapper??null;
                const player=first,manifest=byKey.get(plan.keys[1]);
                return player==null?null:generation(player,manifest,Boolean((manifest as any)?.needsRecoveryCheckpoint));
            }),heads);
            });
        });
    });
};

export const createIndexedDbSaveGenerationStore=(openDB:()=>Promise<IDBDatabase>,name:string,
    options:{blockPayloads?:boolean}={}):SaveGenerationStore=>{
    /** The live copy this session has verified, per save key, with the head token it saw then. */
    const verifiedLive=new Map<string,{digest:string;token:string|null}>();
    const seenHeadTokens=new Map<string,string|null>();
    const forget=(currentKeys:readonly string[])=>{for(const key of currentKeys){verifiedLive.delete(key);seenHeadTokens.delete(key);}};
    const readRaw=async(keys:readonly string[])=>{
        const db=await openDB();try{
            const tx=db.transaction(name,'readonly');let result:unknown[]=[];let heads=new Map<string,SaveHead|null>();
            readLogical(tx.objectStore(name),keys,(values,seen)=>{result=values;heads=seen;});
            await waitForIndexedDbTransaction(tx,{operation:'read verified save snapshot'});
            for(const [base,head] of heads)seenHeadTokens.set(base,head?.token??null);
            return result;
        }finally{db.close();}
    };
    const readMany=async(keys:readonly string[])=>{
        const raw=await readRaw(keys),result:unknown[]=[];
        for(const value of raw)result.push(await materializeOrInvalid(value));
        return result;
    };
    const mutate=async(operation:string,start:(store:IDBObjectStore)=>void,timeoutMs?:number,onHandOver?:()=>void)=>{
        const db=await openDB();try{
            const tx=db.transaction(name,'readwrite');
            if(!onHandOver){
                // Attach handlers before any user data can throw or abort.
                const completion=waitForIndexedDbTransaction(tx,{operation,...(timeoutMs?{timeoutMs}:{})});
                try{start(tx.objectStore(name));}catch{tx.abort();}
                await completion;
                return;
            }
            /* Phase 1 (2026-11-17), week-speed plan item 3: the limit counts from when IndexedDB starts this
               transaction (the answer to its first, tiny request), not from when it was queued behind another write
               (the Week Ahead worker's, another slot's). Handlers are attached before anything can throw or abort. */
            const watched=watchIndexedDbTransaction(tx,{operation,handOver:true,...(timeoutMs?{timeoutMs}:{})});
            try{
                const store=tx.objectStore(name);
                const probe=store.count('__actor_save_transaction_lifetime__');
                probe.onsuccess=()=>{watched.handedOver();onHandOver();try{start(store);}catch{tx.abort();}};
            }catch{tx.abort();}
            await watched.completion;
        }finally{db.close();}
    };
    /** Phase 1 (2026-11-17): after a timeout whose outcome is unknown, the copy the head now calls newest. */
    const readNewestCommitted=async(keys:SaveGenerationKeys):Promise<{digest:string;token:string|null}|null>=>{
        const [rawHead,rawIntegrity]=await readRaw([keys.current+HEAD_SUFFIX,keys.integrity]);
        const head=isHead(rawHead)?rawHead as SaveHead:null;
        const digest=head?.newest==='PREVIOUS'?head.digests?.PREVIOUS:digestOf(rawIntegrity);
        return digest?{digest,token:head?.token??null}:null;
    };
    const promote=(keys:SaveGenerationKeys[],retainPrevious=true,expected:Record<string,string>={})=>{
        forget(keys.map(k=>k.current));
        return mutate('promote verified save generations',store=>{
            readSnapshot(store,keys.map(k=>k.current+HEAD_SUFFIX),rawHeads=>{
                const heads=rawHeads.map(value=>isHead(value)?value as SaveHead:null);
                // The old live copy of each family: the PREVIOUS record when the head says so.
                readSnapshot(store,keys.flatMap((k,index)=>heads[index]?.newest==='PREVIOUS'?[k.previous,k.integrity,k.candidate,k.current]:[k.current,k.integrity,k.candidate,k.current+HEAD_SUFFIX]),raw=>{
                    prepareInTransaction(store,async()=>{
                        const decode=createImmutableSaveRecordReadBatch();
                        const verified:Array<{keys:SaveGenerationKeys;liveSlot:SlotName;live:unknown;manifest:unknown;candidate:any;keep:boolean}>=[];
                        for(let index=0;index<keys.length;index++){
                            const [first,manifest,candidate]=raw.slice(index*4,index*4+3);
                            const previousRecord=heads[index]?.newest==='PREVIOUS'?first:raw[index*4+3];
                            const liveSlot=liveSlotOf(heads[index],previousRecord);
                            const live=liveSlot==='PREVIOUS'?first:(heads[index]?.newest==='PREVIOUS'?raw[index*4+3]:first);
                            const materialized=await decode(candidate) as StoredSaveGeneration|null;
                            if(!materialized||materialized.kind!=='ACTOR_EMPIRE_SAVE_GENERATION'||materialized.formatVersion!==1||!valid(materialized.player,materialized.manifest))throw Error('Stored candidate failed independent promotion verification');
                            if(Object.prototype.hasOwnProperty.call(expected,keys[index].current)&&materialized.manifest.digest!==expected[keys[index].current])throw Error('Stored candidate no longer matches the requested generation');
                            let keep=false;
                            if(retainPrevious){
                                if(liveSlot==='PREVIOUS'){const old=await materializeOrInvalid(live,decode) as any;keep=isGenerationRecord(old)&&valid(old.player,old.manifest);}
                                else{const old=await materializeOrInvalid(live,decode);keep=valid(old,manifest);}
                            }
                            verified.push({keys:keys[index],liveSlot,live,manifest,candidate,keep});
                        }
                        return ()=>{
                            for(const item of verified){
                                const headKey=item.keys.current+HEAD_SUFFIX;
                                if(item.liveSlot==='PREVIOUS'&&!item.keep){
                                    // The live copy failed: it is replaced, and the older good copy in CURRENT stays.
                                    store.put(generation(item.candidate.player,item.candidate.manifest,item.candidate.needsRecoveryCheckpoint===true),item.keys.previous);
                                    store.put({kind:'ACTOR_EMPIRE_SAVE_HEAD',formatVersion:1,newest:'PREVIOUS',digests:{PREVIOUS:item.candidate.manifest.digest},token:newToken()} satisfies SaveHead,headKey);
                                }else{
                                    // Old layout. A live PREVIOUS copy is already where the backup belongs.
                                    if(item.keep&&item.liveSlot==='CURRENT')store.put(generation(item.live,item.manifest),item.keys.previous);
                                    store.put(stored(item.candidate.player),item.keys.current);
                                    store.put(item.candidate.manifest,item.keys.integrity);
                                    store.delete(headKey);
                                }
                                store.delete(item.keys.candidate);
                            }
                        };
                    });
                });
            });
        });
    };
    /* Week Ahead (2026-11-12): a week prepared before Age Up Week is tapped is written ahead into the slot that
       holds the older copy, read back and checked there, and the head notes its digest without making it live:
       the live copy, the head's newest slot and its token stay as they were, so every reader and every other
       write sees nothing new. Tapping then makes it live with promoteStagedGeneration, which only rewrites the
       small head, and only if nothing was written since (same token, same staged digest). Until then the older
       slot holds this prepared week instead of the week before; a later save simply writes over it. */
    const stageVerifiedGeneration=async({keys,generation:next,expectedCandidateDigest,live,keepPreChange}:StageVerifiedGenerationInput):Promise<StagedSaveGeneration>=>{
        const headKey=keys.current+HEAD_SUFFIX;let staged:StagedSaveGeneration|null=null;
        /* Phase 1 (2026-11-17), plan item 3: staging writes a whole generation, so it gets the slot's learned limit
           (in the Week Ahead worker, the record the main thread handed over), counted from the hand-over. */
        const units=saveSizeUnits(next.player),limit=saveWriteLimitMs(keys.current,units);let handOverAt=0;
        await mutate('stage verified save generation',store=>{
            const preKeys=keepPreChange?getPreChangeKeys(keys.current):null;
            readSnapshot(store,[headKey,keys.integrity,...(preKeys?[preKeys.meta]:[])],rawHead=>{
                const head=isHead(rawHead[0])?rawHead[0] as SaveHead:null;
                const liveSlot:SlotName=head?.newest==='PREVIOUS'?'PREVIOUS':'CURRENT';
                const otherSlot:SlotName=liveSlot==='CURRENT'?'PREVIOUS':'CURRENT';
                const liveDigest=liveSlot==='CURRENT'?digestOf(rawHead[1]):head?.digests?.PREVIOUS;
                // Only on top of the live copy the caller's session verified, with nothing written since.
                if(!liveDigest||liveDigest!==live.digest||(head?.token??null)!==live.token){store.transaction.abort();return;}
                /* Phase 2b (2026-11-22): a staged week can be the slot's first format 2 write: the live copy (verified by
                   the caller's session, checked just above) is kept first, once. */
                if(preKeys&&keepPreChange&&!isPreChangeMeta(rawHead[2])){
                    readSnapshot(store,slotKeys(keys,liveSlot),raw=>{
                        putPreChangeCopy(store,preKeys,keepPreChange,liveSlot,raw);
                        stageInto(store,head,liveSlot,otherSlot,liveDigest);
                    });
                    return;
                }
                stageInto(store,head,liveSlot,otherSlot,liveDigest);
            });
        },limit,()=>{handOverAt=Date.now();}).catch(error=>{
            if(String((error as {code?:unknown})?.code)==='TIMEOUT')learnSaveWrite(keys.current,{timedOut:true,limitMs:limit,units});
            throw error;
        });
        if(!staged)throw Error('Staged generation was not written');
        learnSaveWrite(keys.current,{ms:Date.now()-handOverAt,units,limitMs:limit});
        return staged;
        /** Writes the prepared week into the older slot, reads it back and checks it, and notes it in the head. */
        function stageInto(store:IDBObjectStore,head:SaveHead|null,liveSlot:SlotName,otherSlot:SlotName,liveDigest:string){
                if(otherSlot==='CURRENT'){store.put(stored(next.player),keys.current);store.put(next.manifest,keys.integrity);}
                else store.put(generation(next.player,next.manifest,next.needsRecoveryCheckpoint===true),keys.previous);
                readSnapshot(store,otherSlot==='CURRENT'?[keys.current,keys.integrity]:[keys.previous],raw=>{
                    prepareInTransaction(store,async()=>{
                        let stored:unknown,manifest:unknown;
                        if(otherSlot==='CURRENT'){stored=await materializeSaveRecord(raw[0]);manifest=raw[1];}
                        else{const record=await materializeSaveRecord(raw[0]) as any;stored=record?.player;manifest=record?.manifest;}
                        if(!valid(stored,manifest))throw Error('Staged generation failed independent read-back verification');
                        if(digestOf(manifest)!==expectedCandidateDigest)throw Error('Staged generation no longer matches the requested generation');
                        return ()=>{
                            const token=head?.token??null;
                            store.put({kind:'ACTOR_EMPIRE_SAVE_HEAD',formatVersion:1,newest:liveSlot,
                                digests:{[liveSlot]:liveDigest,[otherSlot]:expectedCandidateDigest},token} satisfies SaveHead,headKey);
                            staged={slot:otherSlot,digest:expectedCandidateDigest,token};
                        };
                    });
                });
        }
    };
    /** Makes a staged generation live by rewriting only the head, if nothing was written since it was staged. */
    const promoteStagedGeneration=async({keys,staged}:PromoteStagedGenerationInput):Promise<{digest:string;token:string}>=>{
        const headKey=keys.current+HEAD_SUFFIX;let committed:{digest:string;token:string}|null=null;
        await mutate('promote staged save generation',store=>{
            readSnapshot(store,[headKey],raw=>{
                const head=isHead(raw[0])?raw[0] as SaveHead:null;
                if(!head||(head.token??null)!==staged.token||head.newest===staged.slot||head.digests?.[staged.slot]!==staged.digest){store.transaction.abort();return;}
                const kept=head.newest,keptDigest=head.digests?.[kept];
                if(!keptDigest){store.transaction.abort();return;}
                const token=newToken();
                store.put({kind:'ACTOR_EMPIRE_SAVE_HEAD',formatVersion:1,newest:staged.slot,
                    digests:{[kept]:keptDigest,[staged.slot]:staged.digest},token} satisfies SaveHead,headKey);
                committed={digest:staged.digest,token};
            });
        });
        if(!committed)throw Error('Staged generation could not be promoted');
        verifiedLive.set(keys.current,committed);
        return committed;
    };
    /* B3 (2026-11-15): writing a week's save (write, read back, check, flip) had a fixed 12-second limit. A slow phone
       with a big career always needs longer, so the save was cancelled and the week failed every time ("Retry week"
       for ever; export → import helped for a few weeks because the import writes a smaller save). The limit now
       follows this phone: three times its last save plus 4 s, at least 12 s and at most 90 s, and a save that runs out
       of time doubles the next one's limit (12 → 24 → 48 → 90 s), so a retry can finish. Kept on the device.
       Phase 1 of the week-speed plan (2026-11-17), item 3: kept per slot and scaled by the save's size
       (services/saveWriteLimits.ts), counted from when IndexedDB starts the write, and a timeout whose outcome the
       device never reported is checked against the head before the caller is told it failed. */
    const writeVerifiedGeneration=async({keys,generation:next,retainPrevious,expectedCandidateDigest,requireLive,alsoPut,keepPreChange}:WriteVerifiedGenerationInput)=>{
        const headKey=keys.current+HEAD_SUFFIX;let committed:{digest:string;token:string|null}|null=null;let refused=false;
        const units=saveSizeUnits(next.player),limit=saveWriteLimitMs(keys.current,units);let handOverAt=0;
        try{await mutate('write and verify atomic save generation',store=>{
            /** Writes the new generation into one slot, reads it back, checks it, then flips the head. */
            const writeSlot=(target:SlotName,head:SaveHead|null,kept:{slot:SlotName;digest:string}|null)=>{
                if(target==='CURRENT'){store.put(stored(next.player),keys.current);store.put(next.manifest,keys.integrity);}
                else store.put(generation(next.player,next.manifest,next.needsRecoveryCheckpoint===true),keys.previous);
                // These reads see the actual serialized writes inside this same
                // transaction. Any failure aborts the slot, header and backup together;
                // no intermediate generation is visible to another reader.
                readSnapshot(store,target==='CURRENT'?[keys.current,keys.integrity]:[keys.previous],raw=>{
                    prepareInTransaction(store,async()=>{
                        let stored:unknown,manifest:unknown;
                        if(target==='CURRENT'){stored=await materializeSaveRecord(raw[0]);manifest=raw[1];}
                        else{const record=await materializeSaveRecord(raw[0]) as any;stored=record?.player;manifest=record?.manifest;}
                        if(!valid(stored,manifest))throw Error('Stored current failed independent read-back verification');
                        if(digestOf(manifest)!==expectedCandidateDigest)throw Error('Stored current no longer matches the requested generation');
                        return ()=>{
                            store.delete(keys.candidate);
                            // Phase 1 (2026-11-17): small records committed with this save (a slot's first format marker).
                            for(const extra of alsoPut??[])store.put(extra.value,extra.key);
                            if(target==='CURRENT'&&(!head||head.newest==='CURRENT')&&!kept){
                                // Nothing flips: the old layout stays exactly as it was.
                                if(head)store.delete(headKey);
                                committed={digest:expectedCandidateDigest,token:null};
                                return;
                            }
                            const nextHead:SaveHead={kind:'ACTOR_EMPIRE_SAVE_HEAD',formatVersion:1,newest:target,
                                digests:{...(kept?{[kept.slot]:kept.digest}:{}),[target]:expectedCandidateDigest},token:newToken()};
                            store.put(nextHead,headKey);
                            committed={digest:expectedCandidateDigest,token:nextHead.token};
                        };
                    });
                });
            };
            const preKeys=keepPreChange?getPreChangeKeys(keys.current):null;
            readSnapshot(store,[headKey,keys.integrity,...(preKeys?[preKeys.meta]:[])],rawHead=>{
                const head=isHead(rawHead[0])?rawHead[0] as SaveHead:null;
                const liveSlot:SlotName=head?.newest==='PREVIOUS'?'PREVIOUS':'CURRENT';
                const otherSlot:SlotName=liveSlot==='CURRENT'?'PREVIOUS':'CURRENT';
                /* Phase 2b (2026-11-22): the slot's first format 2 save keeps its live copy first, once (no meta yet). */
                const needPreChange=Boolean(preKeys)&&!isPreChangeMeta(rawHead[2]);
                if(requireLive){
                    // Phase 1 (2026-11-17): Week Ahead's tap-time write lands only on the live copy captured at the tap.
                    const liveNow=liveSlot==='CURRENT'?digestOf(rawHead[1]):head?.digests?.PREVIOUS;
                    if(!liveNow||liveNow!==requireLive.digest||(head?.token??null)!==requireLive.token){refused=true;store.transaction.abort();return;}
                }
                // An oversized legacy save replaces its only copy and keeps no pre-change copy (it has no backup to keep).
                if(!retainPrevious){writeSlot(liveSlot,head,null);return;}
                const liveDigest=liveSlot==='CURRENT'?digestOf(rawHead[1]):head?.digests?.PREVIOUS;
                const known=verifiedLive.get(keys.current);
                if(known&&liveDigest&&known.digest===liveDigest&&known.token===(head?.token??null)){
                    // The live copy is the one this session verified: it can be kept as it is.
                    if(needPreChange&&preKeys&&keepPreChange){
                        readSnapshot(store,slotKeys(keys,liveSlot),raw=>{
                            putPreChangeCopy(store,preKeys,keepPreChange,liveSlot,raw);
                            writeSlot(otherSlot,head,{slot:liveSlot,digest:liveDigest});
                        });
                        return;
                    }
                    writeSlot(otherSlot,head,{slot:liveSlot,digest:liveDigest});return;
                }
                // Not proven by this session: read the live copy and check it, as the old path did.
                readSnapshot(store,slotKeys(keys,liveSlot),raw=>{
                    prepareInTransaction(store,async()=>{
                        let good=false,digest:string|undefined;
                        if(liveSlot==='CURRENT'){const old=await materializeOrInvalid(raw[0]);good=valid(old,raw[1]);digest=digestOf(raw[1]);}
                        else{const old=await materializeOrInvalid(raw[0]) as any;good=isGenerationRecord(old)&&valid(old.player,old.manifest);digest=digestOf(old?.manifest);}
                        // A live copy that fails never pushes out the good backup: the new save replaces it instead.
                        // Phase 2b (2026-11-22): only a live copy that passed is kept as the pre-change copy (the raw value just read).
                        return ()=>{
                            if(good&&digest){
                                if(needPreChange&&preKeys&&keepPreChange)putPreChangeCopy(store,preKeys,keepPreChange,liveSlot,raw);
                                writeSlot(otherSlot,head,{slot:liveSlot,digest});
                            }else writeSlot(liveSlot,head,null);
                        };
                    });
                });
            });
        },limit,()=>{handOverAt=Date.now();}).catch(error=>{
            if(String((error as {code?:unknown})?.code)==='TIMEOUT')learnSaveWrite(keys.current,{timedOut:true,limitMs:limit,units});
            throw error;
        });}catch(error){
            if(refused)throw Error('Week Ahead write refused: the save changed since the tap');
            // Phase 1 (2026-11-17): the device reported neither the abort nor the commit. Did this write land?
            if((error as {outcomeUnknown?:unknown})?.outcomeUnknown){
                const newest=await readNewestCommitted(keys).catch(()=>null);
                if(newest&&newest.digest===expectedCandidateDigest){verifiedLive.set(keys.current,newest);return;}
            }
            throw error;
        }
        learnSaveWrite(keys.current,{ms:Date.now()-handOverAt,units,limitMs:limit});
        if(committed)verifiedLive.set(keys.current,committed);
    };
    return {
        read:async key=>(await readMany([key]))[0],readMany,
        // Physical block transport remains an opt-in experiment on its existing
        // staging path. Production keeps exactly the same plain current layout.
        ...(options.blockPayloads?{}:{writeVerifiedGeneration,stageVerifiedGeneration,promoteStagedGeneration}),
        rememberVerifiedCurrent:(key:string,digest:string)=>{
            if(seenHeadTokens.has(key))verifiedLive.set(key,{digest,token:seenHeadTokens.get(key)??null});
        },
        /* Week Ahead (2026-11-12): the Week Ahead worker writes the week's save with its own store. It is handed
           what this session has verified about the live copy (the same trust rule: the head token must still
           match, or the copy is read and checked as before), and hands back what its write committed. */
        exportVerifiedLive:(key:string)=>{const known=verifiedLive.get(key);return known?{...known}:null;},
        importVerifiedLive:(key:string,info:{digest:string;token:string|null}|null)=>{
            if(info&&typeof info.digest==='string')verifiedLive.set(key,{digest:info.digest,token:info.token??null});
            else verifiedLive.delete(key);
        },
        write:async(key,value)=>{
            let physical=value;
            // Opt-in transport experiment: measured steady-state writes have
            // not established a speed benefit. Production keeps its old layout.
            if(options.blockPayloads&&value&&typeof value==='object'&&(value as any).kind==='ACTOR_EMPIRE_SAVE_GENERATION'){
                const record=value as StoredSaveGeneration;
                const currentKey=key.endsWith('__candidate')?key.slice(0,-'__candidate'.length):null;
                const previous=currentKey?(await readRaw([currentKey]))[0]:null;
                physical={...record,player:await packSavePlayer(record.player,previous)};
            }
            const [base,suffix]=splitKey(key);
            if(suffix==='')forget([base]);
            // A plain write of a save key makes that copy the live one, as before heads existed.
            await mutate('write save record '+key,store=>{store.put(physical,key);if(suffix==='')store.delete(base+HEAD_SUFFIX);});
        },
        remove:key=>{
            const [base,suffix]=splitKey(key);
            if(suffix==='')forget([base]);
            return mutate('remove save record '+key,store=>{store.delete(key);if(suffix==='')store.delete(base+HEAD_SUFFIX);});
        },
        promoteGeneration:({keys,retainPrevious,expectedCandidateDigest})=>promote([keys],retainPrevious,
            expectedCandidateDigest?Object.fromEntries([[keys.current,expectedCandidateDigest]]):{}),
        promoteGenerationBatch:({keys,expectedCandidateDigests})=>promote(keys,true,expectedCandidateDigests),
        recoverGeneration:({keys})=>{
            forget([keys.current]);
            return mutate('recover verified save generation',store=>{
                readSnapshot(store,[keys.current+HEAD_SUFFIX,keys.current,keys.integrity,keys.previous],raw=>{
                    const head=isHead(raw[0])?raw[0] as SaveHead:null;
                    const [current,integrity,previous]=raw.slice(1);
                    const liveSlot=liveSlotOf(head,previous);
                    prepareInTransaction(store,async()=>{
                        if(liveSlot==='PREVIOUS'){
                            // The live copy is the PREVIOUS record; the backup is CURRENT + integrity.
                            const backup=await materializeSaveRecord(current);
                            if(!valid(backup,integrity))throw Error('Stored previous failed recovery verification');
                            return ()=>{
                                store.put({player:previous.player,manifest:previous.manifest,quarantinedAt:Date.now()},keys.quarantine);
                                // As before heads, both slots then hold the recovered copy.
                                store.put(generation(current,integrity),keys.previous);
                                store.delete(keys.current+HEAD_SUFFIX);
                            };
                        }
                        const recovered=await materializeSaveRecord(previous) as StoredSaveGeneration|null;
                        if(!recovered||recovered.kind!=='ACTOR_EMPIRE_SAVE_GENERATION'||!valid(recovered.player,recovered.manifest))throw Error('Stored previous failed recovery verification');
                        return ()=>{
                            store.put({player:current,manifest:integrity,quarantinedAt:Date.now()},keys.quarantine);
                            store.put(previous.player,keys.current);store.put(previous.manifest,keys.integrity);
                            store.delete(keys.current+HEAD_SUFFIX);
                        };
                    });
                });
            });
        },
    };
};
