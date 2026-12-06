import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { SiteNav } from "@/components/portfolio/SiteNav";
import { Footer } from "@/components/portfolio/Footer";
import { projectMap } from "@/data/projects";
import { SelectedResearch } from "@/components/portfolio/SelectedResearch";

const thesis = projectMap["safecrossai"];
export const metadata: Metadata = { title: "Projects", description: "Diploma thesis and selected independent robotics research projects." };
const base = process.env.GITHUB_ACTIONS === "true" ? "/personalportfolio" : "";

export default function ProjectsPage() {
  return (
    <main className="folio clean-portfolio">
      <SiteNav />
      <div className="clean-wrap clean-projects-body">
        <header className="clean-projects-head">
          
          <h1 className="clean-page-title">Projects</h1>
          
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
        <SelectedResearch />
      </div>
      <Footer />
    </main>
  );
}
