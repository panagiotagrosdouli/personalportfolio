import type { Metadata } from "next";
import Link from "next/link";
import { SiteNav } from "@/components/portfolio/SiteNav";
import { Footer } from "@/components/portfolio/Footer";
export const metadata: Metadata = {title:"Timeline",description:"Academic and research milestones for Panagiota Grosdouli."};
const milestones=[
  {date:"2020",title:"Engineering studies",detail:"Started the five-year Electrical and Computer Engineering degree at Democritus University of Thrace."},
  {date:"2025",title:"Computer vision in robotics",detail:"OZZIE Robotics internship, contributing to vision for an autonomous delivery robot."},
  {date:"2026",title:"Integrated MEng & diploma thesis",detail:"Completed the thesis on trajectory prediction for vulnerable road users at smart intersections."},
  {date:"2026",title:"ROS 2 research engineering",detail:"Independent projects in predictive mobile-robot navigation and risk-aware autonomy, with documented CI evidence and outstanding research limitations."},
];
export default function TimelinePage(){
 return <main className="min-h-screen bg-[#fbfcfe] text-[#132546]"><SiteNav/>
 <div className="mx-auto max-w-5xl px-6 pb-20 pt-16 md:px-10 md:pt-24">
  <Link href="/about" className="text-sm font-semibold text-[#087e99] hover:underline">← About</Link>
  <p className="mt-10 text-xs font-semibold uppercase tracking-[.17em] text-[#078da8]">Selected milestones</p>
  <h1 className="mt-4 font-serif text-5xl font-semibold tracking-[-.05em] md:text-6xl">Timeline.</h1>
  <ol className="mt-12 divide-y divide-[#dce8f0] border-y border-[#dce8f0]">{milestones.map(m=><li key={m.title} className="grid gap-3 py-7 sm:grid-cols-[130px_1fr]"><span className="text-xs font-semibold text-[#078da8]">{m.date}</span><div><h2 className="font-serif text-2xl font-semibold">{m.title}</h2><p className="mt-2 text-sm leading-8 text-[#526780]">{m.detail}</p></div></li>)}</ol>
 </div><Footer/></main>;
}
