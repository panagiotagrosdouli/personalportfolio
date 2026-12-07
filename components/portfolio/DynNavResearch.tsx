import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { DynNavExplorer } from "./DynNavExplorer";
import { dynNavEvidence } from "@/data/publicResearch";

const base = process.env.GITHUB_ACTIONS === "true" ? "/personalportfolio" : "";

export const dynNavMetadata: Metadata = {
  title: "DynNav: Planning to Preserve Escape Options",
  description: "An active robotics research framework exploring action-history-aware planning and safe-return options in environments with action-triggered topology hazards.",
};

export function DynNavResearch() {
  return <article className="clean-wrap clean-projects-body dynnav-page">
    <header className="clean-projects-head dynnav-page-head">
      <Link href="/projects" className="clean-link">← Selected work</Link>
      <p className="clean-label">Active robotics research · Software and simulation</p>
      <h1 className="clean-page-title">DynNav: Planning to Preserve Escape Options</h1>
      <p className="research-page-lead">A robot can arrive at the same place by different routes and still face different futures. DynNav studies how executed action history changes the robot’s ability to return when some actions can activate future topology hazards.</p>
      <div className="dynnav-page-meta"><span>History-conditioned planning</span><span>Risk and recoverability</span><span>ROS 2 Jazzy · Nav2 · Gazebo</span></div>
    </header>

    <section className="clean-section dynnav-overview" aria-labelledby="dynnav-question">
      <div><p className="clean-label">Research question</p><h2 id="dynnav-question">What information does a robot need to keep in order to reason about its way back?</h2></div>
      <p>{dynNavEvidence.question} A position-only representation can alias histories that share a location but differ in which future hazards have been activated. The research asks whether preserving that history supports better decisions in the controlled settings studied.</p>
    </section>

    <section className="clean-section"><DynNavExplorer /></section>

    <section className="clean-section dynnav-method" aria-labelledby="dynnav-method-heading">
      <div className="clean-section-title"><p className="clean-label">Method</p><h2 id="dynnav-method-heading">From executed transition to returnability</h2></div>
      <ol className="dynnav-method-list">{dynNavEvidence.method.map((item, index) => <li key={item}><span>0{index + 1}</span><p>{item}</p></li>)}</ol>
      <div className="dynnav-baselines"><h3>Planner families in the repository</h3><p>Shortest-path and state-only hazard/reliability baselines; an exact history-aware planner; a critical-cut approximation; and a hard safe-return planner. An incremental recoverability D* Lite implementation is also present. The soft history-aware objective is not assumed to outperform every alternative in every setting.</p></div>
    </section>

    <section className="clean-section dynnav-evidence" aria-labelledby="dynnav-evidence-heading">
      <div className="clean-section-title"><p className="clean-label">Verified computational evidence</p><h2 id="dynnav-evidence-heading">Selected held-out geometric scenarios</h2></div>
      <p className="dynnav-evidence-intro">Retained software experiments report irreversible-failure rates for three hand-authored synthetic topologies, using 500 paired seeds per topology.</p>
      <div className="dynnav-table-wrap"><table><caption>Irreversible-failure rate in selected synthetic topology studies</caption><thead><tr><th scope="col">Scenario</th><th scope="col">Shortest / state-only</th><th scope="col">Exact history-aware</th></tr></thead><tbody>{dynNavEvidence.findings.map(row => <tr key={row.scenario}><th scope="row">{row.scenario}</th><td>{row.shortest}</td><td>{row.history}</td></tr>)}</tbody></table></div>
      <p className="dynnav-caveat">{dynNavEvidence.findingsNote}</p>
      <figure className="dynnav-figure"><Image src={base + "/project-media/dynnav-routes.png"} alt="DynNav simulated grid-world route comparison from a retained software experiment." width={1200} height={720} className="w-full h-auto" /><figcaption>Retained grid-world software simulation output · not physical-robot imagery.</figcaption></figure>
    </section>

    <section className="clean-section dynnav-system" aria-labelledby="dynnav-system-heading">
      <div><p className="clean-label">Engineering integration</p><h2 id="dynnav-system-heading">Research model to robotics software</h2></div>
      <div><p>The repository contains a Python research core, a C++ ROS 2 Jazzy/Nav2 planner integration, a reproducible experiment stack and a frozen action-triggered Gazebo protocol. Its evidence documentation separates algorithmic results from software integration and simulator commissioning.</p><p>The Gazebo work is commissioning and integration evidence. It does not establish a comparative navigation benefit or physical-robot efficacy.</p><a className="clean-link" href="https://github.com/panagiotagrosdouli/DynNav" target="_blank" rel="noopener noreferrer">Open the DynNav repository ↗</a></div>
    </section>

    <section className="clean-section dynnav-limitations" aria-labelledby="dynnav-limits-heading">
      <div className="clean-section-title"><p className="clean-label">Limits and next questions</p><h2 id="dynnav-limits-heading">What remains to be established</h2></div>
      <ul>{dynNavEvidence.limitations.map((item) => <li key={item}>{item}</li>)}</ul>
      <p className="dynnav-future">Future evaluation should test the assumptions under richer partial observability, additional environments and repeated runs, while keeping comparisons and failure criteria fixed in advance.</p>
    </section>
  </article>;
}
