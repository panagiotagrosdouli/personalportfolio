/** Automatic presentation responsiveness guard. Frame intervals are a
 * proxy for sustained rendering load, not a measure of browser TBT.
 * Explicitly launched simulations never use this guard. */
export const AUTO_SLOW_FRAME_MS=250;
export const AUTO_SLOW_WINDOW_MS=5000;
export const AUTO_SLOW_EXCESS_MS=1800;
export const AUTO_SLOW_MIN_FRAMES=4;
type SlowSample={at:number;excess:number};
export class AutomaticPreviewLoadGuard{
 private samples:SlowSample[]=[];
 private lastTime=-Infinity;
 reset(){this.samples=[];this.lastTime=-Infinity;}
 observe(at:number,frameMs:number,quality:string|undefined,visible:boolean){
  if(!visible){this.reset();return false;}
  if(!Number.isFinite(at)||!Number.isFinite(frameMs)||frameMs<0||at<=this.lastTime)return false;
  this.lastTime=at;
  if(quality!=="adaptive-essential"){this.samples=[];return false;}
  this.samples=this.samples.filter(s=>at-s.at<=AUTO_SLOW_WINDOW_MS);
  if(frameMs>AUTO_SLOW_FRAME_MS)this.samples.push({at,excess:Math.min(frameMs,1000)-50});
  // Evidence must be recent and repeated. A single stall or a background
  // tab's frame interval cannot independently trigger an interruption.
  return this.samples.length>=AUTO_SLOW_MIN_FRAMES&&this.samples.reduce((sum,s)=>sum+s.excess,0)>=AUTO_SLOW_EXCESS_MS;
 }
}
