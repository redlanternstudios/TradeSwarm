import * as T from "three";
import {RoundedBoxGeometry} from "three/addons/geometries/RoundedBoxGeometry.js";
import {mergeGeometries} from "three/addons/utils/BufferGeometryUtils.js";
import {agents,deskNames,positionFor,poseFor,type AgentId,type Desk,type FloorEvent,type RenderAgent} from "./model";
import type {Marker} from "./scene-basic";
import {landPolygons} from "./world-map";
import {cameraLerp,clampZoom} from "./camera";
import type {RoomModels} from "./assets";
import architectureLayout from "./assets/architecture-layout.json";
type V=[number,number,number]; type Point=[number,number];
type RenderArgs={angle?:number;focus?:Desk;selected:string;event?:FloorEvent;progress?:number;reduceMotion?:boolean;showDemoRoster?:boolean;zoomScale?:number;cameraProgress?:number};
const P={stone:0x92918b,stoneLight:0x92958d,stoneDark:0x4b5150,forest:0x103b2c,forestDeep:0x10251d,green:0x285440,wood:0xa7a293,gold:0xb98b40,light:0xffcf78,cream:0xede5d4,black:0x141c1b,visor:0x071711,screen:0x0f211d};
const roomAnchors:Record<Desk,V>={intelligence:[0,3.43,-5.75],equities:[-4.98,2.55,-3.67],options:[0,2.6,-3.55],crypto:[4.98,2.55,-3.67],swarm:[0,1.77,-.56],risk:[6.65,2.6,-.85],execution:[6.3,2.5,1.85],lab:[-4.31,2.25,4.35],reconciliation:[4.29,2.25,4.4]};
const roomFocus:Record<Desk,V>={intelligence:[0,1.0,-5.1],equities:[-4.8,.8,-2.5],options:[0,.8,-2.4],crypto:[4.3,.8,-2.2],swarm:[0,.65,1.55],risk:[6.15,.7,.0],execution:[6.2,.7,2.65],lab:[-4.4,.7,5.75],reconciliation:[4.15,.7,5.8]};
const mat=(color:number,roughness=.62,metalness=0)=>new T.MeshStandardMaterial({color,roughness,metalness});
function seeded(i:number){const x=Math.sin(i*127.1+19.3)*43758.5453;return x-Math.floor(x)}
function canvasTexture(width:number,height:number,draw:(ctx:CanvasRenderingContext2D)=>void){const c=document.createElement("canvas");c.width=width;c.height=height;const ctx=c.getContext("2d")!;draw(ctx);const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;return tex}
function materialTexture(base:string,grain:number){return canvasTexture(256,256,c=>{c.fillStyle=base;c.fillRect(0,0,256,256);for(let i=0;i<2200;i++){const x=seeded(i)*256,y=seeded(i+2200)*256;const opacity=seeded(i+5000)*grain;c.fillStyle=i%2?"rgba(255,255,255,"+opacity+")":"rgba(0,0,0,"+opacity+")";c.fillRect(x,y,1+seeded(i+7000)*3,1+seeded(i+9000)*2)}})}
function stoneTexture(){return canvasTexture(384,384,c=>{c.fillStyle="#888984";c.fillRect(0,0,384,384);for(let i=0;i<6200;i++){const x=seeded(i)*384,y=seeded(i+6200)*384,v=seeded(i+12000);c.fillStyle=v>.55?"rgba(245,245,230,.10)":"rgba(42,46,44,.065)";c.fillRect(x,y,1+seeded(i+17000)*4,1+seeded(i+23000)*3)}for(let i=0;i<12;i++){const y=seeded(i+31)*384;c.strokeStyle=i%2?"rgba(86,94,91,.10)":"rgba(227,230,219,.13)";c.lineWidth=.65+seeded(i+88)*1.6;c.beginPath();c.moveTo(-12,y);for(let j=0;j<8;j++)c.lineTo(j*58,y+(seeded(i*13+j)-.5)*25);c.stroke()}})}
function surfaceBump(){const t=materialTexture("#818181",.24);t.colorSpace=T.NoColorSpace;return t}
function tiledTexture(){const t=canvasTexture(256,256,c=>{c.fillStyle="#777a72";c.fillRect(0,0,256,256);for(let a=0;a<4;a++)for(let b=0;b<4;b++){const n=Math.round(68+seeded(a*4+b)*17);c.fillStyle="rgb("+n+","+(n-1)+","+(n-6)+")";c.fillRect(a*64+1,b*64+1,62,62);c.fillStyle="rgba(255,255,255,.065)";c.fillRect(a*64+2,b*64+2,60,1)}for(let i=0;i<900;i++){c.fillStyle="rgba(255,255,255,.05)";c.fillRect(seeded(i)*256,seeded(i+111)*256,2,1)}});t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(4,3.5);return t}
function labelTexture(text:string,sub:string|undefined,aspect:number){const width=1024,height=Math.max(76,Math.round(width/aspect));return canvasTexture(width,height,c=>{c.fillStyle="#10271d";c.fillRect(0,0,width,height);c.fillStyle="#CBA96E";c.fillRect(0,height-3,width,2);c.fillStyle="#f9df9e";c.textAlign="center";c.textBaseline="middle";let font=Math.floor(height*(sub?.52:.64));c.font="700 "+font+"px Orbitron, Arial, sans-serif";while(c.measureText(text).width>width*.94&&font>16){font--;c.font="700 "+font+"px Orbitron, Arial, sans-serif"}c.fillText(text,width/2,height*(sub?.35:.49));if(sub){c.font="600 "+Math.floor(height*.25)+"px Inter,Arial,sans-serif";c.fillStyle="#e7ddc5";c.fillText(sub,width/2,height*.76,width*.91)}})}
function screenTexture(kind:"world"|"data"|"risk"|"ledger"|"lab"|"source"|"terminal"){return canvasTexture(1024,512,c=>{
 c.fillStyle="#081913";c.fillRect(0,0,1024,512);c.strokeStyle="#24493b";c.lineWidth=1;for(let i=0;i<1024;i+=48){c.beginPath();c.moveTo(i,0);c.lineTo(i,512);c.stroke()}for(let i=0;i<512;i+=42){c.beginPath();c.moveTo(0,i);c.lineTo(1024,i);c.stroke()}
 c.fillStyle="#75ab85";c.font="600 27px Arial";c.fillText("DEMO VIEW · NO VERIFIED DATA",28,40);
 if(kind==="terminal"){
  c.fillStyle="#0a1d25";c.fillRect(0,0,1024,512);c.fillStyle="#b2d2d1";c.font="600 31px Arial";c.fillText("DEMO WORKSTATION",25,45);c.fillStyle="#CBA96E";c.font="500 24px Arial";c.fillText("NO VERIFIED SOURCE",25,81);
  c.strokeStyle="#254953";for(let x=25;x<770;x+=82){c.beginPath();c.moveTo(x,104);c.lineTo(x,480);c.stroke()}for(let y=104;y<481;y+=54){c.beginPath();c.moveTo(25,y);c.lineTo(770,y);c.stroke()}
  for(let i=0;i<6;i++){c.fillStyle=i%2?"#31585a":"#294147";c.fillRect(43,128+i*54,130+(i%3)*48,12);c.fillStyle="#819fa0";c.fillRect(244,128+i*54,255,7);c.fillStyle="#CBA96E";c.fillRect(677,128+i*54,65,8)}
  c.fillStyle="#102e30";c.fillRect(789,104,213,376);c.fillStyle="#b2d2d1";c.font="500 27px Arial";c.fillText("CHECKS",806,147);for(let i=0;i<5;i++){c.fillStyle="#CBA96E";c.fillText("WAIT",806,205+i*47)}return;
 }
 if(kind==="world"){
  const grad=c.createLinearGradient(0,65,0,440);grad.addColorStop(0,"#6a9e7c");grad.addColorStop(1,"#32654b");c.fillStyle=grad;
  for(const poly of landPolygons){c.beginPath();poly.forEach(([lon,lat],i)=>{const x=78+(lon+180)*2.42,y=64+(84-lat)*2.39;i?c.lineTo(x,y):c.moveTo(x,y)});c.closePath();c.fill()}
  c.strokeStyle="#527e69";c.lineWidth=1.3;for(const y of [135,215,295,375]){c.beginPath();c.moveTo(70,y);c.lineTo(955,y);c.stroke()}
  c.fillStyle="#a8b0bb";c.font="500 24px Arial";c.fillText("GLOBAL CONTEXT · illustrative map",28,482);
 }else{
 const titles={data:"RESEARCH REVIEW",risk:"INDEPENDENT RISK",ledger:"RECONCILIATION",lab:"STRATEGY RESEARCH",source:"SOURCE CHECKS"};c.fillStyle="#E8E8E8";c.font="700 37px Arial";c.fillText(titles[kind],30,108);
 const lines=kind==="risk"?["Exposure","Limits","Concentration","Liquidity"]:kind==="ledger"?["Paper ledger","Positions","Receipts","Reconciliation"]:kind==="lab"?["Research queue","Evidence","Evaluation","No promotion"]:kind==="source"?["Origin","Coverage","Freshness","Version"]:["Sources","Evidence","Candidate","Decision"];
 for(let i=0;i<4;i++){c.fillStyle="#153b2e";c.fillRect(25,145+i*77,974,62);c.fillStyle="#e8e8e8";c.font="500 29px Arial";c.fillText(lines[i],48,185+i*77);c.fillStyle="#CBA96E";c.textAlign="right";c.fillText("WAIT",970,185+i*77);c.textAlign="left"}
 }
 })}
