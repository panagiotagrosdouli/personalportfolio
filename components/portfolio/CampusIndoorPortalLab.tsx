"use client";
import {useEffect,useRef,useState} from "react";
import {CampusIndoorPortal} from "../../lib/campusIndoorPortal";
export function CampusIndoorPortalLab(){
 const [run,setRun]=useState(()=>new CampusIndoorPortal()),[playing,setPlaying]=useState(false),[revision,setRevision]=useState(0);
 const canvas=useRef<HTMLCanvasElement>(null);
 useEffect(()=>{if(!playing)return;const id=window.setInterval(()=>{if(document.hidden)return;for(let i=0;i<2&&!run.terminal;i++)run.step();setRevision(run.steps);if(run.terminal)setPlaying(false);},100);return()=>window.clearInterval(id);},[run,playing]);
 useEffect(()=>{
  const ctx=canvas.current?.getContext("2d");if(!ctx)return;
  const scale=20,x=(v:number)=>(v+8)*scale,z=(v:number)=>v*scale;
  ctx.fillStyle="#101e28";ctx.fillRect(0,0,640,360);
  for(const c of run.map.observed()){const r=run.map.resolution;ctx.fillStyle=c.state==="free"?"#4d9d73":"#fff0c1";ctx.fillRect(x(c.position.x-r/2),z(c.position.z-r/2),r*scale,r*scale);}
  ctx.strokeStyle="#b9ced8";ctx.setLineDash([4,3]);for(const w of run.world.walls)ctx.strokeRect(x(w.west),z(w.north),(w.east-w.west)*scale,(w.south-w.north)*scale);ctx.setLineDash([]);
  const trace=(ps:readonly {x:number;z:number}[],color:string)=>{if(!ps.length)return;ctx.beginPath();ps.forEach((p,i)=>{if(i)ctx.lineTo(x(p.x),z(p.z));else ctx.moveTo(x(p.x),z(p.z));});ctx.strokeStyle=color;ctx.lineWidth=2;ctx.stroke();};
  trace(run.track,"#7ee2c0");if(run.localization)trace(run.estimatedTrack,"#d1a6f2");trace(run.path,"#8ab5ef");
  const p=run.actualPosition;ctx.beginPath();ctx.arc(x(p.x),z(p.z),.38*scale,0,2*Math.PI);ctx.fillStyle="#e9b46d";ctx.fill();
  ctx.fillStyle="#dbe8ed";ctx.font="12px sans-serif";ctx.fillText("Exterior apron",12,20);ctx.fillText("Synthetic ground floor",178,20);
 },[run,revision]);
 const s=run.summary();
 function reset(scenario:typeof run.scenario,door:typeof run.door){setPlaying(false);setRun(new CampusIndoorPortal(scenario,door));setRevision(0);}
 function save(){const url=URL.createObjectURL(new Blob([JSON.stringify(s,null,2)],{type:"application/json"})),a=document.createElement("a");a.href=url;a.download="synthetic-entry-reference.json";a.click();URL.revokeObjectURL(url);}
 return <section aria-label="Continuous synthetic entry reference" style={{display:"grid",gap:8}}>
  <p style={{margin:0}}>One planar map and continuous pose across an invented doorway. Closed-door control uses the same waypoint prior. Not a real DUTH entrance.</p>
  <div style={{display:"flex",gap:8,flexWrap:"wrap"}}><label>Pose <select value={run.scenario} onChange={e=>reset(e.target.value as typeof run.scenario,run.door)}><option value="ideal">Ideal</option><option value="estimated">Estimated</option></select></label><label>Door <select value={run.door} onChange={e=>reset(run.scenario,e.target.value as typeof run.door)}><option value="open">Open</option><option value="closed">Closed control</option></select></label><button type="button" disabled={run.terminal} onClick={()=>setPlaying(v=>!v)}>{playing?"Pause":"Run entry"}</button><button type="button" disabled={playing||run.terminal} onClick={()=>{run.step();setRevision(run.steps);}}>Advance</button><button type="button" onClick={()=>reset(run.scenario,run.door)}>Reset</button><button type="button" onClick={save}>Export entry evidence</button></div>
  <canvas ref={canvas} width={640} height={360} style={{width:"100%",height:"auto",maxWidth:720}} aria-label="Continuous synthetic exterior and interior observed occupancy"/>
  <p role="status" style={{margin:0}}>{s.stage} · {s.reason} · {s.distanceM.toFixed(2)} m · crossing revision {s.crossingRevision??"—"} · plant rejections {s.plantRejectedSegments}</p>
 </section>;
}
