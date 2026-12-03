import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { SiteNav } from "@/components/portfolio/SiteNav";
import { Footer } from "@/components/portfolio/Footer";
import { FeaturedStudyGrid } from "@/components/portfolio/FeaturedStudyGrid";

export const metadata: Metadata = {
  title: "Panagiota Grosdouli — Research & Engineering",
  description: "Research and engineering in human-motion prediction, robotic perception and reliable autonomous navigation.",
};

const base = process.env.GITHUB_ACTIONS === "true" ? "/personalportfolio" : "";

export default function Home() {
  return (
    <main className="min-h-screen bg-[#fbfcfe] text-[#132546]">
      <SiteNav />
      <section className="border-b border-[#e1ebf2]">
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-6 py-16 md:px-10 md:py-24 lg:grid-cols-[1.13fr_.87fr] lg:gap-20">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[.18em] text-[#078da8]">AI · Computer vision · Robotics</p>
            <h1 className="mt-7 font-serif text-[clamp(3.2rem,7.9vw,7.7rem)] font-semibold leading-[.85] tracking-[-.065em]">Panagiota<br/>Grosdouli<span className="text-[#0eb2ce]">.</span></h1>
            <p className="mt-8 max-w-xl text-xl font-medium leading-8 text-[#294764]">Electrical &amp; Computer Engineer (Integrated MEng)</p>
            <p className="mt-4 max-w-xl text-base leading-8 text-[#526780]">I work at the intersection of machine learning, human-motion forecasting and autonomous systems — where reliable decisions matter as much as prediction.</p>
            <div className="mt-8 flex flex-wrap items-center gap-6 text-sm font-semibold">
              <Link href="#selected-work" className="rounded-md bg-[#14284d] px-6 py-3.5 text-white hover:bg-[#23456b]">Explore work ↗</Link>
              <Link href="/research" className="border-b border-[#0ba7bf] pb-1 text-[#123f5b]">Research direction ↗</Link>
            </div>
          </div>
          <div className="relative mx-auto w-full max-w-[410px]">
            <div className="absolute -bottom-4 -right-4 h-full w-full rounded-t-[210px] rounded-b-2xl border-2 border-[#33c3d6]" aria-hidden="true"/>
            <Image src={base + "/profile.png"} alt="Portrait of Panagiota Grosdouli" width={720} height={900} priority sizes="(max-width: 1024px) 85vw, 410px" className="relative aspect-[4/5] w-full rounded-t-[210px] rounded-b-2xl object-cover shadow-[0_24px_70px_rgba(27,65,91,.12)]"/>
          </div>
        </div>
      </section>

      <section id="selected-work" className="mx-auto max-w-7xl scroll-mt-24 px-6 py-20 md:px-10 md:py-28">
        <div className="mb-12 flex flex-wrap items-end justify-between gap-6">
          <div><p className="text-xs font-semibold uppercase tracking-[.18em] text-[#078da8]">Selected work</p><h2 className="mt-3 font-serif text-5xl font-semibold tracking-[-.045em] md:text-6xl">Research into practice.</h2></div>
          <Link href="/projects" className="text-sm font-semibold text-[#087e99] hover:underline">All projects ↗</Link>
        </div>
        <FeaturedStudyGrid />
      </section>

      <section className="border-t border-[#e1ebf2] bg-[#f0f7fa]">
        <div className="mx-auto flex max-w-7xl flex-col gap-5 px-6 py-14 md:flex-row md:items-center md:justify-between md:px-10">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[.18em] text-[#078da8]">Research &amp; collaboration</p>
            <h2 className="mt-3 font-serif text-3xl font-semibold tracking-[-.035em] md:text-4xl">Interested in reliable autonomous intelligence.</h2>
          </div>
          <Link href="/contact" className="self-start border-b border-[#087e99] pb-1 text-sm font-semibold text-[#123f5b]">Get in touch ↗</Link>
        </div>
      </section>
      <Footer />
    </main>
  );
}
