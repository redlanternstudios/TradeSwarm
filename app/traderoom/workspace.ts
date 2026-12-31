import {agents,deskNames,type Desk,type Feed,type FloorEvent} from "./model";
export type DataView="demo"|"held"|"stale";
export type Market="equity"|"options"|"crypto";
export const marketLabels:Record<Market,string>={equity:"Stocks",options:"Options",crypto:"Crypto"};
export const marketDesk=(m:Market):Desk=>m==="equity"?"equities":m;
export function reached(feed:Feed,cursor:number):readonly FloorEvent[]{return feed.kind==="demo"&&Number.isSafeInteger(cursor)&&cursor>=0&&cursor<feed.events.length?feed.events.slice(0,cursor+1):[]}
export function parseReplayBookmark(at:unknown,view:unknown):{cursor:number;view:DataView}{
 const v=view==="held"||view==="stale"?view:"demo";
 return {cursor:v!=="demo"?0:typeof at==="string"&&/^(?:[1-9]|1[0-9]|20)$/.test(at)?Number(at)-1:2,view:v};
}
export function replayHref(path:string,feed:Feed,cursor:number,view:DataView){
 const suffix=view!=="demo"?"?view="+view:feed.kind==="demo"&&Number.isSafeInteger(cursor)&&cursor>=0&&cursor<feed.events.length?"?at="+(cursor+1):"?view=held";
 return path+suffix;
}
export const roleHref=(a:FloorEvent["agent"])=>{const r=agents.find(x=>x.id===a);return r?"/traderoom/desks/"+r.desk+"/"+r.routeKey:undefined};
export const roleName=(a:FloorEvent["agent"])=>agents.find(x=>x.id===a)?.name??"Unverified role";
export const receiptHref=(e:FloorEvent)=>e.wireRef.receiptId&&/^FIXTURE-R-[0-9]{3}$/.test(e.wireRef.receiptId)?"/traderoom/receipts/"+e.wireRef.receiptId:undefined;
export const marketName=(e:FloorEvent)=>e.wireRef.marketDesk?marketLabels[e.wireRef.marketDesk]:"Shared team / market not specified";
export function recordByReceipt(feed:Feed,cursor:number,id:string){return reached(feed,cursor).find(e=>e.wireRef.receiptId===id)}
export function causeFor(events:readonly FloorEvent[],e:FloorEvent){return e.wireRef.causationId?events.find(x=>x.wireRef.eventId===e.wireRef.causationId):undefined}
export function deskRecords(feed:Feed,cursor:number,desk:Desk){
 const market=desk==="equities"?"equity":desk==="options"||desk==="crypto"?desk:null;
 return reached(feed,cursor).filter(e=>agents.find(a=>a.id===e.agent)?.desk===desk||market!==null&&e.wireRef.marketDesk===market);
}
const isDecision=(e:FloorEvent)=>e.wireRef.eventType==="debate.completed"||e.wireRef.eventType.startsWith("risk.")||e.wireRef.eventType.startsWith("intent.")||e.wireRef.eventType==="paper_fill.recorded"||e.wireRef.eventType.startsWith("reconciliation.");
export function candidateChains(feed:Feed,cursor:number){
 const all=reached(feed,cursor);const groups=new Map<string,FloorEvent[]>();
 for(const e of all.filter(isDecision)){const c=e.wireRef.correlationId;if(!c)continue;const prior=groups.get(c)??[];groups.set(c,[...prior,e])}
 return [...groups].map(([id,events])=>{const last=events.at(-1)!;const context=all.filter(e=>e.wireRef.correlationId===id&&!isDecision(e));const market=events.find(e=>e.wireRef.marketDesk)?.wireRef.marketDesk??null;return {id,events,context,last,market}});
}
export function moneyRecords(feed:Feed,cursor:number){return reached(feed,cursor).filter(e=>e.wireRef.eventType.startsWith("intent.")||e.wireRef.eventType==="paper_fill.recorded"||e.wireRef.eventType.startsWith("reconciliation."))}
export function moneySummary(feed:Feed,cursor:number){const items=moneyRecords(feed,cursor);return {virtualClaims:items.filter(e=>e.wireRef.eventType==="intent.claimed").length,syntheticFillReceipts:items.filter(e=>e.wireRef.eventType==="paper_fill.recorded").length,skippedOrBlocked:items.filter(e=>["intent.skipped","intent.blocked"].includes(e.wireRef.eventType)).length,reconciled:items.filter(e=>e.wireRef.eventType==="reconciliation.ok").length,mismatches:items.filter(e=>e.wireRef.eventType==="reconciliation.mismatch").length}}
export function nextAction(e:FloorEvent){switch(e.wireRef.eventType){
 case "risk.blocked":return "No order was sent. Review the blocked receipt; actual execution remains held.";
 case "risk.passed":return "Next virtual receipt may be reviewed. This is not permission to trade.";
 case "paper_fill.recorded":return "Review the linked synthetic reconciliation receipt when reached; no actual order or money.";
 case "reconciliation.ok":return "Synthetic chain check recorded. Actual ledger and balances remain unavailable.";
 case "intent.skipped":case "intent.blocked":return "No order sent. Review the causal risk or claim receipt.";
 default:return e.next;
}}
export const deskList=Object.entries(deskNames) as [Desk,string][];
