import { publicThesisSummary } from "@/data/publicThesisSummary";
import { publicProfile, professionalTitle, pdfPath } from "@/data/publicProfile";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { SiteNav } from "@/components/portfolio/SiteNav";
import { Footer } from "@/components/portfolio/Footer";
import { ExperienceController } from "@/components/portfolio/ExperienceController";
import { canonical } from "@/lib/siteMetadata";
import { WorldLaunch } from "@/components/portfolio/WorldLaunch";


export const metadata: Metadata = {
  title: { absolute: professionalTitle },
  alternates:{canonical:canonical()},
  description: "Electrical and Computer Engineer, Integrated MEng 2026. Research and engineering in robotics, machine learning and computer vision.",
};
const base = process.env.GITHUB_ACTIONS === "true" ? "/personalportfolio" : "";
const thesis = publicThesisSummary;

export default function Home() {
  return (
    <main className="folio clean-portfolio pg-signature-home">
      <SiteNav />
      <div id="main-content" tabIndex={-1} className="clean-wrap">
        <section id="professional-profile" className="clean-intro cinematic-hero pg-narrative-hero">
          <div className="pg-hero-copy">
            <p className="clean-label pg-edition">ROBOTICS / INTELLIGENT SYSTEMS</p>
            <h1>{publicProfile.name}</h1>
            <p className="clean-lead">{publicProfile.role}</p>
            <p className="pg-hero-degree">{publicProfile.degree} · {publicProfile.university} · {publicProfile.graduation}</p>
            <p className="pg-personal-thesis">{publicProfile.researchStatement}</p>
            <p className="research-intro">I began exploring these questions through computer vision for autonomous delivery robots and my diploma thesis on vulnerable road-user trajectory prediction.</p>
            <div className="pg-sensor-strip" aria-label="Engineering fields"><span>Robotics</span><span>Computer vision</span><span>Machine learning</span><span>Autonomous systems</span></div>
            <div className="clean-actions pg-professional-actions" aria-label="Professional links">
              {base?<a className="clean-primary print-hide" href={base+pdfPath} download>Download CV (PDF) ↗</a>:<Link prefetch={false} className="clean-primary" href="/cv">View CV ↗</Link>}
              {base&&<Link prefetch={false} className="clean-link" href="/cv">View CV ↗</Link>}
              <Link prefetch={false} className="clean-link" href="/projects/diploma-thesis">Diploma thesis ↗</Link>
              <Link prefetch={false} className="clean-link" href="/research">Research methodology ↗</Link>
              <Link prefetch={false} className="clean-link" href="/research#trajectory-lab">Interactive research lab ↗</Link>
            </div>
            <div className="pg-hero-social" aria-label="Professional contact">
              <a href={publicProfile.contact.linkedin} target="_blank" rel="noopener noreferrer">LinkedIn ↗</a>
              <a href={publicProfile.contact.github} target="_blank" rel="noopener noreferrer">GitHub ↗</a>
              <Link prefetch={false} href="/contact">Contact ↗</Link>
            </div>
            <div className="pg-experience-choice"><div><p className="clean-label">FROM PERCEPTION TO AUTONOMOUS INTELLIGENCE</p><p>I use an illustrative robotics mission at DUTH to connect the ideas that interest me: perception, mapping and the decision to move. Explore the story or the full simulation at 1×.</p></div><WorldLaunch /></div>
          </div>
          <div className="pg-hero-media">
          
          <figure className="clean-portrait pg-profile-portrait">
            <picture><source type="image/webp" srcSet={`${base}/profile-320.webp 320w, ${base}/profile-480.webp 480w, ${base}/profile-640.webp 640w, ${base}/profile-960.webp 960w, ${base}/profile-1448.webp 1448w`} sizes="(max-width: 480px) calc(100vw - 36px), (max-width: 760px) 440px, (max-width: 1200px) 40vw, 500px"/><Image src={base + "/profile-640.webp"} alt="Portrait of Panagiota Grosdouli" width={640} height={480} loading="eager" fetchPriority="high" /></picture>
            <figcaption className="pg-portrait-caption"><strong>{publicProfile.name}</strong><span>{publicProfile.degree} · {publicProfile.universityShort}, Greece · {publicProfile.graduation}</span></figcaption>
          </figure>
          </div>
        </section>
        <dl className="pg-evidence-strip" aria-label="Academic and engineering record">
          <div><dt>Education</dt><dd>{publicProfile.degree} <small>{publicProfile.universityShort} · {publicProfile.graduation}</small></dd></div>
          <div><dt>Diploma thesis</dt><dd>{publicProfile.thesisGrade} <small>VRU trajectory forecasting</small></dd></div>
          <div><dt>Industry</dt><dd>{publicProfile.internship.organization} <small>Computer vision · {publicProfile.internship.year}</small></dd></div>
        </dl>
        <section className="pg-engineering-story" aria-labelledby="engineering-story-title">
          <div className="pg-engineering-story-heading"><p className="clean-label">RESEARCH DIRECTION</p><h2 id="engineering-story-title">From perception to autonomous intelligence</h2><p>What interests me is the connection between what a robot observes, what it can infer, and what it should do next.</p></div>
          <ol className="pg-engineering-sequence" aria-label="Engineering concept and research direction">
            <li><span>01 · SIMULATED</span><strong>Aerial perception</strong><p>Range observations and a tentative local map prior.</p></li>
            <li><span>02 · SIMULATED</span><strong>Localization &amp; mapping</strong><p>Ground LiDAR, odometry and pose estimation refine local occupancy.</p></li>
            <li><span>03 · SIMULATED</span><strong>Motion decision &amp; control</strong><p>Observed-free corridor assessment, reduced-order humanoid gait and bounded joint control.</p></li>
            <li data-scope="thesis"><span>04 · DIPLOMA THESIS</span><strong>Motion prediction</strong><p>Forecasting vulnerable road-user trajectories at smart intersections.</p></li>
          </ol>
          <p className="pg-engineering-scope">The first three stages form an illustrative robotics simulation; my diploma thesis is separate completed academic work. I am interested in bringing perception and motion forecasting together to inform safer decisions.</p>
        </section>
        <section className="clean-section personal-practice" aria-labelledby="practice-heading"><div className="clean-section-title"><h2 id="practice-heading">Technical skills</h2></div><div className="practice-grid"><article><span aria-hidden="true">01</span><h3>Software engineering</h3><p>Python, C/C++, data processing and reproducible development workflows.</p></article><article><span aria-hidden="true">02</span><h3>Machine learning &amp; vision</h3><p>Model development, trajectory forecasting, image segmentation and evaluation.</p></article><article><span aria-hidden="true">03</span><h3>Robotic perception</h3><p>Computer vision for scene understanding; interests in localization, mapping and sensor fusion.</p></article></div></section>
        <section className="clean-section" aria-labelledby="thesis-heading">
          <div className="clean-section-title"><h2 id="thesis-heading">Diploma thesis</h2></div>
          <Link prefetch={false} className="clean-thesis" href="/projects/diploma-thesis">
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

        <section className="clean-section clean-experience pg-experience-record"><div><p className="clean-label">INDUSTRY / 2025</p><h2 className="font-serif text-3xl font-semibold">Experience</h2></div><div><h3 className="text-base font-semibold">{publicProfile.internship.organization}</h3><p className="mt-1 text-sm text-[var(--clean-muted)]">{publicProfile.internship.role} · {publicProfile.internship.period}</p><p className="mt-3 text-sm leading-7 text-[var(--clean-muted)]">Dataset preparation, annotation, training and evaluation of a YOLO-based semantic segmentation model for an autonomous delivery robot. <Link prefetch={false} className="clean-link" href="/cv">Experience &amp; CV ↗</Link></p></div></section>

        <section className="clean-section pg-contact-band"><div><p className="clean-label">CONTACT</p><h2>Engineering &amp; research opportunities</h2><p>I welcome conversations about robotics, machine learning, and research that connects perception with safer autonomous motion.</p></div><Link prefetch={false} href="/contact" className="clean-primary">Get in touch ↗</Link></section>
      </div>
      <Footer />
      <ExperienceController />
    </main>
  );
}
