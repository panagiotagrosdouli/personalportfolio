import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SiteNav } from "@/components/portfolio/SiteNav";
import { Footer } from "@/components/portfolio/Footer";
import { projectMap } from "@/data/projects";
import { projectMedia } from "@/data/projectMedia";

const base = process.env.GITHUB_ACTIONS === "true" ? "/personalportfolio" : "";
const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://panagiotagrosdouli.github.io/personalportfolio").replace(/\/$/, "");
export function generateStaticParams() { return [{ slug: "safecrossai" }, { slug: "dynnav" }]; }
export async function generateMetadata({params}:{params:Promise<{slug:string}>}):Promise<Metadata> {
  const {slug} = await params;
  const project = projectMap[slug];
  return { title: project?.title ?? "Diploma thesis", description: project?.scientificQuestion ?? "Research project", alternates: { canonical: siteUrl + "/projects/" + slug + "/" } };
}
export default async function ProjectDetailPage({params}:{params:Promise<{slug:string}>}) {
  const {slug} = await params;
  const project = projectMap[slug];
  if (!project || !["safecrossai", "dynnav"].includes(slug)) notFound();
  const isThesis = slug === "safecrossai";
  const media = projectMedia[slug];
  return <main className="folio clean-portfolio"><SiteNav />
      <article className="clean-wrap clean-projects-body">
        <header className="clean-projects-head">
          <Link href="/projects" className="clean-link">← Projects</Link>
          <p className="clean-label mt-8">{isThesis ? "Diploma thesis · 2026 · Democritus University of Thrace" : "Independent robotics research · 2025–present"}</p>
          <h1 className="font-serif text-4xl font-semibold leading-tight tracking-tight md:text-5xl mt-4 max-w-4xl">{project.title}</h1>
          <nav className="thesis-jump" aria-label="Thesis sections"><a href="#abstract">Abstract</a><a href="#methodology">Methodology</a><a href="#evaluation">Evaluation</a><a href="#limitations">Limitations</a></nav>
        </header>
        <section id="abstract" className="clean-section grid gap-8 md:grid-cols-[1.25fr_1fr]">
          <div><h2 className="font-serif text-3xl font-semibold">Abstract</h2><p className="pg-case-lead">{project.overview}</p><h3 className="pg-mini-heading">Scientific question</h3><p className="pg-case-lead">{project.scientificQuestion}</p></div>
          {isThesis && media && <figure><Image src={base + media.src} alt={media.alt} width={1200} height={720} className="w-full h-auto rounded-sm" /><figcaption className="mt-2 text-xs text-[var(--clean-muted)]">Example scene from the dataset used in the thesis.</figcaption></figure>}
        </section>
        <section id="methodology" className="clean-section"><h2 className="font-serif text-3xl font-semibold">Methodology</h2><p className="mt-4 max-w-3xl text-sm leading-7 text-[var(--clean-muted)]">{project.technicalContribution}</p><ul className="mt-4 list-disc pl-5 text-sm leading-7 text-[var(--clean-muted)]">{project.methodology.map(item => <li key={item}>{item}</li>)}</ul></section>
        <section id="evaluation" className="clean-section"><h2 className="font-serif text-3xl font-semibold">Experimental evaluation</h2><ul className="mt-4 list-disc pl-5 text-sm leading-7 text-[var(--clean-muted)]">{project.experiments.map(item => <li key={item}>{item}</li>)}</ul><h3 className="pg-mini-heading">Evaluation metrics</h3><div className="pg-tag-list">{project.metrics.map(metric => <span key={metric}>{metric}</span>)}</div>{isThesis ? <p className="pg-evidence-note">Numerical results are not reproduced here without a verified results table.</p> : <div className="pg-evidence-grid"><div><strong>36/36</strong><span>Static planner requests succeeded</span></div><div><strong>8/8</strong><span>Valid dynamic event trials</span></div><div><strong>n = 1</strong><span>Dynamic commissioning scope</span></div></div>}</section>
        <section className="clean-section"><h2 className="font-serif text-3xl font-semibold">Implemented work</h2><ul className="pg-case-list">{project.implemented.map(item => <li key={item}>{item}</li>)}</ul>{!isThesis && <><h3 className="pg-mini-heading">Retained commissioning evidence</h3><ul className="pg-case-list">{project.prototype.map(item => <li key={item}>{item}</li>)}</ul></>}</section>
        <section id="limitations" className="clean-section"><h2 className="font-serif text-3xl font-semibold">Limitations &amp; next steps</h2><ul className="pg-case-list">{project.limitations.map(item => <li key={item}>{item}</li>)}</ul><h3 className="pg-mini-heading">Future work</h3><ul className="pg-case-list">{project.future.map(item => <li key={item}>{item}</li>)}</ul>{project.repositoryUrl && <a className="clean-primary inline-block mt-5" href={project.repositoryUrl} target="_blank" rel="noreferrer">Source repository ↗</a>}</section>

      </article><Footer /></main>;
}
