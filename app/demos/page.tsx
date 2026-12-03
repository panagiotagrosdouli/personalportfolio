import type { Metadata } from "next";
import Link from "next/link";
import { SiteNav } from "@/components/portfolio/SiteNav";
import { PointCloudPreview } from "@/components/portfolio/PointCloudPreview";

export const metadata: Metadata = { title: "Interactive Demos", description: "Illustrative point-cloud demonstration and links to documented robotics experiments." };


export default function DemosPage() {
  return (
    <main className="min-h-screen bg-[var(--background)] text-[var(--foreground)]">
      <SiteNav />
      <div className="mx-auto max-w-7xl px-5 py-16 md:px-8 md:py-24">
        <p className="text-xs font-semibold uppercase tracking-[0.26em] text-[var(--accent)]">Interactive demos</p>
        <h1 className="mt-5 max-w-5xl font-serif text-5xl leading-[0.95] tracking-[-0.06em] md:text-7xl">Demonstrations for robotics concepts and research communication.</h1>
        <p className="mt-8 max-w-3xl text-lg leading-8 text-[var(--muted)]">These modules currently use placeholder/demo data and must not be interpreted as final experimental results.</p>
        <section className="mt-12 rounded-[2rem] border border-[var(--line)] p-6"><p className="mb-4 text-xs font-semibold uppercase tracking-[0.18em] text-[var(--accent)]">Three.js demo · placeholder data</p><PointCloudPreview /></section>
        <div className="mt-8 flex flex-wrap gap-6"><Link href="/experiments" className="underline">Documented experiments</Link><Link href="/projects" className="underline">Project case studies</Link></div>
      </div>
    </main>
  );
}
