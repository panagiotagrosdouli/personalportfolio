"use client";
import { lazy, Suspense, useState } from "react";
import { SimulationBoundary } from "./SimulationBoundary";
const Lab = lazy(() => import("./TrajectoryLab").then(m => ({ default: m.TrajectoryLab })));
export function TrajectoryLabEntry() {
  const [open, setOpen] = useState(false);
  return <div id="trajectory-lab" className="mt-8 scroll-mt-24" aria-labelledby="trajectory-lab-title">
    <p className="clean-label">RESEARCH LAB / SYNTHETIC EXAMPLE</p>
    <h3 id="trajectory-lab-title" className="font-serif text-2xl font-semibold">Explore motion prediction</h3>
    <p className="mt-3 max-w-3xl text-sm leading-7 text-[var(--clean-muted)]">Change human-motion scenarios, forecast duration and assumed uncertainty; inspect baseline errors and export the computed trajectory. This optional teaching example is separate from the completed diploma thesis.</p>
    <button className="clean-primary mt-4" type="button" aria-expanded={open} onClick={() => setOpen(v => !v)}>{open ? "Close trajectory lab" : "Launch trajectory lab ↗"}</button>
    {open && <SimulationBoundary fallback={<p role="alert">The trajectory lab is unavailable. Close and reopen to retry.</p>}><Suspense fallback={<p role="status">Loading trajectory controls…</p>}><Lab/></Suspense></SimulationBoundary>}
  </div>;
}
