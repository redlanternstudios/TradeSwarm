import assert from "node:assert/strict";
import test from "node:test";
import {readFileSync} from "node:fs";
import {runInThisContext} from "node:vm";
import ts from "typescript";
const original=readFileSync(new URL("./scene-pbr.ts",import.meta.url),"utf8");
const room=readFileSync(new URL("./TradeRoom.tsx",import.meta.url),"utf8");
// Compile the actual source, not a copied test implementation. The pure
// framebuffer assertion is independent of Three and the DOM; other imports
// are unused with these fixture-only calls.
const {outputText}=ts.transpileModule(original,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,esModuleInterop:true}});
const module={exports:{}};
runInThisContext("(function(require,module,exports){"+outputText+"\n})")(()=>({}),module,module.exports);
const {assertHealthyRoomFrame}=module.exports;
function fixture({pixel=[22,40,18,255],width=100,height=100,lost=false}={}){
 let reads=0;
 const gl={drawingBufferWidth:width,drawingBufferHeight:height,RGBA:6408,UNSIGNED_BYTE:5121,isContextLost:()=>lost,readPixels(x,y,w,h,format,type,out){assert.ok(x>=0&&x<width&&y>=0&&y<height);assert.deepEqual([w,h,format,type],[1,1,6408,5121]);reads++;out.set(pixel)}};
 return {gl,reads:()=>reads};
}
test("failed linked shaders or lost context refuse the frame before any pixel sample",()=>{
 for(const [gl,shader] of [[fixture().gl,true],[fixture({lost:true}).gl,false]])assert.throws(()=>assertHealthyRoomFrame(gl,shader,172,true),/unavailable/);
});
test("draw metadata alone does not certify geometry: empty, black, transparent and zero draws fail",()=>{
 for(const pixel of [[0,0,0,0],[0,0,0,255],[200,200,200,0]])assert.throws(()=>assertHealthyRoomFrame(fixture({pixel}).gl,false,172,true),/frame unavailable/);
 assert.throws(()=>assertHealthyRoomFrame(fixture().gl,false,0,true),/frame unavailable/);
 assert.throws(()=>assertHealthyRoomFrame(fixture({width:0}).gl,false,172,true),/frame unavailable/);
});
test("visible framebuffer permits exactly bounded first-frame sample; no sampling on steady renders",()=>{
 const f=fixture();assert.doesNotThrow(()=>assertHealthyRoomFrame(f.gl,false,172,true));assert.equal(f.reads(),16);assertHealthyRoomFrame(f.gl,false,172,false);assert.equal(f.reads(),16);
 const basic=fixture();assertHealthyRoomFrame(basic.gl,false,null,true);assert.equal(basic.reads(),16);
});
test("supported Three shadow config and first frame proof precede marker return",()=>{
 assert.match(original,/renderer\.shadowMap\.type=T\.PCFShadowMap/);
 assert.doesNotMatch(original,/PCFSoftShadowMap/);
 assert.match(original,/renderer\.debug\.checkShaderErrors=true/);
 assert.match(original,/renderer\.debug\.onShaderError=\(\)=>\{if\(!shaderFailed\)\{canvas\.dataset\.renderFailure="shader-link"/);
 assert.match(original,/renderer\.render\(scene,camera\);\s*try\{assertHealthyRoomFrame\(gl,shaderFailed,renderer\.info\.render\.calls,!verifiedFrame\)/);
 assert.match(original,/verifiedFrame=true;delete canvas\.dataset\.renderFailure;canvas\.dataset\.frameVerified="true"/);
});
test("Floor fails visibly, discards projected labels and pauses motion without a receipt completion",()=>{
 assert.match(room,/webglcontextlost/);assert.match(room,/setSceneReady\(false\);setMarkers\(\[\]\);onPortrait\(undefined\);onFrameState\(false\)/);
 assert.match(room,/\{sceneReady&&!error&&markers\.map/);assert.match(room,/catch\{if\(frame!==undefined\)cancelAnimationFrame\(frame\);frame=undefined;failRender\(\)\}/);
 assert.match(room,/role="alert">3D rendering failed/);assert.match(room,/open=\{error\?true:undefined\}/);
 assert.match(room,/if\(!ready\)\{setPlaying\(false\);setMotionNotice\(true\)\}/);
 assert.match(room,/disabled=\{!actualDemo\|\|\(active&&!floorFrameReady\)\}/);
});

test("completion-paced drawing coalesces first resize and stale roster cannot finish a receipt",()=>{
 assert.match(room,/const schedule=\(\)=>\{if\(frame===undefined&&!failed\.current\)frame=requestAnimationFrame/);
 assert.match(room,/performance\.now\(\)-lastPaintEnd\.current<RENDER_MIN_GAP_MS/);
 assert.match(room,/lastPaintEnd\.current=performance\.now\(\);drawnWidth/);
 assert.match(room,/resize\.observe\(canvas\.current\);schedule\(\)/);
 assert.match(room,/node\.clientWidth!==drawnWidth\|\|node\.clientHeight!==drawnHeight/);
 assert.match(room,/const stale=showDemoRoster&&!isReplayCurrent\(\)/);
 assert.match(room,/showDemoRoster:showDemoRoster&&!stale/);
 assert.match(room,/if\(!stale&&showDemoRoster&&!isReplayCurrent\(\)\)\{node\.style\.visibility="hidden";setMarkers\(\[\]\);onReplayExpired\(\);return\}/);
 assert.ok(room.indexOf("if(stale)return;")<room.indexOf("onReplayStepComplete(event.id)"));
});
