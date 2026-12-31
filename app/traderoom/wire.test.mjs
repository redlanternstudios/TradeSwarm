import test from "node:test";
import assert from "node:assert/strict";
import {demoWire,initialWireState,applyWire,connectionBadge,projectDemoWire,bindDemoFloorEvents} from "./wire.ts";
import {fixture,agents} from "./model.ts";
test("wire rejects invalid, duplicate, foreign and gaps without mutation",()=>{
 let state=initialWireState(demoWire[0].run_id);
 assert.equal(applyWire(state,demoWire[1]).status,"gap");
 assert.equal(applyWire(state,{...demoWire[0],unknown:true}).status,"invalid");
 assert.equal(applyWire(state,{...demoWire[0],run_id:"22222222-2222-4222-8222-222222222222"}).status,"foreign_run");
 assert.equal(state.lastSequence,0);
 state=applyWire(state,demoWire[0]).state;
 assert.equal(applyWire(state,demoWire[0]).status,"duplicate");
 assert.equal(applyWire(state,demoWire[2]).status,"gap");
 assert.equal(state.lastSequence,1);
 for(const ev of demoWire.slice(1))state=applyWire(state,ev).state;
 assert.equal(state.lastSequence,4);
 assert.equal(state.needsSnapshot,true);
 assert.equal(projectDemoWire().length,4);
});
test("heartbeat freshness never labels demo or disconnected live",()=>{
 assert.equal(connectionBadge("DEMO",true,10,10),"DEMO");
 assert.equal(connectionBadge("REPLAY",true,10,10),"REPLAY");
 assert.equal(connectionBadge("LIVE",false,10,10),"DISCONNECTED");
 assert.equal(connectionBadge("LIVE",true,10,15010),"STALE");
 assert.equal(connectionBadge("LIVE",true,10,100),"HELD");
 assert.equal(connectionBadge("LIVE",true,NaN,100),"STALE");
 assert.equal(connectionBadge("LIVE",true,101,100),"STALE");
 assert.equal(connectionBadge("LIVE",true,10,Infinity),"STALE");
 assert.equal(connectionBadge("LIVE",true,undefined,100),"STALE");
 assert.equal(connectionBadge("LIVE",true,-10,100),"STALE");
});


test("conflicting IDs, sequence gaps and mutated duplicate payload hold the consumer",()=>{
 let state=initialWireState(demoWire[0].run_id);
 state=applyWire(state,demoWire[0]).state;
 const attempts=[{...demoWire[0],sequence:2},{...demoWire[1],sequence:1},{...demoWire[0],summary:"Changed payload"}];
 for(const event of attempts){const r=applyWire(state,event);assert.equal(r.status,"conflict");assert.equal(r.state.lastSequence,1);assert.equal(r.state.needsReplay,true);assert.equal(r.state.needsSnapshot,true)}
 const gap=applyWire(state,demoWire[2]);assert.equal(gap.status,"gap");assert.equal(gap.state.lastSequence,1);assert.equal(gap.state.needsReplay,true);assert.equal(gap.state.needsSnapshot,true);
 assert.equal(applyWire(state,demoWire[0]).status,"duplicate");
});
test("demo presentation binds exact source IDs/roles/time, independent of input array order",()=>{
 assert.equal(bindDemoFloorEvents(fixture,agents,demoWire).kind,"demo");
 assert.equal(bindDemoFloorEvents(fixture,agents,[...demoWire].reverse()).kind,"demo");
 assert.equal(bindDemoFloorEvents(fixture,agents,demoWire.slice(1)).kind,"unavailable");
 const mutations=[{summary:"Wrong summary"},{agent_role:"SafetyEngine"},{occurred_at:"2024-01-01T00:01:01Z"},{event_type:"assigned"},{run_id:"22222222-2222-4222-8222-222222222222"},{status:"unexpected"},{receipt_id:"invented"}];
 for(const m of mutations)assert.equal(bindDemoFloorEvents(fixture,agents,[{...demoWire[0],...m},...demoWire.slice(1)]).kind,"unavailable");
 assert.equal(bindDemoFloorEvents(fixture,agents,[...demoWire.slice(0,2),{...demoWire[2],failure_reason:"CHANGED"},demoWire[3]]).kind,"unavailable");
 assert.equal(bindDemoFloorEvents(fixture,agents,[...demoWire.slice(0,2),{...demoWire[2],receipt_id:"WRONG"},demoWire[3]]).kind,"unavailable");
 assert.equal(bindDemoFloorEvents(fixture,agents,[...demoWire.slice(0,2),{...demoWire[2],correlation_id:"WRONG"},demoWire[3]]).kind,"unavailable");
});
