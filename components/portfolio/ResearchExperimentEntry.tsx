"use client";
import {lazy,Suspense,useState} from "react";
import {SimulationBoundary} from "./SimulationBoundary";
const Experiment=lazy(()=>import("./ResearchExperiment").then(m=>({default:m.ResearchExperiment})));
export function ResearchExperimentEntry(){
 const [open,setOpen]=useState(false);
 return <section className="clean-section" aria-labelledby="experiment-heading"><p className="clean-label">NUMERICAL EXPERIMENT / REPRODUCIBLE PROTOCOL</p><h2 id="experiment-heading" className="font-serif text-3xl font-semibold">SLAM engineering dashboard</h2><p className="mt-3 text-sm leading-7 text-[var(--clean-muted)]">Run three deterministic synthetic missions and compare online localization errors against raw wheel odometry from the same run. No WebGL required. Results are calculated on demand in a worker; no thesis measurements or physical-robot claims.</p><button type="button" className="clean-primary mt-4" aria-expanded={open} onClick={()=>setOpen(x=>!x)}>{open?"Close experiment dashboard":"Open experiment dashboard"}</button>{open&&<SimulationBoundary fallback={<p role="alert">Dashboard unavailable. Close it and retry.</p>}><Suspense fallback={<p role="status">Loading experiment controls…</p>}><Experiment/></Suspense></SimulationBoundary>}</section>;
}
