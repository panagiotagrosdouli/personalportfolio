"use client";
import {useEffect,useRef,useState} from "react";
import Link from "next/link";
import {CELL,NX,NY} from "@/lib/portfolioSlam";
import {drawHumanoidHandoff} from "@/lib/humanoidHandoff";
import {drawCampusSurvey} from "@/lib/campusSurvey";
import type {MissionResult} from "@/lib/missionResult";
export function ResearchAssistant({result,onDismiss}:{result:MissionResult;onDismiss:()=>void}){
 const [open,setOpen]=useState(false),mapRef=useRef<HTMLCanvasElement>(null),aerialRef=useRef<HTMLCanvasElement>(null);
 useEffect(()=>{
  if(!open)return;
  const ctx=mapRef.current?.getContext("2d");if(ctx){
   drawHumanoidHandoff(ctx,result.map,result.decision);
   ctx.strokeStyle="#81dce5";ctx.lineWidth=1;ctx.beginPath();
   result.trail.forEach((p,i)=>i?ctx.lineTo(p.x/CELL,p.y/CELL):ctx.moveTo(p.x/CELL,p.y/CELL));ctx.stroke();
  }
  const aerial=aerialRef.current?.getContext("2d");if(aerial&&result.aerial)drawCampusSurvey(aerial,result.aerial,result.aerial.scanCount,result.groundPose);
 },[open,result]);
 return <aside aria-label="Research assistant" className="pg-research-assistant" style={{position:"fixed",right:12,bottom:12,zIndex:40,width:"min(390px, calc(100vw - 24px))",maxHeight:"75dvh",overflow:"auto",background:"#f8f6f0",color:"#203a38",border:"1px solid #879e98",borderRadius:8,padding:12,boxShadow:"0 6px 24px #0002"}}>
  <div style={{display:"flex",justifyContent:"space-between",gap:12}}><button type="button" aria-expanded={open} aria-controls="pg-assistant-results" onClick={()=>setOpen(!open)} style={{fontWeight:600}}>Research assistant · {open?"Hide results":"Inspect results"}</button><button type="button" onClick={onDismiss} aria-label="Dismiss research assistant">Close ×</button></div>
  {open&&<div id="pg-assistant-results" style={{display:"grid",gap:10,paddingTop:12}}>
   <p>Recorded browser simulation · no AI backend or hardware validation.</p>
   <div><strong>{result.scans} ground scans · {result.loops} accepted loop constraints</strong><p>{(100*result.observedCells/(NX*NY)).toFixed(1)}% observed grid · {result.priorCells} prior cells · {result.rmse.toFixed(3)} m online position RMSE (illustrative scale)</p><p>{result.simTime.toFixed(1)} simulated seconds · {result.explorationEnd==="budget"?"Frontier time budget reached":"No eligible reachable frontier"}</p></div>
   <figure style={{margin:0}}><canvas ref={mapRef} width={NX} height={NY} style={{width:"100%",imageRendering:"pixelated"}} aria-label="Frozen SLAM occupancy and estimated trajectory"/><figcaption>Estimated trajectory (cyan) · {result.decision.status==="candidate"?"Selected observed-free corridor (amber)":"Safe hold"}. A selected corridor is not evidence that gait completed.</figcaption></figure>
   {result.aerial&&<figure style={{margin:0}}><canvas ref={aerialRef} width={320} height={320} style={{width:"100%"}} aria-label="Retained aerial range observations"/><figcaption>Retained aerial observations, schematic registration · <a href="https://www.openstreetmap.org/copyright">OSM contributors (ODbL)</a>.</figcaption></figure>}
   <nav aria-label="Research assistant navigation" style={{display:"grid",gap:8}}>
    <Link href="/projects/diploma-thesis">Explore my diploma thesis ↗</Link><Link href="/research">Explore my research interests ↗</Link><Link href="/cv">View my CV ↗</Link><Link href="/projects">Explore robotics projects ↗</Link>
    <button type="button" onClick={()=>window.dispatchEvent(new Event("pg-replay-intro"))}>Replay the robotics mission ↗</button>
   </nav>
  </div>}
 </aside>;
}
