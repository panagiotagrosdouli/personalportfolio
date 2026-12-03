import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { SiteNav } from "@/components/portfolio/SiteNav";
import { Footer } from "@/components/portfolio/Footer";

export const metadata: Metadata = {
  title: "Research Direction",
  description: "Research interests in robotics, computer vision, human-motion prediction, uncertainty-aware navigation and autonomous systems.",
};
const base = process.env.GITHUB_ACTIONS === "true" ? "/personalportfolio" : "";
const questions = [
  { title: "Human motion prediction", body: "How do social context and interaction change possible futures for pedestrians and other vulnerable road users?", href: "/projects/safecrossai" },
  { title: "Perception & state estimation", body: "How can a system notice that its own estimate is becoming unreliable, and expose that uncertainty to the next decision?", href: "/projects/aegis-vio" },
  { title: "Navigation under uncertainty", body: "How should an autonomous system balance progress, safety, and the ability to retreat or recover?", href: "/projects/dynnav" },
];
export default function ResearchPage() {
  return <main className="folio"><SiteNav />
    <div className="folio-page">
      <header className="folio-page-hero"><div><p className="folio-kicker">Research direction · questions, not slogans</p><h1>Autonomy with<br /><em>room to question.</em></h1><p>My interests sit where perception, prediction and action meet. A reliable autonomous system needs to know what it sees, what it may have missed, and how much to trust a forecast before it acts.</p></div><aside className="folio-page-aside"><strong>Connected areas</strong>Robotics · artificial intelligence · computer vision · human-motion prediction · uncertainty-aware navigation · autonomous systems</aside></header>
      <figure className="folio-research-figure"><div><Image src={base + "/project-media/uncertainty-nav-pipeline.svg"} alt="Conceptual system diagram showing sensing, state estimation, uncertainty and navigation decisions" width={1000} height={520} /></div><figcaption><small>Conceptual research diagram · not a measured system result</small><h2>What happens between a signal and a decision?</h2><p>Sensor quality, model uncertainty and possible future motion can shape a plan. The diagram is an explanatory map of research themes; it does not represent a validated integrated system.</p></figcaption></figure>
      <section aria-labelledby="research-questions"><p className="folio-kicker">Three linked lines of inquiry</p><div className="folio-question-list" id="research-questions">{questions.map((q, i) => <article className="folio-question" key={q.title}><small>0{i + 1} / RESEARCH QUESTION</small><h3><Link href={q.href}>{q.title} ↗</Link></h3><p>{q.body}</p></article>)}</div></section>
      <nav className="folio-page-links" aria-label="Research resources"><Link href="/research-agenda">Research agenda ↗</Link><Link href="/experiments">Experiment records ↗</Link><Link href="/publications">Research outputs ↗</Link><Link href="/research-map">Research map ↗</Link></nav>
    </div><Footer /></main>;
}
