import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { SiteNav } from "@/components/portfolio/SiteNav";
import { Footer } from "@/components/portfolio/Footer";
export const metadata: Metadata = { title:"About", description:"Background and interests of Panagiota Grosdouli, electrical and computer engineer working in AI and robotics." };
const base = process.env.GITHUB_ACTIONS === "true" ? "/personalportfolio" : "";
const interests = [
  { title:"Writing & storytelling", text:"Long-form fiction and the relationship between technology, autonomy and human choice.", url:"/writing", external:false },
  { title:"Music & radio", text:"Songwriting and creative broadcasting.", url:"https://panagiotagrosdouli.github.io/radio/", external:true },
  { title:"Photography & movement", text:"Visual observation, running, aviation and film.", url:"", external:false },
];
export default function AboutPage() {
  return <main className="min-h-screen bg-[#fbfcfe] text-[#132546]"><SiteNav/>
    <header className="mx-auto grid max-w-6xl items-center gap-10 px-6 pb-16 pt-16 md:px-10 md:pt-24 lg:grid-cols-[1.15fr_.85fr]">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[.17em] text-[#078da8]">The person behind the work</p>
        <h1 className="mt-5 font-serif text-6xl font-semibold leading-[.94] tracking-[-.05em] md:text-7xl">About <span className="italic text-[#0ba7c0]">me.</span></h1>
        <p className="mt-7 max-w-xl text-lg leading-9 text-[#526780]">I am an Electrical and Computer Engineer interested in the intersection of artificial intelligence, perception and reliable autonomous systems.</p>
        <p className="mt-5 max-w-xl text-sm leading-8 text-[#526780]">My integrated MEng at Democritus University of Thrace included a diploma thesis on predicting vulnerable road-user trajectories. During an internship at OZZIE Robotics, I worked on computer-vision components for an autonomous delivery robot.</p>
        <Link href="/cv" className="mt-7 inline-block border-b border-[#0b9cbb] pb-1 text-sm font-semibold text-[#087e99]">Education &amp; experience ↗</Link>
      </div>
      <figure className="relative mx-auto w-full max-w-[330px]"><div aria-hidden="true" className="absolute -bottom-4 -right-4 h-full w-full rounded-t-[190px] rounded-b-2xl border-2 border-[#33c3d6]"/><Image src={base + "/profile.png"} alt="Portrait of Panagiota Grosdouli" width={720} height={900} sizes="(max-width:1024px)85vw,330px" className="relative aspect-[4/5] w-full rounded-t-[190px] rounded-b-2xl object-cover"/></figure>
    </header>
    <section className="border-t border-[#e1ebf2] bg-[#f5f9fb]">
      <div className="mx-auto max-w-6xl px-6 py-16 md:px-10 md:py-20">
        <p className="text-xs font-semibold uppercase tracking-[.17em] text-[#078da8]">Beyond engineering</p>
        <h2 className="mt-4 font-serif text-4xl font-semibold tracking-[-.035em]">The creative side.</h2>
        <div className="mt-9 grid gap-8 md:grid-cols-3">{interests.map(interest=><div key={interest.title} className="border-t border-[#cadce7] pt-5"><h3 className="font-serif text-2xl font-semibold">{interest.title}</h3><p className="mt-3 text-sm leading-7 text-[#526780]">{interest.text}</p>{interest.url?(interest.external?<a className="mt-4 inline-block text-sm font-semibold text-[#087e99] hover:underline" href={interest.url} target="_blank" rel="noreferrer">Explore ↗</a>:<Link className="mt-4 inline-block text-sm font-semibold text-[#087e99] hover:underline" href={interest.url}>Explore ↗</Link>):null}</div>)}</div>
      </div>
    </section>
    <Footer/>
  </main>;
}
