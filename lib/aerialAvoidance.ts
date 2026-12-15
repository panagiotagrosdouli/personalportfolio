import type {FlightVector} from "./dronePhysics";

export const AVOIDANCE_RANGE_M=9;
export const AVOIDANCE_SCAN_INTERVAL=.2;
export const AVOIDANCE_SECTORS=[-Math.PI/4,0,Math.PI/4] as const;
export type AvoidanceScan={time:number;heading:number;clearances:readonly [number,number,number]};
export type AvoidanceDecision={kind:"advance"|"detour-left"|"detour-right"|"hold";velocityTarget:FlightVector;clearanceM:number;requiredM:number};
const wrap=(angle:number)=>Math.atan2(Math.sin(angle),Math.cos(angle));
const finite=(v:FlightVector)=>[v.x,v.y,v.z].every(Number.isFinite);
/** Local measured-ray experiment, not a free-volume or collision-free certificate.
 * Sector samples describe only the rays observed at the last acquisition time. */
export function localAvoidance(scan:AvoidanceScan|undefined,input:{time:number;position:FlightVector;velocity:FlightVector;goal:FlightVector;uncertaintyM:number}):AvoidanceDecision{
 const {time,position,velocity,goal,uncertaintyM}=input;
 const speed=Math.hypot(velocity.x,velocity.z);
 const requiredM=1.35+Math.max(0,uncertaintyM)+speed*.35+speed*speed/(2*1.6);
 const hold=(clearanceM=0):AvoidanceDecision=>({kind:"hold",velocityTarget:{x:0,y:0,z:0},clearanceM,requiredM:Number.isFinite(requiredM)?requiredM:AVOIDANCE_RANGE_M});
 if(!finite(position)||!finite(velocity)||!finite(goal)||!Number.isFinite(time)||!Number.isFinite(uncertaintyM)||uncertaintyM<0||uncertaintyM>.65||!scan||!Number.isFinite(scan.time)||!Number.isFinite(scan.heading)||time<scan.time||time-scan.time>.45||scan.clearances.some(d=>!Number.isFinite(d)||d<0||d>AVOIDANCE_RANGE_M))return hold();
 const dx=goal.x-position.x,dz=goal.z-position.z,distance=Math.hypot(dx,dz);
 if(distance<.3)return hold(scan.clearances[1]);
 const heading=Math.atan2(dx,dz);
 if(Math.abs(wrap(heading-scan.heading))>.35)return hold();
 const [left,front,right]=scan.clearances;
 const command=(index:0|1|2,kind:AvoidanceDecision["kind"],maxSpeed:number):AvoidanceDecision=>{
  const clearance=scan.clearances[index],angle=scan.heading+AVOIDANCE_SECTORS[index];
  // Respect the braking envelope even as the last measured clearance shrinks.
  const allowed=Math.max(0,Math.sqrt(Math.max(0,2*1.6*(clearance-1.35-uncertaintyM)))-.56);
  const v=Math.min(maxSpeed,allowed,distance*.9);
  return {kind,velocityTarget:{x:v*Math.sin(angle),y:0,z:v*Math.cos(angle)},clearanceM:clearance,requiredM};
 };
 if(front>=Math.max(3,requiredM))return command(1,"advance",2);
 if(front<1.6||speed>1.5)return hold(front);
 const threshold=Math.max(3.2,requiredM+.5);
 if(left>=threshold&&left>=right)return command(0,"detour-left",1.15);
 if(right>=threshold)return command(2,"detour-right",1.15);
 return hold(front);
}
/** Deterministic crossing target in simulation coordinates; never a planner input. */
export function crossingObstacle(anchor:FlightVector,heading:number,elapsed:number):FlightVector{
 const offset=2.8*Math.cos(Math.max(0,elapsed)*.65);
 return {x:anchor.x+Math.cos(heading)*offset,y:anchor.y,z:anchor.z-Math.sin(heading)*offset};
}
