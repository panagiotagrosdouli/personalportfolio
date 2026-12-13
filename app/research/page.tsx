import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { canonical } from "@/lib/siteMetadata";
import { SiteNav } from "@/components/portfolio/SiteNav";
import { Footer } from "@/components/portfolio/Footer";
import { publicThesisSummary as thesis } from "@/data/publicThesisSummary";
import styles from "./Research.module.css";

export const metadata: Metadata = {
  title: "Research",
  description: "Human-motion forecasting, robotic perception and decision-making under uncertainty.",
  alternates: { canonical: canonical("research") },
};

const base = process.env.GITHUB_ACTIONS === "true" ? "/personalportfolio" : "";
const interests = [
  { title: "Robotic perception", description: "Reliable state estimation and sensor fusion when observations are noisy or incomplete." },
  { title: "Human-motion prediction", description: "Learning and reasoning about possible future trajectories, interactions and predictive uncertainty." },
  { title: "Autonomous systems", description: "Using perception and prediction to inform navigation and cooperative decisions." },
] as const;

export default function ResearchPage() {
  return (
    <main className="folio clean-portfolio">
      <SiteNav />
      <article id="main-content" tabIndex={-1} className={`clean-wrap clean-projects-body ${styles.page}`}>
        <header className={styles.hero}>
          <div>
            <p className="clean-label">RESEARCH</p>
            <h1 className={styles.headline}>Understanding motion.<br />Reasoning under uncertainty.</h1>
          </div>
          <p className={styles.intro}>My academic work explores how machines anticipate human motion. I am interested in how perception and prediction can inform autonomous decisions.</p>
        </header>

        <section className={`clean-section pg-research-study ${styles.thesis}`} aria-labelledby="thesis-project-title">
          <div className={styles.thesisGrid}>
            <div className={styles.thesisCopy}>
              <p className="clean-label">DIPLOMA THESIS · COMPLETED 2026</p>
              <h2 id="thesis-project-title">{thesis.title}</h2>
              <p className={styles.description}>{thesis.overview}</p>
              <p className={styles.description}>I investigated how contextual information and temporal sampling affect trajectory forecasting across different model families.</p>
              <ul className={styles.tags} aria-label="Thesis topics">
                <li>Deep learning</li><li>Trajectory forecasting</li><li>Road safety</li>
              </ul>
              <Link prefetch={false} href="/projects/diploma-thesis" className="clean-primary">Explore my diploma thesis ↗</Link>
            </div>
            <figure className={styles.figure}>
              <div className={styles.imageFrame}>
                <Image src={base + "/datasets/imptc/sample_01_overview.jpg"} alt="Smart-intersection dataset sample used in the diploma thesis" width={320} height={314} sizes="(max-width: 700px) 85vw, 320px" />
              </div>
              <figcaption><span>IMPTC dataset</span><span>Dataset sample, not a model prediction.</span></figcaption>
            </figure>
          </div>

          <details id="method-heading" className={`pg-science-details ${styles.details}`}>
            <summary>Research methodology and experimental design</summary>
            <div className={styles.methodContent}>
              <p>{thesis.scientificQuestion}</p>
              <div className={styles.methodGrid}>
                <div><h3>Models</h3><ul>{thesis.methodology.map(item => <li key={item}>{item}</li>)}</ul></div>
                <div id="experiments-heading"><h3>Experiments</h3><ul>{thesis.experiments.map(item => <li key={item}>{item}</li>)}</ul></div>
              </div>
              <dl className="pg-metric-definitions" aria-label="Evaluation metric definitions">
                <div><dt>ADE</dt><dd>Mean Euclidean position error over the forecast horizon.</dd></div>
                <div><dt>FDE</dt><dd>Euclidean position error at the final forecast step.</dd></div>
                <div><dt>NLL</dt><dd>Negative log-likelihood under a probabilistic prediction.</dd></div>
              </dl>
              <p className={styles.note}>Evaluation measures depend on the model output. Detailed thesis results are not publicly displayed.</p>
            </div>
          </details>
        </section>

        <section className={`clean-section ${styles.directions}`} aria-labelledby="directions-heading">
          <div className={styles.sectionHeader}>
            <h2 id="directions-heading">Research interests</h2>
            <p>Directions I would like to explore in future research.</p>
          </div>
          <div className={styles.interestGrid}>
            {interests.map((interest, i) => <article key={interest.title} className={styles.interest}>
              <span className={styles.index} aria-hidden="true">0{i + 1}</span>
              <h3>{interest.title}</h3>
              <p>{interest.description}</p>
            </article>)}
          </div>
          <div className={styles.endLinks}>
            <Link prefetch={false} href="/contact" className="clean-primary">Get in touch ↗</Link>
            <Link prefetch={false} href="/cv" className="clean-link">Curriculum vitae ↗</Link>
            <Link id="trajectory-lab" prefetch={false} href="/research/lab" className={styles.labLink}>Open the trajectory lab ↗</Link>
          </div>
        </section>
      </article>
      <Footer />
    </main>
  );
}
