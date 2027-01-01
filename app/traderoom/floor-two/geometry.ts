import * as T from "three";
// Read-only design zones; never interpret these labels as a live roster or task.
export const zones=[
 {id:"marketing",name:"SEO & Marketing",description:"Content ideas, search research and creative review.",x:-4.55,z:-2.45},
 {id:"academy",name:"Lash Academy",description:"Classic Lash Foundations · course and student-kit planning.",x:0,z:-4.6},
 {id:"stores",name:"Shopify & Etsy",description:"Draft storefront research and product planning.",x:4.55,z:-2.45},
 {id:"merch",name:"Muslim Merch Studio",description:"Concept and design review before any public output.",x:-4.55,z:3.3},
 {id:"orders",name:"Orders & Customer Care",description:"Order and customer-service workflow planning.",x:4.55,z:3.3}
] as const;
export type ZoneId=typeof zones[number]["id"];
export const zoneById=(id:ZoneId)=>zones.find(z=>z.id===id)!;
export function buildFloorTwoGeometry(){
 const root=new T.Group();root.name="By Red, LLC · Beauty by Red Floor Two";
 const materials={
  cream:new T.MeshStandardMaterial({color:0xf3e8d8,roughness:.76}),
  black:new T.MeshStandardMaterial({color:0x181617,roughness:.56}),
  brass:new T.MeshStandardMaterial({color:0xc2a06c,roughness:.46,metalness:.55}),
  ruby:new T.MeshStandardMaterial({color:0x751a31,roughness:.69}),
  white:new T.MeshStandardMaterial({color:0xfaf5ec,roughness:.65})
 };
 type Mat=keyof typeof materials;
 function box(parent:T.Group,x:number,y:number,z:number,w:number,h:number,d:number,mat:Mat){
  const mesh=new T.Mesh(new T.BoxGeometry(w,h,d),materials[mat]);mesh.position.set(x,y,z);parent.add(mesh);return mesh;
 }
 function cylinder(parent:T.Group,x:number,y:number,z:number,r:number,h:number,mat:Mat){
  const mesh=new T.Mesh(new T.CylinderGeometry(r,r,h,40),materials[mat]);mesh.position.set(x,y,z);parent.add(mesh);return mesh;
 }
 function chair(parent:T.Group,x:number,z:number,angle=0){
  const group=new T.Group();group.position.set(x,0,z);group.rotation.y=angle;parent.add(group);
  cylinder(group,0,.19,0,.17,.35,"brass");box(group,0,.42,0,.58,.16,.58,"ruby");
  box(group,0,.75,.27,.58,.53,.15,"ruby");
 }
 function desk(parent:T.Group,x:number,z:number,w=1.65){
  box(parent,x,.58,z,w,.09,.68,"black");box(parent,x,.3,z,w-.25,.55,.43,"cream");
  box(parent,x,.64,z,w,.03,.69,"brass");
 }
 function display(parent:T.Group,x:number,z:number){
  box(parent,x,.9,z,.55,.32,.06,"black");box(parent,x,.9,z-.04,.47,.25,.025,"cream");
 }
 box(root,0,-.27,0,14.2,.48,12.4,"black");box(root,0,-.005,0,14.08,.075,12.28,"brass");
 box(root,0,.045,0,13.96,.10,12.16,"cream");
 // Quiet architectural pattern rather than simulated operations.
 for(const x of [-6,-4,-2,0,2,4,6])box(root,x,.1,0,.012,.008,12.05,"brass");
 for(const z of [-5,-3,-1,1,3,5])box(root,0,.1,z,13.86,.008,.012,"brass");
 const hitGroups=new Map<ZoneId,T.Group>();
 for(const zone of zones){
  const group=new T.Group();group.name=zone.name;group.userData.zone=zone.id;
  group.position.set(zone.x,.12,zone.z);root.add(group);hitGroups.set(zone.id,group);
  const w=zone.id==="academy"?3.65:3.85,d=zone.id==="academy"?2.28:3.22;
  box(group,0,.018,0,w,.045,d,"white");box(group,0,.95,-d/2,w,1.85,.10,"cream");
  box(group,0,.97,-d/2-.07,w+.07,.05,.08,"brass");
  box(group,0,.13,d/2,w,.14,.07,"black");box(group,0,.215,d/2,w,.03,.08,"brass");
  if(zone.id==="academy"){
   for(const x of [-.93,.93]){desk(group,x,-.14,1.45);chair(group,x,.48);cylinder(group,x,.77,-.27,.16,.24,"cream");}
   box(group,0,1.32,-d/2+.07,2.62,.74,.06,"black");
   box(group,0,1.32,-d/2+.11,2.47,.58,.035,"brass");
  }else if(zone.id==="merch"){
   box(group,-1.0,.77,-.8,.045,1.36,.045,"brass");box(group,1.0,.77,-.8,.045,1.36,.045,"brass");
   box(group,0,1.43,-.8,2,.05,.05,"brass");
   for(const [i,x] of [-.7,-.25,.2,.65].entries())box(group,x,1.05,-.8,.36,.65,.12,i%2?"ruby":"black");
   desk(group,0,.64,1.70);chair(group,0,1.2);
  }else{
   desk(group,0,-.48,2.75);display(group,-.72,-.68);display(group,.72,-.68);
   chair(group,-.72,.15);chair(group,.72,.15);
   if(zone.id==="orders"||zone.id==="stores"){
    for(const x of [-1,0,1]){box(group,x,.66,-1.25,.68,1.19,.18,"black");box(group,x,.86,-1.13,.52,.09,.12,"brass");}
   }
  }
 }
 const hub=new T.Group();hub.position.set(0,.13,.62);root.add(hub);hub.name="Shared Robby PA concept hub";
 cylinder(hub,0,.12,0,1.78,.23,"black");cylinder(hub,0,.25,0,1.69,.045,"brass");
 cylinder(hub,0,.51,0,1.04,.45,"black");cylinder(hub,0,.77,0,1.13,.1,"brass");
 cylinder(hub,0,.835,0,1.05,.05,"cream");
 for(let i=0;i<4;i++){const a=i*Math.PI/2;chair(hub,Math.sin(a)*1.4,Math.cos(a)*1.4,a+Math.PI);}
 const dispose=()=>{root.traverse(node=>{if(node instanceof T.Mesh)node.geometry.dispose()});Object.values(materials).forEach(m=>m.dispose())};
 return {root,hitGroups,dispose};
}
