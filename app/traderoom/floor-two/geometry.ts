import * as T from "three";
import {mergeGeometries} from "three/addons/utils/BufferGeometryUtils.js";
// Original authored concept geometry. No fetched models, textures, portraits, or work events.
export const zones=[
 {id:"marketing",name:"SEO & Marketing",description:"Content ideas, search research and creative review.",x:-5.2,z:-2.5,rotation:.30},
 {id:"academy",name:"Lash Academy",description:"Classic Lash Foundations · course and student-kit planning.",x:0,z:-4.05,rotation:0},
 {id:"stores",name:"Shopify & Etsy",description:"Draft storefront research and product planning.",x:5.2,z:-2.5,rotation:-.30},
 {id:"merch",name:"Muslim Merch Studio",description:"Concept and design review before any public output.",x:-5.05,z:3.75,rotation:0},
 {id:"orders",name:"Orders & Customer Care",description:"Order and customer-service workflow planning.",x:5.05,z:3.75,rotation:0}
] as const;
export type ZoneId=typeof zones[number]["id"];
export const zoneById=(id:ZoneId)=>zones.find(z=>z.id===id)!;
// Role contract pinned to the approved design roster; no runtime authority is granted here.
export const personas=[
 {
  "id": "bbr-campaign-scout",
  "name": "Maya",
  "role": "Campaign Scout",
  "zone": "marketing",
  "station": "SEO & Marketing",
  "voice": "Curious, commercially alert, concise; explains what she found in plain language.",
  "purpose": "Research evidence, benchmark context, original campaign briefs, draft calendar.",
  "boundary": "No copying competitors, posting, emails, audience upload or ad spend."
 },
 {
  "id": "bbr-lash-mentor",
  "name": "Layla",
  "role": "Lash Mentor",
  "zone": "academy",
  "station": "Lash Academy",
  "voice": "Patient, precise, educational, safety first.",
  "purpose": "Approved course fact manifest, kit checklist, editable education/ebook drafts, policy/claims flags.",
  "boundary": "No fabricated qualifications, state license claims, practice advice beyond verified approved materials, or enrollments."
 },
 {
  "id": "bbr-store-steward",
  "name": "Sofia",
  "role": "Store Steward",
  "zone": "stores",
  "station": "Shopify & Etsy",
  "voice": "Meticulous, numbers-aware, organized; identifies missing facts instead of guessing.",
  "purpose": "Canonical SKU/listing drafts, inventory/freshness/cost exceptions, channel-specific fee and margin evidence.",
  "boundary": "Cannot publish prices, purchase stock, change payment settings or accept orders."
 },
 {
  "id": "bbr-merch-curator",
  "name": "Ruby",
  "role": "Merch Curator",
  "zone": "merch",
  "station": "Muslim Merch Studio",
  "voice": "Creative, culturally thoughtful, editorial rather than generic; values original design.",
  "purpose": "Original concepts, rights/provenance, design brief, POD/supplier comparison, product fit/margin proposal.",
  "boundary": "Never misappropriate religious iconography, private images or IP, make unapproved supplier orders or claim licensed assets without proof."
 },
 {
  "id": "bbr-care-concierge",
  "name": "Jasmine",
  "role": "Care Concierge",
  "zone": "orders",
  "station": "Orders & Customer Care",
  "voice": "Calm, warm, direct; resolves exceptions without promising things she cannot verify.",
  "purpose": "Authenticated order status, delivery/document checks, support reply drafts and escalation.",
  "boundary": "No customer messaging, refunds, order modification or access outside tenant."
 },
 {
  "id": "bbr-brand-guardian",
  "name": "Nadia",
  "role": "Brand Guardian",
  "zone": "shared",
  "station": "Central Robby PA hub · independent review",
  "voice": "Direct, exacting, respectful; willing to say HOLD.",
  "purpose": "Independent BBR/SightEngine facts-and-design lint, consent/rights checks, exact approval integrity, stop decisions.",
  "boundary": "Cannot approve her own draft, publish, bypass owner approval, or override a financial/privacy hold."
 },
 {
  "id": "bbr-ops-captain",
  "name": "Amira",
  "role": "Ops Captain",
  "zone": "shared",
  "station": "Central Robby PA hub · briefing and reconciliation",
  "voice": "Calm, evidence-focused, clear priorities; explains what is blocked and what's next.",
  "purpose": "Deduplicated daily five-line brief, reconciliation exceptions, queue health, handoffs and current source timestamps.",
  "boundary": "Cannot move money, authorize spending or synthesize an event."
 }
] as const;
export type PersonaId=typeof personas[number]["id"];
export const personaById=(id:PersonaId)=>personas.find(p=>p.id===id)!;
export const personaForZone=(id:ZoneId)=>personas.find(p=>p.zone===id)!;
// Presentation/routing aliases only; this does not create a runtime identity or confer authority.
export function resolvePersonaAlias(alias:string):PersonaId|null{
 const value=alias.trim().toLowerCase().replace(/\s+/g," ");
 const matches=personas.filter(p=>[p.name,p.role,p.name+" "+p.role].some(x=>x.toLowerCase()===value));
 return matches.length===1?matches[0].id:null;
}
export function resolveFloorHit(object:T.Object3D):{kind:"persona";id:PersonaId}|{kind:"zone";id:ZoneId}|null{
 let node:T.Object3D|null=object;
 while(node){
  const persona=personas.find(p=>p.id===node?.userData.designPersonaId);
  if(persona)return {kind:"persona",id:persona.id};
  const zone=zones.find(z=>z.id===node?.userData.zone);
  if(zone)return {kind:"zone",id:zone.id};
  node=node.parent;
 }
 return null;
}
export function buildFloorTwoGeometry(){
 const root=new T.Group();root.name="By Red, LLC · Beauty by Red Floor Two";
 const textures:T.Texture[]=[]; const extraMaterials:T.Material[]=[]; const cache=new Map<string,T.BufferGeometry>();
 const geo=<G extends T.BufferGeometry>(key:string,make:()=>G)=>{let g=cache.get(key);if(!g){g=make();cache.set(key,g)}return g as G};
 const texture=(w:number,h:number,paint:(ctx:CanvasRenderingContext2D)=>void)=>{
  if(typeof document==="undefined")return null;
  const canvas=document.createElement("canvas");canvas.width=w;canvas.height=h;
  const ctx=canvas.getContext("2d");if(!ctx)return null;paint(ctx);
  const t=new T.CanvasTexture(canvas);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;textures.push(t);return t;
 };
 let seed=723;const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
 const marble=texture(512,512,c=>{
  c.fillStyle="#e7d5c0";c.fillRect(0,0,512,512);
  for(let i=0;i<45;i++){const x=random()*700-100,y=random()*700-100; c.strokeStyle=i%3?"rgba(125,86,63,.12)":"rgba(255,255,255,.30)";c.lineWidth=random()*2+.4;c.beginPath();c.moveTo(x,y);c.bezierCurveTo(x+30,y-100,x+160,y+80,x+260,y-130);c.stroke()}
 });if(marble){marble.wrapS=marble.wrapT=T.RepeatWrapping;marble.repeat.set(3,3)}
 const materials={
  cream:new T.MeshStandardMaterial({color:0xe6d1bb,roughness:.65}),
  marble:new T.MeshStandardMaterial({color:0xf3e9dc,map:marble,roughness:.35}),
  black:new T.MeshStandardMaterial({color:0x141214,roughness:.36}),
  dark:new T.MeshStandardMaterial({color:0x302828,roughness:.65}),
  brass:new T.MeshStandardMaterial({color:0xd3aa62,roughness:.29,metalness:.65}),
  ruby:new T.MeshStandardMaterial({color:0x74112b,roughness:.73}),
  white:new T.MeshStandardMaterial({color:0xfff0de,roughness:.46}),
  glow:new T.MeshStandardMaterial({color:0xffd596,emissive:0xffa548,emissiveIntensity:1.45,roughness:.4}),
  plant:new T.MeshStandardMaterial({color:0x304820,roughness:.82,side:T.DoubleSide}),
  leaf:new T.MeshStandardMaterial({color:0x54702c,roughness:.79,side:T.DoubleSide}),
  tan:new T.MeshStandardMaterial({color:0xc19a70,roughness:.9}),
  red:new T.MeshStandardMaterial({color:0xaa1636,roughness:.75}),
  skinWarm:new T.MeshStandardMaterial({color:0xb88158,roughness:.81}),
  skinDeep:new T.MeshStandardMaterial({color:0x754832,roughness:.81}),
  skinLight:new T.MeshStandardMaterial({color:0xe1b995,roughness:.81}),
  scarf:new T.MeshStandardMaterial({color:0xbfa18b,roughness:.9})
 };
 type Mat=keyof typeof materials;
 function mesh(parent:T.Group,g:T.BufferGeometry,x:number,y:number,z:number,mat:Mat){
  const m=new T.Mesh(g,materials[mat]);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;
 }
 function box(parent:T.Group,x:number,y:number,z:number,w:number,h:number,d:number,mat:Mat){return mesh(parent,geo("box:"+[w,h,d],()=>new T.BoxGeometry(w,h,d)),x,y,z,mat)}
 function cylinder(parent:T.Group,x:number,y:number,z:number,r:number,h:number,mat:Mat){return mesh(parent,geo("cyl:"+[r,h],()=>new T.CylinderGeometry(r,r,h,32)),x,y,z,mat)}
 function sphere(parent:T.Group,x:number,y:number,z:number,r:number,mat:Mat){return mesh(parent,geo("sphere:"+r,()=>new T.SphereGeometry(r,14,9)),x,y,z,mat)}
 function curve(parent:T.Group,r:number,start:number,end:number,y:number,h:number,thickness:number,mat:Mat){
  const s=new T.Shape(),n=30;
  for(let i=0;i<=n;i++){const a=start+(end-start)*i/n;const x=Math.cos(a)*r,z=Math.sin(a)*r;if(i===0)s.moveTo(x,-z);else s.lineTo(x,-z)}
  for(let i=n;i>=0;i--){const a=start+(end-start)*i/n;s.lineTo(Math.cos(a)*(r-thickness),-Math.sin(a)*(r-thickness))}
  s.closePath();const g=new T.ExtrudeGeometry(s,{depth:h,bevelEnabled:false});cache.set("curve:"+cache.size,g);
  const m=mesh(parent,g,0,y,0,mat);m.rotation.x=-Math.PI/2;return m;
 }
 function platform(parent:T.Group,w:number,d:number,y:number,h:number,mat:Mat){
  const r=.48;const s=new T.Shape();s.moveTo(-w/2+r,-d/2);s.lineTo(w/2-r,-d/2);s.quadraticCurveTo(w/2,-d/2,w/2,-d/2+r);
  s.lineTo(w/2,d/2-r);s.quadraticCurveTo(w/2,d/2,w/2-r,d/2);s.lineTo(-w/2+r,d/2);s.quadraticCurveTo(-w/2,d/2,-w/2,d/2-r);
  s.lineTo(-w/2,-d/2+r);s.quadraticCurveTo(-w/2,-d/2,-w/2+r,-d/2);
  const g=geo("platform:"+[w,d,h],()=>new T.ExtrudeGeometry(s,{depth:h,bevelEnabled:false,curveSegments:10}));
  const m=mesh(parent,g,0,y,0,mat);m.rotation.x=-Math.PI/2;return m;
 }
 function sign(parent:T.Group,label:string,x:number,y:number,z:number,w:number,h:number,subtitle?:string){
  box(parent,x,y,z,w+.13,h+.12,.13,"brass");box(parent,x,y,z+.08,w,h,.08,"black");
  const t=texture(1024,256,c=>{
   c.fillStyle="#171315";c.fillRect(0,0,1024,256);c.strokeStyle="#cbad76";c.lineWidth=6;c.strokeRect(10,10,1004,236);
   c.textAlign="center";c.textBaseline="middle";c.fillStyle="#f8e8d4";c.font="bold 86px Georgia";c.fillText(label,512,subtitle?103:130,958);
   if(subtitle){c.font="bold 36px Arial";c.fillStyle="#dab982";c.fillText(subtitle,512,187,920)}
  });if(t){const m=new T.MeshBasicMaterial({map:t});extraMaterials.push(m);const labelMesh=new T.Mesh(new T.PlaneGeometry(w-.035,h-.035),m);cache.set("sign:"+cache.size,labelMesh.geometry);labelMesh.position.set(x,y,z+.135);parent.add(labelMesh)}
 }
 function plant(parent:T.Group,x:number,z:number,scale=1){
  const g=new T.Group();g.position.set(x,0,z);g.scale.setScalar(scale);parent.add(g);
  cylinder(g,0,.23,0,.23,.46,"brass");cylinder(g,0,.466,0,.25,.045,"dark");cylinder(g,0,.7,0,.025,.7,"tan");
  for(let i=0;i<13;i++){const a=i*2.4;const m=sphere(g,Math.sin(a)*(.16+(i%3)*.08),.87+(i%5)*.075,Math.cos(a)*(.16+(i%3)*.08),.10,i%3===0?"leaf":"plant");m.scale.set(1.15,2.25,.42);m.rotation.set(.45*Math.sin(a),a,.55*Math.cos(a))}
 }
 function bouquet(parent:T.Group,x:number,y:number,z:number){cylinder(parent,x,y+.12,z,.13,.24,"brass");for(let i=0;i<7;i++){const a=i*Math.PI*2/7;sphere(parent,x+Math.cos(a)*.13,y+.33+(i%2)*.035,z+Math.sin(a)*.13,.11,"red")}}
 function chair(parent:T.Group,x:number,z:number,angle=0){
  const g=new T.Group();g.position.set(x,0,z);g.rotation.y=angle;parent.add(g);
  cylinder(g,0,.21,0,.06,.36,"brass");
  for(let i=0;i<4;i++){const foot=box(g,0,.045,0,.43,.052,.055,"brass");foot.rotation.y=i*Math.PI/4}
  const seat=box(g,0,.46,0,.61,.17,.57,"ruby");seat.rotation.x=.03;
  const back=box(g,0,.77,.27,.62,.52,.14,"ruby");back.rotation.x=-.12;
  for(const s of [-1,1]){box(g,s*.32,.58,.02,.075,.08,.47,"brass");box(g,s*.31,.52,.08,.06,.14,.075,"ruby")}
 }
 function desk(parent:T.Group,x:number,z:number,w=1.65,d=.70){
  box(parent,x,.34,z,w-.10,.63,d-.13,"black");box(parent,x,.064,z,w,.075,d,"brass");
  box(parent,x,.67,z,w+.06,.075,d+.06,"marble");box(parent,x,.71,z,w+.04,.033,d+.04,"brass");
  for(const s of [-1,1])box(parent,x+s*(w/2-.1),.35,z+d*.49,.027,.55,.035,"brass");
 }
 function screen(parent:T.Group,x:number,z:number,kind:"design"|"shop"|"empty"){
  box(parent,x,.79,z,.24,.13,.10,"black");box(parent,x,.90,z,.69,.43,.055,"black");
  const t=texture(256,144,c=>{c.fillStyle="#f4ede3";c.fillRect(0,0,256,144);c.fillStyle="#3e212b";c.fillRect(0,0,256,14);c.fillStyle="#c3a275";c.fillRect(8,22,62,114);
   if(kind==="shop"){for(let i=0;i<4;i++){c.fillStyle=i%2?"#8a263d":"#d3b794";c.fillRect(80+(i%2)*82,24+Math.floor(i/2)*53,70,44)}}
   else if(kind==="design"){c.fillStyle="#bfb0a3";c.fillRect(83,27,155,45);for(let i=0;i<4;i++){c.fillStyle="#c6b6ad";c.fillRect(86,82+i*12,126-i*14,5)}}
   else {c.fillStyle="#6f5d55";c.fillRect(96,62,132,12)}
  });if(t){const m=new T.MeshBasicMaterial({map:t});extraMaterials.push(m);const pane=new T.Mesh(new T.PlaneGeometry(.62,.36),m);cache.set("screen:"+cache.size,pane.geometry);pane.position.set(x,.90,z+.032);parent.add(pane)}
  box(parent,x,.73,z+.27,.45,.025,.17,"dark");
 }
 function shelving(parent:T.Group,x:number,z:number,w:number,kind:"bottles"|"boxes"|"folds"){
  box(parent,x,1.03,z,w,1.85,.34,"black");
  for(const y of [.23,.74,1.25,1.76]){
   box(parent,x,y,z+.07,w,.055,.52,"brass");box(parent,x,y+.035,z+.08,w-.05,.043,.46,"dark");
   if(y>1.3)continue;
   for(let i=0;i<4;i++){const px=x+(i-1.5)*(w-.24)/4;
    if(kind==="bottles"){cylinder(parent,px,y+.17,z+.25,.078,.25,i%2?"white":"tan");cylinder(parent,px,y+.31,z+.25,.042,.065,"black")}
    else if(kind==="folds"){for(let j=0;j<3;j++)box(parent,px,y+.075+j*.055,z+.17,.22,.05,.28,i%2?"black":"white")}
    else{box(parent,px,y+.16,z+.15,.24,.24,.30,"tan");box(parent,px,y+.285,z+.15,.035,.012,.31,"white")}
   }
  }
  for(const s of [-1,1])box(parent,x+s*w/2,1.02,z+.12,.055,1.91,.38,"brass");
 }
 function archMirror(parent:T.Group,x:number,z:number){
  const shape=new T.Shape();shape.moveTo(-.36,0);shape.lineTo(-.36,.66);shape.absarc(0,.66,.36,Math.PI,0,true);shape.lineTo(.36,0);shape.closePath();
  const g=new T.ShapeGeometry(shape,24);cache.set("mirror:"+cache.size,g);mesh(parent,g,x,1.02,z,"glow");
  const inside=new T.Shape();inside.moveTo(-.30,.045);inside.lineTo(-.30,.66);inside.absarc(0,.66,.30,Math.PI,0,true);inside.lineTo(.30,.045);inside.closePath();
  const ig=new T.ShapeGeometry(inside,24);cache.set("mirrorin:"+cache.size,ig);mesh(parent,ig,x,1.02,z+.014,"dark");
 }
 // Static professional avatar studies: all women, mixed hijab and non-hijab.
 // These never represent authenticated staff, live duties, or fabricated events.
 function idleAvatar(parent:T.Group,x:number,z:number,variant:number){
  const g=new T.Group();g.name="Static design avatar";g.userData.presentationOnly=true;g.userData.designPersona=personas[variant].name;g.userData.designPersonaId=personas[variant].id;g.position.set(x,.075,z);g.rotation.y=(variant%3-1)*.38;parent.add(g);
  const skin:Mat=(["skinWarm","skinDeep","skinLight"] as const)[variant%3];const hijab=variant===0||variant===3||variant===5;
  g.userData.visualHeadCovering=hijab?"hijab":"uncovered";
  const garment:Mat=variant%4===2?"dark":"black";const scarf:Mat=variant%2?"scarf":"black";
  const torso=sphere(g,0,1.02,0,.21,garment);torso.scale.set(1.08,1.62,.61);
  const hips=sphere(g,0,.70,0,.19,garment);hips.scale.set(1.02,.80,.70);
  for(const side of [-1,1]){
   const leg=cylinder(g,side*.091,.37,0,.088,.61,garment);leg.scale.z=.82;
   const foot=sphere(g,side*.091,.055,.047,.092,"black");foot.scale.set(.92,.48,1.49);
   const arm=cylinder(g,side*.248,.96,.016,.064,.44,garment);arm.rotation.z=side*.13;
   const hand=sphere(g,side*.275,.70,.022,.058,skin);hand.scale.set(.80,1.32,.78);
  }
  const neck=cylinder(g,0,1.31,0,.071,.14,skin);
  const head=sphere(g,0,1.51,.018,.145,skin);head.scale.set(.86,1.17,.91);
  if(hijab){
   const hood=sphere(g,0,1.54,-.033,.17,scarf);hood.scale.set(.96,1.16,.83);
   const face=sphere(g,0,1.50,.083,.128,skin);face.scale.set(.82,1.12,.68);
   const wrap=sphere(g,0,1.30,-.013,.133,scarf);wrap.scale.set(1.40,.73,.83);
   const drape=sphere(g,.06,1.15,-.064,.17,scarf);drape.scale.set(.68,1.14,.45);
  }else{
   const hair=sphere(g,0,1.58,-.036,.157,variant%2?"dark":"black");hair.scale.set(.95,.95,.85);
   if(variant%2){const bun=sphere(g,0,1.61,-.165,.085,"black");bun.scale.set(1,1,1.13)}
   else{const hairBack=sphere(g,0,1.45,-.094,.16,"dark");hairBack.scale.set(.88,1.43,.56)}
  }
  for(const side of [-1,1]){const eye=sphere(g,side*.041,1.53,hijab ? .161 : .141,.011,"black");eye.scale.set(1.35,.65,.60)}
  const nose=sphere(g,0,1.492,hijab ? .172 : .157,.023,skin);nose.scale.set(.59,.90,.73);
  const mouth=box(g,0,1.451,hijab ? .166 : .144,.039,.008,.009,"ruby");
  // Jacket lapels and understated gold detail; non-hijabi and hijabi avatars receive equally professional attire.
  for(const side of [-1,1]){const lapel=box(g,side*.05,1.16,.119,.024,.19,.015,"dark");lapel.rotation.z=side*.20}
  cylinder(g,.085,1.08,.139,.015,.013,"brass").rotation.x=Math.PI/2;
  return g;
 }
 function facade(group:T.Group,w:number,d:number,name:string,height=3.0){
  const back=-d/2;box(group,0,height/2,back,w,height,.16,"cream");
  for(let i=0;i<Math.floor(w/.15);i++){const x=-w/2+.1+i*.15;box(group,x,height/2,back+.10,.022,height-.2,.065,"tan")}
  box(group,0,height-.17,back+.08,w,.27,.30,"marble");
  box(group,0,height-.35,back+.27,w-.18,.037,.055,"glow");
  for(const s of [-1,1]){box(group,s*(w/2-.10),height/2,back+.29,.23,height,.56,"cream");box(group,s*(w/2-.10),height/2,back+.59,.043,height-.12,.035,"glow")}
  sign(group,name,0,height-.60,back+.48,w-.38,.60);
  for(const s of [-1,1]){box(group,s*(w/2-.1),.35,0,.14,.57,d,"cream");box(group,s*(w/2-.1),.65,0,.20,.08,d,"marble");box(group,s*(w/2-.1),.575,0,.035,.037,d-.12,"glow")}
 }
 // Sculpted floor profile around a common open center. Architectural tiers carry
 // physical signs and separate five operational zones, not extra desks.
 platform(root,17.4,12.3,-.37,.33,"black");platform(root,17.32,12.20,-.045,.06,"brass");platform(root,17.13,12.02,.015,.11,"marble");
 const backWall=new T.Group();backWall.position.set(0,.12,-2.80);root.add(backWall);backWall.name="Beauty by Red architectural crown";
 curve(backWall,3.65,Math.PI*1.12,Math.PI*1.88,0,3.55,.22,"cream");
 curve(backWall,3.75,Math.PI*1.12,Math.PI*1.88,3.55,.12,.40,"marble");
 curve(backWall,3.49,Math.PI*1.13,Math.PI*1.87,3.35,.055,.07,"glow");
 // Crown panel is visually higher than the academy fascia, toward the back.
 sign(root,"BEAUTY BY RED",0,3.77,-6.03,4.50,.77,"FLOOR TWO");
 const hitGroups=new Map<ZoneId,T.Group>();
 for(const zone of zones){
  const group=new T.Group();group.name=zone.name;group.userData.zone=zone.id;
  group.position.set(zone.x,.14,zone.z);group.rotation.y=zone.rotation;root.add(group);hitGroups.set(zone.id,group);
  const w=zone.id==="academy"?4.40:4.65,d=zone.id==="academy"?3.16:3.55;
  platform(group,w,d,.0,.08,"marble");
  const h=zone.id==="academy"?3.0:2.70;facade(group,w,d,zone.name.toUpperCase(),h);
  if(zone.id==="academy"){
   for(const x of [-.92,0,.92])archMirror(group,x,-d/2+.35);
   shelving(group,-1.76,-d/2+.28,.78,"bottles");shelving(group,1.76,-d/2+.28,.78,"bottles");
   desk(group,0,.34,2.78,.94);for(const x of [-.92,.92])chair(group,x,1.05);
   // Course equipment concepts, not real inventory or active student/agent.
   cylinder(group,0,.80,.33,.17,.15,"tan");const head=sphere(group,0,1.08,.33,.19,"tan");head.scale.set(.84,1.18,.8);
   for(const x of [-.95,-.62,.62,.95]){box(group,x,.76,.30,.22,.06,.32,"black");for(let i=0;i<3;i++)box(group,x-.06+i*.06,.8,.30,.018,.015,.23,"white")}
   bouquet(group,1.27,.73,.42);
  }else if(zone.id==="merch"){
   for(const side of [-1,1])box(group,side*1.75,.85,-.97,.06,1.48,.06,"brass");
   box(group,0,1.57,-.97,3.5,.07,.06,"brass");
   for(let i=0;i<9;i++){const x=-1.50+i*.34;const shape=new T.Shape();shape.moveTo(-.14,0);shape.lineTo(-.10,.72);shape.lineTo(-.17,.78);shape.lineTo(-.12,.93);shape.lineTo(.12,.93);shape.lineTo(.17,.78);shape.lineTo(.10,.72);shape.lineTo(.14,0);shape.closePath();
    const g=new T.ExtrudeGeometry(shape,{depth:.075,bevelEnabled:false});cache.set("garment:"+i,g);mesh(group,g,x,.55,-.90,i%4===0?"white":"black");
   }
   shelving(group,1.54,-1.33,1.03,"folds");
   desk(group,0,.59,2.84,.93);for(let i=0;i<5;i++){const x=(i-2)*.39;cylinder(group,x,.85,.55,.105,.24,"white");const ring=mesh(group,geo("mug-handle",()=>new T.TorusGeometry(.062,.016,7,15)),x+.117,.87,.55,"white");ring.rotation.y=Math.PI/2;box(group,x,.86,.655,.05,.07,.012,"red")}
   bouquet(group,1.20,.73,.60);
  }else if(zone.id==="orders"){
   shelving(group,.87,-1.3,2.06,"boxes");desk(group,-1.05,.2,1.3);screen(group,-1.15,.05,"empty");chair(group,-1.1,.83);
   desk(group,.93,.73,2.05,.86);for(const [x,y,z] of [[.45,.88,.62],[1.18,.88,.65],[.45,1.12,.62]]){box(group,x,y,z,.38,.23,.34,"tan");box(group,x,y+.12,z,.035,.013,.35,"white")}bouquet(group,-.05,.73,.24);
  }else{
   const kind=zone.id==="stores"?"shop":"design";
   shelving(group,-1.33,-1.30,1.14,zone.id==="stores"?"boxes":"bottles");shelving(group,1.33,-1.30,1.14,"bottles");
   desk(group,0,.15,3.36,.88);screen(group,-1.09,-.10,kind);screen(group,1.12,-.10,kind);chair(group,-1.04,.83);chair(group,1.07,.83);bouquet(group,0,.72,.14);
  }
  plant(group,-w/2+.40,1.18,.81);plant(group,w/2-.40,1.18,.81);
  idleAvatar(group,zone.id==="academy"?1.63:-1.64,zone.id==="academy"?.65:.62,zones.indexOf(zone));
 }
 const hub=new T.Group();hub.position.set(0,.15,.85);root.add(hub);hub.name="Shared Robby PA concept hub";
 cylinder(hub,0,.02,0,2.22,.09,"brass");cylinder(hub,0,.085,0,2.16,.09,"marble");
 curve(hub,2.50,Math.PI*1.01,Math.PI*1.99,.02,1.27,.19,"black");
 curve(hub,2.56,Math.PI*1.01,Math.PI*1.99,1.29,.10,.32,"marble");
 curve(hub,2.30,Math.PI*1.02,Math.PI*1.98,.22,.055,.075,"glow");
 sign(hub,"ROBBY PA",0,1.42,-2.25,2.80,.60);
 cylinder(hub,0,.38,0,.94,.58,"black");cylinder(hub,0,.67,0,1.20,.11,"brass");cylinder(hub,0,.75,0,1.17,.085,"black");bouquet(hub,0,.80,0);
 for(let i=0;i<4;i++){const a=Math.PI/4+i*Math.PI/2;chair(hub,Math.sin(a)*1.61,Math.cos(a)*1.61,a+Math.PI)}
 idleAvatar(hub,-1.64,.28,5);idleAvatar(hub,1.68,.28,6);
 // Private, physically closed entrance between the front rooms. No fake access events.
 for(const x of [-.85,.85]){box(root,x,.65,5.54,.30,1.08,.48,"black");box(root,x,1.21,5.54,.33,.05,.52,"brass");box(root,x,.69,5.79,.045,.58,.02,"red")}
 const ropeCurve=new T.QuadraticBezierCurve3(new T.Vector3(-.68,.94,5.65),new T.Vector3(0,.42,5.65),new T.Vector3(.68,.94,5.65));
 const ropeGeo=new T.TubeGeometry(ropeCurve,24,.045,8,false);cache.set("entryrope",ropeGeo);mesh(root,ropeGeo,0,0,0,"ruby");
 // Batch static architecture by material, retaining five raycast groups and individual static avatar groups. No animation or operational changes.
 const batch=(group:T.Group,reserve:(n:T.Object3D)=>boolean)=>{
  group.updateMatrixWorld(true);const inv=group.matrixWorld.clone().invert();const sets=new Map<T.Material,T.Mesh[]>();
  const collect=(n:T.Object3D)=>{if(n!==group&&reserve(n))return;if(n instanceof T.Mesh&&!Array.isArray(n.material)){const list=sets.get(n.material)||[];list.push(n);sets.set(n.material,list)}for(const child of n.children)collect(child)};collect(group);
  for(const [material,meshes] of sets){if(meshes.length<2)continue;const geoms=meshes.map(m=>{const original=m.geometry.index?m.geometry.toNonIndexed():m.geometry.clone();original.applyMatrix4(inv.clone().multiply(m.matrixWorld));return original});const merged=mergeGeometries(geoms,false);geoms.forEach(x=>x.dispose());if(!merged)continue;cache.set("batch:"+cache.size,merged);const mesh=new T.Mesh(merged,material);mesh.castShadow=true;mesh.receiveShadow=true;group.add(mesh);meshes.forEach(m=>m.removeFromParent())}
 };
 const avatarGroups=new Map<PersonaId,T.Group>();const avatars:T.Group[]=[];root.traverse(n=>{if(n instanceof T.Group&&n.userData.presentationOnly){avatars.push(n);avatarGroups.set(n.userData.designPersonaId,n)}});
 for(const avatar of avatars)batch(avatar,()=>false);
 for(const group of hitGroups.values())batch(group,n=>Boolean(n.userData.presentationOnly));
 batch(hub,n=>Boolean(n.userData.presentationOnly));
 batch(root,n=>n===hub||Boolean(n.userData.zone));
 const dispose=()=>{cache.forEach(g=>g.dispose());Object.values(materials).forEach(m=>m.dispose());extraMaterials.forEach(m=>m.dispose());textures.forEach(t=>t.dispose())};
 return {root,hitGroups,avatarGroups,dispose};
}
