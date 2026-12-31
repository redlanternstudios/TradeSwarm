import test from 'node:test';
import assert from 'node:assert/strict';
import {agents,fixture,demoFeed,unavailableFeed,agentEvent,positionFor,statusText} from './model.ts';
test('demo identities and receipt sequence are deterministic and clearly synthetic',()=>{
 assert.equal(new Set(fixture.map(e=>e.id)).size,fixture.length);
 assert.ok(fixture.every(e=>e.id.startsWith('DEMO-')&&e.source.includes('Synthetic')));
 assert.equal(demoFeed.kind,'demo');
});
test('unavailable feed does not silently fall back to demo or money data',()=>{
 assert.deepEqual(unavailableFeed.events,[]);
 assert.equal(agentEvent(unavailableFeed,'sentinel',100),undefined);
 assert.equal(statusText(undefined),'No reached event');
});
test('only reached evidence is visible in an agent read model',()=>{
 assert.equal(agentEvent(demoFeed,'sentinel',1),undefined);
 assert.equal(agentEvent(demoFeed,'sentinel',2).facts.find(f=>f.label==='Estimated loss').value,'$25 (example)');
 assert.equal(statusText(agentEvent(demoFeed,'sentinel',2)),'Blocked · no order');
});
test('only the assigned agent moves and the route is reversible',()=>{
 const atlas=agents.find(a=>a.id==='atlas'),nova=agents.find(a=>a.id==='nova');
 const event=fixture[1];
 assert.deepEqual(positionFor(atlas,event,0,false),atlas.home);
 assert.deepEqual(positionFor(atlas,event,.4,false),event.destination);
 assert.deepEqual(positionFor(atlas,event,1,false),atlas.home);
 assert.deepEqual(positionFor(nova,event,.4,false),nova.home);
 assert.deepEqual(positionFor(atlas,event,.4,true),atlas.home);
});
test('blocked example remains at its risk station',()=>{
 const sentinel=agents.find(a=>a.id==='sentinel');
 assert.deepEqual(positionFor(sentinel,fixture[2],.5,false),sentinel.home);
});

