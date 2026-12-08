"use client";
import {useState,useEffect} from "react";

type Point={x:number;y:number};
const start={x:148,y:230};
function forecast(t:number,turn:number):Point{
 return {x:start.x+32*t,y:start.y-22*t+turn*t*t*4};
}
const path=(turn:number,horizon:number)=>Array.from({length:41},(_,i)=>{const p=forecast(i*horizon/40,turn);return (i?"L":"M")+p.x.toFixed(2)+" "+p.y.toFixed(2)}).join(" ");
export function TrajectoryForecastDemo(){
 const [horizon,setHorizon]=useState(3);
 const [spread,setSpread]=useState(1);
 const [mode,setMode]=useState<"deterministic"|"multimodal">("multimodal");
 const [playing,setPlaying]=useState(false);
 const [time,setTime]=useState(0);
 useEffect(()=>{
  if(!playing)return;
  const timer=window.setInterval(()=>setTime(t=>(t+.05)%horizon),50);
  return ()=>window.clearInterval(timer);
 },[playing,horizon]);
 const p=forecast(Math.min(time,horizon),0);
 const end=forecast(horizon,0);
 return <section id="trajectory-forecast-demo" className="clean-section" aria-labelledby="trajectory-forecast-title">
 <p className="clean-label">Interactive methodology · Synthetic example</p>
 <h2 id="trajectory-forecast-title" className="mt-3 font-serif text-3xl font-semibold">Interactive Trajectory Forecasting Demo</h2>
 <p className="mt-3 max-w-3xl text-sm leading-7 text-[var(--clean-muted)]">Explore how a single trajectory differs from multiple plausible future paths at a smart intersection. This schematic uses analytical trajectories, not trained thesis models, recorded data or reported experimental results.</p>
 <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
 <div className="overflow-hidden rounded-xl border border-[var(--line)] bg-[#121f28]">
 <svg viewBox="0 0 360 300" role="img" aria-label="Synthetic intersection showing pedestrian motion history and predicted paths" className="block w-full">
 <rect width="360" height="300" fill="#192b32"/>
 <path d="M0 85H360V215H0ZM105 0H255V300H105Z" fill="#39444c"/>
 <g stroke="#c0c5c6" strokeWidth="1.5" strokeDasharray="9 12"><path d="M0 150H105M255 150H360M180 0V85M180 215V300"/></g>
 {Array.from({length:8},(_,i)=><rect key={i} x={112+i*17} y="216" width="9" height="19" fill="#d2d7d4" opacity=".65"/>)}
 <rect x={38+Math.min(time,horizon)*30} y="166" width="30" height="15" rx="4" fill="#e1ae67"/><rect x="205" y={38+Math.min(time,horizon)*13} width="15" height="29" rx="4" fill="#7faac7"/>
 <path d="M100 270L116 256L132 243L148 230" fill="none" stroke="#f8fafc" strokeWidth="2" strokeDasharray="4 5"/>
 {mode==="multimodal"&&[-1,1].map(turn=><path key={turn} d={path(turn*spread,horizon)} fill="none" stroke="#f4b76c" strokeWidth="2.5" strokeDasharray="5 4"/>)}
 {mode==="multimodal"&&<ellipse cx={end.x} cy={end.y} rx={4+horizon*spread*2} ry={4+horizon*horizon*spread*4} fill="#65d9c1" opacity=".15"/>}
 <path d={path(0,horizon)} fill="none" stroke="#65d9c1" strokeWidth="3" strokeLinecap="round"/>
 <circle cx={p.x} cy={p.y} r="5" fill="#f8fafc" stroke="#65d9c1" strokeWidth="2"/>
 <text x="12" y="18" fill="#d6e5e8" fontSize="9">SCHEMATIC / NOT TO SCALE</text>
 <text x="12" y="290" fill="#d6e5e8" fontSize="9">OBSERVED HISTORY · FUTURE HYPOTHESES</text>
 </svg></div>
 <div className="grid content-start gap-4 rounded-xl border border-[var(--line)] p-5">
 <label className="text-sm font-semibold">Forecast horizon: {horizon.toFixed(1)} s<input className="mt-2 block w-full" type="range" min="1" max="4" step=".5" value={horizon} onChange={e=>{setHorizon(Number(e.target.value));setTime(0)}}/></label>
 <label className="text-sm font-semibold">Prediction representation<select className="mt-2 block w-full rounded border border-[var(--line)] bg-[var(--background)] p-2" value={mode} onChange={e=>setMode(e.target.value==="deterministic"?"deterministic":"multimodal")}><option value="deterministic">Single path</option><option value="multimodal">Multiple plausible paths</option></select></label>
 <label className="text-sm font-semibold">Illustrative dispersion: {spread.toFixed(1)}<input className="mt-2 block w-full" type="range" min=".25" max="1.5" step=".25" value={spread} disabled={mode==="deterministic"} onChange={e=>setSpread(Number(e.target.value))}/></label>
 <div className="flex flex-wrap gap-3"><button className="clean-primary" type="button" onClick={()=>setPlaying(v=>!v)}>{playing?"Pause":"Play scenario"}</button><button className="clean-link" type="button" onClick={()=>{setPlaying(false);setTime(0)}}>Reset</button></div>
 <p className="text-xs leading-6 text-[var(--clean-muted)]">Dashed white: history. Teal: central forecast. Amber: alternative paths. Shaded region: illustrative dispersion, not calibrated confidence.</p>
 </div></div></section>;
}
