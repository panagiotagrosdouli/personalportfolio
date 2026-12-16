"use client";
import {lazy,Suspense,useCallback,useEffect,useRef,useState} from "react";
import {SimulationBoundary} from "./SimulationBoundary";
import {ExperienceLoading} from "./ExperienceLoading";
import {flightNarrative} from "@/data/flightNarrative";
import {isVisitorIntent,visitorJourneys,VISITOR_MISSION_EVENT,type VisitorIntent} from "@/data/visitorJourney";
import {VisitorConnection} from "./VisitorConnection";
import {createJournal,recordStage,closeJournal,MISSION_STAGE_EVENT,type MissionJournal,type StageEvidence} from "@/lib/missionJournal";
import {MissionJournalPanel} from "./MissionJournalPanel";
import {AUTO_PREVIEW_BUDGET_MS} from "@/lib/experienceTiming";
import {schedulePreviewAfterPaint,shouldStartGuidedPreview} from "@/lib/previewStartup";
import {previewObservation} from "@/lib/previewObservation";
import {AutomaticPreviewLoadGuard} from "@/lib/automaticPreviewLoadGuard";
import {loadMissionStyles} from "@/lib/missionStyles";
const loadRobotIntro=()=>import("./RobotIntro");
const RobotIntro=lazy(()=>loadRobotIntro().then(m=>({default:m.RobotIntro})));
import {HUMANOID_ROUTE_RESULT,routeExecutionAccepted} from "@/lib/routeExecutionAcceptance";
import type {CooperativeEvidence} from "@/lib/cooperativeSupervisor";
import type {MissionResult} from "@/lib/missionResult";
const ResearchAssistant=lazy(()=>import("./ResearchAssistant").then(m=>({default:m.ResearchAssistant})));
type Mode="flight"|"slam"|"research"|"engineering"|"cooperative";
const SESSION_KEY="pg-auto-preview-v11";
let openedInMemory=false;
function claimAutomaticPreview(){
 if(openedInMemory)return false;
 const connection=(navigator as Navigator & {connection?:{saveData?:boolean}}).connection;
 if(!shouldStartGuidedPreview({
  search:window.location.search,hash:window.location.hash,
  reducedMotion:window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  saveData:connection?.saveData===true,
 }))return false;
 try{if(sessionStorage.getItem(SESSION_KEY)==="started")return false;sessionStorage.setItem(SESSION_KEY,"started");}catch{/* In-memory fallback. */}
 openedInMemory=true;return true;
}
/** Only a visitor-selected guided URL may trigger the guarded preview once per
 * tab session. The ordinary homepage never starts WebGL automatically. */
