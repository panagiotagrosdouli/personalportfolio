import type {CampusScaleMission} from "./campusScaleMission";
import type {CampusIndoorMultifloor} from "./campusIndoorMultifloor";
import type {IndoorWalkingReceipt} from "./campusIndoorHumanoid";
import {validGroundMapReceipt} from "./campusCooperation";
import {indoorLayer} from "./campusIndoorSharedMap";
type Exterior=ReturnType<CampusScaleMission["summary"]>;
/** A task-level boundary, not a spatial transform. The exterior solid shell
 * has no verified entrance or matching interior geometry. */
export function exteriorIndoorAuthorization(s:Exterior){
 if(s.mode!=="cooperative"||s.stage!=="reference-complete"||!s.aerialVerified||!s.groundReturned||s.flightContacts!==0||s.groundContacts!==0||s.actorContacts!==0||s.humanoidDistanceM<=0)return null;
 if(!validGroundMapReceipt(s.mapRevision,s.groundScans,s.groundUncertaintyM,s.groundReturned))return null;
 const aerial=s.handoffs.find(h=>h.from==="uav"&&h.to==="ugv"),ground=s.handoffs.find(h=>h.from==="ugv"&&h.to==="humanoid");
 if(!aerial||!ground||aerial.frame!=="ece-local-metric-xz"||ground.frame!==aerial.frame||aerial.revision!==s.aerialScans||aerial.observations!==s.pointVoxels||aerial.observations<=0||!Number.isFinite(aerial.uncertaintyM)||aerial.uncertaintyM<0||ground.revision!==s.mapRevision||ground.seconds<aerial.seconds||ground.seconds>s.seconds)return null;
 return {schema:"pg-campus-indoor-authorization/1" as const,seed:s.seed,scenario:s.scenario,sourceFrame:aerial.frame,destinationFrame:"synthetic-building-local-x-east-y-up-z-south" as const,spatialTransform:null,transfer:"abstract task assignment; separate simulator initialization" as const,exteriorSeconds:s.seconds,aerial:{...aerial},ground:{...ground},exteriorGaitDistanceM:s.humanoidDistanceM};
}
export type ExteriorIndoorAuthorization=NonNullable<ReturnType<typeof exteriorIndoorAuthorization>>;
export function campusChainedEvidence(source:ExteriorIndoorAuthorization,run:CampusIndoorMultifloor,walking:readonly IndoorWalkingReceipt[]){
 const indoor=run.summary();
 const ready=([0,1] as const).every(floor=>{
  const mission=floor===0?run.ground:run.upper;if(!mission)return false;
  return walking.some(r=>{
   if(r.floor!==floor||r.status!=="reference-ready"||!r.map||r.distanceM<=0||r.plantInvalidSamples!==0)return false;
   const {meta}=indoorLayer(mission,r.map.kind==="retrospective");
   return r.map.floor===meta.floor&&r.map.kind===meta.kind&&r.map.revision===meta.revision&&r.map.sourceRevision===meta.sourceRevision;
  });
 });
 return {schema:"pg-campus-chained-reference/1",scope:"Sequential task-level cooperation across separate synthetic and exterior frames; no physical entry, common spatial registration, or simultaneous three-agent dynamics",source,indoor,walking,stage:indoor.stage==="hold"?"hold":indoor.stage!=="reference-complete"?"indoor-mapping":ready?"reference-complete":"walking-reference-pending"};
}
