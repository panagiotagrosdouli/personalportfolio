import { publicProfile } from "@/data/publicProfile";
import type { Metadata } from "next";
import { canonical } from "@/lib/siteMetadata";
import Image from "next/image";
import Link from "next/link";
import { SiteNav } from "@/components/portfolio/SiteNav";
import { Footer } from "@/components/portfolio/Footer";

export const metadata: Metadata = { alternates:{canonical:canonical("about")}, title: "About", description: "Education and professional background of Panagiota Grosdouli." };
const base = process.env.GITHUB_ACTIONS === "true" ? "/personalportfolio" : "";

export default function AboutPage() {
  return <main className="folio clean-portfolio pg-inner pg-about"><SiteNav />
    <div id="main-content" tabIndex={-1} className="clean-wrap clean-projects-body">
      <header className="clean-projects-head"><p className="clean-label pg-edition">BACKGROUND</p><h1 className="clean-page-title">Education & experience</h1><p className="pg-editorial-deck">From mathematical foundations to robotic scene understanding.</p><p>Electrical &amp; Computer Engineering · Integrated MEng · 2026</p></header>
      <section className="clean-section pg-about-profile grid gap-8 md:grid-cols-[1fr_2fr]">
        <Image src={base + "/profile-960.webp"} alt="Panagiota Grosdouli" width={1448} height={1086} sizes="(max-width:760px) 90vw, 340px" className="h-auto w-full rounded-sm" />
        <div>
          <h2 className="font-serif text-3xl font-semibold">{publicProfile.name}</h2>
          <p className="mt-4 text-sm leading-7 text-[var(--clean-muted)]">I studied Electrical and Computer Engineering at {publicProfile.university} ({publicProfile.universityShort}) in {publicProfile.location}, from {publicProfile.studyStart} to {publicProfile.graduation}. Through my five-year Integrated MEng, I discovered how mathematics, software and machine learning can help machines interpret their surroundings.</p>
          <p className="mt-4 text-sm leading-7 text-[var(--clean-muted)]">In 2025, I took that interest into industry at OZZIE Robotics, working on semantic segmentation for an autonomous delivery robot. For my diploma thesis in 2026, I turned to a related question: how can we forecast the motion of vulnerable road users?</p>
          <h3 className="mt-6 font-semibold">Research interests</h3><p className="mt-4 text-sm leading-7 text-[var(--clean-muted)]">I want to explore what connects perception to action: how a robot can estimate its surroundings, anticipate the movement of people and reason about what it does not know. My interest is in reliable autonomy in environments shared with humans.</p><p className="mt-4 text-sm leading-7 text-[var(--clean-muted)]">Engineering is one part of who I am. I also make space for writing, music and creative projects. <Link prefetch={false} href="/creative" className="clean-link">Visit Creative ↗</Link></p>
          <Link prefetch={false} href="/cv" className="clean-link mt-5 inline-block">Curriculum vitae ↗</Link>
        </div>
      </section>
      <section className="clean-section" aria-labelledby="journey-heading">
        <p className="clean-label">ACADEMIC &amp; PROFESSIONAL JOURNEY</p><h2 id="journey-heading" className="font-serif text-3xl font-semibold">From education to engineering</h2>
        <ol className="pg-career-timeline">
          <li><time>{publicProfile.studyStart}</time><div><h3>Electrical &amp; Computer Engineering</h3><p>Started studies at Democritus University of Thrace, Xanthi.</p></div></li>
          <li><time>{publicProfile.internship.year}</time><div><h3>Computer vision in industry</h3><p>July–August internship at OZZIE Robotics, working on semantic segmentation for autonomous delivery robots.</p></div></li>
          <li><time>{publicProfile.graduation}</time><div><h3>Integrated MEng &amp; diploma thesis</h3><p>Completed research on vulnerable road-user trajectory prediction. <Link prefetch={false} href="/projects/diploma-thesis" className="clean-link">Explore the thesis ↗</Link></p></div></li>
        </ol>
      </section>
      <section className="clean-section" aria-labelledby="industry-heading">
        <p className="clean-label">INDUSTRY EXPERIENCE / 2025</p>
        <h2 id="industry-heading" className="font-serif text-3xl font-semibold">{publicProfile.internship.organization}</h2>
        <p className="mt-2 text-sm text-[var(--clean-muted)]">Robotics and Computer Vision Intern · July–August 2025</p>
        <p className="mt-4 max-w-3xl text-sm leading-7 text-[var(--clean-muted)]">Computer vision for an autonomous delivery robot, with emphasis on semantic segmentation and scene understanding.</p>
        <div className="practice-grid mt-6">
          <article><span aria-hidden="true">01</span><h3>Data preparation</h3><p>Dataset preparation and annotation for supervised semantic segmentation.</p></article>
          <article><span aria-hidden="true">02</span><h3>Model development</h3><p>Training a YOLO-based semantic segmentation model.</p></article>
          <article><span aria-hidden="true">03</span><h3>Evaluation</h3><p>Evaluating model outputs for robotic scene understanding.</p></article>
        </div>
        <p className="mt-4 text-xs leading-6 text-[var(--clean-muted)]">Public experience summary. Company datasets, proprietary implementation details and confidential performance figures are not disclosed.</p>
        <Link prefetch={false} href="/cv" className="clean-link mt-5 inline-block">View curriculum vitae ↗</Link>
      </section>

    </div><Footer /></main>;
}
