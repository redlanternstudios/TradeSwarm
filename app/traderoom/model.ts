/** UI read view only. No orders, credentials, database or backend schema. */
export type Desk = "equities"|"options"|"crypto"|"intelligence"|"risk"|"execution"|"lab"|"reconciliation"|"swarm";
export type AgentId = "atlas"|"vega"|"nova"|"oracle"|"sentinel"|"relay"|"forge"|"audit"|"robby";
export type Mode = "RoryWords"|"Analyst"|"Engineering";
export type FloorAgent = {id:AgentId;name:string;role:string;desk:Desk;home:[number,number]};
export const agents:FloorAgent[] = [
 {id:"atlas",name:"Atlas",role:"Equities research",desk:"equities",home:[-4.7,-1.5]},
 {id:"vega",name:"Vega",role:"Options research",desk:"options",home:[0,-1.7]},
 {id:"nova",name:"Nova",role:"Crypto research",desk:"crypto",home:[4.3,-1.5]},
 {id:"oracle",name:"Oracle",role:"Global intelligence",desk:"intelligence",home:[0,-4.7]},
 {id:"sentinel",name:"Sentinel",role:"Independent risk",desk:"risk",home:[5.6,.7]},
 {id:"relay",name:"Relay",role:"Paper execution",desk:"execution",home:[5.5,3.5]},
 {id:"forge",name:"Forge",role:"Strategy lab",desk:"lab",home:[-4.8,3.5]},
 {id:"audit",name:"Audit",role:"Reconciliation",desk:"reconciliation",home:[2.4,4.4]},
 {id:"robby",name:"Robby",role:"Swarm coordination",desk:"swarm",home:[-.9,2.3]},
];
export type FloorEvent={ id:string;agent:AgentId;tick:string;kind:"note"|"review"|"block"|"receipt";title:string;why:string;next:string;source:string;destination?:[number,number];facts:readonly {label:string;value:string}[] };
const source="Synthetic UI fixture · not market data";
export const fixture:readonly FloorEvent[]=[
 {id:"DEMO-001",agent:"oracle",tick:"00:01",kind:"note",title:"Research note ready for review",why:"A sample catalyst is staged for the demo; no real market claim is made.",next:"Share the note with the desks.",source,facts:[{label:"Evidence",value:"Illustrative only"}],destination:[0,-.1]},
 {id:"DEMO-002",agent:"atlas",tick:"00:03",kind:"review",title:"Equities desk reviews the note",why:"The example shows how a desk requests more evidence before a decision.",next:"Send the review to independent risk.",source,facts:[{label:"Result",value:"Needs evidence"}],destination:[-1.5,.4]},
 {id:"DEMO-003",agent:"sentinel",tick:"00:05",kind:"block",title:"Risk stopped a sample order",why:"The example estimates $25 of possible loss against a $10 order limit.",next:"No order sent. Record the reason.",source,facts:[{label:"Estimated loss",value:"$25 (example)"},{label:"Limit",value:"$10 (example)"},{label:"Reason code",value:"RISK_LIMIT_EXCEEDED"}]},
 {id:"DEMO-004",agent:"audit",tick:"00:07",kind:"receipt",title:"Blocked decision recorded",why:"An illustrative receipt preserves the decision, not a fill.",next:"Wait for verified evidence and a connected backend.",source,facts:[{label:"Execution",value:"None"},{label:"Receipt",value:"Synthetic"}],destination:[1.2,2.1]},
];
export type Feed = {kind:"demo";events:readonly FloorEvent[]} | {kind:"unavailable";reason:string;events:readonly []};
export const demoFeed:Feed = {kind:"demo",events:fixture};
/** Production integration must provide an independently verified adapter, not fallback demo values. */
export const unavailableFeed:Feed = {kind:"unavailable",reason:"Validated event service not connected",events:[]};
export const deskNames:Record<Desk,string>={equities:"Equities desk",options:"Options desk",crypto:"Crypto desk",intelligence:"Global intelligence",risk:"Risk gate",execution:"Paper execution",lab:"Strategy lab",reconciliation:"Reconciliation",swarm:"Swarm council"};
export function agentEvent(feed:Feed,agent:AgentId,cursor:number){return feed.events.slice(0,cursor+1).findLast(e=>e.agent===agent)}
export function positionFor(agent:FloorAgent,event:FloorEvent|undefined,progress:number,reduceMotion:boolean):[number,number]{
 if(reduceMotion||event?.agent!==agent.id||!event.destination)return agent.home;
 const p=Math.max(0,Math.min(1,progress));if(p===0||p===1)return agent.home;if(p>=.4&&p<=.7)return event.destination;const t=p<.4?p/.4:(1-p)/.3,s=t*t*(3-2*t);
 return [agent.home[0]+(event.destination[0]-agent.home[0])*s,agent.home[1]+(event.destination[1]-agent.home[1])*s];
}
export function statusText(event:FloorEvent|undefined){return !event?"No reached event":event.kind==="block"?"Blocked · no order":event.kind==="receipt"?"Receipt example":event.kind==="review"?"Review example":"Research example"}

