import type { Metadata } from "next";
import { canonical } from "@/lib/siteMetadata";
import Link from "next/link";
import Image from "next/image";
import { SiteNav } from "@/components/portfolio/SiteNav";
import { Footer } from "@/components/portfolio/Footer";
import { TrajectoryLabEntry } from "@/components/portfolio/TrajectoryLabEntry";
import { researchDirections } from "@/data/researchDirections";

import { publicThesisSummary } from "@/data/publicThesisSummary";

export const metadata: Metadata = { alternates:{canonical:canonical("research")},
  title: "Research",
  description: "Vulnerable road-user trajectory prediction, research interests and future research directions.",
};

const thesis = publicThesisSummary;
const base=process.env.GITHUB_ACTIONS==="true"?"/personalportfolio":"";

export default function ResearchPage() {
  return (
    <main className="folio clean-portfolio">
      <SiteNav />
      <article id="main-content" tabIndex={-1} className="clean-wrap clean-projects-body">
        <header className="clean-projects-head">
          <p className="clean-label pg-edition">RESEARCH / ROBOTICS &amp; INTELLIGENT SYSTEMS</p>
          <h1 className="clean-page-title">Research</h1>
          <p className="pg-research-lead">How can machines reason about motion when their observations are incomplete? I am interested in the link between perception, prediction and autonomous decision-making.</p>
        </header>

        <section className="clean-section pg-research-study" aria-labelledby="thesis-project-title">
          <p className="clean-label">Diploma thesis · Completed 2026</p>
          <h2 id="thesis-project-title" className="mt-3 font-serif text-3xl font-semibold">{thesis.title}</h2>
          <p className="mt-4 max-w-3xl text-sm leading-7 text-[var(--clean-muted)]">IMPTC dataset · Pedestrians, cyclists, scooters and motorcycles · Context-aware trajectory forecasting.</p>
          <p className="mt-4 max-w-3xl text-sm leading-7 text-[var(--clean-muted)]">My diploma thesis compared recurrent, attention-based, graph-based, state-space and probabilistic models. The experimental design examined context ablations and temporal sampling; the methodological focus is distinct from the browser-based robotics teaching demonstrations.</p>
          <div className="mt-6 border-l-2 border-[var(--teal)] pl-4"><p className="clean-label">RESEARCH QUESTION</p><p className="mt-2 text-base leading-7">{thesis.scientificQuestion}</p></div><div className="pg-research-context"><figure className="pg-research-figure"><Image src={base+"/datasets/imptc/sample_01_overview.jpg"} alt="Smart-intersection dataset sample used in the diploma thesis" width={960} height={540} sizes="(max-width:760px) 90vw, 680px" /><figcaption>IMPTC dataset sample · Research context, not a model prediction or a performance result.</figcaption></figure>
          <figure className="pg-forecast-figure"><svg viewBox="0 0 360 236" role="img" aria-labelledby="forecast-concept-title forecast-concept-desc"><title id="forecast-concept-title">Conceptual trajectory forecasting</title><desc id="forecast-concept-desc">Past observed positions lead to a current position. Several dashed future paths illustrate uncertainty in future motion, not actual thesis predictions.</desc><rect x="1" y="1" width="358" height="234" rx="5" fill="var(--pg-diagram-bg)" stroke="var(--world-border)"/><path d="M25 35H335M25 80H335M25 125H335M25 170H335M70 25V204M125 25V204M180 25V204M235 25V204M290 25V204" stroke="var(--world-border)" strokeWidth=".75"/><path d="M40 190L78 178L112 157L150 129" stroke="var(--teal)" strokeWidth="3" fill="none" strokeLinecap="round"/>{[[40,190],[78,178],[112,157]].map(([x,y])=><circle key={x} cx={x} cy={y} r="4" fill="var(--teal)"/>)}<path d="M150 129Q199 111 296 62M150 129Q213 138 318 139M150 129Q181 75 213 39" stroke="var(--pg-prediction)" strokeWidth="2.5" strokeDasharray="5 6" fill="none" strokeLinecap="round"/><circle cx="150" cy="129" r="6" fill="var(--pg-diagram-bg)" stroke="var(--ink)" strokeWidth="2"/><text x="24" y="19" fill="var(--ink)" fontSize="10" fontWeight="600">OBSERVED HISTORY → FUTURE HORIZON</text><text x="24" y="221" fill="var(--clean-muted)" fontSize="10">Illustrative paths · not model output</text></svg><figcaption><span className="pg-forecast-key">Observed trajectory</span><span className="pg-forecast-key pg-forecast-key--future">Possible futures</span>Conceptual schematic of prediction uncertainty.</figcaption></figure></div>
          <div className="mt-8" aria-labelledby="method-heading">
          <p className="clean-label">COMPLETED THESIS / METHODOLOGY</p><h3 id="method-heading" className="font-serif text-2xl font-semibold">From observations to a forecast</h3>
          <ol className="pg-engineering-sequence pg-thesis-pipeline">
            <li><span>INPUTS</span><strong>Observed motion &amp; context</strong><p>Trajectory history, velocity, distance, signal state and spatial grids.</p></li>
            <li><span>MODELLING</span><strong>Comparative architectures</strong><p>Recurrent, attention-based, graph-based, state-space and probabilistic models.</p></li>
            <li><span>OUTPUT</span><strong>Future trajectories</strong><p>Deterministic or probabilistic forecasts, depending on the model.</p></li>
            <li><span>EVALUATION</span><strong>Forecast quality</strong><p>Average and final displacement error; likelihood for probabilistic forecasts.</p></li>
          </ol>
          <p className="pg-engineering-scope">Conceptual overview of the thesis methodology, not a claim that every model uses identical inputs or produces probabilistic outputs.</p>
          <dl className="pg-metric-definitions" aria-label="Evaluation metric definitions"><div><dt>ADE</dt><dd>Mean Euclidean distance between predicted and observed positions over the forecast horizon.</dd></div><div><dt>FDE</dt><dd>Euclidean distance at the final forecast step.</dd></div><div><dt>NLL</dt><dd>Negative log-likelihood of the observed target under a probabilistic prediction.</dd></div></dl>
          </div>
          <div className="mt-8" aria-labelledby="experiments-heading"><p className="clean-label">COMPLETED THESIS / EXPERIMENTAL DESIGN</p><h3 id="experiments-heading" className="font-serif text-2xl font-semibold">What was investigated</h3><ul className="pg-thesis-experiments">{publicThesisSummary.experiments.map(item=><li key={item}>{item}</li>)}</ul><p className="pg-engineering-scope">Detailed experimental results are intentionally not displayed in this public overview.</p></div>
          <TrajectoryLabEntry />
          <p className="pg-engineering-scope">The optional crossing-decision experiment compares point forecasts and an assumed uncertainty margin on generated observations. It uses no thesis-trained weights or unpublished results and makes no real-world safety claim.</p>
          <Link className="clean-link mt-5 inline-block" href="/projects/diploma-thesis">Thesis details ↗</Link>
        </section>
        <section className="clean-section" aria-labelledby="robotics-methods"><p className="clean-label">COMPUTATIONAL ROBOTICS / EDUCATIONAL SIMULATION</p><h2 id="robotics-methods" className="font-serif text-3xl font-semibold">Perception, estimation &amp; control</h2><p className="mt-4 max-w-3xl text-sm leading-7 text-[var(--clean-muted)]">An AI-assisted browser demonstrator connects simulated sensor measurements to numerical algorithms. It is separate from my completed thesis and professional experience.</p><ol className="pg-engineering-sequence pg-thesis-pipeline"><li><span>UAV / VISION</span><strong>Image correspondence &amp; depth</strong><p>Corner patches, bidirectional consistency, planar image velocity, known-orientation RGB-D translation and backprojection using simulated pinhole intrinsics.</p></li><li><span>STATE ESTIMATION</span><strong>Inertial &amp; visual observations</strong><p>Fixed-step quadrotor dynamics, modeled IMU, GNSS, barometer and gated visual-velocity updates. No full visual-inertial SLAM claim.</p></li><li><span>UGV / SLAM</span><strong>Mapping &amp; decisions</strong><p>Wheel/gyro estimation, LiDAR matching, occupancy log-odds, validated loop constraints and map-based frontier planning.</p></li><li><span>HUMANOID</span><strong>Reduced-order locomotion</strong><p>Map clearance, footstep references, inverse kinematics and sampled joint evidence; RGB-D marker observations support tracking.</p></li></ol><p className="pg-engineering-scope">Sensor models and materials are illustrative. The cooperative mode retains failure/hold outcomes; a cinematic benchmark is not proof of autonomous mission completion.</p><a className="clean-link mt-5 inline-block" href="https://github.com/panagiotagrosdouli/personalportfolio">Implementation, numerical tests &amp; limitations ↗</a></section>
        <section className="clean-section" aria-labelledby="directions-heading"><p className="clean-label">PROPOSED DIRECTIONS</p><h2 id="directions-heading" className="font-serif text-3xl font-semibold">Research interests</h2><p className="mt-4 max-w-3xl text-sm leading-7 text-[var(--clean-muted)]">My next questions build on my academic and industry experience. They are research interests I want to investigate, not claims of completed work.</p><div className="mt-6 grid gap-5">{researchDirections.map((direction,i)=><article key={direction.id} className="rounded-lg border border-[var(--world-border)] p-5"><p className="clean-label">PROPOSED STUDY / 0{i+1}</p><h3 className="mt-2 font-serif text-2xl font-semibold">{direction.title}</h3><p className="mt-2 text-sm leading-7">{direction.question}</p><dl className="mt-4 grid gap-4 sm:grid-cols-3">{[["Working hypothesis",direction.hypothesis],["Proposed comparison",direction.experiment],["Evaluation criteria",direction.evaluation]].map(([label,description])=><div key={label}><dt className="text-xs font-semibold">{label}</dt><dd className="mt-2 text-sm leading-6 text-[var(--clean-muted)]">{description}</dd></div>)}</dl></article>)}</div><p className="pg-engineering-scope">Prospective experimental designs: hypotheses require matched baselines, repeated trials and explicit failure analysis. No performance gain is claimed.</p><div className="clean-actions mt-5"><Link href="/cv" className="clean-link">Curriculum vitae ↗</Link><Link href="/contact" className="clean-primary">Discuss research ↗</Link></div></section>
      </article>
      <Footer />
    </main>
  );
}
