import {createScene as createBasicScene,type Marker} from "./scene-basic";
import {createPbrScene} from "./scene-pbr";
export type {Marker};
export function createScene(canvas:HTMLCanvasElement){
 if(!canvas.getContext("webgl2",{alpha:true,antialias:true,preserveDrawingBuffer:true}))return createBasicScene(canvas);
 return createPbrScene(canvas);
}
