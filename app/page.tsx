import { publicProfile, professionalTitle, pdfPath } from "@/data/publicProfile";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { SiteNav } from "@/components/portfolio/SiteNav";
import { Footer } from "@/components/portfolio/Footer";
import { ExperienceController } from "@/components/portfolio/ExperienceController";
import { canonical } from "@/lib/siteMetadata";
import { WorldLaunch } from "@/components/portfolio/WorldLaunch";
import { MissionWelcome } from "@/components/portfolio/MissionWelcome";


export const metadata: Metadata = {
  title: { absolute: professionalTitle },
  alternates:{canonical:canonical()},
  description: "Electrical and Computer Engineer, Integrated MEng 2026. Research and engineering in robotics, machine learning and computer vision.",
};
const base = process.env.GITHUB_ACTIONS === "true" ? "/personalportfolio" : "";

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
            <p className="pg-personal-thesis">Robotic perception, motion prediction &amp; uncertainty-aware autonomy.</p>
            <div className="clean-actions pg-professional-actions" aria-label="Professional links">
              {base?<a className="clean-primary print-hide" href={base+pdfPath} download>Download CV (PDF) ↗</a>:<Link prefetch={false} className="clean-primary" href="/cv">View CV ↗</Link>}
              {base&&<Link prefetch={false} className="clean-link" href="/cv">View CV ↗</Link>}
              <Link prefetch={false} className="clean-link" href="/projects/diploma-thesis">Diploma thesis ↗</Link>
              <Link prefetch={false} className="clean-link" href="/research">Research ↗</Link>
            </div>
            <div className="pg-hero-social" aria-label="Professional contact">
              <a href={publicProfile.contact.linkedin} target="_blank" rel="noopener noreferrer">LinkedIn ↗</a>
              <a href={publicProfile.contact.github} target="_blank" rel="noopener noreferrer">GitHub ↗</a>
              <Link prefetch={false} href="/contact">Contact ↗</Link>
            </div>
            <div className="pg-experience-choice"><MissionWelcome/><WorldLaunch /></div>
          </div>
          <div className="pg-hero-media">
          
          <figure className="clean-portrait pg-profile-portrait">
            <picture><source type="image/webp" srcSet={`${base}/profile-320.webp 320w, ${base}/profile-480.webp 480w, ${base}/profile-640.webp 640w, ${base}/profile-960.webp 960w, ${base}/profile-1448.webp 1448w`} sizes="(max-width: 480px) calc(100vw - 36px), (max-width: 760px) 440px, (max-width: 1200px) 40vw, 500px"/><Image src={base + "/profile-640.webp"} alt="Portrait of Panagiota Grosdouli" width={640} height={480} loading="eager" fetchPriority="high" /></picture>
          </figure>
          </div>
        </section>
        <section className="clean-section" aria-labelledby="thesis-heading">
          <div className="clean-section-title"><h2 id="thesis-heading">Diploma thesis</h2></div>
          <Link prefetch={false} className="clean-thesis" href="/projects/diploma-thesis">
            <div className="clean-thesis-image"><Image src={base + "/datasets/imptc/sample_01_overview.jpg"} alt="Smart-intersection dataset sample used in the diploma thesis" fill sizes="(max-width: 760px) 90vw, 460px" /></div>
            <div className="clean-thesis-copy">
              <p className="clean-label">2026 · {publicProfile.thesisGrade}</p>
              <h3>Vulnerable road-user trajectory prediction</h3>
              <p>Smart intersections · IMPTC dataset</p>
              <span className="clean-link">Thesis overview ↗</span>
            </div>
          </Link>
        </section>

        <section className="clean-section clean-experience pg-experience-record"><div><p className="clean-label">INDUSTRY / 2025</p><h2 className="font-serif text-3xl font-semibold">Experience</h2></div><div><h3 className="text-base font-semibold">{publicProfile.internship.organization}</h3><p className="mt-1 text-sm text-[var(--clean-muted)]">{publicProfile.internship.role} · {publicProfile.internship.period}</p><p className="mt-3 text-sm leading-7 text-[var(--clean-muted)]">YOLO-based semantic segmentation for autonomous delivery robots. <Link prefetch={false} className="clean-link" href="/cv">Experience &amp; CV ↗</Link></p></div></section>

        <section className="clean-section" aria-labelledby="practice-heading"><div className="clean-section-title"><h2 id="practice-heading">Technical skills</h2></div><p className="text-sm leading-7 text-[var(--clean-muted)]">Python · C/C++ · Computer vision · Machine learning · Robotic perception</p></section>
        <section className="clean-section pg-contact-band"><div><h2>Research &amp; engineering opportunities</h2></div><Link prefetch={false} href="/contact" className="clean-primary">Get in touch ↗</Link></section>
      </div>
      <Footer />
      <ExperienceController autoStart />
    </main>
  );
}
