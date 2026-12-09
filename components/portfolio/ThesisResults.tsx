import {controlledResults,controlledProtocol,matchedResults,riskResults,exploratoryAblations,vruClasses} from "@/data/thesisResults";
const fmt=(n:number)=>n.toFixed(4);
export function ThesisResults(){
 return <section className="clean-section pg-thesis-results" id="results" aria-labelledby="thesis-results-heading">
  <p className="clean-label">Selected experimental evidence · 2026</p>
  <h2 id="thesis-results-heading" className="font-serif text-3xl font-semibold">What the experiments found</h2>
  <p>IMPTC · {controlledProtocol.hz} Hz · {controlledProtocol.observed} observed / {controlledProtocol.predicted} predicted points · scene-disjoint split · seed {controlledProtocol.seed}. These are recorded experiment results, not a live benchmark or a claim of real-world driving safety.</p>
  <div className="pg-result-grid">{vruClasses.map(vru=>{
    const rows=controlledResults.filter(r=>r.vru===vru);
    const bestADE=Math.min(...rows.map(r=>r.ade)),bestFDE=Math.min(...rows.map(r=>r.fde));
    const maxFDE=Math.max(...rows.map(r=>r.fde));
    return <article className="pg-result-card" key={vru}><h3>{vru[0].toUpperCase()+vru.slice(1)}</h3><div className="pg-result-bars" aria-hidden="true">{rows.map(r=><div key={r.model}><span>{r.model}</span><div className="pg-result-track"><i style={{width:100*r.fde/maxFDE+"%"}}/></div><span>{fmt(r.fde)}</span></div>)}</div>
    <p className="pg-result-caption">FDE in metres · lower is better · scale local to this category.</p>
    <table><caption className="sr-only">{vru} displacement errors in metres</caption><thead><tr><th scope="col">Model</th><th scope="col">ADE (m)</th><th scope="col">FDE (m)</th></tr></thead><tbody>{rows.map(r=><tr key={r.model}><th scope="row">{r.model}</th><td className={r.ade===bestADE?"pg-best-result":undefined}>{fmt(r.ade)}</td><td className={r.fde===bestFDE?"pg-best-result":undefined}>{fmt(r.fde)}</td></tr>)}</tbody></table></article>;
  })}</div>
  <p><strong>Interpretation:</strong> no architecture wins every VRU category. Project MambaV2 (a custom Mamba-inspired encoder, not official Mamba-2) leads the pedestrian and cyclist comparisons, Grid-GCN leads scooters, and MDN leads motorcycles in this specific protocol. The evaluated Transformer lacks explicit positional encoding. Class imbalance and a single seed limit generalization.</p>
  <h3 className="font-semibold mt-8">Probabilistic model loss</h3><p>Recorded MDN test NLL, same controlled protocol. NLL is not directly comparable with deterministic MSE, and can be negative for continuous densities.</p>
  <div className="pg-result-table-wrap"><table><caption className="sr-only">MDN negative log likelihood by road-user class</caption><thead><tr><th scope="col">VRU</th><th scope="col">Test NLL</th></tr></thead><tbody>{controlledResults.filter(r=>r.nll!==null).map(r=><tr key={r.vru}><th scope="row">{r.vru}</th><td>{r.nll?.toFixed(6)}</td></tr>)}</tbody></table></div>
  <h3 className="font-semibold mt-8">Matched pedestrian analysis</h3><p>Separate subset of 62 temporally aligned prediction windows. MDN Mean and MAP are two decoding strategies, not independent trained models.</p>
  <div className="pg-result-table-wrap"><table><caption className="sr-only">Matched pedestrian displacement and minimum-distance errors</caption><thead><tr><th scope="col">Strategy</th><th scope="col">ADE (m)</th><th scope="col">FDE (m)</th><th scope="col">Min-distance MAE (m)</th></tr></thead><tbody>{matchedResults.map(r=><tr key={r.model}><th scope="row">{r.model}</th><td>{fmt(r.ade)}</td><td>{fmt(r.fde)}</td><td>{fmt(r.minDistanceMae)}</td></tr>)}</tbody></table></div>
  <p>GRU–MDN ADE/FDE differences were not statistically significant in this matched sample. The small mean-versus-MAP FDE difference was significant in the paired analysis (0.0080 m, 95% CI 0.0031–0.0126 m, permutation p≈0.00176).</p>
  <dl className="pg-risk-grid"><div><dt>Brier score</dt><dd>{fmt(riskResults.brier)}</dd></div><div><dt>Expected calibration error</dt><dd>{fmt(riskResults.ece)}</dd></div><div><dt>Risk–distance Pearson r</dt><dd>{fmt(riskResults.correlation)}</dd></div></dl>
  <p className="pg-result-caption">MDN distribution sampling: {riskResults.windows} valid anchor-visible windows, {riskResults.sampledFutures} sampled futures, proximity threshold {riskResults.thresholdM.toFixed(1)} m. These are exploratory proximity-risk diagnostics, not collision guarantees or population-level calibration.</p>
  <h3 className="font-semibold mt-8">Context ablation · historical protocol audit</h3><p>The recorded pedestrian ablations use different window strides. They cannot establish a controlled ranking. The table documents the mismatch rather than presenting it as a causal result.</p>
  <div className="pg-result-table-wrap"><table><caption className="sr-only">Historical context ablation values, noncomparable protocols</caption><thead><tr><th scope="col">Variant</th><th scope="col">Stride (s)</th><th scope="col">ADE (m)</th><th scope="col">FDE (m)</th></tr></thead><tbody>{exploratoryAblations.map(r=><tr key={r.variant}><th scope="row">{r.variant}</th><td>{r.stride.toFixed(1)}</td><td>{fmt(r.ade)}</td><td>{fmt(r.fde)}</td></tr>)}</tbody></table></div>
  <p className="pg-result-caption">A unified stride and matched evaluation are needed before attributing accuracy changes to context removal. No universal model superiority, physical deployment or peer-reviewed publication is claimed.</p>
 </section>;
}
