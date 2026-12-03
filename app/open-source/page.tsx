import type { Metadata } from "next";
import Link from "next/link";
import { Footer } from "@/components/portfolio/Footer";
import { SiteNav } from "@/components/portfolio/SiteNav";
import { projects } from "@/data/projects";
export const metadata: Metadata = { title:"Open Source", description:"Public source code and project repositories relating to AI and autonomous systems." };
const repos = projects.filter(project => project.repositoryUrl);
const integrated = [
  {title:"Predictive ROS 2 Delivery Robot",href:"/projects/predictive-ros2-delivery-robot",summary:"Headless Gazebo/Nav2 integration verified in CI."},
  {title:"ROS 2 Risk-Aware Navigation",href:"/projects/ros2-risk-aware-navigation",summary:"Nav2 custom planner with partially verified ROS/Gazebo stack."},
];
export default function OpenSourcePage() {
  return <main className="min-h-screen bg-[#fbfcfe] text-[#132546]"><SiteNav/>
    <div className="mx-auto max-w-5xl px-6 pb-20 pt-16 md:px-10 md:pt-24">
      <Link href="/projects" className="text-sm font-semibold text-[#087e99] hover:underline">← Projects</Link>
      <p className="mt-10 text-xs font-semibold uppercase tracking-[.17em] text-[#078da8]">Research engineering</p>
      <h1 className="mt-4 font-serif text-5xl font-semibold tracking-[-.05em] md:text-6xl">Open source.</h1>
      <p className="mt-5 max-w-2xl text-sm leading-8 text-[#526780]">Selected public repositories. The existence of a repository does not imply a deployed or fully validated system.</p>
      <div className="mt-12 divide-y divide-[#dce8f0] border-y border-[#dce8f0]">
        {integrated.map(item=><Link key={item.href} href={item.href} className="block py-6"><h2 className="font-serif text-2xl font-semibold">{item.title} ↗</h2><p className="mt-2 text-sm text-[#526780]">{item.summary}</p></Link>)}
        {repos.map(project=><a key={project.slug} href={project.repositoryUrl} target="_blank" rel="noreferrer" className="block py-6"><h2 className="font-serif text-2xl font-semibold">{project.shortTitle} ↗</h2><p className="mt-2 text-sm text-[#526780]">{project.objective}</p></a>)}
      </div>
    </div><Footer/>
  </main>;
}
