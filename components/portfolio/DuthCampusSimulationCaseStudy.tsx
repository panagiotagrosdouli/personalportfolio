import Link from "next/link";
import { SiteNav } from "./SiteNav";
import { Footer } from "./Footer";
import { CampusScaleLab } from "./CampusScaleLab";
import { ExperienceController } from "./ExperienceController";
import { WorldLaunch } from "./WorldLaunch";

export function DuthCampusSimulationCaseStudy() {
  return (
    <main className="folio clean-portfolio pg-inner">
      <SiteNav />
      <article id="main-content" tabIndex={-1} className="clean-wrap clean-projects-body">
        <header className="clean-projects-head">
          <Link prefetch={false} href="/projects" className="clean-link">← Selected projects</Link>
          <p className="clean-label mt-6">Interactive educational simulation · DUTH · 2026</p>
          <h1 className="clean-page-title">DUTH Campus Mission</h1>
          <p className="pg-reading-copy">A browser-based 3D campus simulation that turns drone flight, SLAM and Android humanoid action into a visible engineering workflow.</p>
          <p className="pg-case-kicker">Three.js · synthetic sensors · photo-informed campus reconstruction · evidence-gated handoff</p>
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
          <p className="mt-4">The project presents a shared exterior world where a quadrotor surveys the campus, a ground robot builds an estimated map with noisy LiDAR and an Android humanoid route is enabled only after the preceding evidence is available. The scene is designed for explanation and experimentation, not as a measured digital twin.</p>
        </section>

        <section id="simulation" className="clean-section">
          <p className="clean-label">02 / Live browser experiment</p>
          <h2 className="font-serif text-3xl">Run the DUTH campus mission</h2>
          <p className="mt-4">Run the complete chain — drone flight, ground SLAM and Android humanoid handoff — or open the engineering and cooperative modes. All sensor returns, trajectories and decisions are generated in the browser.</p>
          <div className="mt-8 rounded-2xl border border-[var(--world-border)] bg-[var(--world-glass)] p-5">
            <p className="clean-label">Mission launcher</p>
            <h3 className="mt-2 font-serif text-2xl">Drone → SLAM → Android humanoid</h3>
            <p className="mt-3 max-w-3xl text-sm leading-7 text-[var(--clean-muted)]">Start the research simulation for the full three-stage mission. The advanced modes expose the synthetic sensors, occupancy map, diagnostics and evidence-gated humanoid decision.</p>
            <div className="mt-5"><WorldLaunch /></div>
          </div>
          <div className="mt-8 rounded-2xl border border-[var(--world-border)] bg-[var(--world-glass)] p-3 sm:p-5">
            <p className="px-2 pb-3 text-xs uppercase tracking-[0.18em] text-[var(--clean-muted)]">Shared metric campus laboratory</p>
            <CampusScaleLab />
          </div>
        </section>

        <section id="architecture" className="clean-section">
          <p className="clean-label">03 / System architecture</p>
          <h2 className="font-serif text-3xl">Observe · map · hand off</h2>
          <ol className="pg-case-pipeline">
            <li><span className="clean-label">01</span><h3>Aerial survey</h3><p>A simulated UAV follows the campus perimeter and produces synthetic point returns and revisit decisions.</p></li>
            <li><span className="clean-label">02</span><h3>Ground mapping</h3><p>A UGV explores with noisy observations, updates an occupancy estimate and evaluates return and clearance constraints.</p></li>
            <li><span className="clean-label">03</span><h3>Android humanoid handoff</h3><p>The final route is enabled only when the simulated mission bridge accepts the preceding evidence; otherwise the Android remains in a safe hold state.</p></li>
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
      <ExperienceController />
    </main>
  );
}
