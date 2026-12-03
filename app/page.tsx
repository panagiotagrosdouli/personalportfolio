import Image from "next/image";
import Link from "next/link";
import { projects } from "@/data/projects";

const accent = "text-[#245c49]";
const base = process.env.GITHUB_ACTIONS === "true" ? "/personalportfolio" : "";

const selectedResearch = ["safecrossai", "aegis-vio", "dynnav", "predictive-ros2-delivery-robot"]
  .map((slug) => projects.find((project) => project.slug === slug))
  .filter((project): project is (typeof projects)[number] => Boolean(project))
  .map((project) => ({
    title: project.shortTitle,
    question: project.scientificQuestion,
    contribution: project.technicalContribution,
    status: `${project.status} · ${project.year}`,
    href: `/projects/${project.slug}`,
  }));

function Section({
  id,
  label,
  title,
  children,
}: {
  id: string;
  label: string;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section id={id} className="scroll-mt-24 py-20 md:py-28">
      <div className="grid gap-10 border-t border-stone-300 pt-10 md:grid-cols-[220px_1fr]">
        <div>
          <p className={`text-[11px] font-semibold uppercase tracking-[0.28em] ${accent}`}>{label}</p>
        </div>
        <div>
          <h2 className="font-serif text-4xl leading-tight tracking-[-0.04em] text-stone-950 md:text-5xl">{title}</h2>
          <div className="mt-8">{children}</div>
        </div>
      </div>
    </section>
  );
}

