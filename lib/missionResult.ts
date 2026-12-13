import {CELL,NX,NY,SCENE_SCALE,simulationDiagnostics,type CourtyardSimulation} from "./portfolioSlam";
import type {CampusEvidence,Pose} from "./portfolioSlam";
import type {HumanoidHandoff} from "./humanoidHandoff";
import type {CooperativeEvidence} from "./cooperativeSupervisor";
import {summarizeGroundPedestrian} from "./groundPedestrian";
import type {GroundScenario} from "./groundScenario";
import type {GroundMissionEvidence} from "./autonomousGroundMission";
import type {ExplorationEnd} from "./boundedExploration";
export type GroundMetrics={
  scanSamples:number;truthTravelMeters:number;onlineEstimateTravelMeters:number;
  rpeMeters:number;rpeDegrees:number;headingRmseDeg:number;uncertaintyMajorMeters:number;
  blockedTicks:number;recoveryAttempts:number;motionPolicy?:"baseline"|"slip-aware";groundSpeedObservations?:number;pedestrian?:ReturnType<typeof summarizeGroundPedestrian>;meanNis?:number|null;meanNees?:number|null;
};
export function groundMetrics(sim:CourtyardSimulation):GroundMetrics{
  const d=simulationDiagnostics(sim);
  return {scanSamples:sim.scans,truthTravelMeters:sim.truthTravelMeters,onlineEstimateTravelMeters:sim.onlineEstimateTravelMeters,rpeMeters:d.rpeMeters,rpeDegrees:d.rpeDegrees,headingRmseDeg:d.headingRmseDeg,uncertaintyMajorMeters:d.uncertaintyMajor,blockedTicks:sim.blockedSteps,recoveryAttempts:sim.recoveryAttempts,motionPolicy:sim.monitor?"slip-aware":"baseline",groundSpeedObservations:sim.monitor?.observations??0,pedestrian:sim.pedestrian?summarizeGroundPedestrian(sim.pedestrian):undefined,meanNis:sim.nisSamples?sim.nisSum/sim.nisSamples:null,meanNees:sim.neesSamples?sim.neesSum/sim.neesSamples:null};
}
export type MissionResult={
  map:Float32Array;decision:HumanoidHandoff;trail:Pose[];aerial?:CampusEvidence;
  groundPose:{x:number;z:number};scans:number;observedCells:number;priorCells:number;
  loops:number;rmse:number;simTime:number;explorationEnd:ExplorationEnd|NonNullable<GroundMissionEvidence["explorationEnd"]>;independent?:GroundMissionEvidence;metrics?:GroundMetrics;scenario?:GroundScenario;cooperative?:CooperativeEvidence;
};
export const MISSION_RESULT_EVENT="pg-mission-result";
/** Detach the complete plain-data evidence graph from live simulation state.
 * Keep the same bounded trajectory and native typed-array representations.
 * A shallow copy of aerialTransfer, flight telemetry or pedestrian metrics
 * would allow later changes to rewrite the scientific record. The retained
 * result is an independent snapshot, not an immutable object or safety gate. */
export function retainMissionResult(result:MissionResult):MissionResult {
  const stride=Math.max(1,Math.ceil(result.trail.length/499));
  const trail=result.trail.filter((_,i)=>i%stride===0||i===result.trail.length-1);
  return structuredClone({...result,trail});
}

/** Portable, versioned output. Arrays are explicit, not JSON objects keyed by
 * numeric indices. The bounded trail is not an exhaustive trajectory log. */
export function serializeMissionResult(result:MissionResult):string{
 const a=result.aerial;
 return JSON.stringify({schema:"pg-robotics-mission/1",scope:"educational simulation; no hardware validation",frame:{kind:"schematic courtyard",widthCells:NX,heightCells:NY,cellSizeUnits:CELL,metersPerUnit:SCENE_SCALE,poseAngle:"radians",occupancy:"log-odds, row-major"},...result,map:Array.from(result.map,v=>Number.isFinite(v)?v:null),aerial:a?{...a,ground:Array.from(a.ground),elevated:Array.from(a.elevated),firstGroundScan:Array.from(a.firstGroundScan),firstElevatedScan:Array.from(a.firstElevatedScan)}:undefined},null,2);
}
