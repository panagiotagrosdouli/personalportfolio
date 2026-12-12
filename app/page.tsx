import { publicProfile, professionalTitle, pdfPath } from "@/data/publicProfile";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { SiteNav } from "@/components/portfolio/SiteNav";
import { Footer } from "@/components/portfolio/Footer";
import { ExperienceController } from "@/components/portfolio/ExperienceController";
import { canonical } from "@/lib/siteMetadata";
import { WorldLaunch } from "@/components/portfolio/WorldLaunch";
import { publicThesisSummary } from "@/data/publicThesisSummary";


export const metadata: Metadata = {
  title: { absolute: professionalTitle },
  alternates:{canonical:canonical()},
  description: "Electrical and Computer Engineer, Integrated MEng 2026. Research and engineering in robotics, machine learning and computer vision.",
};
const base = process.env.GITHUB_ACTIONS === "true" ? "/personalportfolio" : "";

// Keep the preload and picture source identical so the browser selects a single
// responsive portrait; no lower-resolution placeholder or duplicate fallback URL.
const portraitSrcSet = `${base}/profile-320.webp 320w, ${base}/profile-480.webp 480w, ${base}/profile-640.webp 640w, ${base}/profile-800.webp 800w, ${base}/profile-960.webp 960w, ${base}/profile-1448.webp 1448w`;
// Match the actual editorial grid, including its compact mobile portrait.
const portraitSizes = "(max-width: 350px) 78px, (max-width: 600px) 104px, (max-width: 760px) 420px, (max-width: 1200px) 40vw, 480px";

