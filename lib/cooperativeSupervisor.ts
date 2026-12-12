import {NX,NY,type CampusEvidence} from "./portfolioSlam";
import type {GroundMissionEvidence} from "./autonomousGroundMission";
import type {HumanoidRoutePlan} from "./humanoidRoute";
export type CooperativeEvidence={
 version:1; aerial:"accepted"|"unavailable-or-unverified";priorCells:number;
 ground:GroundMissionEvidence["returnOutcome"];groundScans:number;groundTime:number;groundUncertaintyM?:number|null;
 humanoid:"hold"|"planned"|"executed"|"execution-unverified";reason:string;routePoints:{x:number;y:number}[];
 steps:number;plannedDistanceM:number;plannedDuration:number;
 execution?:{elapsed:number;endpointErrorM:number;steps:number;samples?:number;maxAnkleErrorM?:number;maxStanceErrorM?:number;observedStepIndices?:number};
};
export const HUMANOID_ROUTE_RESULT="pg-humanoid-route-result";
/** A new transfer must conserve every valid raw weak-prior cell and reconcile
 * the separately counted receiver payload with the sender's accepted count.
 * No inferred-free or contradictory cell may bypass this accounting. */
export function verifiedAerialAccounting(aerial:CampusEvidence|undefined,priorCells:number){
 const report=aerial?.aerialTransfer,a=report?.accounting;
 if(!report||!a||a.inputShapeValid!==true)return false;
 const counts=[priorCells,report.weakPriorCells,report.excludedPriorCells,a.rawPriorCells,a.transferredPriorCells,a.excludedUnknownCells,a.excludedAmbiguousCells,a.excludedElevatedCells,a.excludedClearanceCells];
 if(!counts.every(n=>Number.isSafeInteger(n)&&n>=0&&n<=NX*NY))return false;
 return priorCells>0&&a.transferredPriorCells===priorCells&&report.weakPriorCells===priorCells&&
  a.rawPriorCells===priorCells+report.excludedPriorCells&&
  report.excludedPriorCells===a.excludedUnknownCells+a.excludedAmbiguousCells+a.excludedElevatedCells+a.excludedClearanceCells;
}
/** The same contact, frame and registered surface-evidence contract applies
 * to prescribed cinematic surveys and independently explored missions. */
export function verifiedAerialHandoff(aerial:CampusEvidence|undefined,priorCells:number){
 const local=aerial?.localRegistration,report=aerial?.aerialTransfer,error=aerial?.landingEndpointErrorM;
 return !!aerial&&aerial.flight?.contactVerified===true&&typeof error==="number"&&Number.isFinite(error)&&error>=0&&error<=.10&&
  !!local&&local.kind==="launch-area-schematic"&&Number.isFinite(local.x)&&Number.isFinite(local.z)&&
  report?.schema==="pg-aerial-map/1"&&report.registration.kind===local.kind&&report.registration.x===local.x&&report.registration.z===local.z&&
  Number.isSafeInteger(priorCells)&&priorCells>0&&priorCells<=NX*NY&&report.weakPriorCells===priorCells&&verifiedAerialAccounting(aerial,priorCells);
}
/** Reject a malformed raster instead of silently counting NaN/occupied
 * cells or allowing a partial-length prior to enter the ground estimator. */
export function validatedAerialPriorCount(prior:Float32Array|undefined){
 if(!prior||prior.length!==NX*NY)return 0;
 let n=0;for(const value of prior){if(!Number.isFinite(value)||value<-.180001||value>0)return 0;if(value<0)n++;}
 return n;
}
export function cooperativeAerialAccepted(aerial:CampusEvidence|undefined,priorCells:number){
 return verifiedAerialHandoff(aerial,priorCells)&&!!aerial&&aerial.landing?.status==="candidate"&&aerial.landingExecuted===true&&
  aerial.exploration?.returned===true&&Number.isSafeInteger(aerial.exploration.completedGoals)&&aerial.exploration.completedGoals>0;
}
export function cooperativeAuthorization(aerial:CampusEvidence|undefined,priorCells:number,ground:GroundMissionEvidence|undefined,scans:number,uncertaintyM=Infinity){
 if(!cooperativeAerialAccepted(aerial,priorCells))return {allowed:false,reason:"No completed observed inspection, selected landing and matching registered aerial prior"};
 if(ground?.returnOutcome!=="returned")return {allowed:false,reason:"Ground return not confirmed by the estimator"};
 if(!Number.isFinite(ground.homeErrorUnits)||ground.homeErrorUnits<0||ground.homeErrorUnits>=3)return {allowed:false,reason:"Settled estimated home error exceeds tolerance"};
 if(!Number.isFinite(uncertaintyM)||uncertaintyM<0||uncertaintyM>.25)return {allowed:false,reason:"Ground pose uncertainty exceeds handoff limit"};
 if(!Number.isSafeInteger(scans)||scans<12)return {allowed:false,reason:"Insufficient ground scan history"};
 return {allowed:true,reason:"Observed-free route still requires IK and swept-footprint validation"};
}
export function cooperativeEvidence(aerial:CampusEvidence|undefined,priorCells:number,ground:GroundMissionEvidence|undefined,scans:number,time:number,plan:HumanoidRoutePlan|undefined,uncertaintyM=Infinity):CooperativeEvidence{
 const auth=cooperativeAuthorization(aerial,priorCells,ground,scans,uncertaintyM);
 return {version:1,aerial:cooperativeAerialAccepted(aerial,priorCells)?"accepted":"unavailable-or-unverified",priorCells,ground:ground?.returnOutcome??null,groundScans:scans,groundTime:time,groundUncertaintyM:Number.isFinite(uncertaintyM)?uncertaintyM:null,humanoid:auth.allowed&&plan?"planned":"hold",reason:auth.allowed?(plan?"Swept observed-free route and joint limits checked":"No validated humanoid reference"):auth.reason,routePoints:auth.allowed&&plan?plan.points.map(p=>({...p})):[],steps:auth.allowed&&plan?plan.steps.length:0,plannedDistanceM:auth.allowed&&plan?plan.distanceM:0,plannedDuration:auth.allowed&&plan?plan.duration:0};
}

/** Only sampled reference execution, not a physical contact-force proof. */
export function sampledRouteAccepted(steps:number,duration:number,execution:NonNullable<CooperativeEvidence["execution"]>){
 const ankle=execution.maxAnkleErrorM,stance=execution.maxStanceErrorM;
 return Number.isSafeInteger(steps)&&steps>0&&Number.isFinite(duration)&&duration>0&&execution.steps===steps&&Number.isFinite(execution.elapsed)&&execution.elapsed>=duration&&execution.endpointErrorM>=0&&execution.endpointErrorM<=.025&&typeof ankle==="number"&&ankle>=0&&ankle<=.01&&typeof stance==="number"&&stance>=0&&stance<=.01&&Number.isSafeInteger(execution.samples)&& (execution.samples??0)>steps&&Number.isSafeInteger(execution.observedStepIndices)&&(execution.observedStepIndices??0)===steps+1&&(execution.samples??0)>=(execution.observedStepIndices??0);
}

export function routeExecutionAccepted(plan:CooperativeEvidence,execution:NonNullable<CooperativeEvidence["execution"]>){return plan.humanoid==="planned"&&sampledRouteAccepted(plan.steps,plan.plannedDuration,execution);}
