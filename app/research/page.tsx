import type { Metadata } from "next";
import Link from "next/link";
import { SiteNav } from "@/components/portfolio/SiteNav";
import { Footer } from "@/components/portfolio/Footer";
import { projectMap } from "@/data/projects";

export const metadata: Metadata = {
  title: "Research",
  description: "Research in human-motion forecasting, robotic perception and recoverability-aware navigation.",
};

const selected = [projectMap.safecrossai, projectMap.dynnav];

export default function ResearchPage() {
  return (
    <main className="folio clean-portfolio">
      <SiteNav />
      <article className="clean-wrap clean-projects-body">
        <header className="clean-projects-head">
          <p className="clean-label">Research direction / Autonomous systems</p>
          <h1 className="clean-page-title">Reasoning under uncertainty.</h1>
          <p className="pg-case-lead">My research connects prediction about people with planning that preserves a robot’s options. I am interested in transparent evaluation and autonomy that remains reliable when observations or routes change.</p>
          <div className="pg-research-flow" aria-label="Research themes"><div><span>01</span><strong>Perceive</strong><p>Extract meaningful observations from a changing environment.</p></div><div><span>02</span><strong>Predict</strong><p>Forecast human motion and represent uncertainty.</p></div><div><span>03</span><strong>Plan</strong><p>Account for risk and recoverability before committing to a route.</p></div></div>
        </header>
        {selected.map((project, index) => (
          <section className="clean-section pg-research-highlight" key={project.slug} aria-labelledby={project.slug + "-title"}>
            <div className="pg-case-kicker"><p className="clean-label">0{index + 1} / {project.year}</p><span className="pg-status">{project.status}</span></div>
            <h2 id={project.slug + "-title"} className="font-serif text-3xl font-semibold">{project.title}</h2>
            <p className="pg-case-lead">{project.overview}</p>
            <h3 className="pg-mini-heading">Scientific question</h3><p className="pg-case-lead">{project.scientificQuestion}</p>
            <div className="pg-tag-list">{project.methodology.map(method => <span key={method}>{method}</span>)}</div>
            <div className="clean-actions"><Link className="clean-primary" href={"/projects/" + project.slug}>Read case study ↗</Link>{project.repositoryUrl && <a className="clean-link" href={project.repositoryUrl} target="_blank" rel="noreferrer">Source repository ↗</a>}</div>
          </section>
        ))}
        <section className="clean-section"><p className="clean-label">Research opportunities</p><h2 className="font-serif text-3xl font-semibold">Build reliable systems together.</h2><p className="pg-case-lead">I am seeking opportunities to contribute to robotics, machine learning and computer vision research.</p><div className="clean-actions"><Link className="clean-primary" href="/contact">Get in touch ↗</Link><Link className="clean-link" href="/cv">Curriculum vitae ↗</Link></div></section>
      </article>
      <Footer />
    </main>
  );
}
