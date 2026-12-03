"use client";

import { useState } from "react";
import { Footer } from "@/components/portfolio/Footer";
import { SiteNav } from "@/components/portfolio/SiteNav";

const statuses = ["All", "Complete", "In Progress", "Planned"] as const;
type Status = (typeof statuses)[number];

const experiments = [
  {
    id: "exp-ros2-predictive-integration",
    status: "Complete",
    date: "2026",
    tags: ["ROS 2", "Gazebo", "Nav2"],
    title: "Predictive delivery robot — one verified integration run",
    hypothesis: "A composed perception-to-safety ROS stack can complete one controlled simulator navigation mission with an active supervisor.",
    method: "ROS 2 Jazzy / Gazebo Harmonic hosted headless smoke test with real topic subscriptions, navigation action, controller checks and output telemetry.",
    dataset: "One deterministic Gazebo crossing scenario using simulator ground-truth pedestrian detection",
    metrics: ["Nav2 action status", "Odometry displacement", "Sensor and prediction messages", "Safety supervisor assertions"],
    results: "Run 47061640849: one Nav2 goal SUCCEEDED; odometry endpoint ≈ 6.90 m from origin; 329 prediction messages; 13 assertions passed.",
    observations: "This is a runtime integration check for one configuration, not a navigation success-rate or learned-perception benchmark.",
    failures: "Ground-truth perception, uncalibrated covariance and a spatially aggregated costmap limit ecological validity.",
    improvements: "Run independent scenarios/seeds, compare reactive and predictive baselines, record contacts and calibrate uncertainty.",
    source: "https://github.com/panagiotagrosdouli/Predictive-ROS2-Delivery-Robot/actions/runs/47061640849",
  },
  {
    id: "exp-trajectory-baseline",
    status: "In Progress",
    date: "2025",
    tags: ["trajectory", "forecasting", "VRU"],
    title: "Trajectory forecasting baseline for vulnerable road users",
    hypothesis: "A simple sequence model can reveal useful failure cases before introducing more complex uncertainty-aware forecasting methods.",
    method: "Prepare trajectory sequences, define input-output windows, train baseline forecasting models, and inspect errors in intersection scenarios.",
    dataset: "Smart-intersection trajectory data / thesis dataset preparation",
    metrics: ["ADE", "FDE", "Miss Rate", "Calibration"],
    results: "Baseline under evaluation",
    observations: "Early inspection focuses on where prediction errors increase: turning behaviour, occlusion-like situations, and pedestrian-vehicle interaction zones.",
    failures: "Likely failure cases include abrupt direction changes, sparse observation windows, and multi-modal futures that a single prediction cannot represent well.",
    improvements: "Add uncertainty-aware outputs, evaluate multi-modal predictions, and compare against stronger sequence models.",
  },
  {
    id: "exp-dynnav-risk",
    status: "In Progress",
    date: "2025",
    tags: ["ROS2", "risk", "navigation"],
    title: "Risk-aware navigation evaluation plan",
    hypothesis: "Navigation policies that reason about unsafe outcomes can behave more conservatively around unpredictable agents than policies optimized only for expected performance.",
    method: "Use ROS2-based simulation scenarios with moving agents, compare nominal navigation behaviour with risk-aware decision logic, and inspect unsafe interaction cases.",
    dataset: "Synthetic dynamic navigation scenarios",
    metrics: ["Collision Rate", "Near Misses", "Path Efficiency", "Risk Cost"],
    results: "Planned comparison; no verified paired ROS/Gazebo benchmark for this entry.",
    observations: "The most informative scenarios are not average cases, but edge cases where nearby agents change speed or direction unexpectedly.",
    failures: "Overly conservative risk settings may reduce progress or create frozen-robot behaviour in dense scenes.",
    improvements: "Tune risk sensitivity, introduce scenario diversity, and test multi-agent interaction settings.",
  },
  {
    id: "exp-f1-forecasting",
    status: "In Progress",
    date: "2025",
    tags: ["forecasting", "probability", "simulation"],
    title: "Synthetic Monte Carlo race-strategy exploration",
    hypothesis: "Combining historical performance features with probabilistic simulation can provide more informative forecasts than deterministic ranking alone.",
    method: "Build feature pipelines, estimate uncertainty, run Monte Carlo simulations, and summarize outcome distributions through interactive visualizations.",
    dataset: "Formula 1 historical race and telemetry-derived data",
    metrics: ["Prediction Accuracy", "Rank Error", "Simulation Spread"],
    results: "Project-generated simulation scenarios; no verified predictive superiority claim.",
    observations: "Distributional outputs are more useful than single-point predictions when the outcome depends on uncertain race dynamics.",
    failures: "Forecasts remain sensitive to missing contextual variables such as strategy, incidents, weather, and mechanical reliability.",
    improvements: "Add richer contextual features and evaluate calibration across multiple race weekends.",
  },
];