export default function Home() {
  return (
    <main className="folio clean-portfolio pg-signature-home">
      <link rel="preload" as="image" type="image/webp" imageSrcSet={portraitSrcSet} imageSizes={portraitSizes} fetchPriority="high" />
      <SiteNav />
      <div id="main-content" tabIndex={-1} className="clean-wrap">
        <section id="professional-profile" className="clean-intro cinematic-hero pg-narrative-hero">
          <div className="pg-hero-copy">
            <p className="pg-identity-kicker"><span aria-hidden="true"/> ELECTRICAL &amp; COMPUTER ENGINEERING / 2026</p>
            <h1>{publicProfile.name}</h1>
            <p className="clean-lead">{publicProfile.role}</p>
            <p className="pg-hero-degree">{publicProfile.degree} · {publicProfile.university} · {publicProfile.graduation}</p>
            <p className="pg-personal-thesis">From perception<br className="pg-desktop-break"/> to intelligent action.</p>
            <div className="clean-actions pg-professional-actions" aria-label="Professional links">
              {base?<a className="clean-primary print-hide" href={base+pdfPath} download>Download CV (PDF) ↗</a>:<Link prefetch={false} className="clean-primary" href="/cv">View CV ↗</Link>}
              {base&&<Link prefetch={false} className="clean-link" href="/cv">View CV ↗</Link>}
              <Link prefetch={false} className="clean-link" href="/projects/diploma-thesis">Diploma thesis ↗</Link>
              <Link prefetch={false} className="clean-link" href="/research">Research ↗</Link>
            </div>
            <p className="pg-identity-summary">From electrical and computer engineering at DUTH to robotic vision in industry and human-motion forecasting in my diploma thesis. My research interests connect perception, prediction and decisions under uncertainty. <Link prefetch={false} href="/about" className="pg-inline-link">My journey ↗</Link></p><a className="pg-mission-anchor" href="#mission-feature-title">Explore the interactive engineering story <span aria-hidden="true">↓</span></a>
            <div className="pg-hero-social" aria-label="Professional contact">
              <a href={publicProfile.contact.linkedin} target="_blank" rel="noopener noreferrer">LinkedIn ↗</a>
              <a href={publicProfile.contact.github} target="_blank" rel="noopener noreferrer">GitHub ↗</a>
              <Link prefetch={false} href="/contact">Contact ↗</Link>
            </div>
          </div>
          <div className="pg-hero-media">
          
          <figure className="clean-portrait pg-profile-portrait">
            <picture><source type="image/webp" srcSet={portraitSrcSet} sizes={portraitSizes}/><Image src={base + "/profile-640.webp"} alt="Portrait of Panagiota Grosdouli" width={640} height={480} loading="eager" fetchPriority="high" /></picture>
            <figcaption className="pg-portrait-credit"><span>PG / 01</span><span>Engineer · Research interests in autonomy</span></figcaption>
          </figure>
          </div>
          
        </section>
        <section className="pg-mission-feature" aria-labelledby="mission-feature-title">
          <div className="pg-mission-feature-story"><p className="pg-mission-eyebrow">01 / INTERACTIVE ROBOTICS</p><h2 id="mission-feature-title">A world to perceive.<br/>A path to decide.</h2><p>My interests in control, robotic perception and human-motion forecasting meet here in one simulated mission. Follow the evidence from aerial observations to local mapping and a humanoid motion decision — and see where uncertainty changes the action.</p><ol className="pg-mission-acts"><li><span>01</span> Perceive</li><li><span>02</span> Map</li><li><span>03</span> Act</li></ol><p className="pg-mission-scope">Educational simulation · separate from academic and professional achievements.</p></div>
          <div className="pg-experience-choice"><WorldLaunch /></div>
        </section>
        <section className="clean-section pg-focus-section" aria-labelledby="engineering-focus-heading">
          <div className="clean-section-title"><div><p className="clean-label">02 / ENGINEERING PRACTICE</p><h2 id="engineering-focus-heading">The questions behind the work</h2></div></div>
          <div className="pg-focus-grid">
            <article className="min-w-0 rounded-lg border border-[var(--world-border)] p-5">
              <p className="clean-label">ACADEMIC RESEARCH</p>
              <h3 className="mt-2 font-serif text-xl font-semibold">Human-motion forecasting</h3>
              <p className="mt-3 text-sm leading-7 text-[var(--clean-muted)]">Context-aware trajectory prediction, deterministic and probabilistic models, and evaluation using ADE, FDE and NLL.</p>
              <Link prefetch={false} href="/projects/diploma-thesis" className="clean-link mt-4 inline-block">Thesis methodology ↗</Link>
            </article>
            <article className="min-w-0 rounded-lg border border-[var(--world-border)] p-5">
              <p className="clean-label">INDUSTRY EXPERIENCE</p>
              <h3 className="mt-2 font-serif text-xl font-semibold">Robotic scene understanding</h3>
              <p className="mt-3 text-sm leading-7 text-[var(--clean-muted)]">Dataset preparation, annotation, training and evaluation of YOLO-based semantic segmentation at OZZIE Robotics.</p>
              <Link prefetch={false} href="/about#industry-heading" className="clean-link mt-4 inline-block">Internship experience ↗</Link>
            </article>
            <article className="min-w-0 rounded-lg border border-[var(--world-border)] p-5">
              <p className="clean-label">FUTURE RESEARCH</p>
              <h3 className="mt-2 font-serif text-xl font-semibold">Uncertainty-aware autonomy</h3>
              <p className="mt-3 text-sm leading-7 text-[var(--clean-muted)]">Research interests in perception, estimation, prediction and safe decision-making in environments shared with humans.</p>
              <Link prefetch={false} href="/research#directions-heading" className="clean-link mt-4 inline-block">Research directions ↗</Link>
            </article>
          </div>
          <p className="mt-4 text-xs leading-6 text-[var(--clean-muted)]">The interactive robotics simulation is an AI-assisted educational demonstration, separate from completed academic research and professional experience.</p>
        </section>
        <section className="clean-section" aria-labelledby="thesis-heading">
          <div className="clean-section-title"><div><p className="clean-label">03 / COMPLETED RESEARCH</p><h2 id="thesis-heading">Diploma thesis</h2></div></div>
          <Link prefetch={false} className="clean-thesis" href="/projects/diploma-thesis">
            <div className="clean-thesis-image"><Image src={base + "/datasets/imptc/sample_01_overview.jpg"} alt="Smart-intersection dataset sample used in the diploma thesis" fill sizes="(max-width: 760px) 90vw, 460px" /></div>
            <div className="clean-thesis-copy">
              <p className="clean-label">2026 · {publicProfile.thesisGrade}</p>
              <h3>{publicThesisSummary.title}</h3>
              <p>Smart intersections · IMPTC dataset</p>
            </div>
          </Link>
        </section>

        <section className="clean-section clean-experience pg-experience-record"><div><h2 className="font-serif text-3xl font-semibold">Experience</h2></div><div><h3 className="text-base font-semibold">{publicProfile.internship.organization}</h3><p className="mt-1 text-sm text-[var(--clean-muted)]">{publicProfile.internship.role} · {publicProfile.internship.period}</p><p className="mt-3 text-sm leading-7 text-[var(--clean-muted)]">YOLO-based semantic segmentation for autonomous delivery robots.</p></div></section>

      </div>
      <Footer />
      <ExperienceController autoStart />
    </main>
  );
}
