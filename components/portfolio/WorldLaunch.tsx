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
 return <div className="pg-preview-actions"><button id="world-preview" type="button" disabled={!ready} className="pg-world-launch pg-signature-launch" onClick={()=>window.dispatchEvent(new Event("pg-open-preview"))}>Short preview · ~22 s <span aria-hidden="true">↗</span></button><button id="world-replay" type="button" disabled={!ready} className="pg-world-launch pg-signature-launch" onClick={()=>window.dispatchEvent(new Event("pg-replay-intro"))}>Full research tour <span aria-hidden="true">↗</span></button></div>;
}
