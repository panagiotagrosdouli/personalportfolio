import type { Metadata } from "next";
import Link from "next/link";
import { SiteNav } from "@/components/portfolio/SiteNav";
import { Footer } from "@/components/portfolio/Footer";
import { canonicalUrl } from "@/lib/site";

export const metadata: Metadata = { title: "Research", description: "Research interests in human motion forecasting, robotic perception, computer vision and recoverability-aware autonomy.", alternates: { canonical: canonicalUrl("/research/") } };

export default function ResearchPage() {
  return <main className="folio clean-portfolio"><SiteNav />
    <article className="clean-wrap clean-projects-body">
      <header className="clean-projects-head research-page-head">
        <p className="clean-label">Questions that guide my work</p>
        <h1 className="clean-page-title">Research</h1>
        <p className="research-page-lead">I am interested in how intelligent systems build useful representations of a changing world, anticipate what may happen next, and act while keeping uncertainty in view.</p>
      </header>
      <section className="clean-section research-question-grid" aria-label="Research interests">
        <article><span>01 / FORECAST</span><h2>How can machines anticipate human motion?</h2><p>My completed diploma thesis studies vulnerable road-user trajectories at smart intersections, including whether scene context and interactions add information beyond observed motion.</p><Link className="clean-link" href="/projects/safecrossai">Read the thesis ↗</Link></article>
        <article><span>02 / REPRESENT</span><h2>What does a robot need to remember?</h2><p>DynNav asks whether the route a robot has actually executed can change its future ability to return when those actions can activate topology hazards.</p><Link className="clean-link" href="/projects/dynnav">Explore DynNav ↗</Link></article>
        <article><span>03 / GENERALIZE</span><h2>When does a learned prediction remain useful?</h2><p>I want to understand how visual evidence, structured context and uncertainty affect generalization across people, scenes and sensing conditions.</p><span className="research-future-label">Future research interest</span></article>
        <article><span>04 / ACT</span><h2>How should autonomy respond to uncertainty?</h2><p>I am interested in human-centered autonomous systems that expose limitations, preserve options and make their behavior easier to evaluate.</p><span className="research-future-label">Future research interest</span></article>
      </section>
      <section className="clean-section research-direction">
        <p className="clean-label">Academic direction</p>
        <h2>Perception, prediction and planning belong in the same conversation.</h2>
        <p>My current research experience is grounded in two pieces of work: a completed diploma thesis on motion forecasting and DynNav, an active robotics research framework. Doctoral research would let me examine more deeply how perception, uncertainty and planning interact in human-centered autonomy.</p>
        <Link href="/contact" className="clean-primary">Discuss research opportunities <span aria-hidden="true">↗</span></Link>
      </section>
    </article><Footer /></main>;
}
