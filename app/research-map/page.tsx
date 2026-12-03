import type { Metadata } from "next";
import Link from "next/link";
import { SiteNav } from "@/components/portfolio/SiteNav";
import { Footer } from "@/components/portfolio/Footer";
import { ResearchMapClient } from "@/components/portfolio/ResearchMapClient";
export const metadata: Metadata = {
  title:"Research Map",
  description:"An interactive conceptual map relating perception, estimation, uncertainty and planning.",
};
export default function ResearchMapPage(){
  return <main className="min-h-screen bg-[#fbfcfe] text-[#132546]">
    <SiteNav/>
    <div className="mx-auto max-w-6xl px-6 pb-20 pt-16 md:px-10 md:pt-24">
      <Link href="/research" className="text-sm font-semibold text-[#087e99] hover:underline">← Research</Link>
      <p className="mt-10 text-xs font-semibold uppercase tracking-[.17em] text-[#078da8]">Conceptual relationships</p>
      <h1 className="mt-4 font-serif text-5xl font-semibold tracking-[-.05em] md:text-6xl">Research map.</h1>
      <p className="mt-5 max-w-2xl text-sm leading-8 text-[#526780]">An interactive map of questions and project relationships. Connections illustrate a research direction, not experimental validation.</p>
      <div className="mt-10 border-y border-[#dce8f0] py-8"><ResearchMapClient/></div>
      <Link href="/research-agenda" className="mt-8 inline-block text-sm font-semibold text-[#087e99] hover:underline">Explore the research questions ↗</Link>
    </div><Footer/>
  </main>;
}
