import { publicThesisSummary } from "@/data/publicThesisSummary";
import { independentProjects, independentProjectSource } from "@/data/independentProjects";
import type { Metadata } from "next";
import { canonical } from "@/lib/siteMetadata";
import Image from "next/image";
import Link from "next/link";
import { SiteNav } from "@/components/portfolio/SiteNav";
import { Footer } from "@/components/portfolio/Footer";


const thesis = publicThesisSummary;
export const metadata: Metadata = { alternates:{canonical:canonical("projects")}, title: "Projects", description: "Completed diploma thesis, independent research and software projects, and an educational robotics simulation." };
const base = process.env.GITHUB_ACTIONS === "true" ? "/personalportfolio" : "";

export default function ProjectsPage() {
  return (
    <main className="folio clean-portfolio pg-inner">
      <SiteNav />
      <div id="main-content" tabIndex={-1} className="clean-wrap clean-projects-body">
        <header className="clean-projects-head">
          
          <p className="clean-label pg-edition">SELECTED WORK</p><h1 className="clean-page-title">Projects</h1>
          <p className="pg-reading-copy">From understanding human motion to exploring intelligent action. Completed academic research, independent projects and the educational simulation are distinct kinds of work connected by that question.</p>
          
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
        <section className="clean-section" aria-labelledby="independent-projects-heading">
          <p className="clean-label">INDEPENDENT WORK</p>
          <h2 id="independent-projects-heading" className="font-serif text-3xl font-semibold">Research &amp; engineering projects</h2>
          <p className="pg-reading-copy">Current documented development and validation scope. Each project has its own evidence record.</p>
          <div className="mt-8 grid gap-x-10 gap-y-8 md:grid-cols-2">
            {independentProjects.map(project=><article key={project.id} id={project.id} className="min-w-0 border-t border-[var(--world-border)] pt-5">
              <p className="clean-label">{project.kind}</p>
              <h3 className="mt-2 font-serif text-2xl font-semibold">{project.title}</h3>
              <p className="pg-reading-copy">{project.topic}</p>
              <p className="pg-reading-copy"><strong>Evidence:</strong> {project.evidence}</p>
              <p className="pg-reading-copy"><strong>Limitations:</strong> {project.limits}</p>
              <a className="clean-link mt-3 inline-flex items-center" href={independentProjectSource(project)} target="_blank" rel="noopener noreferrer" aria-label={project.title+" — source and evidence (opens in a new tab)"}>Source &amp; evidence ↗</a>
            </article>)}
          </div>
        </section>
        <section className="clean-section pg-project-simulation" aria-labelledby="simulation-project-title"><p className="clean-label">INTERACTIVE / EDUCATIONAL SIMULATION</p><h2 id="simulation-project-title">Perception into action</h2><p className="pg-reading-copy">Explore a simulated campus mission linking aerial observations, local ground mapping and a humanoid motion decision. This is separate from completed thesis research and industry work.</p><Link prefetch={false} href="/?view=portfolio#mission-feature-title" className="clean-primary">Enter the robotics world ↗</Link></section>
      </div>
      <Footer journey="projects" />
    </main>
  );
}
