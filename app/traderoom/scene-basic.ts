import {cameraLerp,clampZoom} from "./camera";
import {agents,deskNames,positionFor,poseFor,type AgentId,type Desk,type FloorEvent,type RenderAgent} from "./model";
type V=[number,number,number];
type M=Float32Array;
type Mesh={buffer:WebGLBuffer;count:number};
type Color=[number,number,number];
type Object3={mesh:Mesh;matrix:M;color:Color};
export type Marker={id:string;kind:"desk"|"agent";text:string;x:number;y:number};
const col=(s:string):Color=>[parseInt(s.slice(1,3),16)/255,parseInt(s.slice(3,5),16)/255,parseInt(s.slice(5,7),16)/255];
const subtract=(a:V,b:V):V=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
const cross=(a:V,b:V):V=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const norm=(a:V):V=>{const l=Math.hypot(...a)||1;return [a[0]/l,a[1]/l,a[2]/l]};
const dot=(a:V,b:V)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
function look(eye:V,target:V):M{const z=norm(subtract(eye,target)),x=norm(cross([0,1,0],z)),y=cross(z,x);return new Float32Array([x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-dot(x,eye),-dot(y,eye),-dot(z,eye),1])}
function ortho(w:number,h:number):M{return new Float32Array([2/w,0,0,0,0,2/h,0,0,0,0,-2/100,0,0,0,-1,1])}
function multiply(a:M,b:M):M{const out=new Float32Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++)for(let k=0;k<4;k++)out[c*4+r]+=a[k*4+r]*b[c*4+k];return out}
function transform(x:number,y:number,z:number,sx:number,sy:number,sz:number,ry=0):M{const c=Math.cos(ry),s=Math.sin(ry);return new Float32Array([c*sx,0,-s*sx,0,0,sy,0,0,s*sz,0,c*sz,0,x,y,z,1])}
const P={stone:"#b9a98b",cream:"#f0e1c3",dark:"#102c24",forest:"#24463a",green:"#456b54",gold:"#d7ac62",led:"#ffdf89",black:"#131d1b",screen:"#10241f",mid:"#725b3e",wood:"#b38f64",light:"#e4d1b1"};
const deskMarkers:Record<Desk,V>={intelligence:[0,2.75,-5.55],equities:[-4.8,2.0,-3.3],options:[-.1,2.1,-3.3],crypto:[4.7,2.0,-3.3],swarm:[0,.25,2.45],risk:[5.65,1.85,-.9],execution:[5.65,1.60,2.6],lab:[-4.9,1.7,2.4],reconciliation:[1.85,1.60,3.75]};
export function createScene(canvas:HTMLCanvasElement,roster:readonly RenderAgent[]=agents){
 const context=canvas.getContext("webgl",{alpha:true,antialias:true,preserveDrawingBuffer:true});if(!context)return null; const gl=context;
 const shader=(type:number,source:string)=>{const object=gl.createShader(type)!;gl.shaderSource(object,source);gl.compileShader(object);if(!gl.getShaderParameter(object,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(object)||"Shader failed");return object};
 const vs=shader(gl.VERTEX_SHADER,"attribute vec3 aPos;attribute vec3 aNormal;uniform mat4 uM,uVP;varying float light;void main(){vec3 scale=vec3(length(uM[0].xyz),length(uM[1].xyz),length(uM[2].xyz));vec3 n=normalize(mat3(uM)*(aNormal/(scale*scale)));light=0.53+0.47*max(dot(n,normalize(vec3(-0.45,0.95,0.7))),0.0);gl_Position=uVP*uM*vec4(aPos,1.0);}");
 const fs=shader(gl.FRAGMENT_SHADER,"precision mediump float;uniform vec3 uColor;varying float light;void main(){gl_FragColor=vec4(uColor*light,1.0);}");
 const pr=gl.createProgram()!;gl.attachShader(pr,vs);gl.attachShader(pr,fs);gl.linkProgram(pr);if(!gl.getProgramParameter(pr,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(pr)||"Program failed");gl.useProgram(pr);gl.enable(gl.DEPTH_TEST);gl.clearColor(0,0,0,0);
 const pos=gl.getAttribLocation(pr,"aPos"),normal=gl.getAttribLocation(pr,"aNormal"),mLoc=gl.getUniformLocation(pr,"uM"),vpLoc=gl.getUniformLocation(pr,"uVP"),cLoc=gl.getUniformLocation(pr,"uColor");
 const buffers:WebGLBuffer[]=[];
 function mesh(tris:V[][],round=false){const data:number[]=[];for(const t of tris){const n=norm(cross(subtract(t[1],t[0]),subtract(t[2],t[0])));for(const p of t){data.push(...p,...(round?norm(p):n))}}const buffer=gl.createBuffer()!;buffers.push(buffer);gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data),gl.STATIC_DRAW);return {buffer,count:data.length/6}}
 const vertices:V[]=[[-.5,-.5,-.5],[.5,-.5,-.5],[.5,.5,-.5],[-.5,.5,-.5],[-.5,-.5,.5],[.5,-.5,.5],[.5,.5,.5],[-.5,.5,.5]];
 const box=mesh([[4,5,6,7],[1,0,3,2],[0,4,7,3],[5,1,2,6],[3,7,6,2],[0,1,5,4]].flatMap(([a,b,c,d])=>[[vertices[a],vertices[b],vertices[c]],[vertices[a],vertices[c],vertices[d]]]));
 const sphereTris:V[][]=[],cylTris:V[][]=[]; const n=24,m=14;
 const sp=(i:number,j:number):V=>[Math.cos(i*2*Math.PI/n)*Math.sin(j*Math.PI/m)*.5,Math.cos(j*Math.PI/m)*.5,Math.sin(i*2*Math.PI/n)*Math.sin(j*Math.PI/m)*.5];
 const cp=(i:number,y:number):V=>[Math.cos(i*2*Math.PI/n)*.5,y,Math.sin(i*2*Math.PI/n)*.5];
 for(let j=0;j<m;j++)for(let i=0;i<n;i++)sphereTris.push([sp(i,j),sp(i+1,j),sp(i+1,j+1)],[sp(i,j),sp(i+1,j+1),sp(i,j+1)]);
 for(let i=0;i<n;i++)cylTris.push([cp(i,-.5),cp(i,.5),cp(i+1,.5)],[cp(i,-.5),cp(i+1,.5),cp(i+1,-.5)],[[0,.5,0],cp(i+1,.5),cp(i,.5)],[[0,-.5,0],cp(i,-.5),cp(i+1,-.5)]);
 const ball=mesh(sphereTris,true),cyl=mesh(cylTris),world:Object3[]=[];
 const add=(mesh:Mesh,color:string,x:number,y:number,z:number,sx:number,sy:number,sz:number,rotation=0)=>world.push({mesh,color:col(color),matrix:transform(x,y,z,sx,sy,sz,rotation)});
 const B=(color:string,x:number,y:number,z:number,sx:number,sy:number,sz:number,rotation=0)=>add(box,color,x,y,z,sx,sy,sz,rotation);
 const C=(color:string,x:number,y:number,z:number,sx:number,sy:number,sz:number)=>add(cyl,color,x,y,z,sx,sy,sz);
 // Layered presentation plinth and stone inlay.
 B(P.black,0,-.54,0,14.6,.26,13.2); B(P.gold,0,-.39,0,14.45,.085,13.05); B(P.dark,0,-.24,0,14.25,.22,12.85);B(P.stone,0,-.085,0,14.1,.08,12.7);B(P.forest,0,-.018,0,13.88,.045,12.48);
 for(let x=-6;x<=6;x++)B("#344d40",x,.012,0,.015,.012,12.3);
 for(let z=-6;z<=6;z++)B("#344d40",0,.012,z,13.8,.012,.015);
 for(const x of [-6.9,6.9])B(P.led,x,.04,0,.045,.055,12.38);
 for(const z of [-6.18,6.18])B(P.led,0,.04,z,13.85,.055,.045);
 // Enclosure: sandstone exterior, interior forest panels and gold cap.
 function wall(x:number,z:number,w:number,d:number,h:number){B(P.dark,x,h/2,z,w,h,d);B(P.stone,x,.14,z,w+.04,.28,d+.04);B(P.forest,x,h*.58,z,w+.035,h*.49,d+.035);B(P.cream,x,h+.035,z,w+.11,.11,d+.11);B(P.gold,x,h-.06,z,w+.04,.065,d+.04);B(P.led,x,.32,z,w+.06,.026,d+.06)}
 wall(0,-6.06,13.75,.27,2.65);wall(-6.9,-1.05,.28,10.2,1.35);wall(6.9,-2.2,.28,7.9,1.35);
 for(let x=-6;x<=6;x+=2){B(P.cream,x,1.32,-5.88,.07,2.35,.085);B(P.gold,x,1.31,-5.82,.024,2.16,.022)}
 // Global screen wall.
 B(P.dark,0,1.68,-5.86,8.2,1.62,.09);B(P.gold,0,1.68,-5.79,7.96,1.48,.04);B(P.screen,0,1.68,-5.75,7.86,1.37,.035);
 for(let i=0;i<7;i++){B("#375447",-3.35+i*1.1,1.21,-5.718,.72,.018,.018);B("#426458",-3.35+i*1.1,1.95,-5.718,.55,.018,.018)}
 // Abstract map silhouette inside the explicitly demo-only Global Intelligence wall.
 for(const [x,y,w,h] of [[-2.95,1.74,.66,.30],[-2.66,1.54,.50,.28],[-2.49,1.35,.18,.20],[-2.05,1.13,.32,.15],[-1.90,1.34,.43,.36],[-.28,1.78,.38,.24],[.02,1.59,.60,.24],[.05,1.35,.40,.30],[.86,1.84,1.24,.27],[1.68,1.71,.94,.32],[1.49,1.47,.44,.21],[2.30,1.20,.42,.23],[2.75,1.16,.47,.20]])B("#4b7763",x,y,-5.69,w,h,.025);
 for(const x of [-5.25,5.25]){B(P.gold,x,1.65,-5.83,1.92,1.50,.06);B(P.screen,x,1.65,-5.78,1.80,1.39,.045);for(let i=0;i<5;i++){B("#527561",x-.5,1.14+i*.24,-5.743,.65,.027,.016);B(P.gold,x+.53,1.14+i*.24,-5.743,.34,.021,.016)}}

 // Satellite screens show only neutral illustrative read-view segments.
 function monitor(x:number,z:number,y=1.04){B(P.mid,x,y+.12,z,.085,.24,.085);B(P.black,x,y+.31,z,.67,.42,.10);B(P.green,x,y+.31,z+.058,.57,.32,.018);B("#83a889",x-.04,y+.38,z+.074,.34,.025,.01);B("#b7a373",x-.09,y+.29,z+.074,.25,.018,.01)}
 function desk(x:number,z:number,w=1.85){B(P.black,x,.036,z,w+.35,.035,1.02);B(P.dark,x,.45,z,w,.86,.65);B(P.forest,x,.48,z+.33,w*.85,.58,.06);B(P.stone,x,.88,z,w+.20,.13,.93);B(P.wood,x,.97,z,w+.18,.055,.89);B(P.led,x,.83,z+.462,w+.06,.038,.025);for(let i=0;i<2;i++)monitor(x+(i?1:-1)*w*.22,z-.23);B(P.black,x,1.01,z+.22,.52,.02,.22)}
 function chair(x:number,z:number){C(P.black,x,.22,z,.35,.1,.35);C(P.gold,x,.38,z,.075,.27,.075);B(P.green,x,.54,z,.45,.13,.42);B(P.dark,x,.74,z+.19,.46,.4,.105);B(P.gold,x,.92,z+.19,.45,.036,.105)}
 function zone(x:number,z:number,w:number,d:number){B("#375347",x,.04,z,w,.032,d);for(const s of [-1,1]){B(P.gold,x+s*w/2,.06,z,.037,.027,d);B(P.gold,x,.06,z+s*d/2,w,.027,.037)}}
 // Three independent desks behind open walkways.
 for(const x of [-4.65,0,4.65]){zone(x,-2.75,4.2,3.08);wall(x,-4.23,4.1,.15,1.55);wall(x-2.02,-2.85,.15,2.7,.72);wall(x+2.02,-2.85,.15,2.7,.72);desk(x-.94,-3.4,1.58);desk(x+.94,-3.4,1.58);chair(x-.9,-2.55);chair(x+.9,-2.55);B(P.dark,x,1.21,-4.13,3.15,.45,.08);B(P.gold,x,1.45,-4.07,3.0,.045,.035)}
 // Global desk and central swarm council with segmented circular seats.
 desk(-1.65,-5.2,2.65);desk(1.65,-5.2,2.65);chair(-1.3,-4.45);chair(1.3,-4.45);
 C(P.gold,0,.075,.85,4.7,.06,4.7);C(P.green,0,.12,.85,4.48,.065,4.48);C(P.dark,0,.48,.85,2.7,.75,2.7);C(P.gold,0,.87,.85,3.06,.1,3.06);C(P.wood,0,.94,.85,2.97,.075,2.97);C(P.dark,0,.986,.85,1.13,.04,1.13);C(P.led,0,1.02,.85,.36,.07,.36);
 for(let i=0;i<7;i++){const a=i*Math.PI*2/7,x=Math.cos(a)*1.32,z=.85+Math.sin(a)*1.32;B(P.black,x,.999,z,.43,.045,.24,-a);const u=Math.cos(a)*1.91,v=.85+Math.sin(a)*1.91;C(P.black,u,.18,v,.42,.15,.42);C(P.green,u,.46,v,.48,.13,.48);B(P.green,u,.61,v,.45,.25,.12,-a)}
 // Risk and execution walls separated by proper gate opening.
 zone(5.5,.45,2.6,2.6);wall(5.55,-.93,2.52,.15,1.35);desk(5.55,-.1,1.65);chair(5.55,.68);B(P.led,4.16,.08,.6,.07,.05,2.5);
 zone(5.5,3.47,2.6,2.8);wall(6.82,3.47,.15,2.76,1.4);desk(5.52,3.02,1.65);chair(5.52,3.85);
 zone(-4.75,3.7,4.07,3.65);wall(-4.75,1.78,4.1,.15,1.55);desk(-5.65,2.55,1.6);desk(-3.75,2.55,1.6);chair(-5.65,3.36);chair(-3.75,3.36);
 zone(1.85,4.65,4.0,2.75);wall(1.85,6.03,4.0,.15,.70);desk(.96,4.1,1.6);desk(2.81,4.1,1.6);chair(.96,4.92);chair(2.81,4.92);
 for(const x of [-2.7,2.7])B(P.led,x,.08,.85,.045,.035,5.7);
 B(P.led,0,.08,3.05,5.4,.035,.07);B(P.led,0,.08,-.9,5.4,.035,.07);
 for(const x of [-2.65,2.65]){B(P.gold,x,.055,.85,.16,.025,5.7);B(P.led,x,.079,.85,.055,.025,5.7)}
 for(let i=0;i<28;i++){const a=i*Math.PI*2/28;B(P.dark,Math.cos(a)*2.28,.18,.85+Math.sin(a)*2.28,.30,.21,.21,-a);B(P.gold,Math.cos(a)*2.28,.30,.85+Math.sin(a)*2.28,.30,.028,.16,-a)}

 function plant(x:number,z:number){C(P.mid,x,.2,z,.52,.39,.52);C(P.dark,x,.405,z,.56,.045,.56);for(let i=0;i<6;i++){const a=i*Math.PI/3;add(ball,"#547453",x+Math.cos(a)*.18,.65+(i%2)*.09,z+Math.sin(a)*.18,.25,.47,.25)}}
 for(const [x,z] of [[-6.4,-5.5],[6.4,-5.5],[-6.35,.1],[6.45,5.6],[-6.25,5.7],[-.45,5.75]])plant(x,z);
 let vp:M=ortho(20,15), cameraAngle=.13, cameraTarget:V=[0,.7,0],cameraWidth=17.1,cameraHeight=10.5,cameraKey="",cameraStart={angle:.13,target:[0,.7,0] as V,width:17.1,height:10.5};
 function draw(obj:Object3){gl.bindBuffer(gl.ARRAY_BUFFER,obj.mesh.buffer);gl.vertexAttribPointer(pos,3,gl.FLOAT,false,24,0);gl.enableVertexAttribArray(pos);gl.vertexAttribPointer(normal,3,gl.FLOAT,false,24,12);gl.enableVertexAttribArray(normal);gl.uniformMatrix4fv(mLoc,false,obj.matrix);gl.uniform3fv(cLoc,obj.color);gl.drawArrays(gl.TRIANGLES,0,obj.mesh.count)}
 function part(mesh:Mesh,color:string,x:number,y:number,z:number,sx:number,sy:number,sz:number){draw({mesh,color:col(color),matrix:transform(x,y,z,sx,sy,sz)})}
 function robot(x:number,z:number,selected:boolean,walk:number){
 const f=selected?P.led:P.gold,s=Math.sin(walk*Math.PI*8)*.045;
 part(cyl,P.black,x,.035,z,.76,.035,.66);part(cyl,P.dark,x,.06,z,.59,.04,.59); if(selected)part(cyl,f,x,.075,z,.69,.025,.69);
 for(const n of [-1,1]){part(ball,P.gold,x+n*.13,.26+n*s,z,.18,.24,.19);part(ball,P.cream,x+n*.13,.36+n*s,z,.16,.29,.19);part(ball,P.black,x+n*.13,.13,z+.055,.24,.13,.34);part(ball,P.gold,x+n*.265,.62,z,.19,.21,.19);part(ball,P.cream,x+n*.28,.49,z+n*s,.15,.30,.17);part(ball,P.gold,x+n*.28,.35,z+n*s,.13,.13,.14)}
 part(ball,P.gold,x,.56,z,.47,.44,.33);part(ball,P.cream,x,.62,z,.41,.38,.32);part(ball,P.dark,x,.66,z+.145,.15,.12,.04);part(ball,P.led,x,.66,z+.167,.045,.045,.025);
 part(cyl,P.gold,x,.82,z,.17,.12,.17);part(ball,P.gold,x,1.015,z,.54,.50,.48);part(ball,P.cream,x,1.04,z,.50,.47,.44);part(ball,P.gold,x+.23,1.02,z,.11,.16,.16);part(ball,P.gold,x-.23,1.02,z,.11,.16,.16);part(ball,P.dark,x,1.025,z+.12,.47,.26,.27);part(ball,P.black,x,1.025,z+.147,.42,.22,.23);part(ball,"#a7efbd",x-.09,1.045,z+.223,.077,.053,.035);part(ball,"#a7efbd",x+.09,1.045,z+.223,.077,.053,.035);
 }
 function project([x,y,z]:V):[number,number]{const a=[x,y,z,1],v=[0,0,0,0];for(let i=0;i<4;i++)for(let k=0;k<4;k++)v[i]+=vp[k*4+i]*a[k];return [(v[0]/v[3]*.5+.5)*100,(.5-v[1]/v[3]*.5)*100]}
 return {
 render({angle=0,focus,selected,event,progress=0,reduceMotion=false,showDemoRoster=true,zoomScale=1,cameraProgress=1}:{angle?:number;focus?:Desk;selected:string;event?:FloorEvent;progress?:number;reduceMotion?:boolean;showDemoRoster?:boolean;zoomScale?:number;cameraProgress?:number}):Marker[]{
 const ratio=Math.min(2,window.devicePixelRatio||1),width=Math.max(1,Math.round(canvas.clientWidth*ratio)),height=Math.max(1,Math.round(canvas.clientHeight*ratio));if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height}gl.viewport(0,0,width,height);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
 const desired=focus?deskMarkers[focus]:[0,.7,0] as V,targetAngle=angle+.13,targetWidth=(focus?8.5:17.1)*clampZoom(zoomScale),targetHeight=(focus?5.5:10.5)*clampZoom(zoomScale),key=[focus||"floor",targetAngle,targetWidth].join(":");if(key!==cameraKey){cameraStart={angle:cameraAngle,target:[...cameraTarget] as V,width:cameraWidth,height:cameraHeight};cameraKey=key}const t=reduceMotion?1:cameraProgress;cameraAngle=cameraLerp(cameraStart.angle,targetAngle,t);cameraTarget=cameraStart.target.map((v,i)=>cameraLerp(v,desired[i],t)) as V;cameraWidth=cameraLerp(cameraStart.width,targetWidth,t);cameraHeight=cameraLerp(cameraStart.height,targetHeight,t);const a=cameraAngle,aspect=width/height,target=cameraTarget,viewH=Math.max(cameraHeight,cameraWidth/aspect);
 vp=multiply(ortho(viewH*aspect,viewH),look([Math.sin(a)*24+target[0],13.8+target[1],Math.cos(a)*24+target[2]],target));gl.uniformMatrix4fv(vpLoc,false,vp);world.forEach(draw);
 const markers:Marker[]=Object.entries(deskMarkers).map(([id,p])=>{const [x,y]=project(p);return {id:id as Desk,kind:"desk",text:deskNames[id as Desk],x,y}});
 for(const agent of roster){if(!showDemoRoster)continue;const [x,z]=positionFor(agent,event,progress,reduceMotion);robot(x,z,selected===agent.id,poseFor(agent,event,progress,reduceMotion)==="walk"?progress:0);const [px,py]=project([x,1.47,z]);let markerY=py;for(let pass=0;pass<8;pass++){if(!markers.some(m=>Math.abs(m.x-px)<7&&Math.abs(m.y-markerY)<3.3))break;markerY+=3.6}markers.push({id:agent.id,kind:"agent",text:agent.label,x:px,y:markerY})}
 return markers;
 },
 dispose(){buffers.forEach(b=>gl.deleteBuffer(b));gl.deleteProgram(pr);gl.deleteShader(vs);gl.deleteShader(fs)}
 };
}

