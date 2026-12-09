"use client";
import {useEffect,useRef,useState} from "react";
import {EXPERIMENT_SEEDS,EXPERIMENT_MAX_STEPS,experimentCsv,type ExperimentResult} from "@/lib/researchExperiment";
export function ResearchExperiment(){
 const worker=useRef<Worker|null>(null);
 const [rows,setRows]=useState<ExperimentResult[]>([]);
 const [running,setRunning]=useState(false);
 const [status,setStatus]=useState("Ready. No results have been calculated.");
 const [selected,setSelected]=useState(2026);
 useEffect(()=>()=>{worker.current?.terminate();worker.current=null;},[]);
 function stop(){worker.current?.terminate();worker.current=null;setRunning(false);setStatus("Cancelled. Completed runs remain available.");}
 function start(){
  worker.current?.terminate();setRows([]);setRunning(true);setStatus("Running seed 2026…");
  try{
   const w=new Worker(new URL("../../lib/researchExperiment.worker.ts",import.meta.url),{type:"module"});worker.current=w;
   let index=0;
   const fail=(message:string)=>{if(worker.current!==w)return;w.terminate();worker.current=null;setRunning(false);setStatus(message);};
   w.onerror=()=>fail("Worker unavailable. No uncomputed result is reported.");
   w.onmessageerror=()=>fail("Could not decode experiment result.");
   w.onmessage=(event:MessageEvent<{type:"result";result:ExperimentResult}|{type:"error";message:string}>)=>{
    if(worker.current!==w)return;
    const message=event.data;
    if(message.type==="error"){fail(message.message);return;}
    setRows(old=>[...old,message.result]);index++;
    if(index===EXPERIMENT_SEEDS.length){w.terminate();worker.current=null;setRunning(false);setStatus("All three runs returned. Inspect route completion and contact stops.");}
    else {setStatus("Running seed "+EXPERIMENT_SEEDS[index]+"…");w.postMessage(EXPERIMENT_SEEDS[index]);}
   };
   w.postMessage(EXPERIMENT_SEEDS[0]);
  }catch{worker.current?.terminate();worker.current=null;setRunning(false);setStatus("Worker unavailable in this browser.");}
 }
 function download(){const url=URL.createObjectURL(new Blob([experimentCsv(rows)],{type:"text/csv;charset=utf-8"}));const a=document.createElement("a");a.href=url;a.download="synthetic-slam-experiment.csv";a.click();window.setTimeout(()=>URL.revokeObjectURL(url),1000);}
 const result=rows.find(r=>r.seed===selected)??rows[0];
 return <div className="pg-experiment-panel mt-5"><p className="text-sm">Seeds: {EXPERIMENT_SEEDS.join(", ")} · 60 Hz fixed step · 1.2 scene-unit range noise · no aerial prior · maximum {EXPERIMENT_MAX_STEPS} steps per run.</p><div className="pg-experiment-controls"><button type="button" className="clean-primary" disabled={running} onClick={start}>Run three seeds</button><button type="button" className="pg-guide-button" disabled={!running} onClick={stop}>Cancel</button><button type="button" className="pg-guide-button" disabled={!rows.length} onClick={download}>Export CSV</button></div><p role="status" className="text-sm">{status}</p>{rows.length>0&&<><div className="pg-experiment-scroll mt-4" tabIndex={0} role="region" aria-label="Experiment results"><table className="pg-experiment-table"><caption className="text-left pb-2">Synthetic results from this device</caption><thead><tr>{["Seed","Route","Stops","Sim s","Compute ms","Scans","Observed %","SLAM RMSE (m)","Raw RMSE (m)","RPE (m)","Heading RMSE (°)","Loops"].map(h=><th key={h} scope="col">{h}</th>)}</tr></thead><tbody>{rows.map(r=><tr key={r.seed}><th scope="row">{r.seed}</th><td>{r.complete?"Complete":"Incomplete"}</td><td>{r.blockedSteps}</td><td>{r.simSeconds.toFixed(2)}</td><td>{r.computeMs.toFixed(0)}</td><td>{r.scans}</td><td>{r.observedPct.toFixed(1)}</td><td>{r.rmse.toFixed(3)}</td><td>{r.rawRmse.toFixed(3)}</td><td>{r.rpe.toFixed(3)}</td><td>{r.headingRmse.toFixed(2)}</td><td>{r.loops}</td></tr>)}</tbody></table></div><p className="mt-3 text-xs leading-6">RMSE is the online position error at scan times in the shared initial coordinate frame, without trajectory alignment. RPE is adjacent-scan relative translation error. Observed fraction uses |log odds| &gt; 0.2; it is not map accuracy. Compute time excludes loading and worker transfer and depends on this device.</p></>}{result&&<figure className="mt-6"><label className="text-sm">Trajectory seed <select value={result.seed} onChange={e=>setSelected(Number(e.target.value))}>{rows.map(r=><option key={r.seed}>{r.seed}</option>)}</select></label><svg className="pg-experiment-plot mt-2" viewBox="0 0 900 500" role="img" aria-label={"Ground truth, estimated and raw odometry trajectory for seed "+result.seed}><rect x="40" y="40" width="820" height="420" fill="none" stroke="currentColor" strokeOpacity=".35"/>{[{p:result.truth,color:"currentColor",dash:""},{p:result.raw,color:"#c97c33",dash:"8 5"},{p:result.estimate,color:"#268b95",dash:""}].map((s,i)=><polyline key={i} points={s.p.map(p=>p.x+","+p.y).join(" ")} fill="none" stroke={s.color} strokeWidth="3" strokeDasharray={s.dash}/>)}</svg><figcaption className="text-xs mt-2">Ground truth: solid neutral · raw odometry: dashed amber · estimated trajectory: teal. Retained scan history, not a survey-grade map. The numeric table provides a text alternative.</figcaption></figure>}</div>;
}
