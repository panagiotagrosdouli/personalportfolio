"use client";
import { useState } from "react";
import { projects } from "@/data/projects";
import Link from "next/link";
import { Footer } from "@/components/portfolio/Footer";
import { SiteNav } from "@/components/portfolio/SiteNav";

const searchAreas = [
  ["Research", "/research", "Current thesis direction and independent research projects."],
  ["Projects", "/projects", "Research threads, applied machine-learning work, and engineering projects."],
  ["Research Agenda", "/research-agenda", "A focused path toward prediction, uncertainty, and safer autonomy."],
  ["Reading Notes", "/reading-notes", "Paper notes and literature reflections."],
  ["CV", "/cv", "Academic background, skills, and contact information."],
  ["Predictive ROS 2 Delivery Robot", "/projects/predictive-ros2-delivery-robot", "Verified Gazebo/Nav2 integration test and technical limitations."],
  ["ROS 2 Risk-Aware Navigation", "/projects/ros2-risk-aware-navigation", "Nav2 planner implementation and incomplete full-navigation verification."],
  ["About", "/about", "Background and creative interests."],
  ["Contact", "/contact", "Research and engineering enquiries."],
];

export default function SearchPage() {
  const [query, setQuery] = useState("");
  const entries = [...searchAreas, ...projects.map(p => [p.title, `/projects/${p.slug}`, `${p.domain} — ${p.objective}`])];
  const results = entries.filter(entry => entry.join(" ").toLowerCase().includes(query.trim().toLowerCase()));
  return (
    <main className="min-h-screen bg-[var(--background)] text-[var(--foreground)]">
      <SiteNav />
      <section className="mx-auto max-w-5xl px-6 py-16 md:px-10 lg:px-12">
        <p className="mb-4 text-xs font-bold uppercase tracking-[0.26em] text-[#087e99]">Search</p>
        <h1 className="font-serif text-6xl font-semibold leading-[0.9] tracking-[-0.055em] text-[var(--foreground)] md:text-7xl">
          Find research material.
        </h1>
        <p className="mt-6 max-w-2xl text-base leading-8 text-[#526780]">
          Search project titles, research areas and descriptions.
        </p>

        <label className="mt-8 block text-sm font-semibold" htmlFor="portfolio-search">Search the portfolio</label><input id="portfolio-search" type="search" value={query} onChange={event => setQuery(event.target.value)} className="mt-2 w-full rounded-lg border border-[var(--line)] bg-white p-3" /><p className="mt-3 text-sm" role="status">{results.length} results</p><div className="mt-12 divide-y divide-[var(--line)] border-y border-[var(--line)]">
          {results.map(([title, href, desc]) => (
            <Link key={href} href={href} className="group grid gap-3 py-6 transition hover:bg-[var(--panel)]/60 md:grid-cols-[180px_1fr] md:px-6">
              <h2 className="text-sm font-semibold text-[var(--foreground)] group-hover:text-[#087e99]">{title}</h2>
              <p className="text-sm leading-7 text-[#526780]">{desc}</p>
            </Link>
          ))}
        </div>
      </section>
      <Footer />
    </main>
  );
}
