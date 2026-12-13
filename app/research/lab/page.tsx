import type { Metadata } from "next";
import Link from "next/link";
import { canonical } from "@/lib/siteMetadata";
import { SiteNav } from "@/components/portfolio/SiteNav";
import { Footer } from "@/components/portfolio/Footer";
import { TrajectoryLabEntry } from "@/components/portfolio/TrajectoryLabEntry";

export const metadata: Metadata = {
  title: "Trajectory lab",
  description: "Optional educational simulation of synthetic motion forecasting and decision policies, independent of the diploma thesis.",
  alternates: { canonical: canonical("research/lab") },
};

export default function TrajectoryLabPage() {
  return <main className="folio clean-portfolio">
    <SiteNav />
    <article id="main-content" tabIndex={-1} className="clean-wrap clean-projects-body">
      <header className="clean-projects-head">
        <Link prefetch={false} href="/research" className="clean-link">← Back to research</Link>
        <p className="clean-label pg-edition mt-5">EDUCATIONAL SIMULATION</p>
        <h1 className="clean-page-title">Trajectory lab</h1>
        <p className="pg-editorial-deck">An interactive experiment with generated motion.</p>
        <p className="pg-research-lead">These demonstrations use synthetic observations, not the IMPTC dataset or thesis-trained models. They do not establish real-world safety.</p>
      </header>
      <section className="clean-section" aria-label="Interactive forecasting demonstration">
        <TrajectoryLabEntry />
      </section>
    </article>
    <Footer />
  </main>;
}
