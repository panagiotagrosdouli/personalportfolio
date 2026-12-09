import type { Metadata } from "next";
import { canonical } from "@/lib/siteMetadata";
import Link from "next/link";
import { SiteNav } from "@/components/portfolio/SiteNav";
import { Footer } from "@/components/portfolio/Footer";
import { projectMap } from "@/data/projects";
import { publicThesisSummary } from "@/data/publicThesisSummary";
import { RoboticsLab } from "@/components/portfolio/RoboticsLab";
import { ExperienceController } from "@/components/portfolio/ExperienceController";
import { ResearchExperimentEntry } from "@/components/portfolio/ResearchExperimentEntry";

export const metadata: Metadata = { alternates:{canonical:canonical("research")},
  title: "Research",
  description: "Vulnerable road-user trajectory prediction, research interests and reproducible browser-based robotics experiments.",
};

const thesis = projectMap["diploma-thesis"];

export default function ResearchPage() {
  return (
    <main className="folio clean-portfolio">
      <SiteNav />
      <article id="main-content" tabIndex={-1} className="clean-wrap clean-projects-body">
        <header className="clean-projects-head">
          <p className="clean-label pg-edition">RESEARCH / ROBOTICS &amp; INTELLIGENT SYSTEMS</p>
          <h1 className="clean-page-title">Research</h1>
        </header>

        <section className="clean-section pg-research-study" aria-labelledby="thesis-project-title">
          <p className="clean-label">Diploma thesis · Completed 2026</p>
          <h2 id="thesis-project-title" className="mt-3 font-serif text-3xl font-semibold">{thesis.title}</h2>
          <p className="mt-4 max-w-3xl text-sm leading-7 text-[var(--clean-muted)]">IMPTC dataset · Pedestrians, cyclists, scooters and motorcycles · Context-aware trajectory forecasting.</p>
          <p className="mt-4 max-w-3xl text-sm leading-7 text-[var(--clean-muted)]">{publicThesisSummary.technicalContribution}</p>
          <Link className="clean-link mt-5 inline-block" href="/projects/diploma-thesis">Thesis details ↗</Link>
        </section>
        <section className="clean-section" aria-labelledby="directions-heading"><p className="clean-label">FUTURE RESEARCH / PROPOSED DIRECTIONS</p><h2 id="directions-heading" className="font-serif text-3xl font-semibold">Research interests &amp; future directions</h2><p className="mt-4 max-w-3xl text-sm leading-7 text-[var(--clean-muted)]">Potential research directions building on trajectory prediction, robotic perception and autonomous systems. These are interests and open questions, not claims of completed research.</p><div className="practice-grid mt-6"><article><h3>Localization &amp; sensor fusion</h3><p>How can visual, inertial and range observations support robust state estimation under partial observability?</p></article><article><h3>Risk-aware planning</h3><p>How can predictive uncertainty inform safe motion decisions around vulnerable road users?</p></article><article><h3>Cooperative autonomy</h3><p>How can aerial and ground platforms exchange useful mapping information without treating uncertain observations as ground truth?</p></article></div></section>
        <RoboticsLab />
        <ResearchExperimentEntry />
      </article>
      <Footer />
      <ExperienceController />
    </main>
  );
}
