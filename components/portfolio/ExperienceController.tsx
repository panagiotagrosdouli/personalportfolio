"use client";
import {lazy,Suspense,useEffect,useState} from "react";
import {SimulationBoundary} from "./SimulationBoundary";
const RobotIntro=lazy(()=>import("./RobotIntro").then(m=>({default:m.RobotIntro})));
type Mode="flight"|"slam";
/** The professional page is the default. Simulation modules are requested
 * only when a visitor deliberately opens the experience. */
export function ExperienceController(){
 const [request,setRequest]=useState<Mode|null>(null);
 useEffect(()=>{
  const flight=()=>setRequest(current=>current??"flight");
  const slam=()=>setRequest(current=>current??"slam");
  window.addEventListener("pg-launch-world",flight);
  window.addEventListener("pg-replay-intro",flight);
  window.addEventListener("pg-open-slam",slam);
  const close=()=>setRequest(null);
  window.addEventListener("pg-experience-closed",close);
  document.documentElement.dataset.cinematicIntroReady="true";
  return()=>{
   window.removeEventListener("pg-launch-world",flight);
   window.removeEventListener("pg-replay-intro",flight);
   window.removeEventListener("pg-open-slam",slam);
   window.removeEventListener("pg-experience-closed",close);
   delete document.documentElement.dataset.cinematicIntroReady;
  };
 },[]);
 const close=()=>{setRequest(null);requestAnimationFrame(()=>document.getElementById("world-replay")?.focus({preventScroll:true}));};
 return request?<SimulationBoundary fallback={<div className="pg-opening-cover" role="dialog" aria-modal="true" aria-label="Simulation unavailable"><div className="pg-campus-caption"><strong>The simulation could not load.</strong><p>The professional portfolio remains available.</p></div><button type="button" className="pg-loading-skip" onClick={close}>Return to portfolio</button></div>}><Suspense fallback={<div className="pg-opening-cover" role="dialog" aria-modal="true" aria-label="Preparing simulation"><div className="pg-campus-caption"><strong>Preparing the immersive experience.</strong><p>The professional portfolio is always available.</p></div><button autoFocus type="button" className="pg-loading-skip" onClick={()=>{setRequest(null);requestAnimationFrame(()=>document.getElementById("world-replay")?.focus({preventScroll:true}));}}>Return to portfolio</button></div>}><RobotIntro initialMode={request}/></Suspense></SimulationBoundary>:null;
}
