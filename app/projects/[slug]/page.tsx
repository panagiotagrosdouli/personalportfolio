import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SiteNav } from "@/components/portfolio/SiteNav";
import { Footer } from "@/components/portfolio/Footer";
import { ProjectSpecificVisual } from "@/components/portfolio/ProjectSpecificVisual";
import { projectMap, projects } from "@/data/projects";
import { projectMedia } from "@/data/projectMedia";

const base = process.env.GITHUB_ACTIONS === "true" ? "/personalportfolio" : "";
const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://panagiotagrosdouli.github.io/personalportfolio").replace(/\/$/, "");
export function generateStaticParams() { return projects.map(project => ({ slug: project.slug })); }
export async function generateMetadata({params}:{params:Promise<{slug:string}>}):Promise<Metadata> {
  const {slug} = await params;
  const project = projectMap[slug];
  return { title: project?.shortTitle ?? "Project", description: project?.scientificQuestion ?? "Research project", alternates: { canonical: siteUrl + "/projects/" + slug + "/" } };
}
function Section({label,children}:{label:string;children:React.ReactNode}) {
  return <section className="grid gap-4 border-t border-[#dce8f0] py-9 md:grid-cols-[195px_minmax(0,1fr)] md:gap-9"><h2 className="pt-1 text-xs font-semibold uppercase tracking-[.15em] text-[#078da8]">{label}</h2><div className="min-w-0">{children}</div></section>;
}
function SimpleList({items}:{items:string[]}) {return <ul className="space-y-3">{items.map(item=><li key={item} className="border-l border-[#adcede] pl-4 text-sm leading-7 text-[#526780]">{item}</li>)}</ul>;}

export default async function ProjectDetailPage({params}:{params:Promise<{slug:string}>}) {
  const {slug} = await params;
  const project = projectMap[slug];
  if(!project) notFound();
  const media = projectMedia[slug];

  return <main className="min-h-screen bg-[#fbfcfe] text-[#132546]">
    <SiteNav/>
    <article className="mx-auto max-w-6xl px-6 pb-20 pt-10 md:px-10 md:pb-24 md:pt-16">
      <Link href="/projects" className="text-sm font-semibold text-[#087e99] hover:underline">← All projects</Link>
      <header className="mt-10">
        <p className="text-xs font-semibold uppercase tracking-[.16em] text-[#078da8]">{project.status} · {project.year}</p>
        <h1 className="mt-5 max-w-5xl font-serif text-5xl font-semibold leading-[.98] tracking-[-.05em] md:text-7xl">{project.title}</h1>
        <p className="mt-6 max-w-3xl text-lg leading-9 text-[#526780]">{project.scientificQuestion}</p>
        {project.repositoryUrl ? <a href={project.repositoryUrl} target="_blank" rel="noreferrer" className="mt-6 inline-block border-b border-[#0b9cbb] pb-1 text-sm font-semibold text-[#087e99]">Source repository ↗</a>:<p className="mt-5 text-xs text-[#647b90]">Public repository link not available for this project.</p>}
      </header>

      {media ? <figure className="mt-12"><div className="overflow-hidden rounded-xl border border-[#dce8f0] bg-[#edf6fa]"><Image src={base + media.src} alt={media.alt} width={1200} height={720} className="max-h-[550px] w-full object-contain"/></div><figcaption className="mt-2 text-xs text-[#647b90]">{media.label}</figcaption></figure>:null}

      <div className="mt-12">
        <Section label="Research motivation"><p className="font-serif text-3xl leading-tight tracking-[-.025em]">{project.objective}</p><p className="mt-5 text-sm leading-8 text-[#526780]">{project.overview}</p></Section>
        <Section label="Technical approach"><p className="mb-6 text-sm leading-8 text-[#526780]">{project.technicalContribution}</p><SimpleList items={project.methodology}/></Section>
        <Section label="Implementation status">
          <h3 className="font-serif text-2xl font-semibold">Documented implementation</h3>
          <p className="mt-1 mb-5 text-xs leading-6 text-[#647b90]">Features reported in the project record. Inclusion does not independently establish a passed runtime or benchmark.</p>
          <SimpleList items={project.implemented}/>
          {project.prototype.length ? <div className="mt-8"><h3 className="font-serif text-2xl font-semibold">Research prototypes</h3><div className="mt-4"><SimpleList items={project.prototype}/></div></div>:null}
        </Section>
      </div>
      <ProjectSpecificVisual slug={project.slug}/>
      {project.evidence?.length ? <Section label="Project figures"><div className="grid gap-6 md:grid-cols-2">{project.evidence.map(item=><figure key={item.src}><div className="overflow-hidden rounded-xl border border-[#dce8f0] bg-white"><Image src={base+item.src} alt={item.title} width={900} height={650} className="h-auto max-h-80 w-full object-contain"/></div><figcaption className="mt-3"><strong className="text-sm">{item.title}</strong><p className="mt-1 text-xs leading-6 text-[#526780]">{item.caption}</p></figcaption></figure>)}</div></Section>:null}
      <Section label="Evaluation">
        <p className="mb-5 text-xs leading-6 text-[#647b90]">Metrics listed below describe the evaluation protocol or project record. They are not scores unless an underlying measured result is provided.</p>
        <div className="grid gap-10 md:grid-cols-2"><div><h3 className="mb-5 font-serif text-2xl font-semibold">Experiments</h3><SimpleList items={project.experiments}/></div><div><h3 className="mb-5 font-serif text-2xl font-semibold">Evaluation dimensions</h3><SimpleList items={project.metrics}/></div></div>
      </Section>
      <Section label="Limitations"><SimpleList items={project.limitations}/></Section>
      <Section label="Next steps"><SimpleList items={project.planned.slice(0,5)}/></Section>
      <details className="border-y border-[#dce8f0] py-6"><summary className="cursor-pointer text-sm font-semibold text-[#087e99]">Further research context and questions</summary><div className="grid gap-8 pt-7 md:grid-cols-2"><div><h3 className="font-serif text-2xl">Research questions</h3><div className="mt-4"><SimpleList items={project.questions}/></div></div><div><h3 className="font-serif text-2xl">Relevant topics</h3><div className="mt-4"><SimpleList items={project.literature}/></div></div></div></details>
    </article>
    <Footer/>
  </main>;
}
