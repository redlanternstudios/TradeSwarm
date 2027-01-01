"use client";
import {useEffect,useRef,useState,useCallback,type ReactNode,type PointerEvent as ReactPointerEvent} from "react";
import Link from "next/link";
import {Activity,ArrowLeft,ArrowRight,Banknote,BookOpen,ChevronDown,ChevronRight,CircleHelp,Clock,Compass,FileCheck2,FlaskConical,Globe2,Grid2X2,Layers3,Maximize2,Minus,Plus,Pause,Play,RotateCcw,ShieldCheck,SlidersHorizontal,Users,WalletCards} from "lucide-react";
import {agents,deskNames,unavailableFeed,agentEvent,statusText,resolveTradeRoomRoute,answerFounderQuestion,advanceReplayProgress,type FounderQuestion,type AgentId,type Desk,type Mode,type FloorEvent,type Feed} from "./model";
import {createScene,type Marker} from "./scene";
import {assertHealthyRoomFrame} from "./scene-pbr";
import {V2_INITIAL_CURSOR,fixturePrincipal,staleReplayFeed} from "./replay-v2";
import {POLL_MS,TIMEOUT_MS,replayNonce,requestReplaySnapshotResult,createReplayReadGate,replaySnapshotFresh,replayHoldLabel,type ReplayHoldReason} from "./replay-transport";
import {clampZoom} from "./camera";
import {Workspace} from "./Workspace";
import {PublicFounderBriefing} from "./FounderBriefing";
import {replayHref,recordByReceipt,receiptHref,type DataView} from "./workspace";
import "./traderoom.css";
const NAV=[["floor","Floor",Grid2X2],["desks","Desks",Users],["research","Research",Globe2],["decisions","Decisions",ShieldCheck],["ledger","Money records",WalletCards],["lab","Strategy tests",FlaskConical],["receipts","Receipts",FileCheck2],["ops","System health",SlidersHorizontal]] as const;
const modes:Mode[]=["RoryWords","Analyst","Engineering"];
const desks=Object.keys(deskNames) as Desk[];

