/** A closed, sanitized local synthetic replay contract; no operational source payloads. */
import {z} from "zod";
import type {Desk,RenderAgent} from "./model";
const role=z.enum(["Operations","Research","Risk","PaperExecution","Treasury"]),desk=z.enum(["equity","options","crypto"]),id=z.string().regex(/^[A-Za-z0-9][A-Za-z0-9_.:@/-]{0,127}$/),sha=z.string().regex(/^[0-9a-f]{64}$/),timestamp=z.string().regex(/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/).refine(s=>!s.startsWith("0000")&&Number.isFinite(Date.parse(s))&&new Date(s).toISOString()===s);
const actorSchema=z.strictObject({id,role,desk:desk.nullable()});
const eventSchema=z.strictObject({id,sequence:z.number().int().min(1).max(500),actorId:id,type:z.enum(["run.state","market.open","market.closed","data.gap","evidence.validated","risk.passed","intent.claimed","paper_fill.recorded","reconciliation.ok"]),logicalAt:timestamp,recordedRoom:z.enum(["floor","market_wall","research_pod","risk_station","execution_desk","treasury"]),status:z.enum(["active","killed","open","closed","blocked","evidence.validated","PASS","claimed","filled","ok"]),receiptId:id,causationId:id.optional(),correlationId:id.optional(),evidenceDigest:sha.optional(),gapReason:z.enum(["OPTIONS_UNSUPPORTED","REVIEW_SOURCE_CLOCK_OR_STALE"]).optional()});
const projectionSchema=z.strictObject({kind:z.literal("SYNTHETIC_LOCAL_COHORT_V1"),runId:id,clock:timestamp,terminal:z.literal("killed"),plannedDays:z.number().int().min(1).max(30),rehearsedDays:z.array(z.number().int().min(1).max(30)).min(1).max(30),actualOrders:z.literal(0),actualMarketFeeds:z.literal(0),executionEligible:z.literal(false),paperControls:z.literal(false),actors:z.array(actorSchema).length(11),events:z.array(eventSchema).min(2).max(500)});
export type CohortProjection=z.infer<typeof projectionSchema>;
export type CohortActor=z.infer<typeof actorSchema>;
export type CohortEvent=z.infer<typeof eventSchema>;
export type CohortPins={projectionSha256:string;registrySha256:string;clock:string;eventCount:number};
export type CohortView={projection:CohortProjection;roster:readonly RenderAgent[]};
const desks=["equity","options","crypto"] as const;
const roles=["Research","Risk","PaperExecution"] as const;
export const canonicalCohort=(v:unknown):string=>v===null||typeof v!=="object"?JSON.stringify(v):Array.isArray(v)?"["+v.map(canonicalCohort).join(",")+"]":"{"+Object.keys(v).sort().map(k=>JSON.stringify(k)+":"+canonicalCohort((v as Record<string,unknown>)[k])).join(",")+"}";
export async function cohortDigest(v:unknown){const bytes=new TextEncoder().encode(canonicalCohort(v)),h=await crypto.subtle.digest("SHA-256",bytes);return [...new Uint8Array(h)].map(b=>b.toString(16).padStart(2,"0")).join("")}
const deskTitle={equity:"Stock",options:"Options",crypto:"Crypto"};
const labels={Research:"Market Research",Risk:"Risk Review",PaperExecution:"Virtual Execution"};
const visualDesk={equity:"equities",options:"options",crypto:"crypto"} as const;
/** Exact three physical chairs in each original authored bay; no physical relocation from a work-room field. */
export function registeredSeats(actors:readonly CohortActor[]):readonly RenderAgent[]|null{
 if(actors.length!==11||new Set(actors.map(a=>a.id)).size!==11||actors.some(a=>!actorSchema.safeParse(a).success||["equities","options","crypto","intelligence","risk","execution","lab","reconciliation","swarm"].includes(a.id))||actors.some(a=>["Operations","Treasury"].includes(a.role)?a.desk!==null:a.desk===null)||["Operations","Treasury"].some(r=>actors.filter(a=>a.role===r).length!==1)||desks.some(d=>roles.some(r=>actors.filter(a=>a.desk===d&&a.role===r).length!==1)))return null;
 return actors.map(a=>{
  const common={id:a.id,routeKey:a.id,canonicalRole:a.role,roleSource:"fixture-only-role" as const};
  if(a.role==="Operations")return {...common,name:"Team Coordinator",label:"Team Coordinator",role:"Coordinates the fictional rehearsal",desk:"swarm" as Desk,home:[0,3.63]};
  if(a.role==="Treasury")return {...common,name:"Reconciliation Analyst",label:"Balance Checks",role:"Checks local virtual receipts",desk:"reconciliation" as Desk,home:[3.848,6.286]};
  const d=a.desk!,name=deskTitle[d]+" "+labels[a.role],center={equity:-4.75,options:0,crypto:4.75}[d],z=d==="options"?-2.82:-2.67,yaw=d==="equity"?.22:d==="crypto"?-.22:0,dx={Research:0,Risk:-1,PaperExecution:1}[a.role]*1.20,dz=.70;
  return {...common,name,label:name,role:labels[a.role],desk:visualDesk[d],home:[+(center+Math.cos(yaw)*dx+Math.sin(yaw)*dz).toFixed(3),+(z-Math.sin(yaw)*dx+Math.cos(yaw)*dz).toFixed(3)]};
 });
}
const rules={
 "run.state":{role:"Operations",status:["active","killed"],room:"floor"},
 "market.open":{role:"Research",status:["open"],room:"market_wall"},
 "market.closed":{role:"Research",status:["closed"],room:"market_wall"},
 "data.gap":{role:"Research",status:["blocked"],room:"market_wall"},
 "evidence.validated":{role:"Research",status:["evidence.validated"],room:"research_pod"},
 "risk.passed":{role:"Risk",status:["PASS"],room:"risk_station"},
 "intent.claimed":{role:"PaperExecution",status:["claimed"],room:"execution_desk"},
 "paper_fill.recorded":{role:"PaperExecution",status:["filled"],room:"execution_desk"},
 "reconciliation.ok":{role:"Treasury",status:["ok"],room:"treasury"}
} as const;
type Chain={desk:CohortActor["desk"];digest:string;last:CohortEvent;state:"evidence"|"risk"|"claim"|"fill"|"reconciled"};
/** Pinned full stream only. No general live protocol, arbitrary clock, partial events or user-provided pin. */
export async function validateLocalCohort(input:unknown,pins:CohortPins):Promise<CohortView|null>{
 try{
  if(!pins||!sha.safeParse(pins.projectionSha256).success||!sha.safeParse(pins.registrySha256).success||!timestamp.safeParse(pins.clock).success||!Number.isSafeInteger(pins.eventCount))return null;
  const parsed=projectionSchema.safeParse(input);if(!parsed.success)return null;const p=parsed.data;
  if(p.clock!==pins.clock||p.events.length!==pins.eventCount||await cohortDigest(p)!==pins.projectionSha256||await cohortDigest(p.actors)!==pins.registrySha256||new Set(p.rehearsedDays).size!==p.rehearsedDays.length||p.rehearsedDays.some((n,i)=>n>p.plannedDays||(i>0&&n<=p.rehearsedDays[i-1])))return null;
  const roster=registeredSeats(p.actors);if(!roster)return null;
  const byId=new Map(p.actors.map(a=>[a.id,a])),ids=new Set<string>(),receipts=new Set<string>(),chains=new Map<string,Chain>();const marketState=new Map<string,string>();let prevTime=0,active=false,killed=false;
  for(const [index,e] of p.events.entries()){
   const actor=byId.get(e.actorId),r=rules[e.type],when=Date.parse(e.logicalAt);
   if(!actor||actor.role!==r.role||!(r.status as readonly string[]).includes(e.status)||e.recordedRoom!==r.room||ids.has(e.id)||receipts.has(e.receiptId)||e.sequence!==index+1||when<prevTime||when>Date.parse(p.clock)||killed)return null;
   const financial=["evidence.validated","risk.passed","intent.claimed","paper_fill.recorded","reconciliation.ok"].includes(e.type);
   if(financial?(!e.correlationId||!e.evidenceDigest):!!e.correlationId||!!e.evidenceDigest||!!e.causationId)return null;
   if((e.type==="data.gap")!==!!e.gapReason||(e.gapReason==="OPTIONS_UNSUPPORTED"&&actor.desk!=="options"))return null;
   if(e.type==="run.state"){
    if(e.status==="active"){if(index!==0||active)return null;active=true}
    else{if(!active||index!==p.events.length-1||[...chains.values()].some(c=>c.state!=="reconciled"))return null;killed=true;active=false}
   }else if(!active)return null;
   if(e.type==="market.open"||e.type==="market.closed"||e.type==="data.gap"){if(!actor.desk||(actor.desk==="options"&&(e.type!=="data.gap"||e.gapReason!=="OPTIONS_UNSUPPORTED")))return null;marketState.set(actor.desk,e.type==="market.open"?"open":"held")}
   if(financial){
    if(e.type==="evidence.validated"){if(!actor.desk||actor.desk==="options"||marketState.get(actor.desk)!=="open"||e.causationId||chains.has(e.correlationId!))return null;chains.set(e.correlationId!,{desk:actor.desk,digest:e.evidenceDigest!,last:e,state:"evidence"})}
    else{
     const c=chains.get(e.correlationId!);if(!c||c.digest!==e.evidenceDigest||c.last.id!==e.causationId||(e.type!=="reconciliation.ok"&&marketState.get(c.desk||"")!=="open"))return null;
     if(e.type==="risk.passed"){if(c.state!=="evidence"||actor.desk!==c.desk)return null;c.state="risk"}
     else if(e.type==="intent.claimed"){if(c.state!=="risk"||actor.desk!==c.desk)return null;c.state="claim"}
     else if(e.type==="paper_fill.recorded"){if(c.state!=="claim"||actor.desk!==c.desk||c.last.actorId!==e.actorId)return null;c.state="fill"}
     else if(e.type==="reconciliation.ok"){if(c.state!=="fill"||actor.desk!==null)return null;c.state="reconciled"}
     c.last=e;
    }
   }
   ids.add(e.id);receipts.add(e.receiptId);prevTime=when;
  }
  if(!killed||active)return null;
  return {projection:p,roster};
 }catch{return null}
}
export function localEventTitle(e:CohortEvent,actor:CohortActor){
 const d=actor.desk?deskTitle[actor.desk]:"";
 switch(e.type){
 case "run.state":return e.status==="killed"?"Rehearsal stopped; pilot held":"Fictional rehearsal started";
 case "market.open":return d+" illustrative window open";
 case "market.closed":return d+" illustrative window closed";
 case "data.gap":return e.gapReason==="OPTIONS_UNSUPPORTED"?"Options held: unsupported in rehearsal":"Source rejected: data too old";
 case "evidence.validated":return d+" fictional evidence receipt verified";
 case "risk.passed":return d+" fixture risk check passed";
 case "intent.claimed":return d+" virtual claim facet recorded";
 case "paper_fill.recorded":return d+" virtual outcome receipt recorded";
 case "reconciliation.ok":return "Local virtual outcome reconciled";
 }
}
export function localEventWhy(e:CohortEvent){
 return {"run.state":"A local fictional control receipt, not an active paper pilot.","market.open":"An illustrative calendar window, not actual exchange data.","market.closed":"The fictional calendar recorded closure; no order was executed.","data.gap":e.gapReason==="OPTIONS_UNSUPPORTED"?"Options were unsupported; no order was eligible.":"The stale fictional source was refused before risk or claim.","evidence.validated":"The local fixture source receipt was checked; it is not a real market feed.","risk.passed":"A local virtual fixture review; not approval to trade.","intent.claimed":"Derived facet of a committed fictional outcome, not a separate execution.","paper_fill.recorded":"A fictional outcome receipt, not a brokerage fill or actual paper order.","reconciliation.ok":"The fictional outcome was reconciled; no broker settlement or real balance is asserted."}[e.type]
}
export function reachedMarket(p:CohortProjection,cursor:number,d:typeof desks[number]){
 const a=p.actors.find(a=>a.desk===d&&a.role==="Research");const e=p.events.slice(0,cursor+1).findLast(e=>e.actorId===a?.id&&["market.open","market.closed","data.gap"].includes(e.type));
 return !e?"Not reached":e.type==="market.open"?"Illustrative window open":e.type==="market.closed"?"Illustrative window closed":e.gapReason==="OPTIONS_UNSUPPORTED"?"Held · unsupported":"Held · stale source";
}
