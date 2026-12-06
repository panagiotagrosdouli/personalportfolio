import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { SiteNav } from "@/components/portfolio/SiteNav";
import { Footer } from "@/components/portfolio/Footer";
import { projectMap } from "@/data/projects";

export const metadata: Metadata = {
  title: "Panagiota Grosdouli — Electrical & Computer Engineer",
  description: "Personal website of Panagiota Grosdouli, electrical and computer engineer and founder of EYLO AI.",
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
            <p className="clean-label">Hello, I’m</p>
            <h1>Panagiota Grosdouli</h1>
            <p className="clean-lead">Electrical &amp; Computer Engineer</p>
            
            <p className="research-intro">I graduated from Democritus University of Thrace in 2026. My background is in software, machine learning and computer vision, with hands-on experience in robotic perception. I also founded EYLO AI and enjoy writing fiction and making music.</p>
            <div className="clean-actions">
              <Link className="clean-primary" href="/cv">Curriculum vitae <span aria-hidden="true">↗</span></Link>
              <Link className="clean-link" href="/creative">Creative work ↗</Link>
              <Link className="clean-link" href="/contact">Contact</Link>
            </div>
          </div>
          <figure className="clean-portrait cinematic-portrait engineer-portrait">
            <Image src={base + "/profile.png"} alt="Portrait of Panagiota Grosdouli" width={1448} height={1086} priority sizes="(max-width: 760px) 90vw, 340px" />
          </figure>
        </section>
        <section className="personal-motion" aria-label="Decorative animated illustration"><img src={base + "/engineering-loop.svg"} alt="" width="840" height="180" /></section>

        <section className="clean-section" aria-labelledby="thesis-heading">
          <div className="clean-section-title"><h2 id="thesis-heading">Diploma thesis</h2></div>
          <Link className="clean-thesis" href="/projects/safecrossai">
            <div className="clean-thesis-image"><Image src={base + "/datasets/imptc/sample_01_overview.jpg"} alt="Smart-intersection dataset sample used in the diploma thesis" fill sizes="(max-width: 760px) 90vw, 460px" /></div>
            <div className="clean-thesis-copy">
              <p className="clean-label">2026 · Completed</p>
              <h3>{thesis.title}</h3>
              <p>Comparison of deterministic and probabilistic trajectory forecasting models, multimodal context ablations and temporal sampling (3–20 Hz). Evaluation: ADE, FDE and NLL.</p>
              <span className="clean-link">Thesis overview ↗</span>
            </div>
          </Link>
        </section>

        <section className="clean-section clean-experience"><h2 className="font-serif text-3xl font-semibold">Experience</h2><div><h3 className="text-base font-semibold">OZZIE Robotics</h3><p className="mt-1 text-sm text-[var(--clean-muted)]">Robotics and Computer Vision Intern · July–August 2025</p><p className="mt-3 text-sm leading-7 text-[var(--clean-muted)]">Dataset preparation, annotation and evaluation of a YOLO-based semantic segmentation model for an autonomous delivery robot.</p></div></section>

      </div>
      <Footer />
    </main>
  );
}
