import test from 'node:test';
import assert from 'node:assert/strict';
import {agents,fixture,demoFeed,unavailableFeed,agentEvent,positionFor,statusText,findAgentRoute,roleLabel,deskNames} from './model.ts';
import {demoWire} from './wire.ts';
test('demo identities and receipt sequence are deterministic and clearly synthetic',()=>{
 assert.equal(new Set(fixture.map(e=>e.id)).size,fixture.length);
 assert.ok(fixture.every(e=>e.id.startsWith('DEMO-')&&e.source.includes('Synthetic')));
 assert.equal(demoFeed.kind,'demo');
});
test('unavailable feed does not silently fall back to demo or money data',()=>{
 assert.deepEqual(unavailableFeed.events,[]);
 assert.equal(agentEvent(unavailableFeed,'sentinel',100),undefined);
 assert.equal(statusText(undefined),'No recorded demo work');
});
test('only reached evidence is visible in an agent read model',()=>{
 assert.equal(agentEvent(demoFeed,'sentinel',1),undefined);
 assert.equal(agentEvent(demoFeed,'sentinel',2).facts.find(f=>f.label==='Estimated loss').value,'$25 (example)');
 assert.equal(statusText(agentEvent(demoFeed,'sentinel',2)),'Blocked · no paper order');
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


test('all visible role labels and route slugs are work-based, unique and non-fictional',()=>{
 const prohibited=/\b(Oracle|Atlas|Vega|Nova|Mira|Orion|Quill|Sentinel|Forge|Relay|Sage|Brain|Truth)\b/i;
 assert.equal(agents.length,11);
 assert.equal(new Set(agents.map(a=>a.routeKey)).size,agents.length);
 assert.ok(agents.every(a=>!prohibited.test(a.name)&&!prohibited.test(a.label)&&!prohibited.test(a.routeKey)));
 assert.equal(findAgentRoute('options-volatility-research').id,'vega');
 assert.equal(findAgentRoute('vega').routeKey,'options-volatility-research');
 assert.match(deskNames.equities,/Stocks/);
 assert.equal(roleLabel("MarketIntel"),"Global Market Research");
 assert.equal(roleLabel("unknown-role"),"Unverified work role");
});
test('every demo event maps to its exact observed role identifier and no roster role implies live work',()=>{
 fixture.forEach((event,i)=>{
  const agent=agents.find(a=>a.id===event.agent);
  assert.equal(agent.canonicalRole,demoWire[i].agent_role);
  assert.equal(agent.roleSource,"observed-wire-role");
 });
 assert.equal(agents.filter(a=>a.roleSource==="fixture-only-role").length,4);
 for(const agent of agents.filter(a=>a.roleSource==="fixture-only-role"))assert.equal(agentEvent(demoFeed,agent.id,999),undefined);
});
