"use client";
import { useEffect, useMemo, useState } from "react";

type Scope = "REAL RECORDED DATA" | "SIMULATOR-GENERATED DATA" | "ALGORITHM ESTIMATE" | "GROUND TRUTH" | "ILLUSTRATIVE VISUALIZATION";
type Stats = { rmse: number; mean: number; median: number; max: number; n: number };
type Method = {
  id: string; name: string; role: string; scope_label: Scope;
  producer: { kind: string; description: string; run_by_this_repository: boolean };
  input: { path: string; sha256: string };
  evaluation: {
    n_associated: number; alignment: { mode: string; scale: number };
    ate_translation_m: Stats; ate_translation_rmse_ci95_m: { low: number; high: number; scope: string };
    ate_rotation_deg: Stats; drift_percent: { value: number | null; definition: string; segment_lengths_m: number[] };
    failure_intervals: { tracking_gaps: unknown[] | null; gap_detection: string; error_exceedance: unknown[]; error_threshold_m: number };
    not_measured: Record<string, string>;
  };
};
type Report = {
  experiment_id: string; created_utc: string; seed: number;
  git: { commit: string; dirty: boolean };
  software: Record<string, string>;
  dataset: { id: string; name: string; sequence: string; source: string; license: string; license_verified: boolean; raw_data_available: boolean; attribution: string; sensor_kind: string; ground_truth: { kind: string; coverage: string } };
  methods: Method[];
  comparison: { statement?: string; table: { id: string }[] } & Record<string, unknown>;
  failure_state: { state: string; reason: string };
  limitations: string[];
  outputs: { path: string; kind: string; published_to_web: boolean; withheld_reason?: string }[];
};
type Series = { t: number[]; p_aligned: number[][]; ate_translation_m: number[] };
type Trajectories = { reference: { t: number[]; p: number[][] }; series: Record<string, Series>; dataset_attribution: string };

const EXPERIMENTS = [
  { dir: "tum-rgbd-fr2-desk", label: "TUM RGB-D fr2/desk" },
  { dir: "kitti-00-orb-vs-sptam", label: "KITTI odometry 00" },
] as const;
const BASE = process.env.NEXT_PUBLIC_PORTFOLIO_BASE_PATH ?? "";
const COLORS = ["#1f6feb", "#c2410c", "#15803d", "#7c3aed"];
const fmt = (x: number | null | undefined, d = 4) => (x == null || Number.isNaN(x) ? "n/a" : x.toFixed(d));

function Chip({ label }: { label: Scope }) {
  return <span className="inline-block rounded border border-current px-2 py-0.5 text-[11px] font-semibold tracking-wide" data-scope-label={label}>{label}</span>;
}

