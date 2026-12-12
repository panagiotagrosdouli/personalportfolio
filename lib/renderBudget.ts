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

/** Automatic playback only. Optical targets have independent fixed dimensions.
 * Keep the full-detail path for manual and explicitly replayed sessions. */
export function previewDisplayRatio(width:number,height:number,dpr:number,tier:"normal"|"low"|"essential"){
 if(tier==="normal")return sharpCampusPixelRatio(width,height,dpr,1.5,2_400_000);
 const constrained=tier==="essential";
 return Math.max(.5,renderPixelRatio(width,height,dpr,constrained?.75:1,constrained?160_000:420_000));
}
