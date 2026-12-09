import type { Metadata } from "next";
import { canonical } from "@/lib/siteMetadata";
import Image from "next/image";
import Link from "next/link";
import { SiteNav } from "@/components/portfolio/SiteNav";
import { VisionPlayground } from "@/components/portfolio/VisionPlayground";
import { Footer } from "@/components/portfolio/Footer";
import { projectMap } from "@/data/projects";

const thesis = projectMap["diploma-thesis"];
export const metadata: Metadata = { alternates:{canonical:canonical("projects")}, title: "Projects", description: "Diploma thesis on vulnerable road-user trajectory prediction." };
const base = process.env.GITHUB_ACTIONS === "true" ? "/personalportfolio" : "";

export default function ProjectsPage() {
  return (
    <main className="folio clean-portfolio pg-inner">
      <SiteNav />
      <div className="clean-wrap clean-projects-body">
        <header className="clean-projects-head">
          
          <p className="clean-label pg-edition">02 / SELECTED ENGINEERING</p><h1 className="clean-page-title">From questions to engineering.</h1><p>My diploma thesis on motion forecasting for road safety and autonomous driving.</p>
          
        </header>
        <section className="clean-section" aria-label="Diploma thesis">
          <Link className="clean-thesis" href="/projects/diploma-thesis">
            <div className="clean-thesis-image">
              <Image src={base + "/datasets/imptc/sample_01_overview.jpg"} alt="Smart-intersection dataset sample used in the diploma thesis" fill sizes="(max-width: 760px) 90vw, 460px" />
            </div>
            <div className="clean-thesis-copy">
              <p className="clean-label">Diploma thesis · 2026</p>
              <h2 className="thesis-card-title">{thesis.title}</h2>
              <p>Comparison of deterministic and probabilistic trajectory prediction models for vulnerable road users.</p>
              <span className="clean-link">Thesis overview ↗</span>
            </div>
          </Link>
        </section>
        
        
        <VisionPlayground />
      </div>
      <Footer />
    </main>
  );
}
