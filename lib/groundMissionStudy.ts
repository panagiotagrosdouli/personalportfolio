import {AutonomousGroundMission,EXPLORATION_SECONDS} from "./autonomousGroundMission";
import {advanceCourtyardSimulation,createCourtyardSimulation,SCENE_SCALE,SLAM_DT,NX,NY,type DriveCommand} from "./portfolioSlam";
import {GROUND_SCENARIOS,type GroundScenarioId} from "./groundScenario";
import {groundMetrics} from "./missionResult";
import {GroundForecastAudit} from "./groundForecastAudit";
import {pedestrianAt} from "./groundPedestrian";
import {knownPathLookahead} from "./slamNavigation";
import {auditGroundClearance,type GroundClearanceAudit} from "./groundClearanceAudit";
import {uncertaintyEllipse} from "./slamFusion";

export const GROUND_MISSION_BATCHES=[2,15] as const;
export type GroundMissionBatch=typeof GROUND_MISSION_BATCHES[number];
export type GroundMissionStudyPolicy="uncertainty-cv"|"unprotected"|"experimental-reverse"|"experimental-arc"|"experimental-recent-arc"|"experimental-stopping-window"|"experimental-braking-relative"|"experimental-goal-relative"|"experimental-goal-relative-turn"|"experimental-first-return"|"experimental-first-return-turn"|"experimental-first-return-turn-range"|"experimental-first-return-turn-range-long"|"experimental-first-return-turn-range-reobserve"|"experimental-first-return-turn-range-route"|"experimental-first-return-turn-range-static"|"experimental-first-return-turn-range-active-scan";

/** Per-physics-tick diagnostic, not a control input. Requested motion and
 * realized plant velocity are counted separately for each mission phase. */
export function createGroundPhaseDiagnostic(){
 return {ticks:0,translationRequestedTicks:0,rotationOnlyRequestedTicks:0,rotationOnlyRealizedTicks:0,rotationOnlyStationaryTicks:0,rotationOnlyOppositeTicks:0,pedestrianInfeasibleTicks:0,pedestrianStaleHoldTicks:0,contactBlockedTicks:0};
}
export function recordGroundPhaseTick(stats:ReturnType<typeof createGroundPhaseDiagnostic>,command:DriveCommand,angularVelocity:number,infeasibleDelta:number,staleDelta:number,blockedDelta:number){
 stats.ticks++;
 if(Math.abs(command.speed)>1)stats.translationRequestedTicks++;
 else if(Math.abs(command.turn)>.05){
  stats.rotationOnlyRequestedTicks++;
  if(Math.abs(angularVelocity)<=.05)stats.rotationOnlyStationaryTicks++;
  else if(Math.sign(angularVelocity)===Math.sign(command.turn))stats.rotationOnlyRealizedTicks++;
  else stats.rotationOnlyOppositeTicks++;
 }
 stats.pedestrianInfeasibleTicks+=infeasibleDelta;
 stats.pedestrianStaleHoldTicks+=staleDelta;
 stats.contactBlockedTicks+=blockedDelta;
}

/** Diagnostic only: same estimator, controller, plant and range gates as the
 * browser mission. Unprotected is an offline comparator, never a live setting.
 * With no prior this is independent ground mapping, not aerial handoff replay. */
