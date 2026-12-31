/** UI read view only. No orders, credentials, database or backend schema. */
export type Desk = "equities"|"options"|"crypto"|"intelligence"|"risk"|"execution"|"lab"|"reconciliation"|"swarm";
// Existing internal demo aliases remain stable for old routes only. They are never display labels.
export type AgentId = "atlas"|"vega"|"nova"|"oracle"|"sentinel"|"relay"|"forge"|"audit"|"robby"|"truth"|"brain";
export type Mode = "RoryWords"|"Analyst"|"Engineering";
export type FloorAgent = {id:AgentId;name:string;label:string;routeKey:string;role:string;canonicalRole:string;roleSource:"observed-wire-role"|"fixture-only-role";desk:Desk;home:[number,number]};
export type RenderAgent=Omit<FloorAgent,"id">&{id:string};
/** Observed wire role names are immutable identifiers, not prose. Unreached fixture roles do not represent a real roster. */
export const agents:readonly FloorAgent[] = [
 {id:"atlas",name:"Stock Trend Research",label:"Stock Trends",routeKey:"stock-trend-research",role:"Reviews company and price evidence",canonicalRole:"EquityResearch",roleSource:"observed-wire-role",desk:"equities",home:[-4.597,-1.987]},
 {id:"vega",name:"Options Volatility Research",label:"Options Movement",routeKey:"options-volatility-research",role:"Reviews possible price movement and contract risk",canonicalRole:"OptionsResearch",roleSource:"fixture-only-role",desk:"options",home:[0,-2.12]},
 {id:"nova",name:"Crypto Market Research",label:"Crypto Markets",routeKey:"crypto-market-research",role:"Reviews digital currency markets and venue data",canonicalRole:"CryptoResearch",roleSource:"fixture-only-role",desk:"crypto",home:[4.597,-1.987]},
 {id:"oracle",name:"Global Market Research",label:"World Markets",routeKey:"global-market-research",role:"Reviews world events and economic evidence",canonicalRole:"MarketIntel",roleSource:"observed-wire-role",desk:"intelligence",home:[-2.45,-4.34]},
 {id:"sentinel",name:"Market Risk Reviewer",label:"Risk Review",routeKey:"market-risk-reviewer",role:"Checks potential loss and required risk limits",canonicalRole:"SafetyEngine",roleSource:"observed-wire-role",desk:"risk",home:[6.90,.10]},
 {id:"relay",name:"Paper Order Execution",label:"Paper Orders",routeKey:"paper-order-execution",role:"Handles authorized simulated order records",canonicalRole:"PaperExecution",roleSource:"observed-wire-role",desk:"execution",home:[7.04,3.53]},
 {id:"forge",name:"Strategy Testing",label:"Strategy Tests",routeKey:"strategy-testing",role:"Tests experimental rules separately from approved rules",canonicalRole:"StrategyLab",roleSource:"fixture-only-role",desk:"lab",home:[-4.087,6.236]},
 {id:"audit",name:"Reconciliation Analyst",label:"Balance Checks",routeKey:"reconciliation-analyst",role:"Checks simulated balances, costs, orders and receipts",canonicalRole:"Treasury",roleSource:"observed-wire-role",desk:"reconciliation",home:[3.848,6.286]},
 {id:"robby",name:"Robby PA · Team Coordinator",label:"Team Coordinator",routeKey:"robby-pa-coordination",role:"Coordinates evidence review and team handoffs",canonicalRole:"RobbyPA",roleSource:"fixture-only-role",desk:"swarm",home:[0,3.63]},
 {id:"truth",name:"Evidence Quality Review",label:"Evidence Review",routeKey:"evidence-quality-review",role:"Checks source quality and contradictory evidence",canonicalRole:"TruthSerum",roleSource:"observed-wire-role",desk:"swarm",home:[-2.08,1.55]},
 {id:"brain",name:"Candidate Decision Review",label:"Decision Review",routeKey:"candidate-decision-review",role:"Reviews the candidate thesis and countercase",canonicalRole:"BrainSmart",roleSource:"observed-wire-role",desk:"swarm",home:[2.08,1.55]},
];
export function findAgentRoute(route?:string){return agents.find(a=>a.routeKey===route||a.id===route)}
export function roleLabel(canonicalRole:string){return agents.find(a=>a.canonicalRole===canonicalRole)?.name||"Unverified work role"}
export type FloorEvent={ id:string;wireRef:{eventId:string;runId:string;sequence:number;eventType:string;agentRole:string;marketDesk?:"equity"|"options"|"crypto"|null;occurredAt:string;status:string;failureReason?:string;receiptId?:string;correlationId?:string;causationId?:string;actorId?:string;payloadVersion?:2;evidenceRefs?:readonly string[];evidenceSha256?:string};agent:AgentId;tick:string;kind:"note"|"review"|"block"|"receipt";title:string;why:string;next:string;source:string;destination?:[number,number];message?:{id:string;sender:AgentId;recipient:AgentId;phase:"sent"|"received";text:string;receiptId:string};choreography?:{kind:"message";receiptId:string}|{kind:"handoff";receiptId:string;waypoints:readonly [number,number][];recipient:AgentId};facts:readonly {label:string;value:string}[] };
const source="Synthetic UI fixture · not market data";
export const demoRiskEvidence={eventId:"00000000-0000-4000-8000-000000000003",receiptId:"DEMO-R-002",candidateId:"DEMO-002",estimatedLossCents:2500,policyLimitCents:1000,currency:"USD",orderPlaced:false,reason:"RISK_LIMIT_EXCEEDED"} as const;
const demoMoney=(cents:number)=>new Intl.NumberFormat("en-US",{style:"currency",currency:demoRiskEvidence.currency,maximumFractionDigits:0}).format(cents/100);

