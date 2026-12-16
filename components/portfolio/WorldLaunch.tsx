"use client";
import {useEffect,useState} from "react";
import Link from "next/link";
import {visitorIntents,visitorJourneys,VISITOR_MISSION_EVENT,type VisitorIntent} from "@/data/visitorJourney";
import {CINEMATIC_PREVIEW_TIME_SCALE} from "@/lib/experienceTiming";
export function WorldLaunch(){
 const [ready,setReady]=useState(false);
 const [intent,setIntent]=useState<VisitorIntent>("research");
 const journey=visitorJourneys[intent];
 useEffect(()=>{
  const sync=()=>setReady(document.documentElement.dataset.cinematicIntroReady==="true");
  const observer=new MutationObserver(sync);
  observer.observe(document.documentElement,{attributes:true,attributeFilter:["data-cinematic-intro-ready"]});
  sync();return()=>observer.disconnect();
 },[]);
 const modes=[
  {id:"world-research",event:"pg-research-simulation",title:"Cinematic experience",detail:"UAV survey → UGV mapping → humanoid finale",speed:1},
  {id:"world-replay",event:"pg-replay-intro",title:"Quick preview",detail:"The same three stages, accelerated",speed:CINEMATIC_PREVIEW_TIME_SCALE},
  {id:"world-engineering",event:"pg-engineering-lab",title:"Engineering mode",detail:"Inspect simulated sensors, maps and decision evidence",speed:1},
  {id:"world-cooperative",event:"pg-cooperative-mission",title:"Cooperative mission",detail:"Evidence-gated handoffs; motion may be withheld",speed:1},
 ];
 return <div className="pg-preview-actions pg-mode-picker" role="group" aria-labelledby="robotics-experience-label">
  <p id="robotics-experience-label" className="clean-label pg-mode-heading">ENTER THE MISSION</p>
  <div className="pg-visitor-picker">
   <p className="pg-visitor-heading">What brings you here?</p>
   <div role="group" aria-label="Choose your interests" className="pg-visitor-intents">{visitorIntents.map(value=><button key={value} type="button" aria-pressed={intent===value} onClick={()=>setIntent(value)}>{visitorJourneys[value].title}</button>)}</div>
   <p>{journey.description}</p>
   <div className="pg-visitor-links"><Link prefetch={false} href={journey.destination.href}>{journey.destination.label} ↗</Link><button type="button" disabled={!ready} onClick={()=>window.dispatchEvent(new CustomEvent(VISITOR_MISSION_EVENT,{detail:{intent}}))}>{journey.simulationLabel} ↗</button></div>
  </div>
  <p className="clean-label">Or choose a simulation mode</p>
  {modes.map(mode=><button key={mode.id} id={mode.id} type="button" disabled={!ready} className="pg-world-launch pg-signature-launch" data-featured={mode.id==="world-research"?"true":undefined} onClick={()=>window.dispatchEvent(new Event(mode.event))}>
   <span className="pg-mode-copy"><strong>{mode.title}</strong><small>{mode.detail} · {mode.speed>1?"up to ":""}{mode.speed}×</small></span><span aria-hidden="true">↗</span>
  </button>)}
  <a className="pg-guided-entry" href="?view=experience">Open the guided first-visit introduction <span aria-hidden="true">↗</span></a>
  <p className="pg-mode-note">Choose a mode to load the simulation. The portfolio is available without 3D rendering. Playback may slow under load. All modes use simulated sensors; the cooperative mission may stop or fail.</p>
 </div>;
}
