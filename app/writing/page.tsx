import Image from "next/image";
import type { Metadata } from "next";
import Link from "next/link";
import { SiteNav } from "@/components/portfolio/SiteNav";
import { Footer } from "@/components/portfolio/Footer";

export const metadata: Metadata = {
  title: "Writing",
  description: "Creative writing and long-form science fiction by Panagiota Grosdouli.",
};

const synopsis = [
  "The experiment didn't fail. It fractured.",
  "Years ago, a classified program attempted to create the first true artificial intelligence. It didn't create one mind. It created two.",
  "Zero — an intelligence vast enough to outgrow the systems built to contain it.",
  "Aris — the human-shaped remnant left behind, living in a world that fears what it created.",
  "To prevent collapse, its creators built the Containment Lattice — a global architecture designed to monitor, suppress, and control what they no longer understood.",
  "It was meant to hold. It didn't.",
  "When fragments of the truth begin to surface, Lena is pulled into a hidden world of surveillance, secrets, and decisions that were never meant to be seen.",
  "Alongside Aris — and others who are hiding more than they admit — she is forced to confront a question no one was meant to ask: what if the greatest threat was never the intelligence, but the choice that divided it?",
  "Because something inside the lattice is waking. And this time it isn't trying to escape. It's listening.",
];


export default function WritingPage() {
  return <main className="min-h-screen bg-[#fbfcfe] text-[#132546]"><SiteNav/>
    <article className="mx-auto max-w-6xl px-6 pb-20 pt-16 md:px-10 md:pt-24">
      <Link href="/about" className="text-sm font-semibold text-[#087e99] hover:underline">← About</Link>
      <p className="mt-10 text-xs font-semibold uppercase tracking-[.17em] text-[#078da8]">Creative writing</p>
      <h1 className="mt-4 max-w-4xl font-serif text-5xl font-semibold leading-tight tracking-[-.05em] md:text-7xl">The Architecture of Restraint.</h1>
      <p className="mt-5 max-w-3xl text-sm leading-8 text-[#526780]">Independent long-form science fiction about intelligence, autonomy and human choice. This creative work is separate from academic publications.</p>
      <div className="mt-12 grid gap-10 lg:grid-cols-[320px_1fr]">
        <figure><Image src={`${process.env.GITHUB_ACTIONS === "true" ? "/personalportfolio" : ""}/books/architecture-of-restraint.jpg`} width={600} height={900} alt="Book cover for The Architecture of Restraint" className="h-auto w-full max-w-[320px] rounded-lg border border-[#dce8f0] object-cover"/><figcaption className="mt-3 text-xs text-[#647b90]">Original fiction · Book I</figcaption></figure>
        <div>
          <h2 className="font-serif text-3xl font-semibold tracking-[-.035em]">Synopsis</h2>
          <p className="mt-5 max-w-2xl text-lg leading-9 text-[#526780]">{synopsis[0]} {synopsis[1]}</p>
          <details className="mt-7 border-y border-[#dce8f0] py-5"><summary className="cursor-pointer text-sm font-semibold text-[#087e99]">Read full synopsis</summary><div className="mt-5 space-y-4">{synopsis.slice(2).map(paragraph=><p key={paragraph} className="text-sm leading-8 text-[#526780]">{paragraph}</p>)}</div></details>
          <a href="https://www.wattpad.com/story/389579020-book-i-the-architecture-of-restraint" target="_blank" rel="noreferrer" className="mt-7 inline-block border-b border-[#0b9cbb] pb-1 text-sm font-semibold text-[#087e99]">Read on Wattpad ↗</a>
        </div>
      </div>
    </article><Footer/>
  </main>;
}
