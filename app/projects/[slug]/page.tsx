import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SiteNav } from "@/components/portfolio/SiteNav";
import { TrajectoryMetricDemo } from "@/components/portfolio/TrajectoryMetricDemo";
import { Footer } from "@/components/portfolio/Footer";
import { projectMap } from "@/data/projects";
import { projectMedia } from "@/data/projectMedia";

const base = process.env.GITHUB_ACTIONS === "true" ? "/personalportfolio" : "";
const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://panagiotagrosdouli.github.io/personalportfolio").replace(/\/$/, "");
export function generateStaticParams() { return [{ slug: "safecrossai" }]; }
export async function generateMetadata({params}:{params:Promise<{slug:string}>}):Promise<Metadata> {
  const {slug} = await params;
  const project = projectMap[slug];
  return { title: project?.title ?? "Diploma thesis", description: project?.scientificQuestion ?? "Research project", alternates: { canonical: siteUrl + "/projects/" + slug + "/" } };
}
export default async function ProjectDetailPage({params}:{params:Promise<{slug:string}>}) {
  const {slug} = await params;
  const project = projectMap[slug];
  if(!project || slug !== "safecrossai") notFound();
  const media = projectMedia[slug];
  return <main className="folio clean-portfolio"><SiteNav />
      <article className="clean-wrap clean-projects-body">
        <header className="clean-projects-head">
          <Link href="/projects" className="clean-link">← Projects</Link>
          <p className="clean-label mt-8">Diploma thesis · 2026 · Democritus University of Thrace</p>
          <h1 className="font-serif text-4xl font-semibold leading-tight tracking-tight md:text-5xl mt-4 max-w-4xl">{project.title}</h1>
          <nav className="thesis-jump" aria-label="Thesis sections"><a href="#abstract">Abstract</a><a href="#methodology">Methodology</a><a href="#evaluation">Evaluation</a><a href="#limitations">Limitations</a><a href="#future-work">Future work</a></nav>
        </header>
        <section id="abstract" className="clean-section grid gap-8 md:grid-cols-[1.25fr_1fr]">
          <div><h2 className="font-serif text-3xl font-semibold">Abstract</h2><p className="mt-4 text-sm leading-7 text-[var(--clean-muted)]">{project.overview}</p></div>
          {media && <figure><Image src={base + media.src} alt={media.alt} width={1200} height={720} className="w-full h-auto rounded-sm" /><figcaption className="mt-2 text-xs text-[var(--clean-muted)]">Example scene from the dataset used in the thesis.</figcaption></figure>}
        </section>
        <section className="clean-section"><h2 className="font-serif text-3xl font-semibold">Research question</h2><p className="mt-4 max-w-3xl text-sm leading-7">{project.scientificQuestion}</p><p className="mt-3 max-w-3xl text-sm leading-7 text-[var(--clean-muted)]">{project.objective}</p></section>
        <section id="methodology" className="clean-section"><h2 className="font-serif text-3xl font-semibold">Methodology</h2><p className="mt-4 max-w-3xl text-sm leading-7 text-[var(--clean-muted)]">{project.technicalContribution}</p><ul className="mt-4 list-disc pl-5 text-sm leading-7 text-[var(--clean-muted)]">{project.methodology.map(item => <li key={item}>{item}</li>)}</ul></section>
        <section id="evaluation" className="clean-section"><h2 className="font-serif text-3xl font-semibold">Experimental evaluation</h2><ul className="mt-4 list-disc pl-5 text-sm leading-7 text-[var(--clean-muted)]">{project.experiments.map(item => <li key={item}>{item}</li>)}</ul><p className="mt-4 text-sm leading-7 text-[var(--clean-muted)]">Evaluation metrics: average displacement error (ADE), final displacement error (FDE), negative log-likelihood (NLL), predictive uncertainty and Pearson correlation.</p><p className="mt-4 text-sm leading-7">This overview describes the evaluation protocol; numerical benchmark results are not reported here.</p><TrajectoryMetricDemo /></section>
        <section id="limitations" className="clean-section"><h2 className="font-serif text-3xl font-semibold">Limitations and reproducibility</h2><ul className="mt-4 list-disc pl-5 text-sm leading-7 text-[var(--clean-muted)]">{project.limitations.map(item => <li key={item}>{item}</li>)}</ul></section>
        <section id="future-work" className="clean-section"><h2 className="font-serif text-3xl font-semibold">Future work</h2><p className="mt-4 text-sm leading-7">Proposed extensions, not completed experimental results.</p><ul className="mt-4 list-disc pl-5 text-sm leading-7 text-[var(--clean-muted)]">{project.future.map(item => <li key={item}>{item}</li>)}</ul></section>

      </article><Footer /></main>;
}
