import type { Metadata } from "next";
import Link from "next/link";
import { SiteNav } from "@/components/portfolio/SiteNav";
import { Footer } from "@/components/portfolio/Footer";
import { ResearchMapClient } from "@/components/portfolio/ResearchMapClient";
import { researchEdges, researchNodes } from "@/data/researchGraph";

export const metadata: Metadata = {
  title: "Research Map",
  description: "Interactive robotics research map connecting perception, state estimation, uncertainty, risk, planning, navigation, safety and simulation projects.",
};

export default function ResearchMapPage() {
  return (
    <main className="min-h-screen bg-[var(--background)] text-[var(--foreground)]">
      <SiteNav />
      <div className="mx-auto max-w-6xl px-5 py-14 md:px-8 md:py-20">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[var(--accent)]">Research map</p>
        <h1 className="mt-4 max-w-3xl font-serif text-5xl leading-tight tracking-[-0.04em] md:text-6xl">Themes, methods and projects.</h1>
        <p className="mt-6 max-w-3xl text-base leading-8 text-[var(--muted)]">The map shows how research interests in perception, state estimation, navigation and simulation relate to the projects in this portfolio. Project status is shown in the map and its details.</p>

        <section className="mt-10 grid gap-4 border-y border-[var(--line)] py-6 md:grid-cols-3">
          <div><p className="font-serif text-4xl tracking-[-0.05em]">{researchNodes.length}</p><p className="mt-1 font-mono text-xs uppercase tracking-[0.18em] text-[var(--muted)]">Research nodes</p></div>
          <div><p className="font-serif text-4xl tracking-[-0.05em]">{researchEdges.length}</p><p className="mt-1 font-mono text-xs uppercase tracking-[0.18em] text-[var(--muted)]">Conceptual links</p></div>
          <div><p className="font-serif text-4xl tracking-[-0.05em]">Honest</p><p className="mt-1 font-mono text-xs uppercase tracking-[0.18em] text-[var(--muted)]">Pending work is marked</p></div>
        </section>

        <div className="mt-10">
          <ResearchMapClient />
        </div>

        <section className="mt-10 border-t border-[var(--line)] pt-6">
          <p className="font-mono text-xs font-semibold uppercase tracking-[0.22em] text-[var(--accent)]">Scientific honesty rule</p>
          <p className="mt-4 max-w-3xl text-sm leading-7 text-[var(--muted)]">The map intentionally separates active, prototype, planned, and draft work. It does not invent affiliations, publications, benchmarks, or real-world experiments. Synthetic demos and pending results remain explicitly labelled until replaced by verified artifacts.</p>
          <Link href="/projects" className="mt-5 inline-flex text-sm font-semibold text-[var(--accent)] underline-offset-4 hover:underline">View project records</Link>
        </section>
      </div>
      <Footer />
    </main>
  );
}
