import type { Metadata } from "next";
import Link from "next/link";
import { SiteNav } from "@/components/portfolio/SiteNav";
import { Footer } from "@/components/portfolio/Footer";
import { projectMap } from "@/data/projects";
import { ResearchVision, SelectedResearch } from "@/components/portfolio/SelectedResearch";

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
      <ResearchVision />
      <SelectedResearch />
      <section className="clean-section"><h2 className="font-serif text-3xl font-semibold">Research roadmap</h2><div className="research-axis-grid">
        <article><h3>Forecasting</h3><p>Improve portable reproduction, cross-dataset generalization and probabilistic calibration.</p></article>
        <article><h3>Estimation</h3><p>Establish executable public-dataset benchmarks and evaluate consistency under controlled sensor degradation.</p></article>
        <article><h3>Navigation</h3><p>Extend controlled studies to multi-seed dynamic simulation and, subsequently, traceable physical-robot evaluation.</p></article>
      </div><p className="research-intro mt-5">These are research objectives, not completed validation claims.</p></section>
      <section className="clean-section"><h2 className="font-serif text-3xl font-semibold">Milestones</h2><div className="research-timeline"><p><strong>2026</strong> · Completed Integrated MEng and diploma thesis (10/10).</p><p><strong>2025–present</strong> · Independent navigation research through DynNav.</p><p><strong>July–August 2025</strong> · Robotics and computer vision internship at OZZIE Robotics.</p></div></section>
    </article><Footer /></main>;
}
