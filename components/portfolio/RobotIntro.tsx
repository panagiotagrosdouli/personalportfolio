"use client";

import { useEffect, useRef, useState } from "react";
import { createCourtyardSimulation, advanceCourtyardSimulation, courtyardRouteComplete, SLAM_DT, SCENE_SCALE, simulationDiagnostics, occupancyProbability, route, cameraFrame, mapToScene, type CampusEvidence, W, H, NX, NY } from "@/lib/portfolioSlam";
import dynamic from "next/dynamic";
import {planKnownPath,followKnownPath,planFrontier,type Goal,type FrontierPlan} from "@/lib/slamNavigation";
import {uncertaintyEllipse} from "@/lib/slamFusion";
import type {SimulationBatch,SlamWorkerRequest,SlamWorkerResponse} from "@/lib/slamWorkerProtocol";
import {CINEMATIC_PREVIEW_TIME_SCALE,simulationElapsed,acceptSimulationDemand,completedMapHoldElapsed,SLAM_COMPLETION_HOLD_SECONDS} from "@/lib/experienceTiming";
import {drawCampusSurvey,surveyReplayScan} from "@/lib/campusSurvey";

const CampusFlight = dynamic(() => import("./CampusFlight").then(module => module.CampusFlight), { ssr: false });

const INTRO_STORAGE_KEY = "pg-cinematic-intro-v2";
const WELCOME = "Welcome. Explore Panagiota Grosdouli’s engineering journey, from electrical and computer engineering at Democritus University of Thrace to computer vision, trajectory prediction and robotics.";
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