export function ResearchExperiment() {
  const [dir, setDir] = useState<string>(EXPERIMENTS[0].dir);
  const [report, setReport] = useState<Report | null>(null);
  const [traj, setTraj] = useState<Trajectories | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [visible, setVisible] = useState<Record<string, boolean>>({});
  const [frac, setFrac] = useState(1);

  useEffect(() => {
    const ac = new AbortController();
    const get = async (f: string) => {
      const r = await fetch(`${BASE}/research/${dir}/${f}`, { signal: ac.signal });
      if (!r.ok) throw new Error(`${f}: HTTP ${r.status}`);
      return r.json();
    };
    get("report.json")
      .then(async (r: Report) => {
        const published = r.outputs.some(o => o.path === "trajectories.json" && o.published_to_web);
        const t: Trajectories | null = published ? await get("trajectories.json") : null;
        setReport(r); setTraj(t);
        setVisible(Object.fromEntries(r.methods.map(m => [m.id, true])));
      })
      .catch(e => { if (!ac.signal.aborted) setError(String(e.message ?? e)); });
    return () => ac.abort();
  }, [dir]);

  const ids = useMemo(() => report?.methods.map(m => m.id) ?? [], [report]);
  const view = useMemo(() => {
    if (!traj) return null;
    const pts = [...traj.reference.p, ...ids.flatMap(i => traj.series[i]?.p_aligned ?? [])];
    const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
    const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
    const span = Math.max(x1 - x0, y1 - y0) || 1;
    return { x0, y0, span, w: x1 - x0, h: y1 - y0 };
  }, [traj, ids]);

  const tMax = traj ? traj.reference.t[traj.reference.t.length - 1] : 0;
  const tNow = tMax * frac;
  const upto = (t: number[]) => { let n = 0; while (n < t.length && t[n] <= tNow) n++; return Math.max(n, 1); };
  const path = (p: number[][], n: number) => {
    if (!view) return "";
    const S = 380 / view.span;
    return p.slice(0, n).map((q, i) => `${i ? "L" : "M"}${(10 + (q[0] - view.x0) * S).toFixed(1)},${(390 - (q[1] - view.y0) * S).toFixed(1)}`).join("");
  };

  if (error) return <p role="alert">Could not load experiment data ({error}).</p>;
  if (!report) return <p role="status">Loading experiment…</p>;
  const d = report.dataset;
  const csvHref = `${BASE}/research/${dir}/metrics.csv`, jsonHref = `${BASE}/research/${dir}/report.json`, mdHref = `${BASE}/research/${dir}/report.md`;
  const errMax = traj ? Math.max(...ids.flatMap(i => traj.series[i]?.ate_translation_m ?? [0])) || 1 : 1;

  return <div className="mt-2" data-experiment-id={report.experiment_id}>
    <div role="tablist" aria-label="Experiment" className="flex flex-wrap gap-2">
      {EXPERIMENTS.map(e => <button key={e.dir} role="tab" aria-selected={dir === e.dir} className={dir === e.dir ? "clean-primary" : "clean-link"} onClick={() => { if (e.dir === dir) return; setReport(null); setTraj(null); setError(null); setFrac(1); setDir(e.dir); }}>{e.label}</button>)}
    </div>

    <p className="mt-4 text-sm leading-7"><Chip label="REAL RECORDED DATA" /> recording · <Chip label="GROUND TRUTH" /> reference · <Chip label="ALGORITHM ESTIMATE" /> estimates · <Chip label="ILLUSTRATIVE VISUALIZATION" /> plots</p>

    {traj && view ? <div className="mt-6 grid gap-6 md:grid-cols-2">
      <figure>
        <svg viewBox="0 0 400 400" role="img" aria-label="Top-down trajectories, estimated versus ground truth, after alignment" className="w-full rounded border border-[var(--clean-muted)]">
          <path d={path(traj.reference.p, upto(traj.reference.t))} fill="none" stroke="#111" strokeWidth="2" opacity="0.8" />
          {ids.map((id, k) => visible[id] && traj.series[id] && <path key={id} d={path(traj.series[id].p_aligned, upto(traj.series[id].t))} fill="none" stroke={COLORS[k % COLORS.length]} strokeWidth="1.5" strokeDasharray={k ? "5 3" : undefined} />)}
        </svg>
        <figcaption className="mt-1 text-xs text-[var(--clean-muted)]"><Chip label="ILLUSTRATIVE VISUALIZATION" /> Top view (x–y), estimates aligned to the reference as stated per method. Black = ground truth.</figcaption>
      </figure>
      <figure>
        <svg viewBox="0 0 400 412" role="img" aria-label="Absolute translation error over time" className="w-full rounded border border-[var(--clean-muted)]">
          {ids.map((id, k) => { const s = traj.series[id]; if (!visible[id] || !s) return null; const n = upto(s.t);
            return <path key={id} fill="none" stroke={COLORS[k % COLORS.length]} strokeWidth="1.5" d={s.t.slice(0, n).map((t, i) => `${i ? "L" : "M"}${(10 + (t / tMax) * 380).toFixed(1)},${(390 - (s.ate_translation_m[i] / errMax) * 370).toFixed(1)}`).join("")} />; })}
          <line x1="10" y1="390" x2="390" y2="390" stroke="#888" />
          <text x="12" y="16" fontSize="11" fill="#666">{errMax.toFixed(3)} m</text>
          <text x="388" y="404" fontSize="11" fill="#666" textAnchor="end">{tMax.toFixed(0)} s</text>
        </svg>
        <figcaption className="mt-1 text-xs text-[var(--clean-muted)]"><Chip label="ALGORITHM ESTIMATE" /> Absolute translation error vs time (series downsampled to {traj.reference.t.length} points for display; metrics below use all associated poses).</figcaption>
      </figure>
      <div className="md:col-span-2">
        <label className="block text-sm">Playback position: {tNow.toFixed(1)} s of {tMax.toFixed(1)} s
          <input type="range" min={0} max={1} step={0.002} value={frac} onChange={e => setFrac(Number(e.target.value))} className="mt-1 block w-full" aria-label="Playback position" />
        </label>
      </div>
    </div> : <p className="mt-6 rounded border border-[var(--clean-muted)] p-4 text-sm" role="note">Trajectory plots are intentionally not published for this experiment: {report.outputs.find(o => !o.published_to_web)?.withheld_reason ?? "licence does not allow redistribution"}. Metrics, provenance and limitations below are published. Reproduce locally with the commands in the repository.</p>}

    <div className="mt-6 flex flex-wrap gap-4 text-sm" aria-label="Method visibility">
      {traj && <span><span>■</span> ground truth (always shown)</span>}
      {report.methods.map((m, k) => <label key={m.id}><input type="checkbox" checked={visible[m.id] ?? true} disabled={!traj} onChange={e => setVisible(v => ({ ...v, [m.id]: e.target.checked }))} /> <span style={{ color: COLORS[k % COLORS.length] }}>■</span> {m.role}: {m.name}</label>)}
    </div>

    <div className="mt-6 overflow-x-auto">
      <table className="w-full border-separate border-spacing-x-3 text-left text-sm" aria-label="Metrics by method">
        <thead><tr><th>Method</th><th>Scope</th><th>Alignment</th><th>n</th><th>ATE RMSE [m]</th><th>95% CI (within-run)</th><th>ATE rot. RMSE [°]</th><th>Drift [%]</th></tr></thead>
        <tbody>{report.methods.map(m => { const e = m.evaluation; return <tr key={m.id}>
          <td>{m.name}</td><td><Chip label={m.scope_label} /></td><td>{e.alignment.mode}{e.alignment.mode === "sim3" ? ` (scale ${fmt(e.alignment.scale, 3)})` : ""}</td><td>{e.n_associated}</td>
          <td>{fmt(e.ate_translation_m.rmse)}</td><td>{fmt(e.ate_translation_rmse_ci95_m.low)}–{fmt(e.ate_translation_rmse_ci95_m.high)}</td><td>{fmt(e.ate_rotation_deg.rmse, 2)}</td><td>{fmt(e.drift_percent.value, 3)}</td></tr>; })}</tbody>
      </table>
    </div>
    {report.comparison.statement && <p className="mt-4 max-w-3xl text-sm leading-7"><strong>Comparison:</strong> {report.comparison.statement}</p>}
    <p className="mt-2 text-xs text-[var(--clean-muted)]">Uncertainty: the estimates carry no covariance, so no per-pose uncertainty is shown. The confidence interval covers within-run sampling variability only, not variation across runs, seeds or sensors.</p>

    <section className="mt-8" aria-label="Provenance">
      <h2 className="font-serif text-2xl">Provenance</h2>
      <dl className="mt-3 grid gap-x-6 gap-y-1 text-sm md:grid-cols-[max-content_1fr]">
        <dt>Experiment ID</dt><dd>{report.experiment_id}</dd>
        <dt>Dataset</dt><dd>{d.name} · {d.sequence} · <a className="clean-link" href={d.source}>source</a></dd>
        <dt>Licence</dt><dd>{d.license}{d.license_verified ? " (verified against the dataset page)" : " (NOT verified)"}</dd>
        <dt>Reference</dt><dd>{d.ground_truth.kind}; coverage: {d.ground_truth.coverage}</dd>
        <dt>Raw sensor data</dt><dd>{d.raw_data_available ? "available" : "not available in this run; only trajectories were evaluated"}</dd>
        <dt>Estimator producer</dt><dd>{[...new Set(report.methods.map(m => m.producer.kind + (m.producer.run_by_this_repository ? " (run here)" : " (not run by this repository)")))].join("; ")}</dd>
        <dt>Seed / commit</dt><dd>{report.seed} / {report.git.commit.slice(0, 12)}{report.git.dirty ? " (working tree was dirty)" : ""}</dd>
        <dt>Software</dt><dd>{Object.entries(report.software).map(([k, v]) => `${k} ${v}`).join(", ")}</dd>
        <dt>Run state</dt><dd>{report.failure_state.state}: {report.failure_state.reason}</dd>
        <dt>Attribution</dt><dd>{d.attribution}</dd>
      </dl>
    </section>

    <section className="mt-8" aria-label="Failure intervals and unmeasured quantities">
      <h2 className="font-serif text-2xl">Failure intervals and what was not measured</h2>
      <ul className="mt-3 list-disc pl-5 text-sm leading-7">
        {report.methods.map(m => { const f = m.evaluation.failure_intervals; return <li key={m.id}>{m.name}: {f.tracking_gaps == null ? f.gap_detection : `${f.tracking_gaps.length} tracking gap(s)`}; {f.error_exceedance.length} interval(s) with error above {f.error_threshold_m} m.</li>; })}
        {Object.entries(report.methods[0].evaluation.not_measured).map(([k, v]) => <li key={k}><strong>{k.replace(/_/g, " ")}:</strong> {v}</li>)}
      </ul>
    </section>

    <section className="mt-8" aria-label="Limitations">
      <h2 className="font-serif text-2xl">Limitations</h2>
      <ul className="mt-3 list-disc pl-5 text-sm leading-7">{report.limitations.map(l => <li key={l}>{l}</li>)}</ul>
    </section>

    <p className="mt-8 flex flex-wrap gap-4 text-sm"><a className="clean-link" href={jsonHref} download>Download report.json</a><a className="clean-link" href={csvHref} download>Download metrics.csv</a><a className="clean-link" href={mdHref} download>Download report.md</a></p>
  </div>;
}
