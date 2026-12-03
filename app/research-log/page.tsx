import { Footer } from "@/components/portfolio/Footer";
import { SiteNav } from "@/components/portfolio/SiteNav";

const entries = [
  {
    week: "Week 01",
    date: "2025",
    title: "Trajectory prediction problem framing",
    summary: "Defined the thesis direction around vulnerable road users, smart intersections, and safety-relevant forecasting.",
    next: "Prepare dataset structure and baseline evaluation plan.",
  },
  {
    week: "Week 02",
    date: "2025",
    title: "Baseline experiment planning",
    summary: "Outlined input-output trajectory windows, core metrics, and expected failure cases for motion forecasting experiments.",
    next: "Begin preprocessing and inspect edge cases in turning and crossing behaviour.",
  },
  {
    week: "Week 03",
    date: "2025",
    title: "Risk-aware navigation notes",
    summary: "Connected DynNav ideas to uncertainty-aware decision making and failure-case analysis in dynamic environments.",
    next: "Define simple scenarios for near-miss and unsafe-outcome inspection.",
  },
];

export default function ResearchLogPage() {
  return <main className="min-h-screen bg-[#fbfcfe] text-[#132546]">
    <SiteNav/>
    <article className="mx-auto max-w-5xl px-6 pb-20 pt-16 md:px-10 md:pt-24">
      <p className="text-xs font-semibold uppercase tracking-[.17em] text-[#078da8]">Research notebook</p>
      <h1 className="mt-4 font-serif text-5xl font-semibold tracking-[-.05em] md:text-6xl">Research log.</h1>
      <p className="mt-5 max-w-3xl text-sm leading-8 text-[#526780]">Early problem-framing and experimental-planning notes, preserved as historical records. They are not claims of completed experiments.</p>
      <div className="mt-12 divide-y divide-[#dce8f0] border-y border-[#dce8f0]">
        {entries.map(entry=><section key={entry.week} className="grid gap-4 py-8 md:grid-cols-[150px_minmax(0,1fr)]">
          <p className="text-xs font-semibold text-[#078da8]">{entry.date} · {entry.week}</p>
          <div><h2 className="font-serif text-2xl font-semibold">{entry.title}</h2><p className="mt-3 text-sm leading-8 text-[#526780]">{entry.summary}</p><p className="mt-2 text-xs leading-7 text-[#647b90]">At the time, the proposed next step was: {entry.next}</p></div>
        </section>)}
      </div>
    </article><Footer/>
  </main>;
}
