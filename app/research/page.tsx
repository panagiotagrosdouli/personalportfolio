import type { Metadata } from "next";
import { canonical } from "@/lib/siteMetadata";
import Link from "next/link";
import { SiteNav } from "@/components/portfolio/SiteNav";
import { Footer } from "@/components/portfolio/Footer";
import { robotMissionStages } from "@/data/robotMissionStages";

export const metadata: Metadata = {
  alternates: { canonical: canonical("research") },
  title: "Research",
  description: "Access the completed diploma thesis and technical notes on the educational robotics simulation.",
};

export default function ResearchPage() {
  return (
    <main className="folio clean-portfolio">
      <SiteNav />
      <article id="main-content" tabIndex={-1} className="clean-wrap clean-projects-body">
        <header className="clean-projects-head">
          <h1 className="clean-page-title">Research</h1>
          <div className="clean-actions mt-5" id="directions-heading">
            <Link prefetch={false} href="/projects/diploma-thesis" className="clean-primary">View diploma thesis ↗</Link>
            <Link prefetch={false} href="/projects#independent-projects-heading" className="clean-link">Independent research ↗</Link>
          </div>
        </header>
        <section className="clean-section" aria-labelledby="robotics-notes">
          <h2 id="robotics-notes">Educational robotics simulation</h2>
          <details>
            <summary>How the simulation works</summary>
            <ol>
              {robotMissionStages.map(stage => <li key={stage.id} style={{marginBlock:16}}>
                <strong>{stage.label} · {stage.title}</strong>
                <p>{stage.question} {stage.methods}.</p>
                <p>Evidence: {stage.evidence}.</p>
              </li>)}
            </ol>
            <p>The aerial survey returns to its launch point and lands. A ground robot then maps the environment with its own simulated LiDAR and odometry.</p>
            <p>AI-assisted educational simulation · schematic campus reconstruction, not a measured digital twin or hardware validation. <a className="clean-link" href="https://commons.wikimedia.org/wiki/File:Democritus_University_of_Thrace_buildings_in_Xanthi.jpg" target="_blank" rel="noopener noreferrer">Real campus photograph ↗</a></p>
          </details>
        </section>
      </article>
      <Footer />
    </main>
  );
}
