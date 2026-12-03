import type { Metadata } from "next";
import Link from "next/link";
import { SiteNav } from "@/components/portfolio/SiteNav";
import { Footer } from "@/components/portfolio/Footer";

export const metadata: Metadata = {
  title:"Research Agenda",
  description:"Research questions and proposed directions for human-aware prediction, reliable perception and risk-aware autonomous navigation.",
};

const questions = [
  {
    question:"How should autonomous systems act before human motion is fully observable?",
    context:"Trajectory forecasts are uncertain and may be multi-modal. I want to study how that uncertainty affects decisions around pedestrians and cyclists.",
    evidence:"Completed trajectory-prediction diploma thesis",
    href:"/projects/safecrossai",
  },
  {
    question:"Can perception systems recognize when they are unreliable?",
    context:"Blur, low light, texture scarcity and sensor dropout can degrade state estimation without an obvious failure signal. Reliability diagnostics and recovery policies remain active research questions.",
    evidence:"AEGIS-VIO and adaptive multimodal SLAM prototypes",
    href:"/projects/aegis-vio",
  },
  {
    question:"What does it mean to preserve options in navigation?",
    context:"A robot can reach a goal along a short path while losing the ability to retreat. I am interested in recoverability-aware planning and honest uncertainty estimates.",
    evidence:"DynNav grid-world simulation and ROS 2 Nav2 implementation",
    href:"/projects/dynnav",
  },
  {
    question:"How can predictions influence a complete robotics stack?",
    context:"A forecast is only useful when it reaches planning and safety control. Integration testing can reveal failures that offline prediction metrics miss.",
    evidence:"Predictive ROS 2 Delivery Robot integration",
    href:"/projects/predictive-ros2-delivery-robot",
  },
];

export default function ResearchAgendaPage() {
  return <main className="min-h-screen bg-[#fbfcfe] text-[#132546]">
    <SiteNav/>
    <article className="mx-auto max-w-5xl px-6 pb-20 pt-16 md:px-10 md:pt-24">
      <Link href="/research" className="text-sm font-semibold text-[#087e99] hover:underline">← Research</Link>
      <p className="mt-10 text-xs font-semibold uppercase tracking-[.17em] text-[#078da8]">Long-term questions</p>
      <h1 className="mt-5 font-serif text-5xl font-semibold leading-tight tracking-[-.05em] md:text-7xl">Research agenda.</h1>
      <p className="mt-5 max-w-2xl text-base leading-8 text-[#526780]">A forward-looking research statement. These are hypotheses and directions, not claims of published or experimentally verified findings.</p>
      <div className="mt-12 divide-y divide-[#dce8f0] border-y border-[#dce8f0]">
        {questions.map((q,i)=><section key={q.question} className="grid gap-4 py-9 md:grid-cols-[54px_1fr]">
          <span className="text-xs font-semibold text-[#078da8]">0{i+1}</span>
          <div>
            <h2 className="font-serif text-3xl font-semibold leading-tight tracking-[-.035em]">{q.question}</h2>
            <p className="mt-4 max-w-3xl text-sm leading-8 text-[#526780]">{q.context}</p>
            <Link href={q.href} className="mt-4 inline-block text-xs font-semibold text-[#087e99] hover:underline">{q.evidence} ↗</Link>
          </div>
        </section>)}
      </div>
      <p className="mt-10 max-w-3xl text-sm leading-8 text-[#526780]">Next methodological priorities: reproducible baselines, validation on permitted datasets, failure-case analysis, cross-condition generalization and calibrated uncertainty. The outcome of each study should be reported with raw records and explicit limitations.</p>
    </article>
    <Footer/>
  </main>;
}
