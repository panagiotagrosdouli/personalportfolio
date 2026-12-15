"use client";
import {useEffect,useRef,useState} from "react";
type Reading={label:string;value:string};
const unavailable="—";
const withUnit=(value:string|undefined,unit="")=>value===undefined||!Number.isFinite(Number(value))?unavailable:value+unit;
/** The renderer publishes real simulated telemetry; no fabricated readings.
 * Throttle React updates independently of physics and rendering. */
export function MissionControl({enabled}:{enabled:boolean}){
 const [readings,setReadings]=useState<Reading[]>([]);
 const last=useRef(-Infinity);
 useEffect(()=>{
  if(!enabled)return;
  const collect=(event:Event)=>{
   const target=event.target;
   if(!(target instanceof HTMLElement)||!target.classList.contains("pg-campus-render")||performance.now()-last.current<250)return;
   last.current=performance.now();
   const d=target.dataset;
   const rpm=d.rotorSpeeds?.split(",")??[];
   setReadings([
    {label:"Mission phase",value:(d.missionPhase??"initializing").replaceAll("-"," ")},
    {label:"Altitude",value:withUnit(d.flightAltitude," u")},
    {label:"Speed",value:withUnit(d.flightSpeed," u/s")},
    {label:"Heading",value:withUnit(d.flightYaw,"°")},
    {label:"Total body tilt",value:withUnit(d.flightTilt,"°")},
    {label:"Wind",value:withUnit(d.simulatedWind," u/s")},
    {label:"Model thrust",value:withUnit(d.thrustForce," N*")},
    {label:"Body torque norm",value:withUnit(d.bodyTorque," N·m*")},
    {label:"Ground reaction",value:withUnit(d.groundNormalForce," N*")},
    ...Array.from({length:4},(_,i)=>({label:"Rotor "+(i+1),value:withUnit(rpm[i]," RPM")})),
    {label:"Test conditions",value:(d.aerialScenario??"nominal").replaceAll("-"," ")},
    {label:"GNSS signal",value:d.gnssAvailable===undefined?unavailable:d.gnssAvailable==="true"?"available":"outage"},
    {label:"GNSS updates",value:withUnit(d.gnssUpdates??d.aerialGnssUpdates)},
    ...(d.manualControlHz?[{label:"Manual guidance",value:withUnit(d.manualControlHz," Hz")},{label:"Position hold",value:(d.manualPositionHold??"off").replaceAll("-"," ")},{label:"Blocked guidance ticks",value:withUnit(d.manualBlockedTicks)}]:[]),
    ...(d.localAvoidance?[{label:"Local avoidance",value:d.localAvoidance.replaceAll("-"," ")},{label:"Stopping envelope",value:withUnit(d.avoidanceRequiredM," m")}]:[]),
    ...(d.voxelPlan?[{label:"3D A* decision",value:d.voxelPlan},{label:"Free ray voxels",value:withUnit(d.voxelFreeCells)},{label:"Occupied voxels",value:withUnit(d.voxelOccupiedCells)},{label:"Expanded A* states",value:withUnit(d.voxelPlanExpanded)}]:[]),
    ...(d.predictionDecision?[{label:"Moving hypotheses",value:withUnit(d.dynamicTrackCount)},{label:"Motion forecast",value:d.predictionDecision.replaceAll("-"," ")}]:[]),
    {label:"Barometer updates",value:withUnit(d.aerialBarometerUpdates)},
    {label:"Visual tracking",value:(d.visualTracking??"waiting").replaceAll("-"," ")},
    {label:"Accepted visual updates",value:withUnit(d.visualUpdates)},
    {label:"LiDAR scans",value:withUnit(d.lidarScanCount)},
    {label:"Observed voxels",value:withUnit(d.pointCloudSamples)},
    {label:"Surface triangles",value:withUnit(d.aerialSurfaceTriangles)},
    {label:"Model 2σ position axis",value:withUnit(d.aerialUncertainty," u")},
    {label:"Truth comparison error",value:withUnit(d.aerialPoseError," u")},
    {label:"Frame time",value:withUnit(d.frameMs," ms")},
    {label:"P95 frame time",value:withUnit(d.frameP95Ms," ms")},
    {label:"Draw calls",value:withUnit(d.drawCalls)},
    {label:"GPU geometries",value:withUnit(d.gpuGeometries)},
    {label:"GPU textures",value:withUnit(d.gpuTextures)},
    {label:"Graphics",value:d.cinematicEffects??d.renderQuality??"balanced"},
   ]);
  };
  document.addEventListener("pg-rendered-frame",collect);
  return()=>document.removeEventListener("pg-rendered-frame",collect);
 },[enabled]);
 if(!enabled)return null;
 return <section className="pg-flight-mission" aria-label="Drone mission control"><p className="pg-flight-mission-title">MISSION CONTROL · SYNTHETIC</p><dl>{readings.length?readings.map(r=><div key={r.label}><dt>{r.label}</dt><dd>{r.value}</dd></div>):<div><dt>Telemetry</dt><dd>Awaiting first frame</dd></div>}</dl><small>Scene units; *forces and torques assume the illustrative unit-scale mass/inertia model. Uncertainty is model-based and not hardware-calibrated. Truth comparison is a simulator-only diagnostic. GPU counts are resource counts, not measured VRAM bytes.</small></section>;
}
