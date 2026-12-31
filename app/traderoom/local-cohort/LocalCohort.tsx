"use client";
import {useEffect,useRef,useState} from "react";
import {createScene,type Marker} from "../scene";
import {validateLocalCohort,localEventTitle,localEventWhy,reachedMarket,type CohortPins,type CohortView} from "../local-cohort";
import type {RenderAgent,Desk} from "../model";
import {replayNonce} from "../replay-transport";
import {LocalFounderBriefing} from "../FounderBriefing";
import type {FounderPlan} from "../founder-plan";
import "../traderoom.css";
import "./local-cohort.css";
const PATH="/api/traderoom/local-cohort",POLL=5000,TIMEOUT=4000,STALE=10000;
async function snapshot(pins:CohortPins,signal:AbortSignal){
 const nonce=replayNonce(),r=await fetch(PATH+"?nonce="+nonce,{credentials:"same-origin",cache:"no-store",redirect:"error",signal,headers:{Accept:"application/json"}});
 if(!r.ok||r.redirected||!r.headers.get("content-type")?.startsWith("application/json")||Number(r.headers.get("content-length")||0)>250000)return null;
 // Bound response allocation even without Content-Length.
 const stream=r.body?.getReader();if(!stream)return null;const decoder=new TextDecoder();let body="",size=0;
 try{for(;;){const {value,done}=await stream.read();if(done)break;size+=value.byteLength;if(size>250000||signal.aborted){await stream.cancel();return null}body+=decoder.decode(value,{stream:true})}body+=decoder.decode()}finally{stream.releaseLock()}
 if(signal.aborted)return null;
 try{const b=JSON.parse(body);if(!b||Object.keys(b).sort().join(",")!=="kind,nonce,projection"||b.kind!=="LOCAL_SYNTHETIC_COHORT"||b.nonce!==nonce)return null;return validateLocalCohort(b.projection,pins)}catch{return null}
}
export default function LocalCohort({pins,plan}:{pins:CohortPins;plan:FounderPlan|null}){
 const canvas=useRef<HTMLCanvasElement>(null),renderer=useRef<Awaited<ReturnType<typeof createScene>>>(null);
 const [view,setView]=useState<CohortView|null>(null),[roster,setRoster]=useState<readonly RenderAgent[]|null>(null),[cursor,setCursor]=useState(0),[picked,setPicked]=useState(""),[focus,setFocus]=useState<Desk>(),[markers,setMarkers]=useState<Marker[]>([]),[sceneReady,setSceneReady]=useState(false),[sceneUnavailable,setSceneUnavailable]=useState(false),[mode,setMode]=useState<"RoryWords"|"Engineering">("RoryWords");
 const p=view?.projection,reached=p?.events[cursor],selected=p?.actors.find(a=>a.id===(picked||reached?.actorId)),renderAgent=view?.roster.find(a=>a.id===selected?.id),record=p?.events.slice(0,cursor+1).findLast(e=>e.actorId===selected?.id);
 useEffect(()=>{
  let active=true,id=0,ctr:AbortController|undefined,last=0;
  const hold=()=>{if(active){setView(null);setCursor(0);setPicked("");last=0}};
  const offline=()=>{id++;ctr?.abort();hold()};
  const pull=async()=>{
   if(!active||!navigator.onLine)return;const seq=++id;ctr?.abort();const c=new AbortController();ctr=c;
   const timer=setTimeout(()=>{if(active&&seq===id){c.abort();hold()}},TIMEOUT);
   try{const next=await snapshot(pins,c.signal);if(!active||id!==seq)return;if(!next||c.signal.aborted){hold();return}last=performance.now();setView(old=>old||next);setRoster(old=>old||next.roster)}catch{if(active&&id===seq)hold()}finally{clearTimeout(timer)}
  };
  const online=()=>{hold();void pull()};const visibility=()=>{if(document.visibilityState==="visible"&&(!last||performance.now()-last>STALE)){offline();void pull()}};
  hold();setRoster(null);setSceneReady(false);setSceneUnavailable(false);setMarkers([]);void pull();const poll=setInterval(()=>void pull(),POLL),expiry=setInterval(()=>{if(last&&performance.now()-last>STALE)offline()},1000);
  window.addEventListener("offline",offline);window.addEventListener("online",online);document.addEventListener("visibilitychange",visibility);
  return()=>{active=false;id++;ctr?.abort();clearInterval(poll);clearInterval(expiry);window.removeEventListener("offline",offline);window.removeEventListener("online",online);document.removeEventListener("visibilitychange",visibility)}
 },[pins.projectionSha256,pins.registrySha256,pins.clock,pins.eventCount]);
 useEffect(()=>{
  if(!roster||!canvas.current)return;let active=true,scene:Awaited<ReturnType<typeof createScene>>=null;
  void createScene(canvas.current,roster).then(s=>{if(!active){s?.dispose();return}scene=s;renderer.current=s;setSceneReady(!!s);setSceneUnavailable(!s)}).catch(()=>{if(active)setSceneUnavailable(true)});
  return()=>{active=false;scene?.dispose();renderer.current=null}
 },[roster]);
 // Coalesce camera/actor updates into one frame. No per-cursor rendering when the
 // active actor remains the same. No event passed to the renderer: this closed
 // cohort has no typed message/handoff, hence no choreography is permitted.
 useEffect(()=>{
  if(!sceneReady||!renderer.current||!canvas.current)return;
  let frame=0;const render=()=>{cancelAnimationFrame(frame);frame=requestAnimationFrame(()=>{const result=renderer.current?.render({selected:renderAgent?.id||"",focus,showDemoRoster:!!view,reduceMotion:true,progress:0});if(result)setMarkers(result)})};
  render();const resize=new ResizeObserver(render);resize.observe(canvas.current);
  return()=>{resize.disconnect();cancelAnimationFrame(frame)}
 },[sceneReady,!!view,renderAgent?.id,focus]);
 function go(n:number){if(!p)return;setCursor(Math.max(0,Math.min(p.events.length-1,n)));setPicked("")}
 return <div className="tr-app tr-local-cohort">
 <header className="tr-header"><div className="tr-brand"><img src="/images/tradeswarm-logo.jpg" alt="TradeSwarm"/><div><strong>TradeRoom</strong><span>LOCAL SYNTHETIC COHORT ONLY</span></div></div><span className="tr-status">PAPER PILOT HELD</span></header>
 <main className="tr-main">
 <div className="tr-brief"><div><span className="tr-eyebrow">REPLAY ONLY · NO BROKER OR MARKET DATA</span><h2>{view?"Validated local fictional rehearsal":"Unavailable · held"}</h2><p>{p?p.rehearsedDays.length+" logical dates of a "+p.plannedDays+"-day plan; not actual elapsed work.":"Awaiting a valid, complete synthetic snapshot."}</p></div><div className="tr-modes"><button onClick={()=>setMode("RoryWords")} aria-pressed={mode==="RoryWords"}>RoryWords</button><button onClick={()=>setMode("Engineering")} aria-pressed={mode==="Engineering"}>Engineering</button></div></div>
 <div className="tr-local-market" aria-label="Reached illustrative market status">{(["equity","options","crypto"] as const).map(d=><div key={d}><strong>{d==="equity"?"Stocks":d==="options"?"Options":"Crypto"}</strong><span>{p?reachedMarket(p,cursor,d):"Unavailable"}</span></div>)}</div>
 <LocalFounderBriefing plan={plan} projection={p} cursor={cursor} onReceipt={n=>{go(n);document.getElementById("local-cohort-receipt")?.scrollIntoView({block:"start"})}}/>
 <div className="tr-stage"><div className="tr-world"><canvas ref={canvas} aria-label="Registered synthetic cohort 3D floor" role="img" style={{visibility:view?"visible":"hidden"}}/><div className="tr-labels">{markers.filter(m=>m.kind==="desk"||view).map(m=><button key={m.id} className={"tr-marker tr-"+m.kind+(m.id===selected?.id?" selected":"")} data-marker={m.id} style={{left:m.x+"%",top:m.y+"%"}} onClick={()=>m.kind==="agent"?setPicked(m.id):setFocus(m.id as Desk)} aria-label={m.kind==="agent"?"Inspect "+m.text:"Focus "+m.text}>{m.text}</button>)}</div>{sceneUnavailable&&<div className="tr-fallback">3D unavailable. Use the registered actor list and receipt inspector.</div>}</div><div className="tr-stage-foot"><span>Assigned seats only; no motion without a typed handoff or message.</span><button onClick={()=>setFocus(undefined)}>Reset camera</button></div></div>
 <section id="local-cohort-receipt" className="tr-section tr-local-detail"><label>Inspect registered actor<select aria-label="Inspect registered actor" value={selected?.id||""} disabled={!view} onChange={e=>setPicked(e.target.value)}>{view?.roster.map(a=><option key={a.id} value={a.id}>{a.name}</option>)}</select></label><h2>{renderAgent?.name||"Agent roster unavailable"}</h2><h3>{record&&selected?localEventTitle(record,selected):"No reached receipt for this actor"}</h3><p>{record?localEventWhy(record):"No activity assumed."}</p>{mode==="Engineering"&&record&&<><p data-testid="actor-id">{record.actorId}</p><p data-testid="receipt-id">{record.receiptId}</p><p>Recorded work room: {record.recordedRoom}; assigned physical seat: {renderAgent?.desk}</p></>}</section>
 <footer className="tr-ticker"><div className="tr-ticker-status"><strong>{view?"DEMO · local cohort":"UNAVAILABLE · HELD"}</strong></div><div className="tr-ticker-event"><strong>{reached&&p?localEventTitle(reached,p.actors.find(a=>a.id===reached.actorId)!):"No validated receipt"}</strong><small>{reached?.logicalAt||"—"}</small></div><div className="tr-replay"><button aria-label="Previous event" disabled={!p||cursor===0} onClick={()=>go(cursor-1)}>‹</button><input aria-label="Replay event" type="range" min={0} max={p?p.events.length-1:0} value={cursor} disabled={!p} onChange={e=>go(+e.target.value)}/><button aria-label="Next event" disabled={!p||cursor===p.events.length-1} onClick={()=>go(cursor+1)}>›</button><span>{p?cursor+1:0}/{p?.events.length||0}</span></div><div className="tr-paper-controls"><button disabled>Pause paper orders</button><button disabled>Stop paper orders</button></div></footer>
 </main></div>
}
