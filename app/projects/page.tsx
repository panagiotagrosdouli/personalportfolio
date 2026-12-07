import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { SiteNav } from "@/components/portfolio/SiteNav";
import { Footer } from "@/components/portfolio/Footer";
import { projectMap } from "@/data/projects";

const thesis = projectMap["safecrossai"];
const dynnav = projectMap["dynnav"];
export const metadata: Metadata = { title: "Projects", description: "Diploma thesis and DynNav — selected research in prediction and autonomous navigation." };
const base = process.env.GITHUB_ACTIONS === "true" ? "/personalportfolio" : "";

export default function ProjectsPage() {
  return (
    <main className="folio clean-portfolio pg-inner">
      <SiteNav />
      <div className="clean-wrap clean-projects-body">
        <header className="clean-projects-head">
          
          <p className="clean-label pg-edition">02 / SELECTED ENGINEERING</p><h1 className="clean-page-title">From questions to engineering.</h1><p>Two research projects, with distinct questions, methods and evidence.</p>
          
        </header>
        <section className="clean-section" aria-label="Diploma thesis">
          <Link className="clean-thesis" href="/projects/safecrossai">
            <div className="clean-thesis-image">
              <Image src={base + "/datasets/imptc/sample_01_overview.jpg"} alt="Smart-intersection dataset sample used in the diploma thesis" fill sizes="(max-width: 760px) 90vw, 460px" />
            </div>
            <div className="clean-thesis-copy">
              <p className="clean-label">Diploma thesis · 2026</p>
              <h2 className="thesis-card-title">{thesis.title}</h2>
              <p>Comparison of deterministic and probabilistic trajectory prediction models for vulnerable road users.</p>
              <span className="clean-link">Thesis overview ↗</span>
            </div>
          </Link>
        </section>
        <section className="clean-section pg-project-feature" aria-label="DynNav">
          <p className="clean-label">Independent robotics research · 2025–present</p>
          <h2 className="thesis-card-title">{dynnav.title}</h2>
          <p className="mt-4 max-w-3xl text-sm leading-7 text-[var(--clean-muted)]">{dynnav.overview}</p>
          <Link href="/research" className="clean-link mt-5 mr-6 inline-block">Research context ↗</Link><a className="clean-link mt-5 inline-block" href={dynnav.repositoryUrl} target="_blank" rel="noreferrer">DynNav repository ↗</a>
        </section>
      </div>
      <Footer />
    </main>
  );
}
