import type { Metadata } from "next";
import Link from "next/link";
import { Footer } from "@/components/portfolio/Footer";
import { SiteNav } from "@/components/portfolio/SiteNav";
import { projects } from "@/data/projects";

export const metadata: Metadata = {
  title: "Research",
  description: "Research interests in robotics, artificial intelligence, computer vision, human motion prediction, and autonomous systems.",
};

const themes = [
  ["Robotics and autonomy", "How autonomous systems perceive, plan and act when the world changes or their observations are incomplete."],
  ["Human-motion prediction", "Forecasting the motion of pedestrians and other vulnerable road users around intelligent mobility systems."],
  ["Computer vision", "Scene understanding for robotics, including segmentation and perception in urban environments."],
  ["State estimation and sensor fusion", "Visual-inertial odometry and multi-modal SLAM that account for changing sensor reliability."],
  ["Uncertainty-aware navigation", "Using uncertainty, risk and returnability to inform robot planning and recovery decisions."],
  ["Artificial intelligence", "Learning and reasoning methods evaluated in the context of the systems and decisions they support."],
];

const activeProjects = ["safecrossai", "dynnav", "aegis-vio", "adaptive-multimodal-slam"]
  .map((slug) => projects.find((project) => project.slug === slug))
  .filter((project): project is (typeof projects)[number] => Boolean(project));

export default function ResearchPage() {
  return (
    <main className="min-h-screen bg-[var(--background)] text-[var(--foreground)]">
      <SiteNav />
      <article className="mx-auto max-w-6xl px-5 py-14 md:px-8 md:py-20">
        <header className="max-w-3xl">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[var(--accent)]">Research interests</p>
          <h1 className="mt-4 font-serif text-5xl leading-tight tracking-[-0.04em] md:text-6xl">Questions across perception, prediction and action.</h1>
          <p className="mt-6 text-lg leading-8 text-[var(--muted)]">I am interested in how robots and autonomous systems can interpret their surroundings, reason about people and uncertainty, and make dependable decisions. My current work spans robotics, artificial intelligence and computer vision.</p>
        </header>

        <section className="mt-14 border-t border-[var(--line)] pt-8 md:mt-16 md:grid md:grid-cols-[200px_1fr] md:gap-10">
          <div><p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--accent)]">Areas of interest</p></div>
          <div className="divide-y divide-[var(--line)] border-y border-[var(--line)]">
            {themes.map(([title, description]) => <article key={title} className="grid gap-2 py-5 sm:grid-cols-[220px_1fr] sm:gap-6"><h2 className="font-serif text-2xl">{title}</h2><p className="text-sm leading-7 text-[var(--muted)]">{description}</p></article>)}
          </div>
        </section>

        <section className="mt-14 border-t border-[var(--line)] pt-8 md:mt-16 md:grid md:grid-cols-[200px_1fr] md:gap-10">
          <div><p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--accent)]">Current work</p></div>
          <div className="divide-y divide-[var(--line)] border-y border-[var(--line)]">
            {activeProjects.map((project) => <article key={project.slug} className="grid gap-2 py-5 sm:grid-cols-[220px_1fr] sm:gap-6"><h2 className="font-serif text-2xl"><Link href={`/projects/${project.slug}`} className="hover:text-[var(--accent)]">{project.shortTitle}</Link></h2><div><p className="text-sm leading-7 text-[var(--foreground)]">{project.scientificQuestion}</p><p className="mt-2 text-sm leading-7 text-[var(--muted)]">{project.technicalContribution}</p><p className="mt-2 text-xs text-[var(--muted)]">{project.status}</p></div></article>)}
          </div>
        </section>

        <p className="mt-10 text-sm"><Link href="/research-map" className="font-semibold text-[var(--accent)] underline-offset-4 hover:underline">Explore the research map</Link></p>
      </article>
      <Footer />
    </main>
  );
}
