import type {FlightVector} from "./dronePhysics";

export type HoldTarget = {position:FlightVector;yaw:number};
export type HoldEstimate = {position:FlightVector;velocity:FlightVector;yaw:number;uncertaintyM:number};
const finiteVector=(v:FlightVector)=>[v.x,v.y,v.z].every(Number.isFinite);
export function holdEstimateUsable(estimate:HoldEstimate|undefined):estimate is HoldEstimate{
 return !!estimate&&finiteVector(estimate.position)&&finiteVector(estimate.velocity)&&Number.isFinite(estimate.yaw)&&Number.isFinite(estimate.uncertaintyM)&&estimate.uncertaintyM>=0&&estimate.uncertaintyM<=2&&estimate.position.y>=.7;
}
export function captureHoldTarget(estimate:HoldEstimate|undefined):HoldTarget|undefined{
 if(!holdEstimateUsable(estimate))return undefined;
 return {position:{...estimate.position},yaw:estimate.yaw};
}
/** Outer-loop position control; the existing rotor/thrust solver executes the
 * velocity request. Uses estimated pose only, never simulation truth. */
export function positionHoldCommand(target:HoldTarget,estimate:HoldEstimate|undefined){
 if(!holdEstimateUsable(estimate)||!finiteVector(target.position)||!Number.isFinite(target.yaw))return undefined;
 let x=.9*(target.position.x-estimate.position.x),z=.9*(target.position.z-estimate.position.z);
 const norm=Math.hypot(x,z);
 if(norm>1.8){x*=1.8/norm;z*=1.8/norm;}
 const y=Math.max(-.8,Math.min(.8,.9*(target.position.y-estimate.position.y)));
 return {velocityTarget:{x,y,z},yawTarget:target.yaw};
}
