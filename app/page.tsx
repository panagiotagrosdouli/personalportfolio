import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { SiteNav } from "@/components/portfolio/SiteNav";
import { Footer } from "@/components/portfolio/Footer";

export const metadata: Metadata = {
  title: "Panagiota Grosdouli — Robotics, AI & Research",
  description: "Electrical and Computer Engineer working on human-motion prediction, robotic perception and uncertainty-aware autonomy.",
};

const assetBase = process.env.GITHUB_ACTIONS === "true" ? "/personalportfolio" : "";
const projects = [
  { title: "SafeCrossAI", eyebrow: "Completed diploma thesis · 2026", description: "Human-motion forecasting for vulnerable road users at smart intersections.", href: "/projects/safecrossai", image: "/datasets/imptc/sample_01_overview.jpg", alt: "Example frame from the smart-intersection dataset used in the diploma thesis", note: "Dataset example · visual context, not a performance result", kind: "thesis" },
  { title: "DynNav", eyebrow: "Independent robotics research · 2025–", description: "Planning that considers risk, route change and the ability to recover.", href: "/projects/dynnav", image: "/project-media/dynnav-routes.png", alt: "Grid-world route comparison from a DynNav software simulation", note: "Software simulation output · no physical robot claim", kind: "measured" },
  { title: "Predictive ROS 2 delivery robot", eyebrow: "Gazebo + Nav2 · one CI run verified", description: "Pedestrian tracking, motion prediction, a predictive costmap and a separate velocity supervisor.", href: "/projects/predictive-ros2-delivery-robot", image: "/project-media/concept-predictive-delivery.svg", alt: "Original conceptual illustration of a robot sharing a crossing with pedestrians", note: "Conceptual illustration · one simulator run · ground-truth perception", kind: "concept" },
  { title: "AEGIS-VIO", eyebrow: "Estimator-health research prototype", description: "Visual–inertial estimation with reliability diagnostics and protective navigation policies.", href: "/projects/aegis-vio", image: "/project-media/concept-aegis-vio.svg", alt: "Conceptual visualisation of estimator-health signals in visual-inertial odometry", note: "Conceptual figure · synthetic prototype, not a VIO benchmark", kind: "concept" },
];

export default function Home() {
  return (
    <main className="folio">
      <SiteNav />
      <section className="folio-hero">
        <div className="folio-hero-inner">
          <div className="folio-intro">
            <p className="folio-kicker"><span className="folio-kicker-dot" /> Engineer · researcher · founder</p>
            <h1>Building intelligence<br />that understands<br /><em>its uncertainty.</em></h1>
            <p className="folio-lead">I’m Panagiota, an electrical and computer engineer working across human-motion prediction, robotic perception and safer autonomous systems.</p>
            <p className="folio-degree">Electrical &amp; Computer Engineering <span>·</span> Integrated MEng <span>·</span> Democritus University of Thrace</p>
            <div className="folio-actions"><Link className="folio-button" href="#selected-work">Explore selected work <span aria-hidden="true">↗</span></Link><Link className="folio-text-link" href="/research">Research direction <span aria-hidden="true">↗</span></Link></div>
          </div>
          <figure className="folio-portrait">
            <div className="folio-portrait-frame"><Image src={assetBase + "/profile.png"} alt="Portrait of Panagiota Grosdouli" width={1448} height={1086} priority sizes="(max-width: 760px) 90vw, 46vw" /></div>
            <figcaption><span>THE PERSON BEHIND THE SYSTEMS</span><span>ENGINEERING · STORYTELLING</span></figcaption>
            <span className="folio-portrait-note">Ideas need<br />room to grow.</span>
          </figure>
        </div>
        <div className="folio-hero-rule"><span>01</span><span className="folio-rule-line"/><span>Selected work, research &amp; life beyond the lab</span><span>↓</span></div>
      </section>

      <section id="selected-work" className="folio-section folio-work">
        <div className="folio-section-heading"><div><p className="folio-kicker">A few questions in motion · 2024—26</p><h2>Research that leaves<br /><em>the page.</em></h2></div><Link href="/projects" className="folio-text-link">All projects <span aria-hidden="true">↗</span></Link></div>
        <div className="folio-project-grid">
          {projects.map((project, index) => <Link className={`folio-project folio-project-${index + 1}`} href={project.href} key={project.title}>
            <div className={`folio-project-image folio-image-${project.kind}`}><Image src={assetBase + project.image} alt={project.alt} fill sizes="(max-width: 760px) 100vw, (max-width: 1100px) 50vw, 44vw" className="folio-project-img" /></div>
            <div className="folio-project-caption"><div className="folio-project-meta"><span>{project.eyebrow}</span><span aria-hidden="true">↗</span></div><h3>{project.title}</h3><p>{project.description}</p><small>{project.note}</small></div>
          </Link>)}
        </div>
        <div className="folio-more-work"><p>Also exploring</p><Link href="/projects/ros2-risk-aware-navigation">ROS 2 risk-aware navigation <span>↗</span></Link><Link href="/projects/adaptive-multimodal-slam">Adaptive multi-modal SLAM <span>↗</span></Link><Link href="/projects">Urban scene understanding &amp; more <span>↗</span></Link></div>
      </section>

      <section className="folio-interlude"><div className="folio-interlude-index">02 / RESEARCH</div><div><h2>Perception <span>→</span> prediction <span>→</span><br />safer decisions.</h2><p>How can autonomous systems act well when their view of the world is incomplete? I’m interested in robotics, computer vision, human-motion prediction, uncertainty-aware navigation and autonomous systems.</p><Link href="/research" className="folio-text-link">A closer look at the questions <span aria-hidden="true">↗</span></Link></div><div className="folio-interlude-diagram"><Image src={assetBase + "/project-media/uncertainty-nav-pipeline.svg"} alt="Conceptual process diagram connecting uncertainty to navigation decisions" width={1000} height={520} /><small>Research architecture · conceptual diagram</small></div></section>

      <section className="folio-life"><div><p className="folio-kicker">03 / Outside the lab</p><h2>Curiosity takes<br />different forms.</h2></div><div className="folio-life-copy"><p>Fiction and storytelling, songwriting and radio, photography, running, aviation and film are part of how I look at people, movement and the worlds we imagine.</p><Link href="/about" className="folio-text-link">Meet the person behind the work <span aria-hidden="true">↗</span></Link></div><div className="folio-life-words" aria-label="Creative interests"><span>STORIES</span><span>SOUND</span><span>MOVEMENT</span></div></section>
      <section className="folio-contact-band"><span className="folio-kicker">04 / Conversation</span><h2>Good work starts<br />with a good question.</h2><p>Open to research collaboration, doctoral opportunities and AI or robotics engineering roles.</p><div><a href="mailto:p.g2a15@gmail.com">Email ↗</a><a href="https://github.com/panagiotagrosdouli" target="_blank" rel="noreferrer">GitHub ↗</a><a href="https://www.linkedin.com/in/panagiota-g-b468b0201/" target="_blank" rel="noreferrer">LinkedIn ↗</a><Link href="/cv">Curriculum vitae ↓</Link></div></section>
      <Footer />
    </main>
  );
}