export function runGroundMissionTrial(scenarioId:GroundScenarioId,batch:GroundMissionBatch,policy:GroundMissionStudyPolicy,prior?:Float32Array){
 if(!GROUND_MISSION_BATCHES.includes(batch))throw Error("Unsupported batch");
 if(prior&&(prior.length!==NX*NY||!prior.every(v=>Number.isFinite(v)&&v>=-.180001&&v<=0)))throw Error("Invalid weak prior");
 const scenario=GROUND_SCENARIOS[scenarioId];
 const reobserve=policy==="experimental-first-return-turn-range-reobserve";
 const routeRelative=policy==="experimental-first-return-turn-range-route";
 const adaptiveScan=policy==="experimental-first-return-turn-range-active-scan";
 const staticClearance=policy==="experimental-first-return-turn-range-static"||adaptiveScan;
 const extendedBudget=policy==="experimental-first-return-turn-range-long"||reobserve||routeRelative||staticClearance;
 const extendedRange=policy==="experimental-first-return-turn-range"||extendedBudget;
 const firstReturn=policy==="experimental-first-return"||policy==="experimental-first-return-turn"||extendedRange;
 const turnOnlyOnReturn=policy==="experimental-first-return-turn"||extendedRange;
 const sim=createCourtyardSimulation(scenario.seed,scenario.rangeSigmaUnits,true,prior,scenario.friction,{robust:true,experimentalAdaptiveScanPhase:adaptiveScan,experimentalStaticClearance:staticClearance,experimentalExtendedPedestrianRange:extendedRange,pedestrianPolicy:policy==="unprotected"?"unprotected":"uncertainty-cv",experimentalRecentCv:policy==="experimental-recent-arc",experimentalPedestrianRecovery:policy==="experimental-goal-relative-turn"||turnOnlyOnReturn?"goal-relative-turn":policy==="experimental-goal-relative"||firstReturn?"goal-relative":policy==="experimental-braking-relative"?"braking-relative":policy==="experimental-stopping-window"?"stopping-window":policy==="experimental-arc"||policy==="experimental-recent-arc"?"arc":policy==="experimental-reverse"?"reverse":undefined});
 const mission=new AutonomousGroundMission(sim.time,sim.odometry,sim.blockedSteps,firstReturn,extendedBudget,reobserve);
 const truthHome={x:sim.truth.x,y:sim.truth.y};
 let firstFrontierTime:number|null=null,returnStartTime:number|null=null;
 const phaseDiagnostics={explore:createGroundPhaseDiagnostic(),return:createGroundPhaseDiagnostic(),hold:createGroundPhaseDiagnostic()};
 const forecastAudit=new GroundForecastAudit();
 const clearanceFailures:({time:number;reason:string;clearance:GroundClearanceAudit|null})[]=[];
 let lastFailureCount=0;
 const maxSteps=Math.ceil((EXPLORATION_SECONDS+mission.returnBudgetSeconds+5)/SLAM_DT);
 const trace:{time:number;phase:string;pose:{x:number;y:number;a:number};goal:{x:number;y:number}|null;pathPoints:number;requested:DriveCommand;realizedSpeed:number;realizedTurn:number;blocked:number;pedestrianAction:string|null;limitReason:string|null;bestCandidateMarginM:number|null;frontiersReached:number;frontiersRejected:number}[]=[];
 let lastTrace=-Infinity,lastPhase="",lastRejected=-1,lastReached=-1;
 const settled=()=>mission.terminal&&Math.abs(sim.linearVelocity)<2&&Math.abs(sim.angularVelocity)<.05;
 while(sim.steps<maxSteps&&!settled()){
  const command=mission.update(sim.time,sim.map,sim.odometry,sim.blockedSteps);
  const evidence=mission.evidence(sim.time,sim.odometry);
  const planning=mission.returnPlanningDiagnostic();
  const failures=Object.values(planning.failures).reduce((n,v)=>n+v,0);
  if(failures>lastFailureCount&&planning.lastFailure&&clearanceFailures.length<32){
   clearanceFailures.push({time:sim.time,reason:planning.lastFailure,clearance:auditGroundClearance(sim.map,sim.odometry,uncertaintyEllipse(sim.filter).major*SCENE_SCALE)});
  }
  lastFailureCount=failures;
  // Only the explicit offline arm changes ranking in return. Preserve the
  // same pursuit command, candidate set and independent safety filters.
  const recoveryGoal=routeRelative&&evidence.phase==="return"?knownPathLookahead(sim.odometry,mission.activePath):firstReturn||policy==="experimental-goal-relative"||policy==="experimental-goal-relative-turn"?mission.activeGoal:undefined;
  if(firstFrontierTime===null&&evidence.frontiersReached>0)firstFrontierTime=sim.time;
  if(returnStartTime===null&&evidence.phase!=="explore")returnStartTime=sim.time;
  if(sim.time-lastTrace>=.25-1e-8||evidence.phase!==lastPhase||evidence.frontiersRejected!==lastRejected||evidence.frontiersReached!==lastReached){
   trace.push({time:sim.time,phase:evidence.phase,pose:{...sim.odometry},goal:mission.activeGoal?{...mission.activeGoal}:null,pathPoints:mission.activePath.length,requested:{...command},realizedSpeed:sim.linearVelocity,realizedTurn:sim.angularVelocity,blocked:sim.blockedSteps,pedestrianAction:sim.pedestrian?.action??null,limitReason:sim.pedestrian?.limitReason??null,bestCandidateMarginM:sim.pedestrian?.bestCandidateMarginM??null,frontiersReached:evidence.frontiersReached,frontiersRejected:evidence.frontiersRejected});
   lastTrace=sim.time;lastPhase=evidence.phase;lastRejected=evidence.frontiersRejected;lastReached=evidence.frontiersReached;
  }
  for(let i=0;i<batch&&sim.steps<maxSteps&&!settled();i++){
   const infeasibleBefore=sim.pedestrian?.infeasibleTicks??0,staleBefore=sim.pedestrian?.staleHoldTicks??0,blockedBefore=sim.blockedSteps;
   advanceCourtyardSimulation(sim,command,recoveryGoal,!turnOnlyOnReturn||mission.phase==="return");
   recordGroundPhaseTick(phaseDiagnostics[evidence.phase],command,sim.angularVelocity,(sim.pedestrian?.infeasibleTicks??0)-infeasibleBefore,(sim.pedestrian?.staleHoldTicks??0)-staleBefore,sim.blockedSteps-blockedBefore);
   forecastAudit.observe(sim.pedestrian,sim.time,t=>pedestrianAt(t,SCENE_SCALE));
  }
 }
 const evidence=mission.evidence(sim.time,sim.odometry),metrics=groundMetrics(sim);
 // Evaluation only: actual plant endpoint is never supplied to the controller.
 const truthHomeErrorM=Math.hypot(sim.truth.x-truthHome.x,sim.truth.y-truthHome.y)*SCENE_SCALE;
 const truthReturnVerified=evidence.frontiersReached>0&&evidence.returnOutcome==="returned"&&settled()&&truthHomeErrorM<3*SCENE_SCALE;
 return {scenario:scenarioId,seed:scenario.seed,batch,policy,firstFrontierTime,returnStartTime,truthHomeErrorM,truthReturnVerified,phaseDiagnostics,returnPlanning:mission.returnPlanningDiagnostic(),clearanceFailures,staticClearanceVetoes:sim.pedestrian?.experimentalStaticVetoes??0,adaptivePhaseScans:sim.adaptivePhaseScans,returnBudgetSeconds:mission.returnBudgetSeconds,pedestrianSensorRangeM:extendedRange?4.5:2.7,priorCells:prior?.reduce((n,v)=>n+Number(v<0),0)??0,settled:settled(),steps:sim.steps,scans:sim.scans,homeErrorM:evidence.homeErrorUnits*SCENE_SCALE,evidence,metrics,forecastAudit:forecastAudit.result(),trace};
}
