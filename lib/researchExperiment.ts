import {GROUND_SCENARIOS,type GroundScenarioId} from "./groundScenario";
import {advanceCourtyardSimulation,courtyardRouteComplete,createCourtyardSimulation,simulationDiagnostics,type Pose,SLAM_DT} from "./portfolioSlam";
export const EXPERIMENT_SEEDS=[2026,2027,2028] as const;
export const EXPERIMENT_MAX_STEPS=1500;
export type ExperimentResult={seed:number;steps:number;simSeconds:number;computeMs:number;complete:boolean;blockedSteps:number;scans:number;observedPct:number;rmse:number;rawRmse:number;rpe:number;headingRmse:number;loops:number;truth:Pose[];estimate:Pose[];raw:Pose[]};
export type ControlledExperimentResult=ExperimentResult&{scenario:GroundScenarioId;rangeSigmaUnits:number;friction:number;meanNis:number|null;nisSamples:number;meanNees:number|null;neesSamples:number};
export const PAIRED_EXPERIMENT_SEEDS=[2026,2027,2028,2029,2030] as const;
export const PAIRED_EXPERIMENT_SCENARIOS=["nominal","noisy-lidar","low-traction"] as const;
export function runResearchExperiment(seed:number,scenario:GroundScenarioId="nominal"):ControlledExperimentResult{
 const settings=GROUND_SCENARIOS[scenario];
 const sim=createCourtyardSimulation(seed,settings.rangeSigmaUnits,true,undefined,settings.friction);
 const start=performance.now();
 while(sim.steps<EXPERIMENT_MAX_STEPS&&!courtyardRouteComplete(sim))advanceCourtyardSimulation(sim);
 const computeMs=performance.now()-start;
 const d=simulationDiagnostics(sim);
 return {seed,scenario,rangeSigmaUnits:settings.rangeSigmaUnits,friction:settings.friction,meanNis:sim.nisSamples?sim.nisSum/sim.nisSamples:null,nisSamples:sim.nisSamples,meanNees:sim.neesSamples?sim.neesSum/sim.neesSamples:null,neesSamples:sim.neesSamples,steps:sim.steps,simSeconds:sim.steps*SLAM_DT,computeMs,complete:courtyardRouteComplete(sim),blockedSteps:sim.blockedSteps,scans:sim.scans,observedPct:100*sim.map.reduce((n,x)=>n+Number(Math.abs(x)>.2),0)/sim.map.length,rmse:d.positionRmse,rawRmse:d.rawOdometryRmse,rpe:d.rpeMeters,headingRmse:d.headingRmseDeg,loops:d.loopClosures,truth:sim.truthTrail,estimate:sim.trail,raw:sim.rawTrail};
}
export function experimentCsv(rows:ExperimentResult[]){
 const head="seed,steps,sim_seconds,compute_ms,route_complete,blocked_steps,scans,observed_pct,slam_rmse_m,raw_odometry_rmse_m,rpe_m,heading_rmse_deg,loop_constraints";
 return [head,...rows.map(r=>[r.seed,r.steps,r.simSeconds,r.computeMs,r.complete,r.blockedSteps,r.scans,r.observedPct,r.rmse,r.rawRmse,r.rpe,r.headingRmse,r.loops].join(","))].join("\n");
}

/** Aggregate only returned, finite measurements. Sample SD is undefined for n<2. */
export function summarizeControlledRuns(rows:readonly ControlledExperimentResult[]){
 const moments=(values:number[])=>{const n=values.length,mean=n?values.reduce((a,b)=>a+b,0)/n:null;return {n,mean,sd:n>1&&mean!==null?Math.sqrt(values.reduce((a,b)=>a+(b-mean)**2,0)/(n-1)):null};};
 return PAIRED_EXPERIMENT_SCENARIOS.map(scenario=>{
  const runs=rows.filter(r=>r.scenario===scenario),n=runs.length,failures=runs.filter(r=>!r.complete).length;
  return {scenario,n,failures,failureRate:n?failures/n:null,rmse:moments(runs.map(r=>r.rmse).filter(Number.isFinite)),rawRmse:moments(runs.map(r=>r.rawRmse).filter(Number.isFinite)),pairedDelta:moments(runs.flatMap(r=>{const baseline=rows.find(b=>b.scenario==="nominal"&&b.seed===r.seed);return baseline&&Number.isFinite(r.rmse-baseline.rmse)?[r.rmse-baseline.rmse]:[];})),meanNis:moments(runs.flatMap(r=>r.meanNis===null?[]:[r.meanNis])),meanNees:moments(runs.flatMap(r=>r.meanNees===null?[]:[r.meanNees]))};
 });
}
