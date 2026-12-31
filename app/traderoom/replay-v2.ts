/** Public synthetic-only subset of the reviewed v1.2.1 proposal.
 * Independent implementation of the public-safe event shape; no private receipt
 * envelopes, runtime endpoints, credentials, user data or actual market data.
 * The trusted clock and closed principal registry are local fixture inputs.
 * Production transport, ledger trust and trading are unconditionally held.
 */
import {z} from "zod";
import type {AgentId,FloorEvent,Feed} from "./model";
const roles=["MarketIntel","EquityResearch","Research","SafetyEngine","PaperExecution","Strategy","Treasury","Operations","TruthSerum","BrainSmart"] as const;
const rooms=["floor","market_wall","research_pod","committee","risk_station","execution_desk","treasury","audit_wall","strategy_lab"] as const;
const eventTypes=["run.state","assigned","evidence.validated","message.sent","message.received","task.handoff","debate.completed","risk.passed","risk.blocked","intent.claimed","paper_fill.recorded","intent.blocked","intent.skipped","reconciliation.ok","reconciliation.mismatch","strategy.started","strategy.completed","strategy.blocked"] as const;
const id=z.string().regex(/^[A-Za-z0-9][A-Za-z0-9_.:@/-]{0,127}$/),uuid=z.string().regex(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i),timestamp=z.string().max(40),digest=z.string().regex(/^[0-9a-f]{64}$/);
const evidence=z.array(id).min(1).max(16).refine(v=>new Set(v).size===v.length);
const text=z.string().min(1).max(280).refine(v=>!/[\u0000-\u001f\u007f]/.test(v));
const runStates=["configured","held","active","paused","killed","ended"] as const;
export const replayEventSchema=z.strictObject({
 event_id:uuid,run_id:uuid,sequence:z.number().int().min(1).max(500),payload_version:z.literal(2),event_type:z.enum(eventTypes),
 status:z.string().min(1).max(128),occurred_at:timestamp,received_at:timestamp.optional(),actor_id:id,agent_role:z.enum(roles),desk:z.enum(["equity","options","crypto"]).nullable(),room:z.enum(rooms),receipt_id:id,summary:text,
 task_id:id.optional(),entity_id:id.optional(),correlation_id:id.optional(),causation_id:uuid.optional(),failure_reason:text.optional(),evidence_refs:evidence.optional(),evidence_sha256:digest.optional(),
 message_id:id.optional(),sender_actor_id:id.optional(),recipient_actor_id:id.optional(),from_actor_id:id.optional(),to_actor_id:id.optional(),from_room:z.enum(rooms).optional(),strategy_id:id.optional(),run_status:z.enum(runStates).optional(),
});
export type ReplayEvent=z.infer<typeof replayEventSchema>;
type Role=ReplayEvent["agent_role"];type Room=ReplayEvent["room"];type Desk=ReplayEvent["desk"];type EType=ReplayEvent["event_type"];type RunState=NonNullable<ReplayEvent["run_status"]>|"unknown";
type Principal={actorId:string;agent:AgentId;role:Role;desk:Desk;room:Room};
const fixtureRoster:readonly Principal[]=Object.freeze([
 {actorId:"fixture-world-research",agent:"oracle",role:"MarketIntel",desk:null,room:"market_wall"},
 {actorId:"fixture-stock-research",agent:"atlas",role:"EquityResearch",desk:"equity",room:"research_pod"},
 {actorId:"fixture-options-research",agent:"vega",role:"Research",desk:"options",room:"research_pod"},
 {actorId:"fixture-crypto-research",agent:"nova",role:"Research",desk:"crypto",room:"research_pod"},
 {actorId:"fixture-risk-review",agent:"sentinel",role:"SafetyEngine",desk:"equity",room:"risk_station"},
 {actorId:"fixture-paper-execution",agent:"relay",role:"PaperExecution",desk:"equity",room:"execution_desk"},
 {actorId:"fixture-strategy-testing",agent:"forge",role:"Strategy",desk:null,room:"strategy_lab"},
 {actorId:"fixture-reconciliation",agent:"audit",role:"Treasury",desk:null,room:"treasury"},
 {actorId:"fixture-team-coordinator",agent:"robby",role:"Operations",desk:null,room:"floor"},
 {actorId:"fixture-evidence-review",agent:"truth",role:"TruthSerum",desk:"equity",room:"committee"},
 {actorId:"fixture-decision-review",agent:"brain",role:"BrainSmart",desk:"equity",room:"committee"},
].map(p=>Object.freeze(p as Principal)));
const byActor=new Map(fixtureRoster.map(p=>[p.actorId,p]));
export function fixturePrincipal(agent:AgentId){return fixtureRoster.find(p=>p.agent===agent)!}
const statuses:Record<Exclude<EType,"run.state">,readonly string[]>={
 assigned:["assigned"],"evidence.validated":["evidence.validated"],"message.sent":["sent"],"message.received":["received"],"task.handoff":["handoff"],"debate.completed":["debate.completed"],
 "risk.passed":["PASS"],"risk.blocked":["BLOCK"],"intent.claimed":["claimed"],"paper_fill.recorded":["filled","partially_filled"],"intent.blocked":["blocked"],"intent.skipped":["skipped"],"reconciliation.ok":["ok"],"reconciliation.mismatch":["mismatch"],"strategy.started":["started"],"strategy.completed":["completed"],"strategy.blocked":["blocked"],
};
const permitted:Partial<Record<EType,readonly Role[]>>={"run.state":["Operations"],"evidence.validated":["MarketIntel","EquityResearch","Research","TruthSerum"],"debate.completed":["BrainSmart"],"risk.passed":["SafetyEngine"],"risk.blocked":["SafetyEngine"],"intent.claimed":["PaperExecution"],"paper_fill.recorded":["PaperExecution"],"intent.blocked":["PaperExecution"],"intent.skipped":["PaperExecution"],"reconciliation.ok":["Treasury"],"reconciliation.mismatch":["Treasury"],"strategy.started":["Strategy"],"strategy.completed":["Strategy"],"strategy.blocked":["Strategy"]};
const financial=(t:EType)=>/^(risk\.|intent\.|paper_fill\.|reconciliation\.)/.test(t);
const candidate=(t:EType)=>t==="evidence.validated"||t==="debate.completed";
const reasonRequired=(t:EType)=>["risk.blocked","intent.blocked","intent.skipped","reconciliation.mismatch","strategy.blocked"].includes(t);
const terminal=(s:RunState)=>s==="killed"||s==="ended";
const sameEvidence=(a:ReplayEvent,b:ReplayEvent)=>!!a.evidence_sha256&&a.evidence_sha256===b.evidence_sha256&&!!a.evidence_refs&&JSON.stringify(a.evidence_refs)===JSON.stringify(b.evidence_refs);
function ns(value:string):bigint|null{
 const m=/^(\d{4})-(\d\d)-(\d\d)T(\d\d):(\d\d):(\d\d)(?:\.(\d{1,9}))?(?:Z|[+-](\d\d):(\d\d))$/.exec(value);
 if(!m)return null;
 const [yr,mo,d,h,min,sec]=m.slice(1,7).map(Number),leap=yr%4===0&&(yr%100!==0||yr%400===0);
 if(yr<1||mo<1||mo>12||d<1||d>[31,leap?29:28,31,30,31,30,31,31,30,31,30,31][mo-1]||h>23||min>59||sec>59||(m[8]&&(+m[8]>23||+m[9]>59)))return null;
 const ms=Date.parse(value);if(!Number.isFinite(ms))return null;
 return BigInt(ms)*BigInt(1000000)+BigInt((m[7]||"").padEnd(9,"0").slice(3));
}
const signature=(e:ReplayEvent)=>{const {received_at,...rest}=e;void received_at;return JSON.stringify(Object.fromEntries(Object.entries(rest).sort(([a],[b])=>a.localeCompare(b))))};
type Accepted={event:ReplayEvent;epoch:number};
export type ReplayResult={ok:true;events:readonly ReplayEvent[];runState:RunState}|{ok:false;reason:"schema"|"clock"|"principal"|"sequence"|"conflict"|"lifecycle"|"causality"|"fixture";events:readonly []};
export const FIXTURE_RUN="b07c8600-7100-4000-8000-000000000001";
export const FIXTURE_AS_OF=Date.parse("2024-01-02T00:30:00Z");
/** All-or-nothing fixture reader: invalid stream never presents a partial roster or causal activity.
 * Rejects all unsupported versions/event types. Restart requires complete trusted fixture prefix.
 */
