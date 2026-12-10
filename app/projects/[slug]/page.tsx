import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { SiteNav } from "@/components/portfolio/SiteNav";
import { Footer } from "@/components/portfolio/Footer";
import { projectMap } from "@/data/projects";
import { publicProjectSlugs } from "@/data/publicRoutes";
import { publicThesisSummary } from "@/data/publicThesisSummary";

const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://panagiotagrosdouli.github.io/personalportfolio").replace(/\/$/, "");
const base=process.env.GITHUB_ACTIONS==="true"?"/personalportfolio":"";
export const dynamicParams = false;
export function generateStaticParams() { return [...publicProjectSlugs, "safecrossai"].map(slug => ({slug})); }
export async function generateMetadata({params}:{params:Promise<{slug:string}>}):Promise<Metadata> {
  const {slug: requestedSlug} = await params;
  const slug=requestedSlug==="safecrossai"?"diploma-thesis":requestedSlug;
  const project = projectMap[slug];
  if (!publicProjectSlugs.includes(slug)) return { title: "Page not found", robots: { index: false, follow: false } };
  return { title: project?.title ?? "Diploma thesis", description: project?.scientificQuestion ?? "Diploma thesis", alternates: { canonical: siteUrl + "/projects/" + slug + "/" } };
}
export default async function ProjectDetailPage({params}:{params:Promise<{slug:string}>}) {
  const {slug: requestedSlug} = await params;
  const slug=requestedSlug==="safecrossai"?"diploma-thesis":requestedSlug;
  const project = projectMap[slug];
  if (!publicProjectSlugs.some(value=>value===slug)) notFound();
  if(!project) notFound();
  return <main className="folio clean-portfolio pg-inner pg-thesis-study"><SiteNav />
      <article id="main-content" tabIndex={-1} className="clean-wrap clean-projects-body">
        <header className="clean-projects-head">
          <Link href="/projects" className="clean-link">← Selected projects</Link>
          <p className="clean-label mt-8">Diploma thesis · 2026 · Democritus University of Thrace</p>
          <h1 className="font-serif text-4xl font-semibold leading-tight tracking-tight md:text-5xl mt-4 max-w-4xl">{project.title}</h1>
          <p className="mt-5 max-w-3xl text-sm leading-7 text-[var(--clean-muted)]">Trajectory forecasting for pedestrians, cyclists, scooter riders and motorcyclists using the IMPTC dataset.</p>
          <div className="pg-evidence-tags mt-5"><span>GRU / LSTM</span><span>Transformer / Mamba-inspired SSM</span><span>GCN / MDN</span></div>
          <p className="mt-4 max-w-3xl text-sm leading-7 text-[var(--clean-muted)]">Inputs: trajectory history, velocity, distance, traffic-light state and spatial grids.</p>
          <p className="mt-4 max-w-3xl text-sm leading-7 text-[var(--clean-muted)]">{publicThesisSummary.technicalContribution} Evaluation included average and final displacement error (ADE/FDE) and negative log-likelihood for probabilistic forecasts. Detailed experimental results are not displayed in this public overview.</p>
        </header>
        <section className="clean-section" aria-labelledby="problem-heading">
          <p className="clean-label">01 / RESEARCH QUESTION</p><h2 id="problem-heading" className="font-serif text-3xl font-semibold">Forecasting motion at smart intersections</h2>
          <p className="mt-4">How can trajectory history and contextual observations help estimate future vulnerable road-user motion? This work compares model families rather than assuming a single architecture is universally best.</p>
          <figure className="pg-research-figure"><Image src={base+"/datasets/imptc/sample_01_overview.jpg"} alt="Smart-intersection dataset sample used in the diploma thesis" width={960} height={540} sizes="(max-width:760px) 90vw, 680px" /><figcaption>IMPTC dataset sample. Illustrates the input setting, not an experimental prediction.</figcaption></figure>
        </section>
        <section className="clean-section" aria-labelledby="method-heading">
          <p className="clean-label">02 / METHODOLOGY</p><h2 id="method-heading" className="font-serif text-3xl font-semibold">From observations to a forecast</h2>
          <ol className="pg-engineering-sequence pg-thesis-pipeline">
            <li><span>INPUTS</span><strong>Observed motion &amp; context</strong><p>Trajectory history, velocity, distance, signal state and spatial grids.</p></li>
            <li><span>MODELLING</span><strong>Comparative architectures</strong><p>Recurrent, attention-based, graph-based, state-space and probabilistic models.</p></li>
            <li><span>OUTPUT</span><strong>Future trajectories</strong><p>Deterministic or probabilistic forecasts, depending on the model.</p></li>
            <li><span>EVALUATION</span><strong>Forecast quality</strong><p>Average and final displacement error; likelihood for probabilistic forecasts.</p></li>
          </ol>
          <p className="pg-engineering-scope">Conceptual overview of the thesis methodology, not a claim that every model uses identical inputs or produces probabilistic outputs.</p>
        </section>
        <section className="clean-section" aria-labelledby="experiments-heading"><p className="clean-label">03 / EXPERIMENTAL DESIGN</p><h2 id="experiments-heading" className="font-serif text-3xl font-semibold">What was investigated</h2><ul className="pg-thesis-experiments">{publicThesisSummary.experiments.map(item=><li key={item}>{item}</li>)}</ul><p className="pg-engineering-scope">Detailed experimental results are intentionally not displayed in this public overview.</p><Link href="/research" className="clean-link">Research directions ↗</Link></section>
      </article><Footer /></main>;
}