export function ExperienceController({autoStart=false}:{autoStart?:boolean}){
 const [request,setRequest]=useState<Mode|null>(null);
 const [visitorIntent,setVisitorIntent]=useState<VisitorIntent|undefined>(undefined);
 const [mountReady,setMountReady]=useState(false);
 const [styleStatus,setStyleStatus]=useState<"pending"|"ready"|"failed">("pending");
 const [budgetFallback,setBudgetFallback]=useState<"time-budget"|"slow-renderer"|null>(null);
 const automatic=useRef(false);
 const [firstVisit,setFirstVisit]=useState(false);
 const [result,setResult]=useState<MissionResult|null>(null);
 const opener=useRef<HTMLElement|null>(null);
 const restoreFocusFrame=useRef<number|null>(null);
 const journal=useRef<MissionJournal|null>(null),sequence=useRef(0);
 const [journals,setJournals]=useState<MissionJournal[]>([]);
 const planned=useRef<CooperativeEvidence|undefined>(undefined);
 const begin=useCallback((mode:Mode)=>{journal.current=createJournal("mission-"+Date.now()+"-"+(++sequence.current),mode,new Date().toISOString());},[]);
 const append=useCallback((e:StageEvidence)=>{if(journal.current)journal.current=recordStage(journal.current,e,new Date().toISOString());},[]);
 const archive=useCallback((reason:string)=>{if(!journal.current)return;const finished=closeJournal(journal.current,reason,new Date().toISOString());journal.current=null;setJournals(old=>[...old.slice(-7),finished]);},[]);
 useEffect(()=>{
  const open=(mode:Mode,intent?:VisitorIntent)=>{if(journal.current)return;setStyleStatus("pending");setVisitorIntent(intent);if(restoreFocusFrame.current!==null){cancelAnimationFrame(restoreFocusFrame.current);restoreFocusFrame.current=null;}begin(mode);planned.current=undefined;setResult(null);if(!opener.current&&document.activeElement instanceof HTMLElement)opener.current=document.activeElement;setFirstVisit(automatic.current);setMountReady(!automatic.current);setRequest(current=>current??mode);};
  const flight=()=>open("flight");
  const slam=()=>open("slam");
  const research=()=>open("research");
  const engineering=()=>open("engineering");
  const cooperative=()=>open("cooperative");
  const guided=(event:Event)=>{const detail=(event as CustomEvent<{intent?:unknown;retargetOnly?:boolean}>).detail;const intent=detail?.intent;if(!isVisitorIntent(intent))return;if(journal.current||detail?.retargetOnly){setVisitorIntent(intent);return;}open(visitorJourneys[intent].mode,intent);};
  window.addEventListener(VISITOR_MISSION_EVENT,guided);
  const stage=(event:Event)=>append((event as CustomEvent<StageEvidence>).detail);
  window.addEventListener(MISSION_STAGE_EVENT,stage);
  const routeFinished=(event:Event)=>{const execution=(event as CustomEvent<NonNullable<CooperativeEvidence["execution"]>>).detail;setResult(current=>current?.cooperative?.humanoid==="planned"?{...current,cooperative:{...current.cooperative,humanoid:routeExecutionAccepted(current.cooperative,execution)?"executed":"execution-unverified",execution}}:current);
   const plan=planned.current;const valid=!!plan&&routeExecutionAccepted(plan,execution);append({robot:"humanoid",transition:"route-execution",simulationSeconds:execution.elapsed,outcome:valid?"accepted":"unverified",evidence:{steps:execution.steps,endpointErrorM:execution.endpointErrorM,maxAnkleErrorM:execution.maxAnkleErrorM??null,maxStanceErrorM:execution.maxStanceErrorM??null,maxSoleErrorM:execution.maxSoleErrorM??null}});};
  const retain=(event:Event)=>{const value=(event as CustomEvent<MissionResult>).detail;planned.current=value.cooperative;setResult(value);if(value.independent){const g=value.independent;const explored=Number.isSafeInteger(g.frontiersReached)&&g.frontiersReached>0;append({robot:"ugv",transition:"ground-exploration",simulationSeconds:value.simTime,outcome:explored?"accepted":"partial",reason:explored?"At least one estimated frontier reached":"Exploration ended without reaching an eligible frontier",evidence:{frontiersReached:g.frontiersReached,frontiersRejected:g.frontiersRejected,explorationEnd:g.explorationEnd}});}append({robot:"ugv",transition:"ground-return",simulationSeconds:value.simTime,outcome:value.independent?.returnOutcome==="returned"?"accepted":"unverified",reason:value.independent?.returnOutcome??"fixed-route benchmark",evidence:{scans:value.scans,priorCells:value.priorCells,rmse:value.rmse,uncertaintyM:value.metrics?.uncertaintyMajorMeters??null}});append({robot:"humanoid",transition:"route-plan",simulationSeconds:null,outcome:value.cooperative?.humanoid==="planned"?"accepted":value.decision.status==="hold"?"hold":"unverified",reason:value.cooperative?.reason,evidence:{steps:value.cooperative?.steps??0}});};
  window.addEventListener("pg-mission-result",retain);
  window.addEventListener("pg-engineering-lab",engineering);
  window.addEventListener("pg-cooperative-mission",cooperative);window.addEventListener(HUMANOID_ROUTE_RESULT,routeFinished);
  window.addEventListener("pg-launch-world",flight);
  window.addEventListener("pg-replay-intro",flight);
  window.addEventListener("pg-open-slam",slam);
  window.addEventListener("pg-research-simulation",research);
  const close=(event:Event)=>{const reason=(event as CustomEvent<{reason?:string}>).detail?.reason??"skip";archive(reason);automatic.current=false;setStyleStatus("pending");setMountReady(false);setBudgetFallback(null);setRequest(null);const target=opener.current;opener.current=null;if(restoreFocusFrame.current!==null)cancelAnimationFrame(restoreFocusFrame.current);restoreFocusFrame.current=requestAnimationFrame(()=>{restoreFocusFrame.current=null;if(target&&target!==document.body&&target.isConnected)target.focus({preventScroll:true});else document.getElementById("main-content")?.focus({preventScroll:true});});};
  window.addEventListener("pg-experience-closed",close);
  const frame=requestAnimationFrame(()=>{
   if(autoStart&&claimAutomaticPreview()){document.documentElement.dataset.cinematicAutoStarted="true";automatic.current=true;delete document.documentElement.dataset.previewBudgetOutcome;flight();}
   document.documentElement.dataset.cinematicIntroReady="true";
  });
  return()=>{
   cancelAnimationFrame(frame);
   if(restoreFocusFrame.current!==null){cancelAnimationFrame(restoreFocusFrame.current);restoreFocusFrame.current=null;}
   window.removeEventListener(VISITOR_MISSION_EVENT,guided);
   window.removeEventListener("pg-launch-world",flight);
   window.removeEventListener("pg-replay-intro",flight);
   window.removeEventListener("pg-open-slam",slam);
   window.removeEventListener("pg-research-simulation",research);
   window.removeEventListener("pg-mission-result",retain);
   window.removeEventListener("pg-engineering-lab",engineering);
   window.removeEventListener("pg-cooperative-mission",cooperative);window.removeEventListener(HUMANOID_ROUTE_RESULT,routeFinished);
   window.removeEventListener("pg-experience-closed",close);window.removeEventListener(MISSION_STAGE_EVENT,stage);
   delete document.documentElement.dataset.cinematicIntroReady;
   delete document.documentElement.dataset.cinematicAutoStarted;
  };
 },[autoStart,append,archive,begin]);
 // Leave the actual portfolio visible and provide a short cancellation window
 // before requesting the heavy simulation chunk on an opted-in guided visit.
 // Explicit mode launches bypass this gate. A skipped intro cancels all work.
 useEffect(()=>{
  if(!request||!automatic.current)return;
  return schedulePreviewAfterPaint({requestFrame:callback=>requestAnimationFrame(callback),cancelFrame:handle=>cancelAnimationFrame(handle),setTimer:(callback,delay)=>window.setTimeout(callback,delay),clearTimer:handle=>window.clearTimeout(handle)},()=>{if(automatic.current&&journal.current)setMountReady(true);});
 },[request]);
 // Do not cache a stylesheet network failure in React.lazy's module state.
 // The next explicit launch can retry the failed asset without reloading the page.
 useEffect(()=>{
  if(!request||!mountReady||budgetFallback)return;
  let active=true;
  // Start the module and stylesheet concurrently. The module is rendered only
  // after CSS has loaded; a skipped or interrupted request cannot update state.
  void loadRobotIntro().catch(()=>{/* The existing module boundary reports import failure. */});
  void loadMissionStyles().then(()=>{if(active)setStyleStatus("ready");},()=>{if(active)setStyleStatus("failed");});
  return()=>{active=false;};
 },[request,mountReady,budgetFallback]);
 useEffect(()=>{
  if(!request)return;
  const underlay=Array.from(document.querySelectorAll<HTMLElement>(".folio > .folio-nav-wrap,.folio > #main-content,.folio > .folio-footer,.pg-skip-link"));
  const previous=underlay.map(el=>el.inert);
  const previousOverflow=document.body.style.overflow;
  const selector=".pg-reduced-summary,.pg-intro-overlay,.pg-campus-flight";
  const activeModal=()=>Array.from(document.querySelectorAll<HTMLElement>(selector)).find(el=>el.getClientRects().length>0&&getComputedStyle(el).visibility!=="hidden");
  let locked=false;
  const syncModal=()=>{
   const next=!!activeModal();if(next===locked)return;locked=next;
   underlay.forEach((el,i)=>{el.inert=next||previous[i];});
   document.body.style.overflow=next?"hidden":previousOverflow;
  };
  // React inserts the actual dialogs as direct children of the portfolio.
  // Observe only child-list changes at that root, not per-frame telemetry.
  const root=document.querySelector(".folio");
  const observer=new MutationObserver(syncModal);if(root)observer.observe(root,{childList:true});
  syncModal();
  // The first-visit canvas mounts before it becomes visible. Acquire the
  // modal lock only when its first actual display render is published.
  const lockWhenShown=(event:Event)=>{
   if(locked||!(event.target instanceof HTMLElement)||event.target.dataset.firstFrameReady!=="true")return;
   const flight=event.target.closest<HTMLElement>(".pg-campus-flight[data-first-visit]");
   if(!flight)return;
   syncModal();
   if(locked)flight.querySelector<HTMLButtonElement>(".pg-flight-skip")?.focus({preventScroll:true});
  };
  document.addEventListener("pg-rendered-frame",lockWhenShown);
  const trap=(event:KeyboardEvent)=>{
   if(document.querySelector("dialog[open]"))return;
   const modal=activeModal();
   if(!modal){
    if(event.key==="Escape"){const cancel=document.querySelector<HTMLButtonElement>(".pg-experience-loading .pg-loading-skip");if(cancel){event.preventDefault();cancel.click();}}
    return;
   }
   if(event.key!=="Tab")return;
   const focusable=Array.from(modal.querySelectorAll<HTMLElement>("button:not([disabled]),a[href],input:not([disabled]),select:not([disabled]),summary,[tabindex='0']")).filter(el=>el.getClientRects().length>0&&getComputedStyle(el).visibility!=="hidden");
   if(!focusable.length)return;
   const first=focusable[0],last=focusable[focusable.length-1],current=document.activeElement;
   if(event.shiftKey&&(current===first||!modal.contains(current))){event.preventDefault();last.focus();}
   else if(!event.shiftKey&&(current===last||!modal.contains(current))){event.preventDefault();first.focus();}
  };
  document.addEventListener("keydown",trap);return()=>{observer.disconnect();document.removeEventListener("pg-rendered-frame",lockWhenShown);document.removeEventListener("keydown",trap);underlay.forEach((el,i)=>{el.inert=previous[i];});document.body.style.overflow=previousOverflow;};
 },[request]);
 useEffect(()=>{
  if(!request||!automatic.current)return;
  const interrupt=(reason:"time-budget"|"slow-renderer")=>{if(!automatic.current)return;automatic.current=false;document.documentElement.dataset.previewBudgetOutcome="partial-"+reason;append({robot:"mission",transition:"preview-interrupted",simulationSeconds:null,outcome:"partial",reason});setBudgetFallback(reason);};
  const timer=window.setTimeout(()=>interrupt("time-budget"),AUTO_PREVIEW_BUDGET_MS);
  const loadGuard=new AutomaticPreviewLoadGuard();
  const resetLoad=()=>loadGuard.reset();
  const observe=(event:Event)=>{
   if(!automatic.current||document.visibilityState!=="visible"||!(event.target instanceof HTMLElement))return;
   const d=event.target.dataset,ms=Number(d.frameMs);
   const sample=previewObservation(d);
   if(sample&&!document.querySelector("dialog[open]")){
    // The first valid observation is a milestone, not the end of the flight.
    // Leave the same simulation mounted and running; only disarm the
    // initial-preview watchdogs. Manual pause/Skip remain available.
    automatic.current=false;
    window.clearTimeout(timer);
    document.documentElement.dataset.previewBudgetOutcome="sensor-observed";
    append({robot:"uav",transition:"sensor-observed",simulationSeconds:sample.seconds,outcome:"observed",evidence:sample});
    return;
   }
   if(loadGuard.observe(performance.now(),ms,d.renderQuality,document.visibilityState==="visible"))interrupt("slow-renderer");
  };
  document.addEventListener("pg-rendered-frame",observe);
  document.addEventListener("visibilitychange",resetLoad);
  return()=>{window.clearTimeout(timer);document.removeEventListener("pg-rendered-frame",observe);document.removeEventListener("visibilitychange",resetLoad);};
 },[request,append]);
 const close=()=>window.dispatchEvent(new CustomEvent("pg-experience-closed",{detail:{reason:budgetFallback??"skip"}}));
 const retry=()=>{archive(budgetFallback??"restart");if(request)begin(request);planned.current=undefined;setResult(null);automatic.current=false;setFirstVisit(false);setStyleStatus("pending");setMountReady(true);setBudgetFallback(null);};
 if(request&&budgetFallback)return <div className="pg-reduced-summary pg-preview-interruption" role="dialog" aria-modal="true" aria-labelledby="preview-budget-title" aria-describedby="preview-budget-status" onKeyDown={event=>{if(event.key==="Escape")close();}}><div>
  <p className="clean-label">INTERACTIVE ROBOTICS / PREVIEW INTERRUPTED</p>
  <h2 id="preview-budget-title">A journey through robotics</h2>
  <p id="preview-budget-status" role="status">{budgetFallback==="slow-renderer"?"Rendering remained slow at the lowest adaptive quality.":"The automatic preview reached its time budget."} The simulation was interrupted, not completed.</p>
  <p className="pg-interruption-context">Explore my portfolio now, or restart the full simulation when you are ready.</p>
  <div className="pg-interruption-actions"><button autoFocus type="button" className="pg-interruption-primary" data-preview-dismiss="true" onClick={close}>Continue to portfolio</button><button type="button" onClick={retry}>Restart full simulation</button></div>
  <VisitorConnection stage={visitorJourneys[visitorIntent??"research"].destination} intent={visitorIntent}/>
  <details className="pg-interruption-transcript"><summary>Read the flight narrative</summary><ol>{flightNarrative.map(chapter=><li key={chapter.label}><span className="pg-transcript-label">{chapter.label}</span><strong>{chapter.title}</strong><p>{chapter.text}</p></li>)}</ol></details>
 </div></div>;
 const loading=<ExperienceLoading onCancel={close}/>;
 if(request&&styleStatus==="failed")return <ExperienceLoading failed onCancel={close}/>;
 if(request&&(!mountReady||styleStatus!=="ready"))return loading;
 return request?<SimulationBoundary fallback={<ExperienceLoading failed onCancel={close}/>}><Suspense fallback={loading}><RobotIntro initialMode={request} firstVisit={firstVisit} visitorIntent={visitorIntent}/></Suspense></SimulationBoundary>:result?<Suspense fallback={null}><ResearchAssistant result={result} journals={journals} visitorIntent={visitorIntent} onDismiss={()=>{setResult(null);setJournals([]);}}/></Suspense>:<MissionJournalPanel journals={journals} onDismiss={()=>setJournals([])}/>;
}
