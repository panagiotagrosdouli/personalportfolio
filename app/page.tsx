import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { SiteNav } from "@/components/portfolio/SiteNav";
import { Footer } from "@/components/portfolio/Footer";
import { projectMap } from "@/data/projects";

export const metadata: Metadata = {
  title: "Panagiota Grosdouli — Electrical & Computer Engineer",
  description: "Academic portfolio in machine learning, computer vision and autonomous systems.",
};
const base = process.env.GITHUB_ACTIONS === "true" ? "/personalportfolio" : "";
const thesis = projectMap["safecrossai"];

export default function Home() {
  return (
    <main className="folio clean-portfolio">
      <SiteNav />
      <div className="clean-wrap">
        <section className="clean-intro">
          <div>
            <p className="clean-label">Electrical &amp; Computer Engineer · Integrated MEng</p>
            <h1>Panagiota<br />Grosdouli<span>.</span></h1>
            <p className="clean-lead">My interests lie in machine learning, computer vision and autonomous systems, with a focus on human motion prediction and road safety.</p>
            <p className="clean-affiliation">Democritus University of Thrace</p>
            <div className="clean-actions">
              <Link className="clean-primary" href="/cv">Curriculum vitae <span aria-hidden="true">↗</span></Link>
              <Link className="clean-link" href="/about">About me <span aria-hidden="true">↗</span></Link>
            </div>
          </div>
          <figure className="clean-portrait">
            <Image src={base + "/profile.png"} alt="Portrait of Panagiota Grosdouli" width={1448} height={1086} priority sizes="(max-width: 760px) 90vw, 380px" />
          </figure>
        </section>

        <section className="clean-section" aria-labelledby="thesis-heading">
          <div className="clean-section-title"><p className="clean-label">Academic work</p><h2 id="thesis-heading">Diploma thesis</h2></div>
          <Link className="clean-thesis" href="/projects/safecrossai">
            <div className="clean-thesis-image"><Image src={base + "/datasets/imptc/sample_01_overview.jpg"} alt="Smart-intersection dataset sample used in the diploma thesis" fill sizes="(max-width: 760px) 90vw, 460px" /></div>
            <div className="clean-thesis-copy">
              <p className="clean-label">2026 · Completed</p>
              <h3>{thesis.title}</h3>
              <p>Comparison of deterministic and probabilistic trajectory prediction models for vulnerable road users.</p>
              <span className="clean-link">Read about the thesis ↗</span>
            </div>
          </Link>
        </section>

        <section className="clean-section clean-interests">
          <div className="clean-section-title"><p className="clean-label">Interests</p><h2>Research directions</h2></div>
          <div><p>I am interested in understanding how autonomous systems perceive their environment and predict the motion of people around them.</p><div className="clean-topics"><span>Machine learning</span><span>Computer vision</span><span>Robotics</span><span>Intelligent mobility</span></div></div>
        </section>
        <section className="clean-contact">
          <h2>Get in touch</h2>
          <div><Link href="/contact">Contact ↗</Link><a href="https://github.com/panagiotagrosdouli" target="_blank" rel="noreferrer">GitHub ↗</a><a href="https://www.linkedin.com/in/panagiota-g-b468b0201/" target="_blank" rel="noreferrer">LinkedIn ↗</a></div>
        </section>
      </div>
      <Footer />
    </main>
  );
}
