import Image from "next/image";
import Link from "next/link";
import { SiteNav } from "@/components/portfolio/SiteNav";
import { Footer } from "@/components/portfolio/Footer";

export type RoboticsEvidence = {
  title: string;
  subtitle: string;
  maturity: string;
  question: string;
  technique: string;
  architecture: string[];
  source: string;
  workflow: string;
  workflowLabel: string;
  illustration: string;
  illustrationAlt: string;
  evidence: string[];
  limitations: string[];
};

const base = process.env.GITHUB_ACTIONS === "true" ? "/personalportfolio" : "";
export function RoboticsEvidencePage({ item }: { item: RoboticsEvidence }) {
  return (
    <main className="min-h-screen bg-[var(--background)] text-[var(--foreground)]">
      <SiteNav />
      <article className="mx-auto max-w-6xl px-5 py-14 md:px-8 md:py-20">
        <Link href="/projects" className="text-sm font-semibold text-[var(--accent)] hover:underline">← All projects</Link>
        <header className="mt-10">
          <p className="max-w-full break-words text-[10px] font-semibold uppercase leading-5 tracking-[.08em] text-[var(--accent)] sm:text-xs sm:tracking-[.18em]">{item.maturity}</p>
          <h1 className="mt-4 max-w-4xl font-serif text-4xl leading-tight tracking-[-.04em] sm:text-5xl md:text-6xl">{item.title}</h1>
          <p className="mt-6 max-w-3xl text-lg leading-8 text-[var(--muted)]">{item.subtitle}</p>
          <div className="mt-6 flex flex-wrap gap-6 text-sm font-semibold text-[var(--accent)]">
            <a href={item.source} rel="noreferrer" target="_blank" className="hover:underline">Source repository ↗</a>
            <a href={item.workflow} rel="noreferrer" target="_blank" className="hover:underline">{item.workflowLabel} ↗</a>
          </div>
        </header>

        <figure className="mt-12">
          <div className="overflow-hidden border border-[var(--line)] bg-[var(--panel)]">
            <Image src={base + item.illustration} alt={item.illustrationAlt} width={1200} height={720} className="w-full"/>
          </div>
          <figcaption className="mt-2 text-sm text-[var(--muted)]">Original conceptual illustration. Not a Gazebo, RViz2 or experiment screenshot.</figcaption>
        </figure>

        <section className="mt-12 grid gap-5 border-t border-[var(--line)] py-10 md:grid-cols-[200px_1fr]">
          <h2 className="text-xs font-semibold uppercase tracking-[.15em] text-[var(--accent)]">Research question</h2>
          <p className="max-w-3xl font-serif text-3xl leading-tight tracking-[-.025em]">{item.question}</p>
        </section>

        <section className="grid gap-5 border-t border-[var(--line)] py-10 md:grid-cols-[200px_1fr]">
          <h2 className="text-xs font-semibold uppercase tracking-[.15em] text-[var(--accent)]">Technical approach</h2>
          <div>
            <p className="max-w-3xl text-base leading-8 text-[var(--muted)]">{item.technique}</p>
            <ol className="mt-7 grid gap-3 sm:grid-cols-2">{item.architecture.map((step,i)=><li className="border-l border-[var(--accent)] pl-4 text-sm leading-7 text-[var(--muted)]" key={step}><span className="mr-2 font-semibold text-[var(--accent)]">0{i+1}</span> {step}</li>)}</ol>
          </div>
        </section>

        <section className="grid gap-5 border-t border-[var(--line)] py-10 md:grid-cols-[200px_1fr]">
          <h2 className="text-xs font-semibold uppercase tracking-[.15em] text-[var(--accent)]">Verified evidence</h2>
          <div><ul className="space-y-4">{item.evidence.map(line=><li className="[overflow-wrap:anywhere] border-l border-[var(--accent)] pl-4 text-sm leading-8 text-[var(--muted)]" key={line}>{line}</li>)}</ul><p className="mt-6 text-sm leading-6 text-[var(--muted)]">Source: linked GitHub Actions run. Statements refer to the tested configuration only, not a population-wide performance guarantee.</p></div>
        </section>

        <section className="grid gap-5 border-t border-[var(--line)] py-10 md:grid-cols-[200px_1fr]">
          <h2 className="text-xs font-semibold uppercase tracking-[.15em] text-[var(--accent)]">Limitations</h2>
          <ul className="space-y-3">{item.limitations.map(line=><li className="text-sm leading-8 text-[var(--muted)]" key={line}>— {line}</li>)}</ul>
        </section>
        <p className="border-t border-[var(--line)] pt-8 text-sm text-[var(--muted)]">For reproducibility, commands, environment requirements and further CI artifacts, consult the linked source repository. No physical-robot operation is claimed.</p>
      </article>
      <Footer/>
    </main>
  );
}
