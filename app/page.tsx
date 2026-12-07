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
  title: "Panagiota Grosdouli | Electrical & Computer Engineer",
  description: "Electrical and Computer Engineer, Integrated MEng 2026. Research and engineering in robotics, machine learning and computer vision.",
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
            <p className="clean-label pg-edition">INDEPENDENT ENGINEERING &amp; RESEARCH</p>
            <h1>Panagiota Grosdouli</h1>
            <p className="clean-lead">Electrical &amp; Computer Engineer</p>
            <p className="pg-narrative-line">Engineering intelligence for the physical world.</p>
            
            <p className="research-intro">I am an Electrical and Computer Engineer with an Integrated MEng from Democritus University of Thrace (2026). My work brings together machine learning, computer vision and robotic perception.</p>
            <div className="pg-sensor-strip" aria-label="Engineering fields"><span>Robotics</span><span>AI</span><span>Machine learning</span><span>Computer vision</span></div>
            <div className="clean-actions">
              <Link className="clean-primary" href="/projects">Explore technical work <span aria-hidden="true">↗</span></Link>
              <Link className="clean-link" href="/cv">CV ↗</Link>
              <Link className="clean-link" href="/research">Research ↗</Link>
              
              <Link className="clean-link" href="/contact">Contact</Link>
            </div>
            <WorldLaunch />
            <p className="text-xs mt-3 text-[var(--clean-muted)]">Interactive browser simulation · not a hardware experiment</p>
          </div>
          <div className="pg-hero-media">
          <div className="pg-robot-slot"><PortfolioRobot /></div>
          <figure className="clean-portrait pg-profile-portrait">
            <Image src={base + "/profile.png"} alt="Portrait of Panagiota Grosdouli" width={1448} height={1086} priority sizes="(max-width: 760px) 90vw, 420px" />
            <figcaption className="pg-portrait-caption"><strong>Panagiota Grosdouli</strong><span>Integrated MEng · DUTH · 2026</span></figcaption>
          </figure>
          </div>
        </section>
        <nav className="pg-world-index" aria-label="Explore the portfolio">
          <Link href="/research"><span>01 / RESEARCH</span><strong>Understanding uncertainty</strong><small>Trajectory prediction &amp; autonomous navigation ↗</small></Link>
          <Link href="/projects"><span>02 / ENGINEERING</span><strong>From models to systems</strong><small>Selected technical work ↗</small></Link>
          <Link href="/about"><span>03 / BACKGROUND</span><strong>The person behind the work</strong><small>Education &amp; experience ↗</small></Link>
        </nav>
        <section className="clean-section" aria-labelledby="systems-heading">
          <div className="clean-section-title"><h2 id="systems-heading">Intelligence in motion</h2></div>
          <p className="research-intro">My research connects perception, forecasting, planning and feedback control. Each system has different validation requirements.</p>
          <div className="practice-grid">
            {[
              ["01","Perceive","Visual and inertial sensing, localization and estimator health.","aegis-vio"],
              ["02","Predict","Multimodal motion forecasting for vulnerable road users.","safecrossai"],
              ["03","Plan & act","Risk-aware online planning that preserves recovery options.","dynnav"]
            ].map(([number,title,description,slug])=><article key={slug}><span aria-hidden="true">{number}</span><h3>{title}</h3><p>{description}</p><Link className="clean-link" href={"/projects/"+slug}>Technical overview ↗</Link></article>)}
          </div>
        </section>
        <section className="clean-section" aria-labelledby="research-systems-heading">
          <div className="clean-section-title"><h2 id="research-systems-heading">Selected research systems</h2></div>
          <div className="practice-grid">
            {["dynnav","aegis-vio","adaptive-multimodal-slam"].map(slug=>{
              const project=projectMap[slug];
              return <article key={slug}><span>{project.status}</span><h3>{project.shortTitle}</h3><p>{project.objective}</p><p className="text-xs">{project.limitations[0]}</p><Link className="clean-link" href={"/projects/"+slug}>Research details ↗</Link>{project.repositoryUrl&&<p><a className="clean-link" href={project.repositoryUrl}>Source code ↗</a></p>}</article>;
            })}
          </div>
        </section>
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

        <section className="clean-section pg-contact-band"><div><p className="clean-label">Next chapter</p><h2>Research, engineering &amp; collaboration.</h2><p>Explore research, technical projects and professional collaboration.</p></div><Link href="/contact" className="clean-primary">Get in touch ↗</Link></section>
      </div>
      <Footer />
      <RobotIntro />
    </main>
  );
}
