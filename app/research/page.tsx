import type { Metadata } from "next";
import { canonical } from "@/lib/siteMetadata";
import Link from "next/link";
import { SiteNav } from "@/components/portfolio/SiteNav";
import { Footer } from "@/components/portfolio/Footer";
import { projectMap } from "@/data/projects";
import { publicThesisSummary } from "@/data/publicThesisSummary";

export const metadata: Metadata = { alternates:{canonical:canonical("research")},
  title: "Research",
  description: "Diploma thesis on vulnerable road-user trajectory prediction.",
};

const thesis = projectMap["diploma-thesis"];

export default function ResearchPage() {
  return (
    <main className="folio clean-portfolio">
      <SiteNav />
      <article id="main-content" tabIndex={-1} className="clean-wrap clean-projects-body">
        <header className="clean-projects-head">
          <p className="clean-label pg-edition">01 / DIPLOMA THESIS</p>
          <h1 className="clean-page-title">Research</h1>
        </header>

        <section className="clean-section pg-research-study" aria-labelledby="thesis-project-title">
          <p className="clean-label">Diploma thesis · Completed 2026</p>
          <h2 id="thesis-project-title" className="mt-3 font-serif text-3xl font-semibold">{thesis.title}</h2>
          <p className="mt-4 max-w-3xl text-sm leading-7 text-[var(--clean-muted)]">IMPTC dataset · Pedestrians, cyclists, scooters and motorcycles · Context-aware trajectory forecasting.</p>
          <p className="mt-4 max-w-3xl text-sm leading-7 text-[var(--clean-muted)]">{publicThesisSummary.technicalContribution}</p>
          <Link className="clean-link mt-5 inline-block" href="/projects/diploma-thesis">Thesis details ↗</Link>
        </section>


      </article>
      <Footer />
    </main>
  );
}
