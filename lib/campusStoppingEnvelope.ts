import type {MetricOccupancy,MetricPoint} from "./metricOccupancy";
import type {CampusBounds} from "./campusMetricWorld";
import {withinCampusRegion} from "./campusRoutePlanner";
const BRAKE=.96,LATENCY=.125+1/60,SPEED_MARGIN=.072,RESERVE=.08;
/** Conservative direction-independent stop envelope in metres. The
 * assumed braking rate and speed margin are illustrative model inputs,
 * not a certified physical bound. The measured speed cannot be ignored
 * simply because a controller has just requested a lower speed. */
export function campusStoppingRadius(footprintM:number,measuredMps:number,requestedMps:number){
 if(![footprintM,measuredMps,requestedMps].every(Number.isFinite)||footprintM<0||footprintM>.8)return Infinity;
 const speed=Math.max(Math.abs(measuredMps)+SPEED_MARGIN,Math.abs(requestedMps));
 return footprintM+RESERVE+LATENCY*speed+speed*speed/(2*BRAKE);
}
/** Align geometric routes with the same envelope used by the controller.
 * At a modest 0.25 m/s crawl the route must still contain the stop disk.
 * This is a planning requirement, not an instruction to drive at that speed. */
export function campusPlanningRadius(footprintM:number){
 return campusStoppingRadius(footprintM,0,.25);
}
export function limitCampusStoppingSpeed(map:MetricOccupancy,position:MetricPoint,footprintM:number,measuredMps:number,requestedMps:number,bounds:CampusBounds){
 const cell=map.cell(position);
 const clear=(speed:number)=>{
  const radius=campusStoppingRadius(footprintM,measuredMps,speed);
  return !!cell&&Number.isFinite(radius)&&radius<=2&&withinCampusRegion(position,bounds,radius)&&map.clear(cell,radius);
 };
 if(!Number.isFinite(requestedMps)||!clear(0))return {speedMps:0,brakingRequired:true,limited:true};
 if(clear(requestedMps))return {speedMps:requestedMps,brakingRequired:false,limited:false};
 // Search the greatest currently permitted magnitude without reversing.
 let lo=0,hi=Math.abs(requestedMps);
 for(let i=0;i<9;i++){const mid=(lo+hi)/2;if(clear(mid))lo=mid;else hi=mid;}
 return {speedMps:Math.sign(requestedMps)*lo,brakingRequired:false,limited:true};
}