const REPLAY_STEP_MS=6000, RENDER_MIN_GAP_MS=72;
function Floor({selected,onSelect,focus,onFocus,event,cursor,playing,showDemoRoster,onPortrait,onReplayStepComplete,onFrameState,isReplayCurrent,onReplayExpired}:{selected:AgentId;onSelect:(a:AgentId)=>void;focus?:Desk;onFocus:(d?:Desk)=>void;event?:FloorEvent;cursor:number;playing:boolean;showDemoRoster:boolean;onPortrait:(p?:string)=>void;onReplayStepComplete:(eventId:string)=>void;onFrameState:(ready:boolean)=>void;isReplayCurrent:()=>boolean;onReplayExpired:()=>void}){
 const canvas=useRef<HTMLCanvasElement>(null),labels=useRef<HTMLDivElement>(null),lastCamera=useRef<{angle:number;focus?:Desk;zoom:number}>({angle:0,zoom:1}),pointers=useRef(new Map<number,{x:number;y:number}>()),lastPinch=useRef(0);
 const [renderer,setRenderer]=useState<Awaited<ReturnType<typeof createScene>>>(null),[error,setError]=useState(false),[renderFailure,setRenderFailure]=useState("render-failure"),[sceneReady,setSceneReady]=useState(false),[assetStatus,setAssetStatus]=useState("loading"),[angle,setAngle]=useState(0),[zoomScale,setZoomScale]=useState(1),[markers,setMarkers]=useState<Marker[]>([]),[bubbles,setBubbles]=useState(false);
 const failed=useRef(false),lastPaintEnd=useRef(-Infinity);
 const failRender=useCallback((explicit?:string)=>{if(failed.current)return;failed.current=true;const seen=explicit||canvas.current?.dataset.renderFailure;
 const reason=seen&&["shader-link","context-lost","no-draws","blank-frame","viewport-unavailable"].includes(seen)?seen:"render-failure";
 setRenderFailure(reason);setError(true);setSceneReady(false);setMarkers([]);onPortrait(undefined);onFrameState(false);if(canvas.current){canvas.current.dataset.renderFailure=reason;canvas.current.dataset.frameVerified="false";canvas.current.dataset.renderer="unavailable";}},[onPortrait,onFrameState]);
 useEffect(()=>{if(!canvas.current)return;const node=canvas.current;let active=true,scene:Awaited<ReturnType<typeof createScene>>=null;
 const lost=()=>{if(active)failRender("context-lost")};node.addEventListener("webglcontextlost",lost);
 void createScene(node).then(next=>{if(!active||failed.current){next?.dispose();return}scene=next;setRenderer(next);setAssetStatus(node.dataset.authoredAssets||"unavailable");if(!next)failRender()}).catch(()=>{if(active)failRender()});
 return()=>{active=false;node.removeEventListener("webglcontextlost",lost);scene?.dispose()};
 },[failRender]);
 useEffect(()=>{if(!renderer||!canvas.current||error||failed.current)return;let frame:number|undefined;const reduce=matchMedia("(prefers-reduced-motion: reduce)").matches;const start=performance.now();let first=true,drawnWidth=0,drawnHeight=0,motionProgress=0,motionLast=start,completed=false;const cameraChanged=lastCamera.current.angle!==angle||lastCamera.current.focus!==focus||lastCamera.current.zoom!==zoomScale;lastCamera.current={angle,focus,zoom:zoomScale};
 const paced=playing&&!!event?.choreography&&!reduce;
 const schedule=()=>{if(frame===undefined&&!failed.current)frame=requestAnimationFrame(time=>{frame=undefined;paint(time)})};
 const paint=(time:number)=>{const node=canvas.current;if(failed.current||!node||node.clientWidth<2||node.clientHeight<2)return;
 // Never start another expensive draw on the same turn or before giving
 // browser tasks, including replay transport, time after the completed draw.
 if(performance.now()-lastPaintEnd.current<RENDER_MIN_GAP_MS){schedule();return}
 const stale=showDemoRoster&&!isReplayCurrent();if(stale){setMarkers([]);onReplayExpired()}
 const cameraAnimating=cameraChanged&&time-start<650,actorAnimating=!stale&&paced&&motionProgress<1;if(actorAnimating){motionProgress=advanceReplayProgress(motionProgress,time-motionLast,REPLAY_STEP_MS);motionLast=time}
 try{const m=renderer.render({selected,focus,angle,event:stale?undefined:event,progress:!stale&&paced?motionProgress:0,reduceMotion:reduce,showDemoRoster:showDemoRoster&&!stale,zoomScale,cameraProgress:reduce||!cameraChanged?1:Math.min(1,(time-start)/650)});lastPaintEnd.current=performance.now();drawnWidth=node.clientWidth;drawnHeight=node.clientHeight;if(failed.current)return;
 if(first&&node.dataset.authoredAssets==="webgl1-fallback"){
  const gl=node.getContext("webgl");if(!gl)throw Error("TradeRoom 3D context unavailable");
  assertHealthyRoomFrame(gl,false,null,true);node.dataset.frameVerified="true";
 }
 // A slow draw can cross the strict freshness limit. Do not publish its
 // actor labels or finish a receipt; clear state and draw the empty shell.
 if(!stale&&showDemoRoster&&!isReplayCurrent()){node.style.visibility="hidden";setMarkers([]);onReplayExpired();return}
 node.style.visibility="";
 if(first||stale){setMarkers(m);setSceneReady(true);onFrameState(true);if("portrait" in renderer&&typeof renderer.portrait==="string")onPortrait(renderer.portrait);first=false}for(const marker of m){const el=labels.current?.querySelector<HTMLElement>('[data-marker="'+marker.id+'"]');if(el){el.style.left=marker.x+"%";el.style.top=marker.y+"%";el.style.visibility=marker.x<3||marker.x>97||marker.y<1||marker.y>98?"hidden":"visible"}}
 if(stale)return;
 if(paced&&motionProgress>=1&&!completed&&event){completed=true;onReplayStepComplete(event.id);return}if((cameraAnimating||paced&&motionProgress<1)&&!reduce)schedule()}catch{if(frame!==undefined)cancelAnimationFrame(frame);frame=undefined;failRender()}};
 const resize=new ResizeObserver(()=>{const node=canvas.current;if(node&&(node.clientWidth!==drawnWidth||node.clientHeight!==drawnHeight)){first=true;schedule()}});resize.observe(canvas.current);schedule();return()=>{resize.disconnect();if(frame!==undefined)cancelAnimationFrame(frame)}
 },[renderer,error,selected,focus,angle,event,cursor,playing,showDemoRoster,zoomScale,onReplayStepComplete,onFrameState,onPortrait,failRender,isReplayCurrent,onReplayExpired]);
 function pointerDown(e:ReactPointerEvent<HTMLCanvasElement>){if(!sceneReady||error)return;if(e.pointerType==="mouse"&&e.button!==0)return;e.currentTarget.setPointerCapture(e.pointerId);pointers.current.set(e.pointerId,{x:e.clientX,y:e.clientY});if(pointers.current.size===2){const [a,b]=[...pointers.current.values()];lastPinch.current=Math.hypot(a.x-b.x,a.y-b.y)}}
 function pointerMove(e:ReactPointerEvent<HTMLCanvasElement>){const previous=pointers.current.get(e.pointerId);if(!previous)return;pointers.current.set(e.pointerId,{x:e.clientX,y:e.clientY});if(pointers.current.size===2){const [a,b]=[...pointers.current.values()],distance=Math.hypot(a.x-b.x,a.y-b.y);const ratio=lastPinch.current&&distance?lastPinch.current/distance:1;lastPinch.current=distance;setZoomScale(v=>clampZoom(v*ratio))}else if(pointers.current.size===1){const dx=e.clientX-previous.x;if(Math.abs(dx)>1)setAngle(a=>a+dx/240)}}
 function pointerEnd(e:ReactPointerEvent<HTMLCanvasElement>){pointers.current.delete(e.pointerId);if(pointers.current.size<2)lastPinch.current=0}
 return <div className="tr-stage">
   <div className="tr-stage-top"><div><span className="tr-eyebrow">THE TRADING FLOOR</span><h1>{focus?deskNames[focus]:"TradeRoom"}</h1><span>{error?"3D unavailable · accessible desk list":!sceneReady?"Validating 3D rendering…":showDemoRoster?"Interactive 3D · illustrative event replay":"Interactive 3D · no verified backend"}</span></div><div className="tr-camera"><button aria-label="Rotate floor left" disabled={!sceneReady||error} onClick={()=>setAngle(a=>a-.22)}><ArrowLeft size={15}/></button><button aria-label="Reset camera" disabled={!sceneReady||error} onClick={()=>{setAngle(0);setZoomScale(1);onFocus(undefined)}}><Maximize2 size={15}/></button><button aria-label="Rotate floor right" disabled={!sceneReady||error} onClick={()=>setAngle(a=>a+.22)}><ArrowRight size={15}/></button><button aria-label="Zoom in" disabled={!sceneReady||error} onClick={()=>setZoomScale(z=>clampZoom(z*.85))}><Plus size={15}/></button><button aria-label="Zoom out" disabled={!sceneReady||error} onClick={()=>setZoomScale(z=>clampZoom(z*1.15))}><Minus size={15}/></button><button aria-label="Toggle demo message bubbles" disabled={!sceneReady||error} aria-pressed={bubbles} onClick={()=>setBubbles(b=>!b)}><Activity size={15}/></button></div></div>
   <div className="tr-world">
    <canvas ref={canvas} onPointerDown={pointerDown} onPointerMove={pointerMove} onPointerUp={pointerEnd} onPointerCancel={pointerEnd} onLostPointerCapture={pointerEnd} aria-label="Three-dimensional trading floor showing independent desks, council and agent robots" aria-hidden={error||!sceneReady} style={{visibility:error?"hidden":undefined}} role="img"/>
    <div className="tr-labels" ref={labels}>{sceneReady&&!error&&markers.map(m=><button key={m.id} type="button" aria-label={m.kind==="agent"?"Inspect "+m.text:"Zoom to "+m.text} onClick={()=>m.kind==="agent"?onSelect(m.id as AgentId):onFocus(m.id as Desk)} data-marker={m.id} className={"tr-marker tr-"+m.kind+(selected===m.id?" selected":"")+(bubbles&&event?.message&&event.agent===m.id?" has-message":"")} style={{left:m.x+"%",top:m.y+"%"}}>{m.text}{bubbles&&event?.message&&event.agent===m.id&&<span className="tr-bubble" role="status" data-message-receipt={event.message.receiptId}>Fixture {event.message.phase}: {event.message.text}</span>}</button>)}</div>
    {error?<div className="tr-fallback" role="alert">3D rendering failed on this device. No 3D activity is being shown. Explore the accessible desk list below or reload to retry. <small>{renderFailure==="shader-link"?"Graphics shader could not link.":renderFailure==="context-lost"?"Graphics context was lost.":renderFailure==="blank-frame"?"No visible 3D frame was verified.":renderFailure==="no-draws"?"No 3D geometry was drawn.":renderFailure==="viewport-unavailable"?"The 3D viewport is unavailable.":"3D renderer unavailable."}</small></div>:!sceneReady?<div className="tr-fallback" role="status">Loading and validating the interactive 3D room models…</div>:assetStatus!=="robot-workstation-library-architecture"?<div className="tr-asset-note" role="status">Simplified geometry on this device</div>:null}
   </div>
   <div className="tr-stage-foot"><span><Compass size={14}/> Select a room or agent to explore</span><span>{error?"3D unavailable · no broker connection":"Illustrative geometry · no broker connection"}</span></div>
   <details className="tr-accessible" open={error?true:undefined}><summary>Accessible desk & agent list</summary><div className="tr-list-controls">{showDemoRoster&&<label>Inspect an agent<select value={selected} onChange={e=>onSelect(e.target.value as AgentId)}>{agents.map(a=><option key={a.id} value={a.id}>{a.name} · {a.role}</option>)}</select></label>}<label>Focus a room<select value={focus||""} onChange={e=>onFocus(e.target.value as Desk||undefined)}><option value="">Entire floor</option>{desks.map(d=><option value={d} key={d}>{deskNames[d]}</option>)}</select></label></div></details>
 </div>
}
function Inspector({selected,feed,cursor,mode,children,portrait,view,exactEvent,exactReceipt}:{selected:AgentId;feed:Feed;cursor:number;mode:Mode;children?:ReactNode;portrait?:string;view:DataView;exactEvent?:FloorEvent;exactReceipt?:boolean}){
 const agent=agents.find(a=>a.id===selected)!; const event=exactReceipt?exactEvent:agentEvent(feed,selected,cursor);
 if(exactReceipt&&!event)return <aside className="tr-inspector"><div className="tr-panel-heading">RECEIPT INSPECTOR</div><section className="tr-section"><h3>No reached matching receipt</h3><p>No other actor or evidence is substituted.</p></section></aside>;
 if(feed.kind==="unavailable")return <aside className="tr-inspector"><div className="tr-panel-heading">AGENT INSPECTOR</div><section className="tr-section"><h3>Agent roster unavailable</h3><p>No verified backend is connected. No active agent, task, evidence, or money data is assumed.</p></section>{children}</aside>;
 return <aside className="tr-inspector"><div className="tr-panel-heading"><span>AGENT INSPECTOR</span><span className="tr-info"><CircleHelp size={15}/></span></div><div className="tr-agent-head">{portrait?<img className="tr-portrait" src={portrait} alt="Synthetic 3D robot model"/>:<div className="tr-avatar"><span/><i/><b/></div>}<div><h2>{agent.name}</h2><p>{agent.role}</p><span className={"tr-state"+(event?.kind==="block"?" blocked":"")}>{statusText(event)}</span></div></div>
 <section className="tr-section"><span className="tr-eyebrow">WHAT ARE YOU DOING?</span><h3>{event?.title||"No recorded demo work"}</h3><p>{event?"Recorded example; not live work.":"No event for this role has been reached in the replay."}</p></section>
 <section className="tr-section"><span className="tr-eyebrow">WHY DOES IT MATTER?</span><p>{event?.why||"Not enough verified information."}</p></section>
 <section className="tr-section"><span className="tr-eyebrow">WHAT HAS BEEN FOUND?</span><p>{event?(event.facts.filter(f=>f.label!=="Reason code"&&f.label!=="Receipt").map(f=>f.label+": "+f.value).join(" · ")||"No recorded result"):"No recorded result."}</p></section>
 <section className="tr-section"><span className="tr-eyebrow">WHAT HAPPENS NEXT?</span><p>{event?.next||"No action indicated."}</p></section>
 <section className="tr-section"><span className="tr-eyebrow">DO I NEED TO DO ANYTHING?</span><div className="tr-good"><ShieldCheck size={16}/> No live action is available. Paper pilot is held.</div><p>No actual order was placed or can be placed here. Synthetic receipts are examples only.</p></section>
 <section className="tr-section"><span className="tr-eyebrow">EVIDENCE & RECEIPT</span><p>{event?.source||"No reached evidence"}</p>{event&&<><div className="tr-receipt">Demo record · {event.wireRef.receiptId||event.id}</div>{receiptHref(event)&&<Link className="tr-outline" href={replayHref(receiptHref(event)!,feed,cursor,view)}>Open exact receipt <ChevronRight size={14}/></Link>}{mode!=="RoryWords"&&event.facts.map(f=><div className="tr-fact" key={f.label}><span>{f.label}</span><strong>{f.value}</strong></div>)}{mode==="Engineering"&&<><div className="tr-fact"><span>Wire role identifier</span><strong>{event.wireRef.agentRole}</strong></div><div className="tr-fact"><span>Fixture principal</span><strong>{event.wireRef.actorId||fixturePrincipal(agent.id).actorId}</strong></div><div className="tr-fact"><span>Role provenance</span><strong>Registered synthetic fixture only</strong></div><div className="tr-fact"><span>Wire event / version</span><strong>{event.wireRef.eventType} / {event.wireRef.payloadVersion||1}</strong></div>{event.wireRef.causationId&&<div className="tr-fact"><span>Cause ID</span><strong>{event.wireRef.causationId}</strong></div>}{event.wireRef.evidenceRefs&&<div className="tr-fact"><span>Evidence references</span><strong>{event.wireRef.evidenceRefs.join(", ")}</strong></div>}{event.wireRef.evidenceSha256&&<div className="tr-fact"><span>Fixture evidence digest</span><strong>{event.wireRef.evidenceSha256.slice(0,16)}…</strong></div>}</>}</>}</section>
 {children}
 <Link className="tr-outline" href={replayHref("/traderoom/desks/"+agent.desk,feed,cursor,view)}>Open desk details <ChevronRight size={16}/></Link>
 <Link className="tr-outline tr-full" href={replayHref("/traderoom/desks/"+agent.desk+"/"+agent.routeKey,feed,cursor,view)}>View agent details <ChevronRight size={16}/></Link>
 </aside>
}
function Records({kind,feed,cursor,selected,mode,view}:{kind:string;feed:Feed;cursor:number;selected:AgentId;mode:Mode;view:DataView}){
 if(kind==="ops")return <div className="tr-page"><span className="tr-eyebrow">OPERATIONS</span><h1>System readiness</h1><PublicFounderBriefing feed={feed} cursor={cursor} view={view}/><p>These gates must be independently verified before a real paper run.</p>{["Verified historical data","Persistent execution and reconciliation","Live event service","Authorized paper pilot"].map(t=><div className="tr-record" key={t}><ShieldCheck size={22}/><div><h3>{t}</h3><p>Not verified by this frontend</p></div><span className="tr-state">HELD</span></div>)}</div>;
 if(kind==="lab"){const reached=feed.events.slice(0,cursor+1).filter(e=>e.wireRef.eventType.startsWith("strategy."));return <div className="tr-page"><span className="tr-eyebrow">STRATEGY LAB</span><h1>Research before promotion</h1><p>Illustrative workflow only. No validated strategy, backtest or promotion is loaded.</p><div className="tr-record"><FlaskConical/><div><h3>Research queue</h3><p>Awaiting authorized evidence.</p></div><span className="tr-state">HELD</span></div>{reached.map(e=><div className="tr-record" key={e.id}><FileCheck2/><div><h3>{e.title}</h3><small>{e.wireRef.receiptId} · synthetic</small></div></div>)}</div>};
 const list=feed.events.slice(0,cursor+1).filter(e=>e.wireRef.eventType==="evidence.validated"||e.wireRef.eventType==="task.handoff");
 return <div className="tr-page"><span className="tr-eyebrow">EVENT RECORD</span><h1>{kind==="research"?"Research & evidence":kind==="decisions"?"Decisions & risk":"Audit receipts"}</h1><p>Only reached synthetic events are displayed here. No simulated receipt is operational evidence.</p>{!list.length&&<p className="tr-record">No recorded demo events in this view.</p>}{list.map(e=><div className="tr-record" key={e.id}><FileCheck2 size={22}/><div><h3>{e.title}</h3><p>{e.why}</p><small>{e.id} · {e.source}</small>{mode!=="RoryWords"&&e.facts.map(f=><p key={f.label}>{f.label}: {f.value}</p>)}</div><span className={"tr-state"+(e.kind==="block"?" blocked":"")}>{statusText(e)}</span></div>)}</div>
}
export default function TradeRoom({segments,bookmark={cursor:V2_INITIAL_CURSOR,view:"demo"},ownerFloorSelector=false}:{segments:string[];bookmark?:{cursor:number;view:DataView};ownerFloorSelector?:boolean}){
 const route=resolveTradeRoomRoute(segments);
 const tab=route.valid?route.tab:"floor";
 const initialAgent=route.valid&&route.agent?route.agent.id:"oracle";
 const initialDesk=route.valid?route.desk:undefined;
 const [selected,setSelected]=useState<AgentId>(initialAgent),[focus,setFocus]=useState<Desk|undefined>(initialDesk),[mode,setMode]=useState<Mode>("RoryWords"),[cursor,setCursor]=useState(bookmark.cursor),[playing,setPlaying]=useState(false),[dataView,setDataView]=useState<DataView>(bookmark.view),[question,setQuestion]=useState<FounderQuestion|null>(null),[portrait,setPortrait]=useState<string>(),[motionNotice,setMotionNotice]=useState(false),[floorFrameReady,setFloorFrameReady]=useState(false);
 const onFloorFrameState=useCallback((ready:boolean)=>{setFloorFrameReady(ready);if(!ready){setPlaying(false);setMotionNotice(true)}},[]);
 const [transportFeed,setTransportFeed]=useState<Feed>(unavailableFeed),[transportStatus,setTransportStatus]=useState<"connecting"|"connected"|"held">("connecting"),[transportReason,setTransportReason]=useState<ReplayHoldReason|null>(null);
 const freshAt=useRef(0);
 const holdReplay=useCallback((reason:ReplayHoldReason)=>{freshAt.current=0;setTransportFeed(unavailableFeed);setTransportStatus("held");setTransportReason(reason);setPlaying(false);setMotionNotice(false);setCursor(V2_INITIAL_CURSOR);setQuestion(null)},[]);
 const isReplayCurrent=useCallback(()=>replaySnapshotFresh(freshAt.current,performance.now()),[]);
 const onReplayExpired=useCallback(()=>holdReplay("stale"),[holdReplay]);
 useEffect(()=>{
  if(dataView!=="demo"){setTransportFeed(unavailableFeed);setTransportStatus("held");setTransportReason("manual-hold");return}
  let active=true,controller:AbortController|undefined,poll:number|undefined,expiry:number|undefined;
  const gate=createReplayReadGate();
  const hold=(reason:ReplayHoldReason)=>{if(active)holdReplay(reason)};
  const disconnect=(reason:ReplayHoldReason)=>{gate.invalidate();controller?.abort();controller=undefined;hold(reason)};
  const pull=async()=>{
   if(!active)return;if(!navigator.onLine){disconnect("offline");return}
   if(freshAt.current&&!isReplayCurrent())hold("stale");
   const ticket=gate.begin(performance.now());if(!ticket)return;const request=new AbortController();controller=request;
   const timeout=window.setTimeout(()=>{if(active&&gate.current(ticket)){gate.finish(ticket);request.abort();if(controller===request)controller=undefined;hold("timeout")}},TIMEOUT_MS);
   try{
    const result=await requestReplaySnapshotResult(fetch,replayNonce(),request.signal);
    if(!active||!gate.current(ticket))return;
    const now=performance.now();
    // Timer tasks can be delayed by a slow graphics draw. The elapsed clock
    // check independently rejects a late completion even before its timer ran.
    if(gate.expired(ticket,now)){request.abort();hold("timeout");return}
    if(result.kind!=="accepted"||request.signal.aborted){hold(result.kind==="held"?result.reason:"aborted");return}
    if(freshAt.current&&!replaySnapshotFresh(freshAt.current,now))hold("stale");
    freshAt.current=now;
    // Identical, fully validated fixture snapshots retain identity and do not
    // restart the current rendered receipt. No other snapshot is accepted.
    setTransportFeed(old=>old.kind==="demo"?old:result.feed);setTransportStatus("connected");setTransportReason(null);
   }catch{if(active&&gate.current(ticket))hold(request.signal.aborted?"aborted":"transport-unavailable")}finally{clearTimeout(timeout);gate.finish(ticket);if(controller===request)controller=undefined}
  };
  const reconnect=()=>{disconnect("aborted");setTransportStatus("connecting");setTransportReason(null);void pull()};
  const offline=()=>disconnect("offline");
  setTransportStatus("connecting");setTransportReason(null);void pull();
  poll=window.setInterval(()=>void pull(),POLL_MS);
  // Expire displayed data independently of a healthy pending request. Its
  // own 4 s deadline still applies and no stale feed remains on screen.
  expiry=window.setInterval(()=>{if(freshAt.current&&!isReplayCurrent())hold("stale")},1000);
  const visibility=()=>{if(document.visibilityState==="visible"&&(!freshAt.current||!isReplayCurrent())){if(freshAt.current)hold("stale");void pull()}};
  window.addEventListener("offline",offline);window.addEventListener("online",reconnect);document.addEventListener("visibilitychange",visibility);
  return()=>{active=false;gate.invalidate();controller?.abort();clearInterval(poll);clearInterval(expiry);window.removeEventListener("offline",offline);window.removeEventListener("online",reconnect);document.removeEventListener("visibilitychange",visibility);freshAt.current=0};
 },[dataView,holdReplay,isReplayCurrent]);
 const feed:Feed=dataView==="demo"?transportFeed:dataView==="stale"?staleReplayFeed:unavailableFeed,event=feed.events[cursor];const actualDemo=feed.kind==="demo";const active=tab==="floor"||tab==="desks"&&segments.length===3;
 const exactReceipt=route.valid&&!!route.receiptId;
 const exactEvent=route.valid&&route.receiptId?recordByReceipt(feed,cursor,route.receiptId):undefined;
 const inspected=exactEvent?.agent??selected;
 const answer=question===null?null:answerFounderQuestion(feed,inspected,cursor,question);
 useEffect(()=>{setSelected(initialAgent);setFocus(initialDesk)},[initialAgent,initialDesk]);
 const completeReplayStep=useCallback((id:string)=>{if(!playing||event?.id!==id)return;setMotionNotice(false);if(cursor>=feed.events.length-1){setPlaying(false);return}setCursor(c=>c===cursor?c+1:c)},[playing,event?.id,cursor,feed.events.length]);
 useEffect(()=>{if(!playing||!event)return;const paced=active&&!!event.choreography&&!matchMedia("(prefers-reduced-motion: reduce)").matches;const timer=window.setTimeout(()=>{if(paced){setPlaying(false);setMotionNotice(true)}else completeReplayStep(event.id)},paced?45000:REPLAY_STEP_MS);return()=>clearTimeout(timer)},[playing,event?.id,active,completeReplayStep]);
 useEffect(()=>{if(event&&playing)setSelected(event.agent)},[event?.id,playing]);
 function go(n:number){setPlaying(false);setMotionNotice(false);const bounded=Math.max(0,Math.min(feed.events.length-1,n));setCursor(bounded);const next=feed.events[bounded];if(next)setSelected(next.agent)}
 if(!route.valid)return <div className="tr-app"><main className="tr-page"><h1>TradeRoom page not found</h1><p>No agent or evidence is shown for this route.</p><Link href="/traderoom" className="tr-outline">Return to the trading floor</Link></main></div>;
 return <div className="tr-app">
 <header className="tr-header"><Link href={replayHref("/traderoom",feed,cursor,dataView)} className="tr-brand"><img src="/images/tradeswarm-logo.jpg" alt="TradeSwarm"/><div><strong>{ownerFloorSelector?"TradeSwarm":"TradeRoom"}</strong><span>{ownerFloorSelector?"By Red, LLC · Floor One":"A RedLantern Studios product"}</span></div></Link><div className="tr-market"><span><Clock size={14}/> Stocks <b>Unavailable</b></span><span><Clock size={14}/> Options <b>Unavailable</b></span><span><Globe2 size={14}/> Crypto <b>Unavailable</b></span></div><div className="tr-header-end"><span className="tr-status"><i/> PAPER PILOT HELD</span><span className="tr-capital">Paper capital: unavailable</span><select aria-label="Data view" value={dataView} onChange={e=>{const value=e.target.value as "demo"|"held"|"stale";setPlaying(false);setMotionNotice(false);setCursor(value==="demo"?V2_INITIAL_CURSOR:0);setDataView(value);if(value==="demo"){setTransportFeed(unavailableFeed);setTransportStatus("connecting");setSelected("oracle")}}}><option value="demo">DEMO REPLAY</option><option value="held">BACKEND UNAVAILABLE</option><option value="stale">STALE FEED EXAMPLE</option></select></div></header>
 <div className="tr-shell"><nav className="tr-nav" aria-label="TradeRoom navigation">{ownerFloorSelector&&<><span className="tr-nav-caption">BY RED, LLC · FLOORS</span><Link href="/traderoom/floor-two" prefetch={false}><Layers3 size={20}/>Floor Two · Beauty by Red</Link></>}<span className="tr-nav-caption">WORKSPACE</span>{NAV.map(([id,name,Icon])=><Link key={id} href={replayHref("/traderoom"+(id==="floor"?"":"/"+id),feed,cursor,dataView)} className={tab===id?"active":""} aria-current={tab===id?"page":undefined}><Icon size={20}/>{name}</Link>)}<div className="tr-nav-end"><Layers3 size={18}/>V2 · fixture</div></nav>
 <main className={"tr-main"+(active?" tr-floor-main":"")}><div className="tr-brief"><div><span className="tr-eyebrow"><i/> {actualDemo?"ILLUSTRATIVE REPLAY":dataView==="stale"?"STALE EXAMPLE · HELD":"FEED NOT CONNECTED"}</span><h2>{actualDemo?"Synthetic event replay.":dataView==="stale"?"Prior events withheld.":"No validated event feed."}</h2><p>{actualDemo?"No live market data; no orders.":"No reached events or money data. No orders are enabled."}</p></div><div className="tr-modes" aria-label="Explanation level">{modes.map(m=><button key={m} onClick={()=>setMode(m)} className={mode===m?"active":""} aria-pressed={mode===m}>{m}</button>)}</div></div>
 {active?<Floor selected={selected} focus={focus} onFocus={setFocus} onSelect={setSelected} event={event} cursor={cursor} playing={playing} showDemoRoster={actualDemo} onPortrait={setPortrait} onReplayStepComplete={completeReplayStep} onFrameState={onFloorFrameState} isReplayCurrent={isReplayCurrent} onReplayExpired={onReplayExpired}/>:route.valid&&["desks","decisions","ledger","receipts"].includes(tab)?<Workspace route={route} feed={feed} cursor={cursor} mode={mode} view={dataView}/>:<Records kind={tab} feed={feed} cursor={cursor} selected={selected} mode={mode} view={dataView}/>}

 </main><Inspector selected={inspected} feed={feed} cursor={cursor} mode={mode} portrait={portrait} view={dataView} exactReceipt={exactReceipt} exactEvent={exactEvent}> {!exactReceipt&&<section className="tr-questions"><span className="tr-eyebrow">ASK IN PLAIN ENGLISH</span><div>{["What is happening?","Is my money at risk?","Why did risk stop it?"].map((q,i)=><button key={q} onClick={()=>setQuestion(i as FounderQuestion)}>{q}<ChevronRight size={14}/></button>)}</div>{answer&&<p role="status">{answer}</p>}</section>}</Inspector></div>
 <footer className="tr-ticker"><div className="tr-ticker-status"><Activity size={17}/><div><span>REPLAY ONLY</span><strong>{actualDemo?"DEMO · server snapshot":dataView==="stale"?"STALE EXAMPLE · HELD":dataView==="demo"&&transportStatus==="connecting"?"DEMO · connecting":"UNAVAILABLE · HELD"}</strong></div></div><div className="tr-ticker-event"><small>{event?.tick||"—"} · {event?.id||"No event"}</small><strong>{event?.title||(dataView==="demo"&&transportStatus==="connecting"?"Loading synthetic server snapshot":transportReason?replayHoldLabel[transportReason]:"No validated snapshot · held")}</strong>{motionNotice&&<small role="status">3D rendering or replay paused · inspect records or reload if unavailable</small>}</div><div className="tr-replay"><button aria-label="Reset replay" onClick={()=>go(0)} disabled={!actualDemo}><RotateCcw size={16}/></button><button aria-label="Previous event" disabled={!actualDemo||cursor===0} onClick={()=>go(cursor-1)}><ArrowLeft size={16}/></button><button aria-label={playing?"Pause replay":"Play replay"} disabled={!actualDemo||(active&&!floorFrameReady)} onClick={()=>{setMotionNotice(false);if(!playing&&cursor===feed.events.length-1)setCursor(0);setPlaying(!playing)}}>{playing?<Pause size={17}/>:<Play size={17}/>}</button><button aria-label="Next event" disabled={!actualDemo||cursor>=feed.events.length-1} onClick={()=>go(cursor+1)}><ArrowRight size={16}/></button><input aria-label="Replay event" type="range" min={0} max={Math.max(0,feed.events.length-1)} value={cursor} disabled={!actualDemo} onChange={e=>go(+e.target.value)}/><span>{actualDemo?cursor+1:0}/{feed.events.length}</span></div><div className="tr-paper-controls" aria-label="Paper execution controls unavailable"><button disabled title="No paper execution service is connected">Pause paper orders</button><button disabled title="No paper execution service is connected">Stop paper orders</button></div></footer>
 </div>
}

