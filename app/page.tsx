import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { SiteNav } from "@/components/portfolio/SiteNav";
import { Footer } from "@/components/portfolio/Footer";
import { ExperienceController } from "@/components/portfolio/ExperienceController";
import { DeferredPortfolioRobot } from "@/components/portfolio/DeferredPortfolioRobot";
import { canonical } from "@/lib/siteMetadata";
import { WorldLaunch } from "@/components/portfolio/WorldLaunch";
import { projectMap } from "@/data/projects";

export const metadata: Metadata = {
  title: { absolute: "Panagiota Grosdouli | Electrical & Computer Engineer" },
  alternates:{canonical:canonical()},
  description: "Electrical and Computer Engineer, Integrated MEng 2026. Research and engineering in robotics, machine learning and computer vision.",
};
const base = process.env.GITHUB_ACTIONS === "true" ? "/personalportfolio" : "";
const thesis = projectMap["diploma-thesis"];

export default function Home() {
  return (
    <main className="folio clean-portfolio pg-signature-home">
      <SiteNav />
      <div id="main-content" tabIndex={-1} className="clean-wrap">
        <section id="professional-profile" className="clean-intro cinematic-hero pg-narrative-hero">
          <div className="pg-hero-copy">
            <p className="clean-label pg-edition">ROBOTICS / INTELLIGENT SYSTEMS</p>
            <h1>Panagiota Grosdouli</h1>
            <p className="clean-lead">Electrical &amp; Computer Engineer</p>
            <p className="pg-hero-degree">Integrated MEng · Democritus University of Thrace · 2026</p>
            <p className="research-intro">Trajectory forecasting for vulnerable road users and computer vision for autonomous delivery robots.</p>
            <div className="pg-sensor-strip" aria-label="Engineering fields"><span>Robotics</span><span>Computer vision</span><span>Machine learning</span><span>Autonomous systems</span></div>
            <div className="clean-actions pg-professional-actions" aria-label="Professional links">
              {base?<a className="clean-primary print-hide" href={base+"/media/Panagiota_Grosdouli_CV.pdf"} download>Download CV (PDF) ↗</a>:<Link className="clean-primary" href="/cv">View CV ↗</Link>}
              {base&&<Link className="clean-link" href="/cv">View CV ↗</Link>}
              <Link className="clean-link" href="/projects/diploma-thesis">Diploma thesis ↗</Link>
            </div>
            <div className="pg-hero-social" aria-label="Professional contact">
              <a href="https://www.linkedin.com/in/panagiota-g-b468b0201/" target="_blank" rel="noopener noreferrer">LinkedIn ↗</a>
              <a href="https://github.com/panagiotagrosdouli" target="_blank" rel="noopener noreferrer">GitHub ↗</a>
              <Link href="/contact">Contact ↗</Link>
            </div>
            <div className="pg-experience-choice"><div><p className="clean-label">REPLAY · ROBOTICS SIMULATION</p><p>Simulated campus flight, LiDAR, SLAM and humanoid interaction. Replay the accelerated introduction or explore the full mission at 1×.</p></div><WorldLaunch /></div>
          </div>
          <div className="pg-hero-media">
          
          <figure className="clean-portrait pg-profile-portrait">
            <picture><source type="image/webp" srcSet={`${base}/profile-320.webp 320w, ${base}/profile-480.webp 480w, ${base}/profile-640.webp 640w, ${base}/profile-960.webp 960w, ${base}/profile-1448.webp 1448w`} sizes="(max-width: 480px) calc(100vw - 36px), (max-width: 760px) 440px, (max-width: 1200px) 40vw, 500px"/><Image src={base + "/profile-640.webp"} alt="Portrait of Panagiota Grosdouli" width={640} height={480} loading="eager" fetchPriority="high" /></picture>
            <figcaption className="pg-portrait-caption"><strong>Panagiota Grosdouli</strong><span>Integrated MEng · DUTH, Greece · 2026</span></figcaption>
          </figure>
          <DeferredPortfolioRobot />
          </div>
        </section>
        <dl className="pg-evidence-strip" aria-label="Academic and engineering record">
          <div><dt>Education</dt><dd>Integrated MEng <small>DUTH · 2026</small></dd></div>
          <div><dt>Diploma thesis</dt><dd>10/10 <small>VRU trajectory forecasting</small></dd></div>
          <div><dt>Industry</dt><dd>OZZIE Robotics <small>Computer vision · 2025</small></dd></div>
        </dl>
        <nav className="pg-world-index" aria-label="Explore the portfolio">
          <Link href="/research"><span>01 / RESEARCH</span><strong>Research</strong><small>Diploma thesis overview ↗</small></Link>
          <Link href="/projects/diploma-thesis"><span>02 / DIPLOMA THESIS</span><strong>VRU trajectory prediction</strong><small>Diploma thesis · IMPTC dataset ↗</small></Link>
          <Link href="/about"><span>03 / BACKGROUND</span><strong>Education &amp; experience</strong><small>Professional background ↗</small></Link>
        </nav>
        <section className="clean-section pg-lab-entry" aria-labelledby="lab-entry-title"><div><p className="clean-label">REPRODUCIBLE SIMULATION</p><h2 id="lab-entry-title">Robotics &amp; AI Research Lab</h2><p>Explore the aerial mission, ground SLAM, deterministic numerical experiments and computer vision demonstrations.</p></div><Link className="clean-primary" href="/research#robotics-lab" prefetch={false}>Open research lab ↗</Link></section>

        <section className="clean-section personal-practice" aria-labelledby="practice-heading"><div className="clean-section-title"><h2 id="practice-heading">Technical skills</h2></div><div className="practice-grid"><article><span aria-hidden="true">01</span><h3>Software engineering</h3><p>Python, C/C++, data processing and reproducible development workflows.</p></article><article><span aria-hidden="true">02</span><h3>Machine learning &amp; vision</h3><p>Model development, trajectory forecasting, image segmentation and evaluation.</p></article><article><span aria-hidden="true">03</span><h3>Robotic perception</h3><p>Applying computer vision to scene understanding for autonomous systems.</p></article></div></section>
        <section className="clean-section" aria-labelledby="thesis-heading">
          <div className="clean-section-title"><h2 id="thesis-heading">Diploma thesis</h2></div>
          <Link className="clean-thesis" href="/projects/diploma-thesis">
            <div className="clean-thesis-image"><Image src={base + "/datasets/imptc/sample_01_overview.jpg"} alt="Smart-intersection dataset sample used in the diploma thesis" fill sizes="(max-width: 760px) 90vw, 460px" /></div>
            <div className="clean-thesis-copy">
              <p className="clean-label">2026 · Completed</p>
              <h3>{thesis.title}</h3>
              <p>IMPTC dataset · Pedestrians, cyclists, scooters and motorcycles.</p>
              <div className="pg-evidence-tags"><span>GRU / LSTM</span><span>Transformer / Mamba-inspired SSM</span><span>GCN / MDN</span></div>
              <span className="clean-link">Thesis overview ↗</span>
            </div>
          </Link>
        </section>

        <section className="clean-section clean-experience pg-experience-record"><div><p className="clean-label">INDUSTRY / 2025</p><h2 className="font-serif text-3xl font-semibold">Experience</h2></div><div><h3 className="text-base font-semibold">OZZIE Robotics</h3><p className="mt-1 text-sm text-[var(--clean-muted)]">Robotics and Computer Vision Intern · July–August 2025</p><p className="mt-3 text-sm leading-7 text-[var(--clean-muted)]">Dataset preparation, annotation, training and evaluation of a YOLO-based semantic segmentation model for an autonomous delivery robot. <Link className="clean-link" href="/cv">Experience &amp; CV ↗</Link></p></div></section>

        <section className="clean-section pg-contact-band"><div><p className="clean-label">CONTACT</p><h2>Robotics &amp; computer vision opportunities.</h2><p>Contact me about engineering roles or research collaboration.</p></div><Link href="/contact" className="clean-primary">Get in touch ↗</Link></section>
      </div>
      <Footer />
      <ExperienceController autoStart />
    </main>
  );
}
