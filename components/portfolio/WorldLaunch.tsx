"use client";
import {useEffect,useState} from "react";
import {CINEMATIC_PREVIEW_TIME_SCALE} from "@/lib/experienceTiming";
export function WorldLaunch(){
 const [ready,setReady]=useState(false);
 useEffect(()=>{
  const sync=()=>setReady(document.documentElement.dataset.cinematicIntroReady==="true");
  const observer=new MutationObserver(sync);
  observer.observe(document.documentElement,{attributes:true,attributeFilter:["data-cinematic-intro-ready"]});
  sync();return()=>observer.disconnect();
 },[]);
 const modes=[
  {id:"world-replay",event:"pg-replay-intro",title:"Quick preview",detail:"Accelerated presentation",speed:CINEMATIC_PREVIEW_TIME_SCALE},
  {id:"world-research",event:"pg-research-simulation",title:"Cinematic experience",detail:"Full visual presentation",speed:1},
  {id:"world-engineering",event:"pg-engineering-lab",title:"Engineering mode",detail:"Live sensors and algorithm evidence",speed:1},
  {id:"world-cooperative",event:"pg-cooperative-mission",title:"Cooperative mission",detail:"Experimental UAV → UGV → humanoid",speed:1},
 ];
 return <div className="pg-preview-actions pg-mode-picker" role="group" aria-labelledby="robotics-experience-label">
  <p id="robotics-experience-label" className="clean-label pg-mode-heading">OPTIONAL ROBOTICS SIMULATION · CHOOSE EXPERIENCE</p>
  {modes.map(mode=><button key={mode.id} id={mode.id} type="button" disabled={!ready} className="pg-world-launch pg-signature-launch" onClick={()=>window.dispatchEvent(new Event(mode.event))}>
   <span className="pg-mode-copy"><strong>{mode.title} · {mode.speed}×</strong><small>{mode.detail}</small></span><span aria-hidden="true">↗</span>
  </button>)}
  <p className="pg-mode-note">Experimental browser simulation, separate from the academic portfolio. Playback speed is simulated time, not vehicle speed. All modes use simulated sensors; performance depends on your device and missions may stop or fail.</p>
 </div>;
}
