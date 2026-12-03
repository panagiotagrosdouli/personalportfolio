import type { Metadata } from "next";
import Link from "next/link";
import { FiCpu, FiEye, FiMap, FiNavigation, FiRadio, FiShield } from "react-icons/fi";
import { SiteNav } from "@/components/portfolio/SiteNav";
import { Footer } from "@/components/portfolio/Footer";

export const metadata: Metadata = {
  title: "System Architecture",
  description: "Robotics research system architecture connecting sensing, perception, state estimation, uncertainty, risk, planning, navigation, safety, and simulation modules.",
};

const layers = [
  {
    title: "Sensors",
    icon: FiRadio,
    description: "Camera, IMU, semantic cues, communication signals, and future event-based sensing.",
    modules: ["Camera", "IMU", "Event stream", "Channel state"],
    projects: ["Adaptive Multi-Modal SLAM", "OpenUWOC-AI", "Neuromorphic Robot SNN"],
  },
  {
    title: "Perception",
    icon: FiEye,
    description: "Scene understanding that supports navigation rather than only producing visual labels.",
    modules: ["Segmentation", "Traversability", "Failure cases", "Reliability"],
    projects: ["Urban Segmentation Delivery Robot", "Real-Time Driving Scene Segmentation", "SafeCrossAI"],
  },
  {
    title: "State Estimation",
    icon: FiMap,
    description: "Localization and mapping under uncertainty, degradation, and sensor-fusion constraints.",
    modules: ["VIO", "SLAM", "Sensor fusion", "Estimator health"],
    projects: ["AEGIS-VIO", "Adaptive Multi-Modal SLAM"],
  },
  {
    title: "Uncertainty + Risk",
    icon: FiShield,
    description: "Explicit representation of confidence, degradation, risk exposure, and returnability.",
    modules: ["Health index", "Risk maps", "Prediction uncertainty", "Returnability"],
    projects: ["DynNav", "SafeCrossAI", "Risk-Aware UAV RTH"],
  },
  {
    title: "Planning + Navigation",
    icon: FiNavigation,
    description: "Decision-making modules that trade off efficiency, safety, uncertainty exposure, and recovery.",
    modules: ["Rerouting", "Safe mode", "RTH policy", "Planner comparison"],
    projects: ["DynNav", "uncertainty-aware-navigation", "Risk-Aware UAV RTH"],
  },
  {
    title: "Simulation + Evaluation",
    icon: FiCpu,
    description: "Synthetic but clearly labelled experiments for reproducible development before validated benchmarks.",
    modules: ["Seeded scenarios", "Metrics", "Mission logs", "Pending results"],
    projects: ["Formula 1 Race Simulation", "DynNav"],
  },
];

export default function SystemArchitecturePage() {
  return <main className="min-h-screen bg-[#fbfcfe] text-[#132546]">
    <SiteNav />
    <article className="mx-auto max-w-6xl px-6 pb-20 pt-16 md:px-10 md:pt-24">
      <Link href="/projects" className="text-sm font-semibold text-[#087e99] hover:underline">← Projects</Link>
      <p className="mt-10 text-xs font-semibold uppercase tracking-[.17em] text-[#078da8]">Conceptual research model</p>
      <h1 className="mt-4 font-serif text-5xl font-semibold leading-tight tracking-[-.05em] md:text-6xl">Systems architecture.</h1>
      <p className="mt-5 max-w-3xl text-sm leading-8 text-[#526780]">A conceptual overview of the research themes connecting sensing, perception, estimation, planning and evaluation. It is not a single integrated or validated robotic system.</p>
      <div className="mt-12 divide-y divide-[#dce8f0] border-y border-[#dce8f0]">
        {layers.map((layer,index)=>{
          const Icon=layer.icon;
          return <section key={layer.title} className="grid gap-5 py-8 md:grid-cols-[205px_minmax(0,1fr)]">
            <div className="flex items-start gap-3"><Icon aria-hidden="true" className="mt-1 shrink-0 text-[#0a93aa]"/><div><p className="text-xs font-semibold text-[#078da8]">0{index+1}</p><h2 className="mt-2 font-serif text-2xl font-semibold">{layer.title}</h2></div></div>
            <div><p className="max-w-3xl text-sm leading-8 text-[#526780]">{layer.description}</p><p className="mt-3 text-xs leading-6 text-[#647b90]">Conceptual modules: {layer.modules.join(" · ")}</p><p className="mt-2 text-xs leading-6 text-[#647b90]">Relevant studies: {layer.projects.join(" · ")}</p></div>
          </section>;
        })}
      </div>
      <p className="mt-8 text-xs leading-7 text-[#647b90]">Individual projects retain separate implementation status, simulation evidence and research limitations. Proposed modules in this model are not evidence of runtime integration.</p>
      <div className="mt-7 flex flex-wrap gap-6 text-sm font-semibold text-[#087e99]"><Link href="/projects/predictive-ros2-delivery-robot" className="hover:underline">Verified ROS 2 integration ↗</Link><Link href="/research-map" className="hover:underline">Interactive research map ↗</Link></div>
    </article>
    <Footer/>
  </main>;
}
