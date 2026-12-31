import * as T from "three";
import {GLTFLoader} from "three/addons/loaders/GLTFLoader.js";
export type RoomModels = {robot:T.Object3D;workstation:T.Object3D;library:T.Object3D;architecture?:T.Object3D};
export const requiredRobotNodes=["RobotBody","RobotHead","Leg_L","Leg_R","Shin_L","Shin_R","Arm_L","Arm_R","Forearm_L","Forearm_R"] as const;
export async function loadRoomModels():Promise<RoomModels>{
 const loader=new GLTFLoader();
 const [robot,workstation,library,architecture]=await Promise.all([loader.loadAsync("/traderoom-ui/models/robot.glb"),loader.loadAsync("/traderoom-ui/models/workstation.glb"),loader.loadAsync("/traderoom-ui/models/library.glb"),loader.loadAsync("/traderoom-ui/models/architecture.glb").catch(()=>undefined)]);
 const get=(scene:T.Group,name:string)=>{const node=scene.getObjectByName(name);if(!node)throw new Error("Authored room asset lacks "+name);let meshes=0;node.traverse(o=>{if(o instanceof T.Mesh){meshes++;o.castShadow=!o.name.includes("Shell_glass")&&!o.name.includes("Shell_lamp");o.receiveShadow=true}});if(!meshes)throw new Error("Empty authored room asset "+name);return node};
 const body=get(robot.scene,"RobotRoot");for(const name of requiredRobotNodes)if(!body.getObjectByName(name))throw new Error("Robot rig lacks "+name);
 return {robot:body,workstation:get(workstation.scene,"WorkstationRoot"),library:get(library.scene,"LibraryRoot"),architecture:architecture?get(architecture.scene,"ArchitectureRoot"):undefined};
}
