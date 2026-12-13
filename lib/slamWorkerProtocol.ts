import type {GroundScenario} from "./groundScenario";
import type {CourtyardSimulation,DriveCommand} from "./portfolioSlam";

export function snapshotSimulation(sim:CourtyardSimulation,scanned:boolean){
 return {
  truth:sim.truth,estimate:sim.estimate,odometry:sim.odometry,rawOdometry:sim.rawOdometry,biasedOdometry:sim.biasedOdometry,scanPose:sim.scanPose,
  beams:sim.beams,trail:sim.trail,truthTrail:sim.truthTrail,rawTrail:sim.rawTrail,filter:sim.filter,
  scans:sim.scans,steps:sim.steps,time:sim.time,truthTravelMeters:sim.truthTravelMeters,onlineEstimateTravelMeters:sim.onlineEstimateTravelMeters,waypoint:sim.waypoint,linearVelocity:sim.linearVelocity,angularVelocity:sim.angularVelocity,
  leftWheel:sim.leftWheel,rightWheel:sim.rightWheel,drive:sim.drive,blockedSteps:sim.blockedSteps,limited:sim.limited,loopClosures:sim.loopClosures,
  monitor:sim.monitor,pedestrian:sim.pedestrian,nisSum:sim.nisSum,nisSamples:sim.nisSamples,neesSum:sim.neesSum,neesSamples:sim.neesSamples,
  scanSupport:sim.scanSupport,scanHits:sim.scanHits,observability:sim.observability,recoveryAttempts:sim.recoveryAttempts,recoveryTicks:sim.recoveryTicks,
  squaredError:sim.squaredError,rawSquaredError:sim.rawSquaredError,baselineSquaredError:sim.baselineSquaredError,headingSquaredError:sim.headingSquaredError,
  rpeSquared:sim.rpeSquared,rpeAngleSquared:sim.rpeAngleSquared,rpeSamples:sim.rpeSamples,
  map:scanned?sim.map.slice():undefined,
 };
}
export type SimulationBatch={steps:number;command?:DriveCommand};
export type SlamWorkerRequest={type:"init";prior?:Float32Array;scenario?:GroundScenario;robust?:boolean;recedingClearance?:boolean;pedestrianPolicy?:import("./groundPedestrian").GroundPedestrianPolicy}|{type:"advance";batch:SimulationBatch};
export type SlamWorkerResponse={type:"ready"}|{type:"state";mission?:import("./autonomousGroundMission").AutonomousGroundMission;scanned:boolean;snapshot:ReturnType<typeof snapshotSimulation>};
