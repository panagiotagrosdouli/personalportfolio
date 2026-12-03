import type { Metadata } from "next";
import Link from "next/link";
import { SiteNav } from "@/components/portfolio/SiteNav";
import { Footer } from "@/components/portfolio/Footer";
export const metadata: Metadata = { title: "Research", robots: { index: false, follow: true } };
export default function PhDFitPage() { return <main className="min-h-screen"><SiteNav/><section className="mx-auto max-w-7xl px-6 py-24 md:px-10"><h1 className="font-serif text-5xl text-[#15294b]">Research interests</h1><p className="mt-5 max-w-xl text-[#526780]">Research interests and future directions are now part of the main research page.</p><Link href="/research" className="mt-6 inline-block font-semibold text-[#087e99]">Explore research ↗</Link></section><Footer/></main>; }
