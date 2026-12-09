/** Bound raster cost independently of physics and sensor rates. */
export function renderPixelRatio(width:number,height:number,deviceRatio:number,ceiling:number,pixelBudget:number){
 const area=Math.max(1,width)*Math.max(1,height);
 const dpr=Number.isFinite(deviceRatio)&&deviceRatio>0?deviceRatio:1;
 return Math.min(dpr,ceiling,Math.sqrt(pixelBudget/area));
}
