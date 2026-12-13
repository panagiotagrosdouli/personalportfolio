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
        <header className="clean-projects-head pg-thesis-editorial-head">
          <Link prefetch={false} href="/projects" className="clean-link">← Selected projects</Link>
          <p className="clean-label mt-8">Diploma thesis · {publicProfile.graduation} · {publicProfile.university}</p>
          <div className="pg-thesis-lead-grid"><div><p className="pg-case-kicker">FORECASTING MOTION / 2026</p><h1>{publicThesisSummary.title}</h1>
          <p className="mt-5 max-w-3xl text-sm leading-7 text-[var(--clean-muted)]">Trajectory forecasting for pedestrians, cyclists, scooter riders and motorcyclists using the IMPTC dataset.</p>
          <div className="pg-evidence-tags mt-5"><span>GRU / LSTM</span><span>Transformer / Mamba-inspired SSM</span><span>GCN / MDN</span></div>
          <p className="pg-thesis-byline">{publicProfile.name} · {publicProfile.degree} · Grade {publicProfile.thesisGrade}</p></div>
        <figure className="pg-thesis-feature-image"><Image src={(process.env.GITHUB_ACTIONS==="true"?"/personalportfolio":"")+"/datasets/imptc/sample_01_overview.jpg"} alt="Smart-intersection dataset sample used in the diploma thesis" width={320} height={314} sizes="(max-width:760px) 90vw, 428px"/><figcaption>IMPTC dataset sample — research context, not a model prediction.</figcaption></figure></div></header>
        <div className="pg-thesis-summary-strip" aria-label="Thesis research overview">
          <div><p className="clean-label">RESEARCH QUESTION</p><p className="pg-reading-copy">{publicThesisSummary.scientificQuestion}</p></div>
          <div><p className="clean-label">METHODOLOGY</p><p className="pg-reading-copy">{publicThesisSummary.technicalContribution} Evaluation included ADE, FDE and NLL, according to model output. Detailed experimental results are not publicly displayed.</p><Link prefetch={false} href="/research#method-heading" className="clean-link">Explore the full methodology ↗</Link></div>
        </div>
        <section className="clean-section"><p className="clean-label">RELATED EDUCATIONAL EXPERIMENT</p><p className="pg-reading-copy">How might prediction uncertainty affect a robot’s decision to move or hold? This separate simulation study explores forecast calibration without using thesis-trained weights.</p><Link prefetch={false} className="clean-link" href="/research/freezing-robot">Explore the freezing robot ↗</Link></section>
      </article><Footer journey="thesis" /></main>;
}
