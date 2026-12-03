import type { Metadata } from "next";
import Link from "next/link";
import { SiteNav } from "@/components/portfolio/SiteNav";
import { Footer } from "@/components/portfolio/Footer";
export const metadata: Metadata={title:"Research Notes",description:"Research notebooks and literature reflections on robotic autonomy."};
export default function BlogPage(){
  return <main className="min-h-screen bg-[#fbfcfe] text-[#132546]"><SiteNav/>
    <div className="mx-auto max-w-5xl px-6 pb-20 pt-16 md:px-10 md:pt-24">
      <Link href="/research" className="text-sm font-semibold text-[#087e99] hover:underline">← Research</Link>
      <p className="mt-10 text-xs font-semibold uppercase tracking-[.17em] text-[#078da8]">Notebook</p>
      <h1 className="mt-4 font-serif text-5xl font-semibold tracking-[-.05em] md:text-6xl">Research notes.</h1>
      <p className="mt-5 max-w-2xl text-sm leading-8 text-[#526780]">The research notes are organized in two existing collections rather than an empty blog feed.</p>
      <div className="mt-10 divide-y divide-[#dce8f0] border-y border-[#dce8f0]">
        <Link href="/mission-logs" className="block py-6"><h2 className="font-serif text-3xl">Mission logs ↗</h2><p className="mt-2 text-sm text-[#526780]">Research questions, experiments and implementation notes.</p></Link>
        <Link href="/reading-notes" className="block py-6"><h2 className="font-serif text-3xl">Literature notes ↗</h2><p className="mt-2 text-sm text-[#526780]">Paper reading and thematic syntheses.</p></Link>
      </div>
    </div><Footer/>
  </main>;
}
