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
            <p className="clean-label pg-edition">THE WORLD OF PANAGIOTA <span> / </span> ENGINEERING PORTFOLIO</p>
            <h1>Panagiota Grosdouli</h1>
            <p className="clean-lead">Electrical &amp; Computer Engineer</p>
            <p className="pg-narrative-line">Exploring how intelligent systems perceive, predict and navigate an uncertain world.</p>
            
            <p className="research-intro">I completed my five-year Integrated MEng in Electrical and Computer Engineering at Democritus University of Thrace in 2026. My background combines artificial intelligence, machine learning and computer vision, with hands-on experience in robotic perception.</p>
            <div className="pg-opportunities"><p className="clean-label"><span aria-hidden="true" className="pg-availability-dot"/>Open to opportunities</p><p>I am seeking PhD opportunities, research positions and AI engineering roles in artificial intelligence, machine learning and computer vision. </p></div>
            <div className="pg-sensor-strip" aria-label="Engineering fields"><span>Robotics</span><span>AI</span><span>Machine learning</span><span>Computer vision</span></div>
            <div className="clean-actions">
              <Link className="clean-primary" href="/cv">Curriculum vitae <span aria-hidden="true">↗</span></Link>
              <Link className="clean-link" href="/research">Research ↗</Link>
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
        <nav className="pg-world-index" aria-label="Explore the portfolio">
          <Link href="/research"><span>01 / RESEARCH</span><strong>Understanding uncertainty</strong><small>Trajectory prediction &amp; autonomous navigation ↗</small></Link>
          <Link href="/projects"><span>02 / ENGINEERING</span><strong>From models to systems</strong><small>Selected technical work ↗</small></Link>
          <Link href="/about"><span>03 / BACKGROUND</span><strong>The person behind the work</strong><small>Education &amp; experience ↗</small></Link>
        </nav>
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

        <section className="clean-section pg-feature-dynnav" aria-labelledby="dynnav-home">
          <div><p className="clean-label">Independent robotics research · 2025–present</p><h2 id="dynnav-home">{projectMap["dynnav"].shortTitle}</h2><p>{projectMap["dynnav"].overview}</p><Link className="clean-link" href="/research">Explore the research ↗</Link></div>
          <figure className="pg-science-figure"><svg viewBox="0 0 360 200" role="img" aria-label="Conceptual navigation diagram showing a blocked direct route and a recoverable alternative"><defs><pattern id="navgrid" width="20" height="20" patternUnits="userSpaceOnUse"><path d="M20 0H0V20" fill="none" stroke="currentColor" strokeOpacity=".12"/></pattern></defs><rect width="360" height="200" fill="url(#navgrid)"/><rect x="151" y="58" width="65" height="90" rx="4" fill="currentColor" opacity=".14"/><path d="M55 108H302" stroke="currentColor" strokeWidth="2" strokeDasharray="5 6" opacity=".45"/><path d="M55 108Q103 27 150 36H226Q264 36 302 108" fill="none" stroke="var(--teal)" strokeWidth="3"/><circle cx="55" cy="108" r="8" fill="var(--teal)"/><circle cx="302" cy="108" r="9" fill="none" stroke="var(--teal)" strokeWidth="2"/><text x="20" y="185" fill="currentColor" fontSize="10">CONCEPTUAL ROUTE / NOT EXPERIMENTAL DATA</text></svg><figcaption>Illustration of navigation alternatives around an obstacle.</figcaption></figure>
        </section>
        <section className="clean-section pg-campus-provenance" aria-labelledby="campus-source"><div><p className="clean-label">Place &amp; provenance</p><h2 id="campus-source">Where it began: Kimmeria, Xanthi.</h2><p>The opening scene uses approximate building masses based on the official department site plan, with façade details informed by campus photographs. The flight and courtyard SLAM are synthetic demonstrations, not recorded campus experiments or a surveyed digital twin.</p><a className="clean-link" href="https://www.ee.duth.gr/en/the-department/facilities/" target="_blank" rel="noreferrer">Official department facilities ↗</a></div><div className="pg-campus-facts"><span><strong>Building A</strong>Teaching &amp; administration · two floors</span><span><strong>Building B</strong>Offices &amp; workspaces · two floors</span><a className="clean-link" href="https://www.ee.duth.gr/wp-content/uploads/diataksi_ktiriwn_tmimatos.jpg" target="_blank" rel="noreferrer">Official site plan ↗</a></div></section>
        <section className="clean-section clean-experience"><h2 className="font-serif text-3xl font-semibold">Experience</h2><div><h3 className="text-base font-semibold">OZZIE Robotics</h3><p className="mt-1 text-sm text-[var(--clean-muted)]">Robotics and Computer Vision Intern · July–August 2025</p><p className="mt-3 text-sm leading-7 text-[var(--clean-muted)]">Dataset preparation, annotation and evaluation of a YOLO-based semantic segmentation model for an autonomous delivery robot.</p></div></section>

        <section className="clean-section pg-contact-band"><div><p className="clean-label">Next chapter</p><h2>Research, engineering &amp; collaboration.</h2><p>Open to PhD opportunities, research positions and AI engineering roles.</p></div><Link href="/contact" className="clean-primary">Get in touch ↗</Link></section>
      </div>
      <Footer />
      <RobotIntro />
    </main>
  );
}
