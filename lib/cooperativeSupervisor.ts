import type {CampusEvidence} from "./portfolioSlam";
import type {GroundMissionEvidence} from "./autonomousGroundMission";
import type {HumanoidRoutePlan} from "./humanoidRoute";
export type CooperativeEvidence={
 version:1; aerial:"accepted"|"unavailable-or-unverified";priorCells:number;
 ground:GroundMissionEvidence["returnOutcome"];groundScans:number;groundTime:number;
 humanoid:"hold"|"planned"|"executed";reason:string;routePoints:{x:number;y:number}[];
 steps:number;plannedDistanceM:number;plannedDuration:number;
 execution?:{elapsed:number;endpointErrorM:number;steps:number};
};
export const HUMANOID_ROUTE_RESULT="pg-humanoid-route-result";
export function cooperativeAuthorization(aerial:CampusEvidence|undefined,priorCells:number,ground:GroundMissionEvidence|undefined,scans:number){
 if(!aerial||aerial.landing?.status!=="candidate"||!aerial.landingExecuted||!aerial.localRegistration||priorCells<=0)return {allowed:false,reason:"No verified selected landing and registered aerial prior"};
 if(ground?.returnOutcome!=="returned")return {allowed:false,reason:"Ground return not confirmed by the estimator"};
 if(scans<12)return {allowed:false,reason:"Insufficient ground scan history"};
 return {allowed:true,reason:"Observed-free route still requires IK and swept-footprint validation"};
}
export function cooperativeEvidence(aerial:CampusEvidence|undefined,priorCells:number,ground:GroundMissionEvidence|undefined,scans:number,time:number,plan:HumanoidRoutePlan|undefined):CooperativeEvidence{
 const auth=cooperativeAuthorization(aerial,priorCells,ground,scans);
 return {version:1,aerial:aerial?.landing?.status==="candidate"&&aerial.landingExecuted&&aerial.localRegistration&&priorCells>0?"accepted":"unavailable-or-unverified",priorCells,ground:ground?.returnOutcome??null,groundScans:scans,groundTime:time,humanoid:auth.allowed&&plan?"planned":"hold",reason:auth.allowed?(plan?"Swept observed-free route and joint limits checked":"No validated humanoid reference"):auth.reason,routePoints:auth.allowed&&plan?plan.points.map(p=>({...p})):[],steps:auth.allowed&&plan?plan.steps.length:0,plannedDistanceM:auth.allowed&&plan?plan.distanceM:0,plannedDuration:auth.allowed&&plan?plan.duration:0};
}
