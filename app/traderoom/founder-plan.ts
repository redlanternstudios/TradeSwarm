/** Private held plan interpretation; never actual ledger, risk authority or order control. */
import {z} from "zod";
import type {CohortProjection} from "./local-cohort";
const cents=z.number().int().min(1).max(100_000_000),digest=z.string().regex(/^[0-9a-f]{40}$/);
const desk=z.strictObject({id:z.enum(["equities","options","spot_crypto"]),starting_cash_cents:cents,asset_scope:z.string().min(1).max(90),execution:z.enum(["VERIFIED_SESSION_ONLY","HOLD_UNTIL_VERIFIED_CONTRACT_LIFECYCLE","24H_VERIFIED_VENUE_ONLY"])});
const planSchema=z.strictObject({
 schema_version:z.literal("traderoom-paper-pilot-config-v1"),status:z.literal("CONFIG_DESIGN_LOCKED_ACTIVATION_HELD"),currency:z.literal("USD"),mode:z.literal("PAPER_ONLY"),duration_calendar_days:z.number().int().min(1).max(30),initial_cash_cents:cents,desks:z.array(desk).length(3),
 aggregate_peak_drawdown_stop_bps:z.number().int().min(1).max(10000),initial_aggregate_loss_stop_cents:cents,desk_risk_limits:z.literal("TBD_BEFORE_START"),desk_transfer_policy:z.literal("DISABLED_FOR_ENTIRE_PILOT"),profit_routing:z.literal("RETAIN_IN_DESK"),allocation_proposals:z.literal("RECORD_ONLY"),funding_or_live_orders:z.literal("FORBIDDEN"),data_procurement:z.literal("FREE_AUTHORIZED_FIRST_PAID_REQUIRES_OWNER_APPROVAL"),research_schedule:z.literal("24H_WHEN_SOURCE_AVAILABLE"),scheduler:z.literal("NOT_ACTIVATED"),strategy_promotion:z.literal("INDEPENDENT_CHALLENGER_OWNER_APPROVAL"),requirements_source:digest,start_requires:z.array(z.string().min(1).max(130)).min(1).max(15),legacy_fixtures:z.string().min(1).max(150)
});
const scope={equities:{label:"Stocks",asset:"US equities/ETFs",execution:"VERIFIED_SESSION_ONLY"},options:{label:"Options",asset:"defined-risk US options",execution:"HOLD_UNTIL_VERIFIED_CONTRACT_LIFECYCLE"},spot_crypto:{label:"Spot crypto",asset:"spot crypto",execution:"24H_VERIFIED_VENUE_ONLY"}} as const;
const startGates=["lawful trusted source manifests","verified market sessions and options lifecycle or explicit hold","durable isolated ledger and independent risk","desk policy exact signed limits","actual event-driven floor","synthetic integrated acceptance","explicit owner paper-run start"] as const;
export type FounderPlan={kind:"HELD_DESIGN_PLAN";currency:"USD";days:number;totalCents:number;maxAggregatePeakDrawdownBps:number;initialLossStopCents:number;desks:readonly {id:keyof typeof scope;label:string;plannedCents:number;sharePercent:string;scope:string;execution:string;deskLimit:"UNAPPROVED"}[];funded:false;started:false;actualMoneyAvailable:false;reallocation:"RECORD_ONLY";profitRouting:"RETAIN_IN_DESK";sourceId:string;requires:readonly string[]};
export function validateFounderPlan(input:unknown):FounderPlan|null{
 const parsed=planSchema.safeParse(input);if(!parsed.success)return null;const p=parsed.data;
 if(new Set(p.desks.map(d=>d.id)).size!==3||p.desks.some(d=>d.asset_scope!==scope[d.id].asset||d.execution!==scope[d.id].execution)||p.desks.reduce((s,d)=>s+d.starting_cash_cents,0)!==p.initial_cash_cents)return null;
 if(p.initial_cash_cents*p.aggregate_peak_drawdown_stop_bps!==p.initial_aggregate_loss_stop_cents*10000||p.start_requires.length!==startGates.length||startGates.some(g=>!p.start_requires.includes(g)))return null;
 return {kind:"HELD_DESIGN_PLAN",currency:"USD",days:p.duration_calendar_days,totalCents:p.initial_cash_cents,maxAggregatePeakDrawdownBps:p.aggregate_peak_drawdown_stop_bps,initialLossStopCents:p.initial_aggregate_loss_stop_cents,desks:(Object.keys(scope) as (keyof typeof scope)[]).map(id=>{const d=p.desks.find(x=>x.id===id)!;return {id,label:scope[id].label,plannedCents:d.starting_cash_cents,sharePercent:(d.starting_cash_cents/p.initial_cash_cents*100).toFixed(4),scope:d.asset_scope,execution:d.execution,deskLimit:"UNAPPROVED"}}),funded:false,started:false,actualMoneyAvailable:false,reallocation:"RECORD_ONLY",profitRouting:"RETAIN_IN_DESK",sourceId:p.requirements_source,requires:[...startGates]};
}
export function cohortBriefing(p:CohortProjection|undefined,cursor:number){
 if(!p||!Number.isSafeInteger(cursor)||cursor<0||cursor>=p.events.length)return null;
 const reached=p.events.slice(0,cursor+1),outcomes=reached.filter(e=>e.type==="paper_fill.recorded"),reconciled=reached.filter(e=>e.type==="reconciliation.ok"),held=reached.filter(e=>e.type==="data.gap"),stopped=reached.at(-1)?.type==="run.state"&&reached.at(-1)?.status==="killed";
 return {outcomeReceipts:outcomes.length,reconciledReceipts:reconciled.length,heldReceipts:held.length,stopped,latest:reached.at(-1)!,outcomes,reconciled,held};
}
export const plannedCurrency=(cents:number)=>new Intl.NumberFormat("en-US",{style:"currency",currency:"USD",minimumFractionDigits:2,maximumFractionDigits:2}).format(cents/100);