export function RobotIntro({initialMode="flight"}:{initialMode?:"flight"|"slam"|"research"}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [active, setActive] = useState(false);
  const [automatic, setAutomatic] = useState(false);
  const [flight, setFlight] = useState(false);
  const [flightRun,setFlightRun]=useState(0);
  const [summary, setSummary] = useState(false);
  const [graphicsUnavailable,setGraphicsUnavailable]=useState(false);
  const [run, setRun] = useState(0);
  const [stage, setStage] = useState(0);
  const [voice, setVoice] = useState(false);
  const [narrationStatus,setNarrationStatus]=useState("");
  const narrationSession=useRef(0);
  const [manual, setManual] = useState(false);
  const explorationRef=useRef(false);
  const [exploring,setExploring]=useState(false);
  const [runtime,setRuntime]=useState({fps:0,uncertainty:0,backend:"main thread",traction:0,torque:0,slip:0,wallTime:0,realTimeFactor:0,debt:0});
  const [engineering, setEngineering] = useState(false);
  const [enhancedGraphics,setEnhancedGraphics]=useState(false);
  const [cameraMode,setCameraMode]=useState("orbit");
  const cameraDrag=useRef<{x:number;y:number}|null>(null);
  const engineeringRef = useRef(false);
  const doneAtRef = useRef(0);
  const flightPending = useRef(false);
  const aerialPriorRef=useRef<Float32Array|undefined>(undefined);
  const [campusEvidence,setCampusEvidence]=useState<CampusEvidence|undefined>(undefined);
  const campusCanvas=useRef<HTMLCanvasElement>(null);
  const [groundPose,setGroundPose]=useState({x:0,z:0});
  const [aerialPriorCells,setAerialPriorCells]=useState(0);
  const goalRef=useRef<Goal|null>(null);
  const [goalMode,setGoalMode]=useState(false);
  const [goalStatus,setGoalStatus]=useState("");
  const [stats, setStats] = useState({ scans: 0, cells: 0, error: 0, drift: 0, edges: 0, velocity: 0, limited: false, rmse: 0, baselineRmse: 0, headingRmse: 0, loops:0, rpe:0, waypoint: 0, simTime: 0, blocked: 0, support: 0, observability: 0, recovery: 0, recovering: false, routeComplete:false });
  const completing=stage!==3&&stats.routeComplete&&!manual&&!engineering&&!exploring;
  const mappedSurvey=Boolean(campusEvidence?.footprint&&campusEvidence.scanCount>0);
  useEffect(()=>{
    const ctx=campusCanvas.current?.getContext("2d");if(!ctx||!campusEvidence?.footprint||stage===3)return;
    drawCampusSurvey(ctx,campusEvidence,surveyReplayScan(campusEvidence.scanCount,stats.simTime,completing),groundPose);
  },[campusEvidence,stats.simTime,groundPose,completing,stage]);
  const playbackScale=automatic&&!engineering?CINEMATIC_PREVIEW_TIME_SCALE:1;
  const playbackScaleRef=useRef(playbackScale);
  const keys = useRef(new Set<string>());
  const manualRef = useRef(false);
  const summaryClose = useRef<HTMLButtonElement>(null);
  const humanoidTarget=useRef<HTMLButtonElement>(null);
  const finaleEnter=useRef<HTMLButtonElement>(null);
  const slamExit=useRef<HTMLButtonElement>(null);
  const summaryReturnFocus = useRef(false);

  useEffect(() => { engineeringRef.current = engineering; }, [engineering]);
  useEffect(() => { playbackScaleRef.current=playbackScale; }, [playbackScale]);

  const finish = () => {
    narrationSession.current+=1;
    setNarrationStatus("");
    explorationRef.current=false;setExploring(false);
    goalRef.current=null;setGoalMode(false);setGoalStatus("");
    flightPending.current = false;
    aerialPriorRef.current=undefined;setAerialPriorCells(0);setCampusEvidence(undefined);
    markIntroductionSeen();
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    setVoice(false);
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
    window.dispatchEvent(new Event("pg-experience-closed"));

  };

  useEffect(() => {
    const launchFlight = (preview:boolean) => {
      explorationRef.current=false;setExploring(false);
      aerialPriorRef.current=undefined;setAerialPriorCells(0);setCampusEvidence(undefined);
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
      setStats({ scans: 0, cells: 0, error: 0, drift: 0, edges: 0, velocity: 0, limited: false, rmse: 0, baselineRmse: 0, headingRmse: 0, loops:0, rpe:0, waypoint: 0, simTime: 0, blocked: 0, support: 0, observability: 0, recovery: 0, recovering: false, routeComplete:false });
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
      explorationRef.current=false;setExploring(false);
      aerialPriorRef.current=undefined;setAerialPriorCells(0);setCampusEvidence(undefined);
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
      setStats({ scans: 0, cells: 0, error: 0, drift: 0, edges: 0, velocity: 0, limited: false, rmse: 0, baselineRmse: 0, headingRmse: 0, loops:0, rpe:0, waypoint: 0, simTime: 0, blocked: 0, support: 0, observability: 0, recovery: 0, recovering: false, routeComplete:false });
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
    const initialFrame=requestAnimationFrame(initialMode==="slam"?launchSlam:initialMode==="research"?launchResearch:launch);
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

    let sim=createCourtyardSimulation(2026,1.2,true,aerialPriorRef.current);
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
    let fps=0,frontier:FrontierPlan|undefined,lastFrontierPlan=-Infinity,lastFrontierPosition={...sim.odometry},frontierContact=0;
    const excludedFrontiers:Goal[]=[];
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
      const restored=createCourtyardSimulation(2026,1.2,true,aerialPriorRef.current);
      if(replayable)for(const batch of batches)for(let i=0;i<batch.steps;i++)advanceCourtyardSimulation(restored,batch.command);
      map.set(restored.map);restored.map=map;sim=restored;
      if(!replayable){setGoalStatus("Worker unavailable · mapping restarted on main thread");frontier=undefined;lastFrontierPlan=-Infinity;excludedFrontiers.length=0;lastPlan=-Infinity;lastTelemetry=-1;}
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
          workerScanned=workerScanned||message.scanned;
        };
        worker.onerror=event=>{event.preventDefault();if(worker===sessionWorker)fallbackWorker();};
        worker.onmessageerror=()=>{if(worker===sessionWorker)fallbackWorker();};
        const request:SlamWorkerRequest={type:"init",prior:aerialPriorRef.current};
        worker.postMessage(request);
      }catch{fallbackWorker();}
    }


    const keyDown = (event: KeyboardEvent) => {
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
    const presentFinale=()=>{setStage(3);worker?.terminate();worker=undefined;};
    const draw = (now: number) => {
      if (document.hidden) { lastFrame = 0; animationFrame = requestAnimationFrame(draw); return; }

      const frameTime=Math.max(0,(now-(lastFrame||now))/1000),elapsed=frameTime;
      if(frameTime>0)fps=fps?fps*.92+.08/frameTime:1/frameTime;
      lastFrame=now;
      if(doneAtRef.current&&!pending&&paintedComplete){
        completionElapsed=completedMapHoldElapsed(completionElapsed,elapsed);
        if(completionElapsed>=SLAM_COMPLETION_HOLD_SECONDS){presentFinale();return;}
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
      if(explorationRef.current){
        const reached=frontier&&Math.hypot(sim.odometry.x-frontier.goal.x,sim.odometry.y-frontier.goal.y)<10;
        if(reached||sim.time-lastFrontierPlan>=4||sim.blockedSteps>frontierContact){
          const stalled=frontier&&sim.time-lastFrontierPlan>=4&&Math.hypot(sim.odometry.x-lastFrontierPosition.x,sim.odometry.y-lastFrontierPosition.y)<10;
          if(frontier&&(reached||stalled||sim.blockedSteps>frontierContact)){excludedFrontiers.push(frontier.goal);frontier=undefined;}
          if(frontier){const path=planKnownPath(map,sim.odometry,frontier.goal);if(path.length)frontier.path=path;else{excludedFrontiers.push(frontier.goal);frontier=undefined;}}
          if(!frontier)frontier=planFrontier(map,sim.odometry,excludedFrontiers);
          lastFrontierPlan=sim.time;lastFrontierPosition={...sim.odometry};frontierContact=sim.blockedSteps;
          setGoalStatus(frontier?`Exploring · ${frontier.informationGain} nearby unknown cells`:"No reachable unvisited frontier · stopped safely");
        }
      }
      const command=explorationRef.current?(frontier?followKnownPath(sim.odometry,frontier.path):{speed:0,turn:0}):goal?(Math.hypot(goal.x-sim.odometry.x,goal.y-sim.odometry.y)<12?{speed:0,turn:0}:followKnownPath(sim.odometry,planned)):manualRef.current?{
        speed:(pressed.has("ArrowUp")||pressed.has("w")?105:0)-(pressed.has("ArrowDown")||pressed.has("s")?75:0),
        turn:(pressed.has("ArrowRight")||pressed.has("d")?2.3:0)-(pressed.has("ArrowLeft")||pressed.has("a")?2.3:0)
      }:doneAtRef.current?{speed:0,turn:0}:undefined;
      const finishedAutonomously=!explorationRef.current&&!manualRef.current&&!engineeringRef.current&&courtyardRouteComplete(sim);
      let scanned=workerScanned;workerScanned=false;
      if(worker){
        if(!finishedAutonomously&&!doneAtRef.current&&workerReady&&!pending&&accumulator+1e-9>=2*SLAM_DT){
          pending={steps:Math.min(15,Math.floor((accumulator+1e-9)/SLAM_DT)),command};
          accumulator-=pending.steps*SLAM_DT;
          const request:SlamWorkerRequest={type:"advance",batch:pending};
          lastWorkerMessage=now;
          try{worker.postMessage(request);}catch{fallbackWorker();}
        }
      }else{
        let mainThreadSteps=0;
        while(!finishedAutonomously&&!doneAtRef.current&&accumulator+1e-9>=SLAM_DT&&mainThreadSteps<15){
          scanned=advanceCourtyardSimulation(sim,command)||scanned;
          accumulator-=SLAM_DT;
          mainThreadSteps++;
          if(!explorationRef.current&&!manualRef.current&&!engineeringRef.current&&courtyardRouteComplete(sim))break;
        }
      }
      const {truth,estimate,rawOdometry:biasedOdometry,beams,trail}=sim;
      window.dispatchEvent(new CustomEvent("pg-slam-motion",{detail:{...truth}}));
      window.dispatchEvent(new CustomEvent("pg-slam-wheels",{detail:{left:sim.leftWheel,right:sim.rightWheel}}));
      // Keep each range scan fixed at its own acquisition pose.
      if(scanned||sim.scans===0){
        window.dispatchEvent(new CustomEvent("pg-slam-pose",{detail:{...estimate}}));
        window.dispatchEvent(new CustomEvent("pg-slam-sensor",{detail:{pose:{...sim.scanPose},beams}}));
        mapDirty=true;
        observedCells=map.reduce((count,value)=>count+(Math.abs(value)>.2?1:0),0);
        if(engineeringRef.current){
          const image=cameraFrame(sim.scanPose);
          edgeCount=image.features;
          if(cameraContext&&cameraPixels){cameraPixels.data.set(image.rgb);cameraContext.putImageData(cameraPixels,0,0);}
          if(edgeContext&&edgePixels){edgePixels.data.set(image.edges);edgeContext.putImageData(edgePixels,0,0);}
        }
      }
      const routeDone=courtyardRouteComplete(sim);
      const complete=!pending&&!explorationRef.current&&!manualRef.current&&!engineeringRef.current&&routeDone;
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
        const diagnostics=simulationDiagnostics(sim);
        setStats({scans:sim.scans,cells:observedCells,error:Math.hypot(estimate.x-sim.scanPose.x,estimate.y-sim.scanPose.y),drift:Math.hypot(biasedOdometry.x-truth.x,biasedOdometry.y-truth.y),edges:edgeCount,velocity:sim.linearVelocity,limited:sim.limited,rmse:diagnostics.positionRmse,baselineRmse:diagnostics.rawOdometryRmse,headingRmse:diagnostics.headingRmseDeg,loops:sim.loopClosures,rpe:diagnostics.rpeMeters,waypoint:Math.min(sim.waypoint-1,route.length-1),simTime:sim.time,blocked:sim.blockedSteps,support:sim.scanSupport,observability:sim.observability,recovery:sim.recoveryAttempts,recovering:sim.recoveryTicks>0,routeComplete:routeDone});
      }

      if(!complete&&!mapDirty&&paintedSteps===sim.steps&&paintedEngineering===engineeringRef.current&&paintedGoal===goal&&paintedStage===nextStage){animationFrame=requestAnimationFrame(draw);return;}
      paintedSteps=sim.steps;paintedEngineering=engineeringRef.current;paintedGoal=goal;paintedStage=nextStage;
      if (mapDirty && occupancyContext && occupancyPixels) {
        const pixels=occupancyPixels.data;
        for(let k=0;k<map.length;k++){
          const value=map[k],probability=occupancyProbability(value),strength=Math.abs(value)<.2?0:Math.abs(probability-.5)*2;
          // Distinguish genuinely unobserved, free and occupied cells. No ground-truth walls.
          const rgb=value>0?[220,230,224]:[39,82,86],i=k*4;
          pixels[i]=12+(rgb[0]-12)*strength;pixels[i+1]=23+(rgb[1]-23)*strength;pixels[i+2]=31+(rgb[2]-31)*strength;pixels[i+3]=255;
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
      const activeGoal=explorationRef.current?frontier?.goal:goal,activePath=explorationRef.current?frontier?.path:planned;
      if(activeGoal){
        context.save();context.strokeStyle="#f3b77b";context.lineWidth=2;context.setLineDash([5,4]);context.beginPath();context.moveTo(sim.odometry.x,sim.odometry.y);activePath?.forEach(p=>context.lineTo(p.x,p.y));context.stroke();context.setLineDash([]);context.beginPath();context.arc(activeGoal.x,activeGoal.y,9,0,Math.PI*2);context.stroke();context.restore();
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

      if (engineeringRef.current) {
        context.fillStyle = "rgba(7,20,33,0.95)";
        context.fillRect(585, 338, 303, 150);
        context.strokeStyle = "#366074";
        context.strokeRect(585, 338, 303, 150);
        context.font = "10px monospace";
        context.fillStyle = "#a9d8e2";
        context.fillText("SYNTHETIC CAMERA", 595, 354);
        context.fillText("SOBEL / EDGES", 744, 354);
        context.drawImage(cameraCanvas, 595, 363, 140, 80);
        context.drawImage(edgeCanvas, 744, 363, 134, 80);
        context.fillText(`Pixel processing · ${edgeCount} edge pixels`, 595, 463);
      }
      // Ground truth and the exaggerated legacy baseline are diagnostics, never the main map.
      if(engineeringRef.current){
        context.strokeStyle="#f3b77b";context.setLineDash([4,4]);context.beginPath();
        context.moveTo(truth.x,truth.y);context.lineTo(biasedOdometry.x,biasedOdometry.y);context.stroke();context.setLineDash([]);
        context.strokeRect(biasedOdometry.x-5,biasedOdometry.y-5,10,10);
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
  }, [active, run]);

  useEffect(() => {
    window.dispatchEvent(new CustomEvent("pg-slam-state", { detail: { active } }));
    return () => { window.dispatchEvent(new CustomEvent("pg-slam-state", { detail: { active: false } })); };
  }, [active]);
  useEffect(() => { window.dispatchEvent(new CustomEvent("pg-intro-stage", { detail: { stage } })); }, [stage]);
  useEffect(()=>{if(active)slamExit.current?.focus({preventScroll:true});},[active]);
  useEffect(()=>{
    if(!active||stage!==3)return;
    finaleEnter.current?.focus({preventScroll:true});
    const sync=()=>{
      const target=humanoidTarget.current;if(!target)return;
      const host=document.querySelector<HTMLElement>(".pg-campus-render");
      const values=host?.dataset.humanoidHitRect?.split(",").map(Number);
      if(!values||values.length!==4||!values.every(Number.isFinite)||graphicsUnavailable){target.hidden=true;return;}
      const [x,y,w,h]=values;
      target.hidden=false;Object.assign(target.style,{left:x+"%",top:y+"%",width:w+"%",height:h+"%"});
    };
    document.addEventListener("pg-rendered-frame",sync);sync();
    return()=>document.removeEventListener("pg-rendered-frame",sync);
  },[active,stage,graphicsUnavailable]);
  useEffect(() => {
    const stopWhenHidden=()=>{
      if(!document.hidden)return;
      narrationSession.current+=1;
      if("speechSynthesis" in window)window.speechSynthesis.cancel();
      setVoice(false);window.dispatchEvent(new CustomEvent("pg-speech-word",{detail:{word:""}}));
    };
    document.addEventListener("visibilitychange",stopWhenHidden);
    return()=>{document.removeEventListener("visibilitychange",stopWhenHidden);narrationSession.current+=1;if("speechSynthesis" in window)window.speechSynthesis.cancel();};
  }, []);
  useEffect(() => {
    if (!summary || !summaryReturnFocus.current) return;
    summaryClose.current?.focus({preventScroll:true});
    summaryReturnFocus.current = false;
  }, [summary]);

  const speakGuide = (message:string) => {
    setNarrationStatus("");
    if (!("speechSynthesis" in window)){setNarrationStatus("Voice is unavailable in this browser. You can read the welcome instead.");return;}
    const session=++narrationSession.current;
    window.speechSynthesis.cancel();
    setAutomatic(false);
    const utterance = new SpeechSynthesisUtterance(message);
    utterance.lang = "en-US";
    utterance.rate = 0.92;
    const local=window.speechSynthesis.getVoices().filter(v=>v.localService&&v.lang.toLowerCase().startsWith("en"));
    const preferred=local.find(v=>/natural|premium|enhanced/i.test(v.name))??local[0];
    if(!preferred){setVoice(false);setNarrationStatus("No local English voice is available. You can read the welcome instead.");return;}
    utterance.voice=preferred;
    utterance.onboundary=event=>{
      if(session!==narrationSession.current||event.name!=="word")return;
      const word=message.slice(event.charIndex).match(/^\S+/)?.[0]??"";
      window.dispatchEvent(new CustomEvent("pg-speech-word",{detail:{word}}));
    };
    utterance.onend = () => {if(session===narrationSession.current){setVoice(false);window.dispatchEvent(new CustomEvent("pg-speech-word",{detail:{word:""}}));}};
    utterance.onerror=()=>{if(session===narrationSession.current){setVoice(false);setNarrationStatus("Voice playback is unavailable.");window.dispatchEvent(new CustomEvent("pg-speech-word",{detail:{word:""}}));}};
    setVoice(true);
    window.speechSynthesis.speak(utterance);
  };
  const toggleNarration = () => {
    if(voice){++narrationSession.current;window.speechSynthesis.cancel();setVoice(false);return;}
    speakGuide(WELCOME);
  };
  const setManualMode = (enabled: boolean) => {
    explorationRef.current=false;setExploring(false);
    goalRef.current=null;setGoalMode(false);setGoalStatus("");
    
    setAutomatic(false);
    manualRef.current = enabled;
    doneAtRef.current = 0;
    if(!enabled){setStage(0);setRun(value=>value+1);setStats({scans:0,cells:0,error:0,drift:0,edges:0,velocity:0,limited:false,rmse:0,baselineRmse:0,headingRmse:0,loops:0,rpe:0,waypoint:0,simTime:0,blocked:0,support:0,observability:0,recovery:0,recovering:false,routeComplete:false});}
    setManual(enabled);
    keys.current.clear();
  };

  const startExploration=()=>{
    if(explorationRef.current){setManualMode(true);return;}
    setAutomatic(false);manualRef.current=false;setManual(false);doneAtRef.current=0;
    explorationRef.current=true;setExploring(true);goalRef.current=null;setGoalMode(false);setGoalStatus("Finding reachable frontiers…");
    keys.current.clear();setStage(0);setRun(value=>value+1);
  };

  useEffect(()=>{
    if(!flight&&!active&&!summary)return;
    const dismiss=(event:KeyboardEvent)=>{
      if(event.key!=="Escape"||document.querySelector("dialog[open]"))return;
      const button=document.querySelector<HTMLButtonElement>(".pg-campus-flight .pg-flight-skip,.pg-opening-cover .pg-loading-skip,.pg-intro-top button,.pg-reduced-summary button");
      if(button){event.preventDefault();button.click();}
    };
    window.addEventListener("keydown",dismiss);
    return()=>window.removeEventListener("keydown",dismiss);
  },[flight,active,summary]);

  return <>
    {flight && <div className="pg-opening-cover" role="dialog" aria-modal="true" aria-label="Preparing campus flight">
      <div className="pg-campus-caption"><span>01 / THE BEGINNING</span><strong>Every journey begins somewhere.</strong><p>Mine began at Democritus University of Thrace (DUTH), where I studied Electrical and Computer Engineering at the Kimmeria campus in Xanthi.</p><small>Preparing the interactive campus reconstruction…</small></div>
      <button autoFocus type="button" className="pg-loading-skip" onClick={finish}>Skip to portfolio ↗</button>
    </div>}
    {(flight || active) && <CampusFlight
      key={flightRun}
      enabled={flight || active}
      intro={flight}
      timeScale={automatic?CINEMATIC_PREVIEW_TIME_SCALE:1}
      onComplete={(prior,evidence) => {
        if (!flightPending.current) return;
        setCampusEvidence(evidence);
        aerialPriorRef.current=prior;setAerialPriorCells(prior?.reduce((n,v)=>n+Number(v!==0),0)??0);
        flightPending.current = false;
        setFlight(false);
        setStage(0);
        setRun((value) => value + 1);
        setActive(true);
      }}
      onSkip={finish}
      onUnavailable={()=>setGraphicsUnavailable(true)}
    />}
    {active && <div className="pg-intro-overlay" data-stage={stage} data-campus-survey={mappedSurvey?"osm-468190902":"unavailable"} data-map-completed={completing} data-waypoint={stats.waypoint} data-sim-time={stats.simTime.toFixed(2)} data-wall-time={runtime.wallTime.toFixed(2)} data-real-time-factor={runtime.realTimeFactor.toFixed(2)} data-blocked-steps={stats.blocked} data-route-complete={stats.routeComplete} data-exploration={exploring} data-slam-backend={runtime.backend} data-preview-complete={automatic&&stage===3&&stats.routeComplete} role="dialog" aria-labelledby="beyond-map-title" aria-modal="true">
      <div className="pg-intro-top">
        <div className="pg-chapter-heading"><span className="pg-chapter-kicker">{stage===3?"03 / 03 · MEET THE HUMANOID":"02 / 03 · LOCALIZATION & MAPPING"}</span><h2 id="beyond-map-title">{stage===3?"Welcome to my world":mappedSurvey?"Mapping the DUTH campus":"Mapping the unseen"}</h2></div>
        <button ref={slamExit} type="button" className="pg-experience-exit" onClick={finish}>{stage===3?"Continue to portfolio ↗":"Exit SLAM · Continue to portfolio"}</button>
      </div>
      <div className={`pg-intro-scene${mappedSurvey&&stage!==3?" pg-campus-mapping-scene":""}`}>
        {stage!==3&&<div className="pg-slam-view-window" aria-label={graphicsUnavailable?"3D view unavailable":"Live 3D TurtleBot view"}>{graphicsUnavailable?<p role="status" style={{padding:16,color:"#e2e8f0",lineHeight:1.6}}>3D rendering is unavailable. The 2D SLAM map and navigation remain active.</p>:<span>LIVE 3D · TURTLEBOT / LiDAR</span>}</div>}
        <div className="pg-mapping-stack">
        {mappedSurvey&&stage!==3&&<figure className="pg-campus-survey-map"><figcaption><strong>DUTH · ECE buildings A &amp; B</strong><span>Retained aerial observations · scan-order replay</span></figcaption><canvas ref={campusCanvas} width={480} height={480} aria-label="Campus survey: retained simulated LiDAR returns over the mapped ECE footprint"/><div className="pg-campus-survey-key"><span>Dashed: OSM reference</span><span>Teal: ground returns</span><span>Amber: elevated returns</span><span>Cyan box: local SLAM area</span></div><small>© <a href="https://www.openstreetmap.org/way/468190902" target="_blank" rel="noreferrer">OpenStreetMap contributors</a> · <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">ODbL</a>. Real mapped outline; simulated range data and approximate local registration.</small></figure>}
        <div className="pg-live-map"><span className="pg-map-label">{completing?"ROUTE COMPLETE · FINAL MAP":mappedSurvey?"LOCAL COURTYARD · LIVE SLAM":"ESTIMATED OCCUPANCY MAP"}</span><canvas ref={canvas} width={900} height={500} aria-label="SLAM occupancy map" style={{cursor:goalMode?"crosshair":undefined}} onClick={event=>{
          if(!goalMode)return;
          const rect=event.currentTarget.getBoundingClientRect();
          const scale=Math.min(rect.width/W,rect.height/H),left=rect.left+(rect.width-W*scale)/2,top=rect.top+(rect.height-H*scale)/2;
          const x=(event.clientX-left)/scale,y=(event.clientY-top)/scale;
          if(x<0||x>=W||y<0||y>=H)return;
          goalRef.current={x,y};
          setGoalStatus("Planning from observed map…");
        }}/></div></div>
        <div className="pg-intro-scan-label" role="status"><i />{completing?"Local map completed":phases[stage]}</div>
        {stage!==3&&<p className="pg-slam-view-legend">{graphicsUnavailable?"2D mapping remains available. ":""}<span><i className="pg-map-key pg-map-key--unknown"/>Unknown</span><span><i className="pg-map-key pg-map-key--free"/>Observed free</span><span><i className="pg-map-key pg-map-key--occupied"/>Occupied</span><span><i className="pg-map-key pg-map-key--path"/>Estimated path</span><span><i className="pg-map-key pg-map-key--pose"/>Current pose</span><span><i className="pg-map-key pg-map-key--hit"/>LiDAR hit</span></p>}
        {stage===3&&<div className="pg-humanoid-finale">
          <button ref={humanoidTarget} hidden type="button" className="pg-humanoid-enter" onClick={()=>{window.dispatchEvent(new Event("pg-activate-companion"));finish();}} aria-label="Select humanoid to enter portfolio"/>
          <div className="pg-finale-caption"><p>PANAGIOTA GROSDOULI · ELECTRICAL &amp; COMPUTER ENGINEER</p><strong>Welcome to my portfolio.</strong><span>{graphicsUnavailable?"3D rendering is unavailable. You can still enter the portfolio.":"Explore robotics, computer vision and intelligent systems."}</span><div className="pg-finale-actions"><button ref={finaleEnter} type="button" className="pg-finale-primary" onClick={()=>{window.dispatchEvent(new Event("pg-activate-companion"));finish();}} aria-label="Meet Panagiota — enter portfolio">Enter portfolio <span aria-hidden="true">↗</span></button><button type="button" className="pg-finale-audio" onClick={toggleNarration}>{voice?"Stop narration":"Listen to welcome"}</button></div>{narrationStatus&&<small role="status">{narrationStatus}</small>}</div>
        </div>}
      </div>
      {stage!==3&&<div className="pg-intro-bottom">
        <span className="pg-slam-status"><span className="pg-slam-status-title">SYNTHETIC 2D SLAM · {playbackScale}× simulation time</span><span className="pg-slam-progress-track" aria-hidden="true"><i style={{width:`${Math.min(100,100*stats.waypoint/(route.length-1))}%`}}/></span><span>{exploring?"Frontier exploration":`${stats.waypoint}/${route.length-1} waypoints`} · {stats.scans} scans · {stats.cells} observed cells</span><small>{stats.simTime.toFixed(1)} simulated seconds · {aerialPriorCells} aerial prior cells{mappedSurvey?" · geographic reference: OSM way 468190902":" · source-based campus survey unavailable"}</small></span>
        {!completing&&<div>
          <button type="button" onClick={() => {  setAutomatic(false); engineeringRef.current = !engineeringRef.current; doneAtRef.current = 0; setEngineering(engineeringRef.current); }} aria-expanded={engineering}>{engineering ? "Hide engineering details" : "Engineering details"}</button>
          {(!automatic||engineering)&&<button type="button" aria-pressed={enhancedGraphics} onClick={()=>{const enabled=!enhancedGraphics;setEnhancedGraphics(enabled);window.dispatchEvent(new CustomEvent("pg-cinematic-graphics",{detail:{enabled}}));}}>{enhancedGraphics?"Balanced graphics":"Cinematic graphics"}</button>}
          {!automatic&&<button type="button" aria-pressed={goalMode} onClick={()=>{if(goalMode){goalRef.current=null;setGoalMode(false);setGoalStatus("");}else{setManualMode(true);setGoalMode(true);setGoalStatus("Click a mapped free point");}}}>{goalMode?"Cancel goal":"Set goal"}</button>}
          {(!automatic||engineering)&&<button type="button" aria-pressed={exploring} onClick={startExploration}>{exploring?"Stop exploration":"Explore unknown space"}</button>}
          {(!automatic||engineering)&&<button type="button" onClick={() => setManualMode(!manualRef.current)}>{manual ? "Autonomous demo" : "Drive simulation"}</button>}
        </div>}
      </div>
      }{(goalMode||exploring)&&<p role="status" className="pg-sim-legend">{goalStatus}</p>}
      {engineering && <>

        <div className="pg-telemetry" aria-label="Live simulation diagnostics">
          <div><span>SLAM BACKEND</span><strong>{runtime.backend}</strong></div>
          <div><span>SIM / WALL TIME</span><strong>{stats.simTime.toFixed(1)} / {runtime.wallTime.toFixed(1)} s</strong></div>
          <div><span>REAL-TIME FACTOR</span><strong>{runtime.realTimeFactor.toFixed(2)}×</strong></div>
          <div title="Accepted simulated seconds not yet acknowledged by the engine"><span>SIMULATION DEBT</span><strong>{runtime.debt.toFixed(2)} s</strong></div>
          <div><span>RENDER FPS</span><strong>{runtime.fps.toFixed(1)}</strong></div>
          <div title="Illustrative covariance, not a calibrated confidence interval"><span>2σ POSITION MAJOR AXIS</span><strong>{runtime.uncertainty.toFixed(3)} m*</strong></div>
          <div><span>MAP OBSERVED</span><strong>{(stats.cells / (NX * NY) * 100).toFixed(1)}%</strong></div>
          <div><span>SLAM POSITION ERROR</span><strong>{(stats.error*SCENE_SCALE).toFixed(3)} m*</strong></div>
          <div><span>ODOMETRY BASELINE ERROR</span><strong>{(stats.drift*SCENE_SCALE).toFixed(3)} m*</strong></div>
          <div><span>SOBEL EDGE PIXELS</span><strong>{stats.edges}</strong></div>
          <div><span>SLAM POSITION RMSE</span><strong>{stats.scans?`${stats.rmse.toFixed(3)} m*`:"—"}</strong></div>
           <div><span>ODOMETRY POSITION RMSE</span><strong>{stats.scans?`${stats.baselineRmse.toFixed(3)} m*`:"—"}</strong></div>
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
          <div><span>CONTACT STOPS</span><strong>{stats.blocked}</strong></div>
          <div><span>SCAN–MAP SUPPORT</span><strong>{(stats.support*100).toFixed(1)}%</strong></div>
          <div title="Normalized local translational information eigenvalue ratio; not a calibrated covariance"><span>SCAN OBSERVABILITY</span><strong>{stats.observability.toFixed(3)}</strong></div>
          <div><span>RECOVERY ATTEMPTS</span><strong>{stats.recovery}{stats.recovering ? " · TURNING" : ""}</strong></div>
          <div><span>SIMULATION TIME</span><strong>{stats.simTime.toFixed(1)} s</strong></div>
        </div>
        <p className="pg-sim-legend">Map and pose marker: SLAM estimate · white outline: simulated ground truth · amber: uncorrected odometry baseline. * Metres use the illustrative rendering scale (1 u = 0.012 m), not surveyed distances. Forces and torques use an illustrative 3 kg differential-drive model, not measured TurtleBot specifications. RMSE is sampled at scan updates in the known initial frame. The uncorrected odometry baseline integrates the same biased encoder increments as the scan-corrected estimator, without scan updates. Dashed white and amber paths indicate simulated truth and uncorrected odometry. Wheel odometry and a separately simulated gyroscope feed an EKF; coarse-to-fine matching is refined with robust point-to-line ICP when map support improves. Loop constraints use bounded nonlinear SE(2) graph optimization with retained scan replay. Violet ellipse: modeled 2σ position uncertainty (not calibrated against hardware). Online RMSE is not retrospectively aligned. RPE uses adjacent scan poses. Camera imagery is synthetic. The 3D TurtleBot shows simulated ground truth; the map marker shows the estimated pose. Cyan 3D rays show noisy LiDAR measurements in the shared courtyard geometry, inspired by a campus photograph; dimensions are illustrative.</p>
      </>}
      {stage!==3 && !completing && (!automatic||engineering) && <div className="pg-camera-panel" aria-label="SLAM camera controls">
        <span>CAMERA VIEW</span>
        {["orbit","follow","top","front","left","right","rear"].map(mode=><button type="button" key={mode} aria-pressed={cameraMode===mode} onClick={()=>{setCameraMode(mode);window.dispatchEvent(new CustomEvent("pg-slam-camera",{detail:{mode}}));}}>{mode[0].toUpperCase()+mode.slice(1)}</button>)}
        <button type="button" className="pg-camera-drag" aria-label="Rotate camera; use arrow keys or drag" aria-pressed={cameraMode==="free"} onKeyDown={event=>{const delta:Record<string,[number,number]>={ArrowLeft:[-15,0],ArrowRight:[15,0],ArrowUp:[0,15],ArrowDown:[0,-15]};if(!delta[event.key])return;event.preventDefault();event.stopPropagation();const [dx,dy]=delta[event.key];setCameraMode("free");window.dispatchEvent(new CustomEvent("pg-slam-camera-rotate",{detail:{dx,dy}}));}} onPointerDown={event=>{event.currentTarget.setPointerCapture(event.pointerId);cameraDrag.current={x:event.clientX,y:event.clientY};}} onPointerMove={event=>{if(!cameraDrag.current)return;const dx=event.clientX-cameraDrag.current.x,dy=event.clientY-cameraDrag.current.y;cameraDrag.current={x:event.clientX,y:event.clientY};setCameraMode("free");window.dispatchEvent(new CustomEvent("pg-slam-camera-rotate",{detail:{dx,dy}}));}} onPointerUp={()=>{cameraDrag.current=null;}} onPointerCancel={()=>{cameraDrag.current=null;}}>Drag to rotate ↔</button>
      </div>}
      {stage!==3 && !completing && (!automatic||manual||engineering) && <div className="pg-drive-controls">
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
          <li><strong>Where it all began.</strong> The journey begins in Xanthi, Greece, in a simulated environment inspired by the engineering campus of Democritus University of Thrace (DUTH).</li>
          <li><strong>Perceive.</strong> Geometric range observations reveal the surrounding architecture.</li>
          <li><strong>Understand.</strong> A mobile robot builds a map and estimates its position.</li>
          <li><strong>Meet Panagiota.</strong> A friendly humanoid connects her academic journey, industry experience and passion for robotics.</li>
        </ol>
        <button ref={summaryClose} type="button" onClick={finish}>Continue to portfolio</button>
        <button type="button" onClick={toggleNarration}>{voice ? "Stop narration" : "Listen to the welcome"}</button>{narrationStatus&&<p role="status">{narrationStatus}</p>}
      </div>
    </div>}
  </>;
}
