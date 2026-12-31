"use client";
import {useEffect,useRef,useState} from "react";
import {CampusIndoorMultifloor} from "../../lib/campusIndoorMultifloor";
import {sharedIndoorMap,indoorLayer} from "../../lib/campusIndoorSharedMap";
import {CampusIndoorSharedScene} from "./CampusIndoorSharedScene";
import {prepareIndoorWalking,type IndoorWalkingReceipt,type IndoorWalkingPlayback} from "../../lib/campusIndoorHumanoid";
import {campusChainedEvidence,type ExteriorIndoorAuthorization} from "../../lib/campusMissionBridge";
export function CampusIndoorMultifloorLab({authorization}:{authorization?:ExteriorIndoorAuthorization}={}){
 const [run,setRun]=useState(()=>new CampusIndoorMultifloor()),[playing,setPlaying]=useState(false),[revision,setRevision]=useState(0),[preferRefined,setPreferRefined]=useState(false),[walking,setWalking]=useState<IndoorWalkingReceipt[]>([]),[playbacks,setPlaybacks]=useState<IndoorWalkingPlayback[]>([]),[walkFloor,setWalkFloor]=useState<0|1>(0),[walkTime,setWalkTime]=useState(0),[walkPlaying,setWalkPlaying]=useState(false);
 const canvas=useRef<HTMLCanvasElement>(null);
 const selected=playbacks.find(p=>p.receipt.floor===walkFloor)??null;
 const advancing=walkPlaying&&!!selected&&walkTime<selected.plan.duration;
 useEffect(()=>{
  if(!advancing||!selected)return;
  let frame=0,last=0;
  const tick=(now:number)=>{const dt=last&&!document.hidden?Math.min(.1,(now-last)/1000):0;last=now;if(dt>0)setWalkTime(t=>Math.min(selected.plan.duration,t+dt));frame=requestAnimationFrame(tick);};
  frame=requestAnimationFrame(tick);return()=>cancelAnimationFrame(frame);
 },[advancing,selected]);
 useEffect(()=>{if(!playing)return;const id=window.setInterval(()=>{if(document.hidden)return;for(let i=0;i<4&&!run.terminal;i++)run.step();setRevision(run.steps);if(run.terminal)setPlaying(false);},140);return()=>window.clearInterval(id);},[run,playing]);
 useEffect(()=>{
  const ctx=canvas.current?.getContext("2d");if(!ctx)return;
  ctx.fillStyle="#101e28";ctx.fillRect(0,0,600,520);
  for(const [floor,m] of [[0,run.ground],[1,run.upper]] as const){
   const offset=30+floor*250,scale=12.5;
   ctx.fillStyle="#dbe8ed";ctx.font="14px sans-serif";ctx.fillText(floor===0?"Ground floor":"Upper floor",16,offset-8);
   ctx.strokeStyle="#768a96";ctx.strokeRect(16,offset,300,225);
   if(!m)continue;
   const {map}=indoorLayer(m,preferRefined);
   for(const c of map.observed()){ctx.fillStyle=c.state==="free"?"#4d9d73":"#fff0c1";const r=map.resolution;ctx.fillRect(16+(c.position.x-r/2)*scale,offset+(c.position.z-r/2)*scale,r*scale,r*scale);}
   ctx.strokeStyle="#a5b8c5";ctx.setLineDash([3,3]);for(const w of m.world.walls)ctx.strokeRect(16+w.west*scale,offset+w.north*scale,(w.east-w.west)*scale,(w.south-w.north)*scale);ctx.setLineDash([]);
   for(const r of walking.filter(r=>r.floor===floor&&r.status==="reference-ready")){ctx.strokeStyle="#f5cb6b";ctx.lineWidth=2;ctx.beginPath();r.route.forEach((p,i)=>{const x=16+p.x*scale,z=offset+p.z*scale;if(i)ctx.lineTo(x,z);else ctx.moveTo(x,z);});ctx.stroke();ctx.lineWidth=1;}
  }
  // Separate vertical service schematic; maps remain independent layers.
  ctx.strokeStyle="#9bb6c3";ctx.beginPath();ctx.moveTo(430,390);ctx.lineTo(430,110);ctx.stroke();
  for(const y of [110,390]){ctx.beginPath();ctx.moveTo(408,y);ctx.lineTo(452,y);ctx.stroke();}
  const p=run.position;ctx.fillStyle="#e9b46d";ctx.fillRect(414,380-p.y/3.2*280,32,20);
  ctx.fillStyle="#dbe8ed";ctx.fillText("Lift service",380,80);ctx.fillText(p.y.toFixed(2)+" m",466,385-p.y/3.2*280);
 },[run,revision,preferRefined,walking]);
 const s=run.summary();
 function clearWalking(){setWalking([]);setPlaybacks([]);setWalkPlaying(false);setWalkTime(0);}
 function planWalking(){const results=([0,1] as const).map(f=>prepareIndoorWalking(run,f,preferRefined));const ready=results.flatMap(r=>r.playback?[r.playback]:[]);setWalking(results.map(r=>r.receipt));setPlaybacks(ready);setWalkFloor(ready[0]?.receipt.floor??0);setWalkPlaying(false);setWalkTime(0);}
 function reset(seed:number,furnished=run.furnished){clearWalking();setPlaying(false);setRun(new CampusIndoorMultifloor(seed,undefined,furnished));setRevision(0);}
 function save(){const url=URL.createObjectURL(new Blob([JSON.stringify({summary:s,sharedMap:sharedIndoorMap(run,preferRefined),walkingReferences:walking,chained:authorization?campusChainedEvidence(authorization,run,walking):null},null,2)],{type:"application/json"})),a=document.createElement("a");a.href=url;a.download="synthetic-multifloor-"+s.seed+".json";a.click();URL.revokeObjectURL(url);}
 return <section aria-label="Synthetic multi-floor mission" style={{display:"grid",gap:8}}>
  <h4 style={{margin:0}}>Multi-floor mission · abstract lift service</h4>
  {authorization&&<p role="status" style={{margin:0}}>Exterior task receipt accepted · UAV r{authorization.aerial.revision} · UGV r{authorization.ground.revision} · chain: {campusChainedEvidence(authorization,run,walking).stage}. Separate indoor initialization, not a physical transfer.</p>}
  <p style={{margin:0}}>Aligned invented floors, 3.2 m apart. Transport preserves horizontal pose and covariance, with no LiDAR scans during transit. Not a real lift or stair-climbing model.</p>
  <div style={{display:"flex",gap:8,flexWrap:"wrap"}}><label>Seed <select value={s.seed} onChange={e=>reset(Number(e.target.value))}>{[6109,6110,6111].map(n=><option key={n}>{n}</option>)}</select></label><button type="button" disabled={run.terminal} onClick={()=>setPlaying(v=>!v)}>{playing?"Pause":"Run both floors"}</button><button type="button" disabled={playing||run.terminal} onClick={()=>{run.step();setRevision(run.steps);}}>Advance</button><button type="button" onClick={()=>reset(s.seed)}>Reset</button><button type="button" onClick={save}>Export multi-floor evidence</button></div>
  {!authorization&&<label><input type="checkbox" checked={run.furnished} onChange={e=>reset(s.seed,e.target.checked)}/> Furnished two-floor experiment (synthetic solid obstacles)</label>}
  <label><input type="checkbox" checked={preferRefined} onChange={e=>{clearWalking();setPreferRefined(e.target.checked);}}/> Prefer accepted reconstructed layers (otherwise original online map)</label>
  <CampusIndoorSharedScene run={run} revision={revision} preferRefined={preferRefined} walking={selected} time={walkTime}/>
  <canvas ref={canvas} width={600} height={520} style={{width:"100%",maxWidth:720,height:"auto"}} aria-label="Separate observed floor maps and lift elevation"/>
  <p role="status" style={{margin:0}}>{s.stage} · {s.reason}</p>
  <p style={{margin:0}}>Ground observed: {(s.ground.coverage.observedFraction*100).toFixed(1)}% · Upper observed: {s.upper?(s.upper.coverage.observedFraction*100).toFixed(1)+"%":"—"} · Accepted transfers: {s.transfers.length} · Contacts: {s.contacts}</p>
  <button type="button" disabled={s.stage!=="reference-complete"} onClick={planWalking}>Plan humanoid inspection references on both floors</button>
  {selected&&<div style={{display:"flex",gap:8,flexWrap:"wrap",alignItems:"center"}}><label>Playback floor <select value={walkFloor} onChange={e=>{setWalkPlaying(false);setWalkTime(0);setWalkFloor(Number(e.target.value) as 0|1);}}>{playbacks.map(p=><option key={p.receipt.floor} value={p.receipt.floor}>{p.receipt.floor}</option>)}</select></label><button type="button" onClick={()=>{if(advancing)setWalkPlaying(false);else{if(walkTime>=selected.plan.duration)setWalkTime(0);setWalkPlaying(true);}}}>{advancing?"Pause gait":"Play gait reference"}</button><input aria-label="Walking reference time" type="range" min={0} max={selected.plan.duration} step={.01} value={walkTime} onChange={e=>{setWalkPlaying(false);setWalkTime(Number(e.target.value));}}/><span>{walkTime.toFixed(2)} / {selected.plan.duration.toFixed(2)} s</span><span>Enable shared 3D map to see the articulated rig.</span></div>}
  {walking.map(r=><p key={r.floor} style={{margin:0}}>Humanoid floor {r.floor}: {r.status} · {r.distanceM.toFixed(2)} m · {r.map?.kind??"no map"} r{r.map?.revision??"—"} · {r.reason}</p>)}
  {walking.length>0&&<p style={{margin:0,fontSize:12}}>Gold: validated reduced-order walking reference only. Separate fixed initial humanoid pose on each floor; no actual traversal or contact forces.</p>}
  <p style={{margin:0,fontSize:12}}>Displayed map versions: ground {indoorLayer(run.ground,preferRefined).meta.kind} r{indoorLayer(run.ground,preferRefined).meta.revision}{run.upper&&<> · upper {indoorLayer(run.upper,preferRefined).meta.kind} r{indoorLayer(run.upper,preferRefined).meta.revision}</>}. Coverage above always refers to online evidence.</p>
 </section>;
}
