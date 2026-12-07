import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { SiteNav } from "@/components/portfolio/SiteNav";
import { Footer } from "@/components/portfolio/Footer";
import { publicResearch } from "@/data/publicResearch";
import { canonicalUrl } from "@/lib/site";

export const metadata: Metadata = { title: "Selected research", description: "Two selected research presentations: a completed diploma thesis and DynNav.", alternates: { canonical: canonicalUrl("/projects/") } };
const base = process.env.GITHUB_ACTIONS === "true" ? "/personalportfolio" : "";

export default function ProjectsPage() {
  return (
    <main className="folio clean-portfolio">
      <SiteNav />
      <div className="clean-wrap clean-projects-body">
        <header className="clean-projects-head">
          
          <p className="clean-label">Two research presentations</p>
          <h1 className="clean-page-title">Selected work</h1>
          
        </header>
        <section className="clean-section selected-research-grid" aria-label="Selected research projects">
          {publicResearch.map((study, index) => <Link className="selected-research-card" href={study.href} key={study.slug}>
            <div className="selected-research-image"><Image src={base + study.image} alt={study.alt} fill sizes="(max-width: 760px) 92vw, (max-width: 1100px) 44vw, 560px" /></div>
            <div className="selected-research-copy"><p className="clean-label">0{index + 1} · {study.label}</p><h2>{study.title}</h2><p>{study.summary}</p><span className="research-evidence-tag">{study.evidence}</span><span className="clean-link">Read the research presentation ↗</span></div>
          </Link>)}
        </section>
      </div>
      <Footer />
    </main>
  );
}
