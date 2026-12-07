import type { Metadata } from "next";
import Link from "next/link";
import { SiteNav } from "@/components/portfolio/SiteNav";
import { Footer } from "@/components/portfolio/Footer";
import { projectMap } from "@/data/projects";

export const metadata: Metadata = {
  title: "Research",
  description: "Diploma thesis on vulnerable road-user trajectory prediction.",
};

const thesis = projectMap["diploma-thesis"];

export default function ResearchPage() {
  return (
    <main className="folio clean-portfolio">
      <SiteNav />
      <article className="clean-wrap clean-projects-body">
        <header className="clean-projects-head">
          <p className="clean-label pg-edition">01 / RESEARCH PROGRAMME</p>
          <h1 className="clean-page-title">Research</h1>
          <p className="max-w-3xl text-sm leading-7 text-[var(--clean-muted)]">
            My research explores motion forecasting, perception and decision-making under uncertainty.
          </p>
        </header>

        <div className="pg-research-axis" aria-label="Research themes"><span>01 · Observe</span><span>02 · Predict</span><span>03 · Decide</span><span>04 · Evaluate</span></div>
        <section className="clean-section pg-research-study" aria-labelledby="thesis-project-title">
          <p className="clean-label">Diploma thesis · Completed 2026</p>
          <h2 id="thesis-project-title" className="mt-3 font-serif text-3xl font-semibold">{thesis.title}</h2>
          <p className="mt-4 max-w-3xl text-sm leading-7 text-[var(--clean-muted)]">{thesis.overview}</p>
          <Link className="clean-link mt-5 inline-block" href="/projects/diploma-thesis">Thesis details ↗</Link>
        </section>

        
      </article>
      <Footer />
    </main>
  );
}
