"use client";
import {useEffect,useState} from "react";
export function WorldLaunch(){
 const [ready,setReady]=useState(false);
 useEffect(()=>{
  const sync=()=>setReady(document.documentElement.dataset.cinematicIntroReady==="true");
  const observer=new MutationObserver(sync);
  observer.observe(document.documentElement,{attributes:true,attributeFilter:["data-cinematic-intro-ready"]});
  sync();return()=>observer.disconnect();
 },[]);
 return <button id="world-replay" type="button" disabled={!ready} className="pg-world-launch pg-signature-launch" onClick={()=>window.dispatchEvent(new Event("pg-replay-intro"))}>Explore my world (simulation) <span aria-hidden="true">↗</span></button>;
}
