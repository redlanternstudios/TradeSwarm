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
export async function requestReplaySnapshot(fetcher:FetchReplay,nonce:string,signal:AbortSignal):Promise<Feed|null>{
 if(!validReplayNonce(nonce))return null;
 const response=await fetcher(DEMO_REPLAY_PATH+"?nonce="+nonce,{method:"GET",credentials:"same-origin",cache:"no-store",redirect:"error",signal,headers:{Accept:"application/json"}});
 if(!response.ok||response.redirected||!response.headers.get("content-type")?.startsWith("application/json"))return null;
 const length=Number(response.headers.get("content-length")||0);if(length>128000)return null;
 const body=await response.text();if(body.length>128000||signal.aborted)return null;
 try{return validateReplaySnapshot(JSON.parse(body),nonce)}catch{return null}
}
export function replayNonce(){const bytes=crypto.getRandomValues(new Uint8Array(16));return [...bytes].map(b=>b.toString(16).padStart(2,"0")).join("")}
