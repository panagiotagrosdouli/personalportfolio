import type { Metadata } from "next";
import Link from "next/link";
import { canonical } from "@/lib/siteMetadata";
import { SiteNav } from "@/components/portfolio/SiteNav";
import { Footer } from "@/components/portfolio/Footer";
import { ResearchExperiment } from "@/components/portfolio/ResearchExperiment";

export const metadata: Metadata = {
  title: "Research experiment",
  description: "Reproducible trajectory evaluation (ATE, RPE, drift) on public datasets, with provenance, scope labels and downloadable reports.",
  alternates: { canonical: canonical("research/experiment") },
};

export default function ResearchExperimentPage() {
  return <main className="folio clean-portfolio">
    <SiteNav />
    <article id="main-content" tabIndex={-1} className="clean-wrap clean-projects-body">
      <header className="clean-projects-head">
        <Link prefetch={false} href="/research" className="clean-link">← Back to research</Link>
        <p className="clean-label pg-edition mt-5">REPRODUCIBLE EVALUATION</p>
        <h1 className="clean-page-title">Research experiment</h1>
        <p className="pg-editorial-deck">Estimated trajectories scored against ground truth, with every number traceable to a file.</p>
        <p className="pg-research-lead">The trajectories below are third-party estimator outputs scored by this repository&apos;s evaluation code. This repository did not run the SLAM systems, and nothing here is a hardware validation of the diploma thesis.</p>
      </header>
      <section className="clean-section" aria-label="Experiment viewer">
        <ResearchExperiment />
      </section>
    </article>
    <Footer />
  </main>;
}
