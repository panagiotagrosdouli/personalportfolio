import type { Metadata } from "next";
import { canonical } from "@/lib/siteMetadata";
import Link from "next/link";
import Image from "next/image";
import { SiteNav } from "@/components/portfolio/SiteNav";
import { Footer } from "@/components/portfolio/Footer";
import { projectMap } from "@/data/projects";
import { publicThesisSummary } from "@/data/publicThesisSummary";

export const metadata: Metadata = { alternates:{canonical:canonical("research")},
  title: "Research",
  description: "Vulnerable road-user trajectory prediction, research interests and future research directions.",
};

const thesis = projectMap["diploma-thesis"];
const base=process.env.GITHUB_ACTIONS==="true"?"/personalportfolio":"";

export default function ResearchPage() {
  return (
    <main className="folio clean-portfolio">
      <SiteNav />
      <article id="main-content" tabIndex={-1} className="clean-wrap clean-projects-body">
        <header className="clean-projects-head">
          <p className="clean-label pg-edition">RESEARCH / ROBOTICS &amp; INTELLIGENT SYSTEMS</p>
          <h1 className="clean-page-title">Research</h1>
        </header>

        <section className="clean-section pg-research-study" aria-labelledby="thesis-project-title">
          <p className="clean-label">Diploma thesis · Completed 2026</p>
          <h2 id="thesis-project-title" className="mt-3 font-serif text-3xl font-semibold">{thesis.title}</h2>
          <p className="mt-4 max-w-3xl text-sm leading-7 text-[var(--clean-muted)]">IMPTC dataset · Pedestrians, cyclists, scooters and motorcycles · Context-aware trajectory forecasting.</p>
          <p className="mt-4 max-w-3xl text-sm leading-7 text-[var(--clean-muted)]">{publicThesisSummary.technicalContribution}</p>
          <figure className="pg-research-figure"><Image src={base+"/datasets/imptc/sample_01_overview.jpg"} alt="Smart-intersection dataset sample used in the diploma thesis" width={960} height={540} sizes="(max-width:760px) 90vw, 680px" /><figcaption>IMPTC dataset sample · Research context, not a model prediction or a performance result.</figcaption></figure>
          <Link className="clean-link mt-5 inline-block" href="/projects/diploma-thesis">Thesis details ↗</Link>
        </section>
        <section className="clean-section" aria-labelledby="method-heading">
          <p className="clean-label">COMPLETED THESIS / METHODOLOGY</p><h2 id="method-heading" className="font-serif text-3xl font-semibold">From observations to a forecast</h2>
          <ol className="pg-engineering-sequence pg-thesis-pipeline">
            <li><span>INPUTS</span><strong>Observed motion &amp; context</strong><p>Trajectory history, velocity, distance, signal state and spatial grids.</p></li>
            <li><span>MODELLING</span><strong>Comparative architectures</strong><p>Recurrent, attention-based, graph-based, state-space and probabilistic models.</p></li>
            <li><span>OUTPUT</span><strong>Future trajectories</strong><p>Deterministic or probabilistic forecasts, depending on the model.</p></li>
            <li><span>EVALUATION</span><strong>Forecast quality</strong><p>Average and final displacement error; likelihood for probabilistic forecasts.</p></li>
          </ol>
          <p className="pg-engineering-scope">Conceptual overview of the thesis methodology, not a claim that every model uses identical inputs or produces probabilistic outputs.</p>
        </section>
        <section className="clean-section" aria-labelledby="experiments-heading"><p className="clean-label">COMPLETED THESIS / EXPERIMENTAL DESIGN</p><h2 id="experiments-heading" className="font-serif text-3xl font-semibold">What was investigated</h2><ul className="pg-thesis-experiments">{publicThesisSummary.experiments.map(item=><li key={item}>{item}</li>)}</ul><p className="pg-engineering-scope">Detailed experimental results are intentionally not displayed in this public overview.</p></section>
        <section className="clean-section" aria-labelledby="directions-heading"><p className="clean-label">PROPOSED DIRECTIONS</p><h2 id="directions-heading" className="font-serif text-3xl font-semibold">Research interests</h2><p className="mt-4 max-w-3xl text-sm leading-7 text-[var(--clean-muted)]">These are proposed research directions, distinct from my completed diploma thesis and industry experience.</p><div className="practice-grid mt-6"><article><h3>Localization &amp; sensor fusion</h3><p>How can visual, inertial and range observations support robust state estimation under partial observability?</p></article><article><h3>Risk-aware planning</h3><p>How can predictive uncertainty inform safe motion decisions around vulnerable road users?</p></article><article><h3>Cooperative autonomy</h3><p>How can aerial and ground platforms exchange useful mapping information without treating uncertain observations as ground truth?</p></article></div></section>
      </article>
      <Footer />
    </main>
  );
}
