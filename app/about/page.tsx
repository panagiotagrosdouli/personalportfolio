import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { SiteNav } from "@/components/portfolio/SiteNav";
import { Footer } from "@/components/portfolio/Footer";
import { Leadership } from "@/components/portfolio/Leadership";

export const metadata: Metadata = { title: "About", description: "Academic background, creative practice and research motivation of Panagiota Grosdouli." };
const base = process.env.GITHUB_ACTIONS === "true" ? "/personalportfolio" : "";
const interests = ["Writing fiction and stories", "Songwriting and radio", "Photography and film", "Running and aviation"];
export default function AboutPage() {
  return <main className="folio"><SiteNav />
    <div className="folio-page">
      <header className="folio-page-hero"><div><p className="folio-kicker">A little about the person</p><h1>Engineer by training.<br /><em>Curious by nature.</em></h1><p>I’m Panagiota Grosdouli, an Electrical and Computer Engineer interested in how intelligent systems perceive, anticipate and move through a changing world.</p></div><aside className="folio-page-aside"><strong>Grounded in</strong>Integrated MEng · Democritus University of Thrace<br />Diploma thesis on vulnerable road-user trajectory prediction</aside></header>
      <section className="folio-about-layout" style={{ paddingTop: 34 }}><figure className="folio-about-photo"><Image src={base + "/profile.png"} alt="Portrait of Panagiota Grosdouli" width={1448} height={1086} sizes="(max-width:680px) 90vw, 35vw" /><figcaption className="folio-project-caption"><small>Panagiota Grosdouli · Electrical &amp; Computer Engineering</small></figcaption></figure><div className="folio-about-copy">
        <section className="folio-about-block"><h2>Learning to ask better questions.</h2><p>My integrated MEng at Democritus University of Thrace brought together engineering, computing and applied research. In my diploma thesis I studied trajectory prediction for pedestrians and other vulnerable road users at smart intersections. I’m interested in making those forecasts useful to an autonomous system while being honest about their uncertainty.</p><p>During an internship at OZZIE Robotics, I curated and annotated a task-specific dataset, trained and evaluated a YOLO-based semantic-segmentation model, and contributed to scene understanding for an autonomous delivery robot.</p><div className="folio-about-links"><Link href="/cv">Education &amp; experience ↗</Link><Link href="/projects/safecrossai">Read the thesis case study ↗</Link></div></section>
        <section className="folio-about-block"><h3>Creative practice</h3><p>Fiction, songwriting, broadcasting, photography and film leave room for observation and for stories that do not resolve into a single metric. Running and aviation keep me attentive to movement, place and perspective.</p><div className="folio-about-links"><Link href="/writing">Writing &amp; notes ↗</Link><a href="https://panagiotagrosdouli.github.io/radio/" target="_blank" rel="noreferrer">Radio ↗</a></div></section>
      </div></section>
    </div><Leadership /><Footer /></main>;
}
