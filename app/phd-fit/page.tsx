import type { Metadata } from "next";
import Link from "next/link";
import { Footer } from "@/components/portfolio/Footer";
import { SiteNav } from "@/components/portfolio/SiteNav";

export const metadata: Metadata = {
  title: "PhD Research",
  description: "Research questions and preparation for doctoral study in robotics and autonomous systems.",
};

const questions = [
  "How can autonomous systems use human-motion predictions when making decisions around vulnerable road users?",
  "How should uncertainty in perception and state estimation affect a robot’s navigation choices?",
  "When should a navigation system continue, replan or seek a safe recovery path?",
  "How can evaluation expose rare, safety-relevant failures as well as average performance?",
];

export default function PhDResearchPage() {
  return (
    <main className="min-h-screen bg-[var(--background)] text-[var(--foreground)]">
      <SiteNav />
      <article className="mx-auto max-w-6xl px-5 py-14 md:px-8 md:py-20">
        <header className="max-w-3xl">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[var(--accent)]">Doctoral research interests</p>
          <h1 className="mt-4 font-serif text-5xl leading-tight tracking-[-0.04em] md:text-6xl">Robotics, prediction and autonomy around people.</h1>
          <p className="mt-6 text-lg leading-8 text-[var(--muted)]">I am interested in doctoral research that brings together perception, human-motion prediction, uncertainty and planning in autonomous systems. My academic preparation includes an Integrated MEng in Electrical and Computer Engineering and a completed diploma thesis on vulnerable-road-user trajectory prediction at smart intersections.</p>
        </header>

        <section className="mt-14 border-t border-[var(--line)] pt-8 md:mt-16 md:grid md:grid-cols-[200px_1fr] md:gap-10">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--accent)]">Research questions</p>
          <ol className="divide-y divide-[var(--line)] border-y border-[var(--line)]">
            {questions.map((question, index) => <li key={question} className="grid gap-3 py-5 sm:grid-cols-[3rem_1fr]"><span className="text-sm text-[var(--muted)]">0{index + 1}</span><p className="max-w-3xl font-serif text-2xl leading-snug">{question}</p></li>)}
          </ol>
        </section>

        <section className="mt-14 border-t border-[var(--line)] pt-8 md:mt-16 md:grid md:grid-cols-[200px_1fr] md:gap-10">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--accent)]">Preparation</p>
          <div className="max-w-3xl space-y-4 text-sm leading-7 text-[var(--muted)]">
            <p>My current work includes trajectory prediction and intelligent mobility, visual-inertial estimation, adaptive sensor fusion, computer vision, and uncertainty-aware navigation. Each project page separates implemented work, prototypes, measured evidence and planned development.</p>
            <p>The completed diploma thesis received a grade of 10/10. My CV includes the full academic record, selected engineering work and internship experience.</p>
            <div className="flex flex-wrap gap-5 pt-2 text-sm font-semibold text-[var(--accent)]"><Link href="/research" className="underline-offset-4 hover:underline">Research interests</Link><Link href="/projects" className="underline-offset-4 hover:underline">Project records</Link><Link href="/cv" className="underline-offset-4 hover:underline">Curriculum vitae</Link></div>
          </div>
        </section>
      </article>
      <Footer />
    </main>
  );
}
