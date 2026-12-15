"use client";
import {useEffect,useState} from "react";
import {CINEMATIC_PREVIEW_TIME_SCALE,CINEMATIC_FLIGHT_TIME_SCALE} from "@/lib/experienceTiming";
export function WorldLaunch(){
 const [ready,setReady]=useState(false);
 useEffect(()=>{
  const sync=()=>setReady(document.documentElement.dataset.cinematicIntroReady==="true");
  const observer=new MutationObserver(sync);
  observer.observe(document.documentElement,{attributes:true,attributeFilter:["data-cinematic-intro-ready"]});
  sync();return()=>observer.disconnect();
 },[]);
 const modes=[
  {id:"world-research",event:"pg-research-simulation",title:"Cinematic experience",detail:"Flight, mapping and robot interaction",speed:1},
  {id:"world-replay",event:"pg-replay-intro",title:"Quick preview",detail:"The same flight, SLAM and humanoid sequence",speed:CINEMATIC_PREVIEW_TIME_SCALE},
  {id:"world-engineering",event:"pg-engineering-lab",title:"Engineering mode",detail:"Sensor streams and algorithm evidence",speed:1},
  {id:"world-cooperative",event:"pg-cooperative-mission",title:"Cooperative mission",detail:"Experimental UAV → UGV → humanoid",speed:1},
 ];
 return <div className="pg-preview-actions pg-mode-picker" role="group" aria-labelledby="robotics-experience-label">
  <p id="robotics-experience-label" className="clean-label pg-mode-heading">ENTER THE MISSION</p>
  {modes.map(mode=><button key={mode.id} id={mode.id} type="button" disabled={!ready} className="pg-world-launch pg-signature-launch" data-featured={mode.id==="world-research"?"true":undefined} onClick={()=>window.dispatchEvent(new Event(mode.event))}>
   <span className="pg-mode-copy"><strong>{mode.title}</strong><small>{mode.detail} · {mode.id==="world-replay"?`${CINEMATIC_FLIGHT_TIME_SCALE}× aerial / up to ${mode.speed}× ground`:`${mode.speed}×`}</small></span><span aria-hidden="true">↗</span>
  </button>)}
  <p className="pg-mode-note">3D loads only when you choose a mode. Playback may slow under load. All modes use simulated sensors; the cooperative mission may stop or fail.</p>
  <a className="pg-guided-preview-link" href="?view=preview">Open the guided preview link <span aria-hidden="true">↗</span></a>
 </div>;
}
