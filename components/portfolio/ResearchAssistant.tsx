"use client";
import {MissionJournalPanel} from "./MissionJournalPanel";
import type {MissionJournal} from "@/lib/missionJournal";
import {useEffect,useRef,useState} from "react";
import Link from "next/link";
import {visitorJourneys,type VisitorIntent} from "@/data/visitorJourney";
import {VisitorConnection} from "./VisitorConnection";
import {CELL,NX,NY,SCENE_SCALE} from "@/lib/portfolioSlam";
import {drawHumanoidRoute} from "@/lib/humanoidRoute";
import {drawHumanoidHandoff} from "@/lib/humanoidHandoff";
import {drawCampusSurvey} from "@/lib/campusSurvey";
import {serializeMissionResult,type MissionResult} from "@/lib/missionResult";
import {missionMetricRows,missionMetricsCsv} from "@/lib/missionMetrics";
export function ResearchAssistant({result,onDismiss,journals=[],visitorIntent}:{result:MissionResult;onDismiss:()=>void;journals?:readonly MissionJournal[];visitorIntent?:VisitorIntent}){
 const [open,setOpen]=useState(false),mapRef=useRef<HTMLCanvasElement>(null),aerialRef=useRef<HTMLCanvasElement>(null);
 const download=(format:"json"|"csv")=>{const url=URL.createObjectURL(new Blob([format==="json"?serializeMissionResult(result):missionMetricsCsv(result)],{type:format==="json"?"application/json":"text/csv;charset=utf-8"}));const a=document.createElement("a");a.href=url;a.download=format==="json"?"robotics-mission.json":"robotics-mission-metrics.csv";a.click();window.setTimeout(()=>URL.revokeObjectURL(url),1000);};
 const metrics=open?missionMetricRows(result):[];
 useEffect(()=>{
  if(!open)return;
  const ctx=mapRef.current?.getContext("2d");if(ctx){
   drawHumanoidHandoff(ctx,result.map,result.decision);if(result.cooperative)drawHumanoidRoute(ctx,result.cooperative.routePoints);
   ctx.strokeStyle="#81dce5";ctx.lineWidth=1;ctx.beginPath();
   result.trail.forEach((p,i)=>i?ctx.lineTo(p.x/CELL,p.y/CELL):ctx.moveTo(p.x/CELL,p.y/CELL));ctx.stroke();
  }
  const aerial=aerialRef.current?.getContext("2d");if(aerial&&result.aerial)drawCampusSurvey(aerial,result.aerial,result.aerial.scanCount,result.groundPose);
 },[open,result]);
 return <aside aria-label="Research assistant" className="pg-research-assistant" style={{position:"fixed",right:12,bottom:12,zIndex:40,width:"min(390px, calc(100vw - 24px))",maxHeight:"75dvh",overflow:"auto",background:"#f8f6f0",color:"#203a38",border:"1px solid #879e98",borderRadius:8,padding:12,boxShadow:"0 6px 24px #0002"}}>
  <div style={{display:"flex",justifyContent:"space-between",gap:12}}><button type="button" aria-expanded={open} aria-controls="pg-assistant-results" onClick={()=>setOpen(!open)} style={{fontWeight:600}}>Research assistant · {open?"Hide results":"Inspect results"}</button><button type="button" onClick={onDismiss} aria-label="Dismiss research assistant">Close ×</button></div>
  {visitorIntent&&<VisitorConnection stage={visitorJourneys[visitorIntent].destination} intent={visitorIntent}/>}
  {open&&<div id="pg-assistant-results" style={{display:"grid",gap:10,paddingTop:12}}>
   <p>Recorded browser simulation · no AI backend or hardware validation.</p>
   <div><strong>{result.scans} ground scans · {result.loops} accepted loop constraints</strong><p>{(100*result.observedCells/(NX*NY)).toFixed(1)}% observed grid · {result.priorCells} prior cells · {result.rmse.toFixed(3)} m online position RMSE (illustrative scale)</p><p>{result.simTime.toFixed(1)} simulated seconds · {result.explorationEnd==="budget"?"Frontier time budget reached":"No eligible reachable frontier"}</p></div>
   {result.scenario&&<p>Ground scenario: {result.scenario.label} · seed {result.scenario.seed} · LiDAR σ {(result.scenario.rangeSigmaUnits*SCENE_SCALE).toFixed(3)} m · modeled friction μ {result.scenario.friction}</p>}
   {result.cooperative&&<p>Cooperative handoff v{result.cooperative.version}: aerial {result.cooperative.aerial} · ground {result.cooperative.ground??"unverified"} · humanoid {result.cooperative.humanoid}. {result.cooperative.reason}. {result.cooperative.steps} planned footsteps{result.cooperative.execution?` · ${result.cooperative.execution.steps} planned reference steps · endpoint error ${result.cooperative.execution.endpointErrorM.toFixed(3)} m · sampled ankle error ${result.cooperative.execution.maxAnkleErrorM?.toFixed(4)??"unavailable"} m`:" · execution not confirmed"}.</p>}
   {result.independent&&<p>Independent ground mission · {result.independent.returnOutcome} · {result.independent.frontiersReached} frontiers reached / {result.independent.frontiersRejected} rejected. Estimated home error {(result.independent.homeErrorUnits*SCENE_SCALE).toFixed(2)} m. {!result.cooperative&&"No humanoid handoff requested in this mode."}</p>}
   {result.metrics&&<dl style={{display:"grid",gridTemplateColumns:"1fr auto",gap:4,margin:0}}><dt>Simulated ground-truth travel</dt><dd>{result.metrics.truthTravelMeters.toFixed(2)} m</dd><dt>Online estimated scan travel</dt><dd>{result.metrics.onlineEstimateTravelMeters.toFixed(2)} m</dd><dt>Adjacent scan RPE</dt><dd>{result.metrics.rpeMeters.toFixed(3)} m</dd><dt>Heading RMSE</dt><dd>{result.metrics.headingRmseDeg.toFixed(2)}°</dd><dt>Modeled position uncertainty</dt><dd>{result.metrics.uncertaintyMajorMeters.toFixed(3)} m</dd><dt>Blocked physics ticks (not collision events)</dt><dd>{result.metrics.blockedTicks}</dd></dl>}
   <details><summary>Recorded engineering metrics</summary><p>Measured simulation results; — means unavailable. Model uncertainties are not calibrated hardware guarantees.</p><div style={{overflowX:"auto"}}><table className="pg-experiment-table"><thead><tr><th scope="col">System</th><th scope="col">Metric</th><th scope="col">Value</th></tr></thead><tbody>{metrics.map(m=><tr key={m.system+":"+m.metric}><td>{m.system}</td><th scope="row">{m.metric}</th><td>{m.value===null?"—":typeof m.value==="number"?Number(m.value.toFixed(4)):m.value}{m.value!==null&&m.unit?" "+m.unit:""}</td></tr>)}</tbody></table></div></details><button type="button" onClick={()=>download("csv")}>Export engineering metrics CSV</button><button type="button" onClick={()=>download("json")}>Export recorded mission JSON</button><MissionJournalPanel journals={journals} embedded/>
   <figure style={{margin:0}}><canvas ref={mapRef} width={NX} height={NY} style={{width:"100%",imageRendering:"pixelated"}} aria-label="Frozen SLAM occupancy and estimated trajectory"/><figcaption>Estimated trajectory (cyan) · {result.cooperative?`Cooperative route: ${result.cooperative.humanoid}`:result.independent?"No humanoid handoff":result.decision.status==="candidate"?"Selected observed-free corridor (amber)":"Safe hold"}. A selected corridor is not evidence that gait completed.</figcaption></figure>
   {result.aerial?.flight&&<p>Integrated automatic survey · {result.aerial.flight.samples} samples · {result.aerial.flight.distanceM.toFixed(1)} m · route cross-track RMSE {result.aerial.flight.routeCrossTrackRmseM?.toFixed(2)??"unavailable"} m · peak sampled tilt {result.aerial.flight.peakTiltDeg.toFixed(1)}° · peak yaw rate {result.aerial.flight.peakYawRateDegS.toFixed(1)}°/s · contact verified: {result.aerial.flight.contactVerified?"yes":"no"} · {result.aerial.flight.blockedSteps} rollback steps. Modeled, not hardware measurements.</p>}
   {result.aerial&&<p>Camera evidence: {result.aerial.visualUpdates??0} accepted image-velocity updates · {result.aerial.depthReconstructionReturns??0} reconstructed axial-depth returns from {result.aerial.depthReconstructionFrames??0} frames · {result.aerial.depthPriorCells??0} additional weak ground-prior cells. {result.aerial.rgbdTranslationPairs??0} known-orientation RGB-D translation pairs · {result.aerial.rgbdVelocityUpdates??0} accepted RGB-D velocity updates. This is not full visual SLAM.</p>}
   {result.aerial?.landing&&<p>Landing assessment: {result.aerial.landing.status==="candidate"?`candidate · slope ${result.aerial.landing.candidate.slopeDeg.toFixed(1)}° · clearance ${result.aerial.landing.candidate.clearanceM.toFixed(2)} m (observed model)`:result.aerial.landing.reason}. Touchdown selection executed: {result.aerial.landingExecuted?"yes (simulated)":"not confirmed"}{result.aerial.landingEndpointErrorM===undefined?"":` · endpoint error ${result.aerial.landingEndpointErrorM.toFixed(3)} m`}. Candidate is not a hardware safety certificate.</p>}
   {result.aerial&&<figure style={{margin:0}}><canvas ref={aerialRef} width={320} height={320} style={{width:"100%"}} aria-label="Retained aerial range observations"/><figcaption>Retained aerial observations, schematic registration · <a href="https://www.openstreetmap.org/copyright">OSM contributors (ODbL)</a>.</figcaption></figure>}
   <nav aria-label="Research assistant navigation" style={{display:"grid",gap:8}}>
    <Link prefetch={false} href="/?view=portfolio#engineering-focus-heading" onClick={()=>setOpen(false)}>Continue my engineering journey ↗</Link><Link prefetch={false} href="/projects/diploma-thesis">Prediction · Explore my diploma thesis ↗</Link><Link prefetch={false} href="/research#directions-heading">Action · Explore my research interests ↗</Link><Link prefetch={false} href="/about#industry-heading">Perception · See my industry experience ↗</Link>
    <Link prefetch={false} href="/cv" onClick={()=>setOpen(false)}>View my CV ↗</Link>
    <Link prefetch={false} href="/projects" onClick={()=>setOpen(false)}>Explore robotics projects ↗</Link>
    <button type="button" onClick={()=>window.dispatchEvent(new Event("pg-replay-intro"))}>Replay the robotics mission ↗</button>
   </nav>
  </div>}
 </aside>;
}
