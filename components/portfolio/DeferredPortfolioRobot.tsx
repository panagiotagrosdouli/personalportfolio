"use client";
import {lazy,Suspense,useEffect,useState} from "react";
import {SimulationBoundary} from "./SimulationBoundary";
const PortfolioRobot=lazy(()=>import("./PortfolioRobot").then(m=>({default:m.PortfolioRobot})));
/** The expensive WebGL companion is a deliberate enhancement, not a
 * prerequisite for reading the profile. Direct SLAM remains one click away. */
export function DeferredPortfolioRobot(){
 const [mode,setMode]=useState<"robot"|"guide"|null>(null);
 useEffect(()=>{const activate=()=>setMode(current=>current??"robot");window.addEventListener("pg-activate-companion",activate);return()=>window.removeEventListener("pg-activate-companion",activate);},[]);
 return <div className="pg-robot-slot">
  {mode?<SimulationBoundary fallback={<div className="pg-robot-placeholder"><strong>Interactive guide unavailable.</strong><p>The professional profile and CV remain accessible.</p><button className="pg-guide-button" onClick={()=>setMode(null)}>Return to profile guide</button></div>}><Suspense fallback={<div className="pg-robot-placeholder" role="status"><strong>Preparing the robot companion…</strong><button className="pg-guide-button" onClick={()=>setMode(null)}>Cancel</button></div>}><PortfolioRobot initialGuide={mode==="guide"} /></Suspense></SimulationBoundary>:<div className="pg-robot-placeholder pg-companion-entry">
    <span>PG-01 · INTERACTIVE COMPANION</span><strong>Meet your guide</strong><p>Discover my research, CV and engineering journey. Activate the 3D companion or ask a question.</p>
    <div><button type="button" className="pg-guide-button" onClick={()=>setMode("robot")}>Activate 3D companion ↗</button><button type="button" className="pg-guide-button" onClick={()=>setMode("guide")}>Ask about my work ↗</button><button type="button" className="pg-world-replay" onClick={()=>window.dispatchEvent(new Event("pg-open-slam"))}>Open SLAM simulator ↗</button></div>
  </div>}
 </div>;
}
