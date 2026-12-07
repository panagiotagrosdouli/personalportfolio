import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { SiteNav } from "@/components/portfolio/SiteNav";
import { Footer } from "@/components/portfolio/Footer";
import { PortfolioMission } from "@/components/portfolio/PortfolioMission";
import { WorldLaunch } from "@/components/portfolio/WorldLaunch";
import { publicResearch } from "@/data/publicResearch";
import { canonicalUrl } from "@/lib/site";

export const metadata: Metadata = {
  title: "Panagiota Grosdouli | Electrical & Computer Engineer",
  description: "Electrical and Computer Engineer, Integrated MEng 2026. Seeking PhD, research and AI engineering opportunities in robotics, machine learning and computer vision.",
  alternates: { canonical: canonicalUrl("/") },
};
const base = process.env.GITHUB_ACTIONS === "true" ? "/personalportfolio" : "";

export default function Home() {
  return (
    <main className="folio clean-portfolio">
      <SiteNav />
      <div className="clean-wrap">
        <section className="clean-intro cinematic-hero pg-narrative-hero">
          <div className="pg-hero-copy">
            <WorldLaunch />
            <p className="clean-label">Hello, I’m</p>
            <h1>Panagiota Grosdouli</h1>
            <p className="clean-lead">Electrical &amp; Computer Engineer</p>
            <p className="pg-narrative-line">I am fascinated by how machines perceive the world, and by the ideas people build from what they see.</p>
            
            <p className="research-intro">I completed my five-year Integrated MEng in Electrical and Computer Engineering at Democritus University of Thrace in 2026. I am interested in how intelligent systems perceive, understand and anticipate the world around them, connecting artificial intelligence, computer vision and robotics with safer autonomous systems.</p>
            <div className="pg-opportunities"><p className="clean-label"><span aria-hidden="true" className="pg-availability-dot"/>Open to opportunities</p><p>I am seeking PhD opportunities, research positions and AI engineering roles in artificial intelligence, machine learning and computer vision. </p></div>
            <div className="pg-sensor-strip" aria-label="Engineering fields"><span>Robotics</span><span>AI</span><span>Machine learning</span><span>Computer vision</span></div>
            <div className="clean-actions">
              <Link className="clean-link" href="/research">Research ↗</Link>
              <Link className="clean-link" href="/projects">Selected projects ↗</Link>
              <Link className="clean-primary" href="/cv">Curriculum vitae <span aria-hidden="true">↗</span></Link>
              <Link className="clean-link" href="/projects/safecrossai">Diploma thesis ↗</Link>
              <Link className="clean-link" href="/creative">Creative work ↗</Link>
              <Link className="clean-link" href="/contact">Contact</Link>
            </div>
          </div>
          <figure className="clean-portrait cinematic-portrait engineer-portrait">
            <Image src={base + "/profile.png"} alt="Portrait of Panagiota Grosdouli" width={1448} height={1086} priority sizes="(max-width: 760px) 90vw, 340px" />
          <div className="pg-portrait-scan" aria-hidden="true"><i/><span className="pg-corner pg-tl"/><span className="pg-corner pg-tr"/><span className="pg-corner pg-bl"/><span className="pg-corner pg-br"/></div>
          </figure>
        </section>
        <div className="pg-chapter-divider" aria-hidden="true"><span>PERCEPTION</span><i/><span>INTELLIGENCE</span><i/><span>CREATION</span></div>
        <section className="clean-section" aria-labelledby="selected-research-heading">
          <div className="clean-section-title"><p className="clean-label">Thesis &amp; independent robotics research</p><h2 id="selected-research-heading">Selected research</h2></div>
          <div className="home-research-list">{publicResearch.map((study, index) => <Link className="home-research-row" href={study.href} key={study.slug}>
            <span className="home-research-number">0{index + 1}</span><div className="home-research-image"><Image src={base + study.image} alt={study.alt} fill sizes="(max-width: 760px) 30vw, 180px" /></div><div className="home-research-copy"><p className="clean-label">{study.label}</p><h3>{study.title}</h3><p>{study.summary}</p><span className="clean-link">Open presentation ↗</span></div>
          </Link>)}</div>
        </section>

        <section className="clean-section home-questions" aria-labelledby="questions-heading"><div className="clean-section-title"><p className="clean-label">Research direction</p><h2 id="questions-heading">Questions I want to explore</h2></div><div className="home-question-grid"><p>How can a system forecast human motion from scene context without hiding uncertainty?</p><p>How should a robot reason about future options when its actions can change the environment?</p><p>How can perception and planning support more understandable, human-centered autonomy?</p></div><Link className="clean-link" href="/research">Read my research interests ↗</Link></section>

        <section className="clean-section clean-experience"><h2 className="font-serif text-3xl font-semibold">Experience</h2><div><h3 className="text-base font-semibold">OZZIE Robotics</h3><p className="mt-1 text-sm text-[var(--clean-muted)]">Robotics and Computer Vision Intern · July–August 2025</p><p className="mt-3 text-sm leading-7 text-[var(--clean-muted)]">Dataset preparation, annotation and evaluation of a YOLO-based semantic segmentation model for an autonomous delivery robot.</p></div></section>

        <PortfolioMission />
        <section className="clean-section home-creative"><p className="clean-label">Beyond engineering</p><h2>Creative work is part of how I see the world.</h2><p>Writing, music and visual ideas sit alongside my technical interests and personal identity.</p><Link className="clean-link" href="/creative">Visit the Creative page ↗</Link></section>

      </div>
      <Footer />
    </main>
  );
}
