"use client";
import {useState} from "react";
import type {CalibrationStudy,CalibrationModel} from "@/lib/forecastCalibration";
const labels:Record<CalibrationModel,string>={"nominal-cv":"Constant velocity","recent-guarded":"Recent-window CV","acceleration":"Constant acceleration"};
const pct=(v:number|null)=>v===null?"—":(100*v).toFixed(1)+"%";
const metres=(v:number|null)=>v===null?"—":v.toFixed(2)+" m";
export function ForecastCalibrationLab({study}:{study:CalibrationStudy}){
 const [model,setModel]=useState<CalibrationModel>("nominal-cv"),[speed,setSpeed]=useState(1),[horizon,setHorizon]=useState(1);
 const rows=study.rows.filter(r=>r.model===model&&r.speed===speed&&r.horizon===horizon);
 const common=study.commonForecastErrors.filter(r=>r.speed===speed&&r.horizon===horizon);
 const download=()=>{const url=URL.createObjectURL(new Blob([JSON.stringify(study,null,2)],{type:"application/json"})),a=document.createElement("a");a.href=url;a.download="forecast-calibration.json";a.click();window.setTimeout(()=>URL.revokeObjectURL(url),1000);};
 return <section className="pg-calibration-lab" aria-labelledby="calibration-results">
  <p className="clean-label">REPRODUCIBLE EXPERIMENT / 01</p><h2 id="calibration-results">Coverage versus clearance</h2>
  <div className="pg-calibration-controls">
   <label>Forecast model<select value={model} onChange={e=>setModel(e.target.value as CalibrationModel)}>{Object.entries(labels).map(([v,label])=><option key={v} value={v}>{label}</option>)}</select></label>
   <label>Pedestrian speed<select value={speed} onChange={e=>setSpeed(Number(e.target.value))}><option value={1}>Nominal</option><option value={1.3}>+30% speed</option><option value={1.6}>+60% speed</option></select></label>
   <label>Prediction horizon<select value={horizon} onChange={e=>setHorizon(Number(e.target.value))}>{[.25,.5,1,1.5,2].map(h=><option key={h} value={h}>{h} s</option>)}</select></label>
  </div>
  <div className="pg-calibration-bars" aria-label="Empirical simultaneous coverage" aria-live="polite">
   {rows.map(r=><div key={String(r.calibrated)}><div className="pg-calibration-bar-label"><span>{r.calibrated?"Calibrated":"Original radii"}</span><strong>{pct(r.coverage)}</strong></div><div className="pg-calibration-bar"><span style={{width:pct(r.coverage??0)}}/><i aria-hidden="true"/></div><small>95% Wilson interval: {r.coverage95?r.coverage95.map(pct).join(" – "):"unavailable"}</small></div>)}
   <p className="pg-engineering-scope">Dashed line: 90% target. Coverage is simultaneous across sampled times, not a physical guarantee.</p>
  </div>
  <div className="pg-calibration-table" tabIndex={0} role="region" aria-label="Comparison results"><table><thead><tr><th scope="col">Metric</th>{rows.map(r=><th key={String(r.calibrated)} scope="col">{r.calibrated?"Calibrated":"Original"}</th>)}</tr></thead><tbody>
   {[
    ["Usable test trials",...rows.map(r=>r.usable+" / "+r.total)],
    ["Usable calibration trials",...rows.map(r=>r.calibrationUsable)],
    ["Radius multiplier",...rows.map(r=>r.multiplier?.toFixed(2)??"—")],
    ["Available and covered / all trials",...rows.map(r=>pct(r.availableAndCoveredFraction))],
    ["ADE (future samples)",...rows.map(r=>metres(r.meanAdeM))],
    ["FDE (final future sample)",...rows.map(r=>metres(r.meanFinalErrorM))],
    ["Mean final radius",...rows.map(r=>metres(r.meanFinalRadiusM))],
    ["Modeled stationary clearance accepted",...rows.map(r=>r.certified)],
    ["Accepted despite truth clearance violation",...rows.map(r=>r.falseCertificate)],
    ["Rejected despite clear truth path",...rows.map(r=>r.unnecessaryHold)],
   ].map(([label,...values])=><tr key={label}><th scope="row">{label}</th>{values.map((v,i)=><td key={i}>{v}</td>)}</tr>)}
  </tbody></table></div>
  <h3 className="mt-6 font-serif text-2xl">Matched forecast accuracy</h3>
  <p className="pg-reading-copy">All three models are compared on the same trials with usable forecasts. ADE averages errors at future samples only; FDE uses the last sample. Radius calibration does not alter forecast centres.</p>
  <div className="pg-calibration-table" tabIndex={0} role="region" aria-label="Common-subset forecast accuracy"><table><thead><tr><th scope="col">Model</th><th scope="col">Common trials</th><th scope="col">ADE</th><th scope="col">FDE</th></tr></thead><tbody>{common.map(r=><tr key={r.model}><th scope="row">{labels[r.model]}</th><td>{r.commonUsable} / {r.total}</td><td>{metres(r.meanAdeM)}</td><td>{metres(r.meanFdeM)}</td></tr>)}</tbody></table></div>
  <p className="pg-engineering-scope">This matched subset is conditional on forecast availability; it is not the whole test population. The available-and-covered fraction uses all test trials as its denominator and is not conformal coverage.</p>
  <p className="pg-reading-copy">A wider prediction region can improve coverage and simultaneously make a clearance test more conservative. Changing the actor speed tests distribution shift without refitting the calibration quantile.</p>
  <button type="button" className="clean-primary" onClick={download}>Download all experiment results (JSON)</button>
 </section>;
}