export const fixture:readonly FloorEvent[]=[
 {id:"DEMO-001",wireRef:{eventId:"00000000-0000-4000-8000-000000000001",runId:"11111111-1111-4111-8111-111111111111",sequence:1,eventType:"evidence.validated",agentRole:"MarketIntel",occurredAt:"2024-01-01T00:01:00Z",status:"illustrative"},agent:"oracle",tick:"00:01",kind:"note",title:"Research note ready for review",why:"A sample catalyst is staged for the demo; no real market claim is made.",next:"Await an evidenced handoff to the desks; no delivery recorded.",source,facts:[{label:"Evidence",value:"Illustrative only"}]},
 {id:"DEMO-002",wireRef:{eventId:"00000000-0000-4000-8000-000000000002",runId:"11111111-1111-4111-8111-111111111111",sequence:2,eventType:"assigned",agentRole:"EquityResearch",occurredAt:"2024-01-01T00:03:00Z",status:"review_example"},agent:"atlas",tick:"00:03",kind:"review",title:"Stocks research checks the note",why:"The example shows how a desk requests more evidence before a decision.",next:"Await an evidenced independent risk review.",source,facts:[{label:"Result",value:"Needs evidence"}],destination:[-3.426,-2.249]},
 {id:"DEMO-003",wireRef:{eventId:"00000000-0000-4000-8000-000000000003",runId:"11111111-1111-4111-8111-111111111111",sequence:3,eventType:"risk.blocked",agentRole:"SafetyEngine",occurredAt:"2024-01-01T00:05:00Z",status:"BLOCK",failureReason:demoRiskEvidence.reason,receiptId:demoRiskEvidence.receiptId,correlationId:demoRiskEvidence.candidateId},agent:"sentinel",tick:"00:05",kind:"block",title:"Risk stopped a sample order",why:"The example estimates "+demoMoney(demoRiskEvidence.estimatedLossCents)+" of possible loss against a "+demoMoney(demoRiskEvidence.policyLimitCents)+" order limit.",next:"No paper order was sent. Review the blocked example and reason.",source:"Synthetic master-mandate risk example · not market data",facts:[{label:"Estimated loss",value:demoMoney(demoRiskEvidence.estimatedLossCents)+" (example)"},{label:"Limit",value:demoMoney(demoRiskEvidence.policyLimitCents)+" (example)"},{label:"Reason code",value:demoRiskEvidence.reason}]},
 {id:"DEMO-004",wireRef:{eventId:"00000000-0000-4000-8000-000000000004",runId:"11111111-1111-4111-8111-111111111111",sequence:4,eventType:"reconciliation.ok",agentRole:"Treasury",occurredAt:"2024-01-01T00:07:00Z",status:"illustrative_receipt",receiptId:"DEMO-004"},agent:"audit",tick:"00:07",kind:"receipt",title:"Blocked decision recorded",why:"An illustrative receipt preserves the decision, not a fill.",next:"Wait for verified evidence and a connected backend.",source,facts:[{label:"Execution",value:"None"},{label:"Receipt",value:"Synthetic"}]},
];
export type Feed = {kind:"demo";events:readonly FloorEvent[]} | {kind:"unavailable";reason:string;events:readonly []};
export const demoFeed:Feed = {kind:"demo",events:fixture};
/** Production integration must provide an independently verified adapter, not fallback demo values. */
export const unavailableFeed:Feed = {kind:"unavailable",reason:"Validated event service not connected",events:[]};
export const deskNames:Record<Desk,string>={equities:"Stocks (Equities)",options:"Options contracts",crypto:"Crypto markets",intelligence:"World market research",risk:"Independent risk review",execution:"Paper order execution",lab:"Strategy testing",reconciliation:"Balance and receipt checks",swarm:"Team decision review"};
export const routeTabs=["floor","desks","research","decisions","ledger","lab","receipts","ops"] as const;
export type RouteTab=(typeof routeTabs)[number];
export type RoomRoute={valid:true;tab:RouteTab;desk?:Desk;agent?:FloorAgent;receiptId?:string}|{valid:false;reason:"UNKNOWN_PAGE"|"UNKNOWN_DESK"|"UNKNOWN_AGENT"|"DESK_AGENT_MISMATCH"};
export function resolveTradeRoomRoute(segments:readonly string[]):RoomRoute{
 const tab=segments[0]||"floor";
 if(!routeTabs.includes(tab as RouteTab))return {valid:false,reason:"UNKNOWN_PAGE"};
 if(tab==="receipts"&&segments.length===2&&/^FIXTURE-R-[0-9]{3}$/.test(segments[1]))return {valid:true,tab:"receipts",receiptId:segments[1]};
 if(tab!=="desks")return segments.length>1?{valid:false,reason:"UNKNOWN_PAGE"}:{valid:true,tab:tab as RouteTab};
 if(segments.length>3)return {valid:false,reason:"UNKNOWN_PAGE"};
 if(!segments[1])return {valid:true,tab:"desks"};
 const desk=(Object.keys(deskNames) as Desk[]).find(d=>d===segments[1]);if(!desk)return {valid:false,reason:"UNKNOWN_DESK"};
 if(!segments[2])return {valid:true,tab:"desks",desk,agent:agents.find(a=>a.desk===desk)};
 const agent=findAgentRoute(segments[2]);if(!agent)return {valid:false,reason:"UNKNOWN_AGENT"};
 if(agent.desk!==desk)return {valid:false,reason:"DESK_AGENT_MISMATCH"};
 return {valid:true,tab:"desks",desk,agent};
}
export type FounderQuestion=0|1|2;
export function answerFounderQuestion(feed:Feed,agent:AgentId,cursor:number,question:FounderQuestion):string{
 if(feed.kind==="unavailable")return question===1?"No verified money or exposure data is connected. Risk cannot be determined.":"No verified evidence is connected. This question cannot be answered.";
 if(question===0)return agentEvent(feed,agent,cursor)?.title||"No recorded work for this role has been reached.";
 if(question===1)return "This is a synthetic demo. There is no connected money or order access, and no real exposure can be determined.";
 return feed.events.slice(0,cursor+1).findLast(e=>e.agent==="sentinel"&&e.kind==="block")?.why||"No risk-block example has been reached at this replay point.";
}
export function agentEvent(feed:Feed,agent:AgentId,cursor:number){return feed.events.slice(0,cursor+1).findLast(e=>e.agent===agent)}
export function positionFor(agent:RenderAgent,event:FloorEvent|undefined,progress:number,reduceMotion:boolean):[number,number]{
 if(reduceMotion||event?.agent!==agent.id)return agent.home;
 if(event.choreography?.kind==="handoff"&&event.wireRef.eventType==="task.handoff"&&event.choreography.receiptId===event.wireRef.receiptId){
  const path=[agent.home,...event.choreography.waypoints];const p=Math.max(0,Math.min(1,progress));if(p===0||p===1)return agent.home;if(p>=.45&&p<=.65)return path[path.length-1];
  const ratio=p<.45?p/.45:p<=.65?1:(1-p)/.35,lengths=path.slice(1).map((v,i)=>Math.hypot(v[0]-path[i][0],v[1]-path[i][1])),total=lengths.reduce((a,b)=>a+b,0);let left=total*ratio;
  for(let i=0;i<lengths.length;i++){if(left<=lengths[i]||i===lengths.length-1){const q=Math.max(0,Math.min(1,left/(lengths[i]||1)));return [path[i][0]+(path[i+1][0]-path[i][0])*q,path[i][1]+(path[i+1][1]-path[i][1])*q]}left-=lengths[i]}return agent.home;
 }
 if(!event.destination)return agent.home;
 const p=Math.max(0,Math.min(1,progress));if(p===0||p===1)return agent.home;if(p>=.4&&p<=.7)return event.destination;const t=p<.4?p/.4:(1-p)/.3,s=t*t*(3-2*t);
 return [agent.home[0]+(event.destination[0]-agent.home[0])*s,agent.home[1]+(event.destination[1]-agent.home[1])*s];
}
/** Bound progression per rendered frame so a slow device cannot skip the receipt gesture interval. */
export function advanceReplayProgress(previous:number,elapsedMs:number,durationMs=6000):number{
 if(!Number.isFinite(previous)||!Number.isFinite(elapsedMs)||!Number.isFinite(durationMs)||durationMs<=0)return 0;
 const p=Math.max(0,Math.min(1,previous));return Math.min(1,p+Math.min(.10,Math.max(0,elapsedMs)/durationMs));
}
export function poseFor(agent:RenderAgent,event:FloorEvent|undefined,progress:number,reduceMotion:boolean):"idle"|"walk"|"handoff"|"message"{
 if(reduceMotion||event?.agent!==agent.id||progress<=0||progress>=1)return "idle";
 if(event.choreography?.receiptId===event.wireRef.receiptId){
  if(event.choreography?.kind==="message"&&event.message&&event.message.receiptId===event.wireRef.receiptId&&["message.sent","message.received"].includes(event.wireRef.eventType))return progress>.12&&progress<.88?"message":"idle";
  if(event.choreography?.kind==="handoff"&&event.wireRef.eventType==="task.handoff")return progress>=.45&&progress<=.65?"handoff":"walk";
 }
 return event.destination?"walk":"idle";
}
export function statusText(event:FloorEvent|undefined){if(event?.message)return event.message.phase==="sent"?"Demo message sent":"Demo message received";if(event?.choreography?.kind==="handoff")return "Demo handoff receipt";if(event?.wireRef.eventType==="run.state")return "Fixture run-state receipt";if(event?.wireRef.eventType==="risk.passed")return "Fixture risk PASS";if(event?.wireRef.eventType==="intent.claimed")return "Virtual claim receipt";if(event?.wireRef.eventType==="paper_fill.recorded")return "Synthetic fill receipt";if(event?.wireRef.eventType.startsWith("strategy."))return "Fixture strategy receipt";return !event?"No recorded demo work":event.kind==="block"?"Blocked · no paper order":event.kind==="receipt"?"Demo record received":event.kind==="review"?"Demo evidence review":"Demo research note"}

