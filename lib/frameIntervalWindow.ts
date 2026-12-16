/** Actual active visible presentation intervals; the solver's startup
 * default timestep is not a measured frame interval. Bounded rolling window. */
export class FrameIntervalWindow {
 private readonly values=new Float64Array(120);
 private next=0;
 private count=0;
 private previous:number|undefined;
 reset(){this.next=0;this.count=0;this.previous=undefined;}
 observe(now:number,active=true){
  if(!active||!Number.isFinite(now)){this.reset();return false;}
  const previous=this.previous;
  if(previous!==undefined&&now<=previous){this.reset();this.previous=now;return false;}
  this.previous=now;
  if(previous===undefined)return false;
  this.values[this.next]=now-previous;
  this.next=(this.next+1)%this.values.length;this.count=Math.min(this.count+1,this.values.length);
  return true;
 }
 summary(){
  if(!this.count)return null;
  const samples=Array.from(this.values.subarray(0,this.count)).sort((a,b)=>a-b);
  const average=samples.reduce((sum,v)=>sum+v,0)/samples.length;
  return {samples:samples.length,averageMs:average,medianMs:samples[Math.floor((samples.length-1)*.5)],p95Ms:samples[Math.floor((samples.length-1)*.95)],fps:1000/average,within60:samples.filter(v=>v<=1000/60+.1).length/samples.length,within30:samples.filter(v=>v<=1000/30+.1).length/samples.length,slowFraction:samples.filter(v=>v>50).length/samples.length};
 }
}
