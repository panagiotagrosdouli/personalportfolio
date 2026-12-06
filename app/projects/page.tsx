import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { SiteNav } from "@/components/portfolio/SiteNav";
import { Footer } from "@/components/portfolio/Footer";
import { projectMap } from "@/data/projects";

const thesis = projectMap["safecrossai"];
export const metadata: Metadata = {
  title: "Projects",
  description: thesis.title,
};
const base = process.env.GITHUB_ACTIONS === "true" ? "/personalportfolio" : "";

export default function ProjectsPage() {
  return (
    <main className="folio">
      <SiteNav />
      <div className="folio-page">
        <header className="folio-page-hero" style={{ gridTemplateColumns: "1fr" }}>
          <div>
            <h1>Projects</h1>
          </div>
        </header>
        <section aria-label="Diploma thesis" className="pt-8">
          <Link href="/projects/safecrossai" className="folio-project folio-project-1" style={{ maxWidth: 850 }}>
            <div className="folio-project-image folio-image-thesis">
              <Image
                src={base + "/datasets/imptc/sample_01_overview.jpg"}
                alt="Example frame from the smart-intersection dataset used in the thesis"
                fill
                sizes="(max-width: 680px) 100vw, 850px"
                className="folio-project-img"
              />
            </div>
            <div className="folio-project-caption">
              <div className="folio-project-meta">
                <span>Completed diploma thesis · 2026</span>
                <span aria-hidden="true">↗</span>
              </div>
              <h2 className="my-3 font-serif text-2xl font-semibold leading-tight md:text-3xl">{thesis.title}</h2>
              <p>Comparison of deterministic and probabilistic trajectory prediction models for vulnerable road users.</p>
              <small>Dataset example</small>
            </div>
          </Link>
        </section>
      </div>
      <Footer />
    </main>
  );
}
