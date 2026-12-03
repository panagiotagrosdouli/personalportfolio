import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { SiteNav } from "@/components/portfolio/SiteNav";
import { Footer } from "@/components/portfolio/Footer";

export const metadata: Metadata = {
  title: "Research Direction",
  description: "Research questions in human-motion forecasting, state estimation and uncertainty-aware autonomy.",
};
const base = process.env.GITHUB_ACTIONS === "true" ? "/personalportfolio" : "";
const directions = [
  { title: "Human motion prediction", body: "How do context and interaction change possible futures for pedestrians and cyclists?", href: "/projects/safecrossai" },
  { title: "Robotic perception and state estimation", body: "How can an estimator detect degradation and communicate uncertainty?", href: "/projects/aegis-vio" },
  { title: "Risk-aware navigation", body: "How should autonomous systems balance progress, safety and the ability to recover?", href: "/projects/dynnav" },
];

export default function ResearchPage() {
  return (
    <main className="min-h-screen bg-[#fbfcfe] text-[#132546]">
      <SiteNav />
      <header className="mx-auto max-w-7xl px-6 pb-14 pt-16 md:px-10 md:pt-24">
        <p className="text-xs font-semibold uppercase tracking-[.18em] text-[#078da8]">Research direction</p>
        <h1 className="mt-6 max-w-5xl font-serif text-6xl font-semibold leading-[.94] tracking-[-.06em] md:text-7xl">Intelligence should<br/><span className="italic text-[#0ba7c0]">know its limits.</span></h1>
        <p className="mt-7 max-w-2xl text-lg leading-9 text-[#526780]">My research interests connect perception, prediction and decisions made under uncertainty.</p>
      </header>
      <section className="border-y border-[#e1ebf2] bg-[#f4f9fb]">
        <div className="mx-auto max-w-7xl px-6 py-14 md:px-10 md:py-20">
          <div className="grid gap-8 lg:grid-cols-[.65fr_.35fr] lg:items-center">
            <figure>
              <div className="overflow-hidden rounded-xl border border-[#dceaf0] bg-white">
                <Image src={base + "/project-media/concept-adaptive-slam.svg"} alt="Original artistic illustration of multimodal sensor-fusion geometry" width={1200} height={720} className="w-full"/>
              </div>
              <figcaption className="mt-2 text-xs text-[#647b90]">Conceptual illustration · not a measured SLAM result</figcaption>
            </figure>
            <div>
              <p className="text-xs font-semibold uppercase tracking-[.15em] text-[#078da8]">Central question</p>
              <h2 className="mt-3 font-serif text-4xl font-semibold leading-tight tracking-[-.035em]">How should a machine act when its understanding is incomplete?</h2>
              <p className="mt-5 text-sm leading-8 text-[#526780]">Reliable autonomy needs more than point estimates. I am interested in failure detection, uncertainty representation and the consequences of imperfect sensing for downstream decisions.</p>
            </div>
          </div>
        </div>
      </section>
      <section className="mx-auto max-w-7xl px-6 py-16 md:px-10 md:py-24">
        <h2 className="font-serif text-4xl font-semibold tracking-[-.035em] md:text-5xl">Three connected questions.</h2>
        <div className="mt-8 divide-y divide-[#dbe8f0] border-y border-[#dbe8f0]">
          {directions.map((d,i)=>(
            <Link key={d.href} href={d.href} className="grid gap-3 py-7 transition hover:pl-2 md:grid-cols-[52px_1fr_1.2fr] md:items-center">
              <span className="text-xs font-semibold tracking-widest text-[#078da8]">0{i+1}</span>
              <h3 className="font-serif text-3xl font-semibold tracking-[-.035em]">{d.title} ↗</h3>
              <p className="text-sm leading-7 text-[#526780]">{d.body}</p>
            </Link>
          ))}
        </div>
        <p className="mt-10 max-w-3xl text-sm leading-8 text-[#526780]">Current projects range from a completed diploma thesis to software prototypes. Experimental evidence, proposed extensions and limitations are identified separately in each case study.</p>
      </section>
      <nav aria-label="Research resources" className="mx-auto flex max-w-7xl flex-wrap gap-6 border-t border-[#e1ebf2] px-6 py-10 text-sm font-semibold text-[#087e99] md:px-10">
        <Link href="/research-agenda" className="hover:underline">Research agenda ↗</Link>
        <Link href="/experiments" className="hover:underline">Experiments ↗</Link>
        <Link href="/publications" className="hover:underline">Research outputs ↗</Link>
        <Link href="/reading-notes" className="hover:underline">Reading notes ↗</Link>
        <Link href="/research-map" className="hover:underline">Research map ↗</Link>
      </nav>
      <Footer />
    </main>
  );
}
