"use client";
import {useEffect,useRef,useState} from "react";
import Link from "next/link";
import Image from "next/image";
import * as T from "three";
import {clampZoom,cameraLerp} from "../camera";
import {assertHealthyRoomFrame} from "../scene-pbr";
import {zones,zoneById,personas,type ZoneId,buildFloorTwoGeometry} from "./geometry";
import logo from "./brand/beauty-by-red-logo.png";
import "./beauty-floor.css";
type Controls={focus:(id:ZoneId|null)=>void;zoom:(delta:number)=>void;orbit:(delta:number)=>void};
export default function BeautyFloor(){
 const canvasRef=useRef<HTMLCanvasElement>(null);
 const controller=useRef<Controls|null>(null);
 const [selected,setSelected]=useState<ZoneId|null>(null);
 const [graphics,setGraphics]=useState<"loading"|"verified"|"unavailable">("loading");
 useEffect(()=>{
  const canvas=canvasRef.current;if(!canvas)return;
  let renderer:T.WebGLRenderer|undefined,disposeGeometry:(()=>void)|undefined,resize:ResizeObserver|undefined,frame=0,closed=false,failed=false;
  let pointer:(event:PointerEvent)=>void=()=>{};
  const fail=()=>{if(closed)return;closed=true;cancelAnimationFrame(frame);controller.current=null;setGraphics("unavailable");};
  const onLost=(event:Event)=>{event.preventDefault();fail()};
  try{
   renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,preserveDrawingBuffer:true});
   const r=renderer;
   r.debug.checkShaderErrors=true;r.debug.onShaderError=()=>{failed=true};
   r.setClearColor(0x000000,0);r.outputColorSpace=T.SRGBColorSpace;
   r.toneMapping=T.ACESFilmicToneMapping;r.toneMappingExposure=1.08;r.shadowMap.enabled=true;r.shadowMap.type=T.PCFShadowMap;r.shadowMap.autoUpdate=false;r.shadowMap.needsUpdate=true;
   r.setPixelRatio(Math.min(window.devicePixelRatio||1,1.5));
   const world=new T.Scene();world.add(new T.HemisphereLight(0xfff4e4,0x4b3a32,1.9));
   const light=new T.DirectionalLight(0xffedcf,2.1);light.position.set(-4,13,8);light.castShadow=true;light.shadow.mapSize.set(canvas.clientWidth<700?1024:1536,canvas.clientWidth<700?1024:1536);light.shadow.camera.left=-11;light.shadow.camera.right=11;light.shadow.camera.top=9;light.shadow.camera.bottom=-9;light.shadow.camera.far=45;light.shadow.bias=-.00035;light.shadow.normalBias=.018;world.add(light);world.add(light.target);
   const fill=new T.DirectionalLight(0xe3e8ef,.75);fill.position.set(7,9,-5);world.add(fill);
   for(const [x,y,z] of [[-5.1,2.4,-2.7],[0,2.6,-4.4],[5.1,2.4,-2.7],[-5,2.0,3],[5,2.0,3],[0,1.8,.2]]){const practical=new T.PointLight(0xffb653,8,5,2);practical.position.set(x,y,z);world.add(practical)}
   const geometry=buildFloorTwoGeometry();disposeGeometry=geometry.dispose;world.add(geometry.root);
   const camera=new T.OrthographicCamera(-10,10,7,-7,.1,100);
   let zoom=1,angle=.055,focus=new T.Vector3(),target=focus.clone(),targetZoom=1,targetAngle=angle;
   const reduced=window.matchMedia("(prefers-reduced-motion: reduce)").matches;
   function render(){
    if(closed)return;
    const aspect=canvas!.clientWidth/Math.max(1,canvas!.clientHeight);
    if(!Number.isFinite(aspect)||canvas!.clientWidth<2||canvas!.clientHeight<2)return;
    const extent=Math.max(6.45,9.3/aspect);
    camera.left=-extent*aspect;camera.right=extent*aspect;camera.top=extent;camera.bottom=-extent;
    camera.zoom=zoom;camera.updateProjectionMatrix();
    camera.position.set(focus.x+Math.sin(angle)*27,18.5,focus.z+Math.cos(angle)*27);
    camera.lookAt(focus.x,.9,focus.z);
    try{r.render(world,camera);assertHealthyRoomFrame(r.getContext(),failed,r.info.render.calls,true);setGraphics("verified")}catch{fail()}
   }
   function animate(){
    const init=focus.clone(),startZoom=zoom,startAngle=angle,start=performance.now();cancelAnimationFrame(frame);
    const tick=(now:number)=>{
     if(closed)return;const t=reduced?1:Math.min(1,(now-start)/380);
     focus.set(cameraLerp(init.x,target.x,t),0,cameraLerp(init.z,target.z,t));
     zoom=cameraLerp(startZoom,targetZoom,t);angle=cameraLerp(startAngle,targetAngle,t);
     render();if(t<1&&!closed)frame=requestAnimationFrame(tick);
    };
    frame=requestAnimationFrame(tick);
   }
   const change=(id:ZoneId|null)=>{const zone=id?zoneById(id):null;target.set(zone?zone.x*.65:0,0,zone?zone.z*.65:0);targetZoom=zone?1.45:1;if(!zone)targetAngle=.055;animate()};
   controller.current={focus:change,zoom:delta=>{targetZoom=clampZoom(targetZoom+delta);animate()},orbit:delta=>{targetAngle+=delta;animate()}};
   const ray=new T.Raycaster();
   pointer=(event:PointerEvent)=>{
    const bounds=canvas.getBoundingClientRect();if(!bounds.width||!bounds.height)return;
    ray.setFromCamera(new T.Vector2((event.clientX-bounds.left)/bounds.width*2-1,-(event.clientY-bounds.top)/bounds.height*2+1),camera);
    for(const hit of ray.intersectObjects([...geometry.hitGroups.values()],true)){
     let n:T.Object3D|null=hit.object;
     while(n&&!n.userData.zone)n=n.parent;
     const id=n?.userData.zone as ZoneId|undefined;
     if(id&&geometry.hitGroups.has(id)){setSelected(id);change(id);break;}
    }
   };
   canvas.addEventListener("pointerup",pointer);canvas.addEventListener("webglcontextlost",onLost);
   const size=()=>{if(closed)return;r.setSize(Math.max(1,canvas.clientWidth),Math.max(1,canvas.clientHeight),false);render()};
   resize=new ResizeObserver(size);resize.observe(canvas);size();
  }catch{fail()}
  return ()=>{closed=true;controller.current=null;cancelAnimationFrame(frame);resize?.disconnect();canvas.removeEventListener("pointerup",pointer);canvas.removeEventListener("webglcontextlost",onLost);disposeGeometry?.();renderer?.dispose()};
 },[]);
 const choose=(id:ZoneId|null)=>{setSelected(id);controller.current?.focus(id)};
 const zone=selected?zoneById(selected):null;
 return <main className="bbr-floor">
  <header className="bbr-top"><div className="bbr-brand"><div className="bbr-logo"><Image src={logo} alt="Beauty by Red" unoptimized priority/></div><div><span>BY RED, LLC</span><strong>Beauty by Red</strong><small>Floor Two · Virtual HQ</small></div></div><div className="bbr-topstate"><span className="bbr-chip">PRIVATE · HELD</span><span>WORKSPACE<strong>Draft only</strong></span><span>STORE CONNECTIONS<strong>Not verified</strong></span><span>PUBLIC ACTIONS<strong>Owner approval</strong></span></div></header>
  <div className="bbr-shell"><nav className="bbr-nav" aria-label="Building floors and workspace">
   <span className="bbr-kicker">BY RED, LLC · FLOORS</span>
   <Link href="/traderoom?view=held" prefetch={false}>01 · TradeSwarm</Link>
   <button className="bbr-current" onClick={()=>choose(null)} aria-current="page">02 · Beauty by Red</button>
   <span className="bbr-kicker">WORKSPACE ZONES</span>
   {zones.map(z=><button type="button" key={z.id} aria-pressed={selected===z.id} onClick={()=>choose(z.id)}>{z.name}</button>)}
  </nav>
  <section className="bbr-main"><div className="bbr-heading"><div><span className="bbr-kicker">BEAUTY BY RED · PRIVATE CONCEPT</span><h1>Floor Two</h1><p>Five workspaces · Private design floor · Operations held</p></div><button className="bbr-reset" onClick={()=>choose(null)}>Reset view</button></div>
   <div className="bbr-stage"><canvas ref={canvasRef} aria-hidden="true" className={graphics==="unavailable"?"bbr-hidden":""}/>
    {graphics!=="verified"&&<div className="bbr-graphics" role="status">{graphics==="loading"?"Preparing 3D view…":"3D rendering unavailable. Workspace controls remain available."}</div>}
    <div className="bbr-scene-label">STATIC DESIGN AVATARS · NO LIVE EVENTS</div>
    <div className="bbr-controls" aria-label="Camera controls"><button disabled={graphics!=="verified"} aria-label="Orbit left" onClick={()=>controller.current?.orbit(-.28)}>↶</button><button disabled={graphics!=="verified"} aria-label="Orbit right" onClick={()=>controller.current?.orbit(.28)}>↷</button><button disabled={graphics!=="verified"} aria-label="Zoom out" onClick={()=>controller.current?.zoom(-.15)}>−</button><button disabled={graphics!=="verified"} aria-label="Zoom in" onClick={()=>controller.current?.zoom(.15)}>+</button></div>
   </div>
   <div className="bbr-zone-grid" aria-label="Choose a workspace">{zones.map((z,i)=><button type="button" key={z.id} aria-pressed={selected===z.id} onClick={()=>choose(z.id)}><span>0{i+1}</span>{z.name}<small>Held · concept only</small></button>)}</div>
  </section>
  <aside className="bbr-aside"><span className="bbr-kicker">ROBBY PA / AI OPS</span><h2>{zone?zone.name:"Homira’s operations floor"}</h2><p>{zone?zone.description:"Select a workspace to inspect its intended capabilities."}</p>{zone&&<p className="bbr-persona">Design persona: {personas.find(p=>p.zone===zone.id)?.name} · Held</p>}<hr/><h3>Current activity</h3><p className="bbr-state">Unavailable</p><p>No verified event feed or team assignments. Visible avatars are static design studies, not active agents.</p><hr/><h3>Design roster · all held</h3><ul className="bbr-roles">{personas.map(p=><li key={p.name}><span className="bbr-role-label">{p.name}<small>{p.purpose}</small></span><span>Held</span></li>)}</ul><p>Robby PA · shared coordination hub, not connected.</p><hr/><h3>Public output</h3><p className="bbr-state">Owner approval required</p><p>No publishing, fulfillment, customer records, or payments available.</p></aside></div>
  <footer className="bbr-footer"><span>PRIVATE OPERATIONS · PUBLIC OUTPUT LOCKED</span><span>Real actions: disabled · Activity: held</span></footer>
 </main>;
}
