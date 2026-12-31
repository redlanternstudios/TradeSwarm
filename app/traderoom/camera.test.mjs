import test from 'node:test';
import assert from 'node:assert/strict';
import {cameraLerp,clampZoom,easeCamera} from './camera.ts';
test("camera interpolation reaches exact endpoint independently of frame count",()=>{
 assert.equal(cameraLerp(2.51,-.13,0),2.51);
 assert.equal(cameraLerp(2.51,-.13,1),-.13);
 assert.equal(cameraLerp(2.51,-.13,4),-.13);
 assert.equal(cameraLerp(0,2,.5),1);
 assert.equal(easeCamera(NaN),1);
});
test("zoom values are bounded and invalid gestures cannot corrupt camera",()=>{
 assert.equal(clampZoom(.1),.65);
 assert.equal(clampZoom(2),1.45);
 assert.equal(clampZoom(NaN),1);
 assert.equal(clampZoom(Infinity),1);
});
