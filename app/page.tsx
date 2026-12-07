import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { SiteNav } from "@/components/portfolio/SiteNav";
import { Footer } from "@/components/portfolio/Footer";
import { RobotIntro } from "@/components/portfolio/RobotIntro";
import { PortfolioMission } from "@/components/portfolio/PortfolioMission";
import { WorldLaunch } from "@/components/portfolio/WorldLaunch";
import { projectMap } from "@/data/projects";

export const metadata: Metadata = {
  title: "Panagiota Grosdouli | Electrical & Computer Engineer",
  description: "Electrical and Computer Engineer, Integrated MEng 2026. Seeking PhD, research and AI engineering opportunities in robotics, machine learning and computer vision.",
};
const base = process.env.GITHUB_ACTIONS === "true" ? "/personalportfolio" : "";
const thesis = projectMap["safecrossai"];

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
            
            <p className="research-intro">I completed my five-year Integrated MEng in Electrical and Computer Engineering at Democritus University of Thrace in 2026. My background combines artificial intelligence, machine learning and computer vision, with hands-on experience in robotic perception.</p>
            <div className="pg-opportunities"><p className="clean-label"><span aria-hidden="true" className="pg-availability-dot"/>Open to opportunities</p><p>I am seeking PhD opportunities, research positions and AI engineering roles in artificial intelligence, machine learning and computer vision. </p></div>
            <div className="pg-sensor-strip" aria-label="Engineering fields"><span>Robotics</span><span>AI</span><span>Machine learning</span><span>Computer vision</span></div>
            <div className="clean-actions">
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
        <PortfolioMission />
        <section className="pg-lab-invite"><div><p className="clean-label">BEYOND PERCEPTION / INTERACTIVE RESEARCH</p><h2>From observation to experiment.</h2><p>Explore trajectory forecasting, navigation, SLAM and learned perception through interactive, reproducible demonstrations.</p></div><Link className="clean-primary" href="/labs">Enter the laboratories ↗</Link></section>
        <section className="clean-section personal-practice" aria-labelledby="practice-heading"><div className="clean-section-title"><h2 id="practice-heading">What I do</h2></div><div className="practice-grid"><article><span aria-hidden="true">01</span><h3>Software engineering</h3><p>Python, C/C++, data processing and reproducible development workflows.</p></article><article><span aria-hidden="true">02</span><h3>Machine learning &amp; vision</h3><p>Model development, trajectory forecasting, image segmentation and evaluation.</p></article><article><span aria-hidden="true">03</span><h3>Robotic perception</h3><p>Applying computer vision to scene understanding for autonomous systems.</p></article></div></section>
        <section className="clean-section" aria-labelledby="thesis-heading">
          <div className="clean-section-title"><h2 id="thesis-heading">Diploma thesis</h2></div>
          <Link className="clean-thesis" href="/projects/safecrossai">
            <div className="clean-thesis-image"><Image src={base + "/datasets/imptc/sample_01_overview.jpg"} alt="Smart-intersection dataset sample used in the diploma thesis" fill sizes="(max-width: 760px) 90vw, 460px" /></div>
            <div className="clean-thesis-copy">
              <p className="clean-label">2026 · Completed</p>
              <h3>{thesis.title}</h3>
              <p>Predicting how pedestrians and cyclists move through smart intersections to support safer autonomous driving.</p>
              <span className="clean-link">Thesis overview ↗</span>
            </div>
          </Link>
        </section>

        <section className="clean-section clean-experience"><h2 className="font-serif text-3xl font-semibold">Experience</h2><div><h3 className="text-base font-semibold">OZZIE Robotics</h3><p className="mt-1 text-sm text-[var(--clean-muted)]">Robotics and Computer Vision Intern · July–August 2025</p><p className="mt-3 text-sm leading-7 text-[var(--clean-muted)]">Dataset preparation, annotation and evaluation of a YOLO-based semantic segmentation model for an autonomous delivery robot.</p></div></section>

      </div>
      <Footer />
      <RobotIntro />
    </main>
  );
}
