/** Read-only synthetic snapshot transport. Never accepts arbitrary operational events. */
import {buildV2Feed,FIXTURE_AS_OF,FIXTURE_RUN,v2Fixture,type ReplayEvent} from "./replay-v2";
import type {Feed} from "./model";
export const DEMO_REPLAY_PATH="/api/traderoom/demo-replay";
export const POLL_MS=5000, TIMEOUT_MS=4000, STALE_MS=10000;
const noncePattern=/^[0-9a-f]{32}$/;
export function validReplayNonce(n:unknown):n is string{return typeof n==="string"&&noncePattern.test(n)}
export function createReplaySnapshot(nonce:string){
 if(!validReplayNonce(nonce))throw Error("Invalid request");
 return {kind:"DEMO_SYNTHETIC_SNAPSHOT",nonce,run_id:FIXTURE_RUN,as_of_ms:FIXTURE_AS_OF,sequence:v2Fixture.length,run_status:"held",events:v2Fixture};
}
function canonical(o:Record<string,unknown>){return JSON.stringify(Object.fromEntries(Object.entries(o).sort(([a],[b])=>a.localeCompare(b))))}
export function validateReplaySnapshot(value:unknown,nonce:string):Feed|null{
 if(!value||typeof value!=="object"||Array.isArray(value)||!validReplayNonce(nonce))return null;
 const v=value as Record<string,unknown>;
 if(Object.keys(v).sort().join(",")!=="as_of_ms,events,kind,nonce,run_id,run_status,sequence"||v.kind!=="DEMO_SYNTHETIC_SNAPSHOT"||v.nonce!==nonce||v.run_id!==FIXTURE_RUN||v.as_of_ms!==FIXTURE_AS_OF||v.sequence!==v2Fixture.length||v.run_status!=="held"||!Array.isArray(v.events)||v.events.length>100)return null;
 // Repeated byte-equivalent envelopes are harmless, but any altered or additional
 // field, even a valid-looking received_at, is outside this exact public fixture.
 for(const e of v.events){
  if(!e||typeof e!=="object"||Array.isArray(e))return null;
  const row=e as ReplayEvent,expected=v2Fixture[row.sequence-1];
  if(!expected||canonical(row)!==canonical(expected))return null;
 }
 const feed=buildV2Feed(v.events,FIXTURE_AS_OF);
 return feed.kind==="demo"?feed:null;
}
export type FetchReplay=typeof fetch;
export type ReplayHoldReason="offline"|"timeout"|"stale"|"authorization"|"server-unavailable"|"transport-unavailable"|"response-invalid"|"snapshot-invalid"|"aborted"|"manual-hold";
export type ReplayReadResult={kind:"accepted";feed:Feed}|{kind:"held";reason:ReplayHoldReason};
const held=(reason:ReplayHoldReason):ReplayReadResult=>({kind:"held",reason});
export const replayHoldLabel:Record<ReplayHoldReason,string>={offline:"Browser offline",timeout:"Snapshot request timed out",stale:"Snapshot freshness expired",authorization:"Replay session not authorized","server-unavailable":"Replay service unavailable","transport-unavailable":"Snapshot transport unavailable","response-invalid":"Snapshot response rejected","snapshot-invalid":"Snapshot validation failed",aborted:"Snapshot request canceled","manual-hold":"Replay not selected"};
// Return only fixed diagnostic enums: never response bodies, provider errors,
// credential details, or nonce values. Existing exact nonce and snapshot validation remain.
export async function requestReplaySnapshotResult(fetcher:FetchReplay,nonce:string,signal:AbortSignal):Promise<ReplayReadResult>{
 if(signal.aborted)return held("aborted");
 if(!validReplayNonce(nonce))return held("snapshot-invalid");
 try{
  const response=await fetcher(DEMO_REPLAY_PATH+"?nonce="+nonce,{method:"GET",credentials:"same-origin",cache:"no-store",redirect:"error",signal,headers:{Accept:"application/json"}});
  if(signal.aborted)return held("aborted");
  if(response.status===401||response.status===403)return held("authorization");
  if(!response.ok)return held("server-unavailable");
  if(response.redirected||!response.headers.get("content-type")?.startsWith("application/json"))return held("response-invalid");
  const length=Number(response.headers.get("content-length")||0);if(length>128000)return held("response-invalid");
  const body=await response.text();if(signal.aborted)return held("aborted");if(body.length>128000)return held("response-invalid");
  let value:unknown;try{value=JSON.parse(body)}catch{return held("response-invalid")}
  const feed=validateReplaySnapshot(value,nonce);return feed?{kind:"accepted",feed}:held("snapshot-invalid");
 }catch{return held(signal.aborted?"aborted":"transport-unavailable")}
}
export async function requestReplaySnapshot(fetcher:FetchReplay,nonce:string,signal:AbortSignal):Promise<Feed|null>{
 const result=await requestReplaySnapshotResult(fetcher,nonce,signal);return result.kind==="accepted"?result.feed:null;
}
type ReplayReadTicket={id:number;startedAt:number};
// A scheduled poll cannot cancel or overlap a healthy in-flight read. Timeout
// and explicit disconnect may invalidate it; a late completion never releases
// or replaces the new read. The 4 s / 10 s limits are unchanged.
export function createReplayReadGate(){
 let sequence=0,currentId:number|null=null;
 return {
  begin(now:number):ReplayReadTicket|null{if(currentId!==null||!Number.isFinite(now))return null;currentId=++sequence;return {id:currentId,startedAt:now}},
  current(ticket:ReplayReadTicket){return currentId===ticket.id},
  finish(ticket:ReplayReadTicket){if(currentId===ticket.id)currentId=null},
  invalidate(){currentId=null;sequence++},
  expired(ticket:ReplayReadTicket,now:number){return !Number.isFinite(now)||now<ticket.startedAt||now-ticket.startedAt>=TIMEOUT_MS}
 };
}
export function replaySnapshotFresh(receivedAt:number,now:number){return Number.isFinite(receivedAt)&&Number.isFinite(now)&&receivedAt>0&&now>=receivedAt&&now-receivedAt<STALE_MS}
export function replayNonce(){const bytes=crypto.getRandomValues(new Uint8Array(16));return [...bytes].map(b=>b.toString(16).padStart(2,"0")).join("")}
