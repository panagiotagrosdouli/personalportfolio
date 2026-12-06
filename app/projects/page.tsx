import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { SiteNav } from "@/components/portfolio/SiteNav";
import { Footer } from "@/components/portfolio/Footer";
import { projects } from "@/data/projects";
export const metadata: Metadata = { title: "Research & Engineering Projects", description: "Academic and personal projects in trajectory prediction, computer vision, robotics and AI." };
const base = process.env.GITHUB_ACTIONS === "true" ? "/personalportfolio" : "";
const studies = [
  { title: "Trajectory Prediction of Vulnerable Road Users at Smart Intersections for Road Safety and Autonomous Driving Applications", eyebrow: "Diploma thesis · 2026", text: "Comparison of deterministic and probabilistic trajectory prediction models for vulnerable road users.", src: "/datasets/imptc/sample_01_overview.jpg", alt: "Example frame from the smart-intersection dataset used in the thesis", label: "Dataset sample", href: "/projects/safecrossai", style: "thesis" },
  { title: "DynNav", eyebrow: "Independent project · open source", text: "Path planning and replanning with risk and recoverability considerations.", src: "/project-media/dynnav-routes.png", alt: "Actual grid-world software simulation comparing DynNav routes", label: "Grid-world simulation", href: "/projects/dynnav", style: "measured" },
  { title: "Predictive ROS 2 delivery robot", eyebrow: "ROS 2 · Gazebo · Nav2", text: "Pedestrian tracking and motion prediction linked to a predictive costmap and an independent velocity supervisor.", src: "/project-media/concept-predictive-delivery.svg", alt: "Original concept art of a delivery robot sharing a crossing with pedestrians", label: "Concept illustration · simulation-based development", href: "/projects/predictive-ros2-delivery-robot", style: "concept" },
  { title: "AEGIS-VIO", eyebrow: "Research prototype · synthetic tests", text: "Visual–inertial odometry diagnostics and a prototype navigation policy.", src: "/project-media/concept-aegis-vio.svg", alt: "Conceptual visualisation of estimator reliability in a VIO system", label: "Concept diagram · no hardware or public-dataset validation", href: "/projects/aegis-vio", style: "concept" },
];
const featured = new Set(["safecrossai", "dynnav", "aegis-vio", "urban-segmentation-delivery-robot"]);
const further = projects.filter(project => !featured.has(project.slug));
export default function ProjectsPage() {
  return <main className="folio"><SiteNav /><div className="folio-page">
    <header className="folio-page-hero"><div><p className="folio-kicker">Academic &amp; personal work</p><h1>Projects</h1><p>Academic and personal projects in trajectory prediction, robotics, computer vision and artificial intelligence.</p></div><aside className="folio-page-aside"><strong>Project overview</strong>Diploma thesis, software projects and research prototypes. Figures are labelled according to their source.</aside></header>
    <section className="folio-project-grid" aria-label="Selected projects" style={{ paddingTop: 34 }}>
      {studies.map((study, index) => <Link className={`folio-project folio-project-${index + 1}`} href={study.href} key={study.title}><div className={`folio-project-image folio-image-${study.style}`}><Image src={base + study.src} alt={study.alt} fill sizes="(max-width:680px) 100vw, 45vw" className="folio-project-img" /></div><div className="folio-project-caption"><div className="folio-project-meta"><span>{study.eyebrow}</span><span aria-hidden="true">↗</span></div><h3>{study.title}</h3><p>{study.text}</p><small>{study.label}</small></div></Link>)}
    </section>
    <section className="folio-eylo"><div><span className="folio-kicker">AI &amp; research platform</span><h2>EYLO AI</h2><p>A platform concept for research discovery, collaboration and funding opportunities.</p><Link className="folio-text-link" href="/projects/eylo-ai">Project overview <span>↗</span></Link></div><div className="folio-eylo-art"><span>IDEA</span><i>→</i><span>PEOPLE</span><i>→</i><span>EVIDENCE</span><small>Platform concept</small></div></section>
    <section className="folio-further"><p className="folio-kicker">Other projects</p><h2>Additional projects</h2><div className="folio-project-list">{further.map((project, i) => <Link href={`/projects/${project.slug}`} key={project.slug}><span className="folio-project-list-index">{String(i + 1).padStart(2, "0")}</span><span><b>{project.shortTitle}</b><small>{project.domain}</small></span><span className="folio-project-status">{project.status}</span><span className="folio-project-arrow">↗</span></Link>)}</div><nav className="folio-page-links"><Link href="/open-source">Open-source repositories ↗</Link><Link href="/system-architecture">System architecture ↗</Link></nav></section>
  </div><Footer /></main>;
}
