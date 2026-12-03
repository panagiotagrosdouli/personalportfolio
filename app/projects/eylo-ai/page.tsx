import type { Metadata } from "next";
import Link from "next/link";
import { Footer } from "@/components/portfolio/Footer";
import { SiteNav } from "@/components/portfolio/SiteNav";

export const metadata: Metadata = {
  title: "EYLO AI",
  description: "EYLO AI, a research and innovation initiative founded by Panagiota Grosdouli.",
};

export default function EyloPage() {
  return (
    <main className="min-h-screen bg-[var(--background)] text-[var(--foreground)]">
      <SiteNav />
      <article className="mx-auto max-w-6xl px-5 py-14 md:px-8 md:py-20">
        <header className="max-w-3xl">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[var(--accent)]">Research initiative · Founder</p>
          <h1 className="mt-4 font-serif text-5xl leading-tight tracking-[-0.04em] md:text-6xl">EYLO AI</h1>
          <p className="mt-6 text-lg leading-8 text-[var(--muted)]">An AI-powered research and innovation platform founded by Panagiota Grosdouli. The initiative explores ways to connect people with research, collaborators and funding opportunities.</p>
        </header>
        <section className="mt-12 grid gap-8 border-t border-[var(--line)] pt-8 md:grid-cols-[200px_1fr] md:gap-10">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--accent)]">About the initiative</p>
          <div className="max-w-3xl space-y-4 text-sm leading-7 text-[var(--muted)]">
            <p>EYLO is powered by EYRA and reflects an interest in research workflows, scholarly discovery and moving early ideas toward well-grounded projects.</p>
            <p>This page describes the initiative; it does not claim measured research outcomes or a validated product evaluation.</p>
            <a href="https://eylo.base44.app/" target="_blank" rel="noreferrer" className="inline-block font-semibold text-[var(--accent)] underline-offset-4 hover:underline">Visit EYLO AI</a>
          </div>
        </section>
        <nav className="mt-10 flex gap-6 border-t border-[var(--line)] pt-6 text-sm font-semibold text-[var(--accent)]" aria-label="Related pages"><Link href="/about" className="underline-offset-4 hover:underline">About</Link><Link href="/projects" className="underline-offset-4 hover:underline">Other projects</Link></nav>
      </article>
      <Footer />
    </main>
  );
}
