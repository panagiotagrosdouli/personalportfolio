import type { Metadata } from "next";
import Link from "next/link";
import { SiteNav } from "@/components/portfolio/SiteNav";
import { Footer } from "@/components/portfolio/Footer";
import { PointCloudPreview } from "@/components/portfolio/PointCloudPreview";
export const metadata: Metadata = {title:"Demonstrations",description:"Illustrative interactive point-cloud preview and links to verified robotics integration tests."};
export default function DemosPage(){
 return <main className="min-h-screen bg-[#fbfcfe] text-[#132546]"><SiteNav/>
  <div className="mx-auto max-w-5xl px-6 pb-20 pt-16 md:px-10 md:pt-24">
   <Link href="/projects" className="text-sm font-semibold text-[#087e99] hover:underline">← Projects</Link>
   <p className="mt-10 text-xs font-semibold uppercase tracking-[.17em] text-[#078da8]">Interactive studies</p>
   <h1 className="mt-4 font-serif text-5xl font-semibold tracking-[-.05em] md:text-6xl">Demonstrations.</h1>
   <p className="mt-5 max-w-2xl text-sm leading-8 text-[#526780]">The point-cloud preview below is illustrative and uses demo geometry, not a sensor recording or a measured SLAM result.</p>
   <div className="mt-10 overflow-hidden rounded-xl border border-[#dce8f0] p-3 md:p-6"><PointCloudPreview/></div>
   <div className="mt-10 flex flex-wrap gap-6 text-sm font-semibold text-[#087e99]"><Link href="/projects/predictive-ros2-delivery-robot" className="hover:underline">Verified Gazebo integration ↗</Link><Link href="/experiments" className="hover:underline">Experimental records ↗</Link></div>
  </div><Footer/></main>;
}
