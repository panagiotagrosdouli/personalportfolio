import type { Metadata } from "next";
import Link from "next/link";
import { SiteNav } from "@/components/portfolio/SiteNav";
import { Footer } from "@/components/portfolio/Footer";
import { ProjectExplorer } from "@/components/portfolio/ProjectExplorer";
import { projects } from "@/data/projects";

export const metadata: Metadata = {
  title: "Research Projects",
  description: "Selected academic and engineering projects by Panagiota Grosdouli in robotics, computer vision and autonomous systems.",
};

const additionalCases = [
  { href: "/projects/predictive-ros2-delivery-robot", number: "01", name: "Predictive ROS 2 Delivery Robot", description: "A verified Gazebo and Nav2 integration study of pedestrian-aware delivery navigation." },
  { href: "/projects/eylo-ai", number: "02", name: "EYLO AI", description: "An AI-powered research and innovation initiative founded by Panagiota, focused on scholarly discovery and connecting people with research, collaborators and funding opportunities." },
];

export default function ProjectsPage() {
  return (
    <main className="min-h-screen">
      <SiteNav />
      <section className="bg-[#142521] text-white">
        <div className="mx-auto max-w-6xl px-6 py-16 md:px-10 md:py-24">
          <p className="text-[11px] font-semibold uppercase tracking-[.23em] text-[#efb09d]">Selected research / 2026</p>
          <h1 className="mt-6 font-serif text-5xl leading-[.9] tracking-tight min-[360px]:text-6xl sm:text-7xl md:text-8xl">Ideas into <span className="italic text-[#efb09d]">experiments.</span></h1>
          <p className="mt-6 max-w-2xl text-lg leading-8 text-[#c5d2ca]">Research and engineering projects with their questions, methods and available evidence.</p>
        </div>
      </section>
      <div className="academic-page">
        <ProjectExplorer projects={projects} />
        <section className="mt-16 border-t border-[var(--line)] pt-12" aria-labelledby="engineering-cases">
          <p className="academic-kicker">Engineering case studies</p>
          <h2 id="engineering-cases" className="mt-4 font-serif text-4xl font-semibold">Additional project records.</h2>
          <div className="mt-7 space-y-4">
            {additionalCases.map((item) => (
              <Link key={item.href} href={item.href} className="academic-card grid gap-4 p-6 md:grid-cols-[72px_1fr_auto] md:items-center md:p-8">
                <span className="font-serif text-5xl italic text-[#b9c3b8]">{item.number}</span>
                <span><span className="academic-kicker">Project case study</span><span className="mt-2 block font-serif text-3xl font-semibold">{item.name}</span><span className="mt-2 block max-w-2xl text-sm leading-7 text-[var(--muted)]">{item.description}</span></span>
                <span className="text-sm font-semibold text-[var(--accent)]">Explore ↗</span>
              </Link>
            ))}
          </div>
        </section>
      </div>
      <Footer />
    </main>
  );
}
