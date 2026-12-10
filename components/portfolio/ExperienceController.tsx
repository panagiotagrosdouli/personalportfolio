"use client";
import {lazy,Suspense,useEffect,useRef,useState} from "react";
import {SimulationBoundary} from "./SimulationBoundary";
import {flightNarrative} from "@/data/flightNarrative";
import {AUTO_PREVIEW_BUDGET_MS} from "@/lib/experienceTiming";
const RobotIntro=lazy(()=>import("./RobotIntro").then(m=>({default:m.RobotIntro})));
import {HUMANOID_ROUTE_RESULT,routeExecutionAccepted,type CooperativeEvidence} from "@/lib/cooperativeSupervisor";
import type {MissionResult} from "@/lib/missionResult";
const ResearchAssistant=lazy(()=>import("./ResearchAssistant").then(m=>({default:m.ResearchAssistant})));
type Mode="flight"|"slam"|"research"|"engineering"|"cooperative";
const SESSION_KEY="pg-auto-preview-v11";
let openedInMemory=false;
function claimAutomaticPreview(){
 if(window.matchMedia("(prefers-reduced-motion: reduce)").matches||openedInMemory)return false;
 if(new URLSearchParams(window.location.search).get("view")==="portfolio"||window.location.hash)return false;
 const connection=(navigator as Navigator & {connection?:{saveData?:boolean}}).connection;
 if(connection?.saveData)return false;
 try{if(sessionStorage.getItem(SESSION_KEY)==="started")return false;sessionStorage.setItem(SESSION_KEY,"started");}catch{/* In-memory fallback. */}
 openedInMemory=true;return true;
}
/** First homepage visit per tab session, including mobile. Respect reduced motion,
 * data saving, deep links and the explicit ?view=portfolio bypass. */
