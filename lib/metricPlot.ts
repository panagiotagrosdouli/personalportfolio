import type {Point} from "./trajectoryDemo";
/** A metric plot uses a single pixels-per-metre scale. Include the complete
 * uncertainty discs when fitting bounds; hiding truth does not move the axes. */
export function metricPlot(history:readonly Point[],forecast:readonly Point[],truth:readonly Point[],radii:readonly number[]){
 if(forecast.length!==radii.length)throw new RangeError("Forecast and uncertainty length mismatch");
 let minX=0,maxX=0,minY=0,maxY=0;
 const include=(p:Point,r=0)=>{
  if(![p.x,p.y,r].every(Number.isFinite)||r<0)throw new RangeError("Invalid metric plot data");
  minX=Math.min(minX,p.x-r);maxX=Math.max(maxX,p.x+r);minY=Math.min(minY,p.y-r);maxY=Math.max(maxY,p.y+r);
 };
 history.forEach(p=>include(p));forecast.forEach((p,i)=>include(p,radii[i]));truth.forEach(p=>include(p));
 const left=48,right=452,top=28,bottom=284;
 const width=right-left,height=bottom-top;
 const scale=Math.min(width/Math.max(1,maxX-minX+.8),height/Math.max(1,maxY-minY+.8));
 const cx=(minX+maxX)/2,cy=(minY+maxY)/2;
 const x=(v:number)=>(left+right)/2+(v-cx)*scale,y=(v:number)=>(top+bottom)/2-(v-cy)*scale;
 const step=scale>=31?1:scale>=16?2:Math.ceil(32/scale);
 const ticks=(lo:number,hi:number)=>Array.from({length:Math.max(0,Math.floor(hi/step)-Math.ceil(lo/step)+1)},(_,i)=>(Math.ceil(lo/step)+i)*step);
 return {left,right,top,bottom,scale,x,y,xTicks:ticks(cx-width/(2*scale),cx+width/(2*scale)),yTicks:ticks(cy-height/(2*scale),cy+height/(2*scale))};
}
