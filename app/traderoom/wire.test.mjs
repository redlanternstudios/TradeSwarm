import test from "node:test";
import assert from "node:assert/strict";
import {demoWire,initialWireState,applyWire,connectionBadge,projectDemoWire} from "./wire.ts";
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
 assert.equal(connectionBadge("LIVE",true,10,100),"LIVE PAPER");
});

