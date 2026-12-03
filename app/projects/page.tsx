import type { Metadata } from "next";
import Link from "next/link";
import { SiteNav } from "@/components/portfolio/SiteNav";
import { Footer } from "@/components/portfolio/Footer";
import { FeaturedStudyGrid } from "@/components/portfolio/FeaturedStudyGrid";
import { projects } from "@/data/projects";

export const metadata: Metadata = {
  title: "Research & Engineering Projects",
  description: "Selected academic and engineering work in AI, robotic perception, prediction, SLAM and risk-aware autonomous navigation.",
};

const alreadyFeatured = new Set(["safecrossai", "dynnav"]);
const otherWork = projects.filter((project) => !alreadyFeatured.has(project.slug));

export default function ProjectsPage() {
  return (
    <main className="min-h-screen bg-[#fbfcfe] text-[#132546]">
      <SiteNav />
      <header className="mx-auto max-w-7xl px-6 pb-12 pt-16 md:px-10 md:pt-24">
        <p className="text-xs font-semibold uppercase tracking-[.18em] text-[#078da8]">Research · systems · software</p>
        <h1 className="mt-5 font-serif text-6xl font-semibold leading-none tracking-[-.06em] md:text-7xl">Selected work.</h1>
        <p className="mt-5 max-w-2xl text-base leading-8 text-[#526780]">A selection of research and engineering projects, with the evidence and limitations presented in their case studies.</p>
      </header>
      <section className="mx-auto max-w-7xl px-6 pb-20 md:px-10">
        <FeaturedStudyGrid />
      </section>
      <section className="border-t border-[#e1ebf2] bg-[#f6fafc]">
        <div className="mx-auto max-w-7xl px-6 py-16 md:px-10 md:py-20">
          <h2 className="font-serif text-4xl font-semibold tracking-[-.04em] md:text-5xl">Further investigations.</h2>
          <p className="mt-3 max-w-2xl text-sm leading-7 text-[#526780]">Ongoing prototypes, applied engineering and earlier experiments. Their status is part of each research record.</p>
          <div className="mt-8 divide-y divide-[#d8e6ee] border-y border-[#d8e6ee]">
            {otherWork.map((project) => (
              <Link key={project.slug} href={`/projects/${project.slug}`} className="group grid gap-2 py-5 transition hover:pl-2 sm:grid-cols-[minmax(0,1fr)_190px] sm:items-center">
                <div>
                  <h3 className="font-serif text-2xl font-semibold tracking-[-.02em] text-[#173255]">{project.shortTitle} <span aria-hidden="true" className="text-[#0a91ae]">↗</span></h3>
                  <p className="mt-1 text-sm leading-6 text-[#526780]">{project.domain}</p>
                </div>
                <span className="text-xs font-medium text-[#526780] sm:text-right">{project.status}</span>
              </Link>
            ))}
          </div>
          <div className="mt-8 flex flex-wrap gap-6 text-sm font-medium text-[#087e99]">
            <Link href="/open-source" className="hover:underline">Open-source repositories ↗</Link>
            <Link href="/system-architecture" className="hover:underline">Systems architecture ↗</Link>
          </div>
        </div>
      </section>
      <Footer/>
    </main>
  );
}
