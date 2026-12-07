"use client";

import { useState } from "react";

type Plan = "shortest" | "history";

/** A deliberately illustrative diagram; it does not execute the DynNav planner. */
export function DynNavExplorer() {
  const [plan, setPlan] = useState<Plan>("shortest");
  return <section className="dynnav-explorer" aria-labelledby="dynnav-explorer-title">
    <div className="dynnav-explorer-head"><div><p className="clean-label">Interactive explanation</p><h2 id="dynnav-explorer-title">Same place. Different history.</h2></div><div className="dynnav-toggle" role="group" aria-label="Choose an illustrative route"><button type="button" aria-pressed={plan === "shortest"} onClick={() => setPlan("shortest")}>Shortest route</button><button type="button" aria-pressed={plan === "history"} onClick={() => setPlan("history")}>Preserve return option</button></div></div>
    <div className="dynnav-map-wrap">
      <svg className="dynnav-map" viewBox="0 0 760 340" role="img" aria-labelledby="dynnav-map-title dynnav-map-desc">
        <title id="dynnav-map-title">Educational example of action-triggered topology change</title>
        <desc id="dynnav-map-desc">A grid world shows a start, goal, trigger transition, and a barrier that can close. The selected path illustrates how a shorter route may activate a future hazard, while a detour may preserve another route back.</desc>
        <defs><pattern id="dynnav-grid" width="40" height="40" patternUnits="userSpaceOnUse"><path d="M40 0H0V40" fill="none" stroke="currentColor" strokeOpacity=".12" strokeWidth="1"/></pattern></defs>
        <rect x="18" y="18" width="724" height="304" rx="8" fill="url(#dynnav-grid)" stroke="currentColor" strokeOpacity=".18" />
        <path d="M98 180H658" stroke="currentColor" strokeOpacity=".2" strokeWidth="1" strokeDasharray="4 8" />
        <path className="dynnav-wall" d="M418 58V138M418 222V282" />
        <rect x="398" y="138" width="40" height="84" className={plan === "shortest" ? "dynnav-hazard active" : "dynnav-hazard"} />
        <text x="450" y="182" className="dynnav-map-note">possible future closure</text>
        <circle cx="98" cy="180" r="18" className="dynnav-start"/><text x="98" y="225" textAnchor="middle" className="dynnav-map-label">START</text>
        <circle cx="658" cy="180" r="18" className="dynnav-goal"/><text x="658" y="225" textAnchor="middle" className="dynnav-map-label">GOAL</text>
        {plan === "shortest" ? <>
          <path d="M116 180H278L298 160H398" className="dynnav-route-short" />
          <path d="M438 180H638" className="dynnav-route-short" />
          <path d="M258 150l22 30M280 150l-22 30" className="dynnav-trigger" />
          <text x="270" y="130" textAnchor="middle" className="dynnav-map-label">TRIGGER TRANSITION</text>
          <path d="M636 205H470V252H300V205" className="dynnav-return-blocked" />
          <text x="512" y="278" className="dynnav-map-note">return may be cut off after closure</text>
        </> : <>
          <path d="M116 180H198V78H578V180H638" className="dynnav-route-aware" />
          <path d="M600 154H468V90H220V180H116" className="dynnav-return-option" />
          <text x="390" y="64" textAnchor="middle" className="dynnav-map-label">DETOUR PRESERVES AN ALTERNATIVE</text>
        </>}
      </svg>
    </div>
    <p className="dynnav-explorer-caption" aria-live="polite">{plan === "shortest" ? "Illustrative: the short route crosses a transition that activates a future hazard; a later closure may remove the return path." : "Illustrative: the detour avoids the triggering transition and leaves an alternate route available in this example."} This diagram is educational and does not run DynNav code or represent a measured experiment.</p>
  </section>;
}
