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
