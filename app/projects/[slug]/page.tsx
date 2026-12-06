import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SiteNav } from "@/components/portfolio/SiteNav";
import { Footer } from "@/components/portfolio/Footer";
import { projectMap } from "@/data/projects";
import { projectMedia } from "@/data/projectMedia";
import { selectedProjectSlugs } from "@/data/selectedResearch";

const base = process.env.GITHUB_ACTIONS === "true" ? "/personalportfolio" : "";
const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://panagiotagrosdouli.github.io/personalportfolio").replace(/\/$/, "");
export function generateStaticParams() { return selectedProjectSlugs.map(slug => ({slug})); }
export async function generateMetadata({params}:{params:Promise<{slug:string}>}):Promise<Metadata> {
  const {slug} = await params;
  const project = projectMap[slug];
  return { title: project?.title ?? "Diploma thesis", description: project?.scientificQuestion ?? "Research project", alternates: { canonical: siteUrl + "/projects/" + slug + "/" } };
}
export default async function ProjectDetailPage({params}:{params:Promise<{slug:string}>}) {
  const {slug} = await params;
  const project = projectMap[slug];
  if(!project || !selectedProjectSlugs.some(s => s === slug)) notFound();
  const isThesis = slug === "safecrossai";
  const media = projectMedia[slug];
  return <main className="folio clean-portfolio"><SiteNav />
      <article className="clean-wrap clean-projects-body">
        <header className="clean-projects-head">
          <Link href="/projects" className="clean-link">← Projects</Link>
          <p className="clean-label mt-8">{isThesis ? "Diploma thesis · 2026 · Democritus University of Thrace" : project.subtitle}</p>
          <h1 className="font-serif text-4xl font-semibold leading-tight tracking-tight md:text-5xl mt-4 max-w-4xl">{project.title}</h1>
          <p className="mt-4">{isThesis ? "Integrated MEng · Thesis grade: 10/10" : project.scientificQuestion}</p>
          {project.github && project.repositoryUrl && <a className="clean-link mt-4 inline-block" href={project.repositoryUrl}>GitHub repository ↗</a>}
          {isThesis && <a className="clean-link mt-4 inline-block" href="https://github.com/PanagiotaGr/Trajectory-Prediction-of-Vulnerable-Road-Users-">Thesis code ↗</a>}
          <nav className="thesis-jump" aria-label="Project sections"><a href="#abstract">Abstract</a><a href="#methodology">Methodology</a><a href="#evaluation">Evaluation</a><a href="#limitations">Limitations</a></nav>
        </header>
        <section id="abstract" className="clean-section grid gap-8 md:grid-cols-[1.25fr_1fr]">
          <div><h2 className="font-serif text-3xl font-semibold">Abstract</h2><p className="mt-4 text-sm leading-7 text-[var(--clean-muted)]">{project.overview}</p></div>
          {media && <figure><Image src={base + media.src} alt={media.alt} width={1200} height={720} className="w-full h-auto rounded-sm" /><figcaption className="mt-2 text-xs text-[var(--clean-muted)]">{media.label}</figcaption></figure>}
        </section>
        <section id="methodology" className="clean-section"><h2 className="font-serif text-3xl font-semibold">Methodology</h2><p className="mt-4 max-w-3xl text-sm leading-7 text-[var(--clean-muted)]">{project.technicalContribution}</p><ul className="mt-4 list-disc pl-5 text-sm leading-7 text-[var(--clean-muted)]">{project.methodology.map(item => <li key={item}>{item}</li>)}</ul></section>
        <section id="evaluation" className="clean-section"><h2 className="font-serif text-3xl font-semibold">Experimental evaluation</h2><ul className="mt-4 list-disc pl-5 text-sm leading-7 text-[var(--clean-muted)]">{project.experiments.map(item => <li key={item}>{item}</li>)}</ul><p className="mt-4 text-sm leading-7 text-[var(--clean-muted)]"><strong>Evaluation metrics:</strong> {project.metrics.join(" · ")}</p></section>

        <section className="clean-section"><h2 className="font-serif text-3xl font-semibold">Implemented work</h2><ul className="mt-4 list-disc pl-5 text-sm leading-7 text-[var(--clean-muted)]">{project.implemented.map(item => <li key={item}>{item}</li>)}</ul></section>
        <section className="clean-section"><h2 className="font-serif text-3xl font-semibold">Current evidence &amp; scope</h2><ul className="mt-4 list-disc pl-5 text-sm leading-7 text-[var(--clean-muted)]">{project.prototype.map(item => <li key={item}>{item}</li>)}</ul>{slug === "dynnav" && <figure className="mt-6"><Image src={base + "/project-media/dynnav-returnability.png"} alt="DynNav controlled grid-world returnability comparison" width={1000} height={600} className="h-auto max-w-full rounded-sm" /><figcaption className="mt-2 text-xs text-[var(--clean-muted)]">Controlled simulation figure, not physical robot validation.</figcaption></figure>}</section>
        <section id="limitations" className="clean-section"><h2 className="font-serif text-3xl font-semibold">Limitations</h2><ul className="mt-4 list-disc pl-5 text-sm leading-7 text-[var(--clean-muted)]">{project.limitations.map(item => <li key={item}>{item}</li>)}</ul></section>
        <section className="clean-section"><h2 className="font-serif text-3xl font-semibold">Next steps</h2><ul className="mt-4 list-disc pl-5 text-sm leading-7 text-[var(--clean-muted)]">{project.future.map(item => <li key={item}>{item}</li>)}</ul></section>
      </article><Footer /></main>;
}
