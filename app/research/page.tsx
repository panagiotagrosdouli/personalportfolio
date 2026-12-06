import type { Metadata } from "next";
import Link from "next/link";
import { SiteNav } from "@/components/portfolio/SiteNav";
import { Footer } from "@/components/portfolio/Footer";
import { projectMap } from "@/data/projects";

export const metadata: Metadata = { title: "Research", description: "Completed diploma thesis." };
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
      <section className="clean-section"><h2 className="font-serif text-3xl font-semibold">Milestones</h2><div className="research-timeline"><p><strong>2026</strong> · Completed Integrated MEng and diploma thesis (10/10).</p><p><strong>July–August 2025</strong> · Robotics and computer vision internship at OZZIE Robotics.</p></div></section>
    </article><Footer /></main>;
}
