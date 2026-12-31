import * as T from "three";
import {RoundedBoxGeometry} from "three/addons/geometries/RoundedBoxGeometry.js";
import {mergeGeometries} from "three/addons/utils/BufferGeometryUtils.js";
import {agents,deskNames,positionFor,type AgentId,type Desk,type FloorEvent} from "./model";
import type {Marker} from "./scene-basic";
type V=[number,number,number]; type Point=[number,number];
type RenderArgs={angle?:number;focus?:Desk;selected:AgentId;event?:FloorEvent;progress?:number;reduceMotion?:boolean;showDemoRoster?:boolean};
const P={stone:0x998e79,stoneLight:0xc8bdab,stoneDark:0x4d4942,forest:0x103b2c,forestDeep:0x10251d,green:0x285440,wood:0xa18b6c,gold:0xb98b40,light:0xffcf78,cream:0xede5d4,black:0x141c1b,visor:0x071711,screen:0x0f211d};
const roomAnchors:Record<Desk,V>={intelligence:[0,3.43,-5.75],equities:[-4.95,2.6,-3.45],options:[0,2.6,-3.55],crypto:[4.45,2.6,-3.35],swarm:[0,1.95,-1.2],risk:[6.65,2.6,-.85],execution:[6.3,2.55,2.1],lab:[-4.35,2.55,3.35],reconciliation:[3.85,2.55,3.48]};
const roomFocus:Record<Desk,V>={intelligence:[0,1.0,-5.1],equities:[-4.8,.8,-2.5],options:[0,.8,-2.4],crypto:[4.3,.8,-2.2],swarm:[0,.65,.7],risk:[6.15,.7,.0],execution:[6.2,.7,3.05],lab:[-4.4,.7,4.7],reconciliation:[3.45,.7,4.7]};
const mat=(color:number,roughness=.62,metalness=0)=>new T.MeshStandardMaterial({color,roughness,metalness});
function seeded(i:number){const x=Math.sin(i*127.1+19.3)*43758.5453;return x-Math.floor(x)}
function canvasTexture(width:number,height:number,draw:(ctx:CanvasRenderingContext2D)=>void){const c=document.createElement("canvas");c.width=width;c.height=height;const ctx=c.getContext("2d")!;draw(ctx);const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;return tex}
function materialTexture(base:string,grain:number){return canvasTexture(256,256,c=>{c.fillStyle=base;c.fillRect(0,0,256,256);for(let i=0;i<2200;i++){const x=seeded(i)*256,y=seeded(i+2200)*256;const opacity=seeded(i+5000)*grain;c.fillStyle=i%2?"rgba(255,255,255,"+opacity+")":"rgba(0,0,0,"+opacity+")";c.fillRect(x,y,1+seeded(i+7000)*3,1+seeded(i+9000)*2)}})}
function tiledTexture(){const t=canvasTexture(256,256,c=>{c.fillStyle="#807667";c.fillRect(0,0,256,256);for(let a=0;a<4;a++)for(let b=0;b<4;b++){const n=Math.round(112+seeded(a*4+b)*18);c.fillStyle="rgb("+n+","+(n-9)+","+(n-19)+")";c.fillRect(a*64+1,b*64+1,62,62);c.fillStyle="rgba(255,255,255,.13)";c.fillRect(a*64+2,b*64+2,60,1)}for(let i=0;i<900;i++){c.fillStyle="rgba(255,255,255,.05)";c.fillRect(seeded(i)*256,seeded(i+111)*256,2,1)}});t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(4,3.5);return t}
function labelTexture(text:string,sub:string|undefined,aspect:number){const width=1024,height=Math.max(76,Math.round(width/aspect));return canvasTexture(width,height,c=>{c.fillStyle="#10271d";c.fillRect(0,0,width,height);c.fillStyle="#CBA96E";c.fillRect(0,height-3,width,2);c.fillStyle="#f9df9e";c.textAlign="center";c.textBaseline="middle";let font=Math.floor(height*(sub?.52:.64));c.font="700 "+font+"px Orbitron, Arial, sans-serif";while(c.measureText(text).width>width*.94&&font>16){font--;c.font="700 "+font+"px Orbitron, Arial, sans-serif"}c.fillText(text,width/2,height*(sub?.35:.49));if(sub){c.font="600 "+Math.floor(height*.25)+"px Inter,Arial,sans-serif";c.fillStyle="#e7ddc5";c.fillText(sub,width/2,height*.76,width*.91)}})}
function screenTexture(kind:"world"|"data"|"risk"|"ledger"|"lab"){return canvasTexture(1024,512,c=>{
 c.fillStyle="#081913";c.fillRect(0,0,1024,512);c.strokeStyle="#24493b";c.lineWidth=1;for(let i=0;i<1024;i+=48){c.beginPath();c.moveTo(i,0);c.lineTo(i,512);c.stroke()}for(let i=0;i<512;i+=42){c.beginPath();c.moveTo(0,i);c.lineTo(1024,i);c.stroke()}
 c.fillStyle="#75ab85";c.font="600 27px Arial";c.fillText("DEMO VIEW · NO VERIFIED DATA",28,40);
 if(kind==="world"){
  const polys=[[[10,48],[35,22],[78,17],[115,7],[157,19],[182,35],[160,49],[140,45],[125,62],[103,65],[88,88],[71,89],[68,114],[52,97],[47,75],[25,66]],[[71,121],[95,117],[114,141],[113,163],[99,205],[79,238],[69,210],[65,173],[52,151]],[[220,37],[241,20],[277,17],[290,34],[267,52],[240,62]],[[246,82],[278,67],[311,79],[338,115],[323,147],[304,186],[279,209],[266,175],[243,144],[233,113]],[[287,51],[322,21],[363,31],[394,15],[445,34],[492,28],[522,58],[497,77],[472,70],[447,97],[421,84],[407,111],[385,117],[373,94],[337,84],[324,63]],[[405,119],[429,132],[440,153],[416,157],[398,137]],[[473,169],[510,153],[540,164],[561,200],[534,216],[500,211],[475,197]]];
  c.save();c.translate(108,83);c.scale(1.43,1.43);c.fillStyle="#5b9a73";for(const poly of polys){c.beginPath();poly.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fill()}c.restore();
  c.fillStyle="#a8b0bb";c.font="500 24px Arial";c.fillText("GLOBAL CONTEXT · illustrative map",28,482);
 }else{
 const titles={data:"SOURCE REVIEW",risk:"INDEPENDENT RISK",ledger:"RECONCILIATION",lab:"STRATEGY RESEARCH"};c.fillStyle="#E8E8E8";c.font="700 37px Arial";c.fillText(titles[kind],30,108);
 const lines=kind==="risk"?["Exposure","Limits","Concentration","Liquidity"]:kind==="ledger"?["Paper ledger","Positions","Receipts","Reconciliation"]:kind==="lab"?["Research queue","Evidence","Evaluation","No promotion"]:["Sources","Evidence","Candidate","Decision"];
 for(let i=0;i<4;i++){c.fillStyle="#153b2e";c.fillRect(25,145+i*77,974,62);c.fillStyle="#e8e8e8";c.font="500 29px Arial";c.fillText(lines[i],48,185+i*77);c.fillStyle="#CBA96E";c.textAlign="right";c.fillText("WAIT",970,185+i*77);c.textAlign="left"}
 }
 })}
