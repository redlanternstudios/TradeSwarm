import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {createHash} from "node:crypto";
import {Mesh,Box3,Vector3} from "three";
import {zones,personas,personaById,personaForZone,resolvePersonaAlias,resolveFloorHit,buildFloorTwoGeometry} from "./geometry.ts";
import {ownerPreviewDecision,ownerPreviewMode,ownerPreviewPath} from "../../../lib/supabase/owner-preview.ts";
const id="00000000-0000-4000-8000-000000000001";
const ref="fictionaltestproject";
const mode=ownerPreviewMode({TRADEROOM_OWNER_PREVIEW:"true",NEXT_PUBLIC_TRADEROOM_OWNER_PREVIEW:"true",VERCEL_ENV:"preview",TRADEROOM_OWNER_USER_ID:id,TRADEROOM_OWNER_PREVIEW_PROJECT_REF:ref,NEXT_PUBLIC_SUPABASE_URL:"https://"+ref+".supabase.co",NEXT_PUBLIC_SUPABASE_ANON_KEY:"sb_publishable_fixture-only"});
const owner={id,email_confirmed_at:"2026-12-31T00:00:00Z",app_metadata:{traderoom_preview_role:"owner"}};
const route="/traderoom/floor-two";
const verify=(user,error=null)=>async()=>({user,error});
test("Floor Two is exact verified owner GET/HEAD only",async()=>{
 assert.equal(mode.kind,"owner");
 assert.equal(ownerPreviewPath(route),"read");
 for(const method of ["GET","HEAD"])assert.deepEqual(await ownerPreviewDecision(mode,route,method,verify(owner)),{kind:"next"});
 for(const method of ["POST","PATCH","DELETE","OPTIONS"])assert.deepEqual(await ownerPreviewDecision(mode,route,method,verify(owner)),{kind:"deny",status:405});
 assert.deepEqual(await ownerPreviewDecision(mode,route,"GET",verify(null)),{kind:"redirect",to:"/auth/login"});
 for(const user of [{...owner,id:"00000000-0000-4000-8000-000000000002"},{...owner,app_metadata:{},user_metadata:owner.app_metadata},{...owner,is_anonymous:true},{...owner,email_confirmed_at:null}])assert.deepEqual(await ownerPreviewDecision(mode,route,"GET",verify(user)),{kind:"deny",status:403});
 assert.deepEqual(await ownerPreviewDecision(mode,route,"GET",verify(owner,Error("fixture"))),{kind:"deny",status:403});
 assert.deepEqual(await ownerPreviewDecision({kind:"held"},route,"GET",()=>{throw Error("must not call")}),{kind:"deny",status:503});
 for(const path of [route+"/",route+"/stores",route+"/../floor",route+".png","/api/traderoom/floor-two","/traderoom//floor-two"])assert.equal(ownerPreviewPath(path),"deny");
});
test("five unique 3D zone groups, bounded geometry, static design avatars only",()=>{
 assert.deepEqual(zones.map(zone=>zone.id),["marketing","academy","stores","merch","orders"]);
 const floor=buildFloorTwoGeometry();assert.equal(floor.hitGroups.size,5);floor.root.updateMatrixWorld(true);
 for(const z of zones){const group=floor.hitGroups.get(z.id);assert.equal(group.userData.zone,z.id);let count=0;group.traverse(n=>{if(n instanceof Mesh)count++});assert.ok(count>6);
  const box=new Box3().setFromObject(group),size=box.getSize(new Vector3());assert.ok(size.x>2&&size.y>1&&size.z>2);
 }
 assert.equal(floor.root.children.filter(n=>n.name.includes("hub")).length,1);
 assert.equal(floor.root.children.filter(n=>n.userData.zone).length,5);
 let staticAvatars=0,hijabi=0,meshCount=0;floor.root.traverse(n=>{if(n instanceof Mesh)meshCount++;if(n.userData.presentationOnly){assert.equal(n.name,"Static design avatar");staticAvatars++;if(n.userData.visualHeadCovering==="hijab")hijabi++}});assert.equal(staticAvatars,7);assert.deepEqual(personas.map(p=>p.name),["Maya","Layla","Sofia","Ruby","Jasmine","Nadia","Amira"]);assert.equal(hijabi,3);assert.ok(meshCount<160,"static architecture must be batched for render");assert.equal(new Set(personas.map(p=>p.id)).size,7);assert.equal(floor.avatarGroups.size,7);
 for(const p of personas){const avatar=floor.avatarGroups.get(p.id);assert.equal(avatar.userData.designPersonaId,p.id);assert.deepEqual(resolveFloorHit(avatar.children.find(n=>n instanceof Mesh)),{kind:"persona",id:p.id});assert.equal(personaById(p.id),p);assert.equal(avatar.userData.designPersona,p.name);assert.equal(resolvePersonaAlias(p.name),p.id);assert.equal(resolvePersonaAlias("  "+p.role.toUpperCase()+"  "),p.id);assert.equal(resolvePersonaAlias(p.name+" "+p.role),p.id);assert.ok(p.role&&p.voice&&p.boundary&&p.purpose);if(p.zone!=="shared")assert.equal(personaForZone(p.zone),p)}
 for(const z of zones){const group=floor.hitGroups.get(z.id);assert.deepEqual(resolveFloorHit(group.children.find(n=>n instanceof Mesh)),{kind:"zone",id:z.id})}
 assert.equal(resolveFloorHit(floor.root),null);assert.equal(resolvePersonaAlias("unknown"),null);assert.equal(resolvePersonaAlias("Noor"),null);assert.equal(resolvePersonaAlias("Maya and Nadia"),null);floor.dispose();
});
test("source has independent server gate, no data write, owner-only navigation and accessible fallback",async()=>{
 const page=await readFile(new URL("./page.tsx",import.meta.url),"utf8"),ui=await readFile(new URL("./BeautyFloor.tsx",import.meta.url),"utf8");
 assert.match(page,/mode.kind!=="owner"/);assert.match(page,/supabase.auth.getUser\(\)/);assert.match(page,/isExactPreviewOwner\(mode,data.user\)/);
 assert.doesNotMatch(page,/getSession|\.from\(|\.rpc\(|fetch\(/);
 assert.doesNotMatch(ui,/fetch\(|supabase|\/api\//);
 assert.match(ui,/aria-pressed/);assert.match(ui,/3D rendering unavailable/);assert.match(ui,/prefetch=\{false\}/);assert.match(ui,/No verified event feed/);assert.match(ui,/STATIC DESIGN AVATARS/);assert.match(ui,/not active agents/);assert.match(ui,/aria-controls="bbr-persona-detail"/);assert.match(ui,/onClick=\{\(\)=>choosePersona\(p.id\)\}/);assert.match(ui,/aria-live="polite"/);assert.match(ui,/aria-label=\{p.name\+" — "\+p.role\+" — Held"\}/);assert.match(ui,/\{persona.role\}/);assert.match(ui,/focusPersona\(p.id\)/);assert.match(ui,/resolveFloorHit\(hit.object\)/);
 const css=await readFile(new URL("./beauty-floor.css",import.meta.url),"utf8");assert.match(css,/height:100dvh/);assert.match(css,/overflow:auto/);assert.match(css,/max-width:720px/);assert.match(css,/\.bbr-floor \.bbr-logo\{width:92px;height:86px;[^}]*background:transparent/);assert.match(ui,/beauty-by-red-workspace-rose-cherry-v3\.png/);assert.match(ui,/alt="Beauty by Red — rose and cherry workspace logo"/);assert.match(ui,/unoptimized priority/);assert.doesNotMatch(ui,/WorkspaceMonogram/);
 const logo=await readFile(new URL("./brand/beauty-by-red-logo.png",import.meta.url));
 const hash=createHash("sha1").update("blob "+logo.length+"\0").update(logo).digest("hex");assert.equal(hash,"e1c54ea64fde6a401b4f45cbe86d8b69452d78d8");
 const workspaceLogo=await readFile(new URL("./brand/beauty-by-red-workspace-rose-cherry-v3.png",import.meta.url));assert.equal(createHash("sha256").update(workspaceLogo).digest("hex"),"7daff3669ec8bdb609b6aef9f393e3cb0b2e9d638c24010759e9dbe99ae13b7e");
 assert.equal(workspaceLogo.readUInt32BE(16),1254);assert.equal(workspaceLogo.readUInt32BE(20),1254);assert.equal(workspaceLogo[25],6);
});
