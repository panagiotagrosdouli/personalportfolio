import type { Metadata } from "next";
import { SiteNav } from "@/components/portfolio/SiteNav";
import { Footer } from "@/components/portfolio/Footer";
export const metadata: Metadata = { title:"Contact", description:"Contact Panagiota Grosdouli about robotics research, AI engineering and collaboration." };
const channels = [
  {title:"Email",label:"p.g2a15@gmail.com",href:"mailto:p.g2a15@gmail.com",detail:"Research and engineering enquiries"},
  {title:"LinkedIn",label:"Professional profile",href:"https://www.linkedin.com/in/panagiota-g-b468b0201/",detail:"Experience and professional network"},
  {title:"GitHub",label:"Open-source work",href:"https://github.com/panagiotagrosdouli",detail:"Code and project repositories"},
];
export default function ContactPage(){
 return <main className="min-h-screen bg-[#fbfcfe] text-[#132546]"><SiteNav/>
 <div className="mx-auto max-w-5xl px-6 pb-24 pt-16 md:px-10 md:pt-24">
  <p className="text-xs font-semibold uppercase tracking-[.17em] text-[#078da8]">Contact</p>
  <h1 className="mt-5 font-serif text-6xl font-semibold tracking-[-.05em] md:text-7xl">Get in <span className="italic text-[#0ba7c0]">touch.</span></h1>
  <p className="mt-6 max-w-xl text-base leading-8 text-[#526780]">Open to research collaboration, doctoral opportunities and AI or robotics engineering roles.</p>
  <div className="mt-12 divide-y divide-[#dce8f0] border-y border-[#dce8f0]">
   {channels.map(ch=><a href={ch.href} key={ch.title} target={ch.title==="Email"?undefined:"_blank"} rel={ch.title==="Email"?undefined:"noreferrer"} className="grid gap-3 py-7 transition hover:pl-2 sm:grid-cols-[160px_1fr] sm:items-center"><h2 className="font-serif text-2xl font-semibold">{ch.title}</h2><div><p className="text-sm font-semibold text-[#087e99]">{ch.label} ↗</p><p className="mt-1 text-xs text-[#647b90]">{ch.detail}</p></div></a>)}
  </div>
 </div><Footer/></main>;
}
