import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SiteNav } from "@/components/portfolio/SiteNav";
import { Footer } from "@/components/portfolio/Footer";
import { DynNavResearch } from "@/components/portfolio/DynNavResearch";
import { publicResearch, publicResearchMap } from "@/data/publicResearch";
import { selectedProjectSlugs } from "@/data/selectedResearch";

const base = process.env.GITHUB_ACTIONS === "true" ? "/personalportfolio" : "";
import { canonicalUrl } from "@/lib/site";
export const dynamicParams = false;

export function generateStaticParams() {
  return selectedProjectSlugs.map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const publicStudy = publicResearchMap[slug as keyof typeof publicResearchMap];
  if (!publicStudy) return { title: "Research" };
  return {
    title: publicStudy.title,
    description: publicStudy.summary,
    alternates: { canonical: canonicalUrl(`/projects/${slug}/`) },
    openGraph: { title: publicStudy.title, description: publicStudy.summary, type: "article" },
  };
}

export default async function ProjectDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!selectedProjectSlugs.some((candidate) => candidate === slug)) notFound();
  if (slug === "dynnav") return <main className="folio clean-portfolio"><SiteNav /><DynNavResearch /><Footer /></main>;

  const project = publicResearch[0];
  return <main className="folio clean-portfolio"><SiteNav />
    <article className="clean-wrap clean-projects-body thesis-page">
      <header className="clean-projects-head thesis-page-head">
        <Link href="/projects" className="clean-link">← Selected work</Link>
        <p className="clean-label">Completed diploma thesis · Democritus University of Thrace · 2026</p>
        <h1 className="clean-page-title">{project.title}</h1>
        <p className="research-page-lead">A study of data-driven trajectory forecasting for vulnerable road users at smart intersections, motivated by the need for autonomous systems to anticipate how pedestrians, cyclists and other road users may move.</p>
        <p className="thesis-grade-note">Diploma thesis grade: 10/10, as listed in the Curriculum Vitae.</p>
        <nav className="thesis-jump" aria-label="Thesis sections"><a href="#motivation">Motivation</a><a href="#data">Data</a><a href="#methods">Methods</a><a href="#evaluation">Evaluation</a><a href="#limitations">Limits</a></nav>
      </header>
      <section id="motivation" className="clean-section thesis-overview">
        <div><p className="clean-label">Research overview</p><h2>Can context improve future-motion prediction?</h2><p>{project.abstract}</p><p className="thesis-question">{project.scientificQuestion}</p></div>
        <figure><Image src={base + project.image} alt={project.alt} width={1200} height={720} className="w-full h-auto" /><figcaption>Example scene from the IMPTC dataset · observed dataset imagery, not a model prediction or thesis result.</figcaption></figure>
      </section>
      <section id="data" className="clean-section thesis-columns">
        <div><p className="clean-label">Dataset and representation</p><h2>Trajectories with scene context</h2><p>The thesis examines vulnerable road-user trajectories at smart intersections and contextual inputs described in the project materials, including velocity, distance, traffic-light state and spatial grids. The attached dataset image is an example of the source data; it is not output from the trained models.</p></div>
        <div><p className="clean-label">Scientific motivation</p><h2>Forecasting for safer decisions</h2><p>Autonomous driving systems need estimates of where vulnerable road users may move next. The work compares trajectory-history-only inputs with contextual formulations to study the role of scene information and interactions.</p></div>
      </section>
      <section id="methods" className="clean-section thesis-methods">
        <div className="clean-section-title"><p className="clean-label">Methodological framework</p><h2>Model families and study design</h2></div>
        <p>The thesis compares deterministic and probabilistic forecasting approaches, along with contextual and sampling ablations. The documented model families include recurrent networks, attention and state-space models, graph-based interaction models, and mixture-density output.</p>
        <ul className="thesis-model-list">{project.methodology.map((item) => <li key={item}>{item}</li>)}</ul>
        <ul className="thesis-experiment-list">{project.experiments.map((item) => <li key={item}>{item}</li>)}</ul>
      </section>
      <section id="evaluation" className="clean-section thesis-evaluation">
        <div><p className="clean-label">Evaluation</p><h2>Metrics used in the thesis</h2><p>Average displacement error (ADE) is the mean Euclidean distance between predicted and observed positions over forecast steps. Final displacement error (FDE) is the distance at the final forecast step. Negative log-likelihood (NLL) evaluates the probability a probabilistic model assigns to the observed trajectory.</p><p>The thesis materials list ADE, FDE, NLL, predictive uncertainty and Pearson correlation for evaluation. The available portfolio materials do not establish a final, filtered set of numerical results, so no benchmark values or model ranking are presented here.</p></div>
        <div className="thesis-metric-list">{project.metrics.slice(0, 3).map((metric) => <span key={metric}>{metric}<small>{metric === "ADE" ? "mean forecast displacement" : metric === "FDE" ? "final-step displacement" : "probability assigned to observed trajectory"}</small></span>)}</div>
      </section>
      <section id="limitations" className="clean-section thesis-limits">
        <div className="clean-section-title"><p className="clean-label">Limitations and next steps</p><h2>Reproducibility matters</h2></div>
        <ul>{project.limitations.map((item) => <li key={item}>{item}</li>)}</ul>
        <p>Future directions described in the thesis project materials include {project.future.join(", ")}. They are research directions, not completed results.</p>
      </section>
    </article><Footer /></main>;
}
