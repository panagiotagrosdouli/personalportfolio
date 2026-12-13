import type { Metadata } from "next";
import { canonical } from "@/lib/siteMetadata";
import Link from "next/link";
import { SiteNav } from "@/components/portfolio/SiteNav";
import { Footer } from "@/components/portfolio/Footer";
import { researchDirections } from "@/data/researchDirections";
import { publicThesisSummary } from "@/data/publicThesisSummary";

export const metadata: Metadata = {
  alternates: { canonical: canonical("research") },
  title: "Research",
  description: "Diploma thesis on vulnerable road-user trajectory prediction and research interests in robotic perception and autonomous decision-making.",
};

export default function ResearchPage() {
  return (
    <main className="folio clean-portfolio">
      <SiteNav />
      <article id="main-content" tabIndex={-1} className="clean-wrap clean-projects-body">
        <header className="clean-projects-head">
          <p className="clean-label pg-edition">ACADEMIC RESEARCH</p>
          <h1 className="clean-page-title">Research</h1>
          <p className="pg-editorial-deck">Understanding how people move, and how robots can respond.</p>
          <p className="pg-research-lead">My academic work focuses on human-motion forecasting in traffic environments. My research interests extend to robotic perception and decision-making under uncertainty.</p>
        </header>
        <section className="clean-section pg-research-study" aria-labelledby="thesis-project-title">
          <p className="clean-label">DIPLOMA THESIS · 2026</p>
          <h2 id="thesis-project-title" className="mt-3 font-serif text-3xl font-semibold">{publicThesisSummary.title}</h2>
          <p className="mt-4 max-w-3xl text-base leading-7">{publicThesisSummary.overview}</p>
          <p className="mt-5 max-w-3xl text-base leading-7">{publicThesisSummary.scientificQuestion}</p>
          <p className="mt-3 max-w-3xl text-sm leading-7 text-[var(--clean-muted)]">I compared recurrent, attention-based, graph-based, state-space and probabilistic models, examining contextual inputs and temporal sampling.</p>
          <div className="clean-actions mt-5">
            <Link prefetch={false} href="/projects/diploma-thesis" className="clean-primary">View diploma thesis ↗</Link>
          </div>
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
        </section>
        <section className="clean-section" aria-labelledby="directions-heading">
          <p className="clean-label">FUTURE RESEARCH</p>
          <h2 id="directions-heading" className="font-serif text-3xl font-semibold">Research interests</h2>
          <p className="mt-4 max-w-3xl text-sm leading-7 text-[var(--clean-muted)]">Questions I would like to explore in future research.</p>
          <div className="mt-6 pg-research-directions">
            {researchDirections.map(direction => (
              <article key={direction.id}>
                <h3 className="font-serif text-2xl font-semibold">{direction.title}</h3>
                <p className="mt-2 text-base leading-7">{direction.question}</p>
                <details className="pg-science-details pg-study-details">
                  <summary>Possible research approach</summary>
                  <p className="mt-2 text-sm leading-7">{direction.experiment}</p>
                  <p className="mt-2 text-sm leading-7 text-[var(--clean-muted)]">Evaluation: {direction.evaluation}</p>
                </details>
              </article>
            ))}
          </div>
          <div className="clean-actions mt-5">
            <Link prefetch={false} href="/contact" className="clean-primary">Discuss research ↗</Link>
            <Link prefetch={false} href="/cv" className="clean-link">Curriculum vitae ↗</Link>
          </div>
        </section>
        <aside id="trajectory-lab" className="clean-section scroll-mt-24" aria-label="Optional educational demonstration">
          <p className="clean-label">OPTIONAL DEMONSTRATION</p>
          <p className="mt-2 text-sm leading-7 text-[var(--clean-muted)]">Explore a separate synthetic motion-prediction example. It does not use thesis data or trained models.</p>
          <Link prefetch={false} href="/research/lab" className="clean-link mt-3 inline-block">Open the trajectory lab ↗</Link>
        </aside>
      </article>
      <Footer journey="research" />
    </main>
  );
}
