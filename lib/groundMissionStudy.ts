import {observedActorGoal} from "./slamNavigation";
import {AutonomousGroundMission,EXPLORATION_SECONDS,RETURN_SECONDS} from "./autonomousGroundMission";
import {advanceCourtyardSimulation,createCourtyardSimulation,SCENE_SCALE,SLAM_DT,NX,NY,simulationDiagnostics,type DriveCommand} from "./portfolioSlam";
import {GROUND_SCENARIOS,type GroundScenarioId} from "./groundScenario";
import {groundMetrics} from "./missionResult";
import {GroundForecastAudit} from "./groundForecastAudit";
import {pedestrianAt} from "./groundPedestrian";

export const GROUND_MISSION_BATCHES=[2,15] as const;
export type GroundMissionBatch=typeof GROUND_MISSION_BATCHES[number];
export const GROUND_FUSION_VARIANTS=["baseline","mapped-process","covariance-intersection","combined"] as const;
export type GroundFusionVariant=typeof GROUND_FUSION_VARIANTS[number];
// Preselected additional seeds, not tuned to the original scenario results.
export const GROUND_FUSION_HOLDOUT_SEEDS=[19001,19002] as const;
export function resolveGroundStudySeed(scenario:GroundScenarioId,seed?:number){
 const value=seed??GROUND_SCENARIOS[scenario].seed;
 if(!Number.isSafeInteger(value)||value<0||value>0xffffffff)throw Error("Invalid ground study seed");
 return value;
}
/** Offline paired ablation only; baseline is still the default for every
 * existing policy and nothing here promotes a controller to live use. */
