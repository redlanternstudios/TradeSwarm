import test from "node:test";import assert from "node:assert/strict";import {registerHooks} from "node:module";import {readFileSync} from "node:fs";
const hook=registerHooks({resolve(specifier,context,next){if(specifier==="./replay-v2")return next("./replay-v2.ts",context);return next(specifier,context)}});
const {createReplaySnapshot,validateReplaySnapshot,requestReplaySnapshot,requestReplaySnapshotResult,createReplayReadGate,replaySnapshotFresh,validReplayNonce,POLL_MS,TIMEOUT_MS,STALE_MS}=await import("./replay-transport.ts");hook.deregister();
const nonce="a".repeat(32),snap=()=>structuredClone(createReplaySnapshot(nonce)),accept=s=>assert.equal(validateReplaySnapshot(s,nonce)?.kind,"demo"),reject=s=>assert.equal(validateReplaySnapshot(s,nonce),null);
test("exact fixture-only snapshot yields all 20 causal events, never live or actual money",()=>{const s=snap();accept(s);assert.equal(s.run_status,"held");assert.equal(s.sequence,20);assert.equal(validateReplaySnapshot(s,nonce).events[5].choreography.receiptId,"FIXTURE-R-006");assert.equal(validReplayNonce("wrong"),false);assert.throws(()=>createReplaySnapshot("wrong"));assert.ok(TIMEOUT_MS<POLL_MS&&POLL_MS<STALE_MS)});
test("incomplete, out-of-order, gap, overlap, conflicting id or unsupported receipt fails closed",()=>{let s=snap();s.events.pop();reject(s);s=snap();s.events.splice(2,1);reject(s);s=snap();[s.events[2],s.events[3]]=[s.events[3],s.events[2]];reject(s);s=snap();s.events[2].sequence=2;reject(s);s=snap();s.events[2].event_id=s.events[1].event_id;reject(s);s=snap();s.events[2].payload_version=1;reject(s);s=snap();s.events.splice(4,0,structuredClone(s.events[3]));accept(s);s.events[4].summary="different";reject(s)});
test("old challenge, wrong source/run, unknown fields, clocks and money never accepted",()=>{for(const [k,v] of Object.entries({nonce:"b".repeat(32),kind:"LIVE",run_id:"other",as_of_ms:0,sequence:19,run_status:"active",balances:0})){const s=snap();s[k]=v;reject(s)}for(const [k,v] of Object.entries({received_at:"2024-01-02T00:04:01Z",actor_id:"unknown",price:1,summary:"different"})){const s=snap();s.events[3][k]=v;reject(s)}});
test("actual fetch boundary is same-origin/no-store, rejects response redirect/status/type and stale challenge",async()=>{const ctrl=new AbortController(),res=body=>new Response(JSON.stringify(body),{headers:{"Content-Type":"application/json"}});let request;const accepted=await requestReplaySnapshot(async(u,o)=>{request={u,o};return res(snap())},nonce,ctrl.signal);assert.equal(accepted.events.length,20);assert.equal(request.u,"/api/traderoom/demo-replay?nonce="+nonce);assert.equal(request.o.cache,"no-store");assert.equal(request.o.credentials,"same-origin");assert.equal(request.o.redirect,"error");for(const response of [new Response("unauthenticated",{status:401}),new Response("error",{status:503}),new Response(JSON.stringify(snap())),new Response("{}",{headers:{"Content-Type":"application/json","Content-Length":"128001"}}),res({...snap(),nonce:"b".repeat(32)})])assert.equal(await requestReplaySnapshot(async()=>response,nonce,ctrl.signal),null);ctrl.abort();assert.equal(await requestReplaySnapshot(async()=>res(snap()),nonce,ctrl.signal),null)});

test("serialized polling never overlaps a healthy pending read; canceled completion cannot replace a newer read",async()=>{
 const gate=createReplayReadGate(),first=gate.begin(10);assert.ok(first);assert.equal(gate.begin(20),null);
 let resolve;const pending=requestReplaySnapshotResult(()=>new Promise(r=>{resolve=r}),nonce,new AbortController().signal);
 gate.invalidate();const second=gate.begin(30);assert.ok(second);assert.notEqual(first.id,second.id);
 resolve(new Response(JSON.stringify(snap()),{headers:{"Content-Type":"application/json"}}));assert.equal((await pending).kind,"accepted");
 assert.equal(gate.current(first),false);gate.finish(first);assert.equal(gate.current(second),true);assert.equal(gate.begin(40),null);gate.finish(second);assert.ok(gate.begin(50));
});
test("strict read and freshness elapsed gates survive late timer callbacks",()=>{
 const gate=createReplayReadGate(),ticket=gate.begin(100);assert.ok(ticket);
 assert.equal(gate.expired(ticket,100+TIMEOUT_MS-1),false);assert.equal(gate.expired(ticket,100+TIMEOUT_MS),true);
 assert.equal(gate.expired(ticket,99),true);assert.equal(gate.expired(ticket,NaN),true);
 assert.equal(replaySnapshotFresh(100,100+STALE_MS-1),true);assert.equal(replaySnapshotFresh(100,100+STALE_MS),false);
 assert.equal(replaySnapshotFresh(0,100),false);assert.equal(replaySnapshotFresh(100,99),false);
 // Expire the displayed snapshot while the next in-flight read keeps its own deadline.
 assert.equal(replaySnapshotFresh(100,100+STALE_MS),false);assert.equal(gate.current(ticket),true);
});
test("safe diagnostic enums distinguish auth, service, invalid, abort and network without exposing errors",async()=>{
 const ctrl=new AbortController(),headers={"Content-Type":"application/json"};
 for(const [response,reason] of [[new Response("private",{status:401}),"authorization"],[new Response("private",{status:403}),"authorization"],[new Response("private",{status:503}),"server-unavailable"],[new Response("private"),"response-invalid"],[new Response("not json",{headers}),"response-invalid"],[new Response(JSON.stringify({...snap(),nonce:"c".repeat(32)}),{headers}),"snapshot-invalid"]]){
  assert.deepEqual(await requestReplaySnapshotResult(async()=>response,nonce,ctrl.signal),{kind:"held",reason});
 }
 assert.deepEqual(await requestReplaySnapshotResult(async()=>{throw Error("private")},nonce,ctrl.signal),{kind:"held",reason:"transport-unavailable"});
 ctrl.abort();assert.deepEqual(await requestReplaySnapshotResult(async()=>{throw Error("unexpected")},nonce,ctrl.signal),{kind:"held",reason:"aborted"});
});
test("UI source uses one in-flight gate, independent expiry and strict post-response deadline",()=>{
 const room=readFileSync(new URL("./TradeRoom.tsx",import.meta.url),"utf8");
 assert.match(room,/const ticket=gate\.begin\(performance\.now\(\)\);if\(!ticket\)return/);
 assert.match(room,/if\(!active\|\|!gate\.current\(ticket\)\)return/);
 assert.match(room,/if\(gate\.expired\(ticket,now\)\)\{request\.abort\(\);hold\("timeout"\);return\}/);
 assert.match(room,/expiry=window\.setInterval\(\(\)=>\{if\(freshAt\.current&&!isReplayCurrent\(\)\)hold\("stale"\)\},1000\)/);
 assert.doesNotMatch(room,/const id=\+\+requestId;controller\?\.abort/);
});
