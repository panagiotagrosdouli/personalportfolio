import type { Metadata } from "next";
import Link from "next/link";
import { SiteNav } from "@/components/portfolio/SiteNav";
import { Footer } from "@/components/portfolio/Footer";
export const metadata: Metadata = {
  title:"Research Outputs",
  description:"Diploma thesis and evidence-backed research records. Peer-reviewed publications will appear here only when verifiable.",
};
export default function PublicationsPage() {
  return <main className="min-h-screen bg-[#fbfcfe] text-[#132546]"><SiteNav/>
    <div className="mx-auto max-w-5xl px-6 pb-20 pt-16 md:px-10 md:pt-24">
      <Link href="/research" className="text-sm font-semibold text-[#087e99] hover:underline">← Research</Link>
      <p className="mt-10 text-xs font-semibold uppercase tracking-[.17em] text-[#078da8]">Academic record</p>
      <h1 className="mt-4 font-serif text-5xl font-semibold tracking-[-.05em] md:text-6xl">Research outputs.</h1>
      <p className="mt-5 max-w-2xl text-sm leading-8 text-[#526780]">Formal publications are listed separately from working research code, simulation results and the completed diploma thesis.</p>
      <section className="mt-12 border-y border-[#dce8f0] py-8">
        <p className="text-xs font-semibold uppercase tracking-[.15em] text-[#078da8]">Diploma thesis · 2026</p>
        <h2 className="mt-4 font-serif text-3xl font-semibold leading-tight">Trajectory prediction of vulnerable road users at smart intersections.</h2>
        <p className="mt-3 max-w-3xl text-sm leading-8 text-[#526780]">Completed MEng diploma thesis at Democritus University of Thrace. The public case study summarizes the scientific question, methodology and limitations.</p>
        <Link href="/projects/safecrossai" className="mt-5 inline-block text-sm font-semibold text-[#087e99] hover:underline">Read the thesis case study ↗</Link>
      </section>
      <p className="mt-7 text-sm leading-8 text-[#526780]">No peer-reviewed publication or preprint is claimed here without a verifiable citation or persistent identifier.</p>
    </div><Footer/>
  </main>;
}
