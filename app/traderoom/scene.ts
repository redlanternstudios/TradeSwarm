import {createScene as createBasicScene,type Marker} from "./scene-basic";
import {createPbrScene} from "./scene-pbr";
import {loadRoomModels,type RoomModels} from "./assets";
export type {Marker};
export async function createScene(canvas:HTMLCanvasElement){
 if(!canvas.getContext("webgl2",{alpha:true,antialias:true,preserveDrawingBuffer:true})){canvas.dataset.authoredAssets="webgl1-fallback";return createBasicScene(canvas)}
 let models:RoomModels|undefined;try{models=await loadRoomModels()}catch{/* asset loading failure alone selects the procedural model; renderer faults stay visible */}
 return createPbrScene(canvas,models);
}
