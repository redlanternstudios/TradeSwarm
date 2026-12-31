/** Presentation-only camera helpers. Never mutate a task, trade, receipt or event. */
export function clampZoom(value:number){return Number.isFinite(value)?Math.max(.65,Math.min(1.45,value)):1}
export function easeCamera(progress:number){const t=Number.isFinite(progress)?Math.max(0,Math.min(1,progress)):1;return t*t*(3-2*t)}
export function cameraLerp(start:number,end:number,progress:number){const t=easeCamera(progress);if(t===0)return start;if(t===1)return end;return start+(end-start)*t}
