"use client";
import {lazy,Suspense,useEffect,useState} from "react";
import {SimulationBoundary} from "./SimulationBoundary";
const RobotIntro=lazy(()=>import("./RobotIntro").then(m=>({default:m.RobotIntro})));
type Mode="flight"|"slam"|"research";
const SESSION_KEY="pg-cinematic-auto-v10";
let openedInMemory=false;
/** Cinematic first on each new tab session, without replaying on refresh
 * or returning from the CV. Reduced-motion visitors retain explicit opt-in. */
function claimAutomaticIntro(){
 if(window.matchMedia("(prefers-reduced-motion: reduce)").matches)return false;
 if(openedInMemory)return false;
 try{
  if(window.sessionStorage.getItem(SESSION_KEY)==="started")return false;
  window.sessionStorage.setItem(SESSION_KEY,"started");
 }catch{/* Storage may be disabled; keep the in-memory guard. */}
 openedInMemory=true;
 return true;
}
export function ExperienceController(){
 const [request,setRequest]=useState<Mode|null>(null);
 useEffect(()=>{
  const flight=()=>setRequest(current=>current??"flight");
  const slam=()=>setRequest(current=>current??"slam");
  const research=()=>setRequest(current=>current??"research");
  window.addEventListener("pg-launch-world",flight);
  window.addEventListener("pg-replay-intro",flight);
  window.addEventListener("pg-open-slam",slam);
  window.addEventListener("pg-research-simulation",research);
  const close=()=>setRequest(null);
  window.addEventListener("pg-experience-closed",close);
  // Defer the decision until the first client frame, so server HTML remains
  // accessible and Strict Mode's effect rehearsal cannot consume the session.
  const initialFrame=requestAnimationFrame(()=>{
   if(claimAutomaticIntro()){
    document.documentElement.dataset.cinematicAutoStarted="true";
    flight();
   }
   document.documentElement.dataset.cinematicIntroReady="true";
  });
  return()=>{
   cancelAnimationFrame(initialFrame);
   window.removeEventListener("pg-launch-world",flight);
   window.removeEventListener("pg-replay-intro",flight);
   window.removeEventListener("pg-open-slam",slam);
   window.removeEventListener("pg-research-simulation",research);
   window.removeEventListener("pg-experience-closed",close);
   delete document.documentElement.dataset.cinematicIntroReady;
   delete document.documentElement.dataset.cinematicAutoStarted;
  };
 },[]);
 const close=()=>{setRequest(null);requestAnimationFrame(()=>document.getElementById("world-replay")?.focus({preventScroll:true}));};
 return request?<SimulationBoundary fallback={<div className="pg-opening-cover" role="dialog" aria-modal="true" aria-label="Simulation unavailable"><div className="pg-campus-caption"><strong>The simulation could not load.</strong><p>The professional portfolio remains available.</p></div><button type="button" className="pg-loading-skip" onClick={close}>Return to portfolio</button></div>}><Suspense fallback={<div className="pg-opening-cover" role="dialog" aria-modal="true" aria-label="Preparing simulation" onKeyDown={event=>{if(event.key==="Escape"){event.preventDefault();close();}}}><div className="pg-campus-caption"><strong>Preparing the immersive experience.</strong><p>The professional portfolio is always available.</p></div><button autoFocus type="button" className="pg-loading-skip" onClick={close}>Skip intro ↗</button></div>}><RobotIntro initialMode={request}/></Suspense></SimulationBoundary>:null;
}
