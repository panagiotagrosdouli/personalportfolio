import type { Metadata } from "next";
import { canonical } from "@/lib/siteMetadata";
import Link from "next/link";
import Image from "next/image";
import { SiteNav } from "@/components/portfolio/SiteNav";
import { Footer } from "@/components/portfolio/Footer";
import { TrajectoryLabEntry } from "@/components/portfolio/TrajectoryLabEntry";
import { researchDirections } from "@/data/researchDirections";

import { publicThesisSummary } from "@/data/publicThesisSummary";

export const metadata: Metadata = { alternates:{canonical:canonical("research")},
  title: "Research",
  description: "Vulnerable road-user trajectory prediction, research interests and future research directions.",
};

const thesis = publicThesisSummary;
const base=process.env.GITHUB_ACTIONS==="true"?"/personalportfolio":"";

export default function ResearchPage() {
  return (
    <main className="folio clean-portfolio">
      <SiteNav />
      <article id="main-content" tabIndex={-1} className="clean-wrap clean-projects-body">
        <header className="clean-projects-head">
          <p className="clean-label pg-edition">RESEARCH / ROBOTICS &amp; INTELLIGENT SYSTEMS</p>
          <h1 className="clean-page-title">Research</h1><p className="pg-editorial-deck">Understanding motion under uncertainty.</p>
          <p className="pg-research-lead">How can machines anticipate motion from incomplete observations?</p>
        </header>

        <section className="clean-section pg-research-study" aria-labelledby="thesis-project-title">
          <p className="clean-label">Diploma thesis · Completed 2026</p>
          <h2 id="thesis-project-title" className="mt-3 font-serif text-3xl font-semibold">{thesis.title}</h2>
          <p className="mt-4 max-w-3xl text-sm leading-7 text-[var(--clean-muted)]">IMPTC dataset · Pedestrians, cyclists, scooters and motorcycles · Context-aware trajectory forecasting.</p>
          <div className="mt-6 border-l-2 border-[var(--teal)] pl-4"><p className="clean-label">RESEARCH QUESTION</p><p className="mt-2 text-base leading-7">{thesis.scientificQuestion}</p></div><div className="pg-research-context"><figure className="pg-research-figure"><Image src={base+"/datasets/imptc/sample_01_overview.jpg"} alt="Smart-intersection dataset sample used in the diploma thesis" width={320} height={314} sizes="(max-width:760px) 90vw, 480px" /><figcaption>IMPTC dataset sample · Research context, not a model prediction or a performance result.</figcaption></figure>
          <figure className="pg-forecast-figure"><svg viewBox="0 0 360 236" role="img" aria-labelledby="forecast-concept-title forecast-concept-desc"><title id="forecast-concept-title">Conceptual trajectory forecasting</title><desc id="forecast-concept-desc">Past observed positions lead to a current position. Several dashed future paths illustrate uncertainty in future motion, not actual thesis predictions.</desc><rect x="1" y="1" width="358" height="234" rx="5" fill="var(--pg-diagram-bg)" stroke="var(--world-border)"/><path d="M25 35H335M25 80H335M25 125H335M25 170H335M70 25V204M125 25V204M180 25V204M235 25V204M290 25V204" stroke="var(--world-border)" strokeWidth=".75"/><path d="M40 190L78 178L112 157L150 129" stroke="var(--teal)" strokeWidth="3" fill="none" strokeLinecap="round"/>{[[40,190],[78,178],[112,157]].map(([x,y])=><circle key={x} cx={x} cy={y} r="4" fill="var(--teal)"/>)}<path d="M150 129Q199 111 296 62M150 129Q213 138 318 139M150 129Q181 75 213 39" stroke="var(--pg-prediction)" strokeWidth="2.5" strokeDasharray="5 6" fill="none" strokeLinecap="round"/><circle cx="150" cy="129" r="6" fill="var(--pg-diagram-bg)" stroke="var(--ink)" strokeWidth="2"/><text x="24" y="19" fill="var(--ink)" fontSize="10" fontWeight="600">OBSERVED HISTORY → FUTURE HORIZON</text><text x="24" y="221" fill="var(--clean-muted)" fontSize="10">Illustrative paths · not model output</text></svg><figcaption><span className="pg-forecast-key">Observed trajectory</span><span className="pg-forecast-key pg-forecast-key--future">Possible futures</span>Conceptual schematic of prediction uncertainty.</figcaption></figure></div>
          <div className="mt-8 pg-research-disclosure">
          <details id="method-heading" className="pg-science-details"><summary><span><span className="clean-label">COMPLETED THESIS / METHODOLOGY</span><strong>From observations to a forecast</strong></span></summary>
          <ol className="pg-engineering-sequence pg-thesis-pipeline">
            <li><span>INPUTS</span><strong>Observed motion &amp; context</strong><p>Trajectory history, velocity, distance, signal state and spatial grids.</p></li>
            <li><span>MODELLING</span><strong>Comparative architectures</strong><p>Recurrent, attention-based, graph-based, state-space and probabilistic models.</p></li>
            <li><span>OUTPUT</span><strong>Future trajectories</strong><p>Deterministic or probabilistic forecasts, depending on the model.</p></li>
            <li><span>EVALUATION</span><strong>Forecast quality</strong><p>Average and final displacement error; likelihood for probabilistic forecasts.</p></li>
          </ol>
          <p className="pg-engineering-scope">Conceptual overview of the thesis methodology, not a claim that every model uses identical inputs or produces probabilistic outputs.</p>
          <dl className="pg-metric-definitions" aria-label="Evaluation metric definitions"><div><dt>ADE</dt><dd>Mean Euclidean distance between predicted and observed positions over the forecast horizon.</dd></div><div><dt>FDE</dt><dd>Euclidean distance at the final forecast step.</dd></div><div><dt>NLL</dt><dd>Negative log-likelihood of the observed target under a probabilistic prediction.</dd></div></dl>
          </details></div>
          <details className="pg-science-details" id="experiments-heading"><summary><span><span className="clean-label">COMPLETED THESIS / EXPERIMENTAL DESIGN</span><strong>What was investigated</strong></span></summary><ul className="pg-thesis-experiments">{publicThesisSummary.experiments.map(item=><li key={item}>{item}</li>)}</ul><p className="pg-engineering-scope">Detailed experimental results are intentionally not displayed in this public overview.</p></details>
          <TrajectoryLabEntry />
          <p className="pg-engineering-scope">The optional crossing-decision experiment compares point forecasts and an assumed uncertainty margin on generated observations. It uses no thesis-trained weights or unpublished results and makes no real-world safety claim.</p>
          <Link prefetch={false} className="clean-link mt-5 inline-block" href="/projects/diploma-thesis">Thesis details ↗</Link>
        </section>
        <section className="clean-section" aria-labelledby="freezing-heading"><p className="clean-label">REPRODUCIBLE EDUCATIONAL STUDY</p><h2 id="freezing-heading" className="font-serif text-3xl font-semibold">When uncertainty prevents action</h2><p className="pg-reading-copy">The campus ground robot can hold when it cannot establish pedestrian clearance. Explore an independent calibration experiment connecting human-motion forecasts to this decision problem, including the trade-off between coverage and conservative clearance.</p><Link prefetch={false} href="/research/freezing-robot" className="clean-primary mt-5 inline-flex">Explore the freezing robot study ↗</Link></section>
        <section className="clean-section" aria-labelledby="directions-heading"><p className="clean-label">PROPOSED DIRECTIONS</p><h2 id="directions-heading" className="font-serif text-3xl font-semibold">Research interests</h2><p className="mt-4 max-w-3xl text-sm leading-7 text-[var(--clean-muted)]">Questions I want to investigate next, not claims of completed work.</p><div className="mt-6 pg-research-directions">{researchDirections.map((direction,i)=><article key={direction.id}><p className="clean-label">PROPOSED STUDY / 0{i+1}</p><h3 className="mt-2 font-serif text-2xl font-semibold">{direction.title}</h3><p className="mt-2 text-sm leading-7">{direction.question}</p><details className="pg-science-details pg-study-details"><summary>Proposed experiment &amp; evaluation</summary><dl className="mt-4 grid gap-4 sm:grid-cols-3">{[["Working hypothesis",direction.hypothesis],["Proposed comparison",direction.experiment],["Evaluation criteria",direction.evaluation]].map(([label,description])=><div key={label}><dt className="text-xs font-semibold">{label}</dt><dd className="mt-2 text-sm leading-6 text-[var(--clean-muted)]">{description}</dd></div>)}</dl></details></article>)}</div><p className="pg-engineering-scope">Prospective experimental designs: hypotheses require matched baselines, repeated trials and explicit failure analysis. No performance gain is claimed.</p><div className="clean-actions mt-5"><Link prefetch={false} href="/cv" className="clean-link">Curriculum vitae ↗</Link><Link prefetch={false} href="/contact" className="clean-primary">Discuss research ↗</Link></div></section>
      </article>
      <Footer journey="research" />
    </main>
  );
}
