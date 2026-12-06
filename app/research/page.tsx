import type { Metadata } from "next";
import Link from "next/link";
import { SiteNav } from "@/components/portfolio/SiteNav";
import { Footer } from "@/components/portfolio/Footer";
import { projectMap } from "@/data/projects";

export const metadata: Metadata = { title: "Research", description: "Diploma thesis and research interests." };
const thesis = projectMap["safecrossai"];

export default function ResearchPage() {
  return <main className="folio clean-portfolio"><SiteNav />
    <article className="clean-wrap clean-projects-body">
      <header className="clean-projects-head"><h1 className="clean-page-title">Research</h1></header>
      <section className="clean-section">
        <h2 className="font-serif text-3xl font-semibold">Diploma thesis</h2>
        <p className="mt-4 max-w-3xl text-lg font-medium">{thesis.title}</p>
        <p className="mt-4 max-w-3xl text-sm leading-7 text-[var(--clean-muted)]">{thesis.scientificQuestion}</p>
        <Link className="clean-link mt-5 inline-block" href="/projects/safecrossai">Thesis details ↗</Link>
      </section>
      <section className="clean-section">
        <h2 className="font-serif text-3xl font-semibold">Research interests</h2>
        <p className="mt-4 text-sm leading-7 text-[var(--clean-muted)]">Trajectory prediction, computer vision, machine learning, autonomous systems and road safety.</p>
      </section>
    </article><Footer /></main>;
}
