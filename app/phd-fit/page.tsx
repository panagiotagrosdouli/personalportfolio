import type { Metadata } from "next";
import Link from "next/link";
import { Footer } from "@/components/portfolio/Footer";
import { SiteNav } from "@/components/portfolio/SiteNav";

export const metadata: Metadata = {
  title: "PhD Fit",
  description:
    "PhD research fit statement for Panagiota Grosdouli, focused on robotics, trajectory prediction, uncertainty-aware autonomy, and human-aware intelligent systems.",
};

const fitArguments = [
  ["Research direction", "Prediction, uncertainty, perception, and planning are presented as one connected research direction for robotics and intelligent transportation."],
  ["Technical base", "Trajectory forecasting, SLAM, UAV autonomy, risk-aware navigation, computer vision, and robotics-oriented software systems."],
  ["Research maturity", "Independent projects bring together clear research questions, implementation, reproducible evaluation and future directions."],
];

const phdSignals = [
  {
    name: "Clear scientific question",
    fit: "The portfolio makes the central question visible: how can autonomous systems forecast human motion and act under uncertainty?",
  },
  {
    name: "Evidence of independent work",
    fit: "The projects show initiative across prediction, perception, navigation, and robotic state estimation, with each case written as research evidence.",
  },
  {
    name: "Research potential",
    fit: "A coherent research agenda linking forecasting, uncertainty-aware perception, localization and safe autonomous decision making.",
  },
];

const topics = [
  "Trajectory prediction for vulnerable road users at smart intersections",
  "Uncertainty representation in prediction and perception pipelines",
  "Risk-aware planning when average-case performance is not enough",
  "How perception failures propagate into downstream robot decisions",
  "Evaluation of rare but safety-relevant failure cases",
  "Turning independent projects into publishable research artifacts",
];

export default function PhDFitPage() {
  return (
    <main className="min-h-screen bg-stone-950 text-stone-100">
      <SiteNav theme="dark" />

      <section className="px-6 py-24 md:px-10 lg:px-12">
        <div className="mx-auto max-w-7xl">
          <p className="mb-5 text-xs font-bold uppercase tracking-[0.26em] text-emerald-400">PhD Fit</p>
          <h1 className="max-w-6xl font-serif text-6xl leading-[0.88] tracking-[-0.06em] text-white md:text-8xl">
            Robotics, prediction and autonomous systems.
          </h1>
          <p className="mt-8 max-w-4xl text-xl leading-10 text-stone-300 md:text-2xl md:leading-[3rem]">
            I hold a five-year Diploma in Electrical & Computer Engineering (Integrated Master’s level, 2026) and completed a diploma thesis on human-motion prediction for autonomous systems.
          </p>
        </div>
      </section>

      <section className="px-6 py-20 md:px-10 lg:px-12">
        <div className="mx-auto grid max-w-7xl gap-8 md:grid-cols-3">
          {fitArguments.map(([title, text]) => (
            <article key={title} className="rounded-2xl border border-stone-800 bg-stone-900/40 p-7">
              <h2 className="font-serif text-4xl leading-none tracking-[-0.04em] text-white">{title}</h2>
              <p className="mt-5 text-sm leading-7 text-stone-400">{text}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="border-y border-stone-800 bg-stone-900/40 px-6 py-20 md:px-10 lg:px-12">
        <div className="mx-auto grid max-w-7xl gap-12 lg:grid-cols-[0.34fr_0.66fr]">
          <div>
            <p className="mb-4 text-xs font-bold uppercase tracking-[0.26em] text-emerald-400">What a supervisor sees</p>
            <h2 className="font-serif text-5xl leading-[0.92] tracking-[-0.05em] text-white">
              Research direction, technical experience, and motivation.
            </h2>
          </div>
          <div className="grid gap-4">
            {phdSignals.map((signal) => (
              <article key={signal.name} className="rounded-3xl border border-stone-800 bg-stone-950/50 p-6">
                <h3 className="font-serif text-3xl leading-none tracking-[-0.04em] text-white">{signal.name}</h3>
                <p className="mt-4 text-sm leading-7 text-stone-400">{signal.fit}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="px-6 py-20 md:px-10 lg:px-12">
        <div className="mx-auto grid max-w-7xl gap-12 lg:grid-cols-[0.34fr_0.66fr]">
          <div>
            <p className="mb-4 text-xs font-bold uppercase tracking-[0.26em] text-emerald-400">Interview Topics</p>
            <h2 className="font-serif text-5xl leading-[0.92] tracking-[-0.05em] text-white">
              Concrete things a professor can ask me about.
            </h2>
          </div>
          <div className="divide-y divide-stone-800 border-y border-stone-800">
            {topics.map((topic) => (
              <div key={topic} className="py-4 text-base leading-8 text-stone-400">{topic}</div>
            ))}
          </div>
        </div>
      </section>

      <section className="px-6 py-20 md:px-10 lg:px-12">
        <div className="mx-auto max-w-7xl border-t border-stone-800 pt-12">
          <p className="max-w-3xl font-serif text-4xl leading-tight tracking-[-0.04em] text-white">
            I aim to develop my work in trajectory prediction, robotic perception and autonomous planning through rigorous experiments, interdisciplinary collaboration and doctoral research.
          </p>
          <div className="mt-10 flex flex-wrap gap-3 text-xs font-semibold uppercase tracking-[0.16em]">
            <Link href="/research" className="rounded-full border border-emerald-400 bg-emerald-400 px-5 py-3 text-stone-950 transition hover:bg-emerald-300">
              Research Statement
            </Link>
            <Link href="/projects" className="rounded-full border border-stone-700 px-5 py-3 text-stone-300 transition hover:border-stone-400 hover:text-white">
              Research Evidence
            </Link>
          </div>
        </div>
      </section>

      <Footer theme="dark" />
    </main>
  );
}
