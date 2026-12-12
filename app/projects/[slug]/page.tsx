import { publicProfile } from "@/data/publicProfile";
import { canonical } from "@/lib/siteMetadata";
import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { SiteNav } from "@/components/portfolio/SiteNav";
import { Footer } from "@/components/portfolio/Footer";

import { publicProjectSlugs } from "@/data/publicRoutes";
import { publicThesisSummary } from "@/data/publicThesisSummary";

export const dynamicParams = false;
export function generateStaticParams() { return [...publicProjectSlugs, "safecrossai"].map(slug => ({slug})); }
export async function generateMetadata({params}:{params:Promise<{slug:string}>}):Promise<Metadata> {
  const {slug: requestedSlug} = await params;
  const slug=requestedSlug==="safecrossai"?"diploma-thesis":requestedSlug;
  if (!publicProjectSlugs.includes(slug)) return { title: "Page not found", robots: { index: false, follow: false } };
  return { title: publicThesisSummary.title, description: publicThesisSummary.scientificQuestion, alternates: { canonical: canonical("projects/" + slug) }, ...(requestedSlug==="safecrossai"?{robots:{index:false,follow:true}}:{}) };
}
export default async function ProjectDetailPage({params}:{params:Promise<{slug:string}>}) {
  const {slug: requestedSlug} = await params;
  const slug=requestedSlug==="safecrossai"?"diploma-thesis":requestedSlug;
  if (!publicProjectSlugs.some(value=>value===slug)) notFound();

  return <main className="folio clean-portfolio pg-inner pg-thesis-study"><SiteNav />
      <article id="main-content" tabIndex={-1} className="clean-wrap clean-projects-body">
        <header className="clean-projects-head">
          <Link prefetch={false} href="/projects" className="clean-link">← Selected projects</Link>
          <p className="clean-label mt-8">Diploma thesis · {publicProfile.graduation} · {publicProfile.university}</p>
          <h1 className="font-serif text-4xl font-semibold leading-tight tracking-tight md:text-5xl mt-4 max-w-4xl">{publicThesisSummary.title}</h1>
          <p className="mt-5 max-w-3xl text-sm leading-7 text-[var(--clean-muted)]">Trajectory forecasting for pedestrians, cyclists, scooter riders and motorcyclists using the IMPTC dataset.</p>
          <div className="pg-evidence-tags mt-5"><span>GRU / LSTM</span><span>Transformer / Mamba-inspired SSM</span><span>GCN / MDN</span></div>
          <p className="mt-4 max-w-3xl text-sm leading-7 text-[var(--clean-muted)]">Inputs: trajectory history, velocity, distance, traffic-light state and spatial grids.</p>
          <p className="mt-4 max-w-3xl text-sm leading-7 text-[var(--clean-muted)]">{publicThesisSummary.technicalContribution} Evaluation included average and final displacement error (ADE/FDE) and negative log-likelihood for probabilistic forecasts. Detailed experimental results are not displayed in this public overview.</p>
        </header>
        <figure className="pg-thesis-feature-image"><Image src={(process.env.GITHUB_ACTIONS==="true"?"/personalportfolio":"")+"/datasets/imptc/sample_01_overview.jpg"} alt="Smart-intersection dataset sample used in the diploma thesis" width={960} height={540} sizes="(max-width:760px) 90vw, 1000px"/><figcaption>IMPTC dataset sample — research context, not a model prediction.</figcaption></figure>
        <section className="clean-section" aria-labelledby="thesis-question"><p className="clean-label">01 / RESEARCH QUESTION</p><h2 id="thesis-question">{publicThesisSummary.scientificQuestion}</h2><p className="pg-reading-copy">{publicThesisSummary.technicalContribution}</p></section>
        <section className="clean-section" aria-labelledby="thesis-method"><p className="clean-label">02 / EXPERIMENTAL DESIGN</p><h2 id="thesis-method">From context to future trajectories</h2><ol className="pg-engineering-sequence pg-thesis-pipeline"><li><span>OBSERVE</span><strong>Motion history</strong><p>Trajectory history and velocity.</p></li><li><span>CONTEXT</span><strong>Spatial information</strong><p>Distance, signal state and spatial grids.</p></li><li><span>FORECAST</span><strong>Model comparison</strong><p>Recurrent, graph, attention, state-space and mixture-density models.</p></li><li><span>EVALUATE</span><strong>Displacement and likelihood</strong><p>ADE, FDE and NLL, according to model output.</p></li></ol><ul className="pg-thesis-experiments">{publicThesisSummary.experiments.map(item=><li key={item}>{item}</li>)}</ul><p className="pg-engineering-scope">Methodology overview; detailed experimental results are not publicly displayed.</p><Link prefetch={false} href="/research" className="clean-primary">Research methodology and interests ↗</Link></section>
      </article><Footer /></main>;
}