export default function ExperimentsPage() {
  const [filter, setFilter] = useState<Status>("All");
  const [open, setOpen] = useState<string | null>(null);
  const filtered = filter === "All" ? experiments : experiments.filter((experiment) => experiment.status === filter);

  return (
    <main className="min-h-screen bg-[var(--background)] text-[var(--foreground)]">
      <SiteNav />
      <div className="mx-auto max-w-5xl px-6 py-16 md:px-10 lg:px-12">
        <p className="mb-4 text-xs font-bold uppercase tracking-[0.26em] text-[#087e99]">Lab Notebook</p>
        <h1 className="font-serif text-6xl font-semibold leading-[0.9] tracking-[-0.055em] text-[var(--foreground)] md:text-7xl">Experiments</h1>
        <p className="mb-10 mt-6 max-w-2xl text-base leading-8 text-[#526780]">
          A structured record of experimental investigations. Each entry documents hypotheses, methods, results, failure cases, and next steps.
        </p>

        <div className="mb-12 flex flex-wrap gap-2">
          {statuses.map((status) => (
            <button
              key={status}
              onClick={() => setFilter(status)}
              className={`border px-3 py-1.5 font-mono text-[11px] transition-colors ${
                filter === status ? "border-[#0a9eb6] bg-[#b9edf5] text-[#132546]" : "border-[var(--line)] text-[#526780] hover:border-[#a7c3d5]"
              }`}
            >
              {status}
            </button>
          ))}
        </div>

        <div className="divide-y divide-[var(--line)] border-y border-[var(--line)]">
          {filtered.map((experiment) => (
            <div key={experiment.id}>
              <button onClick={() => setOpen(open === experiment.id ? null : experiment.id)} className="w-full px-0 py-6 text-left transition-colors hover:bg-[var(--panel)]/60 md:px-6">
                <div className="flex items-start justify-between gap-6">
                  <div className="flex-1">
                    <div className="mb-2 flex flex-wrap items-center gap-2">
                      <span className={`border px-2 py-0.5 font-mono text-[10px] uppercase ${experiment.status === "In Progress" ? "border-amber-600 text-amber-800" : "border-[#0a9eb6] text-[#087e99]"}`}>
                        {experiment.status}
                      </span>
                      <span className="font-mono text-[10px] text-[#526780]">{experiment.date}</span>
                      {experiment.tags.map((tag) => (
                        <span key={tag} className="border border-[var(--line)] px-1.5 py-0.5 font-mono text-[10px] text-[#526780]">{tag}</span>
                      ))}
                    </div>
                    <h3 className="text-sm font-semibold leading-snug text-[var(--foreground)]">{experiment.title}</h3>
                    <p className="mt-1.5 text-xs italic leading-relaxed text-[#526780]">{experiment.hypothesis}</p>
                  </div>
                  <span className="mt-1 shrink-0 text-xl font-light text-[#526780]">{open === experiment.id ? "-" : "+"}</span>
                </div>
              </button>

              {open === experiment.id && (
                <div className="space-y-8 border-t border-[var(--line)] px-0 pb-8 pt-6 md:px-6">
                  <div className="grid gap-8 sm:grid-cols-2">
                    <div>
                      <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.22em] text-[#087e99]">Method</p>
                      <p className="text-sm leading-7 text-[#526780]">{experiment.method}</p>
                    </div>
                    <div>
                      <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.22em] text-[#087e99]">Dataset</p>
                      <p className="text-sm text-[#526780]">{experiment.dataset}</p>
                      <p className="mb-2 mt-4 text-[10px] font-semibold uppercase tracking-[0.22em] text-[#526780]">Metrics</p>
                      <div className="flex flex-wrap gap-1.5">
                        {experiment.metrics.map((metric) => (
                          <span key={metric} className="border border-[var(--line)] bg-[var(--panel)] px-2 py-0.5 font-mono text-[10px] text-[#526780]">{metric}</span>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="border border-[var(--line)] bg-[var(--panel)] px-5 py-4">
                    <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.22em] text-[#087e99]">Results</p>
                    <p className="font-mono text-sm font-medium text-[#243b60]">{experiment.results}</p>{"source" in experiment && experiment.source ? <a href={experiment.source} target="_blank" rel="noreferrer" className="mt-4 inline-block text-xs font-semibold text-[#087e99] hover:underline">Primary CI evidence ↗</a>:null}
                  </div>

                  <div>
                    <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.22em] text-[#087e99]">Observations</p>
                    <p className="text-sm leading-7 text-[#526780]">{experiment.observations}</p>
                  </div>

                  <div className="grid gap-8 sm:grid-cols-2">
                    <div>
                      <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.22em] text-[#526780]">Failure Cases</p>
                      <p className="text-sm leading-7 text-[#526780]">{experiment.failures}</p>
                    </div>
                    <div>
                      <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.22em] text-[#526780]">Next Steps</p>
                      <p className="text-sm leading-7 text-[#526780]">{experiment.improvements}</p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
      <Footer />
    </main>
  );
}
