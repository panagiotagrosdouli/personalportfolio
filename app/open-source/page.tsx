import { Footer } from "@/components/portfolio/Footer";
import { SiteNav } from "@/components/portfolio/SiteNav";
import { projects } from "@/data/projects";

const repos = projects.filter((project) => project.repositoryUrl);

export default function OpenSourcePage() {
  return (
    <main className="min-h-screen bg-[var(--background)] text-[#132546]">
      <SiteNav />
      <section className="mx-auto max-w-5xl px-6 py-16 md:px-10 lg:px-12">
        <p className="section-kicker mb-4">Open Source</p>
        <h1 className="font-serif text-6xl font-semibold leading-[0.9] tracking-[-0.055em] md:text-7xl">
          Research code for robotics and autonomy.
        </h1>
        <p className="mt-6 max-w-2xl text-base leading-8 text-[#526780]">
          Selected repositories connected to robot perception, visual-inertial odometry, risk-aware autonomy, neuromorphic robotics, and autonomous-driving scene understanding.
        </p>

        <div className="mt-12 divide-y divide-[var(--line)] border-y border-[var(--line)]">
          {repos.map((repo) => (
            <a key={repo.slug} href={repo.repositoryUrl} target="_blank" rel="noreferrer" className="group block py-7 transition hover:bg-white/60 md:px-6">
              <div className="mb-3 flex flex-wrap items-center gap-2">
                <span className="border border-[var(--line)] px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.18em] text-[#526780]">{repo.badge}</span>
                {repo.tags.map((tag) => (
                  <span key={tag} className="font-mono text-[10px] text-[#526780]">{tag}</span>
                ))}
              </div>
              <h2 className="font-serif text-3xl leading-none tracking-[-0.04em] text-[#132546] group-hover:text-[#132546] md:text-4xl">{repo.title}</h2>
              <p className="mt-3 max-w-3xl text-sm leading-7 text-[#526780]">{repo.objective}</p>
              <span className="mt-4 inline-block text-sm font-medium text-[#087e99] underline decoration-emerald-900/25 underline-offset-4">View repository →</span>
            </a>
          ))}
        </div>
      </section>
      <Footer />
    </main>
  );
}
