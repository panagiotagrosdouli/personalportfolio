"use client";

import { useEffect, useRef, useState } from "react";
import { flightNarrative, missionExplanation, missionIdentity } from "@/data/flightNarrative";
import {groundConnection,finaleConnection,type VisitorIntent} from "@/data/visitorJourney";
import {VisitorConnection} from "./VisitorConnection";
import { publicProfile } from "@/data/publicProfile";
import { createCourtyardSimulation, advanceCourtyardSimulation, courtyardRouteComplete, SLAM_DT, SCENE_SCALE, simulationDiagnostics, occupancyProbability, route, cameraFrame, mapToScene, type CampusEvidence, W, H, NX, NY } from "@/lib/portfolioSlam";
import dynamic from "next/dynamic";
import {MissionActRail} from "./MissionActRail";
import {StoryActRail} from "./StoryActRail";
import {MissionHandoff} from "./MissionHandoff";
import {ExperienceLoading} from "./ExperienceLoading";
import {planKnownPath,followKnownPath,type Goal} from "@/lib/slamNavigation";
import {uncertaintyEllipse} from "@/lib/slamFusion";
import type {SimulationBatch,SlamWorkerRequest,SlamWorkerResponse} from "@/lib/slamWorkerProtocol";
import {CINEMATIC_PREVIEW_TIME_SCALE,cinematicFlightScale,simulationElapsed,acceptSimulationDemand,completedMapHoldElapsed,SLAM_COMPLETION_HOLD_SECONDS} from "@/lib/experienceTiming";
import {drawCampusSurvey,surveyReplayScan} from "@/lib/campusSurvey";
import {createCampusGroundLayer} from "@/lib/campusGroundLayer";
import type {MetricOccupancy} from "@/lib/metricOccupancy";
import {selectHumanoidCorridor,drawHumanoidHandoff,type HumanoidHandoff} from "@/lib/humanoidHandoff";
import {GROUND_SCENARIOS,type GroundScenarioId} from "@/lib/groundScenario";
import {CooperativeGroundLoop} from "@/lib/cooperativeGroundLoop";
import {AutonomousGroundMission} from "@/lib/autonomousGroundMission";
import {BoundedExploration,FRONTIER_BUDGET_SECONDS} from "@/lib/boundedExploration";
import {MISSION_RESULT_EVENT,retainMissionResult,groundMetrics} from "@/lib/missionResult";
import {HUMANOID_SENSOR_EVENT,type HumanoidSensorFrame} from "@/lib/humanoidPerception";
import {copySensorImage} from "@/lib/cooperativeMission";
import {planHumanoidRoute,drawHumanoidRoute,type HumanoidRoutePlan} from "@/lib/humanoidRoute";
import {MISSION_STAGE_EVENT,type StageEvidence} from "@/lib/missionJournal";
import {cooperativeAerialAccepted,cooperativeAuthorization,cooperativeEvidence,verifiedAerialHandoff,validatedAerialPriorCount} from "@/lib/cooperativeSupervisor";
import {verifiedRegisteredPriorPayload} from "@/lib/registeredAerialMap";
import {AERIAL_PRIOR_EVIDENCE_EVENT,captureAerialPriorEvidence} from "@/lib/aerialPriorEvidence";
import {drawDepthImage} from "@/lib/simulatedDepth";
import {drawAerialRangeRaster} from "@/lib/aerialRangeDisplay";

const CampusFlight = dynamic(() => import("./CampusFlight").then(module => module.CampusFlight), { ssr: false });

const INTRO_STORAGE_KEY = "pg-cinematic-intro-v2";
const phases = [
  "Initializing the local map",
  "Acquiring LiDAR observations",
  "Estimating pose & updating occupancy",
  "Meet Panagiota",
];

function markIntroductionSeen() {
  try {
    window.localStorage.setItem(INTRO_STORAGE_KEY, "done");
  } catch {
    // Keep the in-memory fallback when browser storage is unavailable.
  }
}