export function projectSyntheticReplay(input:readonly unknown[],trustedNowMs=FIXTURE_AS_OF):ReplayResult{
 const fail=(reason:Extract<ReplayResult,{ok:false}>["reason"]):ReplayResult=>({ok:false,reason,events:[]});
 if(!Number.isSafeInteger(trustedNowMs)||trustedNowMs<=0)return fail("clock");
 const now=BigInt(trustedNowMs)*BigInt(1000000);
 if(!input.length||input.length>500)return fail("fixture");
 let state:RunState="unknown",epoch=0,lastTime:bigint|null=null;
 const events:ReplayEvent[]=[],byId=new Map<string,Accepted>(),seenActors=new Map<string,ReplayEvent>(),bySeq=new Map<number,ReplayEvent>(),receiptIds=new Set<string>(),messages=new Map<string,{sent:ReplayEvent;received?:ReplayEvent}>(),risk=new Map<string,Accepted>(),outcomes=new Map<string,Accepted>(),entities=new Set<string>(),strategies=new Map<string,ReplayEvent>();
 for(const raw of input){
  if(!raw||typeof raw!=="object"||Object.getPrototypeOf(raw)!==Object.prototype)return fail("schema");
  const parsed=replayEventSchema.safeParse(raw);if(!parsed.success)return fail("schema");const e=parsed.data,t=e.event_type;
  if(e.run_id!==FIXTURE_RUN)return fail("fixture");
  const occurred=ns(e.occurred_at),received=e.received_at?ns(e.received_at):occurred;
  if(occurred===null||received===null||occurred>now||received<occurred||received>now)return fail("clock");
  const principal=byActor.get(e.actor_id);
  if(!principal||principal.role!==e.agent_role||principal.desk!==e.desk||(permitted[t]&&!permitted[t]!.includes(principal.role)))return fail("principal");
  if(t!=="task.handoff"&&e.room!==principal.room)return fail("principal");
  if(t==="run.state"?e.status!==e.run_status:!statuses[t].includes(e.status))return fail("schema");
  if(t!=="run.state"&&e.run_status!==undefined)return fail("schema");
  if(reasonRequired(t)!==!!e.failure_reason)return fail("schema");
  const existing=bySeq.get(e.sequence),sameId=byId.get(e.event_id);
  if(existing||sameId){if(existing&&sameId&&existing.event_id===e.event_id&&signature(existing)===signature(e))continue;return fail("conflict")}
  if(e.sequence!==events.length+1)return fail("sequence");
  if(lastTime!==null&&occurred<lastTime)return fail("clock");
  if(receiptIds.has(e.receipt_id))return fail("conflict");
  if(terminal(state)&&(t!=="run.state"||e.run_status!==state))return fail("lifecycle");
  const cause=e.causation_id?byId.get(e.causation_id):undefined;
  if((candidate(t)||financial(t))&&(!e.entity_id||!e.correlation_id||!e.evidence_sha256||!e.evidence_refs))return fail("schema");
  if((candidate(t)||financial(t))&&state!=="active")return fail("lifecycle");
  if(financial(t)&&!t.startsWith("reconciliation.")&&e.desk===null)return fail("principal");
  if(t.startsWith("intent.")&&e.entity_id!==e.correlation_id)return fail("schema");
  if(t==="debate.completed"&&(!cause||cause.event.event_type!=="evidence.validated"||cause.event.entity_id!==e.entity_id||cause.event.correlation_id!==e.correlation_id||(cause.event.desk!==null&&cause.event.desk!==e.desk)||cause.epoch!==epoch||!sameEvidence(cause.event,e)))return fail("causality");
  if(t.startsWith("risk.")){
   if(risk.has(e.correlation_id!)||entities.has("risk:"+e.entity_id))return fail("conflict");
   if(!cause||!candidate(cause.event.event_type)||cause.event.correlation_id!==e.correlation_id||(cause.event.desk!==null&&cause.event.desk!==e.desk)||cause.epoch!==epoch||!sameEvidence(cause.event,e))return fail("causality");
  }
  const r=e.correlation_id?risk.get(e.correlation_id):undefined,o=e.correlation_id?outcomes.get(e.correlation_id):undefined;
  if(t==="intent.claimed"&&(!r||r.event.event_type!=="risk.passed"||r.event.event_id!==e.causation_id||r.event.desk!==e.desk||r.epoch!==epoch||!sameEvidence(r.event,e)||o))return fail("causality");
  if(t==="paper_fill.recorded"){
   if(entities.has("paper_fill:"+e.entity_id))return fail("conflict");
   if(!o||o.event.event_type!=="intent.claimed"||o.event.event_id!==e.causation_id||o.event.actor_id!==e.actor_id||o.event.desk!==e.desk||o.epoch!==epoch||!sameEvidence(o.event,e))return fail("causality");
  }
  if(t==="intent.blocked"||t==="intent.skipped"){
   const blocked=r&&r.event.event_type==="risk.blocked"&&r.event.event_id===e.causation_id&&r.event.desk===e.desk&&r.epoch===epoch&&sameEvidence(r.event,e)&&!o;
   const claim=o&&o.event.event_type==="intent.claimed"&&o.event.event_id===e.causation_id&&o.event.actor_id===e.actor_id&&o.event.desk===e.desk&&o.epoch===epoch&&sameEvidence(o.event,e);
   if(!blocked&&!claim)return fail("causality");
  }
  if(t.startsWith("reconciliation.")){
   if(entities.has("reconciliation:"+e.entity_id))return fail("conflict");
   if(!cause||!["paper_fill.recorded","intent.blocked","intent.skipped"].includes(cause.event.event_type)||!sameEvidence(cause.event,e)||cause.event.correlation_id!==e.correlation_id||(e.desk!==null&&e.desk!==cause.event.desk))return fail("causality");
  }
  if(t==="message.sent"||t==="message.received"){
   if(state!=="active")return fail("lifecycle");
   if(!e.message_id||!e.sender_actor_id||!e.recipient_actor_id||e.sender_actor_id===e.recipient_actor_id||!e.correlation_id||!e.task_id||!byActor.has(e.sender_actor_id)||!byActor.has(e.recipient_actor_id))return fail("schema");
   if(e.actor_id!==(t==="message.sent"?e.sender_actor_id:e.recipient_actor_id))return fail("principal");
   if(t==="message.sent"){
    if(messages.has(e.message_id)||!seenActors.has(e.recipient_actor_id))return fail("causality");
   }else{
    const m=messages.get(e.message_id);
    if(!m||m.received||byId.get(m.sent.event_id)?.epoch!==epoch||m.sent.event_id!==e.causation_id||m.sent.sender_actor_id!==e.sender_actor_id||m.sent.recipient_actor_id!==e.recipient_actor_id||m.sent.correlation_id!==e.correlation_id||m.sent.task_id!==e.task_id)return fail("causality");
   }
  }else if(e.message_id||e.sender_actor_id||e.recipient_actor_id)return fail("schema");
  if(t==="task.handoff"){
   if(state!=="active")return fail("lifecycle");
   const prior=seenActors.get(e.actor_id);
   if(e.from_actor_id!==e.actor_id||!e.to_actor_id||e.to_actor_id===e.actor_id||!seenActors.has(e.to_actor_id)||!e.task_id||!e.evidence_refs||!e.evidence_sha256||!e.from_room||e.from_room!==prior?.room||e.room!==byActor.get(e.to_actor_id)?.room)return fail("causality");
   if(!cause||cause.event.event_type!=="message.received"||cause.event.sender_actor_id!==e.actor_id||cause.event.recipient_actor_id!==e.to_actor_id||cause.event.task_id!==e.task_id||cause.event.correlation_id!==e.correlation_id)return fail("causality");
   const source=events.find(x=>x.event_type==="evidence.validated"&&x.actor_id===e.actor_id&&x.correlation_id===e.correlation_id&&sameEvidence(x,e));if(!source||byId.get(source.event_id)?.epoch!==epoch||cause.epoch!==epoch)return fail("causality");
  }else if(e.from_actor_id||e.to_actor_id||e.from_room)return fail("schema");
  if(t.startsWith("strategy.")){
   if(!e.strategy_id||!e.evidence_refs||!e.evidence_sha256||state!=="active")return fail("lifecycle");
   const prev=strategies.get(e.strategy_id);
   if(t==="strategy.started"?!!prev:!prev||prev.event_type!=="strategy.started"||prev.actor_id!==e.actor_id||e.causation_id!==prev.event_id||!sameEvidence(prev,e))return fail("causality");
  }else if(e.strategy_id)return fail("schema");
  if(e.causation_id&&!cause)return fail("causality");
  if(t==="run.state"){
   if(!e.run_status)return fail("schema");if(e.run_status==="active"&&state!=="active")epoch++;state=e.run_status;
  }
  const accepted={event:e,epoch};events.push(e);byId.set(e.event_id,accepted);bySeq.set(e.sequence,e);seenActors.set(e.actor_id,e);receiptIds.add(e.receipt_id);lastTime=occurred;
  if(t.startsWith("risk.")){risk.set(e.correlation_id!,accepted);entities.add("risk:"+e.entity_id)}
  if(t.startsWith("intent.")||t==="paper_fill.recorded")outcomes.set(e.correlation_id!,accepted);
  if(t==="paper_fill.recorded")entities.add("paper_fill:"+e.entity_id);
  if(t.startsWith("reconciliation."))entities.add("reconciliation:"+e.entity_id);
  if(t==="message.sent")messages.set(e.message_id!,{sent:e});
  if(t==="message.received")messages.set(e.message_id!,{sent:messages.get(e.message_id!)!.sent,received:e});
  if(t.startsWith("strategy."))strategies.set(e.strategy_id!,e);
 }
 return {ok:true,events,runState:state};
}
const positive={refs:["fixture-note-a","fixture-policy-a"],sha:"05554771299902655c9df123728af7f11f1f1a4f542bd9b1f153482cf7611bea",id:"fixture-candidate-a",statement:"Synthetic positive chain; no actual market or order data"} as const;
const blocked={refs:["fixture-note-b","fixture-policy-example-25-vs-10"],sha:"91eefa615b66aebb95e4bc7186f9be00bc388fc6e59e8a3782dd6284b5c0c9b0",id:"fixture-candidate-b",statement:"Synthetic risk estimate 25 USD versus example limit 10 USD; no actual money"} as const;
const strategy={refs:["fixture-strategy-research"],sha:"42bc83c8f6a1418d26340e9672c90d3dbb58eeaee2bab15c0d0e5ff46080e6a8",id:"fixture-strategy-check",statement:"Synthetic strategy test only; no actual validated promotion"} as const;
export const fixtureEvidenceBundles=Object.freeze([positive,blocked,strategy].map(b=>Object.freeze({...b,refs:Object.freeze([...b.refs])})));
const evId=(n:number)=>"b07c8600-7100-4000-9000-"+String(n).padStart(12,"0");
const seed=(n:number,agent:AgentId,t:EType,status:string,summary:string,extra:Partial<ReplayEvent>={}):ReplayEvent=>{
 const p=fixturePrincipal(agent);return {event_id:evId(n),run_id:FIXTURE_RUN,sequence:n,payload_version:2,event_type:t,status,summary,actor_id:p.actorId,agent_role:p.role,desk:p.desk,room:p.room,receipt_id:"FIXTURE-R-"+String(n).padStart(3,"0"),occurred_at:"2024-01-02T00:"+String(n).padStart(2,"0")+":00Z",...extra};
};
const bundle=(b:typeof positive|typeof blocked|typeof strategy)=>({correlation_id:b.id,evidence_refs:[...b.refs],evidence_sha256:b.sha});
const typed=(b:typeof positive|typeof blocked,entity:string,cause?:number)=>({...bundle(b),entity_id:entity,...(cause?{causation_id:evId(cause)}:{})});
const msg={message_id:"fixture-message-1",sender_actor_id:fixturePrincipal("oracle").actorId,recipient_actor_id:fixturePrincipal("atlas").actorId,task_id:"fixture-task-a",correlation_id:positive.id};
export const v2Fixture:readonly ReplayEvent[]=Object.freeze([
 seed(1,"robby","run.state","active","Fixture run state recorded",{run_status:"active"}),
 seed(2,"atlas","assigned","assigned","Stock research receives a synthetic assignment",{task_id:"fixture-task-a"}),
 seed(3,"oracle","evidence.validated","evidence.validated","Research note ready for review",{task_id:"fixture-task-a",...typed(positive,positive.id)}),
 seed(4,"oracle","message.sent","sent","Fixture message: review the example evidence note",msg),
 seed(5,"atlas","message.received","received","Fixture message receipt acknowledged",{...msg,causation_id:evId(4)}),
 seed(6,"oracle","task.handoff","handoff","Evidence handoff to Stock Trend Research",{...bundle(positive),task_id:"fixture-task-a",from_actor_id:msg.sender_actor_id,to_actor_id:msg.recipient_actor_id,from_room:"market_wall",room:"research_pod",causation_id:evId(5)}),
 seed(7,"atlas","evidence.validated","evidence.validated","Stock research validates the synthetic evidence bundle",{...typed(positive,positive.id),task_id:"fixture-task-a"}),
 seed(8,"brain","debate.completed","debate.completed","Decision review completes the example countercase",typed(positive,positive.id,7)),
 seed(9,"sentinel","risk.passed","PASS","Fixture independent risk review passes",typed(positive,"fixture-risk-a",8)),
 seed(10,"relay","intent.claimed","claimed","Virtual intent claim receipt recorded",typed(positive,positive.id,9)),
 seed(11,"relay","paper_fill.recorded","filled","Synthetic fill receipt recorded; no order sent",typed(positive,"fixture-fill-a",10)),
 seed(12,"audit","reconciliation.ok","ok","Synthetic fill chain reconciled",typed(positive,"fixture-reconcile-a",11)),
 seed(13,"atlas","evidence.validated","evidence.validated","Second synthetic candidate evidence recorded",typed(blocked,blocked.id)),
 seed(14,"brain","debate.completed","debate.completed","Decision review completes the second example",typed(blocked,blocked.id,13)),
 seed(15,"sentinel","risk.blocked","BLOCK","Risk stopped a sample order",{...typed(blocked,"fixture-risk-b",14),failure_reason:"RISK_LIMIT_EXCEEDED"}),
 seed(16,"relay","intent.skipped","skipped","Virtual intent skipped after risk block",{...typed(blocked,blocked.id,15),failure_reason:"RISK_LIMIT_EXCEEDED"}),
 seed(17,"audit","reconciliation.ok","ok","Blocked decision receipt reconciled",typed(blocked,"fixture-reconcile-b",16)),
 seed(18,"forge","strategy.started","started","Synthetic strategy test starts",{...bundle(strategy),strategy_id:strategy.id}),
 seed(19,"forge","strategy.completed","completed","Synthetic strategy test receipt recorded",{...bundle(strategy),strategy_id:strategy.id,causation_id:evId(18)}),
 seed(20,"robby","run.state","held","Fixture replay ends with paper pilot held",{run_status:"held"}),
].map(e=>{if(e.evidence_refs)Object.freeze(e.evidence_refs);return Object.freeze(e)}));
export const V2_INITIAL_CURSOR=2;
const unavailable:Feed={kind:"unavailable",reason:"Synthetic fixture failed identity, clock or causal validation",events:[]};
export const staleReplayFeed:Feed={kind:"unavailable",reason:"Stale-feed example: prior events withheld; no connected backend",events:[]};
export function buildV2Feed(input:readonly unknown[]=v2Fixture,clock=FIXTURE_AS_OF):Feed{
 const result=projectSyntheticReplay(input,clock);if(!result.ok)return unavailable;
 // UI fixtures are closed to exact locally authored envelopes, not arbitrary valid-looking external events.
 if(result.events.length!==v2Fixture.length||result.events.some((e,i)=>signature(e)!==signature(v2Fixture[i])))return unavailable;
 const byId=new Map(result.events.map(e=>[e.event_id,e]));
 return {kind:"demo",events:result.events.map(e=>{
  const p=byActor.get(e.actor_id)!,t=e.event_type,kind:FloorEvent["kind"]=t==="risk.blocked"||t==="intent.blocked"||t==="intent.skipped"?"block":t==="risk.passed"||t==="debate.completed"||t==="assigned"||t==="task.handoff"||t.startsWith("message.")?"review":financial(t)||t==="strategy.completed"?"receipt":"note";
  let why="This is a local synthetic receipt chain, not verified market data.",next="Review the next reached fixture receipt. No order or real ledger is connected.";
  const facts:{label:string;value:string}[]=[{label:"Record",value:"Synthetic fixture only"},{label:"Receipt",value:e.receipt_id}];
  if(t==="risk.blocked"&&e.correlation_id===blocked.id){why="The synthetic example estimates $25 of possible loss against a $10 example limit.";next="The fixture blocks risk; no actual or simulated execution service was called.";facts.push({label:"Estimated loss",value:"$25 (example)"},{label:"Limit",value:"$10 (example)"},{label:"Reason code",value:e.failure_reason!})}
  if(t==="risk.passed")why="A typed example PASS permits the next virtual receipt in this replay only; it is not an authorization.";
  if(t==="intent.claimed")why="A virtual claim is recorded after the exact example risk PASS, not an order submission.";
  if(t==="paper_fill.recorded")why="A synthetic fill receipt follows the same virtual claim; no price, quantity, balance, broker or actual paper order exists.";
  if(t==="reconciliation.ok")why="The fixture reconciles the exact prior synthetic outcome receipt. No actual ledger or money values are asserted.";
  if(t==="task.handoff")why="The typed handoff follows the exact received message and matching evidence bundle.";
  if(e.failure_reason&&!facts.some(f=>f.label==="Reason code"))facts.push({label:"Reason code",value:e.failure_reason});
  let message:FloorEvent["message"],choreography:FloorEvent["choreography"];
  if(t==="message.sent"||t==="message.received"){
   const sent=t==="message.sent"?e:byId.get(e.causation_id!)!;message={id:e.message_id!,sender:byActor.get(e.sender_actor_id!)!.agent,recipient:byActor.get(e.recipient_actor_id!)!.agent,phase:t==="message.sent"?"sent":"received",text:sent.summary,receiptId:e.receipt_id};choreography={kind:"message",receiptId:e.receipt_id};why="A typed local message event records this exact sender, recipient and receipt; no real communication occurred.";
  }
  if(t==="task.handoff"&&e.from_actor_id===fixturePrincipal("oracle").actorId&&e.to_actor_id===fixturePrincipal("atlas").actorId){
   choreography={kind:"handoff",receiptId:e.receipt_id,waypoints:[[-2.60,-4.15],[-2.60,-3.20],[-2.75,-1.85],[-3.30,-.60]],recipient:"atlas"};
  }
  return {id:"DEMO-V2-"+String(e.sequence).padStart(2,"0"),agent:p.agent,tick:e.occurred_at.slice(11,16),kind,title:e.summary,why,next,source:"Synthetic v2 fixture · not market data",facts,wireRef:{eventId:e.event_id,runId:e.run_id,sequence:e.sequence,eventType:t,agentRole:e.agent_role,marketDesk:e.desk,actorId:e.actor_id,payloadVersion:2,occurredAt:e.occurred_at,status:e.status,receiptId:e.receipt_id,correlationId:e.correlation_id,causationId:e.causation_id,evidenceRefs:e.evidence_refs,evidenceSha256:e.evidence_sha256,failureReason:e.failure_reason},message,choreography};
 })};
}
export const v2DemoFeed=buildV2Feed();
