import Image from "next/image";
import Link from "next/link";
import { researchAxes } from "@/data/selectedResearch";
import { publicResearch, publicResearchMap } from "@/data/publicResearch";

const base = process.env.GITHUB_ACTIONS === "true" ? "/personalportfolio" : "";

export function SelectedResearch() {
  return <section className="clean-section" aria-labelledby="selected-research">
    <div className="clean-section-title"><h2 id="selected-research">Selected research</h2></div>
    <p className="research-intro">Two presentations document my current research experience: a completed diploma thesis and an active robotics research framework.</p>
    <div className="research-card-grid">{publicResearch.map((study) => <article className="research-card" key={study.slug}>
      <figure><Image src={base + study.image} alt={study.alt} width={640} height={360} sizes="(max-width:760px) 90vw, 340px" /><figcaption>{study.evidence}</figcaption></figure>
      <div className="research-card-body"><p className="clean-label">{study.label}</p><h3>{study.shortTitle}</h3><p>{study.summary}</p><Link className="clean-link" href={study.href}>Methods &amp; evidence ↗</Link></div>
    </article>)}</div>
  </section>;
}

export function ResearchVision() {
  return <section className="clean-section" aria-labelledby="research-vision">
    <div className="clean-section-title"><h2 id="research-vision">Research questions</h2></div>
    <p className="research-intro">I am interested in how prediction, perception and planning can help autonomous systems act with a better understanding of uncertainty and recovery.</p>
    <div className="research-axis-grid">{researchAxes.map((axis, index) => <article key={axis.title}><p className="clean-label">0{index + 1} / Research direction</p><h3>{axis.title}</h3><p>{axis.question}</p><p className="research-methods">{axis.methods}</p>{axis.slugs.map((slug) => <Link key={slug} className="clean-link" href={"/projects/" + slug}>{publicResearchMap[slug].shortTitle} ↗</Link>)}</article>)}</div>
  </section>;
}
