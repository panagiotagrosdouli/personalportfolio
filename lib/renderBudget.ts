/** Bound raster cost independently of physics and sensor rates. */
export function renderPixelRatio(width:number,height:number,deviceRatio:number,ceiling:number,pixelBudget:number){
 const area=Math.max(1,width)*Math.max(1,height);
 const dpr=Number.isFinite(deviceRatio)&&deviceRatio>0?deviceRatio:1;
 return Math.min(dpr,ceiling,Math.sqrt(pixelBudget/area));
}

/** Architectural display raster: never upscale a sub-CSS-pixel image.
 * On high-DPI displays retain at least 1.5 samples per CSS pixel.
 * Pixel budget is a soft target here; the clarity floor takes precedence.
 * Reduce shadows, optional effects and sampling workload instead. */
export function sharpCampusPixelRatio(width:number,height:number,deviceRatio:number,ceiling:number,pixelBudget:number){
 const dpr=Number.isFinite(deviceRatio)&&deviceRatio>0?deviceRatio:1;
 return Math.max(Math.min(1.5,Math.max(1,dpr)),renderPixelRatio(width,height,dpr,ceiling,pixelBudget));
}

/** Accelerated playback only. Optical targets have independent fixed dimensions.
 * Keep the full-detail path for manual and research sessions. */
export function previewDisplayRatio(width:number,height:number,dpr:number,tier:"normal"|"low"|"essential"){
 if(tier==="normal")return sharpCampusPixelRatio(width,height,dpr,1.5,2_400_000);
 const constrained=tier==="essential";
 return Math.max(.5,renderPixelRatio(width,height,dpr,constrained?.75:1,constrained?160_000:420_000));
}

export type DisplayTier="normal"|"low"|"essential";
/** Display adaptation is monotonic for one mounted scene. The accelerated
 * preview goes directly to essential after measured load; full research
 * retains the intermediate tier. Neither changes sensor dimensions or time. */
export function nextDisplayTier(current:DisplayTier,accelerated:boolean,slowFrames:number,frameMs:number){
 if(!Number.isFinite(slowFrames)||!Number.isFinite(frameMs)||slowFrames<0||frameMs<0)return current;
 if(current==="normal"&&slowFrames>=3)return accelerated?"essential":"low";
 if(current==="low"&&slowFrames>=6&&frameMs>180)return "essential";
 return current;
}

/** Default framebuffer multisampling is expensive on constrained/software
 * renderers. Only the accelerated presentation opts out; full research
 * retains hardware AA. Sensor render targets have independent sampling. */
export function previewContextAntialias(accelerated:boolean){return !accelerated;}
