import {advanceCourtyardSimulation,courtyardRouteComplete,createCourtyardSimulation,simulationDiagnostics,type Pose,SLAM_DT} from "./portfolioSlam";
export const EXPERIMENT_SEEDS=[2026,2027,2028] as const;
export const EXPERIMENT_MAX_STEPS=1500;
export type ExperimentResult={seed:number;steps:number;simSeconds:number;computeMs:number;complete:boolean;blockedSteps:number;scans:number;observedPct:number;rmse:number;rawRmse:number;rpe:number;headingRmse:number;loops:number;truth:Pose[];estimate:Pose[];raw:Pose[]};
export function runResearchExperiment(seed:number):ExperimentResult{
 const sim=createCourtyardSimulation(seed,1.2,true);
 const start=performance.now();
 while(sim.steps<EXPERIMENT_MAX_STEPS&&!courtyardRouteComplete(sim))advanceCourtyardSimulation(sim);
 const computeMs=performance.now()-start;
 const d=simulationDiagnostics(sim);
 return {seed,steps:sim.steps,simSeconds:sim.steps*SLAM_DT,computeMs,complete:courtyardRouteComplete(sim),blockedSteps:sim.blockedSteps,scans:sim.scans,observedPct:100*sim.map.reduce((n,x)=>n+Number(Math.abs(x)>.2),0)/sim.map.length,rmse:d.positionRmse,rawRmse:d.rawOdometryRmse,rpe:d.rpeMeters,headingRmse:d.headingRmseDeg,loops:d.loopClosures,truth:sim.truthTrail,estimate:sim.trail,raw:sim.rawTrail};
}
export function experimentCsv(rows:ExperimentResult[]){
 const head="seed,steps,sim_seconds,compute_ms,route_complete,blocked_steps,scans,observed_pct,slam_rmse_m,raw_odometry_rmse_m,rpe_m,heading_rmse_deg,loop_constraints";
 return [head,...rows.map(r=>[r.seed,r.steps,r.simSeconds,r.computeMs,r.complete,r.blockedSteps,r.scans,r.observedPct,r.rmse,r.rawRmse,r.rpe,r.headingRmse,r.loops].join(","))].join("\n");
}