export function groundFusionOptions(variant:GroundFusionVariant){
 if(!GROUND_FUSION_VARIANTS.includes(variant))throw Error("Unsupported fusion variant");
 return {mappedProcessNoise:variant==="mapped-process"||variant==="combined",correlationAware:variant==="covariance-intersection"||variant==="combined"};
}
export type GroundMissionStudyPolicy="uncertainty-cv"|"unprotected"|"experimental-reverse"|"experimental-arc"|"experimental-recent-arc"|"experimental-stopping-window"|"experimental-braking-relative"|"experimental-goal-relative"|"experimental-goal-relative-turn"|"experimental-first-return"|"experimental-first-return-turn"|"experimental-first-return-turn-range"|"candidate-receding-clearance"|"candidate-observation-aware-route"|"candidate-bidirectional-route";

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
export function runGroundMissionTrial(scenarioId:GroundScenarioId,batch:GroundMissionBatch,policy:GroundMissionStudyPolicy,prior?:Float32Array,fusionVariant:GroundFusionVariant="baseline",seedOverride?:number){
 if(!GROUND_MISSION_BATCHES.includes(batch))throw Error("Unsupported batch");
 if(prior&&(prior.length!==NX*NY||!prior.every(v=>Number.isFinite(v)&&v>=-.180001&&v<=0)))throw Error("Invalid weak prior");
 const scenario=GROUND_SCENARIOS[scenarioId],seed=resolveGroundStudySeed(scenarioId,seedOverride);
 const bidirectional=policy==="candidate-bidirectional-route";
 const observationAware=policy==="candidate-observation-aware-route"||bidirectional;
 const extendedRange=policy==="experimental-first-return-turn-range";
 const firstReturn=policy==="experimental-first-return"||policy==="experimental-first-return-turn"||extendedRange;
 const turnOnlyOnReturn=policy==="experimental-first-return-turn"||extendedRange;
 const sim=createCourtyardSimulation(seed,scenario.rangeSigmaUnits,true,prior,scenario.friction,{robust:true,...groundFusionOptions(fusionVariant),recedingClearance:policy==="candidate-receding-clearance"||observationAware,experimentalExtendedPedestrianRange:extendedRange,pedestrianPolicy:policy==="unprotected"?"unprotected":"uncertainty-cv",experimentalRecentCv:policy==="experimental-recent-arc",experimentalPedestrianRecovery:policy==="experimental-goal-relative-turn"||turnOnlyOnReturn?"goal-relative-turn":policy==="experimental-goal-relative"||firstReturn?"goal-relative":policy==="experimental-braking-relative"?"braking-relative":policy==="experimental-stopping-window"?"stopping-window":policy==="experimental-arc"||policy==="experimental-recent-arc"?"arc":policy==="experimental-reverse"?"reverse":undefined});
 const mission=new AutonomousGroundMission(sim.time,sim.odometry,sim.blockedSteps,firstReturn,bidirectional);
 const truthHome={x:sim.truth.x,y:sim.truth.y};
 let firstFrontierTime:number|null=null,returnStartTime:number|null=null;
 const phaseDiagnostics={explore:createGroundPhaseDiagnostic(),return:createGroundPhaseDiagnostic(),hold:createGroundPhaseDiagnostic()};
 const forecastAudit=new GroundForecastAudit();
 const maxSteps=Math.ceil((EXPLORATION_SECONDS+RETURN_SECONDS+5)/SLAM_DT);
 const trace:{time:number;phase:string;pose:{x:number;y:number;a:number};goal:{x:number;y:number}|null;pathPoints:number;requested:DriveCommand;realizedSpeed:number;realizedTurn:number;blocked:number;pedestrianAction:string|null;limitReason:string|null;bestCandidateMarginM:number|null;frontiersReached:number;frontiersRejected:number}[]=[];
 let lastTrace=-Infinity,lastPhase="",lastRejected=-1,lastReached=-1;
 const settled=()=>mission.terminal&&Math.abs(sim.linearVelocity)<2&&Math.abs(sim.angularVelocity)<.05;
 while(sim.steps<maxSteps&&!settled()){
  const actor=observationAware?observedActorGoal(sim.pedestrian?.history.at(-1),sim.time,SCENE_SCALE):undefined;
  const command=mission.update(sim.time,sim.map,sim.odometry,sim.blockedSteps,actor);
  const evidence=mission.evidence(sim.time,sim.odometry);
  if(firstFrontierTime===null&&evidence.frontiersReached>0)firstFrontierTime=sim.time;
  if(returnStartTime===null&&evidence.phase!=="explore")returnStartTime=sim.time;
  if(sim.time-lastTrace>=.25-1e-8||evidence.phase!==lastPhase||evidence.frontiersRejected!==lastRejected||evidence.frontiersReached!==lastReached){
   trace.push({time:sim.time,phase:evidence.phase,pose:{...sim.odometry},goal:mission.activeGoal?{...mission.activeGoal}:null,pathPoints:mission.activePath.length,requested:{...command},realizedSpeed:sim.linearVelocity,realizedTurn:sim.angularVelocity,blocked:sim.blockedSteps,pedestrianAction:sim.pedestrian?.action??null,limitReason:sim.pedestrian?.limitReason??null,bestCandidateMarginM:sim.pedestrian?.bestCandidateMarginM??null,frontiersReached:evidence.frontiersReached,frontiersRejected:evidence.frontiersRejected});
   lastTrace=sim.time;lastPhase=evidence.phase;lastRejected=evidence.frontiersRejected;lastReached=evidence.frontiersReached;
  }
  for(let i=0;i<batch&&sim.steps<maxSteps&&!settled();i++){
   const infeasibleBefore=sim.pedestrian?.infeasibleTicks??0,staleBefore=sim.pedestrian?.staleHoldTicks??0,blockedBefore=sim.blockedSteps;
   advanceCourtyardSimulation(sim,command,firstReturn||policy==="experimental-goal-relative"||policy==="experimental-goal-relative-turn"?mission.activeGoal:undefined,!turnOnlyOnReturn||mission.phase==="return");
   recordGroundPhaseTick(phaseDiagnostics[evidence.phase],command,sim.angularVelocity,(sim.pedestrian?.infeasibleTicks??0)-infeasibleBefore,(sim.pedestrian?.staleHoldTicks??0)-staleBefore,sim.blockedSteps-blockedBefore);
   forecastAudit.observe(sim.pedestrian,sim.time,t=>pedestrianAt(t,SCENE_SCALE));
  }
 }
 const evidence=mission.evidence(sim.time,sim.odometry),metrics=groundMetrics(sim);
 // Evaluation only: actual plant endpoint is never supplied to the controller.
 const truthHomeErrorM=Math.hypot(sim.truth.x-truthHome.x,sim.truth.y-truthHome.y)*SCENE_SCALE;
 const truthReturnVerified=evidence.returnOutcome==="returned"&&settled()&&truthHomeErrorM<3*SCENE_SCALE;
 const positionRmseM=sim.scans?simulationDiagnostics(sim).positionRmse:null;
 return {scenario:scenarioId,seed,batch,policy,fusionVariant,positionRmseM,nisSamples:sim.nisSamples,neesSamples:sim.neesSamples,firstFrontierTime,returnStartTime,truthHomeErrorM,truthReturnVerified,phaseDiagnostics,pedestrianSensorRangeM:extendedRange?4.5:2.7,priorCells:prior?.reduce((n,v)=>n+Number(v<0),0)??0,settled:settled(),steps:sim.steps,scans:sim.scans,homeErrorM:evidence.homeErrorUnits*SCENE_SCALE,evidence,metrics,forecastAudit:forecastAudit.result(),trace};
}
