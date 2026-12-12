"use client";
import { useState } from "react";
import { forecastExample, SCENARIOS, FORECAST_DT, type Scenario } from "@/lib/trajectoryDemo";
import styles from "./TrajectoryLab.module.css";
import {comparePredictionDecisions} from "@/lib/predictionDecision";
import {PredictionStudy} from "./PredictionStudy";
import {metricPlot} from "@/lib/metricPlot";

const labels: Record<Scenario, string> = { straight: "Straight motion", turn: "Turning", brake: "Braking" };
export function TrajectoryLab() {
  const [scenario, setScenario] = useState<Scenario>("turn");
  const [horizon, setHorizon] = useState(3);
  const [noise, setNoise] = useState(0.25);
  const [showTruth, setShowTruth] = useState(true);
  const result = forecastExample(scenario, horizon, noise);
  const decisions=comparePredictionDecisions(result.history,result.times,result.truth,FORECAST_DT,noise);
  const plot=metricPlot(result.history,result.prediction,result.truth,result.sigma);
  const {x,y}=plot;
  const points = (p: readonly { x: number; y: number }[]) => p.map(v => x(v.x) + "," + y(v.y)).join(" ");
  function exportCsv() {
    const rows = result.times.map((t, i) => [t, result.prediction[i].x, result.prediction[i].y, result.truth[i].x, result.truth[i].y, result.sigma[i]].join(","));
    const csv = ["time_s,pred_x_m,pred_y_m,synthetic_truth_x_m,assumed_sigma_m", ...rows].join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    const anchor = document.createElement("a");
    anchor.href = url; anchor.download = "synthetic-trajectory-" + scenario + ".csv"; anchor.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  function exportDecisions(){const csv=["policy,decision,predicted_margin_m,executed_reference_clearance_m,reference_conflict,executed_conflict,ade_m,fde_m",...decisions.rows.map(r=>[r.policy,r.decision,r.minimumMargin,r.executedClearance,r.referenceConflict,r.executedConflict,r.ade,r.fde].join(","))].join("\n");const url=URL.createObjectURL(new Blob([csv],{type:"text/csv"}));const a=document.createElement("a");a.href=url;a.download="synthetic-prediction-decisions-"+scenario+".csv";a.click();window.setTimeout(()=>URL.revokeObjectURL(url),1000);}
  return <div className={styles.lab}>
    <div className={styles.top}><span>INTERACTIVE / COMPUTATIONAL DEMONSTRATION</span><span>01 — MOTION FORECASTING</span></div>
    <p className={styles.note}>A constant-velocity baseline compared with generated straight, turning or braking motion. Change the scenario to examine the failure of a constant-velocity assumption. No thesis data, trained model or real-world performance claims.</p>
    <div className={styles.layout}>
      <div className={styles.controls}>
        <label>Motion scenario<select value={scenario} onChange={e => setScenario(e.target.value as Scenario)}>{SCENARIOS.map(s => <option key={s} value={s}>{labels[s]}</option>)}</select></label>
        <label>Forecast horizon: <strong>{horizon.toFixed(2)} s</strong><input type="range" min="1" max="4" step="0.25" value={horizon} onChange={e => setHorizon(Number(e.target.value))}/></label>
        <label>Assumed velocity uncertainty: <strong>{noise.toFixed(2)} m/s</strong><input type="range" min="0" max="0.6" step="0.05" value={noise} onChange={e => setNoise(Number(e.target.value))}/></label>
        <label className={styles.check}><input type="checkbox" checked={showTruth} onChange={e => setShowTruth(e.target.checked)}/> Show synthetic reference</label>
        <button type="button" className="pg-guide-button" onClick={exportCsv}>Export CSV ↗</button>
      </div>
      <figure className={styles.figure}>
        <svg viewBox="0 0 470 320" role="img" aria-label="Observed trajectory, constant velocity forecast, assumed uncertainty and optional synthetic reference in metres">
          <rect x="1" y="1" width="468" height="318" rx="8" fill="var(--pg-diagram-bg)" stroke="var(--world-border)"/>
          {plot.xTicks.map(v => <g key={v}><path d={`M${x(v)} ${plot.top}V${plot.bottom}`} stroke="var(--world-border)" strokeWidth=".7"/><text x={x(v)} y="300" fontSize="10" textAnchor="middle" fill="currentColor">{v}</text></g>)}
          {plot.yTicks.map(v => <g key={v}><path d={`M${plot.left} ${y(v)}H${plot.right}`} stroke="var(--world-border)" strokeWidth=".7"/><text x="40" y={y(v)+3} fontSize="10" textAnchor="end" fill="currentColor">{v}</text></g>)}
          <path d={`M${plot.left} ${y(0)}H${plot.right} M${x(0)} ${plot.top}V${plot.bottom}`} stroke="currentColor" opacity=".35"/>
          {result.prediction.map((p,i) => <circle key={i} cx={x(p.x)} cy={y(p.y)} r={result.sigma[i]*plot.scale} fill="var(--pg-prediction)" opacity=".10"/>)}
          <polyline points={points(result.history)} stroke="var(--teal)" fill="none" strokeWidth="3" strokeLinecap="round"/>
          {result.history.map((p,i) => <circle key={i} cx={x(p.x)} cy={y(p.y)} r="3" fill="var(--teal)"/>)}
          <polyline points={points([result.origin,...result.prediction])} stroke="var(--pg-prediction)" fill="none" strokeWidth="3" strokeDasharray="7 5"/>
          {showTruth && <polyline points={points([result.origin,...result.truth])} stroke="currentColor" fill="none" strokeWidth="2.5" strokeDasharray="2 4"/>}
          <circle cx={x(0)} cy={y(0)} r="5" fill="var(--paper)" stroke="currentColor" strokeWidth="2"/>
          <text x="48" y="20" fontSize="11" fill="currentColor">y (m)</text><text x="450" y="313" fontSize="11" textAnchor="end" fill="currentColor">x (m)</text><text x="450" y="20" fontSize="10" textAnchor="end" fill="currentColor">Equal metric axes</text>
        </svg>
        <figcaption className={styles.legend}><span>● Observations</span><span>– – CV forecast</span><span>··· Synthetic reference</span><span>Shaded: assumed 1σ</span></figcaption>
      </figure>
    </div>
    <dl className={styles.metrics} aria-live="polite">
      <div><dt>Average displacement error</dt><dd>{result.ade.toFixed(3)} <small>m</small></dd></div>
      <div><dt>Final displacement error</dt><dd>{result.fde.toFixed(3)} <small>m</small></dd></div>
      <div><dt>Final assumed σ</dt><dd>{result.sigma.at(-1)?.toFixed(2)} <small>m</small></dd></div>
    </dl>
    <section aria-labelledby="prediction-decision-title"><h4 id="prediction-decision-title">Prediction-informed crossing decision</h4><p className={styles.note}>Three policies use the same observed positions. A synthetic robot follows a crossing line or holds its initial position if predicted clearance is insufficient. The uncertainty-aware variant inflates a 0.6 m combined exclusion radius by 2σ; this is a heuristic, not a calibrated collision probability or real-world safety guarantee. Reference clearance is evaluated after the decision at 0.25 s samples; conflicts between samples are not excluded.</p><div className="pg-experiment-scroll" role="region" aria-label="Prediction decision comparison" tabIndex={0}><table className="pg-experiment-table"><thead><tr>{["Policy","Decision","Margin (m)","Executed clearance (m)","Sampled conflict","ADE (m)"].map(h=><th key={h} scope="col">{h}</th>)}</tr></thead><tbody>{decisions.rows.map(r=><tr key={r.policy}><th scope="row">{r.policy}</th><td>{r.decision}</td><td>{r.minimumMargin.toFixed(3)}</td><td>{r.executedClearance.toFixed(3)}</td><td>{r.executedConflict?"Yes":"No"}</td><td>{r.ade.toFixed(3)}</td></tr>)}</tbody></table></div><button type="button" className="pg-guide-button" onClick={exportDecisions}>Export decision comparison CSV</button></section>
    <PredictionStudy />
    <p className={styles.note}>Sample interval: 0.25 s. ADE and FDE compare the baseline against the generated reference. Uncertainty is an assumed isotropic velocity standard deviation propagated linearly in time; changing it does not change the point forecast or its errors. Not a calibrated confidence region.</p>
  </div>;
}
