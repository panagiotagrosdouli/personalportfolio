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
      <header className="clean-projects-head"><p className="clean-label pg-edition">03 / ENGINEER &amp; RESEARCHER</p><h1 className="clean-page-title">Education & experience</h1><p>Electrical &amp; Computer Engineering · Integrated MEng · 2026</p></header>
      <section className="clean-section pg-about-profile grid gap-8 md:grid-cols-[1fr_2fr]">
        <Image src={base + "/profile-960.webp"} alt="Panagiota Grosdouli" width={1448} height={1086} sizes="(max-width:760px) 90vw, 340px" className="h-auto w-full rounded-sm" />
        <div>
          <h2 className="font-serif text-3xl font-semibold">Panagiota Grosdouli</h2>
          <p className="mt-4 text-sm leading-7 text-[var(--clean-muted)]">Robotics fascinates me because it connects abstract computation with the physical world. I am drawn to the challenge of helping machines understand their surroundings, reason under uncertainty and act safely. My journey began in 2020 at the Department of Electrical and Computer Engineering of Democritus University of Thrace (DUTH), a public university in Greece with an engineering campus in Xanthi. Through my five-year Integrated MEng programme, I developed a foundation in computational thinking, software and intelligent systems.</p>
          <p className="mt-4 text-sm leading-7 text-[var(--clean-muted)]">In the summer of 2025, I took a step from academic learning into industry. During my internship at OZZIE Robotics, I worked on dataset preparation, annotation and evaluation of a YOLO-based semantic segmentation model for an autonomous delivery robot. In 2026, I completed my diploma thesis on vulnerable road-user trajectory prediction and graduated. I am now building on that foundation as an early-career engineer, with a particular interest in robotics, perception and autonomous systems.</p>
          <h3 className="mt-6 font-semibold">What draws me to robotics</h3><div className="pg-research-axis" aria-label="Robotics interests"><span>Perception</span><span>Learning</span><span>Planning</span><span>Control</span></div><p className="mt-4 text-sm leading-7 text-[var(--clean-muted)]">I am especially interested in the connection between sensing, prediction and autonomous behavior, and in understanding how intelligent systems respond when their observations are uncertain.</p><p className="mt-4 text-sm leading-7 text-[var(--clean-muted)]">My work outside engineering has its own space. <Link href="/creative" className="clean-link">Visit Creative ↗</Link></p>
          <Link href="/cv" className="clean-link mt-5 inline-block">Curriculum vitae ↗</Link>
        </div>
      </section>
      <section className="clean-section" aria-labelledby="industry-heading">
        <p className="clean-label">INDUSTRY EXPERIENCE / 2025</p>
        <h2 id="industry-heading" className="font-serif text-3xl font-semibold">OZZIE Robotics</h2>
        <p className="mt-2 text-sm text-[var(--clean-muted)]">Robotics and Computer Vision Intern · July–August 2025</p>
        <p className="mt-4 max-w-3xl text-sm leading-7 text-[var(--clean-muted)]">Computer vision for an autonomous delivery robot, with emphasis on semantic segmentation and scene understanding.</p>
        <div className="practice-grid mt-6">
          <article><span aria-hidden="true">01</span><h3>Data preparation</h3><p>Dataset preparation and annotation for supervised semantic segmentation.</p></article>
          <article><span aria-hidden="true">02</span><h3>Model development</h3><p>Training a YOLO-based semantic segmentation model.</p></article>
          <article><span aria-hidden="true">03</span><h3>Evaluation</h3><p>Evaluating model outputs for robotic scene understanding.</p></article>
        </div>
        <p className="mt-4 text-xs leading-6 text-[var(--clean-muted)]">Public experience summary. Company datasets, proprietary implementation details and confidential performance figures are not disclosed.</p>
        <Link href="/cv" className="clean-link mt-5 inline-block">View curriculum vitae ↗</Link>
      </section>

    </div><Footer /></main>;
}
