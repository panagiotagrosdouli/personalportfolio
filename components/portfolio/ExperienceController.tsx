"use client";
import {lazy,Suspense,useEffect,useRef,useState} from "react";
import {SimulationBoundary} from "./SimulationBoundary";
const RobotIntro=lazy(()=>import("./RobotIntro").then(m=>({default:m.RobotIntro})));
type Mode="flight"|"slam"|"research";
/** Simulation modules are requested only after a visitor chooses the experience. */
export function ExperienceController(){
 const [request,setRequest]=useState<Mode|null>(null);
 const opener=useRef<HTMLElement|null>(null);
 useEffect(()=>{
  const open=(mode:Mode)=>{if(!opener.current&&document.activeElement instanceof HTMLElement)opener.current=document.activeElement;setRequest(current=>current??mode);};
  const flight=()=>open("flight");
  const slam=()=>open("slam");
  const research=()=>open("research");
  window.addEventListener("pg-launch-world",flight);
  window.addEventListener("pg-replay-intro",flight);
  window.addEventListener("pg-open-slam",slam);
  window.addEventListener("pg-research-simulation",research);
  const close=()=>{setRequest(null);const target=opener.current;opener.current=null;requestAnimationFrame(()=>target?.isConnected&&target.focus({preventScroll:true}));};
  window.addEventListener("pg-experience-closed",close);
  document.documentElement.dataset.cinematicIntroReady="true";
  return()=>{
   window.removeEventListener("pg-launch-world",flight);
   window.removeEventListener("pg-replay-intro",flight);
   window.removeEventListener("pg-open-slam",slam);
   window.removeEventListener("pg-research-simulation",research);
   window.removeEventListener("pg-experience-closed",close);
   delete document.documentElement.dataset.cinematicIntroReady;
  };
 },[]);
 const close=()=>window.dispatchEvent(new Event("pg-experience-closed"));
 return request?<SimulationBoundary fallback={<div className="pg-opening-cover" role="dialog" aria-modal="true" aria-label="Simulation unavailable"><div className="pg-campus-caption"><strong>The simulation could not load.</strong><p>The professional portfolio remains available.</p></div><button type="button" className="pg-loading-skip" onClick={close}>Return to portfolio</button></div>}><Suspense fallback={<div className="pg-opening-cover" role="dialog" aria-modal="true" aria-label="Preparing simulation" onKeyDown={event=>{if(event.key==="Escape"){event.preventDefault();close();}}}><div className="pg-campus-caption"><strong>Preparing the immersive experience.</strong><p>The professional portfolio is always available.</p></div><button autoFocus type="button" className="pg-loading-skip" onClick={close}>Skip intro ↗</button></div>}><RobotIntro initialMode={request}/></Suspense></SimulationBoundary>:null;
}
