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
      <div className="clean-wrap">
        <section id="professional-profile" className="clean-intro cinematic-hero pg-narrative-hero">
          <div className="pg-hero-copy">
            <p className="clean-label pg-edition">ROBOTICS / INTELLIGENT SYSTEMS</p>
            <h1>Panagiota Grosdouli</h1>
            <p className="clean-lead">Electrical &amp; Computer Engineer</p>
            <p className="pg-narrative-line">Perception. Prediction.<br/>Human-aware autonomy.</p>
            
            <p className="research-intro">I work at the intersection of robotics, machine learning and computer vision, with a focus on understanding dynamic environments and predicting human motion. Five-year Integrated MEng, Democritus University of Thrace (DUTH), 2026.</p>
            <div className="pg-sensor-strip" aria-label="Engineering fields"><span>Robotics</span><span>AI</span><span>Machine learning</span><span>Computer vision</span></div>
            <div className="clean-actions"><Link className="clean-primary" href="/projects/diploma-thesis">Explore my diploma thesis <span aria-hidden="true">↗</span></Link>
              <Link className="clean-link" href="/cv">View CV ↗</Link>
              {base&&<a className="clean-link print-hide" href={base+"/media/Panagiota_Grosdouli_CV.pdf"} download>Download CV (PDF) ↗</a>}
              
              
              <Link className="clean-link" href="/contact">Contact</Link>
            </div>
            <div className="pg-experience-choice"><div><p className="clean-label">PROFESSIONAL MODE · DEFAULT</p><p>Read the thesis, CV and experience without starting 3D.</p></div><div><p className="clean-label">IMMERSIVE MODE · OPTIONAL</p><WorldLaunch /><p>Simulated campus flight, LiDAR, SLAM and humanoid. Approximate campus geometry; not a measured digital twin.</p></div></div>
          </div>
          <div className="pg-hero-media">
          
          <figure className="clean-portrait pg-profile-portrait">
            <picture><source type="image/webp" srcSet={`${base}/profile-480.webp 480w, ${base}/profile-960.webp 960w, ${base}/profile-1448.webp 1448w`} sizes="(max-width: 760px) 90vw, 420px"/><Image src={base + "/profile.png"} alt="Portrait of Panagiota Grosdouli" width={1448} height={1086} loading="eager" fetchPriority="high" sizes="(max-width: 760px) 90vw, 420px" /></picture>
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
          <Link href="/research"><span>01 / RESEARCH</span><strong>Intelligence under uncertainty</strong><small>Scientific questions &amp; methods ↗</small></Link>
          <Link href="/projects/diploma-thesis"><span>02 / DIPLOMA THESIS</span><strong>Predicting motion, improving safety</strong><small>Trajectory forecasting at smart intersections ↗</small></Link>
          <Link href="/about"><span>03 / BACKGROUND</span><strong>The person behind the work</strong><small>Education &amp; experience ↗</small></Link>
        </nav>

        <section className="clean-section personal-practice" aria-labelledby="practice-heading"><div className="clean-section-title"><h2 id="practice-heading">The disciplines behind robotics</h2></div><div className="practice-grid"><article><span aria-hidden="true">01</span><h3>Software engineering</h3><p>Python, C/C++, data processing and reproducible development workflows.</p></article><article><span aria-hidden="true">02</span><h3>Machine learning &amp; vision</h3><p>Model development, trajectory forecasting, image segmentation and evaluation.</p></article><article><span aria-hidden="true">03</span><h3>Robotic perception</h3><p>Applying computer vision to scene understanding for autonomous systems.</p></article></div></section>
        <section className="clean-section" aria-labelledby="thesis-heading">
          <div className="clean-section-title"><h2 id="thesis-heading">Diploma thesis</h2></div>
          <Link className="clean-thesis" href="/projects/diploma-thesis">
            <div className="clean-thesis-image"><Image src={base + "/datasets/imptc/sample_01_overview.jpg"} alt="Smart-intersection dataset sample used in the diploma thesis" fill sizes="(max-width: 760px) 90vw, 460px" /></div>
            <div className="clean-thesis-copy">
              <p className="clean-label">2026 · Completed</p>
              <h3>{thesis.title}</h3>
              <p>Comparing deterministic and probabilistic trajectory forecasting for vulnerable road users, using motion history and multimodal scene context.</p>
              <div className="pg-evidence-tags"><span>GRU / LSTM</span><span>Transformer / Mamba</span><span>GCN / MDN</span></div>
              <span className="clean-link">Thesis overview ↗</span>
            </div>
          </Link>
        </section>

        <section className="clean-section clean-experience pg-experience-record"><div><p className="clean-label">INDUSTRY / 2025</p><h2 className="font-serif text-3xl font-semibold">Experience</h2></div><div><h3 className="text-base font-semibold">OZZIE Robotics</h3><p className="mt-1 text-sm text-[var(--clean-muted)]">Robotics and Computer Vision Intern · July–August 2025</p><p className="mt-3 text-sm leading-7 text-[var(--clean-muted)]">Dataset preparation, annotation, training and evaluation of a YOLO-based semantic segmentation model for an autonomous delivery robot. <Link className="clean-link" href="/cv">Experience &amp; CV ↗</Link></p></div></section>

        <section className="clean-section pg-contact-band"><div><p className="clean-label">Next chapter</p><h2>Building intelligence for the physical world.</h2><p>I welcome conversations about robotics, perception, autonomous systems and scientific collaboration.</p></div><Link href="/contact" className="clean-primary">Get in touch ↗</Link></section>
      </div>
      <Footer />
      <ExperienceController />
    </main>
  );
}
