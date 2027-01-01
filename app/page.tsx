import { publicProfile, professionalTitle, pdfPath } from "@/data/publicProfile";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { SiteNav } from "@/components/portfolio/SiteNav";
import { Footer } from "@/components/portfolio/Footer";
import { ExperienceController } from "@/components/portfolio/ExperienceController";
import { canonical } from "@/lib/siteMetadata";
import story from "@/components/portfolio/PersonalStory.module.css";
import { WorldLaunch } from "@/components/portfolio/WorldLaunch";
import { DeferredPortfolioRobot } from "@/components/portfolio/DeferredPortfolioRobot";
import { MissionWelcome } from "@/components/portfolio/MissionWelcome";
import { RobotStory } from "@/components/portfolio/RobotStory";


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

const profileHighlights = [
  { value: publicProfile.graduation, label: "Integrated MEng", detail: publicProfile.universityShort },
  { value: publicProfile.thesisGrade, label: "Diploma thesis", detail: "final grade" },
  { value: publicProfile.internship.year, label: "Robotics & CV", detail: "industry internship" },
] as const;

export default function Home() {
  return (
    <main className={`folio clean-portfolio pg-signature-home ${story.home}`}>
      <link rel="preload" as="image" type="image/webp" imageSrcSet={portraitSrcSet} imageSizes={portraitSizes} fetchPriority="high" />
      <SiteNav />
      <div id="main-content" tabIndex={-1} className="clean-wrap">
        <section id="professional-profile" className="clean-intro cinematic-hero pg-narrative-hero">
          <div className="pg-hero-copy">
            <p className="pg-identity-kicker"><span aria-hidden="true" /> Electrical &amp; Computer Engineering · Robotics</p>
            <h1>{publicProfile.name}</h1>
            <p className="clean-lead">{publicProfile.role}</p>
            <p className="pg-hero-degree">{publicProfile.degree} · {publicProfile.universityShort} · {publicProfile.graduation}</p>
            <p className={story.focus}>Robotics · AI · Computer Vision</p>
            <p className={story.heroStatement}>I build systems that perceive dynamic environments, forecast human motion and make safer decisions around people.</p>
            <MissionWelcome />
            <div className="clean-actions pg-professional-actions" aria-label="Professional links">
              {base?<a className="clean-primary print-hide" href={base+pdfPath} download>CV (PDF) ↗</a>:<Link prefetch={false} className="clean-primary" href="/cv">View CV ↗</Link>}
              <Link prefetch={false} className="clean-link" href="/research">Research ↗</Link>
              <Link prefetch={false} className="clean-link" href="/contact">Contact ↗</Link>
              <a className="clean-link" href={publicProfile.contact.linkedin} target="_blank" rel="noopener noreferrer">LinkedIn ↗</a>
            </div>
            <ul className={story.highlights} aria-label="Profile highlights">
              {profileHighlights.map((item) => <li key={item.label}><strong>{item.value}</strong><span>{item.label}</span><small>{item.detail}</small></li>)}
            </ul>
          </div>
          <div className="pg-hero-media">
            <figure className="clean-portrait pg-profile-portrait">
              <picture><source type="image/webp" srcSet={portraitSrcSet} sizes={portraitSizes}/><Image src={base + "/profile-640.webp"} alt="Portrait of Panagiota Grosdouli" width={640} height={480} loading="eager" fetchPriority="high" /></picture>
            </figure>
            <DeferredPortfolioRobot />
          </div>
        </section>

        <RobotStory />

        <section className={`clean-section ${story.journey}`} aria-labelledby="engineering-focus-heading">
          <header className={story.sectionHeader}><h2 id="engineering-focus-heading">My journey</h2></header>
          <ol className={story.timeline} aria-label="Career milestones">
            <li>
              <time dateTime="2025">{publicProfile.internship.year}</time>
              <div><h3><Link prefetch={false} href="/about#industry-heading">{publicProfile.internship.organization} ↗</Link></h3><p>Robotics &amp; Computer Vision Internship</p></div>
            </li>
            <li>
              <time dateTime="2026">{publicProfile.graduation}</time>
              <div><h3><Link prefetch={false} href="/about">{publicProfile.university} ↗</Link></h3><p>{publicProfile.degree}</p></div>
            </li>
          </ol>
        </section>

        <section className={`clean-section ${story.journey}`} aria-labelledby="thesis-heading">
          <header className={story.sectionHeader}><h2 id="thesis-heading">Diploma thesis</h2></header>
          <Link prefetch={false} className="clean-thesis" href="/projects/diploma-thesis">
            <div className="clean-thesis-image"><Image src={base + "/datasets/imptc/sample_01_overview.jpg"} alt="Smart-intersection dataset sample used in the diploma thesis" fill sizes="(max-width: 760px) 90vw, 460px" loading="eager" /></div>
            <div className="clean-thesis-copy">
              <h3>Vulnerable Road User Trajectory Prediction ↗</h3>
              <p>{publicProfile.graduation} · Grade {publicProfile.thesisGrade}</p>
            </div>
          </Link>
        </section>

        <section className={`clean-section ${story.lab}`} aria-labelledby="mission-feature-title">
          <header className={story.sectionHeader}><h2 id="mission-feature-title">Explore my journey in 3D</h2><p>Perception · Prediction · Action</p></header>
          <div className={`pg-experience-choice ${story.launch}`}><WorldLaunch /></div>
        </section>
      </div>
      <Footer compact />
      <ExperienceController autoStart />
    </main>
  );
}
