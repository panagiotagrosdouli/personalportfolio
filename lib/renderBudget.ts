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
 // Under load reduce lighting/effects rather than undersample the canvas.
 // Retain the same native/high-DPI clarity floor used in research mode.
 return sharpCampusPixelRatio(width,height,dpr,1.5,constrained?160_000:420_000);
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

/** A 3× preview needs a frame below 40 ms to fit the 120 ms simulated
 * frame cap. Detect sustained pressure before reaching that ceiling. */
export function previewFrameUnderPressure(frameMs:number,accelerated:boolean){
 return Number.isFinite(frameMs)&&frameMs>(accelerated?1000/30:50);
}

/** Candidate from #246: opt out of default-framebuffer multisampling only
 * in accelerated presentation. Research contexts retain their original
 * AA request. Optical render-target dimensions and simulation are separate. */
export function previewContextAntialias(accelerated:boolean){return !accelerated;}

/** The live cinematic experience uses one visual baseline, independently of
 * the simulation clock. Measured load may still activate the ordinary shared
 * adaptive tiers; acceleration alone never selects a cheaper scene. */
export function fullCinematicDisplay(){
 return {antialias:true,powerPreference:"high-performance" as const,rasterCeiling:2,rasterBudget:4_000_000,shadows:true,shadowIntervalMs:120};
}

/** Adaptive first-visit display. The pixel budget is a soft target: retain
 * the same CSS/high-DPI clarity floor as research mode even under load.
 * Lighting and optional effects may be reduced by the caller; optical
 * sensor resolution and simulation timing are independent. */
export function automaticDisplayRatio(width:number,height:number,dpr:number,tier:DisplayTier,ceiling:number,budget:number){
 if(tier==="normal")return sharpCampusPixelRatio(width,height,dpr,ceiling,budget);
 return sharpCampusPixelRatio(width,height,dpr,Math.min(ceiling,1.5),tier==="low"?650_000:280_000);
}
