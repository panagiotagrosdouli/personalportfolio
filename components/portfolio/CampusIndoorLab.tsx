"use client";
import {exportMetricOccupancy} from "../../lib/metricOccupancy";
import {useEffect,useRef,useState} from "react";
import {CampusIndoorMission,evaluateIndoorCoverage,type IndoorScenario} from "../../lib/campusIndoorMission";
import type {IndoorFloor} from "../../lib/campusIndoorWorld";
import {CampusIndoorScene} from "./CampusIndoorScene";
import {CampusIndoorMultifloorLab} from "./CampusIndoorMultifloorLab";
import {CampusIndoorPortalLab} from "./CampusIndoorPortalLab";
import {CampusIndoorConnectedLab} from "./CampusIndoorConnectedLab";
const button={background:"#263e4d",color:"#f0f7fa",border:"1px solid #78909c",borderRadius:6,padding:"7px 12px"};
export function CampusIndoorLab(){
 const [mission,setMission]=useState(()=>new CampusIndoorMission()),[playing,setPlaying]=useState(false),[revision,setRevision]=useState(0),[showRefined,setShowRefined]=useState(false);
 const mapRef=useRef<HTMLCanvasElement>(null);
 useEffect(()=>{
  if(!playing)return;
  const timer=window.setInterval(()=>{
   if(document.hidden)return;
   for(let i=0;i<4&&!mission.terminal;i++)mission.step();
   setRevision(mission.steps+mission.refinementTicks);if(mission.terminal)setPlaying(false);
  },140);
  return()=>window.clearInterval(timer);
 },[mission,playing]);
 useEffect(()=>{
  const canvas=mapRef.current,ctx=canvas?.getContext("2d");if(!canvas||!ctx)return;
  const displayMap=showRefined&&mission.refinedMap?mission.refinedMap:mission.map;
  const scale=canvas.width/24,cellSize=displayMap.resolution;
  ctx.fillStyle="#101e28";ctx.fillRect(0,0,canvas.width,canvas.height);
  for(const c of displayMap.observed()){ctx.fillStyle=c.state==="free"?"#4d9d73":"#fff0c1";ctx.fillRect((c.position.x-cellSize/2)*scale,(c.position.z-cellSize/2)*scale,cellSize*scale,cellSize*scale);}
  ctx.strokeStyle="#a5b8c5";ctx.setLineDash([3,3]);for(const w of mission.world.walls)ctx.strokeRect(w.west*scale,w.north*scale,(w.east-w.west)*scale,(w.south-w.north)*scale);ctx.setLineDash([]);
  const trace=(ps:readonly {x:number;z:number}[],color:string)=>{if(!ps.length)return;ctx.beginPath();ps.forEach((p,i)=>{if(i)ctx.lineTo(p.x*scale,p.z*scale);else ctx.moveTo(p.x*scale,p.z*scale);});ctx.strokeStyle=color;ctx.lineWidth=2;ctx.stroke();};
  trace(mission.track,"#7ee2c0");if(mission.localization)trace(mission.estimatedTrack,"#d1a6f2");trace([mission.position,...mission.path],"#8ab5ef");if(showRefined&&mission.refinedMap)trace(mission.refinedTrack,"#f5cb6b");
  ctx.beginPath();ctx.arc(mission.actualPosition.x*scale,mission.actualPosition.z*scale,.38*scale,0,Math.PI*2);ctx.fillStyle="#e9b46d";ctx.fill();
 },[mission,revision,showRefined]);
 const summary=mission.summary(),coverage=evaluateIndoorCoverage(mission),refinedCoverage=mission.refinedMap?evaluateIndoorCoverage(mission,mission.refinedMap):null;
 function restart(floor:IndoorFloor,scenario:IndoorScenario=mission.scenario,furnished=mission.world.furnished){setPlaying(false);setShowRefined(false);setMission(new CampusIndoorMission(floor,scenario,mission.seed,undefined,undefined,furnished));setRevision(0);}
 function exportEvidence(){const url=URL.createObjectURL(new Blob([JSON.stringify({summary,coverage,refinedCoverage,observedMap:exportMetricOccupancy(mission.map),refinedMap:mission.refinedMap?exportMetricOccupancy(mission.refinedMap):null},null,2)],{type:"application/json"})),a=document.createElement("a");a.href=url;a.download="synthetic-indoor-floor-"+summary.floor+".json";a.click();URL.revokeObjectURL(url);}
 return <section aria-label="Synthetic indoor mapping reference" style={{border:"1px solid #364b59",borderRadius:10,padding:12,display:"grid",gap:10}}>
  <h3 style={{margin:0}}>Synthetic indoor mapping · two independent floors</h3>
  <p style={{margin:0,color:"#b9ced8"}}>Invented 24 × 18 m floor plans, not DUTH interiors. Ideal-pose and noisy scan-matching experiments, observed-free frontier planning and kinematic return. No stair traversal or physical validation.</p>
  <div style={{display:"flex",flexWrap:"wrap",gap:8}}>
   <label>Floor <select aria-label="Synthetic indoor floor" style={button} value={summary.floor} onChange={e=>restart(Number(e.target.value) as IndoorFloor)}><option value={0}>Ground</option><option value={1}>Upper</option></select></label>
   <label>Experiment <select aria-label="Indoor localization experiment" style={button} value={summary.scenario} onChange={e=>restart(summary.floor,e.target.value as IndoorScenario)}><option value="ideal">Ideal baseline</option><option value="ideal-buffered">Ideal + clearance margin</option><option value="estimated">Noisy estimated pose</option><option value="estimated-buffered">Estimated + clearance margin</option><option value="estimated-conservative">Estimated + margin + covariance floor</option><option value="estimated-guarded">Estimated + guarded return</option><option value="estimated-fine-guarded">Guarded + 12.5 cm grid</option><option value="estimated-fine-replan">Fine grid + alternate frontiers</option><option value="estimated-fine-loop">Fine grid + retrospective loop closure</option><option value="estimated-fine-multiloop">Fine grid + multiple reciprocal loop constraints</option></select></label>
   <label><input type="checkbox" checked={mission.world.furnished} onChange={e=>restart(summary.floor,mission.scenario,e.target.checked)}/> Furnished laboratory (synthetic solid fixtures)</label>
   <button type="button" style={button} disabled={mission.terminal} onClick={()=>setPlaying(v=>!v)}>{playing?"Pause indoor":"Run indoor"}</button>
   <button type="button" style={button} disabled={playing||mission.terminal} onClick={()=>{mission.step();setRevision(mission.steps+mission.refinementTicks);}}>Scan / advance</button>
   <button type="button" style={button} onClick={()=>restart(summary.floor)}>Reset floor</button>
   <button type="button" style={button} onClick={exportEvidence}>Export indoor evidence + maps</button>
  </div>
  <CampusIndoorScene mission={mission} revision={revision}/>
  {mission.refinedMap&&<label><input type="checkbox" checked={showRefined} onChange={e=>setShowRefined(e.target.checked)}/> Show reconstructed map (gold corrected scan trajectory)</label>}
  <canvas ref={mapRef} width={600} height={450} aria-label="Synthetic floor walls and measured occupancy" style={{width:"100%",maxWidth:720,height:"auto",background:"#101e28"}}/>
  <p role="status" style={{margin:0}}><strong>{summary.stage.toUpperCase()}</strong> · {summary.reason}</p>
  <div style={{display:"flex",flexWrap:"wrap",gap:14}}><span>Map resolution: <strong>{summary.mapResolutionM*100} cm</strong></span><span>Scans: <strong>{summary.scans}</strong></span><span>Travel: <strong>{summary.distanceM.toFixed(1)} m</strong></span><span>Frontiers: <strong>{summary.goals}</strong></span><span>Reachable observed: <strong>{(coverage.observedFraction*100).toFixed(1)}%</strong></span><span>Contacts: <strong>{summary.contacts}</strong></span><span>Free-label precision: <strong>{coverage.freePrecision===null?"—":(coverage.freePrecision*100).toFixed(1)+"%"}</strong></span></div>
  {summary.localization&&<p style={{margin:0}}>Pose RMSE (truth evaluation): {summary.localization.rmseM?.toFixed(3)??"—"} m · Modeled uncertainty: {summary.localization.uncertaintyM.toFixed(3)} m · Accepted scan matches: {summary.localization.scanAccepted} · Mean NEES: {summary.localization.meanNees?.toFixed(2)??"—"} · Purple: estimated track.</p>}
  {mission.guarded&&<p style={{margin:0}}>Exploration / return radius: {summary.explorationRadius.toFixed(2)} / {summary.planningRadius.toFixed(2)} m · Stationary retries: {summary.returnRescans} · Guarded early returns: {summary.guardedEarlyReturns} · Segment rejects: {summary.guardedPathRejects} · Alternate replans: {summary.alternateFrontierReplans} · Exploration stop: {summary.explorationStopReason??"—"}</p>}
  {summary.refinementStatus!=="disabled"&&<p style={{margin:0}}>Loop closure: {summary.refinementStatus} · Archived scans: {summary.archivedScans} · Replayed: {summary.refinementProcessed}/{summary.refinementTotal}{refinedCoverage&&<> · Reconstructed coverage: {(refinedCoverage.observedFraction*100).toFixed(2)}% · Original coverage: {(coverage.observedFraction*100).toFixed(2)}%</>}</p>}
  {summary.multiLoopDiagnostics&&<p style={{margin:0}}>Multi-loop candidates: {summary.multiLoopDiagnostics.candidates} · constraints: {summary.multiLoopDiagnostics.constraints} · graph gate: {summary.multiLoopDiagnostics.accepted?"accepted":"not accepted"}</p>}
  {summary.lastReturnFailure&&<p style={{margin:0}}>Last failed return · {summary.lastReturnFailure.reason} · start unknown / occupied: {summary.lastReturnFailure.start?.unknown??"—"} / {summary.lastReturnFailure.start?.occupied??"—"} · home unknown / occupied: {summary.lastReturnFailure.home?.unknown??"—"} / {summary.lastReturnFailure.home?.occupied??"—"}</p>}
  <details><summary>Connected entry, two floors and humanoid references</summary><CampusIndoorConnectedLab/></details>
  <details><summary>Continuous synthetic exterior-to-interior entry</summary><CampusIndoorPortalLab/></details>
  <details><summary>Multi-floor mission with abstract lift</summary><CampusIndoorMultifloorLab/></details>
  <p style={{margin:0,color:"#b9ced8"}}>Dashed: synthetic plant walls (display only). Green: measured free. Cream: occupied. Dark: unknown. Blue: planned path. The planner uses no floor-plan occupancy prior.</p>
 </section>;
}
