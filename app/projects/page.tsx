import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { SiteNav } from "@/components/portfolio/SiteNav";
import { Footer } from "@/components/portfolio/Footer";
export const metadata:Metadata={title:"Selected research",description:"Research case studies in human motion forecasting, robotic perception and autonomous navigation by Panagiota Grosdouli."};
const base=process.env.GITHUB_ACTIONS==="true"?"/personalportfolio":"";
import { projects } from "@/data/projects";
const items=[
{slug:"safecrossai",number:"01",type:"MEng diploma thesis · 2026 · 10/10",name:"SafeCrossAI",subtitle:"Trajectory forecasting for vulnerable road users at smart intersections.",image:"/datasets/imptc/sample_01_overview.jpg",alt:"Smart-intersection scene from the thesis dataset",keywords:["Deep learning","Motion forecasting","Road safety"],summary:"Forecasting motion at smart intersections."},
];
const featuredMedia: Record<string, {image:string; alt:string}> = {
  dynnav: {image:"/project-media/dynnav-routes.png",alt:"Grid-world simulation route comparison"},
  "adaptive-multimodal-slam": {image:"",alt:"Conceptual adaptive SLAM architecture"},
  "uncertainty-aware-navigation": {image:"",alt:"Conceptual navigation architecture"},
};
for (const project of projects) {
  if (project.slug === "safecrossai") continue;
  const media = featuredMedia[project.slug] ?? {image:"",alt:""};
  items.push({slug:project.slug,number:String(items.length+1).padStart(2,"0"),type:project.status,name:project.shortTitle,subtitle:project.objective,...media,keywords:project.tags,summary:project.technicalContribution});
}
export default function ProjectsPage(){
 return <main className="min-h-screen"><SiteNav/>
 <section className="bg-[radial-gradient(ellipse_at_80%_10%,#e0f2f8,#f8fbfd_55%,#fff_100%)]"><div className="mx-auto max-w-7xl px-6 py-20 md:px-10 md:py-28"><p className="text-[11px] font-bold uppercase tracking-[.25em] text-[#04abc6]">Selected research / Evidence & methods</p><h1 className="mt-6 max-w-5xl font-serif text-7xl leading-[.88] tracking-[-.06em] text-[#142549] md:text-[7.5rem]">Ideas into<br/><span className="italic text-[#08acc8]">experiments.</span></h1><p className="mt-8 max-w-2xl text-lg leading-8 text-[#62738c]">Selected research and engineering case studies, with methods, implementation scope and limitations.</p></div></section>
 <section className="mx-auto max-w-7xl px-6 py-16 md:px-10 md:py-24"><div className="grid gap-9">{items.map(x=><Link key={x.slug} href={`/projects/${x.slug}`} className="group grid overflow-hidden rounded-2xl border border-[#d6e4ef] bg-white shadow-[0_14px_45px_#102e4d0a] transition hover:-translate-y-1 hover:shadow-[0_25px_65px_#102e4d18] lg:grid-cols-[.9fr_1.1fr]"><div className="flex flex-col justify-center bg-[#e6f2f8] p-5"><span className="self-start rounded-full bg-white/90 px-4 py-2 text-[10px] font-semibold uppercase tracking-[.17em] text-[#3d5d78]">{x.type}</span><div className="relative mt-3 min-h-48 aspect-video">{x.image ? <Image src={`${base}${x.image}`} alt={x.alt} fill sizes="(max-width:1024px) 100vw, 45vw" className="object-contain p-2 transition duration-500 group-hover:scale-[1.02]"/> : <div className="flex min-h-full flex-col justify-center px-4 py-4"><p className="text-xs font-semibold uppercase tracking-[.17em] text-[#3d5d78]">Research overview</p><p className="mt-4 text-sm leading-6 text-[#3a5472]">{x.summary}</p></div>}</div></div><div className="flex flex-col justify-center p-8 md:p-12"><p className="text-[11px] font-bold uppercase tracking-[.23em] text-[#08a9c6]">Research case {x.number}</p><h2 className="mt-5 font-serif text-5xl font-semibold leading-none tracking-[-.05em] text-[#17284b] md:text-6xl">{x.name}</h2><p className="mt-5 text-lg font-semibold text-[#3a5472]">{x.subtitle}</p><p className="mt-8 text-sm font-semibold text-[#069eb9]">Read the case study ↗</p></div></Link>)}</div>

 <div className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{[
 {src:"/datasets/imptc/sample_01_overview.jpg",label:"Intersection scene",href:"/projects/safecrossai"},
 {src:"/datasets/imptc/sample_04_vru_tracks.jpg",label:"Observed trajectories",href:"/projects/safecrossai"},
 ].map(image=><Link href={image.href} key={image.label} className="group overflow-hidden rounded-xl border border-[#dbe7ef] bg-[#f0f7fb]"><div className="relative h-56"><Image src={`${base}${image.src}`} alt={image.label} fill sizes="(max-width:640px) 100vw, 25vw" className="object-contain p-3 transition duration-500 group-hover:scale-105"/></div><p className="bg-white px-4 py-4 text-sm font-semibold text-[#365571]">{image.label} ↗</p></Link>)}</div>
 <div className="mt-16 border-t border-[#dbe7ef] pt-9"><p className="text-[11px] font-bold uppercase tracking-[.2em] text-[#06a9c5]">More of the research landscape</p><div className="mt-6 grid gap-4 md:grid-cols-3">{[{name:"Research vision",href:"/research",description:"The questions linking perception, uncertainty and decisions."},{name:"Research agenda",href:"/research-agenda",description:"Longer-term directions and proposed research."},{name:"Curriculum vitae",href:"/cv",description:"Academic training, technical toolkit and experience."}].map(x=><Link href={x.href} key={x.name} className="rounded-xl border border-[#deebf2] bg-[#f4f9fb] p-6 transition hover:bg-[#eaf5f9]"><h3 className="font-serif text-3xl font-semibold">{x.name} ↗</h3><p className="mt-3 text-sm leading-6 text-[#647891]">{x.description}</p></Link>)}</div></div></section><Footer/>
 </main>;
}