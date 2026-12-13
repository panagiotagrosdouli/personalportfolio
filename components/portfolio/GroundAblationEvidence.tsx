import evidence from "@/docs/evidence/ground/ablation-a5f81eb-summary.json";
import {summarizeGroundAblations} from "@/lib/groundAblationSummary";

const summaries=summarizeGroundAblations(evidence.rows);
const protectedRows=evidence.rows.filter(r=>r.policy!=="unprotected");
const verified=protectedRows.filter(r=>r.truthReturnVerified).length;
const labels:Record<string,string>={
 "uncertainty-cv":"Uncertainty CV",
 "unprotected":"Unprotected (offline)",
 "experimental-first-return-turn-range-long":"Extended return",
 "experimental-first-return-turn-range-reobserve":"Passive reobservation",
 "experimental-first-return-turn-range-route":"Route-relative recovery",
 "experimental-first-return-turn-range-static":"Predictive static clearance",
 "experimental-first-return-turn-range-active-scan":"Adaptive LiDAR"
};
const selected=["uncertainty-cv","experimental-first-return-turn-range-long","experimental-first-return-turn-range-static","experimental-first-return-turn-range-active-scan","unprotected"];
function label(policy:string){return labels[policy]??policy.replace(/^experimental-/,"").replaceAll("-"," ");}
export function GroundAblationEvidence(){
 return <section className="clean-section" aria-labelledby="ground-ablation-heading" data-ground-ablation-commit={evidence.testedCommit}>
  <p className="clean-label">COMPLETED SIMULATION STUDY / NEGATIVE RESULTS</p>
  <h2 id="ground-ablation-heading" className="font-serif text-3xl font-semibold">Motion is not mission completion.</h2>
  <p className="pg-reading-copy">A controlled ground-only ablation of the campus navigation experiment: how do predicted pedestrian motion and map-based constraints affect exploration and return? This is separate from the diploma thesis and is not a hardware validation.</p>
  <dl className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4" aria-label="Ground study design and outcome">
   {[[evidence.rows.length,"simulation trials"],[summaries.length,"compared policies"],[12,"matched conditions per policy"],[`${verified}/${protectedRows.length}`,"verified protected or experimental returns"]].map(([value,label])=><div key={label} className="border-t border-[var(--world-border)] pt-3"><dt className="text-sm text-[var(--clean-muted)]">{label}</dt><dd className="mt-2 text-2xl font-semibold tabular-nums">{value}</dd></div>)}
  </dl>
  <div className="mt-7 max-w-3xl">
   <h3 className="text-base font-semibold">Selected comparisons · mean true travel</h3>
   {selected.map(policy=>{const r=summaries.find(s=>s.policy===policy)!;return <div key={policy} className="mt-3">
    <div className="flex flex-wrap justify-between gap-2 text-sm"><span>{label(policy)}</span><strong className="tabular-nums">{r.meanTravelM.toFixed(2)} m</strong></div>
    <div aria-hidden="true" className="mt-1 h-2 overflow-hidden rounded-sm bg-[var(--world-border)]"><div className="h-full bg-[var(--teal)]" style={{width:`${r.meanTravelM/Math.max(...summaries.map(s=>s.meanTravelM))*100}%`}}/></div>
   </div>;})}
   <p className="mt-4 text-sm leading-7 text-[var(--clean-muted)]">Adaptive sensing increased travel compared with static clearance, but neither completed a verified return. The unprotected offline comparator returned twice with 233 pedestrian conflict ticks and 268 plant blocked ticks. It is not a deployment candidate. Tick counts are not counts of independent collisions.</p>
  </div>
  <details className="pg-science-details mt-6">
   <summary>All {summaries.length} policies, outcome metrics and study provenance</summary>
   <div className="mt-4 max-w-full overflow-x-auto" role="region" aria-label="Full ground study comparison; scroll horizontally if needed" tabIndex={0}>
    <table className="w-full border-collapse text-left text-sm">
     <caption className="mb-3 text-left text-[var(--clean-muted)]">Each row summarizes the same 12 combinations of scenario, controller batch and prior condition.</caption>
     <thead><tr>{["Policy","Verified returns","Frontiers","Travel (m)","Home error (m)","Conflict ticks","Blocked ticks"].map(h=><th key={h} scope="col" className="border-b border-[var(--world-border)] p-2 align-bottom">{h}</th>)}</tr></thead>
     <tbody>{summaries.map(r=><tr key={r.policy}><th scope="row" className="border-b border-[var(--world-border)] p-2 font-medium">{label(r.policy)}</th>{[`${r.verified}/${r.n}`,r.frontiers,r.meanTravelM.toFixed(3),r.meanHomeErrorM.toFixed(3),r.conflictTicks,r.blockedTicks].map((v,i)=><td key={i} className="border-b border-[var(--world-border)] p-2 tabular-nums">{v}</td>)}</tr>)}</tbody>
    </table>
   </div>
   <p className="pg-engineering-scope">Three simulated scenarios × two batch sizes × two prior conditions. The captured aerial raster is one fixed replay, not an independent population. Ground truth was used for offline evaluation, not control. No statistical independence, calibrated physical safety or completed cooperative mission is claimed.</p>
  </details>
  <p className="mt-4 text-sm leading-7 text-[var(--clean-muted)]">Frozen revision <code>{evidence.testedCommit.slice(0,7)}</code> · <a className="clean-link" href={`https://github.com/panagiotagrosdouli/personalportfolio/actions/runs/${evidence.sourceRun}`}>Exact source run ↗</a> · <a className="clean-link" href="https://github.com/panagiotagrosdouli/personalportfolio/blob/1cc16ebca9e0c4ecb4497828547cc44afd531cfe/docs/evidence/ground/ablation-a5f81eb-summary.json">Trial-level dataset ↗</a></p>
 </section>;
}
