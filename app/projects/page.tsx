import type { Metadata } from "next";
import Link from "next/link";
import { SiteNav } from "@/components/portfolio/SiteNav";
import { Footer } from "@/components/portfolio/Footer";
import { projects } from "@/data/projects";

export const metadata: Metadata = {
  title: "Projects",
  description: "Diploma thesis and selected engineering projects.",
};

const selected = [
  { title: "DynNav", description: "Risk-aware path planning and replanning.", href: "/projects/dynnav", status: "Open source" },
  { title: "Predictive ROS 2 Delivery Robot", description: "Pedestrian motion prediction and navigation in simulation.", href: "/projects/predictive-ros2-delivery-robot", status: "Simulation" },
  { title: "AEGIS-VIO", description: "Visual–inertial odometry diagnostics.", href: "/projects/aegis-vio", status: "Prototype" },
  { title: "EYLO AI", description: "Research discovery and collaboration platform concept.", href: "/projects/eylo-ai", status: "Concept" },
];

const excluded = new Set(["safecrossai", "dynnav", "aegis-vio"]);
const remaining = projects.filter(project => !excluded.has(project.slug));

export default function ProjectsPage() {
  return (
    <main className="folio">
      <SiteNav />
      <div className="folio-page" style={{ maxWidth: 920 }}>
        <header className="mb-12">
          <h1 className="font-serif text-5xl font-medium tracking-tight md:text-6xl">Projects</h1>
          <p className="mt-3 text-sm text-[var(--soft-ink)]">Academic and personal work in robotics and AI.</p>
        </header>

        <section aria-labelledby="thesis-heading" className="border-y border-[var(--rule)] py-7">
          <h2 id="thesis-heading" className="text-sm font-medium text-[var(--teal)]">Diploma thesis · 2026</h2>
          <Link href="/projects/safecrossai" className="group mt-3 block">
            <h3 className="font-serif text-2xl font-semibold leading-snug md:text-3xl group-hover:underline">
              Trajectory Prediction of Vulnerable Road Users at Smart Intersections for Road Safety and Autonomous Driving Applications
            </h3>
            <p className="mt-3 text-sm leading-6 text-[var(--soft-ink)]">
              Comparison of deterministic and probabilistic trajectory prediction models for vulnerable road users.
            </p>
            <span className="mt-4 inline-block text-sm text-[var(--teal)]">View thesis <span aria-hidden="true">↗</span></span>
          </Link>
        </section>

        <section aria-labelledby="selected-heading" className="mt-10">
          <h2 id="selected-heading" className="mb-4 font-serif text-2xl font-medium">Selected projects</h2>
          <ul className="border-t border-[var(--rule)]">
            {selected.map(project => (
              <li key={project.href} className="border-b border-[var(--rule)]">
                <Link href={project.href} className="group flex items-start justify-between gap-5 py-5">
                  <div className="min-w-0">
                    <h3 className="text-base font-semibold group-hover:underline">{project.title}</h3>
                    <p className="mt-1 text-sm leading-6 text-[var(--soft-ink)]">{project.description}</p>
                    <p className="mt-1 text-xs text-[var(--quiet)]">{project.status}</p>
                  </div>
                  <span className="text-[var(--teal)]" aria-hidden="true">↗</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <details className="mt-8 border-b border-[var(--rule)] pb-5">
          <summary className="cursor-pointer text-sm font-medium text-[var(--teal)]">More projects ({remaining.length})</summary>
          <ul className="mt-4 border-t border-[var(--rule)]">
            {remaining.map(project => (
              <li key={project.slug} className="border-b border-[var(--rule)] last:border-b-0">
                <Link href={`/projects/${project.slug}`} className="group flex items-center justify-between gap-4 py-4">
                  <span className="min-w-0">
                    <span className="block text-sm font-medium group-hover:underline">{project.shortTitle}</span>
                    <span className="mt-1 block text-xs text-[var(--quiet)]">{project.status}</span>
                  </span>
                  <span className="text-[var(--teal)]" aria-hidden="true">↗</span>
                </Link>
              </li>
            ))}
          </ul>
        </details>
      </div>
      <Footer />
    </main>
  );
}