export function RobotIntro({initialMode="flight",firstVisit=false,visitorIntent,storyMode=false}:{visitorIntent?:VisitorIntent;firstVisit?:boolean;storyMode?:boolean;initialMode?:"flight"|"slam"|"research"|"engineering"|"cooperative"}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  // The cinematic introduction and its replay use the same campus survey
  // and courtyard SLAM route. Independent cooperative exploration is opt-in.
  const cooperative=initialMode==="cooperative",cooperativeRef=useRef(cooperative);
  const [active, setActive] = useState(false);
  const [automatic, setAutomatic] = useState(false);
  const [flight, setFlight] = useState(false);
  const [flightRun,setFlightRun]=useState(0);
  const [summary, setSummary] = useState(false);
  const [graphicsUnavailable,setGraphicsUnavailable]=useState(false);
  const [run, setRun] = useState(0);
  const [stage, setStage] = useState(0);
  const [storyEnding,setStoryEnding]=useState<string|null>(null);
  const [finaleEvidence,setFinaleEvidence]=useState<{map:Float32Array;decision:HumanoidHandoff;route?:HumanoidRoutePlan;reason?:string}|undefined>(undefined);
  const finaleMap=useRef<HTMLCanvasElement>(null);
  const headImage=useRef<HTMLCanvasElement>(null),headRange=useRef<HTMLCanvasElement>(null),headStatus=useRef<HTMLSpanElement>(null);
  useEffect(()=>{
    if(stage!==3)return;
    const frame=(event:Event)=>{
      const data=(event as CustomEvent<HumanoidSensorFrame>).detail;
      const rgb=headImage.current?.getContext("2d"),range=headRange.current?.getContext("2d");
      if(rgb)copySensorImage(rgb,data.rgba,data.width,data.height);
      if(range){const summary=drawAerialRangeRaster(range,data.ranges,data.channels,data.maxRange);if(data.depth)drawDepthImage(range,data.depth,data.width,data.height,8);else range.canvas.dataset.depthPixels="0";if(headStatus.current)headStatus.current.textContent=`${data.behavior} · ${summary.hits}/${data.ranges.length} range hits${data.visitor?` · ${data.visitor}`:""}`;}
    };
    window.addEventListener(HUMANOID_SENSOR_EVENT,frame);return()=>window.removeEventListener(HUMANOID_SENSOR_EVENT,frame);
  },[stage]);
  const liveSensorCanvas=useRef<HTMLCanvasElement>(null);
  useEffect(()=>{const ctx=finaleMap.current?.getContext("2d");if(stage===3&&ctx&&finaleEvidence){drawHumanoidHandoff(ctx,finaleEvidence.map,finaleEvidence.decision);if(finaleEvidence.route)drawHumanoidRoute(ctx,finaleEvidence.route.points);}},[stage,finaleEvidence]);
  const [manual, setManual] = useState(false);
  const explorationRef=useRef(false);
  const scenarioRef=useRef(GROUND_SCENARIOS.nominal);
  const [scenarioId,setScenarioId]=useState<GroundScenarioId>("nominal");
  const [exploring,setExploring]=useState(false);
  const [runtime,setRuntime]=useState({fps:0,uncertainty:0,backend:"main thread",traction:0,torque:0,slip:0,wallTime:0,realTimeFactor:0,debt:0});
  const [engineering, setEngineering] = useState(false);
  const [enhancedGraphics,setEnhancedGraphics]=useState(storyMode);
  const [cameraMode,setCameraMode]=useState("orbit");
  const cameraDrag=useRef<{x:number;y:number}|null>(null);
  const engineeringRef = useRef(false);
  const doneAtRef = useRef(0);
  const flightPending = useRef(false);
  const aerialPriorRef=useRef<Float32Array|undefined>(undefined);
  const [campusEvidence,setCampusEvidence]=useState<CampusEvidence|undefined>(undefined);
  const aerialEvidenceRef=useRef<CampusEvidence|undefined>(undefined);
  const campusCanvas=useRef<HTMLCanvasElement>(null);
  const [groundPose,setGroundPose]=useState({x:0,z:0});
  const [campusGroundLayer,setCampusGroundLayer]=useState<MetricOccupancy|undefined>(undefined);
  const [aerialPriorCells,setAerialPriorCells]=useState(0);
  const goalRef=useRef<Goal|null>(null);
  const [goalMode,setGoalMode]=useState(false);
  const [goalStatus,setGoalStatus]=useState("");
  const [stats, setStats] = useState({ scans: 0, cells: 0, error: 0, drift: 0, edges: 0, velocity: 0, limited: false, rmse: 0, baselineRmse: 0, headingRmse: 0, loops:0, rpe:0, waypoint: 0, simTime: 0, blocked: 0, support: 0, observability: 0, recovery: 0, recovering: false, routeComplete:false,missionComplete:false,routeBenchmarkSeconds:0,frontierSeconds:0,frontierEnd:"",frontierSettleSeconds:0 });
  const completing=stage!==3&&stats.missionComplete&&!manual&&((!engineering&&!exploring)||cooperative);
  const mappedSurvey=Boolean(campusEvidence?.footprint&&campusEvidence.scanCount>0);
  const mappingSource=aerialPriorCells>0?"aerial-prior":mappedSurvey?"retained-only":"independent";
  const mappingExplanation=completing?missionExplanation.complete:mappingSource==="aerial-prior"?missionExplanation.transferred:mappingSource==="retained-only"?missionExplanation.retainedOnly:missionExplanation.independent;
  useEffect(()=>{
    const ctx=campusCanvas.current?.getContext("2d");if(!ctx||!campusEvidence?.footprint||stage===3)return;
    drawCampusSurvey(ctx,campusEvidence,surveyReplayScan(campusEvidence.scanCount,stats.simTime,completing),groundPose,campusGroundLayer);
  },[campusEvidence,stats.simTime,groundPose,completing,stage,campusGroundLayer]);
  const playbackScale=automatic&&!engineering?CINEMATIC_PREVIEW_TIME_SCALE:1;
  const playbackScaleRef=useRef(playbackScale);
  const keys = useRef(new Set<string>());
  const manualRef = useRef(false);
  const summaryClose = useRef<HTMLButtonElement>(null);
  const finaleEnter=useRef<HTMLButtonElement>(null);
  const [interactionHold,setInteractionHold]=useState(false);
  const interactionHoldRef=useRef(false);
  const [visitorOffset,setVisitorOffset]=useState(0);
  const slamExit=useRef<HTMLButtonElement>(null);
  const summaryReturnFocus = useRef(false);

  useEffect(() => { engineeringRef.current = engineering; }, [engineering]);
  useEffect(() => { playbackScaleRef.current=playbackScale; }, [playbackScale]);

  const finish = () => {
    interactionHoldRef.current=false;setInteractionHold(false);setVisitorOffset(0);
    explorationRef.current=false;setExploring(false);
    goalRef.current=null;setGoalMode(false);setGoalStatus("");
    flightPending.current = false;
    aerialPriorRef.current=undefined;setAerialPriorCells(0);setCampusEvidence(undefined);setCampusGroundLayer(undefined);aerialEvidenceRef.current=undefined;
    markIntroductionSeen();
    setAutomatic(false);
    setManual(false);
    keys.current.clear();
    manualRef.current = false;
    setFlight(false);
    setActive(false);
    setStage(0);
    
    doneAtRef.current=0;
    setSummary(false);
    setEngineering(false);
    setEnhancedGraphics(false);
    window.dispatchEvent(new CustomEvent("pg-experience-closed",{detail:{reason:storyEnding??"skip"}}));

  };

  useEffect(() => {
    const launchFlight = (preview:boolean) => {
      scenarioRef.current=GROUND_SCENARIOS.nominal;setScenarioId("nominal");
      explorationRef.current=false;setExploring(false);
      aerialPriorRef.current=undefined;setAerialPriorCells(0);setCampusEvidence(undefined);setCampusGroundLayer(undefined);aerialEvidenceRef.current=undefined;
      goalRef.current=null;setGoalMode(false);setGoalStatus("");
      
      setAutomatic(preview);
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        summaryReturnFocus.current = true;
        setSummary(true);
        return;
      }
      manualRef.current = false;
      doneAtRef.current = 0;
      setManual(false);
      setEngineering(false);
      setStats({ scans: 0, cells: 0, error: 0, drift: 0, edges: 0, velocity: 0, limited: false, rmse: 0, baselineRmse: 0, headingRmse: 0, loops:0, rpe:0, waypoint: 0, simTime: 0, blocked: 0, support: 0, observability: 0, recovery: 0, recovering: false, routeComplete:false,missionComplete:false,routeBenchmarkSeconds:0,frontierSeconds:0,frontierEnd:"",frontierSettleSeconds:0 });
      setStage(0);
      keys.current.clear();
      setSummary(false);
      setActive(false);
      flightPending.current = true;
      setFlightRun(value=>value+1);
      setFlight(true);
    };
    const launch = () => launchFlight(true);
    const launchResearch = () => launchFlight(false);
    const launchSlam = () => {
      scenarioRef.current=GROUND_SCENARIOS.nominal;setScenarioId("nominal");
      explorationRef.current=false;setExploring(false);
      aerialPriorRef.current=undefined;setAerialPriorCells(0);setCampusEvidence(undefined);setCampusGroundLayer(undefined);aerialEvidenceRef.current=undefined;
      goalRef.current=null;setGoalMode(false);setGoalStatus("");
      
      setAutomatic(false);
      flightPending.current = false;
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        summaryReturnFocus.current = true;
        setSummary(true);
        return;
      }
      manualRef.current = true;
      doneAtRef.current = 0;
      setManual(true);
      setEngineering(false);
      keys.current.clear();
      setStats({ scans: 0, cells: 0, error: 0, drift: 0, edges: 0, velocity: 0, limited: false, rmse: 0, baselineRmse: 0, headingRmse: 0, loops:0, rpe:0, waypoint: 0, simTime: 0, blocked: 0, support: 0, observability: 0, recovery: 0, recovering: false, routeComplete:false,missionComplete:false,routeBenchmarkSeconds:0,frontierSeconds:0,frontierEnd:"",frontierSettleSeconds:0 });
      setStage(0);
      setSummary(false);
      setFlight(false);
      setRun(value => value + 1);
      setActive(true);
    };
    window.addEventListener("pg-open-slam", launchSlam);
    window.addEventListener("pg-research-simulation", launchResearch);
    window.addEventListener("pg-launch-world", launch);
    window.addEventListener("pg-replay-intro", launch);
    const initialFrame=requestAnimationFrame(initialMode==="slam"?launchSlam:(initialMode==="research"||initialMode==="engineering"||initialMode==="cooperative")?launchResearch:launch);
    return () => {
      cancelAnimationFrame(initialFrame);
      window.removeEventListener("pg-open-slam", launchSlam);
      window.removeEventListener("pg-research-simulation", launchResearch);
      window.removeEventListener("pg-launch-world", launch);
      window.removeEventListener("pg-replay-intro", launch);
    };
  }, [initialMode]);

  useEffect(() => {
    if (!active) return;
    const element = canvas.current;
    const context = element?.getContext("2d");
    if (!element || !context) return;

    const scenario=scenarioRef.current;
    const robust=cooperativeRef.current||scenario.id==="low-traction";
    const pedestrianPolicy=cooperativeRef.current?"uncertainty-cv" as const:undefined;
    // The candidate is exercised by the actual cooperative simulation,
    // with identical configuration in worker, fallback and offline study.
    const recedingClearance=cooperativeRef.current;
    let sim=createCourtyardSimulation(scenario.seed,scenario.rangeSigmaUnits,true,aerialPriorRef.current,scenario.friction,{robust,pedestrianPolicy,recedingClearance});
    const map=sim.map;
    const pressed = keys.current;
    const cameraCanvas = document.createElement("canvas");
    cameraCanvas.width = 160;
    cameraCanvas.height = 80;
    const cameraContext = cameraCanvas.getContext("2d");
    const edgeCanvas = document.createElement("canvas");
    edgeCanvas.width = 160;
    edgeCanvas.height = 80;
    const edgeContext = edgeCanvas.getContext("2d");
    let edgeCount = 0;
    let animationFrame=0;
    let lastFrame=0;
    let accumulator=0;
    let lastTelemetry=-1;
    let lastStage=0;
    let fps=0,independent:AutonomousGroundMission|undefined,independentRetained=false;
    let loop=recedingClearance?new CooperativeGroundLoop(sim):undefined;
    independent=loop?.mission;
    let autoExploration:BoundedExploration|undefined,autoMessage="";
    let planned:Goal[]=[];let lastPlan=-Infinity;let plannedGoal:Goal|null=null;
    const occupancyCanvas = document.createElement("canvas");
    occupancyCanvas.width = NX;
    occupancyCanvas.height = NY;
    const occupancyContext = occupancyCanvas.getContext("2d");
    const occupancyPixels=occupancyContext?.createImageData(NX,NY);
    let mapDirty = true;
    let observedCells = 0;
    const scaleBarMeters=1;
    const scaleBarLength=scaleBarMeters/SCENE_SCALE;
    const cameraPixels = cameraContext?.createImageData(160, 80);
    const edgePixels = edgeContext?.createImageData(160, 80);

    // Keep scan matching/graph optimization off the rendering thread. One
    // batch in flight bounds memory and avoids out-of-order state updates.
    let worker:Worker|undefined,workerReady=false,workerScanned=false,pending:SimulationBatch|undefined;
    let lastWorkerMessage=performance.now(),replayable=true;
    const wallStart=performance.now();
    const batches:SimulationBatch[]=[];
    const fallbackWorker=()=>{
      if(!worker)return;
      worker.terminate();worker=undefined;workerReady=false;
      if(pending){accumulator+=pending.steps*SLAM_DT;pending=undefined;}
      // Restore the exact deterministic state for short/normal sessions.
      const restored=createCourtyardSimulation(scenario.seed,scenario.rangeSigmaUnits,true,aerialPriorRef.current,scenario.friction,{robust,pedestrianPolicy,recedingClearance});
      if(recedingClearance)loop=new CooperativeGroundLoop(restored);
      if(replayable)for(const batch of batches)for(let i=0;i<batch.steps;i++){
        if(loop){if(loop.settled(restored))break;loop.tick(restored);}
        else advanceCourtyardSimulation(restored,batch.command);
      }
      if(loop)independent=loop.mission;
      map.set(restored.map);restored.map=map;sim=restored;
      if(!replayable){setGoalStatus("Worker unavailable · mapping restarted on main thread");independent=undefined;autoExploration=undefined;autoMessage="";lastPlan=-Infinity;lastTelemetry=-1;}
      workerScanned=true;
    };
    if(typeof Worker!=="undefined"){
      try{
        worker=new Worker(new URL("../../lib/slam.worker.ts",import.meta.url),{type:"module"});
        const sessionWorker=worker;
        worker.onmessage=(event:MessageEvent<SlamWorkerResponse>)=>{
          if(worker!==sessionWorker)return;
          lastWorkerMessage=performance.now();
          const message=event.data;
          if(message.type==="ready"){workerReady=true;return;}
          if(pending&&replayable){batches.push(pending);if(message.snapshot.steps>12000){replayable=false;batches.length=0;}}
          pending=undefined;
          const {map:updatedMap,...snapshot}=message.snapshot;
          if(updatedMap)map.set(updatedMap);
          Object.assign(sim,snapshot);
          if(loop&&message.mission)Object.assign(loop.mission,message.mission);
          workerScanned=workerScanned||message.scanned;
        };
        worker.onerror=event=>{event.preventDefault();if(worker===sessionWorker)fallbackWorker();};
        worker.onmessageerror=()=>{if(worker===sessionWorker)fallbackWorker();};
        const request:SlamWorkerRequest={type:"init",prior:aerialPriorRef.current,scenario,robust,pedestrianPolicy,recedingClearance};
        worker.postMessage(request);
      }catch{fallbackWorker();}
    }


    const keyDown = (event: KeyboardEvent) => {
      if(cooperativeRef.current)return;
      if (doneAtRef.current||event.defaultPrevented||event.altKey || event.ctrlKey || event.metaKey || (event.target instanceof HTMLElement && event.target.closest("input,textarea,select,[contenteditable=true]"))) return;
      const key=event.key.length===1?event.key.toLowerCase():event.key;
      if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "w", "a", "s", "d"].includes(key)) {
        event.preventDefault();
        goalRef.current=null;setGoalMode(false);setGoalStatus("");
        explorationRef.current=false;setExploring(false);
        manualRef.current = true;
        setAutomatic(false);
        doneAtRef.current=0;
        setManual(true);
        pressed.add(key);
      }
    };
    const keyUp = (event: KeyboardEvent) => pressed.delete(event.key.length===1?event.key.toLowerCase():event.key);
    const clearKeys = () => pressed.clear();
    window.addEventListener("keydown", keyDown);
    window.addEventListener("keyup", keyUp);
    window.addEventListener("blur", clearKeys);
    const visibilityChanged=()=>{pressed.clear();lastFrame=0;lastWorkerMessage=performance.now();};
    document.addEventListener("visibilitychange",visibilityChanged);

    let paintedSteps=-1,paintedEngineering=false,paintedGoal:unknown=undefined,paintedStage=-1,paintedComplete=false,completionElapsed=0;
    let lastCampusGroundScan=-1;
    const presentFinale=()=>{
      const frozen=map.slice(),priorCells=aerialPriorRef.current?.reduce((n,v)=>n+Number(v!==0),0)??0;
      const isCooperative=cooperativeRef.current&&Boolean(independent?.terminal);
      const ground=isCooperative?independent?.evidence(sim.time,sim.odometry):undefined;
      const groundUncertainty=uncertaintyEllipse(sim.filter).major*SCENE_SCALE;
       const auth=cooperativeAuthorization(aerialEvidenceRef.current,priorCells,ground,sim.scans,groundUncertainty);
      // Even the cinematic approach is authorized by measured SLAM evidence,
      // not a zero-uncertainty fiction or a forced closing animation.
      const candidate:HumanoidHandoff=(isCooperative&&!auth.allowed)||sim.scans<12||(!isCooperative&&!courtyardRouteComplete(sim))?{status:"hold",distanceM:0,clearanceM:.42,knownCells:0}:selectHumanoidCorridor(frozen,sim.odometry,groundUncertainty);
      const routePlan=isCooperative&&auth.allowed?planHumanoidRoute(frozen,candidate):undefined;
      const coop=isCooperative?cooperativeEvidence(aerialEvidenceRef.current,priorCells,ground,sim.scans,sim.time,routePlan,groundUncertainty):undefined;
      const decision:HumanoidHandoff=isCooperative&&!routePlan?{status:"hold",distanceM:0,clearanceM:.42,knownCells:0}:candidate;
      setFinaleEvidence({map:frozen,decision,route:routePlan,reason:coop?.reason});
      if(autoExploration?.reason||ground?.explorationEnd){
        const result=retainMissionResult({map:frozen,decision,trail:sim.trail,aerial:aerialEvidenceRef.current,groundPose:mapToScene(sim.odometry.x,sim.odometry.y),scans:sim.scans,observedCells:map.reduce((n,v)=>n+Number(Math.abs(v)>.2),0),priorCells,loops:sim.loopClosures,rmse:simulationDiagnostics(sim).positionRmse,metrics:groundMetrics(sim),scenario,simTime:sim.time,explorationEnd:ground?.explorationEnd??autoExploration?.reason??"no-eligible-frontier",independent:ground,cooperative:coop});
        window.dispatchEvent(new CustomEvent(MISSION_RESULT_EVENT,{detail:result}));
      }
      setStage(3);worker?.terminate();worker=undefined;
    };
    const draw = (now: number) => {
      if (document.hidden) { lastFrame = 0; animationFrame = requestAnimationFrame(draw); return; }

      const frameTime=Math.max(0,(now-(lastFrame||now))/1000),elapsed=frameTime;
      if(frameTime>0)fps=fps?fps*.92+.08/frameTime:1/frameTime;
      lastFrame=now;
      if(doneAtRef.current&&!pending&&paintedComplete){
        completionElapsed=storyMode?Math.min(3.2,completionElapsed+Math.min(.25,elapsed)):completedMapHoldElapsed(completionElapsed,elapsed);
        if(completionElapsed>=(storyMode?3.2:SLAM_COMPLETION_HOLD_SECONDS)){presentFinale();return;}
        animationFrame=requestAnimationFrame(draw);return;
      }
      const requested=doneAtRef.current?0:simulationElapsed(elapsed,playbackScaleRef.current);
      // Backpressure: slow the presentation clock when the engine is behind.
      // Already accepted steps are never discarded.
      accumulator+=acceptSimulationDemand(requested,accumulator,(pending?.steps??0)*SLAM_DT);
      // Slow rendering is not a worker failure. Only actual errors or timeout trigger fallback.
      if(worker&&(!workerReady||pending)&&now-lastWorkerMessage>5000)fallbackWorker();
      const goal=goalRef.current;
      if(goal&&(goal!==plannedGoal||sim.time-lastPlan>=.5)){
        plannedGoal=goal;lastPlan=sim.time;
        planned=planKnownPath(map,sim.odometry,goal);
        setGoalStatus(Math.hypot(goal.x-sim.odometry.x,goal.y-sim.odometry.y)<12?"Goal reached (estimated pose)":planned.length?"Navigating observed free space":"No known safe path · choose a mapped free point");
      }
      if(loop)independent=loop.mission;
      else if(explorationRef.current)independent??=new AutonomousGroundMission(sim.time,sim.odometry,sim.blockedSteps,false,recedingClearance);
      else {independent=undefined;independentRetained=false;}
      const independentCommand=loop?undefined:independent?.update(sim.time,map,sim.odometry,sim.blockedSteps);
      if(independent){
        const e=independent.evidence(sim.time,sim.odometry);
        const message=e.phase==="explore"?`Independent exploration · ${independent.frontier?.informationGain??0} nearby unknown cells · ${e.frontiersReached} reached`:e.phase==="return"?"Returning to initial estimated pose through observed free space":`Holding · ${e.returnOutcome} · estimated home error ${(e.homeErrorUnits*SCENE_SCALE).toFixed(2)} m`;
        const prediction=sim.pedestrian?` · Pedestrian ${sim.pedestrian.action}${sim.pedestrian.limitReason?` (${sim.pedestrian.limitReason})`:""} · ${sim.pedestrian.observations} observations`:"";
        if(message+prediction!==autoMessage){autoMessage=message+prediction;setGoalStatus(autoMessage);}
      }
      const autonomous=!explorationRef.current&&!manualRef.current&&!engineeringRef.current&&!goal;
      if(autonomous&&!autoExploration&&courtyardRouteComplete(sim))autoExploration=new BoundedExploration(sim.time,sim.odometry,sim.blockedSteps);
      const autoCommand=autonomous&&autoExploration?autoExploration.update(sim.time,map,sim.odometry,sim.blockedSteps):undefined;
      if(autonomous&&autoExploration){
        const message=autoExploration.reason?(autoExploration.reason==="budget"?"Exploration time budget reached · settling":"No eligible reachable frontier · settling"):`Autonomous frontier exploration · ${autoExploration.frontier?.informationGain??0} nearby unknown cells · ${Math.max(0,FRONTIER_BUDGET_SECONDS-(sim.time-autoExploration.startTime)).toFixed(0)} s budget`;
        if(message!==autoMessage){autoMessage=message;setGoalStatus(message);}
      }
      const command=autoCommand??independentCommand??(goal?(Math.hypot(goal.x-sim.odometry.x,goal.y-sim.odometry.y)<12?{speed:0,turn:0}:followKnownPath(sim.odometry,planned)):manualRef.current?{
        speed:(pressed.has("ArrowUp")||pressed.has("w")?105:0)-(pressed.has("ArrowDown")||pressed.has("s")?75:0),
        turn:(pressed.has("ArrowRight")||pressed.has("d")?2.3:0)-(pressed.has("ArrowLeft")||pressed.has("a")?2.3:0)
      }:doneAtRef.current?{speed:0,turn:0}:undefined);
      const finishedAutonomously=autonomous&&Boolean(autoExploration?.reason)&&courtyardRouteComplete(sim);
      const independentSettled=Boolean(independent?.terminal)&&Math.abs(sim.linearVelocity)<2&&Math.abs(sim.angularVelocity)<.05;
      if(independentSettled&&!pending)accumulator=0;
      let scanned=workerScanned;workerScanned=false;
      if(worker){
        if(!finishedAutonomously&&!independentSettled&&!doneAtRef.current&&workerReady&&!pending&&accumulator+1e-9>=2*SLAM_DT){
          pending={steps:Math.min(15,Math.floor((accumulator+1e-9)/SLAM_DT)),command};
          accumulator-=pending.steps*SLAM_DT;
          const request:SlamWorkerRequest={type:"advance",batch:pending};
          lastWorkerMessage=now;
          try{worker.postMessage(request);}catch{fallbackWorker();}
        }
      }else{
        let mainThreadSteps=0;
        while(!finishedAutonomously&&!independentSettled&&!doneAtRef.current&&accumulator+1e-9>=SLAM_DT&&mainThreadSteps<15){
          if(loop?.settled(sim))break;
          scanned=(loop?loop.tick(sim):advanceCourtyardSimulation(sim,command))||scanned;
          accumulator-=SLAM_DT;
          mainThreadSteps++;
          if(autonomous&&!autoExploration&&courtyardRouteComplete(sim))break;
        }
      }
      const {truth,estimate,rawOdometry,beams,trail}=sim;
      window.dispatchEvent(new CustomEvent("pg-slam-motion",{detail:{...truth}}));
      window.dispatchEvent(new CustomEvent("pg-slam-wheels",{detail:{left:sim.leftWheel,right:sim.rightWheel}}));
      // Keep each range scan fixed at its own acquisition pose.
      if(scanned||sim.scans===0){
        window.dispatchEvent(new CustomEvent("pg-slam-pose",{detail:{...estimate}}));
        window.dispatchEvent(new CustomEvent("pg-slam-sensor",{detail:{pose:{...sim.scanPose},beams}}));
        mapDirty=true;
        observedCells=map.reduce((count,value)=>count+(Math.abs(value)>.2?1:0),0);
        {
          const image=cameraFrame(sim.scanPose);
          edgeCount=image.features;
          if(cameraContext&&cameraPixels){cameraPixels.data.set(image.rgb);cameraContext.putImageData(cameraPixels,0,0);}
          if(edgeContext&&edgePixels){edgePixels.data.set(image.edges);edgeContext.putImageData(edgePixels,0,0);}
          const live=liveSensorCanvas.current?.getContext("2d");
          if(live){live.drawImage(cameraCanvas,0,0);live.drawImage(edgeCanvas,160,0);const depth=live.createImageData(160,80);depth.data.set(image.range);live.putImageData(depth,320,0);}
        }
      }
      if(!cooperativeRef.current&&independent?.terminal&&!independentRetained&&!pending&&independentSettled){
        independentRetained=true;
        const evidence=independent.evidence(sim.time,sim.odometry);
        const frozen=map.slice();
        const result=retainMissionResult({map:frozen,decision:{status:"hold",distanceM:0,clearanceM:.42,knownCells:0},trail:sim.trail,aerial:aerialEvidenceRef.current,groundPose:mapToScene(sim.odometry.x,sim.odometry.y),scans:sim.scans,observedCells:map.reduce((n,v)=>n+Number(Math.abs(v)>.2),0),priorCells:aerialPriorRef.current?.reduce((n,v)=>n+Number(v!==0),0)??0,loops:sim.loopClosures,rmse:simulationDiagnostics(sim).positionRmse,metrics:groundMetrics(sim),scenario,simTime:sim.time,explorationEnd:evidence.explorationEnd??"no-eligible-frontier",independent:evidence});
        window.dispatchEvent(new CustomEvent(MISSION_RESULT_EVENT,{detail:result}));
      }
      const routeDone=courtyardRouteComplete(sim);
      const complete=!pending&&((finishedAutonomously&&routeDone)||(cooperativeRef.current&&independentSettled));
      if(complete&&!doneAtRef.current){
        doneAtRef.current=now;accumulator=0;
        window.dispatchEvent(new CustomEvent("pg-slam-sensor",{detail:{pose:{...sim.scanPose},beams:[]}}));
      }
      const nextStage=sim.scans<8?1:2;
      if(nextStage!==lastStage){lastStage=nextStage;setStage(nextStage);}
      if(sim.time-lastTelemetry>=.25||complete){
        lastTelemetry=sim.time;
        const wallTime=Math.max(0,(performance.now()-wallStart)/1000);
        setRuntime({fps,uncertainty:uncertaintyEllipse(sim.filter).major*SCENE_SCALE,backend:workerReady?"web worker":"main thread",traction:Math.abs(sim.drive.leftTraction)+Math.abs(sim.drive.rightTraction),torque:Math.max(Math.abs(sim.drive.leftTorque),Math.abs(sim.drive.rightTorque)),slip:Math.max(Math.abs(sim.drive.left-sim.drive.contactLeft),Math.abs(sim.drive.right-sim.drive.contactRight))*SCENE_SCALE,wallTime,realTimeFactor:wallTime>0?sim.time/wallTime:0,debt:Math.max(0,accumulator)+(pending?.steps??0)*SLAM_DT});
        setGroundPose(mapToScene(sim.odometry.x,sim.odometry.y));
        if(aerialEvidenceRef.current?.localRegistration&&sim.scans!==lastCampusGroundScan){
          lastCampusGroundScan=sim.scans;
          setCampusGroundLayer(createCampusGroundLayer(aerialEvidenceRef.current,map,sim.scans));
        }
        const diagnostics=simulationDiagnostics(sim);
        setStats({scans:sim.scans,cells:observedCells,error:Math.hypot(estimate.x-sim.scanPose.x,estimate.y-sim.scanPose.y),drift:Math.hypot(rawOdometry.x-truth.x,rawOdometry.y-truth.y),edges:edgeCount,velocity:sim.linearVelocity,limited:sim.limited,rmse:diagnostics.positionRmse,baselineRmse:diagnostics.rawOdometryRmse,headingRmse:diagnostics.headingRmseDeg,loops:sim.loopClosures,rpe:diagnostics.rpeMeters,waypoint:Math.min(sim.waypoint-1,route.length-1),simTime:sim.time,blocked:sim.blockedSteps,support:sim.scanSupport,observability:sim.observability,recovery:sim.recoveryAttempts,recovering:sim.recoveryTicks>0,routeComplete:routeDone,missionComplete:complete,routeBenchmarkSeconds:autoExploration?.startTime??0,frontierSeconds:autoExploration?Math.max(0,(autoExploration.endTime??sim.time)-autoExploration.startTime):0,frontierEnd:autoExploration?.reason??"",frontierSettleSeconds:autoExploration?.endTime===undefined?0:Math.max(0,sim.time-autoExploration.endTime)});
      }

      if(!complete&&!mapDirty&&paintedSteps===sim.steps&&paintedEngineering===engineeringRef.current&&paintedGoal===goal&&paintedStage===nextStage){animationFrame=requestAnimationFrame(draw);return;}
      paintedSteps=sim.steps;paintedEngineering=engineeringRef.current;paintedGoal=goal;paintedStage=nextStage;
      if (mapDirty && occupancyContext && occupancyPixels) {
        const pixels=occupancyPixels.data;
        for(let k=0;k<map.length;k++){
          const value=map[k],probability=occupancyProbability(value),strength=Math.abs(value)<.2?0:Math.abs(probability-.5)*2;
          // The weak aerial prior must not be visually confused with confirmed free space.
          const priorOnly=Boolean(aerialPriorRef.current?.[k])&&Math.abs(value-(aerialPriorRef.current?.[k]??0))<1e-5;
          const rgb=storyMode?(value>0?[215,237,251]:[31,94,149]):(value>0?[220,230,224]:[39,82,86]),i=k*4;
          const base=storyMode?[8,20,39]:[12,23,31];
          pixels[i]=priorOnly?89:base[0]+(rgb[0]-base[0])*strength;
          pixels[i+1]=priorOnly?78:base[1]+(rgb[1]-base[1])*strength;
          pixels[i+2]=priorOnly?115:base[2]+(rgb[2]-base[2])*strength;pixels[i+3]=255;
        }
        occupancyContext.putImageData(occupancyPixels,0,0);mapDirty=false;
      }
      context.imageSmoothingEnabled=false;
      context.drawImage(occupancyCanvas,0,0,W,H);
      context.imageSmoothingEnabled=true;
      // A metric reference grid is a coordinate aid, not mapped geometry.
      context.save();context.strokeStyle="rgba(170,208,210,.08)";context.lineWidth=1;context.beginPath();
      for(let x=0;x<W;x+=scaleBarLength){context.moveTo(x,0);context.lineTo(x,H);}
      for(let y=0;y<H;y+=scaleBarLength){context.moveTo(0,y);context.lineTo(W,y);}
      context.stroke();context.restore();
      const displayedFrontier=autonomous?autoExploration?.frontier:undefined;
       const activeGoal=independent?.activeGoal??displayedFrontier?.goal??goal,activePath=independent?.activePath??displayedFrontier?.path??planned;
      if(activeGoal){
        context.save();context.strokeStyle="#f3b77b";context.lineWidth=2;context.setLineDash([5,4]);context.beginPath();context.moveTo(sim.odometry.x,sim.odometry.y);activePath?.forEach(p=>context.lineTo(p.x,p.y));context.stroke();context.setLineDash([]);context.beginPath();context.arc(activeGoal.x,activeGoal.y,9,0,Math.PI*2);context.stroke();context.restore();
      }
      // Actual observed target history and its forecast in the estimated map frame.
      if(sim.pedestrian?.history.length){
        context.save();context.fillStyle="#ffe0ee";context.strokeStyle="#ffe0ee";context.lineWidth=1.5;
        context.beginPath();sim.pedestrian.history.forEach((p,i)=>i?context.lineTo(p.x/SCENE_SCALE,p.y/SCENE_SCALE):context.moveTo(p.x/SCENE_SCALE,p.y/SCENE_SCALE));context.stroke();
        for(const p of sim.pedestrian.history){context.beginPath();context.arc(p.x/SCENE_SCALE,p.y/SCENE_SCALE,2.4,0,Math.PI*2);context.fill();}context.restore();
      }
      if(sim.pedestrian?.forecast){
        const f=sim.pedestrian.forecast;context.save();context.strokeStyle="#f2a4c7";context.fillStyle="rgba(242,164,199,.09)";context.lineWidth=1.5;context.setLineDash([4,3]);context.beginPath();
        f.points.forEach((p,i)=>i?context.lineTo(p.x/SCENE_SCALE,p.y/SCENE_SCALE):context.moveTo(p.x/SCENE_SCALE,p.y/SCENE_SCALE));context.stroke();context.setLineDash([]);
        f.points.forEach((p,i)=>{if(i%2!==0)return;const r=f.radii[i]/SCENE_SCALE;context.beginPath();context.arc(p.x/SCENE_SCALE,p.y/SCENE_SCALE,r,0,Math.PI*2);context.fill();context.stroke();});
        context.restore();
      }
      // Keep diagnostic trajectories distinct from occupancy probabilities.
      if(engineeringRef.current){
        const ellipse=uncertaintyEllipse(sim.filter);
        context.save();context.strokeStyle="#d0b4ff";context.lineWidth=1.5;context.beginPath();context.ellipse(sim.odometry.x,sim.odometry.y,Math.max(.5,ellipse.major),Math.max(.5,ellipse.minor),ellipse.angle,0,Math.PI*2);context.stroke();context.restore();
        for(const [poses,color,dash] of [[sim.truthTrail,"#e8ebee",[6,5]],[sim.rawTrail,"#e6ad68",[3,5]]] as const){
          context.save();context.strokeStyle=color;context.lineWidth=1.6;context.setLineDash([...dash]);context.beginPath();
          poses.forEach((p,i)=>i?context.lineTo(p.x,p.y):context.moveTo(p.x,p.y));context.stroke();context.restore();
        }
      }
      context.strokeStyle = "#55d9e3";
      context.lineWidth = 3;
      context.lineJoin="round";context.lineCap="round";
      context.beginPath();
      trail.forEach((pose, index) => index ? context.lineTo(pose.x, pose.y) : context.moveTo(pose.x, pose.y));
      context.lineTo(sim.odometry.x,sim.odometry.y);context.stroke();
      // Rays remain at the last estimated acquisition pose; marker follows the live prediction.
      context.strokeStyle = "rgba(121,217,229,0.12)";context.lineWidth=1;context.beginPath();
      for (let index = 0; !complete&&index < beams.length; index += 2) {
        const beam = beams[index];
        const beamAngle = estimate.a + beam.a;
        const x = estimate.x + beam.r * Math.cos(beamAngle);
        const y = estimate.y + beam.r * Math.sin(beamAngle);
        context.moveTo(estimate.x, estimate.y);
        context.lineTo(x, y);
        if (beam.hit) {
          context.fillStyle = "#efc68f";
          context.fillRect(x - 1, y - 1, 2, 2);
        }
      }
      context.stroke();
      context.save();
      context.translate(sim.odometry.x, sim.odometry.y);
      context.rotate(sim.odometry.a);
      context.fillStyle="#132b33";context.strokeStyle="#b9f1ee";context.lineWidth=2.5;
      context.beginPath();context.arc(0,0,14,0,Math.PI*2);context.fill();context.stroke();
      context.beginPath();context.moveTo(23,0);context.lineTo(7,-7);context.lineTo(7,7);context.closePath();context.fillStyle="#b9f1ee";context.fill();
      context.fillStyle="#55d9e3";context.beginPath();context.arc(0,0,3,0,Math.PI*2);context.fill();
      context.restore();

      // Ground truth and matched-input raw odometry are diagnostics, never the main map.
      if(engineeringRef.current){
        context.strokeStyle="#f3b77b";context.setLineDash([4,4]);context.beginPath();
        context.moveTo(truth.x,truth.y);context.lineTo(rawOdometry.x,rawOdometry.y);context.stroke();context.setLineDash([]);
        context.strokeRect(rawOdometry.x-5,rawOdometry.y-5,10,10);
        context.strokeStyle="#e5eef5";context.beginPath();context.arc(truth.x,truth.y,7,0,Math.PI*2);context.stroke();
      }
      context.save();context.fillStyle="#0c171fe8";context.fillRect(10,H-40,scaleBarLength+26,30);
      context.strokeStyle="#d8e6e5";context.lineWidth=2;context.beginPath();context.moveTo(20,H-20);context.lineTo(20+scaleBarLength,H-20);context.moveTo(20,H-25);context.lineTo(20,H-15);context.moveTo(20+scaleBarLength,H-25);context.lineTo(20+scaleBarLength,H-15);context.stroke();
      context.fillStyle="#d8e6e5";context.font="13px sans-serif";context.textAlign="center";context.fillText("1 m",20+scaleBarLength/2,H-25);context.restore();

      // Paint the final observed map once; freeze the engine and remove the last scan fan.
      // The hold advances only while visible, then the separate 3D finale takes over.
      if(complete){paintedComplete=true;completionElapsed=0;worker?.terminate();worker=undefined;}
      animationFrame = requestAnimationFrame(draw);
    };

    animationFrame = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(animationFrame);
      worker?.terminate();worker=undefined;
      window.removeEventListener("keydown", keyDown);
      window.removeEventListener("keyup", keyUp);
      window.removeEventListener("blur", clearKeys);
      document.removeEventListener("visibilitychange",visibilityChanged);
      pressed.clear();
    };
  }, [active, run, storyMode]);

  useEffect(() => {
    window.dispatchEvent(new CustomEvent("pg-slam-state", { detail: { active } }));
    return () => { window.dispatchEvent(new CustomEvent("pg-slam-state", { detail: { active: false } })); };
  }, [active]);
  useEffect(() => { window.dispatchEvent(new CustomEvent("pg-intro-stage", { detail: { stage } })); }, [stage]);
  useEffect(()=>{if(active)slamExit.current?.focus({preventScroll:true});},[active]);
  useEffect(()=>{
    if(!active||stage!==3)return;
    finaleEnter.current?.focus({preventScroll:true});
    // Wait for the rendered wave, then automatically reveal the actual homepage.
    // The fallback counts only visible time and never traps visitors on slow GPUs.
    let visibleTime=0,hold=0,stanceTime=0,last=performance.now(),finished=false;
    const advance=()=>{
      const now=performance.now(),dt=Math.min(.25,Math.max(0,(now-last)/1000));last=now;
      if(document.hidden||finished||interactionHoldRef.current)return;
      visibleTime+=dt;
      const host=document.querySelector<HTMLElement>(".pg-campus-render");
      if(host?.dataset.humanoidGreetingComplete==="true")hold+=dt;
      // A verified terminal stance can close the experience without a wave.
      // Never count a withheld marker-based greeting as an observed gesture.
      stanceTime=cooperativeRef.current&&host?.dataset.humanoidExecutionVerified==="true"?stanceTime+dt:0;
      // Give an authorized wave time to finish and remain visible. A
      // withheld or interrupted gesture can still end in a safe stance.
      const settledRoute=stanceTime>=4&&host?.dataset.greetingActive!=="true"&&host?.dataset.humanoidGreetingComplete!=="true";
      const safeHold=cooperativeRef.current&&visibleTime>=3&&(finaleEvidence?.decision.status==="hold"||host?.dataset.humanoidExecutionVerified==="false");
      if(hold>=.65||settledRoute||safeHold||visibleTime>(cooperativeRef.current?100:35)||(graphicsUnavailable&&visibleTime>=1)){
        finished=true;markIntroductionSeen();
        const reason=hold>=.65?"presentation-complete":settledRoute?"route-complete":safeHold?"safe-hold":"presentation-fallback";
        if(storyMode){setStoryEnding(reason);return;}
        document.documentElement.dataset.welcomeHandoff=hold>=.65?"greeting-complete":settledRoute?"route-complete":"fallback";
        window.dispatchEvent(new CustomEvent("pg-experience-closed",{detail:{reason:hold>=.65?"presentation-complete":settledRoute?"route-complete":safeHold?"safe-hold":"presentation-fallback"}}));
        window.scrollTo({top:0,behavior:"instant"});
      }
    };
    const timer=window.setInterval(advance,100);
    return()=>window.clearInterval(timer);
  },[active,stage,graphicsUnavailable,finaleEvidence,storyMode]);
  useEffect(() => {
    if (!summary || !summaryReturnFocus.current) return;
    summaryClose.current?.focus({preventScroll:true});
    summaryReturnFocus.current = false;
  }, [summary]);

  const setManualMode = (enabled: boolean) => {
    explorationRef.current=false;setExploring(false);
    goalRef.current=null;setGoalMode(false);setGoalStatus("");
    
    setAutomatic(false);
    manualRef.current = enabled;
    doneAtRef.current = 0;
    if(!enabled){scenarioRef.current=GROUND_SCENARIOS.nominal;setScenarioId("nominal");setStage(0);setRun(value=>value+1);setStats({scans:0,cells:0,error:0,drift:0,edges:0,velocity:0,limited:false,rmse:0,baselineRmse:0,headingRmse:0,loops:0,rpe:0,waypoint:0,simTime:0,blocked:0,support:0,observability:0,recovery:0,recovering:false,routeComplete:false,missionComplete:false,routeBenchmarkSeconds:0,frontierSeconds:0,frontierEnd:"",frontierSettleSeconds:0});}
    setManual(enabled);
    keys.current.clear();
  };

  const startIndependentScenario=(id:GroundScenarioId)=>{
    scenarioRef.current=GROUND_SCENARIOS[id];setScenarioId(id);
    setAutomatic(false);manualRef.current=false;setManual(false);doneAtRef.current=0;
    explorationRef.current=true;setExploring(true);goalRef.current=null;setGoalMode(false);setGoalStatus("Finding reachable frontiers · no preset route…");
    keys.current.clear();setStage(0);setRun(value=>value+1);
  };
  const startExploration=()=>{if(explorationRef.current){setManualMode(true);return;}startIndependentScenario("nominal");};

  useEffect(()=>{
    if(!flight&&!active&&!summary)return;
    const dismiss=(event:KeyboardEvent)=>{
      if(event.key!=="Escape"||document.querySelector("dialog[open]"))return;
      const button=document.querySelector<HTMLButtonElement>(".pg-campus-flight .pg-flight-skip,.pg-intro-top button,.pg-reduced-summary button");
      if(button){event.preventDefault();button.click();}
    };
    window.addEventListener("keydown",dismiss);
    return()=>window.removeEventListener("keydown",dismiss);
  },[flight,active,summary]);

  return <>
    {flight && <ExperienceLoading onCancel={finish} story={storyMode}/>}
    {(flight || active) && <CampusFlight
      key={flightRun}
      firstVisit={firstVisit}
      storyMode={storyMode}
      visitorIntent={visitorIntent}
      enabled={flight || active}
      intro={flight}
      timeScale={cinematicFlightScale(automatic)}
      finaleDecision={stage===3?finaleEvidence?.decision:undefined}
      visitorOffset={visitorOffset}
      cooperative={cooperative}
      humanoidRoute={stage===3?finaleEvidence?.route:undefined}
      onComplete={(senderPrior,senderEvidence) => {
        if (!flightPending.current) return;
        // Own the exact receiver snapshot before any synchronous event can
        // expose the handoff. Never retain sender-owned mutable arrays.
        const prior=senderPrior?.slice();
        const evidence=senderEvidence?structuredClone(senderEvidence):undefined;
        // The cinematic route lands at the prescribed launch pad; the independent
        // cooperative experiment additionally requires an observed landing candidate.
        const registered=!!evidence?.localRegistration&&!!prior?.some(v=>v!==0);
        const landed=cooperative?!!evidence?.landingExecuted&&evidence.landing?.status==="candidate":evidence?.flight?.contactVerified===true;
        const priorCount=validatedAerialPriorCount(prior);
        const spatiallyVerified=verifiedRegisteredPriorPayload(prior,evidence?.aerialTransfer);
        const accepted=spatiallyVerified&&(cooperative?cooperativeAerialAccepted(evidence,priorCount):verifiedAerialHandoff(evidence,priorCount));
        const stageEvidence:StageEvidence={robot:"uav",transition:"aerial-handoff",simulationSeconds:null,outcome:accepted?"accepted":"unverified",reason:accepted?undefined:!spatiallyVerified?"Registered weak-prior payload failed spatial verification":cooperative?"No complete authorized aerial inspection and contact-verified registered handoff":"No contact-verified landing with a registered nonempty local prior",evidence:{scans:evidence?.scanCount??0,registered,landingExecuted:landed,landingEndpointErrorM:evidence?.landingEndpointErrorM??null,inspectionGoals:evidence?.exploration?.completedGoals??0,returned:evidence?.exploration?.returned??false,priorCells:priorCount,spatiallyVerified,excludedPriorCells:evidence?.aerialTransfer?.excludedPriorCells??0}};
        window.dispatchEvent(new CustomEvent(MISSION_STAGE_EVENT,{detail:stageEvidence}));
        setCampusEvidence(evidence);aerialEvidenceRef.current=evidence;
        if(initialMode==="engineering"||initialMode==="cooperative"){engineeringRef.current=true;setEngineering(true);}
        if(cooperative){explorationRef.current=true;setExploring(true);manualRef.current=false;setManual(false);setGoalStatus("Evaluating mapped frontiers");}
        // Never seed ground SLAM with an unverified landing/registration. The
        // independent ground mission can still operate on its own measurements.
        // In cooperative mode the complete acceptance contract is stronger than
        // contact and nonempty registration alone. Never seed with a rejected prior.
        const transferred=accepted?prior:undefined;
        if(cooperative){const captured=captureAerialPriorEvidence(transferred,accepted,priorCount);if(captured)window.dispatchEvent(new CustomEvent(AERIAL_PRIOR_EVIDENCE_EVENT,{detail:captured}));}
        aerialPriorRef.current=transferred;setAerialPriorCells(transferred?.reduce((n,v)=>n+Number(v!==0),0)??0);
        flightPending.current = false;
        setFlight(false);
        setStage(0);
        setRun((value) => value + 1);
        setActive(true);
      }}
      onSkip={finish}
      onUnavailable={()=>setGraphicsUnavailable(true)}
    />}
    {active && <div className="pg-intro-overlay" data-story-view={storyMode&&!engineering&&!graphicsUnavailable?"true":undefined} data-presentation={automatic&&!engineering?"preview":"research"} data-stage={stage} data-campus-survey={mappedSurvey?"osm-468190902":"unavailable"} data-mapping-source={mappingSource} data-local-registration={campusEvidence?.localRegistration?.kind??"unavailable"} data-aerial-prior-cells={aerialPriorCells} data-aerial-transfer-accounting={campusEvidence?.aerialTransfer?.accounting?JSON.stringify({...campusEvidence.aerialTransfer.accounting,weakPriorCells:campusEvidence.aerialTransfer.weakPriorCells,excludedPriorCells:campusEvidence.aerialTransfer.excludedPriorCells}):undefined} data-map-completed={completing} data-finale-decision={stage===3?finaleEvidence?.decision.status:undefined} data-finale-distance={stage===3?finaleEvidence?.decision.distanceM:undefined} data-finale-clearance={stage===3?finaleEvidence?.decision.clearanceM:undefined} data-finale-known-cells={stage===3?finaleEvidence?.decision.knownCells:undefined} data-waypoint={stats.waypoint} data-sim-time={stats.simTime.toFixed(2)} data-wall-time={runtime.wallTime.toFixed(2)} data-real-time-factor={runtime.realTimeFactor.toFixed(2)} data-blocked-steps={stats.blocked} data-route-complete={stats.routeComplete} data-route-benchmark-seconds={stats.routeBenchmarkSeconds.toFixed(3)} data-frontier-seconds={stats.frontierSeconds.toFixed(3)} data-frontier-end={stats.frontierEnd} data-frontier-settle-seconds={stats.frontierSettleSeconds.toFixed(3)} data-exploration={exploring} data-slam-backend={runtime.backend} data-preview-complete={automatic&&stage===3&&stats.missionComplete} role="dialog" aria-labelledby="beyond-map-title" aria-modal="true">
      <div className="pg-intro-top">
        <div className="pg-chapter-heading"><MissionActRail act={stage===3?2:1}/>{storyMode&&<StoryActRail act={stage===3?2:1}/>}<span className="pg-chapter-kicker">{stage===3?"03 / 03 · WELCOME":`02 / 03 · ${publicProfile.name}`}</span><h2 id="beyond-map-title">{storyMode?(stage===3?"The curiosity continues.":"Understanding the unseen."):stage===3?"From map to motion":mappedSurvey?"Mapping the DUTH campus":"Mapping the unseen"}</h2></div>
        {stage!==3&&<button ref={slamExit} type="button" className="pg-experience-exit" onClick={finish}>Exit SLAM · Continue to portfolio</button>}
      </div>
      {stage!==3&&<div className="pg-scientific-bridge" data-cooperative={cooperative} data-mission-explanation={completing?"complete":mappingSource}><MissionHandoff kind="ground" priorCells={aerialPriorCells} hasSurvey={mappedSurvey}/><p><strong>{completing?"Mapping result":mappingSource==="aerial-prior"?"Air-to-ground handoff":mappingSource==="retained-only"?"Aerial survey to local mapping":"Independent local mapping"}</strong> {cooperative&&!automatic?`Experimental mission · ${campusEvidence?.exploration?.completedGoals??0} inspection goals reached · aerial handoff ${cooperativeAerialAccepted(campusEvidence,aerialPriorCells)?"authorized":"unverified"} · independent ground navigation. A separate motion forecast can limit travel when modeled pedestrian clearance is insufficient.`:mappingExplanation}</p><small>{missionExplanation.scope}{cooperative&&!automatic?" Prediction uses simulated range/bearing observations and a simple constant-velocity baseline, not a thesis-trained model.":""}</small>{!cooperative&&<div className="pg-mission-personal-note">{missionIdentity.mapping}</div>}<VisitorConnection stage={groundConnection} intent={visitorIntent}/></div>}
      <div className={`pg-intro-scene${mappedSurvey&&stage!==3?" pg-campus-mapping-scene":""}`}>
        {stage!==3&&<div className="pg-slam-view-window" aria-label={graphicsUnavailable?"3D view unavailable":"Live 3D TurtleBot view"}>{graphicsUnavailable?<p role="status" style={{padding:16,color:"#e2e8f0",lineHeight:1.6}}>3D rendering is unavailable. The 2D SLAM map and navigation remain active.</p>:<span>LIVE 3D · TURTLEBOT / LiDAR</span>}</div>}
        <div className="pg-mapping-stack">
        {stage!==3&&<figure style={{margin:0,background:"#071421",color:"#e2e8f0",padding:6}}><figcaption style={{fontSize:11}}>Robot sensor view · synthetic RGB / Sobel edges / planar range</figcaption><canvas ref={liveSensorCanvas} width={480} height={80} aria-label="Live simulated robot camera, computed edge image and planar range strip" style={{display:"block",width:"100%",height:"auto"}}/></figure>}
        {mappedSurvey&&stage!==3&&<figure className="pg-campus-survey-map"><figcaption><strong>DUTH · ECE buildings A &amp; B</strong><span>Aerial observations · scan-order replay + live local ground posterior</span></figcaption><canvas ref={campusCanvas} width={480} height={480} aria-label="Campus survey: retained simulated LiDAR returns over the mapped ECE footprint"/><div className="pg-campus-survey-key"><span>Dashed: OSM reference</span><span>Teal: ground returns</span><span>Amber: elevated returns</span><span>Cyan box: schematic launch-area patch</span><span>Green / cream: observed ground SLAM free / occupied (local patch only)</span></div><small>© <a href="https://www.openstreetmap.org/way/468190902" target="_blank" rel="noreferrer">OpenStreetMap contributors</a> · <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">ODbL</a>. Real mapped outline; simulated range data. The local SLAM model is schematically registered to the launch area; the marker is not a surveyed position.</small></figure>}
        <div className="pg-live-map"><span className="pg-map-label">{storyMode&&!engineering?(completing?"The map so far":"Live SLAM · observed space"):completing?"EXPLORATION COMPLETE · FINAL MAP":mappedSurvey?"LOCAL COURTYARD · LIVE SLAM":"ESTIMATED OCCUPANCY MAP"}</span><canvas ref={canvas} width={900} height={500} aria-label="SLAM occupancy map" style={{cursor:goalMode?"crosshair":undefined}} onClick={event=>{
          if(!goalMode)return;
          const rect=event.currentTarget.getBoundingClientRect();
          const scale=Math.min(rect.width/W,rect.height/H),left=rect.left+(rect.width-W*scale)/2,top=rect.top+(rect.height-H*scale)/2;
          const x=(event.clientX-left)/scale,y=(event.clientY-top)/scale;
          if(x<0||x>=W||y<0||y>=H)return;
          goalRef.current={x,y};
          setGoalStatus("Planning from observed map…");
        }}/></div></div>
        {storyMode&&stage!==3&&<div className="pg-story-ground-caption"><span>{completing?"From perception to possibility":"02 / UNDERSTAND"}</span><p>{missionIdentity.mapping}</p></div>}
        <div className="pg-intro-scan-label" role="status"><i />{completing?"Local map completed":phases[stage]}</div>
        {stage!==3&&<p className="pg-slam-view-legend">{graphicsUnavailable?"2D mapping remains available. ":""}<span><i className="pg-map-key pg-map-key--unknown"/>Unknown</span>{aerialPriorCells>0&&<span><i className="pg-map-key pg-map-key--prior"/>Weak aerial prior</span>}<span><i className="pg-map-key pg-map-key--free"/>Observed free</span><span><i className="pg-map-key pg-map-key--occupied"/>Occupied</span><span><i className="pg-map-key pg-map-key--path"/>Estimated path</span><span><i className="pg-map-key pg-map-key--pose"/>Estimated pose</span><span><i className="pg-map-key pg-map-key--hit"/>LiDAR hit</span>{cooperative&&<><span><i className="pg-map-key pg-map-key--human"/>Measured pedestrian history</span><span><i className="pg-map-key pg-map-key--forecast"/>Forecast and modeled margin</span></>}</p>}
        {stage===3&&<div className="pg-humanoid-finale">
          {finaleEvidence&&<figure className="pg-finale-map" aria-label="Frozen local occupancy map and candidate motion corridor"><canvas ref={finaleMap} width={NX} height={NY} aria-label="Completed local occupancy map"/><figcaption>{finaleEvidence.route?`Planned ${finaleEvidence.route.distanceM.toFixed(2)} m · ${finaleEvidence.route.steps.length} alternating footsteps`:finaleEvidence.decision.status==="candidate"?"Selected 0.54 m approach · estimated free corridor":"No authorized observed-free route · hold"}<span>{stats.scans} ground scans · {stats.cells} observed cells</span><span>{finaleEvidence.decision.status==="candidate"?`${finaleEvidence.decision.knownCells} corridor cells checked`:"Unknown or insufficient free space"}</span></figcaption><div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:4,marginTop:6}}><canvas ref={headImage} width={128} height={96} data-sensor-frame="unavailable" aria-label="Actual simulated humanoid head camera"/><canvas ref={headRange} width={128} height={96} aria-label="Humanoid simulated axial depth or sparse range fallback"/></div><figcaption>Head RGB / axial depth (sparse fallback) · <span ref={headStatus}>Awaiting sensor frame</span></figcaption></figure>}
          <div className="pg-finale-caption">{finaleEvidence&&<MissionHandoff kind="humanoid" scans={stats.scans} candidate={finaleEvidence.decision.status==="candidate"}/>}<strong>{publicProfile.name}</strong><span>{publicProfile.role} · {publicProfile.degree}, {publicProfile.universityShort} {publicProfile.graduation}</span><p className="pg-finale-decision">{finaleEvidence?.route?`Ground map → ${finaleEvidence.route.points.length-1} observed-free segments · world-frame LIPM / IK. Execution is recorded separately.`:finaleEvidence?.decision.status==="candidate"?"Ground map → humanoid command: a 0.54 m observed-free approach. LIPM / inverse kinematics.":`Ground map → hold. ${finaleEvidence?.reason??"Insufficient observed free space."} ${cooperative?"Greeting withheld: route not verified.":"Stationary greeting."}`}</p><p className="pg-finale-direction">Aerial observations → ground SLAM → motion decision. The selected start and heading use the local map frame; the gait is a reduced-order simulation.</p><p className="pg-finale-vision">{missionIdentity.motion}</p>{storyMode&&<p className="pg-story-motion-status">{finaleEvidence?.decision.status==="candidate"?"Motion reference selected from the observed map.":"The robot remains still when the map cannot support safe motion."}</p>}<VisitorConnection stage={finaleConnection} intent={visitorIntent}/>{!automatic&&!graphicsUnavailable&&<div style={{display:"flex",flexWrap:"wrap",gap:6,marginBottom:8}}><button type="button" aria-pressed={interactionHold} onClick={()=>{const hold=!interactionHoldRef.current;interactionHoldRef.current=hold;setInteractionHold(hold);}}>{interactionHold?"Resume automatic handoff":"Stay with robot"}</button>{interactionHold&&<><span style={{flexBasis:"100%",fontSize:12}}>Move the simulated marker-equipped visitor (not a real-person detector).</span>{[-1,0,1].map(offset=><button type="button" key={offset} aria-pressed={visitorOffset===offset} onClick={()=>setVisitorOffset(offset)}>{offset<0?"Visitor left":offset>0?"Visitor right":"Visitor center"}</button>)}</>}</div>}{storyMode&&storyEnding&&<p className="pg-story-endline">The next chapter is still being written.</p>}<button ref={finaleEnter} type="button" onClick={finish}>{storyMode?"Explore my portfolio ↗":"Continue now ↗"}</button></div>
        </div>}
      </div>
      {stage!==3&&<div className="pg-intro-bottom">
        <span className="pg-slam-status"><span className="pg-slam-status-title">SYNTHETIC 2D SLAM · {playbackScale}× simulation time</span>{!cooperative&&<span className="pg-slam-progress-track" aria-hidden="true"><i style={{width:`${Math.min(100,100*stats.waypoint/(route.length-1))}%`}}/></span>}<span>{exploring?"Independent exploration / return":`Route benchmark · ${stats.waypoint}/${route.length-1} waypoints`} · {stats.scans} scans · {stats.cells} observed cells</span><small>{stats.simTime.toFixed(1)} simulated seconds · {aerialPriorCells} aerial prior cells{mappedSurvey?" · geographic reference: OSM way 468190902":" · source-based campus survey unavailable"}</small></span>
        {!completing&&!cooperative&&<div>
          <button type="button" onClick={() => {  setAutomatic(false); engineeringRef.current = !engineeringRef.current; doneAtRef.current = 0; setEngineering(engineeringRef.current); }} aria-expanded={engineering}>{engineering ? "Hide engineering details" : "Engineering details"}</button>
          {(!automatic||engineering)&&<button type="button" aria-pressed={enhancedGraphics} onClick={()=>{const enabled=!enhancedGraphics;setEnhancedGraphics(enabled);window.dispatchEvent(new CustomEvent("pg-cinematic-graphics",{detail:{enabled}}));}}>{enhancedGraphics?"Balanced graphics":"Cinematic graphics"}</button>}
          {!automatic&&<button type="button" aria-pressed={goalMode} onClick={()=>{if(goalMode){goalRef.current=null;setGoalMode(false);setGoalStatus("");}else{setManualMode(true);setGoalMode(true);setGoalStatus("Click a mapped free point");}}}>{goalMode?"Cancel goal":"Set goal"}</button>}
          {(!automatic||engineering)&&<button type="button" aria-pressed={exploring} onClick={startExploration}>{exploring?"Stop exploration":"Autonomous explore & return"}</button>}
          {(!automatic||engineering)&&<button type="button" onClick={() => setManualMode(!manualRef.current)}>{manual ? "Autonomous demo" : "Drive simulation"}</button>}
        </div>}
      </div>
      }{(goalMode||exploring||(!manual&&stage!==3&&goalStatus))&&<p role="status" className="pg-sim-legend">{goalStatus}</p>}
      {engineering && <>
        {stage!==3&&!cooperative&&<div className="pg-sim-legend" aria-label="Reproducible ground scenarios"><strong>Ground experiment · {GROUND_SCENARIOS[scenarioId].label} · seed {GROUND_SCENARIOS[scenarioId].seed}</strong><p>Restart independent exploration with a different simulated sensor or contact condition.</p>{(Object.keys(GROUND_SCENARIOS) as GroundScenarioId[]).map(id=><button type="button" key={id} style={{margin:"4px 8px 4px 0"}} onClick={()=>startIndependentScenario(id)}>{GROUND_SCENARIOS[id].label}</button>)}</div>}
        <div className="pg-telemetry" aria-label="Live simulation diagnostics">
          <div><span>SLAM BACKEND</span><strong>{runtime.backend}</strong></div>
          <div><span>SIM / WALL TIME</span><strong>{stats.simTime.toFixed(1)} / {runtime.wallTime.toFixed(1)} s</strong></div>
          <div><span>REAL-TIME FACTOR</span><strong>{runtime.realTimeFactor.toFixed(2)}×</strong></div>
          <div title="Accepted simulated seconds not yet acknowledged by the engine"><span>SIMULATION DEBT</span><strong>{runtime.debt.toFixed(2)} s</strong></div>
          <div><span>RENDER FPS</span><strong>{runtime.fps.toFixed(1)}</strong></div>
          <div title="Illustrative covariance, not a calibrated confidence interval"><span>2σ POSITION MAJOR AXIS</span><strong>{runtime.uncertainty.toFixed(3)} m*</strong></div>
          <div><span>MAP OBSERVED</span><strong>{(stats.cells / (NX * NY) * 100).toFixed(1)}%</strong></div>
          <div><span>LAST-SCAN POSITION ERROR</span><strong>{(stats.error*SCENE_SCALE).toFixed(3)} m*</strong></div>
          <div><span>RAW ODOMETRY POSITION ERROR</span><strong>{(stats.drift*SCENE_SCALE).toFixed(3)} m*</strong></div>
          <div><span>SOBEL EDGE PIXELS</span><strong>{stats.edges}</strong></div>
          <div><span>SLAM POSITION RMSE</span><strong>{stats.scans?`${stats.rmse.toFixed(3)} m*`:"—"}</strong></div>
           <div><span>RAW ODOMETRY RMSE</span><strong>{stats.scans?`${stats.baselineRmse.toFixed(3)} m*`:"—"}</strong></div>
           <div><span>ACCEPTED LOOP CONSTRAINTS</span><strong>{stats.loops}</strong></div>
           <div><span>ADJACENT-SCAN RPE</span><strong>{stats.scans?`${stats.rpe.toFixed(3)} m*`:"—"}</strong></div>
           <div><span>HEADING RMSE</span><strong>{stats.scans?`${stats.headingRmse.toFixed(2)}°`:"—"}</strong></div>
           <div><span>SCAN SAMPLES</span><strong>{stats.scans}</strong></div>
          <div><span>LINEAR SPEED</span><strong>{stats.velocity.toFixed(1)} u/s</strong></div>
          <div title="Sum of absolute model wheel traction forces"><span>CONTACT TRACTION</span><strong>{runtime.traction.toFixed(2)} N*</strong></div>
          <div title="Maximum absolute model shaft torque"><span>WHEEL TORQUE</span><strong>{runtime.torque.toFixed(2)} N·m*</strong></div>
          <div><span>SHAFT / CONTACT SLIP</span><strong>{runtime.slip.toFixed(3)} m/s*</strong></div>
          <div><span>LiDAR BRAKING</span><strong>{stats.limited ? "LIMITING" : "CLEAR"}</strong></div>
          <div><span>ROUTE PROGRESS</span><strong>{stats.waypoint}/{route.length-1}</strong></div>
          <div><span>BLOCKED PHYSICS TICKS</span><strong>{stats.blocked}</strong></div>
          <div><span>SCAN–MAP SUPPORT</span><strong>{(stats.support*100).toFixed(1)}%</strong></div>
          <div title="Normalized local translational information eigenvalue ratio; not a calibrated covariance"><span>SCAN OBSERVABILITY</span><strong>{stats.observability.toFixed(3)}</strong></div>
          <div><span>RECOVERY ATTEMPTS</span><strong>{stats.recovery}{stats.recovering ? " · TURNING" : ""}</strong></div>
          <div><span>SIMULATION TIME</span><strong>{stats.simTime.toFixed(1)} s</strong></div>
        </div>
        <p className="pg-sim-legend">Map and pose marker: SLAM estimate · white outline: simulated ground truth · amber: uncorrected odometry baseline. * Metres use the illustrative rendering scale (1 u = 0.012 m), not surveyed distances. Forces and torques use an illustrative 3 kg differential-drive model, not measured TurtleBot specifications. RMSE is sampled at scan updates in the known initial frame. The raw-odometry baseline integrates the same measured wheel-encoder increments without SLAM or gyroscope corrections; it is not the separately exaggerated legacy baseline. Dashed white and amber paths indicate simulated truth and uncorrected odometry. Wheel odometry and a separately simulated gyroscope feed an EKF; the experimental cooperative and low-traction modes additionally use a noisy scalar ground-speed sensor and observation-driven command damping (not pixel optical flow); coarse-to-fine matching is refined with robust point-to-line ICP when map support improves. Loop constraints use bounded nonlinear SE(2) graph optimization with retained scan replay. Violet ellipse: modeled 2σ position uncertainty (not calibrated against hardware). Online RMSE is not retrospectively aligned. RPE uses adjacent scan poses. Camera imagery is synthetic. The 3D TurtleBot shows simulated ground truth; the map marker shows the estimated pose. Cyan 3D rays show noisy LiDAR measurements in the shared courtyard geometry, inspired by a campus photograph; dimensions are illustrative.</p>
      </>}
      {stage!==3 && !completing && (!automatic||engineering) && <div className="pg-camera-panel" aria-label="SLAM camera controls">
        <span>CAMERA VIEW</span>
        {["orbit","follow","top","front","left","right","rear"].map(mode=><button type="button" key={mode} aria-pressed={cameraMode===mode} onClick={()=>{setCameraMode(mode);window.dispatchEvent(new CustomEvent("pg-slam-camera",{detail:{mode}}));}}>{mode[0].toUpperCase()+mode.slice(1)}</button>)}
        <button type="button" className="pg-camera-drag" aria-label="Rotate camera; use arrow keys or drag" aria-pressed={cameraMode==="free"} onKeyDown={event=>{const delta:Record<string,[number,number]>={ArrowLeft:[-15,0],ArrowRight:[15,0],ArrowUp:[0,15],ArrowDown:[0,-15]};if(!delta[event.key])return;event.preventDefault();event.stopPropagation();const [dx,dy]=delta[event.key];setCameraMode("free");window.dispatchEvent(new CustomEvent("pg-slam-camera-rotate",{detail:{dx,dy}}));}} onPointerDown={event=>{event.currentTarget.setPointerCapture(event.pointerId);cameraDrag.current={x:event.clientX,y:event.clientY};}} onPointerMove={event=>{if(!cameraDrag.current)return;const dx=event.clientX-cameraDrag.current.x,dy=event.clientY-cameraDrag.current.y;cameraDrag.current={x:event.clientX,y:event.clientY};setCameraMode("free");window.dispatchEvent(new CustomEvent("pg-slam-camera-rotate",{detail:{dx,dy}}));}} onPointerUp={()=>{cameraDrag.current=null;}} onPointerCancel={()=>{cameraDrag.current=null;}}>Drag to rotate ↔</button>
      </div>}
      {stage!==3 && !cooperative && !completing && (!automatic||manual||engineering) && <div className="pg-drive-controls">
        <span>{manual ? "Manual mode" : exploring?"Frontier exploration":"Autonomous demo"} · WASD / arrows</span>
        {[["ArrowLeft", "←"], ["ArrowUp", "↑"], ["ArrowDown", "↓"], ["ArrowRight", "→"]].map(([key, label]) =>
          <button key={key} type="button" aria-label={`Drive simulation ${key}`} onPointerDown={(event) => {
            event.currentTarget.setPointerCapture(event.pointerId);
            setManualMode(true);
            keys.current.add(key);
          }} onPointerUp={() => keys.current.delete(key)} onPointerCancel={() => keys.current.delete(key)}>{label}</button>,
        )}
      </div>}
    </div>}
    {summary && <div className="pg-reduced-summary" role="dialog" aria-modal="true" aria-labelledby="reduced-story-title">
      <div>
        <p className="clean-label">A reduced-motion introduction</p>
        <h2 id="reduced-story-title">A journey through robotics</h2>
        <ol>
          {flightNarrative.map(chapter => <li key={chapter.label} data-narrative-chapter={chapter.label.slice(0,2)}><span className="pg-transcript-label">{chapter.label}</span><strong>{chapter.title}</strong><p>{chapter.text}</p></li>)}
        </ol>
        <p className="pg-transcript-note">The drone provides an uncertain aerial map prior; the ground robot refines it with LiDAR and odometry. The completed local map determines whether the humanoid may approach or must hold. {missionExplanation.direction} {missionExplanation.scope}</p>
        <VisitorConnection stage={finaleConnection} intent={visitorIntent}/><button ref={summaryClose} type="button" onClick={finish}>Continue to portfolio</button>
      </div>
    </div>}
  </>;
}
