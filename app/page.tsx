import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { SiteNav } from "@/components/portfolio/SiteNav";
import { Footer } from "@/components/portfolio/Footer";
import { RobotIntro } from "@/components/portfolio/RobotIntro";
import { PortfolioRobot } from "@/components/portfolio/PortfolioRobot";
import { WorldLaunch } from "@/components/portfolio/WorldLaunch";
import { projectMap } from "@/data/projects";

export const metadata: Metadata = {
  title: { absolute: "Panagiota Grosdouli | Robotics & AI Research" },
  alternates: { canonical: (process.env.NEXT_PUBLIC_SITE_URL ?? "https://panagiotagrosdouli.github.io/personalportfolio").replace(/\/$/, "") + "/" },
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
            <p className="clean-label">Hello, I’m</p>
            <h1>Panagiota Grosdouli</h1>
            <p className="clean-lead">Electrical &amp; Computer Engineer</p>
            <p className="pg-narrative-line">Perception, prediction and navigation under uncertainty.</p>
            
            <p className="research-intro">Integrated MEng, Democritus University of Thrace (2026). I study how autonomous systems interpret uncertain observations, forecast human motion and preserve safe navigation options.</p>
            <div className="pg-opportunities"><p className="clean-label"><span aria-hidden="true" className="pg-availability-dot"/>Open to opportunities</p><p>Seeking PhD, research and AI engineering opportunities.</p></div>
            <div className="pg-sensor-strip" aria-label="Engineering fields"><span>Robotics</span><span>AI</span><span>Machine learning</span><span>Computer vision</span></div>
            <div className="clean-actions">
              <Link className="clean-primary" href="/research">Explore my research <span aria-hidden="true">↗</span></Link>
              <Link className="clean-link" href="/cv">CV ↗</Link>
              <Link className="clean-link" href="/creative">Creative work ↗</Link>
              <Link className="clean-link" href="/contact">Contact</Link>
            </div>
            <WorldLaunch />
          </div>
          <div className="pg-hero-media">
          <div className="pg-robot-slot"><PortfolioRobot /></div>
          <figure className="clean-portrait pg-profile-portrait">
            <Image src={base + "/profile.png"} alt="Portrait of Panagiota Grosdouli" width={1448} height={1086} priority sizes="(max-width: 760px) 90vw, 340px" />
          </figure>
          </div>
        </section>
        <div className="pg-chapter-divider" aria-hidden="true"><span>PERCEIVE</span><span>PREDICT</span><span>PLAN</span></div>
        <section className="clean-section personal-practice" aria-labelledby="practice-heading"><div className="clean-section-title"><h2 id="practice-heading">What I do</h2></div><div className="practice-grid"><article><span aria-hidden="true">01</span><h3>Software engineering</h3><p>Python, C/C++, data processing and reproducible development workflows.</p></article><article><span aria-hidden="true">02</span><h3>Machine learning &amp; vision</h3><p>Model development, trajectory forecasting, image segmentation and evaluation.</p></article><article><span aria-hidden="true">03</span><h3>Robotic perception</h3><p>Applying computer vision to scene understanding for autonomous systems.</p></article></div></section>
        <section className="clean-section" aria-labelledby="thesis-heading">
          <div className="clean-section-title"><h2 id="thesis-heading">Selected research</h2></div>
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

        <section className="clean-section pg-research-highlight" aria-labelledby="dynnav-heading">
          <div className="pg-case-kicker"><span className="clean-label">02 / Independent research</span><span className="pg-status">Active · Simulation evidence</span></div>
          <h2 id="dynnav-heading" className="font-serif text-3xl font-semibold">DynNav — planning to preserve escape options</h2>
          <p className="pg-case-lead">{projectMap.dynnav.overview}</p>
          <div className="pg-evidence-grid"><div><strong>36/36</strong><span>Static planner requests succeeded</span></div><div><strong>8/8</strong><span>Valid dynamic event trials</span></div><div><strong>n = 1</strong><span>Dynamic commissioning scope</span></div></div>
          <p className="pg-evidence-note">Commissioning evidence, not statistical proof of safety or hardware validation.</p>
          <Link className="clean-link" href="/projects/dynnav">Read the case study ↗</Link>
        </section>

        <section className="clean-section clean-experience"><h2 className="font-serif text-3xl font-semibold">Experience</h2><div><h3 className="text-base font-semibold">OZZIE Robotics</h3><p className="mt-1 text-sm text-[var(--clean-muted)]">Robotics and Computer Vision Intern · July–August 2025</p><p className="mt-3 text-sm leading-7 text-[var(--clean-muted)]">Dataset preparation, annotation and evaluation of a YOLO-based semantic segmentation model for an autonomous delivery robot.</p></div></section>

      </div>
      <Footer />
      <RobotIntro />
    </main>
  );
}