// Projection labels and draw counts are not proof of a visible framebuffer.
export function assertHealthyRoomFrame(gl:WebGLRenderingContext|WebGL2RenderingContext,shaderFailed:boolean,drawCalls:number|null,samplePixels:boolean){
 if(shaderFailed)throw Error("TradeRoom 3D shader unavailable");
 if(gl.isContextLost())throw Error("TradeRoom 3D context unavailable");
 if(drawCalls!==null&&(!Number.isFinite(drawCalls)||drawCalls<1))throw Error("TradeRoom 3D frame unavailable");
 if(!samplePixels)return;
 const w=gl.drawingBufferWidth,h=gl.drawingBufferHeight;
 if(w<2||h<2)throw Error("TradeRoom 3D frame unavailable");
 const pixel=new Uint8Array(4);let visible=false;
 for(const y of [.2,.4,.6,.8])for(const x of [.2,.4,.6,.8]){
  pixel.fill(0);gl.readPixels(Math.min(w-1,Math.floor(w*x)),Math.min(h-1,Math.floor(h*y)),1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);
  if(pixel[3]>0&&Math.max(pixel[0],pixel[1],pixel[2])>4)visible=true;
 }
 if(!visible||gl.isContextLost())throw Error("TradeRoom 3D frame unavailable");
}
export function createPbrScene(canvas:HTMLCanvasElement,models?:RoomModels,roster:readonly RenderAgent[]=agents){
 const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,preserveDrawingBuffer:true,powerPreference:"high-performance"});
 // r188 reports shader link failures without throwing. Latch any failure before
 // the portrait and floor draws; never let projected DOM labels imply success.
 let shaderFailed=false,verifiedFrame=false;
 renderer.debug.checkShaderErrors=true;
 renderer.debug.onShaderError=()=>{if(!shaderFailed){canvas.dataset.renderFailure="shader-link";console.error("TradeRoom 3D shader program could not link")}shaderFailed=true};
 const gl=renderer.getContext();
 renderer.setPixelRatio(Math.min(canvas.clientWidth<650?1:1.25,window.devicePixelRatio||1));renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;renderer.shadowMap.autoUpdate=false;renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.03;
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(33,1,.1,110),root=new T.Group();scene.add(root);const shell=models?.architecture;canvas.dataset.authoredAssets=shell?"robot-workstation-library-architecture":models?"robot-workstation-library":"procedural-fallback";if(shell)root.add(shell.clone(true));
 const geom=new Map<string,T.BufferGeometry>(),materials=new Set<T.Material>(),textures=new Set<T.Texture>();
 const keep=<M extends T.Material>(m:M)=>{materials.add(m);return m};const tex=(t:T.Texture)=>{textures.add(t);return t};
 if(models)for(const model of Object.values(models))model?.traverse(o=>{if(o instanceof T.Mesh){for(const m of Array.isArray(o.material)?o.material:[o.material]){materials.add(m);for(const v of Object.values(m))if(v instanceof T.Texture)textures.add(v)}}});
 const stone=keep(new T.MeshStandardMaterial({color:0xadb3b5,map:tex(stoneTexture()),bumpMap:tex(surfaceBump()),bumpScale:.023,roughness:.75}));
 const stoneDark=keep(mat(P.stoneDark,.82)),cap=keep(mat(P.stoneLight,.57)),forest=keep(new T.MeshStandardMaterial({color:0xc1d5b9,map:tex(materialTexture("#16412f",.11)),roughness:.64}));
 const dark=keep(mat(P.forestDeep,.74)),wood=keep(new T.MeshStandardMaterial({color:0xc3c5bd,map:tex(materialTexture("#717571",.14)),bumpMap:tex(surfaceBump()),bumpScale:.008,roughness:.62})),black=keep(mat(P.black,.45)),gold=keep(mat(P.gold,.34,.6));
 const lamp=keep(new T.MeshStandardMaterial({color:0xffc878,emissive:0xffb745,emissiveIntensity:1.75,roughness:.4}));
 const glow=keep(new T.MeshBasicMaterial({color:0xe8a748,transparent:true,opacity:.23,depthWrite:false}));
 const contactMap=tex(canvasTexture(128,128,c=>{const g=c.createRadialGradient(64,64,4,64,64,64);g.addColorStop(0,"rgba(0,0,0,.48)");g.addColorStop(.48,"rgba(0,0,0,.27)");g.addColorStop(1,"rgba(0,0,0,0)");c.fillStyle=g;c.fillRect(0,0,128,128)}));
 const contactMat=keep(new T.MeshBasicMaterial({map:contactMap,transparent:true,depthWrite:false,opacity:.80}));const keyboardMat=keep(new T.MeshStandardMaterial({map:tex(canvasTexture(256,96,c=>{c.fillStyle="#13191a";c.fillRect(0,0,256,96);for(let row=0;row<4;row++)for(let col=0;col<12;col++){const x=7+col*20,y=5+row*21;c.fillStyle="#343c3d";c.fillRect(x,y,17,17);c.fillStyle="#5d6866";c.fillRect(x+2,y+2,13,2)}c.fillStyle="#485252";c.fillRect(62,87,132,5)})),roughness:.67}));
 const tile=keep(new T.MeshStandardMaterial({map:tex(tiledTexture()),roughness:.66}));
 if(shell){const grain=tex(surfaceBump());grain.wrapS=grain.wrapT=T.RepeatWrapping;for(const m of materials)if(m instanceof T.MeshStandardMaterial&&/ashlar|stone cap|floor stone|structural stone|stone grout/i.test(m.name)){m.bumpMap=grain;m.bumpScale=.018;m.needsUpdate=true}}
 const carpet=keep(new T.MeshStandardMaterial({color:0xd8e0c8,map:tex(materialTexture("#1c4a37",.15)),roughness:1}));
 const glass=keep(new T.MeshPhysicalMaterial({color:0x88b99c,transparent:true,opacity:.14,roughness:.11,metalness:.12,depthWrite:false}));
 const cream=keep(mat(P.cream,.34,.12)),robotGold=keep(mat(0xbd944d,.29,.53)),visor=keep(mat(0x061411,.12,.42)),joint=keep(mat(0x252a28,.55,.22)),eye=keep(new T.MeshStandardMaterial({color:0xaafbd1,emissive:0x49efaa,emissiveIntensity:2.4,roughness:.2}));
 const bookMats=[0x647b65,0xa48b55,0x7a493e,0x353e37,0xc6b995].map(v=>keep(mat(v,.8)));
 const leafMats=[0x365b31,0x4c7136,0x294829,0x61793e].map(v=>keep(new T.MeshStandardMaterial({color:v,roughness:.82,side:T.DoubleSide})));const potMat=keep(mat(0x77796f,.74));
 const mesh=(parent:T.Object3D,g:T.BufferGeometry,m:T.Material,x:number,y:number,z:number,shadow=true)=>{const item=new T.Mesh(g,m);item.position.set(x,y,z);item.castShadow=shadow;item.receiveShadow=true;parent.add(item);return item};
 // Batch static surfaces by shared PBR material, preserving real shadow and local articulation.
 function batch(parent:T.Object3D,recursive:boolean){
  parent.updateWorldMatrix(true,true);const groups=new Map<string,T.Mesh[]>(),inverse=parent.matrixWorld.clone().invert();
  const collect=(obj:T.Object3D)=>{if(!(obj instanceof T.Mesh)||Array.isArray(obj.material)||obj.material.transparent)return;const attrs=Object.keys(obj.geometry.attributes).sort().join(",");const key=obj.material.uuid+":"+obj.castShadow+":"+obj.receiveShadow+":"+attrs;const list=groups.get(key)||[];list.push(obj);groups.set(key,list)};
  if(recursive)parent.traverse(collect);else parent.children.slice().forEach(collect);
  groups.forEach(items=>{if(items.length<2)return;const copies=items.map(obj=>{let g=obj.geometry.clone();if(g.index){const converted=g.toNonIndexed();g.dispose();g=converted}g.applyMatrix4(new T.Matrix4().multiplyMatrices(inverse,obj.matrixWorld));return g});const merged=mergeGeometries(copies,false);copies.forEach(g=>g.dispose());if(!merged)return;const first=items[0];const combined=new T.Mesh(merged,first.material);combined.castShadow=first.castShadow;combined.receiveShadow=first.receiveShadow;parent.add(combined);items.forEach(o=>o.removeFromParent())});
 }
 function cached(key:string,create:()=>T.BufferGeometry){let g=geom.get(key);if(!g){g=create();geom.set(key,g)}return g}
 function box(parent:T.Object3D,m:T.Material,x:number,y:number,z:number,w:number,h:number,d:number,bevel=.035,shadow=true){
 const g=cached("b:"+[w,h,d,bevel].join(","),()=>bevel?new RoundedBoxGeometry(w,h,d,2,Math.min(bevel,w/3,h/3,d/3)):new T.BoxGeometry(w,h,d));return mesh(parent,g,m,x,y,z,shadow)}
 function cyl(parent:T.Object3D,m:T.Material,x:number,y:number,z:number,r:number,h:number,r2=r,shadow=true){return mesh(parent,cached("c:"+[r,h,r2].join(","),()=>new T.CylinderGeometry(r,r2,h,48,1)),m,x,y,z,shadow)}
 function ell(parent:T.Object3D,m:T.Material,x:number,y:number,z:number,w:number,h:number,d:number){const v=mesh(parent,cached("s",()=>new T.SphereGeometry(.5,24,16)),m,x,y,z);v.scale.set(w,h,d);return v}
 function shape(points:Point[],y:number,m:T.Material,parent:T.Object3D=root){const s=new T.Shape();points.forEach(([x,z],i)=>i?s.lineTo(x,-z):s.moveTo(x,-z));s.closePath();const geometry=new T.ShapeGeometry(s);geom.set("shape:"+geom.size,geometry);const v=mesh(parent,geometry,m,0,y,0,false);v.rotation.x=-Math.PI/2;return v}
 function segment(a:Point,b:Point,m:T.Material,y:number,w:number,h:number,parent:T.Object3D=root,bevel=.015){const dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz);const v=box(parent,m,(a[0]+b[0])/2,y,(a[1]+b[1])/2,l,h,w,bevel,false);v.rotation.y=-Math.atan2(dz,dx);return v}
 function contact(parent:T.Object3D,x:number,z:number,w:number,d:number){const m=mesh(parent,cached("contact:"+w+":"+d,()=>new T.PlaneGeometry(w,d)),contactMat,x,.064,z,false);m.rotation.x=-Math.PI/2;m.receiveShadow=false}
 function pathway(points:Point[]){shape(points,.061,carpet);for(let i=0;i<points.length;i++){const a=points[i],b=points[(i+1)%points.length];segment(a,b,gold,.074,.11,.04);segment(a,b,lamp,.102,.052,.021);segment(a,b,glow,.112,.23,.005)}}
 const signAnchors:Record<string,T.Object3D>={};let panelIndex=0;
 function panel(name:string,a:Point,b:Point,h=2.5,sub?:string,side=false){
  const expected=architectureLayout.panels[panelIndex++];if(!expected||expected.name!==name||expected.side!==side||Math.abs(expected.height-h)>1e-5||[...a,...b].some((v,i)=>Math.abs(v-[...expected.a,...expected.b][i])>1e-5))throw Error("Authored shell layout mismatch at panel "+panelIndex);
  const [ax,az]=a,[bx,bz]=b,l=Math.hypot(bx-ax,bz-az);const group=new T.Group();group.position.set((ax+bx)/2,0,(az+bz)/2);group.rotation.y=-Math.atan2(bz-az,bx-ax);root.add(group);
  if(!shell){box(group,stoneDark,0,h/2,0,l,h,.25,.05);box(group,forest,0,h*.53,.14,l-.24,h*.82,.09,.025);
  box(group,stone,0,h+.04,0,l+.15,.16,.38,.045);box(group,dark,0,.15,.18,l,.3,.11,.03);box(group,gold,0,.31,.24,l-.25,.016,.024,.005);box(group,gold,0,h-.10,.25,l-.13,.052,.04,.012);box(group,lamp,0,h-.20,.257,l-.35,.032,.035,.008);
  for(const v of [-.5,.5]){for(const yy of [h*.19,h*.38,h*.59]){box(group,stoneDark,v*l*.48,yy,.196,Math.max(.06,l*.46),.013,.026,.003,false)}}
  for(const x of [-l/2+.08,l/2-.08]){box(group,stone,x,h/2,.11,.18,h,.36,.025);for(const yy of [h*.26,h*.52,h*.76])box(group,stoneDark,x,yy,.302,.18,.022,.027,.005,false);box(group,lamp,x+(x<0?.11:-.11),h*.53,.31,.041,h*.45,.035,.008)}
  }if(!side){if(!shell){box(group,dark,0,h-.43,.215,l-.42,.55,.1,.04);box(group,forest,0,h-.77,.26,l-.55,.065,.02,.007,false);box(group,gold,0,h-.76,.285,l-.84,.017,.017,.004,false)}const t=tex(labelTexture(name,sub,(l-.51)/.47));const m=keep(new T.MeshBasicMaterial({map:t}));const p=mesh(group,new T.PlaneGeometry(l-.51,.47),m,0,h-.43,.28,false);geom.set("label:"+geom.size,p.geometry);signAnchors[name]=p}
  return group;
 }
 const screenMats=new Map<string,T.Material>();
 function getScreen(kind:"world"|"data"|"risk"|"ledger"|"lab"|"source"|"terminal"){if(!screenMats.has(kind))screenMats.set(kind,keep(new T.MeshBasicMaterial({map:tex(screenTexture(kind))})));return screenMats.get(kind)!}
 function display(parent:T.Object3D,x:number,y:number,z:number,w:number,h:number,kind:"world"|"data"|"risk"|"ledger"|"lab"|"source"|"terminal"="data"){
 box(parent,w<.76?black:gold,x,y,z,w+.07,h+.07,.06,.018);box(parent,black,x,y,z+.04,w,h,.045,.01);const g=cached("screen:"+[w,h].join(","),()=>new T.PlaneGeometry(w-.06,h-.06));mesh(parent,g,getScreen(kind),x,y,z+.068,false)}
 function plant(x:number,z:number,scale=1){const g=new T.Group();g.position.set(x,0,z);g.scale.setScalar(scale);root.add(g);contact(g,0,0,.73,.68);cyl(g,potMat,0,.215,0,.27,.41,.22);cyl(g,stoneDark,0,.43,0,.28,.035);cyl(g,wood,0,.44,0,.24,.014);
 const leafG=cached("pointed-leaf",()=>{const s=new T.Shape();s.moveTo(0,0);s.bezierCurveTo(-.18,.13,-.18,.37,0,.59);s.bezierCurveTo(.18,.37,.18,.13,0,0);const gg=new T.ShapeGeometry(s,7);const pos=gg.attributes.position;for(let i=0;i<pos.count;i++)pos.setZ(i,Math.sin(pos.getY(i)*Math.PI/.59)*.065);gg.computeVertexNormals();return gg});
 for(let i=0;i<12;i++){const a=i*2.399,rad=.06+seeded(i)*.10,yy=.55+seeded(i+8)*.36;const stem=cyl(g,wood,Math.cos(a)*rad,.62,Math.sin(a)*rad,.014,.49);stem.rotation.z=(i%2?.17:-.17);for(let j=0;j<2;j++){const v=mesh(g,leafG,leafMats[(i+j)%4],Math.cos(a)*rad,yy+j*.16,Math.sin(a)*rad);v.rotation.set(.75+seeded(i+42)*.50,a+j*.42,(i%2?1:-1)*.40);v.scale.set(.83,.75+seeded(i+j)*.25,.83)}}
 }
 function bookshelf(x:number,z:number,rotation=0,w=.7){const g=new T.Group();g.position.set(x,0,z);g.rotation.y=rotation;root.add(g);if(models){const asset=models.library.clone(true);asset.scale.x=w/.72;g.add(asset);return}box(g,stoneDark,0,.78,0,w,1.55,.27,.03);box(g,wood,0,.78,.11,w-.07,1.5,.08,.01);for(let r=0;r<4;r++){box(g,stone,0,.16+r*.38,.26,w,.05,.34,.015);box(g,lamp,0,.19+r*.38,.34,w-.09,.018,.025,.005,false);for(let i=0;i<6;i++){const h=.15+seeded(i+r*6)*.16,book=bookMats[(i+r)%5];box(g,book,-w/2+.065+i*(w-.11)/6,.19+r*.38+h/2,.29,.071,h,.165,.007)}}}
 function chair(parent:T.Object3D,x:number,z:number,rotation=0,elevation=0){const g=new T.Group();g.position.set(x,elevation,z);g.rotation.y=rotation;parent.add(g);contact(g,0,0,.75,.68);cyl(g,black,0,.16,0,.26,.08);cyl(g,gold,0,.28,0,.045,.28);for(let i=0;i<5;i++){const a=i*Math.PI*2/5;const b=box(g,black,Math.cos(a)*.15,.10,Math.sin(a)*.15,.27,.05,.06,.014);b.rotation.y=-a;cyl(g,joint,Math.cos(a)*.28,.055,Math.sin(a)*.28,.04,.085)}
 box(g,black,0,.43,0,.48,.15,.47,.07);box(g,black,0,.70,.21,.49,.48,.13,.07);box(g,stoneDark,0,.73,.28,.39,.37,.035,.025);box(g,black,0,.73,.302,.32,.31,.025,.02);for(const x of [-.25,.25]){box(g,black,x,.55,.03,.06,.07,.31,.02);box(g,black,x,.46,.03,.05,.19,.05,.015)}return g}
 function desk(x:number,z:number,yaw=0,w=1.62,kind:"data"|"risk"|"ledger"|"lab"="data",elevation=0){const g=new T.Group();g.position.set(x,elevation,z);g.rotation.y=yaw;root.add(g);contact(g,0,0,w+.35,1.20);
 // Sculpted, beveled workstation with metal edges, dual monitor arms and drawer seams.
 if(models){const asset=models.workstation.clone(true);asset.scale.x=(w+.12)/1.40;g.add(asset)}else{box(g,stoneDark,0,.39,-.06,w,.73,.64,.08);box(g,stone,0,.39,.245,w-.08,.62,.06,.04);for(const xx of [-w*.34,w*.34]){box(g,dark,xx,.40,.28,w*.25,.54,.045,.025);box(g,gold,xx,.62,.31,w*.16,.018,.02,.005)}
 box(g,wood,0,.81,0,w+.18,.12,.86,.09);box(g,gold,0,.75,.39,w-.02,.045,.055,.014)}box(g,black,0,.885,.22,.47,.025,.18,.02);const keys=mesh(g,cached("keyboard-plane",()=>new T.PlaneGeometry(.44,.16)),keyboardMat,0,.901,.22,false);keys.rotation.x=-Math.PI/2;ell(g,black,.34,.89,.23,.09,.048,.15);box(g,stone,.38,.885,-.02,.16,.035,.12,.012);
 for(const xx of [-w*.25,w*.25]){box(g,black,xx,.96,-.22,.055,.21,.055,.012);box(g,black,xx,.875,-.20,.16,.04,.105,.012);display(g,xx,1.17,-.23,.60,.36,"terminal")}
 box(g,stoneDark,w*.38,.89,.24,.1,.035,.15,.02);return g}
 // Warm tiled platform and layered brass cutaway edge, deliberately subordinate to the room.
 if(!shell){box(root,stoneDark,0,-.23,.48,15.4,.43,13.80,.09);box(root,gold,0,-.06,.48,15.32,.067,13.72,.025);box(root,tile,0,.003,.48,15.18,.08,13.58,.04,false);
 // Dark architectural perimeter behind the raised room, visible in the cutaway.
 box(root,stoneDark,0,1.62,-6.54,15.15,3.30,.19,.035);
 box(root,dark,0,1.7,-6.39,15.1,3.05,.10,.02);
 // Real enclosing architectural piers, not a pasted background.
 for(let i=0;i<9;i++){const x=-7.15+i*1.78;box(root,stoneDark,x,2.30,-6.38,.14,3.72,.18,.025);box(root,black,x+.82,2.43,-6.31,1.49,2.98,.04,.008,false);box(root,stoneDark,x+.82,.93,-6.27,1.49,.12,.12,.012);box(root,lamp,x+.82,1.22,-6.22,1.39,.025,.025,.007)}
 for(const side of [-1,1]){const g=new T.Group();g.position.set(side*7.51,0,-3.4);root.add(g);box(g,stoneDark,0,1.5,0,.16,2.94,6.0,.015);for(let i=0;i<4;i++){const z=-2.8+i*1.49;box(g,black,-side*.1,1.75,z,.035,2.21,1.24,.015,false);box(g,stone,-side*.09,1.2,z+1.34,.12,2.40,.18,.022);box(g,lamp,-side*.17,1.51,z+.61,.027,.03,1.10,.006)}}
 for(let i=0;i<8;i++){const x=-7.25+i*2.06;box(root,stoneDark,x,1.72,-6.36,.13,3.28,.22,.018);box(root,gold,x+.09,1.04,-6.24,.025,1.24,.035,.005)}
 for(const side of [-1,1]){box(root,stoneDark,side*7.52,1.2,-4.50,.19,2.46,4.18,.04);box(root,dark,side*7.40,1.25,-4.50,.08,2.16,4.02,.018);box(root,lamp,side*7.34,1.73,-4.55,.027,.033,3.61,.005);for(let i=0;i<3;i++)box(root,stoneDark,side*7.40,1.2,-6.14+i*1.46,.24,2.50,.14,.02)}
 }
 // Rear architectural arc and full-width intelligence display.
 const rear=panel("GLOBAL INTELLIGENCE",[-4.38,-6.02],[4.38,-6.02],4.38);display(rear,0,2.18,.25,6.38,2.08,"world");display(rear,-3.63,2.18,.25,.97,2.08,"source");display(rear,3.63,2.18,.25,.97,2.08,"data");
 const leftWing=panel("",[-6.8,-4.85],[-4.38,-6.02],2.95,undefined,true),rightWing=panel("",[4.38,-6.02],[6.8,-4.85],2.95,undefined,true);display(leftWing,0,1.62,.25,1.94,1.19,"data");display(rightWing,0,1.62,.25,1.94,1.19,"source");
 for(const s of [-1,1]){panel("",[s*7.0,-4.85],[s*7.5,-2.3],1.77,undefined,true);bookshelf(s*5.4,-5.23,0,.86);plant(s*6.42,-4.82,1.30)}
 // Three faceted research bays, open front; signed rear / angled side wall segments.
 function rotatedPoint(x:number,z:number,cx:number,cz:number,a:number):Point{const dx=x-cx,dz=z-cz;return [cx+Math.cos(a)*dx+Math.sin(a)*dz,cz-Math.sin(a)*dx+Math.cos(a)*dz]}
 const bay=(id:"equities"|"options"|"crypto",center:number,z:number)=>{
 const yaw=id==="equities"?.22:id==="crypto"?-.22:0,L=center-1.85,R=center+1.85;
 const W=(x:number,d:number)=>rotatedPoint(x,d,center,z,yaw),BL=id==="equities"?L-1.20:L,BR=id==="crypto"?R+.28:R;
 const back=panel(id==="equities"?"STOCKS / EQUITIES":id==="options"?"OPTIONS":"CRYPTO",W(BL,z-1.07),W(BR,z-1.07),id==="equities"?2.25:id==="options"?2.79:2.25);const screenY=id==="options"?1.22:1.00,screenH=id==="options"?.78:.64;display(back,-1.04,screenY,.24,.94,screenH,"source");display(back,0,screenY,.24,.96,screenH,"data");display(back,1.04,screenY,.24,.94,screenH,"source");box(back,stoneDark,0,.56,.25,3.15,.09,.22,.025);box(back,lamp,0,.60,.38,2.88,.022,.025,.007);
 panel("",W(BL!==L?L-.70:L-.50,z-.04),W(BL,z-1.07),1.95,undefined,true);panel("",W(BR,z-1.07),W(R+.50,z-.04),1.95,undefined,true);
 for(const side of [L-.47,R+.47]){const [gx,gz]=W(side,z+.34);const pane=box(root,glass,gx,.77,gz,.065,1.31,1.04,.01,false);pane.rotation.y=yaw;const q1=W(side,z-.2),q2=W(side,z+.9);segment(q1,q2,gold,1.43,.045,.045)}
 for(let i=0;i<3;i++){const px=center+(i-1)*1.20,[dx,dz]=W(px,z-.10),[cx,cz]=W(px,z+.70);desk(dx,dz,yaw,1.02);chair(root,cx,cz,yaw)}
 plant(...W(L+.08,z-.05),.70);plant(...W(R-.08,z-.05),.70);
 };
 bay("equities",-4.75,-2.67);bay("options",0,-2.82);bay("crypto",4.75,-2.67);
 // Raised rear analyst workstation and planters, not a live source.
 if(!shell){box(root,stone,-.35,.19,-4.94,5.28,.34,1.80,.055);box(root,lamp,-.35,.35,-4.05,4.88,.035,.035,.006)}desk(-2.45,-5.14,0,1.45,"data",.36);desk(.87,-5.14,0,1.45,"data",.36);chair(root,-2.45,-4.34,0,.36);chair(root,.87,-4.34,0,.36);bookshelf(-6.82,1.32,Math.PI/2,.83);bookshelf(6.78,1.32,-Math.PI/2,.72);
 // Main footpath; inlaid glowing channels separate all rooms.
 if(!shell)for(const path of architectureLayout.paths)pathway(path as Point[]);
 // Curved central deliberation chamber; faceted stone architectural wall with glass front rail.
 const cx=0,cz=1.55,radius=2.55;
 for(let i=0;i<12;i++){const a=Math.PI+i*Math.PI/12,b=Math.PI+(i+1)*Math.PI/12;const pa:[number,number]=[Math.cos(a)*radius,cz+Math.sin(a)*radius],pb:[number,number]=[Math.cos(b)*radius,cz+Math.sin(b)*radius];const height=i===5||i===6?1.83:1.42;panel("",pa,pb,height,undefined,true)}
 const central=panel("SWARM",[-1.45,-.49],[1.45,-.49],1.65,"DECISION REVIEW");void central;
 for(const side of [-1,1]){const s=new T.Group();s.position.set(side*2.17,.82,cz-.88);s.rotation.y=side*-1.0;root.add(s);display(s,0,0,0,.75,.72,"data");box(s,stoneDark,0,-.50,0,.78,.17,.09,.016)}
 if(!shell){cyl(root,stoneDark,cx,.10,cz,2.43,.17);cyl(root,stone,cx,.22,cz,2.39,.09);cyl(root,dark,cx,.28,cz,2.30,.055);cyl(root,stoneDark,cx,.49,cz,1.40,.46);cyl(root,gold,cx,.735,cz,1.65,.10);cyl(root,wood,cx,.80,cz,1.60,.08);cyl(root,gold,cx,.853,cz,1.25,.045);cyl(root,forest,cx,.878,cz,1.20,.035)}
 // Decorative fine-ring center surface with exact brand-neutral emblem treatment (no substitute logo).
 for(const r of [1.10,.81,.40]){const tor=mesh(root,cached("ring:"+r,()=>new T.TorusGeometry(r,.012,6,64)),gold,cx,.903,cz,false);tor.rotation.x=Math.PI/2}
 const logoImage=document.querySelector<HTMLImageElement>(".tr-brand img");
 if(logoImage?.complete&&logoImage.naturalWidth>0){const logoTexture=tex(new T.Texture(logoImage));logoTexture.colorSpace=T.SRGBColorSpace;logoTexture.needsUpdate=true;const logoM=keep(new T.MeshBasicMaterial({map:logoTexture,transparent:false}));const logoPlane=mesh(root,cached("logo-exact",()=>new T.PlaneGeometry(1.42,1.42*logoImage.naturalHeight/logoImage.naturalWidth)),logoM,cx,.920,cz,false);logoPlane.rotation.x=-Math.PI/2}
 for(let i=0;i<8;i++){const a=(i/8)*Math.PI*2,x=Math.sin(a),z=Math.cos(a);chair(root,cx+x*2.08,cz+z*2.08,a);const g=new T.Group();g.position.set(cx+x*1.40,.873,cz+z*1.40);g.rotation.y=a+Math.PI;root.add(g);display(g,0,.12,0,.43,.22,"data")}
 if(!shell)for(let i=0;i<14;i++){const a=i*Math.PI/14,b=(i+1)*Math.PI/14;const pa:[number,number]=[Math.cos(a)*2.57,cz+Math.sin(a)*2.57],pb:[number,number]=[Math.cos(b)*2.57,cz+Math.sin(b)*2.57];if(i===6||i===7)continue;segment(pa,pb,glass,.28,.032,.39,root,.004);segment(pa,pb,gold,.49,.048,.045);segment(pa,pb,gold,.14,.04,.04);const x=pa[0],z=pa[1];box(root,gold,x,.30,z,.038,.39,.038,.008,false)}
 // Right side rooms are inset and angled, open readable fronts; no fictitious metrics.
 const riskWall=panel("RISK REVIEW GATE",[6.30,-2.18],[9.18,-1.35],3.36);display(riskWall,0,1.56,.25,2.28,1.53,"risk");if(!shell)box(root,stone,6.61,.10,-.28,1.55,.18,1.45,.045);desk(6.60,-.55,-.40,1.17,"risk",.20);chair(root,6.90,.10,-.40,.20);
 const executionWall=panel("PAPER ORDERS",[6.00,1.02],[8.66,1.80],2.22);display(executionWall,0,.92,.25,2.05,1.05,"data");desk(6.86,2.82,-.23,1.15);chair(root,7.04,3.53,-.23);
 // Foreground cutaway architecture, browsable working stations.
 function frontRoom(name:string,left:number,right:number,z:number,kind:"lab"|"ledger"){
 const center=(left+right)/2,yaw=kind==="lab"?.12:-.12,W=(x:number,d:number)=>rotatedPoint(x,d,center,z,yaw);
 const back=panel(name,W(left+.47,z),W(right-.47,z),kind==="lab"?2.06:2.13);const screenWidth=(right-left-1.73)/2;display(back,-screenWidth/2-.08,.84,.245,screenWidth,.76,kind);display(back,screenWidth/2+.08,.84,.245,screenWidth,.76,"source");box(back,stoneDark,0,.40,.24,right-left-1.3,.11,.22,.025);box(back,lamp,0,.48,.37,right-left-1.55,.024,.026,.005);
 panel("",W(left-.18,z+.77),W(left+.47,z),2.04,undefined,true);panel("",W(right-.47,z),W(right+.18,z+.77),2.04,undefined,true);
 panel("",W(left-.18,z+.77),W(left-.42,z+2.25),1.22,undefined,true);panel("",W(right+.42,z+2.25),W(right+.18,z+.77),1.22,undefined,true);
 const pitch=(right-left-1.78)/2;for(let i=0;i<3;i++){const x=left+.89+pitch*i,[dx,dz]=W(x,z+1.18),[cx,cz]=W(x,z+1.90);desk(dx,dz,yaw,1.20,kind);chair(root,cx,cz,yaw)}
 for(let i=0;i<2;i++){const x=left+.89+pitch*(i+.5),[dx,dz]=W(x,z+1.18),bridgeWidth=Math.max(.12,pitch-1.16);const cap=box(root,wood,dx,.81,dz,bridgeWidth,.12,.77,.035);cap.rotation.y=yaw;const base=box(root,stoneDark,dx,.40,dz,bridgeWidth*.65,.66,.58,.026);base.rotation.y=yaw}
 const [p1x,p1z]=W(left+.43,z+1.96),[p2x,p2z]=W(right-.43,z+1.96);plant(p1x,p1z,.83);plant(p2x,p2z,.86);
 const [b1x,b1z]=W(left+.32,z+.66),[b2x,b2z]=W(right-.32,z+.66);bookshelf(b1x,b1z,Math.PI/2+yaw,.62);bookshelf(b2x,b2z,-Math.PI/2+yaw,.62);
 }
 frontRoom("STRATEGY TESTING",-7.28,-1.35,4.35,"lab");frontRoom("RECONCILIATION",1.35,6.80,4.40,"ledger");
 for(const [x,z] of [[-6.96,-.62],[-5.8,1.9],[-3.08,2.87],[3.17,2.87],[7.14,5.8],[6.95,-2.4],[1.2,6.5],[-1.2,6.5]])plant(x,z,.9);
 // Low backdrop with inset vertical wall lights; no static background image.
 for(const x of [-7.0,7.0]){const g=panel("",[x,-5.15],[x,1.8],.72,undefined,true);void g}
 if(panelIndex!==architectureLayout.panels.length)throw Error("Incomplete authored shell panel overlays");
 // Physically based area-like fill, warm key with true cast shadows and studio rim.
 scene.add(new T.HemisphereLight(0xe6ece8,0x26302b,.72));
 const key=new T.DirectionalLight(0xece9df,1.36);key.position.set(-7,14,9);key.castShadow=true;const shadowSize=canvas.clientWidth<650?1024:1536;key.shadow.mapSize.set(shadowSize,shadowSize);key.shadow.camera.left=-11;key.shadow.camera.right=11;key.shadow.camera.top=11;key.shadow.camera.bottom=-11;key.shadow.camera.near=.5;key.shadow.camera.far=40;key.shadow.bias=-.00025;key.shadow.normalBias=.025;key.shadow.radius=3;scene.add(key);scene.add(key.target);
 const rim=new T.DirectionalLight(0xd9e5db,.64);rim.position.set(7,9,-8);scene.add(rim);const warm=new T.PointLight(0xffa84a,17,15,2);warm.position.set(0,4,-4.2);scene.add(warm);for(const [x,y,z] of [[-4.65,2.2,-2.9],[0,2.3,-2.9],[4.65,2.2,-2.9],[0,2.0,1.5],[-4.2,2.1,4.65],[4.2,2.1,4.7]]){const practical=new T.PointLight(0xffba6c,13.0,4.2,2);practical.position.set(x,y,z);scene.add(practical)}
 batch(root,true);
 // Each visible robot is an explicitly synthetic persona. Movement only when the fixture event names it.
 type Bot={group:T.Group;head:T.Object3D;legs:T.Object3D[];shins:T.Object3D[];arms:T.Object3D[];forearms:T.Object3D[];ring:T.Mesh;agent:RenderAgent};
 const bots:Bot[]=[];
 for(const agent of roster){
 const g=new T.Group();root.add(g);const ring=mesh(g,cached("selectionRing",()=>new T.TorusGeometry(.35,.023,8,36)),lamp,0,.065,0,false);ring.rotation.x=Math.PI/2;ring.visible=false;
 if(models){const body=models.robot.getObjectByName("RobotBody")!.clone(true);g.add(body);const get=(name:string)=>body.getObjectByName(name)!;const pair=(base:string)=>[get(base+"_L"),get(base+"_R")];const arms=pair("Arm");arms.forEach((a,i)=>a.rotation.z=(i?1:-1)*.10);bots.push({group:g,head:get("RobotHead"),legs:pair("Leg"),shins:pair("Shin"),arms,forearms:pair("Forearm"),ring,agent});continue}
 const body=new T.Group();g.add(body);ell(body,joint,0,.68,0,.30,.37,.23);ell(body,cream,0,.85,0,.43,.47,.31);for(const x of [-.19,.19])box(body,robotGold,x,.86,.02,.045,.24,.17,.018);ell(body,robotGold,0,.57,.015,.33,.16,.24);box(body,cream,0,.89,.151,.30,.26,.055,.045);box(body,joint,0,.86,.181,.11,.15,.037,.023);ell(body,robotGold,0,.94,.191,.063,.063,.028);cyl(body,joint,0,1.10,0,.067,.13);
 const head=new T.Group();head.position.set(0,1.30,0);body.add(head);ell(head,cream,0,0,0,.43,.46,.42);ell(head,cream,0,.034,-.025,.405,.43,.39);ell(head,visor,0,-.025,.105,.389,.268,.27);for(const x of [-.078,.078])ell(head,eye,x,-.012,.233,.056,.064,.025);for(const x of [-.215,.215]){const e=cyl(head,robotGold,x,0,0,.10,.07);e.rotation.z=Math.PI/2;const cap=cyl(head,joint,x*1.08,0,0,.064,.03);cap.rotation.z=Math.PI/2}
 const legs:T.Group[]=[],shins:T.Group[]=[],arms:T.Group[]=[],forearms:T.Group[]=[];
 for(const sign of [-1,1]){
 const l=new T.Group();l.position.set(sign*.113,.51,0);body.add(l);ell(l,joint,0,0,0,.155,.16,.15);ell(l,cream,0,-.135,0,.155,.29,.16);ell(l,robotGold,0,-.28,0,.13,.14,.13);const shin=new T.Group();shin.position.set(0,-.28,0);l.add(shin);ell(shin,cream,0,-.105,0,.145,.21,.15);box(shin,black,0,-.20,.035,.17,.10,.23,.03);legs.push(l);shins.push(shin);
 const a=new T.Group();a.position.set(sign*.235,.96,0);body.add(a);ell(a,robotGold,0,0,0,.176,.19,.19);ell(a,cream,0,-.125,.005,.135,.25,.14);ell(a,joint,0,-.245,.025,.12,.12,.12);const fore=new T.Group();fore.position.set(0,-.245,.025);a.add(fore);ell(fore,cream,0,-.090,.025,.13,.20,.13);ell(fore,robotGold,0,-.20,.045,.11,.105,.11);a.rotation.z=sign*.10;arms.push(a);forearms.push(fore);
 }
 batch(body,false);batch(head,false);legs.forEach(l=>batch(l,false));shins.forEach(l=>batch(l,false));arms.forEach(a=>batch(a,false));forearms.forEach(a=>batch(a,false));bots.push({group:g,head,legs,shins,arms,forearms,ring,agent});
 }
 // A small inspection portrait is rendered from the same synthetic 3D robot, not an external image.
 function makePortrait(){try{
  const ps=new T.Scene();ps.background=new T.Color(0x132b22);const avatar=bots[0].group.clone(true);avatar.position.set(0,0,0);avatar.rotation.y=.30;avatar.children[0].visible=false;ps.add(avatar);
  ps.add(new T.HemisphereLight(0xeaf1dd,0x4d3826,1.8));const pLight=new T.DirectionalLight(0xffd7a2,3.7);pLight.position.set(-2,4,3);ps.add(pLight);const pRim=new T.DirectionalLight(0x9bd5b7,.9);pRim.position.set(2,1,-3);ps.add(pRim);
  const pc=new T.PerspectiveCamera(29,1,.1,10);pc.position.set(.60,1.43,1.94);pc.lookAt(0,1.14,0);const n=192,rt=new T.WebGLRenderTarget(n,n,{depthBuffer:true});rt.texture.colorSpace=T.SRGBColorSpace;
  renderer.setRenderTarget(rt);renderer.render(ps,pc);const raw=new Uint8Array(n*n*4);renderer.readRenderTargetPixels(rt,0,0,n,n,raw);renderer.setRenderTarget(null);rt.dispose();const c=document.createElement("canvas");c.width=n;c.height=n;const ctx=c.getContext("2d")!;const converted=new Uint8ClampedArray(raw.length);for(let y=0;y<n;y++)converted.set(raw.subarray((n-1-y)*n*4,(n-y)*n*4),y*n*4);ctx.putImageData(new ImageData(converted,n,n),0,0);return c.toDataURL("image/png");
 }catch{renderer.setRenderTarget(null);return undefined}}
 const portrait=makePortrait();
 let lastW=0,lastH=0,currentAngle=0,currentFocus:V=[...architectureLayout.camera.target] as V,currentZoom=1,shadowOnce=true,lastPose="",cameraKey="",cameraStart={angle:0,focus:[...architectureLayout.camera.target] as V,zoom:1};
 function project(p:V):[number,number]{const v=new T.Vector3(...p).project(camera);return [(v.x*.5+.5)*100,(.5-v.y*.5)*100]}
 function render({angle=0,focus,selected,event,progress=0,reduceMotion=false,showDemoRoster=true,zoomScale=1,cameraProgress=1}:RenderArgs):Marker[]{
 if(gl.isContextLost()||shaderFailed){canvas.dataset.renderFailure=shaderFailed?"shader-link":"context-lost";throw Error("TradeRoom 3D renderer unavailable")}
 const w=canvas.clientWidth,h=canvas.clientHeight;if(w<2||h<2){canvas.dataset.renderFailure="viewport-unavailable";throw Error("TradeRoom 3D viewport unavailable")}
 if(w!==lastW||h!==lastH){renderer.setSize(w,h,false);lastW=w;lastH=h;camera.aspect=w/h;shadowOnce=true;verifiedFrame=false}
 const renderStarted=performance.now();
 const target=focus?roomFocus[focus]:[...architectureLayout.camera.target] as V;const focusAngle=focus==="risk"?.72:focus==="execution"?.40:focus==="equities"?-.25:focus==="crypto"?.25:0;const targetAngle=angle+focusAngle,targetZoom=(focus?.50:1)*clampZoom(zoomScale);const key=[focus||"floor",targetAngle,targetZoom].join(":");
 if(key!==cameraKey){cameraStart={angle:currentAngle,focus:[...currentFocus] as V,zoom:currentZoom};cameraKey=key}
 const transition=reduceMotion?1:cameraProgress;currentFocus=cameraStart.focus.map((v,i)=>cameraLerp(v,target[i],transition)) as V;currentAngle=cameraLerp(cameraStart.angle,targetAngle,transition);currentZoom=cameraLerp(cameraStart.zoom,targetZoom,transition);
 // Fixed frontal three-quarter, perspective closer to the approved architectural reference.
 const dist=architectureLayout.camera.distance*currentZoom;camera.position.set(currentFocus[0]+Math.sin(currentAngle)*dist,currentFocus[1]+architectureLayout.camera.elevation*currentZoom,currentFocus[2]+Math.cos(currentAngle)*dist);
 camera.fov=camera.aspect<1.45?architectureLayout.camera.mobileFov:architectureLayout.camera.desktopFov;camera.updateProjectionMatrix();camera.lookAt(...currentFocus);
 const markers:Marker[]=[];
 const deskSigns:Record<Desk,string>={intelligence:"GLOBAL INTELLIGENCE",equities:"STOCKS / EQUITIES",options:"OPTIONS",crypto:"CRYPTO",swarm:"SWARM",risk:"RISK REVIEW GATE",execution:"PAPER ORDERS",lab:"STRATEGY TESTING",reconciliation:"RECONCILIATION"};const observed:Record<string,number[]>={};
 for(const [id,p] of Object.entries(roomAnchors)){const sign=signAnchors[deskSigns[id as Desk]],pos=sign?sign.getWorldPosition(new T.Vector3()).toArray() as V:p;const [x,y]=project(pos);observed[deskSigns[id as Desk]]=[+x.toFixed(2),+y.toFixed(2)];markers.push({id:id as Desk,kind:"desk",text:deskNames[id as Desk],x,y})}
 canvas.dataset.plateAnchors=JSON.stringify(observed);
 const activePoses:{agent:string;actorId?:string;pose:string;receiptId?:string;x:number;z:number}[]=[];
 for(const bot of bots){const a=bot.agent;bot.group.visible=showDemoRoster;if(!showDemoRoster)continue;const [x,z]=positionFor(a,event,progress,reduceMotion);const pose=poseFor(a,event,progress,reduceMotion),moving=pose==="walk",handoff=pose==="handoff",calling=pose==="message";bot.group.position.set(x,0,z);bot.ring.visible=a.id===selected;if(pose!=="idle")activePoses.push({agent:a.id,actorId:event?.wireRef.actorId,pose,receiptId:event?.wireRef.receiptId,x:+x.toFixed(3),z:+z.toFixed(3)});
 // Idle demo desk occupants sit, not animate. Actual replay movement derives only from validated event.
 const seated=!moving&&!handoff&&["equities","options","crypto","intelligence","lab","reconciliation","risk","execution","swarm"].includes(a.desk);
 bot.group.rotation.y=seated?(a.desk==="swarm"?Math.atan2(-x,1.55-z):Math.PI+(a.desk==="equities"?.22:a.desk==="crypto"?-.22:a.desk==="risk"?-.35:a.desk==="execution"?-.22:a.desk==="lab"?.12:a.desk==="reconciliation"?-.12:0)):(()=>{const from=positionFor(a,event,Math.max(0,progress-.015),false),to=positionFor(a,event,Math.min(1,progress+.015),false);const recipientId=event?.choreography?.kind==="handoff"?event.choreography.recipient:undefined,recipient=roster.find(v=>v.id===recipientId);return moving?Math.atan2(to[0]-from[0],to[1]-from[1]):handoff&&recipient?Math.atan2(recipient.home[0]-x,recipient.home[1]-z):0})();
 const homeElevation=a.desk==="intelligence"?.36:a.desk==="risk"?.20:0,elevation=seated?homeElevation:homeElevation*Math.max(0,1-progress*12,1-(1-progress)*12);bot.group.position.y=elevation+(seated?-.025:0);const body=bot.group.children[1];body.position.y=seated?-.04:0;
 bot.legs.forEach((l,i)=>{l.rotation.x=seated?-1.25:moving?Math.sin(progress*Math.PI*8+(i?Math.PI:0))*.42:0});bot.shins.forEach((l,i)=>{l.rotation.x=seated?1.25:moving?Math.max(0,Math.sin(progress*Math.PI*8+(i?Math.PI:0)))*.40:0});
 bot.arms.forEach((a,i)=>{a.rotation.x=calling&&i===1?-1.18:handoff&&i===1?-.85:seated?-.35:moving?Math.sin(progress*Math.PI*8+(i?0:Math.PI))*.35:0});bot.forearms.forEach((a,i)=>{a.rotation.x=calling&&i===1?-1.24:handoff&&i===1?-.75:seated?-1.05:-.13});bot.head.rotation.y=calling?.18:handoff?.20:0;
 const [rawX,py]=project([x,(seated?1.48:1.62)+elevation,z]);const px=rawX+(a.desk==="options"?5.4:0);let my=py;for(let pass=0;pass<8;pass++){if(!markers.some(m=>Math.abs(m.x-px)<7&&Math.abs(m.y-my)<3.3))break;my+=3.6}markers.push({id:a.id,kind:"agent",text:a.label,x:px,y:my});
 }
 canvas.dataset.replayMotion=JSON.stringify(activePoses);canvas.dataset.visibleActorIds=JSON.stringify(bots.filter(b=>b.group.visible).map(b=>b.agent.id));
 const poseKey=[showDemoRoster,event?.destination||event?.choreography?event.id:"static",event?.destination||event?.choreography?progress.toFixed(1):"0"].join(":");renderer.shadowMap.needsUpdate=shadowOnce||lastPose!==poseKey;lastPose=poseKey;shadowOnce=false;
 renderer.render(scene,camera);
 try{assertHealthyRoomFrame(gl,shaderFailed,renderer.info.render.calls,!verifiedFrame)}catch{
  canvas.dataset.renderFailure=shaderFailed?"shader-link":gl.isContextLost()?"context-lost":renderer.info.render.calls<1?"no-draws":"blank-frame";
  throw Error("TradeRoom 3D frame unavailable")
 }
 verifiedFrame=true;delete canvas.dataset.renderFailure;canvas.dataset.frameVerified="true";canvas.dataset.selectedActorId=showDemoRoster&&bots.some(b=>b.agent.id===selected)?selected:"";canvas.dataset.renderer="three-pbr";canvas.dataset.drawCalls=String(renderer.info.render.calls);canvas.dataset.cpuRenderMs=String(Math.round(performance.now()-renderStarted));canvas.dataset.cameraPosition=camera.position.toArray().map(v=>v.toFixed(5)).join(",");return markers;
 }
 return {render,portrait,dispose(){root.traverse(o=>{if(o instanceof T.Mesh){o.geometry.dispose()}});geom.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());textures.forEach(t=>t.dispose());renderer.dispose()}};
}

