import type { Metadata } from "next";
import Link from "next/link";
import { SiteNav } from "@/components/portfolio/SiteNav";
import { Footer } from "@/components/portfolio/Footer";
import { MissionLogsClient } from "@/components/portfolio/MissionLogsClient";
export const metadata: Metadata = { title:"Mission Logs", description:"Research notebook entries, methods, observations and planned work in robotics." };
export default function MissionLogsPage() {
  return <main className="min-h-screen bg-[#fbfcfe] text-[#132546]"><SiteNav/>
    <div className="mx-auto max-w-6xl px-6 pb-20 pt-16 md:px-10 md:pt-24">
      <Link href="/research" className="text-sm font-semibold text-[#087e99] hover:underline">← Research</Link>
      <p className="mt-10 text-xs font-semibold uppercase tracking-[.17em] text-[#078da8]">Research notebook</p>
      <h1 className="mt-4 font-serif text-5xl font-semibold tracking-[-.05em] md:text-6xl">Mission logs.</h1>
      <p className="mt-5 max-w-2xl text-sm leading-8 text-[#526780]">Working notes on questions, methods, observations and next steps. Entries marked draft or planned are not experimental findings.</p>
      <div className="mt-10"><MissionLogsClient/></div>
      <p className="mt-12 border-t border-[#dce8f0] pt-6 text-xs leading-7 text-[#647b90]">Only reproducible measurements supported by source records should be treated as scientific evidence.</p>
    </div><Footer/>
  </main>;
}
