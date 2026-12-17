import { publicProfile, professionalTitle, pdfPath } from "@/data/publicProfile";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { SiteNav } from "@/components/portfolio/SiteNav";
import { Footer } from "@/components/portfolio/Footer";
import { ExperienceController } from "@/components/portfolio/ExperienceController";
import { canonical } from "@/lib/siteMetadata";
import { flightNarrative } from "@/data/flightNarrative";
import story from "@/components/portfolio/PersonalStory.module.css";
import { StoryLaunchButton, WorldLaunch } from "@/components/portfolio/WorldLaunch";
import { RobotMissionStages } from "@/components/portfolio/RobotMissionStages";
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

// Short homepage copy; the full cinematic narrative remains in flightNarrative.
const homeChapterText = [
  "At DUTH, I discovered how mathematics, software and AI help machines perceive their surroundings.",
  "OZZIE Robotics · July–August 2025. Computer vision for autonomous delivery robots.",
  "Five-year Integrated MEng completed in 2026, with a diploma thesis on road-user trajectory prediction.",
] as const;

export default function Home() {
  return (
    <main className={`folio clean-portfolio pg-signature-home ${story.home}`}>
      <link rel="preload" as="image" type="image/webp" imageSrcSet={portraitSrcSet} imageSizes={portraitSizes} fetchPriority="high" />
      <SiteNav />
      <div id="main-content" tabIndex={-1} className="clean-wrap">
        <section id="professional-profile" className="clean-intro cinematic-hero pg-narrative-hero">
          <div className="pg-hero-copy">
            <p className="pg-identity-kicker"><span aria-hidden="true"/> ENGINEERING / RESEARCH / 2026</p>
            <h1>{publicProfile.name}</h1>
            <p className="clean-lead">{publicProfile.role}</p>
            <p className="pg-hero-degree">{publicProfile.degree} · {publicProfile.university} · {publicProfile.graduation}</p>
            <div className={story.opening} data-personal-chapter="01"><p className={story.chapterTitle}>{flightNarrative[0].title}</p><p>My engineering journey began at DUTH, in Xanthi, Greece.</p></div>
            <div className="clean-actions pg-professional-actions" aria-label="Professional links">
              {base?<a className="clean-primary print-hide" href={base+pdfPath} download>Download CV (PDF) ↗</a>:<Link prefetch={false} className="clean-primary" href="/cv">View CV ↗</Link>}
              {base&&<Link prefetch={false} className="clean-link" href="/cv">View CV ↗</Link>}
              <Link prefetch={false} className="clean-link" href="/projects/diploma-thesis">Diploma thesis ↗</Link>
              <Link prefetch={false} className="clean-link" href="/research">Research ↗</Link>
            </div>
            <a className={story.storyLink} href="#engineering-focus-heading">Read my story <span aria-hidden="true">↓</span></a><div style={{marginTop:16}}><StoryLaunchButton id="world-story-hero" label="Explore in 3D"/><div className="pg-journey-invitation" aria-label="Three chapters of the interactive story"><span><small>01 / UAV</small>Perceive</span><span><small>02 / UGV</small>Understand</span><span><small>03 / HUMANOID</small>Act</span></div></div>
            <div className="pg-hero-social" aria-label="Professional contact">
              <a href={publicProfile.contact.linkedin} target="_blank" rel="noopener noreferrer">LinkedIn ↗</a>
              <a href={publicProfile.contact.github} target="_blank" rel="noopener noreferrer">GitHub ↗</a>
              <Link prefetch={false} href="/contact">Contact ↗</Link>
            </div>
          </div>
          <div className="pg-hero-media">
          
          <figure className="clean-portrait pg-profile-portrait">
            <picture><source type="image/webp" srcSet={portraitSrcSet} sizes={portraitSizes}/><Image src={base + "/profile-640.webp"} alt="Portrait of Panagiota Grosdouli" width={640} height={480} loading="eager" fetchPriority="high" /></picture>
            <figcaption className={story.portraitCaption}>Panagiota Grosdouli</figcaption>
          </figure>
          </div>
          
        </section>
        <section className={`clean-section ${story.journey}`} aria-labelledby="engineering-focus-heading">
          <header className={story.sectionHeader}><p className="clean-label">MY STORY</p><h2 id="engineering-focus-heading">My engineering journey</h2></header>
          <div className={story.chapters}>
            {flightNarrative.slice(1,4).map((chapter,index)=><article key={chapter.label} data-personal-chapter={chapter.label.slice(0,2)} className={story.chapter}>
              <p className={story.chapterLabel}>{chapter.label.replace(/^\d+ \/ /,"")}</p>
              <h3>{chapter.title}</h3>
              <p className={story.chapterText}>{homeChapterText[index]}</p>
              {index===0&&<Link prefetch={false} className="clean-link" href="/about">University ↗</Link>}
              {index===1&&<><p className={story.detail}>YOLO-based semantic segmentation.</p><Link prefetch={false} className="clean-link" href="/about#industry-heading">Internship ↗</Link></>}
              {index===2&&<Link prefetch={false} className="clean-link" href="/projects/diploma-thesis">Diploma thesis ↗</Link>}
            </article>)}
          </div>
          <div className={story.nextChapter} data-personal-chapter="05">
            <h3>{flightNarrative[4].title}</h3>
            <div><p>My research interests connect robotic perception, motion prediction and safer autonomous decisions.</p><Link prefetch={false} className="clean-link" href="/research">Research interests ↗</Link></div>
          </div>
          <div className={story.creative}><h3>Beyond engineering</h3><div><p>EYLO AI · Writing · Music</p><Link prefetch={false} className="clean-link" href="/creative">Creative work ↗</Link></div></div>
        </section>
        <section className="clean-section" aria-labelledby="thesis-heading">
          <div className="clean-section-title"><div><p className="clean-label">COMPLETED RESEARCH</p><h2 id="thesis-heading">Diploma thesis</h2></div></div>
          <Link prefetch={false} className="clean-thesis" href="/projects/diploma-thesis">
            <div className="clean-thesis-image"><Image src={base + "/datasets/imptc/sample_01_overview.jpg"} alt="Smart-intersection dataset sample used in the diploma thesis" fill sizes="(max-width: 760px) 90vw, 460px" /></div>
            <div className="clean-thesis-copy">
              <p className="clean-label">2026 · {publicProfile.thesisGrade}</p>
              <h3>{publicThesisSummary.title}</h3>
              <p>Smart intersections · IMPTC dataset</p>
            </div>
          </Link>
        </section>

        <section className={`clean-section ${story.lab}`} aria-labelledby="mission-feature-title">
          <header className={story.sectionHeader}><p className="clean-label">MY JOURNEY IN MOTION</p><h2 id="mission-feature-title">Robotics in motion</h2><p>From aerial perception to ground mapping and humanoid motion.</p></header>
          <div className={`pg-experience-choice ${story.launch}`}><WorldLaunch /></div>
          <details className={story.techDetails}><summary>How the simulation works</summary><RobotMissionStages /><p className="pg-mission-scope">AI-assisted educational simulation · schematic campus, not a measured digital twin or hardware validation. <a className="pg-campus-source-link" href="https://commons.wikimedia.org/wiki/File:Democritus_University_of_Thrace_buildings_in_Xanthi.jpg" target="_blank" rel="noopener noreferrer">Real campus photograph ↗</a></p></details>
        </section>

      </div>
      <Footer />
      <ExperienceController autoStart />
    </main>
  );
}
