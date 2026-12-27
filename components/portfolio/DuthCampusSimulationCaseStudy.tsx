import Link from "next/link";
import { SiteNav } from "./SiteNav";
import { Footer } from "./Footer";
import { CampusScaleLab } from "./CampusScaleLab";

export function DuthCampusSimulationCaseStudy() {
  return (
    <main className="folio clean-portfolio pg-inner">
      <SiteNav />
      <article id="main-content" tabIndex={-1} className="clean-wrap clean-projects-body">
        <header className="clean-projects-head">
          <Link prefetch={false} href="/projects" className="clean-link">← Selected projects</Link>
          <p className="clean-label mt-6">Interactive educational simulation · DUTH · 2026</p>
          <h1 className="clean-page-title">DUTH Campus Mission</h1>
          <p className="pg-reading-copy">A browser-based 3D campus simulation that turns perception, mapping and action into a visible engineering workflow.</p>
          <p className="pg-case-kicker">Three.js · synthetic sensors · photo-informed campus reconstruction</p>
          <nav className="thesis-jump" aria-label="Simulation case study sections">
            <a href="#question">Question</a>
            <a href="#simulation">Run the simulation</a>
            <a href="#architecture">Architecture</a>
            <a href="#limitations">Scope</a>
          </nav>
        </header>

        <section id="question" className="clean-section">
          <p className="clean-label">01 / Research framing</p>
          <h2 className="font-serif text-3xl">How can a campus simulation make robotic perception and decision-making inspectable?</h2>
          <p className="mt-4">The project presents a shared exterior world where an aerial robot surveys the campus, a ground robot builds an estimated map and a humanoid route is enabled only after the preceding evidence is available. The scene is designed for explanation and experimentation, not as a measured digital twin.</p>
        </section>

        <section id="simulation" className="clean-section">
          <p className="clean-label">02 / Live browser experiment</p>
          <h2 className="font-serif text-3xl">Run the DUTH campus mission</h2>
          <p className="mt-4">Choose a mission mode and scenario, follow the active robot, inspect the estimated map and export the synthetic evidence summary. All sensor returns, trajectories and decisions are generated in the browser.</p>
          <div className="mt-8 rounded-2xl border border-[var(--world-border)] bg-[var(--world-glass)] p-3 sm:p-5">
            <CampusScaleLab />
          </div>
        </section>

        <section id="architecture" className="clean-section">
          <p className="clean-label">03 / System architecture</p>
          <h2 className="font-serif text-3xl">Observe · map · hand off</h2>
          <ol className="pg-case-pipeline">
            <li><span className="clean-label">01</span><h3>Aerial survey</h3><p>A simulated UAV follows the campus perimeter and produces synthetic point returns and revisit decisions.</p></li>
            <li><span className="clean-label">02</span><h3>Ground mapping</h3><p>A UGV explores with noisy observations, updates an occupancy estimate and evaluates return and clearance constraints.</p></li>
            <li><span className="clean-label">03</span><h3>Humanoid handoff</h3><p>The final route is enabled only when the simulated mission bridge accepts the preceding evidence.</p></li>
          </ol>
        </section>

        <section id="limitations" className="clean-section">
          <p className="clean-label">04 / Scope and limitations</p>
          <h2 className="font-serif text-3xl">An educational simulation, not hardware evidence</h2>
          <p className="mt-4">The campus geometry is photo-informed and partly inferred. Elevations, sensor models, robot dynamics and gait execution are simplified. The project demonstrates a reproducible browser workflow and explicit evidence gates; it does not claim surveyed geometry, physical-robot performance or formal safety guarantees.</p>
          <div className="clean-actions mt-6">
            <Link prefetch={false} href="/reconstruction" className="clean-link">Inspect the campus reconstruction ↗</Link>
            <a className="clean-link" href="https://github.com/panagiotagrosdouli/personalportfolio" target="_blank" rel="noreferrer">Source repository ↗</a>
          </div>
        </section>
      </article>
      <Footer />
    </main>
  );
}
