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
 private severeFrames=0;
 private lastTime=-Infinity;
 reset(){this.samples=[];this.severeFrames=0;this.lastTime=-Infinity;}
 observe(at:number,frameMs:number,quality:string|undefined,visible:boolean){
  if(!visible){this.reset();return false;}
  if(!Number.isFinite(at)||!Number.isFinite(frameMs)||frameMs<0||at<=this.lastTime)return false;
  const elapsed=at-this.lastTime;
  this.lastTime=at;
  if(quality!=="adaptive-essential"){this.samples=[];this.severeFrames=0;return false;}
  // Four frames spaced > 5/3 s apart can never coexist in a 5 s window.
  // Count uninterrupted severe intervals separately. A gap without a matching
  // frame duration is a suspension, not evidence of sustained overload.
  const continuous=elapsed<=frameMs+500;
  this.severeFrames=frameMs>=1500?(continuous?this.severeFrames+1:1):0;
  if(this.severeFrames>=AUTO_SLOW_MIN_FRAMES)return true;
  this.samples=this.samples.filter(s=>at-s.at<=AUTO_SLOW_WINDOW_MS);
  if(frameMs>AUTO_SLOW_FRAME_MS)this.samples.push({at,excess:Math.min(frameMs,1000)-50});
  // Evidence must be recent and repeated. A single stall or a background
  // tab's frame interval cannot independently trigger an interruption.
  return this.samples.length>=AUTO_SLOW_MIN_FRAMES&&this.samples.reduce((sum,s)=>sum+s.excess,0)>=AUTO_SLOW_EXCESS_MS;
 }
}