export function createPbrScene(canvas:HTMLCanvasElement){
 const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,preserveDrawingBuffer:true,powerPreference:"high-performance"});
 renderer.setPixelRatio(Math.min(1.25,window.devicePixelRatio||1));renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.07;
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(33,1,.1,110),root=new T.Group();scene.add(root);
 const geom=new Map<string,T.BufferGeometry>(),materials=new Set<T.Material>(),textures=new Set<T.Texture>();
 const keep=<M extends T.Material>(m:M)=>{materials.add(m);return m};const tex=(t:T.Texture)=>{textures.add(t);return t};
 const stone=keep(new T.MeshStandardMaterial({color:P.stoneLight,map:tex(materialTexture("#9d9383",.08)),roughness:.78}));
 const stoneDark=keep(mat(P.stoneDark,.82)),cap=keep(mat(P.stoneLight,.57)),forest=keep(new T.MeshStandardMaterial({color:0xc1d5b9,map:tex(materialTexture("#16412f",.11)),roughness:.64}));
 const dark=keep(mat(P.forestDeep,.74)),wood=keep(new T.MeshStandardMaterial({color:0xe7d8bb,map:tex(materialTexture("#ae9672",.09)),roughness:.55})),black=keep(mat(P.black,.45)),gold=keep(mat(P.gold,.34,.6));
 const lamp=keep(new T.MeshStandardMaterial({color:0xffc878,emissive:0xffb745,emissiveIntensity:2.0,roughness:.4}));
 const glow=keep(new T.MeshBasicMaterial({color:0xe8a748,transparent:true,opacity:.23,depthWrite:false}));
 const tile=keep(new T.MeshStandardMaterial({map:tex(tiledTexture()),roughness:.66}));
 const carpet=keep(new T.MeshStandardMaterial({color:0xd8e0c8,map:tex(materialTexture("#1c4a37",.15)),roughness:1}));
 const glass=keep(new T.MeshPhysicalMaterial({color:0x88b99c,transparent:true,opacity:.14,roughness:.11,metalness:.12,depthWrite:false}));
 const cream=keep(mat(P.cream,.34,.12)),robotGold=keep(mat(0xbd944d,.29,.53)),visor=keep(mat(0x061411,.12,.42)),joint=keep(mat(0x252a28,.55,.22)),eye=keep(new T.MeshStandardMaterial({color:0xaafbd1,emissive:0x49efaa,emissiveIntensity:2.4,roughness:.2}));
 const bookMats=[0x647b65,0xa48b55,0x7a493e,0x353e37,0xc6b995].map(v=>keep(mat(v,.8)));
 const leafMats=[0x3a5927,0x4c6f2d,0x2e4724,0x627c35].map(v=>keep(mat(v,.9)));const potMat=keep(mat(0x8d7960,.7));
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
 function pathway(points:Point[]){shape(points,.061,carpet);for(let i=0;i<points.length;i++){const a=points[i],b=points[(i+1)%points.length];segment(a,b,gold,.074,.11,.04);segment(a,b,lamp,.102,.052,.021);segment(a,b,glow,.112,.23,.005)}}
 function panel(name:string,a:Point,b:Point,h=2.5,sub?:string,side=false){
  const [ax,az]=a,[bx,bz]=b,l=Math.hypot(bx-ax,bz-az);const group=new T.Group();group.position.set((ax+bx)/2,0,(az+bz)/2);group.rotation.y=-Math.atan2(bz-az,bx-ax);root.add(group);
  box(group,stoneDark,0,h/2,0,l,h,.25,.05);box(group,forest,0,h*.53,.14,l-.24,h*.82,.09,.025);
  box(group,stone,0,h+.04,0,l+.15,.16,.45,.045);box(group,dark,0,.15,.18,l,.3,.11,.03);box(group,gold,0,h-.10,.25,l-.13,.052,.04,.012);box(group,lamp,0,h-.20,.257,l-.35,.032,.035,.008);
  for(const x of [-l/2+.08,l/2-.08]){box(group,stone,x,h/2,.11,.18,h,.36,.025);box(group,lamp,x+(x<0?.11:-.11),h*.53,.31,.041,h*.45,.035,.008)}
  if(!side){const border=box(group,dark,0,h-.43,.215,l-.42,.55,.1,.04);void border;const t=tex(labelTexture(name,sub,(l-.51)/.47));const m=keep(new T.MeshBasicMaterial({map:t}));const p=mesh(group,new T.PlaneGeometry(l-.51,.47),m,0,h-.43,.28,false);geom.set("label:"+geom.size,p.geometry)}
  return group;
 }
 const screenMats=new Map<string,T.Material>();
 function getScreen(kind:"world"|"data"|"risk"|"ledger"|"lab"){if(!screenMats.has(kind))screenMats.set(kind,keep(new T.MeshBasicMaterial({map:tex(screenTexture(kind))})));return screenMats.get(kind)!}
 function display(parent:T.Object3D,x:number,y:number,z:number,w:number,h:number,kind:"world"|"data"|"risk"|"ledger"|"lab"="data"){
 box(parent,gold,x,y,z,w+.07,h+.07,.06,.018);box(parent,black,x,y,z+.04,w,h,.045,.01);const g=cached("screen:"+[w,h].join(","),()=>new T.PlaneGeometry(w-.06,h-.06));mesh(parent,g,getScreen(kind),x,y,z+.068,false)}
 function plant(x:number,z:number,scale=1){const g=new T.Group();g.position.set(x,0,z);g.scale.setScalar(scale);root.add(g);cyl(g,potMat,0,.24,0,.29,.44,.23);cyl(g,stoneDark,0,.47,0,.29,.04);for(let i=0;i<12;i++){const a=i*2.399,rad=.15+seeded(i)*.25,yy=.68+seeded(i+8)*.55;const v=ell(g,leafMats[i%4],Math.cos(a)*rad,yy,Math.sin(a)*rad,.24,.10,.44);v.rotation.set(.35+seeded(i)*.8,a,.3)}for(let i=0;i<4;i++){const a=i*Math.PI*.5;const stem=cyl(g,wood,Math.cos(a)*.07,.71,Math.sin(a)*.07,.022,.63);stem.rotation.z=(i%2?.17:-.17)}}
 function bookshelf(x:number,z:number,rotation=0,w=.7){const g=new T.Group();g.position.set(x,0,z);g.rotation.y=rotation;root.add(g);box(g,stoneDark,0,.78,0,w,1.55,.27,.03);box(g,wood,0,.78,.11,w-.07,1.5,.08,.01);for(let r=0;r<4;r++){box(g,stone,0,.16+r*.38,.26,w,.05,.34,.015);for(let i=0;i<6;i++){const h=.15+seeded(i+r*6)*.16,book=bookMats[(i+r)%5];box(g,book,-w/2+.065+i*(w-.11)/6,.19+r*.38+h/2,.29,.071,h,.165,.007)}}}
 function chair(parent:T.Object3D,x:number,z:number,rotation=0){const g=new T.Group();g.position.set(x,0,z);g.rotation.y=rotation;parent.add(g);cyl(g,black,0,.16,0,.26,.08);cyl(g,gold,0,.28,0,.045,.28);for(let i=0;i<5;i++){const a=i*Math.PI*2/5;const b=box(g,black,Math.cos(a)*.15,.10,Math.sin(a)*.15,.27,.05,.06,.014);b.rotation.y=-a;cyl(g,joint,Math.cos(a)*.28,.055,Math.sin(a)*.28,.04,.085)}
 box(g,black,0,.43,0,.48,.15,.47,.07);box(g,black,0,.70,.21,.49,.48,.13,.07);box(g,cream,0,.73,.28,.39,.37,.038,.025);for(const x of [-.25,.25]){box(g,black,x,.55,.03,.06,.07,.31,.02);box(g,black,x,.46,.03,.05,.19,.05,.015)}return g}
 function desk(x:number,z:number,yaw=0,w=1.62,kind:"data"|"risk"|"ledger"|"lab"="data"){const g=new T.Group();g.position.set(x,0,z);g.rotation.y=yaw;root.add(g);
 // Sculpted, beveled workstation with metal edges, dual monitor arms and drawer seams.
 box(g,stoneDark,0,.39,-.06,w,.73,.64,.08);box(g,stone,0,.39,.245,w-.08,.62,.06,.04);for(const xx of [-w*.34,w*.34]){box(g,dark,xx,.40,.28,w*.25,.54,.045,.025);box(g,gold,xx,.62,.31,w*.16,.018,.02,.005)}
 box(g,wood,0,.81,0,w+.18,.12,.86,.09);box(g,gold,0,.75,.39,w-.02,.045,.055,.014);box(g,black,0,.885,.22,.47,.025,.18,.02);
 for(const xx of [-w*.25,w*.25]){box(g,black,xx,.96,-.22,.055,.21,.055,.012);display(g,xx,1.17,-.23,.60,.36,kind)}
 box(g,stoneDark,w*.38,.89,.24,.1,.035,.15,.02);return g}
 // Warm tiled platform and layered brass cutaway edge, deliberately subordinate to the room.
 box(root,stoneDark,0,-.23,0,15.4,.43,12.8,.09);box(root,gold,0,-.06,0,15.32,.067,12.72,.025);box(root,tile,0,.003,0,15.18,.08,12.58,.04,false);
 // Rear architectural arc and full-width intelligence display.
 const rear=panel("GLOBAL INTELLIGENCE",[-3.7,-6.02],[3.7,-6.02],3.82);display(rear,0,1.91,.25,6.87,1.93,"world");
 panel("",[-6.8,-4.85],[-3.7,-6.02],2.95,undefined,true);panel("",[3.7,-6.02],[6.8,-4.85],2.95,undefined,true);
 for(const s of [-1,1]){panel("",[s*7.0,-4.85],[s*7.5,-2.3],1.77,undefined,true);bookshelf(s*5.4,-5.23,0,.86);plant(s*6.42,-4.82,1.30)}
 // Three faceted research bays, open front; signed rear / angled side wall segments.
 const bay=(id:"equities"|"options"|"crypto",center:number,z:number)=>{const left=center-1.85,right=center+1.85;const back=panel(id==="equities"?"STOCKS / EQUITIES":id==="options"?"OPTIONS": "CRYPTO",[left,z-1.07],[right,z-1.07],2.3);display(back,0,1.03,.24,3.1,.83,"data");panel("",[left-.42,z-.04],[left,z-1.07],1.95,undefined,true);panel("",[right,z-1.07],[right+.42,z-.03],1.95,undefined,true);box(root,glass,left-.42,.77,z+.36,.06,1.31,1.01,.01,false);box(root,glass,right+.42,.77,z+.36,.06,1.31,1.01,.01,false);
 for(let i=0;i<3;i++){const px=center+(i-1)*1.20;desk(px,z-.10,0,1.02);chair(root,px,z+.70)}
 plant(left+.08,z-.05,.72);plant(right-.08,z-.05,.72)
 };
 bay("equities",-4.75,-2.67);bay("options",0,-2.82);bay("crypto",4.75,-2.67);
 // Raised rear analyst workstation and planters, not a live source.
 desk(-.87,-5.14,0,1.45);desk(.87,-5.14,0,1.45);chair(root,-.87,-4.34);chair(root,.87,-4.34);
 // Main footpath; inlaid glowing channels separate all rooms.
 pathway([[-1.10,6.12],[-1.10,3.15],[-2.13,2.43],[-2.92,.71],[-3.61,-.44],[-6.75,-.25],[-6.75,-.78],[-3.34,-1.11],[-2.24,-.26],[-1.50,1.40],[0,2.14],[1.50,1.40],[2.24,-.26],[3.34,-1.11],[6.75,-.78],[6.75,-.25],[3.61,-.44],[2.92,.71],[2.13,2.43],[1.10,3.15],[1.10,6.12]]);

 pathway([[-6.90,-.78],[-3.52,-1.05],[-2.60,-.28],[-3.12,.72],[-4.02,1.58],[-6.84,1.58],[-6.84,2.18],[-3.83,2.18],[-2.35,1.01],[-2.03,-.27],[-3.32,-1.54],[-6.90,-1.38]]);
 pathway([[6.86,-.78],[3.52,-1.05],[2.60,-.28],[3.12,.72],[4.02,1.58],[5.03,1.58],[5.03,2.18],[3.83,2.18],[2.35,1.01],[2.03,-.27],[3.32,-1.54],[6.86,-1.38]]);
 // Curved central deliberation chamber; faceted stone architectural wall with glass front rail.
 const cx=0,cz=.75,radius=2.34;
 for(let i=0;i<12;i++){const a=Math.PI+i*Math.PI/12,b=Math.PI+(i+1)*Math.PI/12;const pa:[number,number]=[Math.cos(a)*radius,cz+Math.sin(a)*radius],pb:[number,number]=[Math.cos(b)*radius,cz+Math.sin(b)*radius];const height=i===5||i===6?1.83:1.42;panel("",pa,pb,height,undefined,true)}
 const central=panel("SWARM",[-1.16,cz-radius+.16],[1.16,cz-radius+.16],2.18,"DECISION REVIEW");void central;
 cyl(root,stoneDark,cx,.10,cz,2.24,.17);cyl(root,stone,cx,.22,cz,2.19,.09);cyl(root,dark,cx,.28,cz,2.11,.055);cyl(root,stoneDark,cx,.56,cz,1.49,.60);cyl(root,gold,cx,.88,cz,1.68,.10);cyl(root,wood,cx,.945,cz,1.63,.08);cyl(root,gold,cx,.998,cz,1.21,.045);cyl(root,forest,cx,1.023,cz,1.16,.035);
 // Decorative fine-ring center surface with exact brand-neutral emblem treatment (no substitute logo).
 for(const r of [1.04,.78,.39]){const tor=mesh(root,cached("ring:"+r,()=>new T.TorusGeometry(r,.012,6,64)),gold,cx,1.048,cz,false);tor.rotation.x=Math.PI/2}
 for(let i=0;i<8;i++){const a=(i/8)*Math.PI*2,x=Math.sin(a),z=Math.cos(a);chair(root,cx+x*1.91,cz+z*1.91,a);const g=new T.Group();g.position.set(cx+x*1.40,1.018,cz+z*1.40);g.rotation.y=a+Math.PI;root.add(g);display(g,0,.12,0,.43,.22,"data")}
 for(let i=0;i<14;i++){const a=i*Math.PI/14,b=(i+1)*Math.PI/14;const pa:[number,number]=[Math.cos(a)*2.36,cz+Math.sin(a)*2.36],pb:[number,number]=[Math.cos(b)*2.36,cz+Math.sin(b)*2.36];if(i===6||i===7)continue;segment(pa,pb,gold,.43,.048,.045);segment(pa,pb,gold,.14,.04,.04);const x=pa[0],z=pa[1];box(root,gold,x,.30,z,.038,.39,.038,.008,false)}
 // Right side rooms are inset and angled, open readable fronts; no fictitious metrics.
 const riskWall=panel("RISK REVIEW GATE",[5.75,-1.86],[7.39,-.93],2.53);display(riskWall,0,1.03,.25,1.25,1.06,"risk");desk(6.27,-.38,-.40,1.17,"risk");chair(root,6.65,.25,-.4);
 const executionWall=panel("PAPER ORDERS",[5.03,1.60],[7.48,2.35],2.40);display(executionWall,0,1.04,.25,1.7,.90,"data");desk(6.30,3.23,-.23,1.2);chair(root,6.49,3.97,-.23);
 // Foreground cutaway architecture, browsable working stations.
 function frontRoom(name:string,left:number,right:number,z:number,kind:"lab"|"ledger"){const back=panel(name,[left+.47,z],[right-.47,z],2.60);display(back,0,1.08,.245,right-left-1.55,1.06,kind);panel("",[left,z+.77],[left+.47,z],2.17,undefined,true);panel("",[right-.47,z],[right,z+.77],2.17,undefined,true);panel("",[left,z+.77],[left,z+2.72],1.35,undefined,true);panel("",[right,z+2.72],[right,z+.77],1.35,undefined,true);
 for(let i=0;i<3;i++){const x=left+.89+(right-left-1.78)*i/2;desk(x,z+1.57,0,1.13,kind);chair(root,x,z+2.35)}
 plant(left+.43,z+2.62,.83);plant(right-.43,z+2.63,.86);bookshelf(left+.32,z+.66,Math.PI/2,.62);bookshelf(right-.32,z+.66,-Math.PI/2,.62)
 }
 frontRoom("STRATEGY TESTING",-7.28,-1.35,3.0,"lab");frontRoom("RECONCILIATION",1.35,5.35,3.2,"ledger");
 for(const [x,z] of [[-6.96,-.62],[-5.8,1.9],[-2.8,2.0],[2.85,2.0],[7.14,5.8],[6.95,-2.4],[1.2,5.9],[-1.2,5.9]])plant(x,z,.9);
 // Low backdrop with inset vertical wall lights; no static background image.
 for(const x of [-7.0,7.0]){const g=panel("",[x,-5.15],[x,1.8],.72,undefined,true);void g}
 // Physically based area-like fill, warm key with true cast shadows and studio rim.
 scene.add(new T.HemisphereLight(0xe4eddc,0x51412f,1.36));
 const key=new T.DirectionalLight(0xffdfb1,2.48);key.position.set(-7,14,9);key.castShadow=true;key.shadow.mapSize.set(1536,1536);key.shadow.camera.left=-11;key.shadow.camera.right=11;key.shadow.camera.top=11;key.shadow.camera.bottom=-11;key.shadow.camera.near=.5;key.shadow.camera.far=40;key.shadow.bias=-.00025;key.shadow.normalBias=.025;key.shadow.radius=3;scene.add(key);scene.add(key.target);
 const rim=new T.DirectionalLight(0xd9e5db,.86);rim.position.set(7,9,-8);scene.add(rim);const warm=new T.PointLight(0xffa84a,17,15,2);warm.position.set(0,4,-4.2);scene.add(warm);
 batch(root,true);
 // Each visible robot is an explicitly synthetic persona. Movement only when the fixture event names it.
 type Bot={group:T.Group;head:T.Group;legs:T.Group[];arms:T.Group[];ring:T.Mesh;agent:(typeof agents)[number]};
 const bots:Bot[]=[];
 for(const agent of agents){
 const g=new T.Group();root.add(g);const ring=mesh(g,cached("selectionRing",()=>new T.TorusGeometry(.35,.023,8,36)),lamp,0,.065,0,false);ring.rotation.x=Math.PI/2;ring.visible=false;
 const body=new T.Group();g.add(body);ell(body,cream,0,.77,0,.49,.53,.35);ell(body,robotGold,0,.67,.02,.42,.20,.31);box(body,joint,0,.79,.18,.18,.20,.045,.035);ell(body,robotGold,0,.87,.19,.075,.075,.029);cyl(body,joint,0,1.00,0,.080,.105);
 const head=new T.Group();head.position.set(0,1.20,0);body.add(head);ell(head,robotGold,0,0,0,.50,.51,.46);ell(head,cream,0,.035,-.025,.47,.46,.43);ell(head,visor,0,-.025,.115,.445,.295,.30);for(const x of [-.095,.095])ell(head,eye,x,-.015,.259,.067,.074,.030);for(const x of [-.245,.245]){const e=cyl(head,robotGold,x,0,0,.10,.07);e.rotation.z=Math.PI/2;const cap=cyl(head,joint,x*1.08,0,0,.064,.03);cap.rotation.z=Math.PI/2}
 const legs:T.Group[]=[],arms:T.Group[]=[];
 for(const sign of [-1,1]){
 const l=new T.Group();l.position.set(sign*.126,.48,0);body.add(l);ell(l,joint,0,0,0,.155,.16,.15);ell(l,cream,0,-.12,0,.18,.25,.18);ell(l,robotGold,0,-.245,0,.15,.15,.15);ell(l,cream,0,-.355,0,.16,.20,.16);box(l,black,0,-.44,.035,.192,.11,.26,.035);legs.push(l);
 const a=new T.Group();a.position.set(sign*.265,.88,0);body.add(a);ell(a,robotGold,0,0,0,.176,.19,.19);ell(a,cream,0,-.11,.005,.15,.22,.155);ell(a,joint,0,-.215,.025,.13,.13,.13);ell(a,cream,0,-.30,.05,.145,.18,.145);ell(a,robotGold,0,-.395,.07,.12,.105,.12);a.rotation.z=sign*.10;arms.push(a);
 }
 batch(body,false);batch(head,false);legs.forEach(l=>batch(l,false));arms.forEach(a=>batch(a,false));bots.push({group:g,head,legs,arms,ring,agent});
 }
 // A small inspection portrait is rendered from the same synthetic 3D robot, not an external image.
 function makePortrait(){try{
  const ps=new T.Scene();ps.background=new T.Color(0x132b22);const avatar=bots[0].group.clone(true);avatar.position.set(0,0,0);avatar.rotation.y=.30;avatar.children[0].visible=false;ps.add(avatar);
  ps.add(new T.HemisphereLight(0xeaf1dd,0x4d3826,1.8));const pLight=new T.DirectionalLight(0xffd7a2,3.7);pLight.position.set(-2,4,3);ps.add(pLight);const pRim=new T.DirectionalLight(0x9bd5b7,.9);pRim.position.set(2,1,-3);ps.add(pRim);
  const pc=new T.PerspectiveCamera(29,1,.1,10);pc.position.set(.68,1.31,2.10);pc.lookAt(0,1.01,0);const n=192,rt=new T.WebGLRenderTarget(n,n,{depthBuffer:true});rt.texture.colorSpace=T.SRGBColorSpace;
  renderer.setRenderTarget(rt);renderer.render(ps,pc);const raw=new Uint8Array(n*n*4);renderer.readRenderTargetPixels(rt,0,0,n,n,raw);renderer.setRenderTarget(null);rt.dispose();const c=document.createElement("canvas");c.width=n;c.height=n;const ctx=c.getContext("2d")!;const converted=new Uint8ClampedArray(raw.length);for(let y=0;y<n;y++)converted.set(raw.subarray((n-1-y)*n*4,(n-y)*n*4),y*n*4);ctx.putImageData(new ImageData(converted,n,n),0,0);return c.toDataURL("image/png");
 }catch{renderer.setRenderTarget(null);return undefined}}
 const portrait=makePortrait();
 let lastW=0,lastH=0,currentAngle=0,currentFocus:V=[0,.85,.2],currentZoom=1,shadowOnce=true;
 function project(p:V):[number,number]{const v=new T.Vector3(...p).project(camera);return [(v.x*.5+.5)*100,(.5-v.y*.5)*100]}
 function render({angle=0,focus,selected,event,progress=0,reduceMotion=false,showDemoRoster=true}:RenderArgs):Marker[]{
 const w=Math.max(1,canvas.clientWidth),h=Math.max(1,canvas.clientHeight);if(w!==lastW||h!==lastH){renderer.setSize(w,h,false);lastW=w;lastH=h;camera.aspect=w/h;shadowOnce=true}
 const target=focus?roomFocus[focus]:[0,.85,.2] as V,k=reduceMotion?1:.19;currentFocus=currentFocus.map((v,i)=>v+(target[i]-v)*k) as V;const focusAngle=focus==="risk"?.72:focus==="execution"?.40:focus==="equities"?-.25:focus==="crypto"?.25:0;currentAngle+=(angle+focusAngle-currentAngle)*k;currentZoom+=((focus?0.50:1)-currentZoom)*k;
 // Fixed frontal three-quarter, perspective closer to the approved architectural reference.
 const dist=18.0*currentZoom;camera.position.set(currentFocus[0]+Math.sin(currentAngle+.04)*dist,currentFocus[1]+12.65*currentZoom,currentFocus[2]+Math.cos(currentAngle+.04)*dist);
 camera.fov=camera.aspect<1.45?38:30;camera.updateProjectionMatrix();camera.lookAt(...currentFocus);
 const markers:Marker[]=[];
 for(const [id,p] of Object.entries(roomAnchors)){const [x,y]=project(p);markers.push({id:id as Desk,kind:"desk",text:deskNames[id as Desk],x,y})}
 for(const bot of bots){const a=bot.agent;bot.group.visible=showDemoRoster;if(!showDemoRoster)continue;const [x,z]=positionFor(a,event,progress,reduceMotion);const moving=event?.agent===a.id&&!!event.destination&&!reduceMotion&&progress>0&&progress<1;bot.group.position.set(x,0,z);bot.ring.visible=a.id===selected;
 // Idle demo desk occupants sit, not animate. Actual replay movement derives only from validated event.
 const seated=!moving&&["equities","options","crypto","intelligence","lab","reconciliation","risk","execution","swarm"].includes(a.desk);
 bot.group.rotation.y=seated?(a.desk==="swarm"?Math.atan2(-x,.75-z):Math.PI+(a.desk==="equities"?-.30:a.desk==="crypto"?.30:a.desk==="risk"?-.35:a.desk==="execution"?-.22:0)):(moving?Math.atan2(event!.destination![0]-a.home[0],event!.destination![1]-a.home[1]):0);
 bot.group.position.y=seated?-.06:0;const body=bot.group.children[1];body.position.y=seated?-.16:0;
 bot.legs.forEach((l,i)=>{l.rotation.x=seated?-1.32:moving?Math.sin(progress*Math.PI*8+(i?Math.PI:0))*.42:0});
 bot.arms.forEach((a,i)=>{a.rotation.x=seated?-.68:moving?Math.sin(progress*Math.PI*8+(i?0:Math.PI))*.35:0});
 const [px,py]=project([x,seated?1.3:1.55,z]);let my=py;for(let pass=0;pass<8;pass++){if(!markers.some(m=>Math.abs(m.x-px)<7&&Math.abs(m.y-my)<3.3))break;my+=3.6}markers.push({id:a.id,kind:"agent",text:a.label,x:px,y:my});
 }
 renderer.shadowMap.needsUpdate=shadowOnce||Boolean(event?.destination&&progress>0&&progress<1);shadowOnce=false;
 renderer.render(scene,camera);canvas.dataset.renderer="three-pbr";canvas.dataset.drawCalls=String(renderer.info.render.calls);return markers;
 }
 return {render,portrait,dispose(){root.traverse(o=>{if(o instanceof T.Mesh){o.geometry.dispose()}});geom.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());textures.forEach(t=>t.dispose());renderer.dispose()}};
}

