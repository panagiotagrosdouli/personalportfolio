"use client";
import {useEffect,useRef,useState} from "react";
import {CampusIndoorConnected} from "../../lib/campusIndoorConnected";
import {CampusIndoorSharedScene} from "./CampusIndoorSharedScene";
import {sharedIndoorMap} from "../../lib/campusIndoorSharedMap";
import {CampusConnectedPlantScene} from "./CampusConnectedPlantScene";
export function CampusIndoorConnectedLab(){
 const [run,setRun]=useState(()=>new CampusIndoorConnected()),[playing,setPlaying]=useState(false),[revision,setRevision]=useState(0);
 const canvas=useRef<HTMLCanvasElement>(null);
 useEffect(()=>{if(!playing)return;const id=window.setInterval(()=>{if(document.hidden)return;for(let i=0;i<4&&!run.terminal;i++)run.step();setRevision(run.steps);if(run.terminal)setPlaying(false);},140);return()=>window.clearInterval(id);},[run,playing]);
 useEffect(()=>{
  const ctx=canvas.current?.getContext("2d");if(!ctx)return;
  ctx.fillStyle="#101e28";ctx.fillRect(0,0,660,770);
  for(const floor of [0,1] as const){
   const m=floor===0?(run.indoor?.ground??run.portal):run.indoor?.upper,offset=30+floor*380,scale=20;
   const x=(v:number)=>10+(v+8)*scale,z=(v:number)=>offset+v*scale;
   ctx.fillStyle="#dbe8ed";ctx.font="14px sans-serif";ctx.fillText(floor===0?"Ground floor + exterior apron":"Upper floor",10,offset-8);
   ctx.strokeStyle="#768a96";ctx.strokeRect(x(floor===0?-8:0),z(0),(floor===0?32:24)*scale,18*scale);
   if(!m)continue;
   for(const c of m.map.observed()){const r=m.map.resolution;ctx.fillStyle=c.state==="free"?"#4d9d73":"#fff0c1";ctx.fillRect(x(c.position.x-r/2),z(c.position.z-r/2),r*scale,r*scale);}
   ctx.strokeStyle="#9bb6c3";ctx.setLineDash([4,3]);for(const w of m.world.walls)ctx.strokeRect(x(w.west),z(w.north),(w.east-w.west)*scale,(w.south-w.north)*scale);ctx.setLineDash([]);
   const trace=(points:readonly {x:number;z:number}[],color:string)=>{ctx.beginPath();points.forEach((p,i)=>{if(i)ctx.lineTo(x(p.x),z(p.z));else ctx.moveTo(x(p.x),z(p.z));});ctx.strokeStyle=color;ctx.lineWidth=1.5;ctx.stroke();};
   trace(m.track,"#7ee2c0");trace(m.estimatedTrack,"#d1a6f2");for(const r of run.walking.filter(r=>r.floor===floor&&r.status==="reference-ready"))trace(r.route,"#f5cb6b");
   if(floor===0&&run.aerial){const p=run.aerial.drone.position;ctx.fillStyle="#65c9f2";ctx.beginPath();ctx.arc(x(p.x),z(p.z),6,0,2*Math.PI);ctx.fill();ctx.fillText("UAV "+p.y.toFixed(2)+" m",x(p.x)+9,z(p.z)-8);}
  }
 },[run,revision]);
 const s=run.summary();
 function reset(seed:number,door:typeof run.door,aerialFirst=run.aerialFirst){setPlaying(false);setRun(new CampusIndoorConnected(seed,door,aerialFirst));setRevision(0);}
 function save(){const url=URL.createObjectURL(new Blob([JSON.stringify({summary:s,map:run.indoor?sharedIndoorMap(run.indoor,true):null},null,2)],{type:"application/json"})),a=document.createElement("a");a.href=url;a.download="connected-indoor-"+s.seed+".json";a.click();URL.revokeObjectURL(url);}
 return <section aria-label="Connected entry and two-floor mission" style={{display:"grid",gap:8}}>
  <p style={{margin:0}}>Continuous synthetic entry → same ground map and estimator → abstract lift → upper floor → return → humanoid walking references. No real DUTH spatial registration.</p>
  <div style={{display:"flex",gap:8,flexWrap:"wrap"}}><label>Seed <select value={run.seed} onChange={e=>reset(Number(e.target.value),run.door)}>{[6109,6110,6111].map(n=><option key={n}>{n}</option>)}</select></label><label>Door <select value={run.door} onChange={e=>reset(run.seed,e.target.value as typeof run.door)}><option value="open">Open</option><option value="closed">Closed control</option></select></label><label><input type="checkbox" checked={run.aerialFirst} onChange={e=>reset(run.seed,run.door,e.target.checked)}/> Aerial observation first</label><button type="button" disabled={run.terminal} onClick={()=>setPlaying(v=>!v)}>{playing?"Pause":"Run connected mission"}</button><button type="button" disabled={playing||run.terminal} onClick={()=>{run.step();setRevision(run.steps);}}>Advance</button><button type="button" onClick={()=>reset(run.seed,run.door)}>Reset</button><button type="button" onClick={save}>Export connected evidence</button></div>
  {s.aerial&&<p style={{margin:0}}>UAV: {s.aerial.stage} · {s.aerial.revision} scans · {s.aerial.energyWh.toFixed(3)} Wh · {s.aerial.receipt?"candidate observed":"no accepted candidate"}. Truth-assisted airborne reference, no ground map writes.</p>}
  <p role="status" style={{margin:0}}>{s.stage} · {s.reason}</p>
  <p style={{margin:0}}>Entry revision: {s.handoff?.revision??"—"} · retained scans: {s.handoff?.archive??"—"} · live ground revision: {s.indoor?.ground.mission.revision??"—"} · transfers: {s.indoor?.transfers.length??0}</p>
  <canvas ref={canvas} width={660} height={770} style={{width:"100%",height:"auto",maxWidth:720}} aria-label="Continuous entry and floor maps with trajectories"/>
  <CampusConnectedPlantScene key={run.seed+":"+run.door+":"+run.aerialFirst} run={run} revision={revision}/>
  {run.indoor&&<CampusIndoorSharedScene run={run.indoor} revision={revision} preferRefined={true}/>}
  {s.walking.map(r=><p key={r.floor} style={{margin:0}}>Walking floor {r.floor}: {r.status} · {r.distanceM.toFixed(2)} m</p>)}
 </section>;
}
