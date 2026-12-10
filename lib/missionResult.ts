import type {CampusEvidence,Pose} from "./portfolioSlam";
import type {HumanoidHandoff} from "./humanoidHandoff";
import type {GroundMissionEvidence} from "./autonomousGroundMission";
import type {ExplorationEnd} from "./boundedExploration";
export type MissionResult={
  map:Float32Array;decision:HumanoidHandoff;trail:Pose[];aerial?:CampusEvidence;
  groundPose:{x:number;z:number};scans:number;observedCells:number;priorCells:number;
  loops:number;rmse:number;simTime:number;explorationEnd:ExplorationEnd;independent?:GroundMissionEvidence;
};
export const MISSION_RESULT_EVENT="pg-mission-result";
export function retainMissionResult(result:MissionResult):MissionResult {
  const stride=Math.max(1,Math.ceil(result.trail.length/499));
  const trail=result.trail.filter((_,i)=>i%stride===0||i===result.trail.length-1).map(p=>({...p}));
  const aerial=result.aerial;
  return {...result,independent:result.independent?{...result.independent,home:{...result.independent.home}}:undefined,map:result.map.slice(),trail,groundPose:{...result.groundPose},
    decision:result.decision.status==="candidate"?{...result.decision,start:{...result.decision.start},goal:{...result.decision.goal}}:{...result.decision},
    aerial:aerial?{...aerial,ground:aerial.ground.slice(),elevated:aerial.elevated.slice(),firstGroundScan:aerial.firstGroundScan.slice(),firstElevatedScan:aerial.firstElevatedScan.slice()}:undefined};
}
