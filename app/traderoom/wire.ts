/** Frozen TradeRoom realtime v1.0.0 wire contract; read-only consumer boundary.
 * Transport remains intentionally disconnected. Never compute cash from events.
 */
import {z} from "zod";
export const wireEventSchema=z.strictObject({
 event_id:z.string().uuid(),run_id:z.string().uuid(),sequence:z.number().int().min(1),
 event_type:z.enum(["assigned","evidence.validated","evidence.rejected","debate.completed","challenger.rejected","handoff","worker.offline","idle","risk.passed","risk.blocked","intent.claimed","paper_fill.recorded","intent.blocked","intent.skipped","reconciliation.ok","reconciliation.mismatch","paused","resumed","killed","run.ended"]),
 payload_version:z.literal(1),status:z.string(),occurred_at:z.string().datetime({offset:true}),
 desk:z.enum(["equity","options","crypto"]).nullable().optional(),agent_role:z.string().max(64).nullable().optional(),
 room:z.enum(["floor","market_wall","research_pod","committee","risk_station","execution_desk","treasury","audit_wall"]).nullable().optional(),
 task_id:z.string().nullable().optional(),entity_id:z.string().nullable().optional(),correlation_id:z.string().nullable().optional(),causation_id:z.string().nullable().optional(),receipt_id:z.string().nullable().optional(),failure_reason:z.string().nullable().optional(),summary:z.string().max(280).optional(),
});
export type WireEvent=z.infer<typeof wireEventSchema>;
export type WireState={runId:string;lastSequence:number;seen:ReadonlySet<string>;events:readonly WireEvent[];needsSnapshot:boolean};
export function initialWireState(runId:string):WireState{return {runId,lastSequence:0,seen:new Set(),events:[],needsSnapshot:false}}
export function applyWire(state:WireState,input:unknown):{status:"applied"|"duplicate"|"gap"|"foreign_run"|"invalid";state:WireState}{
 const parsed=wireEventSchema.safeParse(input);if(!parsed.success)return {status:"invalid",state};const ev=parsed.data;
 if(ev.run_id!==state.runId)return {status:"foreign_run",state};
 if(state.seen.has(ev.event_id)||ev.sequence<=state.lastSequence)return {status:"duplicate",state};
 if(ev.sequence!==state.lastSequence+1)return {status:"gap",state};
 const seen=new Set(state.seen);seen.add(ev.event_id);
 return {status:"applied",state:{...state,lastSequence:ev.sequence,seen,events:[...state.events,ev],needsSnapshot:state.needsSnapshot||ev.event_type==="paper_fill.recorded"||ev.event_type.startsWith("reconciliation.")}};
}
export function connectionBadge(mode:"DEMO"|"REPLAY"|"LIVE",connected:boolean,lastHeartbeatMs:number,nowMs:number){
 if(mode==="DEMO")return "DEMO";if(mode==="REPLAY")return "REPLAY";
 if(!connected)return "DISCONNECTED";return nowMs-lastHeartbeatMs>=15000?"STALE":"LIVE PAPER";
}
const DEMO_RUN="11111111-1111-4111-8111-111111111111";
const base={run_id:DEMO_RUN,payload_version:1 as const};
export const demoWire:readonly WireEvent[]=[
 {...base,event_id:"00000000-0000-4000-8000-000000000001",sequence:1,event_type:"evidence.validated",agent_role:"MarketIntel",room:"market_wall",desk:"equity",status:"illustrative",summary:"Research note ready for review",occurred_at:"2024-01-01T00:01:00Z"},
 {...base,event_id:"00000000-0000-4000-8000-000000000002",sequence:2,event_type:"assigned",agent_role:"EquityResearch",room:"research_pod",desk:"equity",status:"review_example",summary:"Stocks research checks the note",occurred_at:"2024-01-01T00:03:00Z"},
 {...base,event_id:"00000000-0000-4000-8000-000000000003",sequence:3,event_type:"risk.blocked",agent_role:"SafetyEngine",room:"risk_station",desk:"equity",status:"BLOCK",failure_reason:"RISK_LIMIT_EXCEEDED",summary:"Risk stopped a sample order",occurred_at:"2024-01-01T00:05:00Z"},
 {...base,event_id:"00000000-0000-4000-8000-000000000004",sequence:4,event_type:"reconciliation.ok",agent_role:"Treasury",room:"treasury",status:"illustrative_receipt",summary:"Blocked decision recorded",receipt_id:"DEMO-004",occurred_at:"2024-01-01T00:07:00Z"},
];
export function projectDemoWire(){
 let state=initialWireState(DEMO_RUN);
 for(const ev of demoWire){const applied=applyWire(state,ev);if(applied.status!=="applied")throw new Error("Invalid demo sequence");state=applied.state}
 return state.events;
}

