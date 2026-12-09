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
 return <div className="pg-preview-actions"><button id="world-replay" type="button" disabled={!ready} className="pg-world-launch pg-signature-launch" onClick={()=>window.dispatchEvent(new Event("pg-replay-intro"))}>Cinematic preview · 3.5× <span aria-hidden="true">↗</span></button><button id="world-research" type="button" disabled={!ready} className="pg-world-launch pg-signature-launch" onClick={()=>window.dispatchEvent(new Event("pg-research-simulation"))}>Research simulation · 1× <span aria-hidden="true">↗</span></button></div>;
}
