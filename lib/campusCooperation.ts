import type {MetricOccupancy,MetricPoint} from "./metricOccupancy";
import type {CampusBounds} from "./campusMetricWorld";
export type GroundObservationRequest=Readonly<{
 schema:"pg-campus-task/1";frame:"ece-local-metric-xz";from:"humanoid";to:"ugv";
 id:"walking-corridor";revision:1;region:Readonly<CampusBounds>;purpose:"ground-observation-only";
}>;
/** A task prior identifies where observations would help the receiver.
 * It carries no assertion that a corridor is free or safe to traverse. */
export function walkingObservationRequest(spawn:MetricPoint,bounds:CampusBounds):GroundObservationRequest|undefined{
 if(![spawn.x,spawn.z,bounds.west,bounds.east,bounds.north,bounds.south].every(Number.isFinite))return;
 const region={west:Math.max(bounds.west,spawn.x-1.2),east:Math.min(bounds.east,spawn.x+12),north:Math.max(bounds.north,spawn.z-1.2),south:Math.min(bounds.south,spawn.z+1.2)};
 if(region.west>=region.east||region.north>=region.south)return;
 return Object.freeze({schema:"pg-campus-task/1",frame:"ece-local-metric-xz",from:"humanoid",to:"ugv",id:"walking-corridor",revision:1,region:Object.freeze(region),purpose:"ground-observation-only"});
}
export function requestedRegionEvidence(map:MetricOccupancy,request:GroundObservationRequest){
 const r=request.region;
 let free=0,occupied=0,unknown=0;
 for(let z=r.north+.25;z<r.south;z+=.5)for(let x=r.west+.25;x<r.east;x+=.5){
  const c=map.cell({x,z}),state=c?map.state(c.i,c.j):"unknown";
  if(state==="free")free++;else if(state==="occupied")occupied++;else unknown++;
 }
 return {revision:map.revision,free,occupied,unknown,total:free+occupied+unknown};
}
export function validGroundMapReceipt(revision:number,observations:number,uncertaintyM:number,returned:boolean){
 return returned&&Number.isSafeInteger(revision)&&revision>=observations&&Number.isSafeInteger(observations)&&observations>=12&&Number.isFinite(uncertaintyM)&&uncertaintyM>=0&&uncertaintyM<=.25;
}
