"use client";

import { useState } from "react";

const errors = (offset: number) => [0, 0.25, 0.5, 0.75, 1].map(t => offset * t);

export function TrajectoryMetricDemo() {
  const [offset, setOffset] = useState(2);
  const distances = errors(offset);
  const ade = distances.reduce((sum, distance) => sum + distance, 0) / distances.length;
  const fde = distances[distances.length - 1];
  const truth = distances.map((_, i) => [30 + i * 60, 110]);
  const prediction = truth.map(([x, y], i) => [x, y - distances[i] * 20]);
  return (
    <div className="mt-6 max-w-3xl rounded-lg border border-current/20 p-5">
      <p className="clean-label">Interactive learning demo · Synthetic example</p>
      <p className="mt-3 text-sm leading-7">Explore how a progressively diverging prediction affects displacement error. This five-point example is illustrative, not an experimental result from the thesis.</p>
      <svg viewBox="0 0 300 145" role="img" aria-label="Synthetic ground-truth and predicted trajectories" className="mt-4 w-full max-w-lg">
        <polyline points={truth.map(p => p.join(",")).join(" ")} fill="none" stroke="currentColor" strokeWidth="2" />
        <polyline points={prediction.map(p => p.join(",")).join(" ")} fill="none" stroke="#0284c7" strokeWidth="3" strokeDasharray="5 3" />
        {truth.map(([x, y], i) => <g key={i}><line x1={x} y1={y} x2={x} y2={prediction[i][1]} stroke="currentColor" strokeOpacity=".4"/><circle cx={x} cy={y} r="3" fill="currentColor"/><circle cx={x} cy={prediction[i][1]} r="3" fill="#0284c7"/></g>)}
      </svg>
      <p className="text-xs">Solid: ground truth · Dashed: prediction · Vertical segments: pointwise error</p>
      <label htmlFor="trajectory-offset" className="mt-5 block text-sm font-medium">Final lateral deviation: {offset.toFixed(1)} m</label>
      <input id="trajectory-offset" className="mt-2 w-full" type="range" min="0" max="4" step="0.1" value={offset} onChange={event => setOffset(Number(event.target.value))} />
      <dl className="mt-4 grid grid-cols-2 gap-4" aria-live="polite">
        <div><dt className="text-sm">ADE · Mean pointwise error</dt><dd className="text-2xl font-semibold">{ade.toFixed(2)} m</dd></div>
        <div><dt className="text-sm">FDE · Final point error</dt><dd className="text-2xl font-semibold">{fde.toFixed(2)} m</dd></div>
      </dl>
      <p className="mt-4 text-xs leading-6">ADE averages Euclidean displacement over the prediction horizon; FDE measures displacement at the final step. Neither metric alone establishes real-world safety.</p>
    </div>
  );
}