export default function Home() {
  return (
    <main className="min-h-screen bg-[#fbfaf7] text-stone-950 selection:bg-[#d7ede4] selection:text-[#12372a]">
      <nav className="sticky top-0 z-40 border-b border-stone-200 bg-[#fbfaf7]/92 px-5 py-4 backdrop-blur-md md:px-8" aria-label="Main navigation">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-8">
          <Link href="/" className="font-serif text-lg font-semibold tracking-tight text-stone-950 transition hover:text-[#245c49]">
            Panagiota Grosdouli
          </Link>
          <div className="hidden items-center gap-7 text-sm text-stone-600 md:flex">
            <Link href="#research" className="transition hover:text-stone-950">Research</Link>
            <Link href="#current" className="transition hover:text-stone-950">Current Work</Link>
            <Link href="#selected" className="transition hover:text-stone-950">Selected Research</Link>
            <Link href="/cv" className="transition hover:text-stone-950">CV</Link>
          </div>
        </div>
      </nav>

      <div className="mx-auto max-w-6xl px-5 md:px-8">
        <header className="grid min-h-[82vh] gap-14 py-20 md:grid-cols-[1fr_340px] md:items-center lg:py-28">
          <div>
            <p className={`text-[11px] font-semibold uppercase tracking-[0.3em] ${accent}`}>Robotics · Human Motion · Safe Autonomy</p>
            <h1 className="mt-8 max-w-4xl font-serif text-6xl leading-[0.95] tracking-[-0.06em] text-stone-950 md:text-8xl">
              Panagiota Grosdouli
            </h1>
            <p className="mt-8 max-w-3xl text-3xl leading-tight tracking-[-0.035em] text-stone-950 md:text-4xl">
              Human-aware prediction for autonomous systems.
            </p>
            <p className="mt-7 max-w-2xl text-lg leading-8 text-stone-600">
              Electrical and Computer Engineer with an Integrated MEng from Democritus University of Thrace. I study trajectory prediction, perception and uncertainty-aware decision making for autonomous systems.
            </p>
            <div className="mt-10 flex flex-wrap gap-4 text-sm font-medium">
              <Link href="#research" className="border border-stone-950 px-5 py-3 text-stone-950 transition hover:bg-stone-950 hover:text-white">Research</Link>
              <Link href="#selected" className="border border-stone-300 px-5 py-3 text-stone-700 transition hover:border-stone-950 hover:text-stone-950">Projects</Link>
              <Link href="/cv" className="border border-stone-300 px-5 py-3 text-stone-700 transition hover:border-stone-950 hover:text-stone-950">CV</Link>
            </div>
          </div>
          <div>
            <Image src={`${base}/profile.png`} alt="Portrait of Panagiota Grosdouli" width={720} height={900} priority sizes="(max-width: 768px) 100vw, 340px" className="aspect-[4/5] w-full object-cover grayscale" />
            <p className="mt-5 border-l border-stone-400 pl-4 text-sm leading-6 text-stone-600">
              Five-year Electrical &amp; Computer Engineering Diploma · Democritus University of Thrace · 2026.
            </p>
          </div>
        </header>

        <Section id="research" label="Research Direction" title="Autonomy should reason about people before acting around them.">
          <div className="max-w-3xl space-y-6 text-lg leading-9 text-stone-700">
            <p>
              My research motivation is to study autonomous systems as coupled perception, prediction, and planning problems. In human-centered environments, a robot cannot only detect what is visible now; it must estimate what may happen next, quantify uncertainty, and adapt its behavior before committing to an action.
            </p>
            <p>
              I am especially interested in trajectory prediction of vulnerable road users, robotic perception, risk-aware navigation, and decision making for dynamic environments such as smart intersections and shared human-robot spaces.
            </p>
          </div>
        </Section>

        <Section id="current" label="Current Research" title="Trajectory prediction of vulnerable road users at smart intersections.">
          <div className="grid gap-10 md:grid-cols-[1fr_260px]">
            <div className="space-y-6 text-base leading-8 text-stone-700">
              <p>
                The current thesis work focuses on forecasting pedestrian and vulnerable road-user motion in traffic scenes where autonomous systems must make decisions before the future trajectory is fully observable.
              </p>
              <p>
                The scientific focus is not only prediction accuracy, but also uncertainty-aware evaluation: when predictions are ambiguous, the downstream planner should understand that ambiguity instead of treating one forecast as certain.
              </p>
              <Link href="/projects" className="inline-flex text-sm font-semibold text-[#245c49] underline-offset-4 hover:underline">
                Read more about the research
              </Link>
            </div>
            <div className="border-t border-stone-300 pt-5 text-sm leading-7 text-stone-600 md:border-l md:border-t-0 md:pl-6 md:pt-0">
              <p className="font-semibold text-stone-950">Focus</p>
              <p className="mt-2">Trajectory prediction, uncertainty, smart intersections, human-aware autonomy.</p>
              <p className="mt-6 font-semibold text-stone-950">Methods</p>
              <p className="mt-2">Motion forecasting, calibrated evaluation, sequence modeling, perception-to-planning interfaces.</p>
            </div>
          </div>
        </Section>

        <Section id="selected" label="Selected Research" title="Work organized around research questions, not portfolio items.">
          <div className="divide-y divide-stone-300">
            {selectedResearch.map((item) => (
              <article key={item.title} className="grid gap-6 py-8 md:grid-cols-[170px_1fr]">
                <div>
                  <h3 className="font-serif text-2xl tracking-[-0.03em] text-stone-950"><Link href={item.href}>{item.title}</Link></h3>
                  <p className={`mt-2 text-xs font-semibold uppercase tracking-[0.2em] ${accent}`}>{item.status}</p>
                </div>
                <div className="max-w-3xl">
                  <p className="text-sm font-semibold uppercase tracking-[0.18em] text-stone-500">Research question</p>
                  <p className="mt-2 text-lg leading-8 text-stone-800">{item.question}</p>
                  <p className="mt-5 text-sm font-semibold uppercase tracking-[0.18em] text-stone-500">Technical contribution</p>
                  <p className="mt-2 text-base leading-8 text-stone-700">{item.contribution}</p>
                </div>
              </article>
            ))}
          </div>
        </Section>

        <footer className="border-t border-stone-300 py-10 text-sm text-stone-500">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <p>© Panagiota Grosdouli</p>
            <div className="flex gap-5">
              <a href="mailto:p.g2a15@gmail.com" className="transition hover:text-stone-950">Email</a>
              <a href="https://github.com/panagiotagrosdouli" target="_blank" rel="noreferrer" className="transition hover:text-stone-950">GitHub</a>
              <a href="https://www.linkedin.com/in/panagiota-g-b468b0201/" target="_blank" rel="noreferrer" className="transition hover:text-stone-950">LinkedIn</a>
              <Link href="/cv" className="transition hover:text-stone-950">CV</Link>
            </div>
          </div>
        </footer>
      </div>
    </main>
  );
}
