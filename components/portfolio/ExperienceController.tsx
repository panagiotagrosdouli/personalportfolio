"use client";
import {lazy,Suspense,useEffect,useState} from "react";
import {SimulationBoundary} from "./SimulationBoundary";
import {PREVIEW_FLIGHT_MS,PREVIEW_SLAM_MS} from "@/lib/previewTiming";
const RobotIntro=lazy(()=>import("./RobotIntro").then(m=>({default:m.RobotIntro})));
type Mode="flight"|"slam"|"preview-flight"|"preview-slam";

/** Academic content is the default. WebGL and simulations load only on request. */
export function ExperienceController(){
 const [request,setRequest]=useState<Mode|null>(null);
 useEffect(()=>{
  const flight=()=>setRequest(current=>current??"flight");
  const slam=()=>setRequest(current=>current??"slam");
  const preview=()=>setRequest(current=>current??(window.matchMedia("(prefers-reduced-motion: reduce)").matches?"flight":"preview-flight"));
  const close=()=>setRequest(null);
  const advancePreview=()=>setRequest(current=>current==="preview-flight"?"preview-slam":current);
  window.addEventListener("pg-launch-world",flight);
  window.addEventListener("pg-replay-intro",flight);
  window.addEventListener("pg-open-slam",slam);
  window.addEventListener("pg-open-preview",preview);
  window.addEventListener("pg-preview-flight-finished",advancePreview);
  window.addEventListener("pg-experience-closed",close);
  document.documentElement.dataset.cinematicIntroReady="true";
  return()=>{
   window.removeEventListener("pg-launch-world",flight);
   window.removeEventListener("pg-replay-intro",flight);
   window.removeEventListener("pg-open-slam",slam);
   window.removeEventListener("pg-open-preview",preview);
   window.removeEventListener("pg-preview-flight-finished",advancePreview);
   window.removeEventListener("pg-experience-closed",close);
   delete document.documentElement.dataset.cinematicIntroReady;
  };
 },[]);
 useEffect(()=>{
  if(request!=="preview-flight"&&request!=="preview-slam")return;
  const timer=window.setTimeout(()=>{
   if(request==="preview-flight")setRequest(current=>current==="preview-flight"?"preview-slam":current);
   else {
    setRequest(current=>current==="preview-slam"?null:current);
    requestAnimationFrame(()=>document.getElementById("world-preview")?.focus({preventScroll:true}));
   }
  },request==="preview-flight"?PREVIEW_FLIGHT_MS:PREVIEW_SLAM_MS);
  return()=>window.clearTimeout(timer);
 },[request]);
 const close=()=>{setRequest(null);requestAnimationFrame(()=>document.getElementById("world-replay")?.focus({preventScroll:true}));};
 const preview=request==="preview-flight"||request==="preview-slam";
 return request?<><SimulationBoundary key={request} fallback={<div className="pg-opening-cover" role="dialog" aria-modal="true" aria-label="Simulation unavailable"><div className="pg-campus-caption"><strong>The simulation could not load.</strong><p>The professional portfolio remains available.</p></div><button type="button" className="pg-loading-skip" onClick={close}>Return to portfolio</button></div>}><Suspense fallback={<div className="pg-opening-cover" role="dialog" aria-modal="true" aria-label="Preparing simulation" onKeyDown={event=>{if(event.key==="Escape"){event.preventDefault();close();}}}><div className="pg-campus-caption"><strong>Preparing the immersive experience.</strong><p>The professional portfolio is always available.</p></div><button autoFocus type="button" className="pg-loading-skip" onClick={close}>Skip intro ↗</button></div>}><RobotIntro initialMode={request}/></Suspense></SimulationBoundary>{preview&&<div className="pg-preview-notice" data-preview-phase={request} role="status">{request==="preview-flight"?"Preview 1/2 · partial aerial survey":"Preview 2/2 · independent ground SLAM excerpt"} · ends automatically</div>}</>:null;
}
