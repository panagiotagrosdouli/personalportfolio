import { publicThesisSummary } from "@/data/publicThesisSummary";
import type { Metadata } from "next";
import { canonical } from "@/lib/siteMetadata";
import Image from "next/image";
import Link from "next/link";
import { SiteNav } from "@/components/portfolio/SiteNav";
import { Footer } from "@/components/portfolio/Footer";


const thesis = publicThesisSummary;
export const metadata: Metadata = { alternates:{canonical:canonical("projects")}, title: "Projects", description: "Diploma thesis on vulnerable road-user trajectory prediction." };
const base = process.env.GITHUB_ACTIONS === "true" ? "/personalportfolio" : "";

export default function ProjectsPage() {
  return (
    <main className="folio clean-portfolio pg-inner">
      <SiteNav />
      <div id="main-content" tabIndex={-1} className="clean-wrap clean-projects-body">
        <header className="clean-projects-head">
          
          <p className="clean-label pg-edition">SELECTED WORK</p><h1 className="clean-page-title">Projects</h1>
          <p className="pg-reading-copy">From understanding human motion to exploring intelligent action. My completed academic research and the educational simulation are distinct kinds of work connected by that question.</p>
          
        </header>
        <section className="clean-section" aria-label="Diploma thesis">
          <Link prefetch={false} className="clean-thesis" href="/projects/diploma-thesis">
            <div className="clean-thesis-image">
              <Image src={base + "/datasets/imptc/sample_01_overview.jpg"} alt="Smart-intersection dataset sample used in the diploma thesis" fill sizes="(max-width: 760px) 90vw, 460px" />
            </div>
            <div className="clean-thesis-copy">
              <p className="clean-label">Diploma thesis · 2026</p>
              <h2 className="thesis-card-title">{thesis.title}</h2>
              <p>IMPTC dataset · Pedestrians, cyclists, scooters and motorcycles.</p><div className="pg-evidence-tags"><span>Trajectory forecasting</span><span>Context-aware models</span><span>Probabilistic prediction</span></div>
              <span className="clean-link">Thesis overview ↗</span>
            </div>
          </Link>
        </section>
        <section className="clean-section pg-project-simulation" aria-labelledby="simulation-project-title"><p className="clean-label">INTERACTIVE / EDUCATIONAL SIMULATION</p><h2 id="simulation-project-title">DUTH Campus Mission</h2><p className="pg-reading-copy">A browser-based 3D simulation inspired by campus-walk experiences: aerial survey, ground mapping and a humanoid handoff inside a photo-informed reconstruction of the DUTH campus in Xanthi.</p><div className="clean-actions"><Link prefetch={false} href="/projects/duth-campus-simulation" className="clean-primary">Open the simulation case study ↗</Link><Link prefetch={false} href="/?view=portfolio#mission-feature-title" className="clean-link">Enter the robotics world ↗</Link></div></section>
      </div>
      <Footer journey="projects" />
    </main>
  );
}
