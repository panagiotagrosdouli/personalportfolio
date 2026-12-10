/** Interleaved acquisition-order range raster: column is acquisition group,
 * row is channel, not a rectified depth image or fixed azimuth projection. */
export function summarizeAerialRanges(ranges:readonly number[]|Float32Array,maxRange:number){
  let hits=0,min=Infinity,max=0;
  const intensities=Array.from(ranges,r=>{
    if(!Number.isFinite(r)||r<=0||r>maxRange||!Number.isFinite(maxRange))return -1;
    hits++;min=Math.min(min,r);max=Math.max(max,r);
    return Math.round(255*(1-r/maxRange));
  });
  return {intensities,hits,misses:ranges.length-hits,min:hits?min:null,max:hits?max:null};
}
export function drawAerialRangeRaster(ctx:CanvasRenderingContext2D,ranges:Float32Array,channels:number,maxRange:number){
  const summary=summarizeAerialRanges(ranges,maxRange),w=ctx.canvas.width,h=ctx.canvas.height,cols=Math.ceil(ranges.length/channels);
  ctx.fillStyle="#101b22";ctx.fillRect(0,0,w,h);
  summary.intensities.forEach((value,i)=>{
    const x=Math.floor(i/channels)*w/cols,y=(i%channels)*h/channels;
    ctx.fillStyle=value<0?"#1e2c34":`rgb(${Math.round(value*.6)},${value},${value})`;
    ctx.fillRect(x,y,Math.ceil(w/cols),Math.ceil(h/channels));
  });
  ctx.canvas.dataset.validReturns=String(summary.hits);
  ctx.canvas.dataset.missedReturns=String(summary.misses);
  return summary;
}
