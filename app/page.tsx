import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { SiteNav } from "@/components/portfolio/SiteNav";
import { Footer } from "@/components/portfolio/Footer";
import { projectMap } from "@/data/projects";
import { CreativeWork } from "@/components/portfolio/CreativeWork";
import { EngineeringMotion } from "@/components/portfolio/EngineeringMotion";

export const metadata: Metadata = {
  title: "Panagiota Grosdouli — Electrical & Computer Engineer",
  description: "Academic research portfolio in robotics, reliable autonomy, trajectory prediction and uncertainty-aware estimation.",
};
const base = process.env.GITHUB_ACTIONS === "true" ? "/personalportfolio" : "";
const thesis = projectMap["safecrossai"];

export default function Home() {
  return (
    <main className="folio clean-portfolio">
      <SiteNav />
      <div className="clean-wrap">
        <section className="clean-intro cinematic-hero">
          <div>
            <p className="clean-label">Electrical &amp; Computer Engineer · Integrated MEng</p>
            <h1>Panagiota Grosdouli</h1>
            <p className="clean-lead">Electrical & computer engineering.\nFrom ideas to intelligent systems.</p>
            
            <p className="research-intro">I am an Electrical and Computer Engineer (Integrated MEng, 2026) from Democritus University of Thrace, with a background in machine learning, computer vision and robotics. I enjoy turning complex ideas into meaningful technology.</p>
            <div className="clean-actions">
              <Link className="clean-primary" href="/cv">Curriculum vitae <span aria-hidden="true">↗</span></Link>
              <Link className="clean-link" href="/research">Research ↗</Link>
              <Link className="clean-link" href="/contact">Contact</Link>
            </div>
          </div>
          <figure className="clean-portrait cinematic-portrait engineer-portrait">
            <Image src={base + "/profile.png"} alt="Portrait of Panagiota Grosdouli" width={1448} height={1086} priority sizes="(max-width: 760px) 90vw, 340px" />
          </figure>
        </section>

        <div className="engineering-band"><div><p className="clean-label">Engineering mindset</p><h2>From signals<br />to systems.</h2><p>Curiosity, rigorous thinking and creative problem-solving.</p></div><EngineeringMotion /></div>
        <section className="personal-facts" aria-label="Academic highlights"><div><strong>Integrated MEng</strong><span>Electrical &amp; Computer Engineering</span></div><div><strong>2026</strong><span>Democritus University of Thrace</span></div><div><strong>10/10</strong><span>Diploma thesis grade</span></div></section>
        <section className="clean-section" aria-labelledby="thesis-heading">
          <div className="clean-section-title"><h2 id="thesis-heading">Diploma thesis</h2></div>
          <Link className="clean-thesis" href="/projects/safecrossai">
            <div className="clean-thesis-image"><Image src={base + "/datasets/imptc/sample_01_overview.jpg"} alt="Smart-intersection dataset sample used in the diploma thesis" fill sizes="(max-width: 760px) 90vw, 460px" /></div>
            <div className="clean-thesis-copy">
              <p className="clean-label">2026 · Completed</p>
              <h3>{thesis.title}</h3>
              <p>Comparison of deterministic and probabilistic trajectory forecasting models, multimodal context ablations and temporal sampling (3–20 Hz). Evaluation: ADE, FDE and NLL. Thesis grade: 10/10.</p>
              <span className="clean-link">Thesis overview ↗</span>
            </div>
          </Link>
        </section>

        <section className="clean-section clean-experience"><h2 className="font-serif text-3xl font-semibold">Experience</h2><div><h3 className="text-base font-semibold">OZZIE Robotics</h3><p className="mt-1 text-sm text-[var(--clean-muted)]">Robotics and Computer Vision Intern · July–August 2025</p><p className="mt-3 text-sm leading-7 text-[var(--clean-muted)]">Dataset preparation, annotation and evaluation of a YOLO-based semantic segmentation model for an autonomous delivery robot.</p></div></section>
        <CreativeWork />
      </div>
      <Footer />
    </main>
  );
}
