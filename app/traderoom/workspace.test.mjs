import test from "node:test";import assert from "node:assert/strict";
import {v2DemoFeed} from "./replay-v2.ts";
import {unavailableFeed,resolveTradeRoomRoute} from "./model.ts";
import {registerHooks} from "node:module";
registerHooks({resolve(spec,ctx,next){return next(spec==="./model"&&ctx.parentURL?.endsWith("/workspace.ts")?"./model.ts":spec,ctx)}});
const {reached,parseReplayBookmark,replayHref,deskRecords,recordByReceipt,causeFor,candidateChains,moneySummary,moneyRecords,marketName,roleHref,receiptHref}=await import("./workspace.ts");
test("bounded bookmarks and held navigation cannot expose prior demo records",()=>{
 assert.deepEqual(parseReplayBookmark("20","demo"),{cursor:19,view:"demo"});
 for(const invalid of ["0","21","-1","1.5",["20"],"NaN"])assert.equal(parseReplayBookmark(invalid,"demo").cursor,2);
 assert.deepEqual(parseReplayBookmark("20","held"),{cursor:0,view:"held"});
 assert.equal(replayHref("/traderoom/ledger",unavailableFeed,19,"demo"),"/traderoom/ledger?view=held");
 assert.equal(replayHref("/traderoom/ledger",v2DemoFeed,19,"stale"),"/traderoom/ledger?view=stale");
 assert.equal(replayHref("/traderoom/ledger",v2DemoFeed,19,"demo"),"/traderoom/ledger?at=20");
 for(const c of [-1,20,NaN,1.1])assert.deepEqual(reached(v2DemoFeed,c),[]);
});
test("desk work uses actor assignment and exact market, not false market availability",()=>{
 assert.equal(deskRecords(v2DemoFeed,19,"options").length,0);
 assert.equal(deskRecords(v2DemoFeed,19,"crypto").length,0);
 const stocks=deskRecords(v2DemoFeed,19,"equities");
 assert.ok(stocks.some(e=>e.wireRef.eventType==="risk.blocked"));
 assert.ok(stocks.some(e=>e.wireRef.eventType==="paper_fill.recorded"));
 assert.equal(deskRecords(unavailableFeed,19,"equities").length,0);
 assert.equal(marketName(stocks.find(e=>e.wireRef.eventType==="risk.blocked")),"Stocks");
});
test("candidate chains are reached causal outcomes, blocked chain never claims fill",()=>{
 assert.equal(candidateChains(v2DemoFeed,2).length,0);
 const all=candidateChains(v2DemoFeed,19);
 assert.equal(all.length,2);
 assert.deepEqual(all.map(x=>x.market),["equity","equity"]);
 assert.deepEqual(all[0].events.map(e=>e.wireRef.eventType),["debate.completed","risk.passed","intent.claimed","paper_fill.recorded","reconciliation.ok"]);
 assert.deepEqual(all[1].events.map(e=>e.wireRef.eventType),["debate.completed","risk.blocked","intent.skipped","reconciliation.ok"]);
 assert.equal(candidateChains(unavailableFeed,19).length,0);
});
test("money counts are reached receipt counts only: no amounts or invented balances",()=>{
 assert.deepEqual(moneySummary(v2DemoFeed,2),{virtualClaims:0,syntheticFillReceipts:0,skippedOrBlocked:0,reconciled:0,mismatches:0});
 assert.deepEqual(moneySummary(v2DemoFeed,19),{virtualClaims:1,syntheticFillReceipts:1,skippedOrBlocked:1,reconciled:2,mismatches:0});
 assert.equal(moneyRecords(unavailableFeed,19).length,0);
});
test("receipt links only resolve exact reached ids and predecessors",()=>{
 assert.equal(recordByReceipt(v2DemoFeed,2,"FIXTURE-R-015"),undefined);
 assert.equal(recordByReceipt(unavailableFeed,19,"FIXTURE-R-015"),undefined);
 const e=recordByReceipt(v2DemoFeed,19,"FIXTURE-R-015");
 assert.equal(e.wireRef.eventType,"risk.blocked");
 assert.equal(receiptHref(e),"/traderoom/receipts/FIXTURE-R-015");
 assert.equal(roleHref(e.agent),"/traderoom/desks/risk/market-risk-reviewer");
 assert.equal(causeFor(reached(v2DemoFeed,19),e).wireRef.receiptId,"FIXTURE-R-014");
 assert.equal(resolveTradeRoomRoute(["receipts","FIXTURE-R-015"]).receiptId,"FIXTURE-R-015");
 assert.equal(resolveTradeRoomRoute(["receipts","bad"]).valid,false);
});
