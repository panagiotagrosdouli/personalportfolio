export const FRONTIER_ARRIVAL_RADIUS_M=.45;
const SETTLE_SAMPLES=3,SETTLE_SPEED_MPS=.035,SETTLE_TURN_RADPS=.08,MAX_ARRIVAL_SECONDS=5;
export type FrontierArrivalState="approach"|"settling"|"settled"|"blocked"|"timeout";
/** Require distinct post-scan observations of a stopped UGV before
 * counting a frontier. The thresholds are modeled, not hardware-certified.
 * No ground-truth pose, true velocity or occupancy oracle is supplied. */
export class CampusFrontierArrival{
 private enteredAt:number|null=null;
 private lastRevision=-1;
 private consecutive=0;
 private state:FrontierArrivalState="approach";
 reset(){this.enteredAt=null;this.lastRevision=-1;this.consecutive=0;this.state="approach";}
 observe(revision:number,time:number,distanceM:number,clear:boolean,speedMps:number,turnRadps:number):FrontierArrivalState{
  if(!Number.isSafeInteger(revision)||revision<0||![time,distanceM,speedMps,turnRadps].every(Number.isFinite)||time<0||distanceM<0)return "blocked";
  // A repeated observation must not satisfy the dwell requirement.
  if(revision<=this.lastRevision)return this.state;
  this.lastRevision=revision;
  if(distanceM<FRONTIER_ARRIVAL_RADIUS_M){
   this.enteredAt??=time;
   if(!clear){this.consecutive=0;return this.state="blocked";}
   if(time-this.enteredAt>MAX_ARRIVAL_SECONDS){this.consecutive=0;return this.state="timeout";}
   if(Math.abs(speedMps)<SETTLE_SPEED_MPS&&Math.abs(turnRadps)<SETTLE_TURN_RADPS)this.consecutive++;
   else this.consecutive=0;
   return this.state=this.consecutive>=SETTLE_SAMPLES?"settled":"settling";
  }
  this.consecutive=0;
  if(this.enteredAt!==null&&time-this.enteredAt>MAX_ARRIVAL_SECONDS)return this.state="timeout";
  return this.state="approach";
 }
}
/** Limit the requested speed before entering the arrival region, using
 * the existing illustrative .96 m/s² braking model and a full scan period
 * of latency. This is a command bound, not a physical stop guarantee. */
export function frontierApproachSpeed(distanceM:number,requestedMps:number){
 if(![distanceM,requestedMps].every(Number.isFinite)||distanceM<0||requestedMps<0)return 0;
 if(distanceM<FRONTIER_ARRIVAL_RADIUS_M)return 0;
 const a=.96,latency=.2+1/60,available=Math.max(0,distanceM-.25);
 return Math.min(requestedMps,Math.max(0,Math.sqrt((a*latency)**2+2*a*available)-a*latency));
}
