import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { SiteNav } from "@/components/portfolio/SiteNav";
import { Footer } from "@/components/portfolio/Footer";

export const metadata: Metadata = { title: "About", description: "Education and professional background of Panagiota Grosdouli." };
const base = process.env.GITHUB_ACTIONS === "true" ? "/personalportfolio" : "";

export default function AboutPage() {
  return <main className="folio clean-portfolio"><SiteNav />
    <div className="clean-wrap clean-projects-body">
      <header className="clean-projects-head"><h1 className="clean-page-title">About</h1></header>
      <section className="clean-section grid gap-8 md:grid-cols-[1fr_2fr]">
        <Image src={base + "/profile.png"} alt="Panagiota Grosdouli" width={1448} height={1086} sizes="(max-width:760px) 90vw, 340px" className="h-auto w-full rounded-sm" />
        <div>
          <h2 className="font-serif text-3xl font-semibold">Panagiota Grosdouli</h2>
          <p className="mt-4 text-sm leading-7 text-[var(--clean-muted)]">I completed my Integrated MEng at Democritus University of Thrace in 2026. My technical background spans software development, machine learning and computer vision.</p>
          <p className="mt-4 text-sm leading-7 text-[var(--clean-muted)]">During my internship at OZZIE Robotics, I worked on dataset preparation, annotation and evaluation of a YOLO-based semantic segmentation model for an autonomous delivery robot.</p>
          <p className="mt-4 text-sm leading-7 text-[var(--clean-muted)]">Outside engineering, I write fiction, make music and develop EYLO AI. <Link href="/creative" className="clean-link">Explore my creative work ↗</Link></p>
          <Link href="/cv" className="clean-link mt-5 inline-block">Curriculum vitae ↗</Link>
        </div>
      </section>

    </div><Footer /></main>;
}
