"use client";
import {useEffect,useState} from "react";
import {VISITOR_MISSION_EVENT,type VisitorIntent} from "@/data/visitorJourney";

export function MissionEntrance(){
 const [ready,setReady]=useState(false);
 useEffect(()=>{
  const sync=()=>setReady(document.documentElement.dataset.cinematicIntroReady==="true");
  const observer=new MutationObserver(sync);
  observer.observe(document.documentElement,{attributes:true,attributeFilter:["data-cinematic-intro-ready"]});
  sync();return()=>observer.disconnect();
 },[]);
 const launch=(intent?:VisitorIntent)=>{
  if(intent)window.dispatchEvent(new CustomEvent(VISITOR_MISSION_EVENT,{detail:{intent}}));
  else window.dispatchEvent(new Event("pg-replay-intro"));
 };
 return <div className="pg-signature-entry">
  <a className="pg-enter-world" href="#mission-feature-title" onClick={event=>{if(ready&&!event.metaKey&&!event.ctrlKey&&!event.shiftKey&&!event.altKey){event.preventDefault();launch();}}}><span aria-hidden="true" className="pg-play-mark">▶</span><span>Enter my robotics world<small>Interactive 3D mission</small></span><span aria-hidden="true">↗</span></a>
  <a className="pg-entry-secondary" href="#engineering-focus-heading">Explore my work ↓</a>
 </div>;
}
