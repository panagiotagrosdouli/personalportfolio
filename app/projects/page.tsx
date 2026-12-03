import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { SiteNav } from "@/components/portfolio/SiteNav";
import { Footer } from "@/components/portfolio/Footer";
import { projects } from "@/data/projects";
export const metadata: Metadata = { title: "Research & Engineering Projects", description: "Project evidence and case studies in human-motion prediction, computer vision, robotics, AI and autonomous navigation." };
const base = process.env.GITHUB_ACTIONS === "true" ? "/personalportfolio" : "";
const studies = [
  { title: "SafeCrossAI", eyebrow: "Completed diploma thesis · 2026", text: "Trajectory prediction of vulnerable road users at smart intersections, evaluated across deterministic and probabilistic model families.", src: "/datasets/imptc/sample_01_overview.jpg", alt: "Example frame from the smart-intersection dataset used in the thesis", label: "Dataset example · not a performance result", href: "/projects/safecrossai", style: "thesis" },
  { title: "DynNav", eyebrow: "Independent research · public repository", text: "Planning that asks whether a robot can still retreat, recover or replan when the environment changes.", src: "/project-media/dynnav-routes.png", alt: "Actual grid-world software simulation comparing DynNav routes", label: "Simulation output · no physical-robot claim", href: "/projects/dynnav", style: "measured" },
  { title: "Predictive ROS 2 delivery robot", eyebrow: "Gazebo + Nav2 · one CI run verified", text: "Pedestrian tracking and motion prediction linked to a predictive costmap and an independent velocity supervisor.", src: "/project-media/concept-predictive-delivery.svg", alt: "Original concept art of a delivery robot sharing a crossing with pedestrians", label: "Conceptual illustration · one simulator run · ground-truth detection", href: "/projects/predictive-ros2-delivery-robot", style: "concept" },
  { title: "AEGIS-VIO", eyebrow: "Research prototype · synthetic validation", text: "Estimator health diagnostics for visual–inertial odometry and a protective navigation policy scaffold.", src: "/project-media/concept-aegis-vio.svg", alt: "Conceptual visualisation of estimator reliability in a VIO system", label: "Conceptual diagram · no public-dataset or hardware validation", href: "/projects/aegis-vio", style: "concept" },
];
const featured = new Set(["safecrossai", "dynnav", "aegis-vio", "urban-segmentation-delivery-robot"]);
const further = projects.filter(project => !featured.has(project.slug));
export default function ProjectsPage() {
  return <main className="folio"><SiteNav /><div className="folio-page">
    <header className="folio-page-hero"><div><p className="folio-kicker">Research · systems · software</p><h1>Selected work.</h1><p>Each project connects a question with the work done so far. The visual notes distinguish dataset examples, software simulations, conceptual diagrams and the limits of each claim.</p></div><aside className="folio-page-aside"><strong>A note on evidence</strong>Research prototypes, completed studies and validated system runs are identified separately. A figure caption tells you what an image can—and cannot—show.</aside></header>
    <section className="folio-project-grid" aria-label="Selected projects" style={{ paddingTop: 34 }}>
      {studies.map((study, index) => <Link className={`folio-project folio-project-${index + 1}`} href={study.href} key={study.title}><div className={`folio-project-image folio-image-${study.style}`}><Image src={base + study.src} alt={study.alt} fill sizes="(max-width:680px) 100vw, 45vw" className="folio-project-img" /></div><div className="folio-project-caption"><div className="folio-project-meta"><span>{study.eyebrow}</span><span aria-hidden="true">↗</span></div><h3>{study.title}</h3><p>{study.text}</p><small>{study.label}</small></div></Link>)}
    </section>
    <section className="folio-eylo"><div><span className="folio-kicker">Founder initiative · AI &amp; research</span><h2>EYLO AI</h2><p>An AI-powered research and innovation platform connecting people with trusted research, collaborators and funding opportunities.</p><Link className="folio-text-link" href="/projects/eylo-ai">Read the initiative overview <span>↗</span></Link></div><div className="folio-eylo-art"><span>IDEA</span><i>→</i><span>PEOPLE</span><i>→</i><span>EVIDENCE</span><small>Research infrastructure · conceptual framing</small></div></section>
    <section className="folio-further"><p className="folio-kicker">Other academic &amp; engineering work</p><h2>Additional investigations.</h2><div className="folio-project-list">{further.map((project, i) => <Link href={`/projects/${project.slug}`} key={project.slug}><span className="folio-project-list-index">{String(i + 1).padStart(2, "0")}</span><span><b>{project.shortTitle}</b><small>{project.domain}</small></span><span className="folio-project-status">{project.status}</span><span className="folio-project-arrow">↗</span></Link>)}</div><nav className="folio-page-links"><Link href="/open-source">Open-source repositories ↗</Link><Link href="/system-architecture">Systems architecture ↗</Link></nav></section>
  </div><Footer /></main>;
}
