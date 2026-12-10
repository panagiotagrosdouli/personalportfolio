import {createCourtyardSimulation,advanceCourtyardSimulation,simulationDiagnostics,SLAM_DT} from "./portfolioSlam";
import {summarizeGroundPedestrian,type GroundPedestrianPolicy} from "./groundPedestrian";
export const PEDESTRIAN_EVALUATION_SEEDS=[9203,9217,9239] as const;
export const PEDESTRIAN_POLICIES=["unprotected","position","velocity","acceleration","uncertainty-cv"] as const;
export function runGroundPedestrianTrial(seed:number,policy:GroundPedestrianPolicy,duration=15){
 const sim=createCourtyardSimulation(seed,1.2,true,undefined,undefined,{robust:true,pedestrianPolicy:policy});
 const start=performance.now();
 // Identical nominal route controller, static sensor stream, actor and
 // traction model across policies. Only the dynamic forecast gate differs.
 for(let i=0;i<Math.round(duration/SLAM_DT);i++)advanceCourtyardSimulation(sim);
 const computeMs=performance.now()-start,d=simulationDiagnostics(sim);
 return {seed,policy,simulationSeconds:sim.time,computeMs,routeWaypoints:sim.waypoint-1,progressM:sim.truthTravelMeters,positionRmseM:d.positionRmse,scans:sim.scans,blockedSteps:sim.blockedSteps,...summarizeGroundPedestrian(sim.pedestrian!)};
}
export function runGroundPedestrianStudy(){return PEDESTRIAN_EVALUATION_SEEDS.flatMap(seed=>PEDESTRIAN_POLICIES.map(policy=>runGroundPedestrianTrial(seed,policy)));}