export function ExperienceController({autoStart=false}:{autoStart?:boolean}){
 const [request,setRequest]=useState<Mode|null>(null);
 const [budgetFallback,setBudgetFallback]=useState<"time-budget"|"slow-renderer"|null>(null);
 const automatic=useRef(false);
 const [result,setResult]=useState<MissionResult|null>(null);
 const opener=useRef<HTMLElement|null>(null);
 useEffect(()=>{
  const open=(mode:Mode)=>{if(!opener.current&&document.activeElement instanceof HTMLElement)opener.current=document.activeElement;setRequest(current=>current??mode);};
  const flight=()=>open("flight");
  const slam=()=>open("slam");
  const research=()=>open("research");
  const engineering=()=>open("engineering");
  const cooperative=()=>open("cooperative");
  const routeFinished=(event:Event)=>{const execution=(event as CustomEvent<NonNullable<CooperativeEvidence["execution"]>>).detail;setResult(current=>current?.cooperative?.humanoid==="planned"?{...current,cooperative:{...current.cooperative,humanoid:routeExecutionAccepted(current.cooperative,execution)?"executed":"execution-unverified",execution}}:current);};
  const retain=(event:Event)=>setResult((event as CustomEvent<MissionResult>).detail);
  window.addEventListener("pg-mission-result",retain);
  window.addEventListener("pg-engineering-lab",engineering);
  window.addEventListener("pg-cooperative-mission",cooperative);window.addEventListener(HUMANOID_ROUTE_RESULT,routeFinished);
  window.addEventListener("pg-launch-world",flight);
  window.addEventListener("pg-replay-intro",flight);
  window.addEventListener("pg-open-slam",slam);
  window.addEventListener("pg-research-simulation",research);
  const close=()=>{automatic.current=false;setBudgetFallback(null);setRequest(null);const target=opener.current;opener.current=null;requestAnimationFrame(()=>{if(target&&target!==document.body&&target.isConnected)target.focus({preventScroll:true});else document.getElementById("main-content")?.focus({preventScroll:true});});};
  window.addEventListener("pg-experience-closed",close);
  const frame=requestAnimationFrame(()=>{
   if(autoStart&&claimAutomaticPreview()){document.documentElement.dataset.cinematicAutoStarted="true";automatic.current=true;delete document.documentElement.dataset.previewBudgetOutcome;flight();}
   document.documentElement.dataset.cinematicIntroReady="true";
  });
  return()=>{
   cancelAnimationFrame(frame);
   window.removeEventListener("pg-launch-world",flight);
   window.removeEventListener("pg-replay-intro",flight);
   window.removeEventListener("pg-open-slam",slam);
   window.removeEventListener("pg-research-simulation",research);
   window.removeEventListener("pg-mission-result",retain);
   window.removeEventListener("pg-engineering-lab",engineering);
   window.removeEventListener("pg-cooperative-mission",cooperative);window.removeEventListener(HUMANOID_ROUTE_RESULT,routeFinished);
   window.removeEventListener("pg-experience-closed",close);
   delete document.documentElement.dataset.cinematicIntroReady;
   delete document.documentElement.dataset.cinematicAutoStarted;
  };
 },[autoStart]);
 useEffect(()=>{
  if(!request)return;
  const underlay=Array.from(document.querySelectorAll<HTMLElement>(".folio > .folio-nav-wrap,.folio > #main-content,.folio > .folio-footer,.pg-skip-link"));
  const previous=underlay.map(el=>el.inert);underlay.forEach(el=>{el.inert=true;});
  const previousOverflow=document.body.style.overflow;document.body.style.overflow="hidden";
  const trap=(event:KeyboardEvent)=>{
   if(event.key!=="Tab"||document.querySelector("dialog[open]"))return;
   const modal=Array.from(document.querySelectorAll<HTMLElement>(".pg-reduced-summary,.pg-intro-overlay,.pg-campus-flight,.pg-opening-cover")).find(el=>el.getClientRects().length>0&&getComputedStyle(el).visibility!=="hidden");
   if(!modal)return;
   const focusable=Array.from(modal.querySelectorAll<HTMLElement>("button:not([disabled]),a[href],input:not([disabled]),select:not([disabled]),[tabindex='0']")).filter(el=>el.getClientRects().length>0&&getComputedStyle(el).visibility!=="hidden");
   if(!focusable.length)return;
   const first=focusable[0],last=focusable[focusable.length-1],current=document.activeElement;
   if(event.shiftKey&&(current===first||!modal.contains(current))){event.preventDefault();last.focus();}
   else if(!event.shiftKey&&(current===last||!modal.contains(current))){event.preventDefault();first.focus();}
  };
  document.addEventListener("keydown",trap);return()=>{document.removeEventListener("keydown",trap);underlay.forEach((el,i)=>{el.inert=previous[i];});document.body.style.overflow=previousOverflow;};
 },[request]);
 useEffect(()=>{
  if(!request||!automatic.current)return;
  const interrupt=(reason:"time-budget"|"slow-renderer")=>{if(!automatic.current)return;automatic.current=false;document.documentElement.dataset.previewBudgetOutcome="partial-"+reason;setBudgetFallback(reason);};
  const timer=window.setTimeout(()=>interrupt("time-budget"),AUTO_PREVIEW_BUDGET_MS);
  let slowSince:number|undefined,slowCount=0;
  const observe=(event:Event)=>{
   if(!automatic.current||document.visibilityState!=="visible"||!(event.target instanceof HTMLElement))return;
   const d=event.target.dataset,ms=Number(d.frameMs);
   if(d.renderQuality==="adaptive-essential"&&Number.isFinite(ms)&&ms>250){slowSince??=performance.now();slowCount++;if(slowCount>=8&&performance.now()-slowSince>=8000)interrupt("slow-renderer");}
   else{slowSince=undefined;slowCount=0;}
  };
  document.addEventListener("pg-rendered-frame",observe);
  return()=>{window.clearTimeout(timer);document.removeEventListener("pg-rendered-frame",observe);};
 },[request]);
 const close=()=>window.dispatchEvent(new Event("pg-experience-closed"));
 const retry=()=>{automatic.current=false;setBudgetFallback(null);};
 if(request&&budgetFallback)return <div className="pg-reduced-summary" role="dialog" aria-modal="true" aria-labelledby="preview-budget-title" onKeyDown={event=>{if(event.key==="Escape")close();}}><div><p className="clean-label">LIGHTWEIGHT INTRODUCTION</p><h2 id="preview-budget-title">A journey through robotics</h2><p role="status">{budgetFallback==="slow-renderer"?"Rendering remained slow at the lowest adaptive quality.":"The automatic preview reached its time budget."} The simulation was interrupted, not completed.</p><ol>{flightNarrative.map(chapter=><li key={chapter.label}><span className="pg-transcript-label">{chapter.label}</span><strong>{chapter.title}</strong><p>{chapter.text}</p></li>)}</ol><button autoFocus type="button" data-preview-dismiss="true" onClick={close}>Continue to portfolio</button> <button type="button" onClick={retry}>Restart full simulation</button></div></div>;
 return request?<SimulationBoundary fallback={<div className="pg-opening-cover" role="dialog" aria-modal="true" aria-label="Simulation unavailable"><div className="pg-campus-caption"><strong>The simulation could not load.</strong><p>The professional portfolio remains available.</p></div><button type="button" className="pg-loading-skip" onClick={close}>Return to portfolio</button></div>}><Suspense fallback={<div className="pg-opening-cover" role="dialog" aria-modal="true" aria-label="Preparing simulation" onKeyDown={event=>{if(event.key==="Escape"){event.preventDefault();close();}}}><div className="pg-campus-caption"><strong>Preparing the immersive experience.</strong><p>The professional portfolio is always available.</p></div><button autoFocus type="button" className="pg-loading-skip" onClick={close}>Skip to portfolio ↗</button></div>}><RobotIntro initialMode={request}/></Suspense></SimulationBoundary>:result?<Suspense fallback={null}><ResearchAssistant result={result} onDismiss={()=>setResult(null)}/></Suspense>:null;
}
