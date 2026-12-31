"use client";
import {lazy,Suspense,useEffect,useRef,useState} from "react";
import Link from "next/link";
import {visitorIntents,visitorJourneys,VISITOR_MISSION_EVENT,type VisitorIntent} from "@/data/visitorJourney";
import {CINEMATIC_PREVIEW_TIME_SCALE} from "@/lib/experienceTiming";
const CampusScaleLab=lazy(()=>import("./CampusScaleLab").then(m=>({default:m.CampusScaleLab})));
const RobotAssetInspector=lazy(()=>import("./RobotAssetInspector").then(m=>({default:m.RobotAssetInspector})));
function useExperienceReady(){
 const [ready,setReady]=useState(false);
 useEffect(()=>{const sync=()=>setReady(document.documentElement.dataset.cinematicIntroReady==="true");const observer=new MutationObserver(sync);observer.observe(document.documentElement,{attributes:true,attributeFilter:["data-cinematic-intro-ready"]});sync();return()=>observer.disconnect();},[]);
 return ready;
}
export function StoryLaunchButton({id,label="Begin the experience"}:{id:string;label?:string}){
 const ready=useExperienceReady();
 return <button id={id} type="button" className="pg-story-cta" disabled={!ready} onClick={()=>window.dispatchEvent(new Event("pg-cinematic-story"))}>{label} <span aria-hidden="true">↗</span></button>;
}
export function WorldLaunch(){
 const ready=useExperienceReady();
 const [campusOpen,setCampusOpen]=useState(false);
 const campusDialog=useRef<HTMLDialogElement>(null);
 const campusButton=useRef<HTMLButtonElement>(null);
 const [inspectionOpen,setInspectionOpen]=useState(false);
 const inspectionDialog=useRef<HTMLDialogElement>(null),inspectionButton=useRef<HTMLButtonElement>(null);
 useEffect(()=>{const dialog=inspectionDialog.current;if(inspectionOpen&&dialog&&!dialog.open)dialog.showModal();},[inspectionOpen]);
 const closeInspection=()=>{inspectionDialog.current?.close();setInspectionOpen(false);inspectionButton.current?.focus();};
 useEffect(()=>{
  const dialog=campusDialog.current;if(campusOpen&&dialog&&!dialog.open)dialog.showModal();
 },[campusOpen]);
 const closeCampus=()=>{campusDialog.current?.close();setCampusOpen(false);campusButton.current?.focus();};
 const [intent,setIntent]=useState<VisitorIntent>("research");
 const journey=visitorJourneys[intent];
 const modes=[
  {id:"world-research",event:"pg-research-simulation",title:"Cinematic experience",detail:"UAV survey → UGV mapping → humanoid finale",speed:1},
  {id:"world-replay",event:"pg-replay-intro",title:"Quick preview",detail:"The same three stages, accelerated",speed:CINEMATIC_PREVIEW_TIME_SCALE},
  {id:"world-engineering",event:"pg-engineering-lab",title:"Engineering mode",detail:"Inspect simulated sensors, maps and decision evidence",speed:1},
  {id:"world-cooperative",event:"pg-cooperative-mission",title:"Cooperative mission",detail:"Evidence-gated handoffs; motion may be withheld",speed:1},
 ];
 return <div className="pg-story-launch" role="group" aria-label="Robotics experience">
  <StoryLaunchButton id="world-story"/>
  <p className="pg-story-note">AI-assisted educational simulation · schematic campus, not hardware-validated.</p>
  <details className="pg-story-advanced"><summary>Engineering lab &amp; other modes</summary><div className="pg-preview-actions pg-mode-picker" role="group" aria-labelledby="robotics-experience-label">
  <p id="robotics-experience-label" className="clean-label pg-mode-heading">Choose an experience</p>
  {modes.map(mode=><button key={mode.id} id={mode.id} type="button" disabled={!ready} className="pg-world-launch pg-signature-launch" data-featured={mode.id==="world-research"?"true":undefined} onClick={()=>window.dispatchEvent(new Event(mode.event))}>
   <span className="pg-mode-copy"><strong>{mode.title}</strong><small>{mode.detail} · {mode.speed>1?"up to ":""}{mode.speed}×</small></span><span aria-hidden="true">↗</span>
  </button>)}
  <button ref={campusButton} id="world-campus-scale" type="button" className="pg-world-launch" onClick={()=>setCampusOpen(true)}><span className="pg-mode-copy"><strong>Campus-scale mission · experimental</strong><small>Shared metric exterior world · aerial survey, ground perimeter mapping and map-conditioned gait</small></span><span aria-hidden="true">↗</span></button>
  {campusOpen&&<dialog ref={campusDialog} aria-labelledby="campus-scale-title" onCancel={event=>{event.preventDefault();closeCampus();}} style={{width:"min(1150px,96vw)",maxWidth:"96vw",maxHeight:"94dvh",overflow:"auto",border:"1px solid #637984",borderRadius:16,background:"#101d26",color:"#e5eff2",padding:16}}><div style={{display:"flex",justifyContent:"space-between",alignItems:"center",gap:12}}><h2 id="campus-scale-title" style={{fontSize:20}}>Campus-scale robotics laboratory</h2><button autoFocus type="button" onClick={closeCampus}>Close ×</button></div><Suspense fallback={<p role="status">Loading experimental campus engine…</p>}><CampusScaleLab/></Suspense></dialog>}
  <button ref={inspectionButton} id="world-model-inspection" type="button" className="pg-world-launch" onClick={()=>setInspectionOpen(true)}><span className="pg-mode-copy"><strong>Inspect 3D models &amp; environments</strong><small>Interactive orbit and zoom · robots, campus and interiors</small></span><span aria-hidden="true">↗</span></button>
  {inspectionOpen&&<dialog ref={inspectionDialog} aria-labelledby="model-inspection-title" onCancel={event=>{event.preventDefault();closeInspection();}} style={{width:"min(880px,94vw)",maxWidth:"94vw",maxHeight:"94dvh",overflow:"auto",border:"1px solid #637984",borderRadius:16,background:"#101d26",color:"#e5eff2",padding:16}}><div style={{display:"flex",justifyContent:"space-between",alignItems:"center",gap:12}}><h2 id="model-inspection-title" style={{fontSize:20}}>3D robot model studio</h2><button autoFocus type="button" onClick={closeInspection}>Close ×</button></div><Suspense fallback={<p role="status">Loading model studio…</p>}><RobotAssetInspector/></Suspense></dialog>}
  <div className="pg-visitor-picker">
   <p className="pg-visitor-heading">Find a guided introduction</p>
   <div role="group" aria-label="Choose your interests" className="pg-visitor-intents">{visitorIntents.map(value=><button key={value} type="button" aria-pressed={intent===value} onClick={()=>setIntent(value)}>{visitorJourneys[value].title}</button>)}</div>
   <p>{journey.description}</p>
   <div className="pg-visitor-links"><Link prefetch={false} href={journey.destination.href}>{journey.destination.label} ↗</Link><button type="button" disabled={!ready} onClick={()=>window.dispatchEvent(new CustomEvent(VISITOR_MISSION_EVENT,{detail:{intent}}))}>{journey.simulationLabel} ↗</button></div>
  </div>
  <Link className="pg-guided-entry" href="/reconstruction" prefetch={false}>Independent 3D reconstruction &amp; GLB viewer ↗</Link>
  <a className="pg-guided-entry" href="?view=portfolio">Direct portfolio link (no automatic simulation) <span aria-hidden="true">↗</span></a>
  <p className="pg-mode-note">All modes use simulated sensors. Motion may stop when evidence is insufficient; playback may slow under load.</p>
 </div></details></div>;
}
