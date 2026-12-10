import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SiteNav } from "@/components/portfolio/SiteNav";
import { Footer } from "@/components/portfolio/Footer";
import { projectMap } from "@/data/projects";
import { publicProjectSlugs } from "@/data/publicRoutes";
import { publicThesisSummary } from "@/data/publicThesisSummary";

const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://panagiotagrosdouli.github.io/personalportfolio").replace(/\/$/, "");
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
          <Link href="/research" className="clean-link mt-5 inline-block">Research methodology and interests ↗</Link>
        </header>
      </article><Footer /></main>;
}
