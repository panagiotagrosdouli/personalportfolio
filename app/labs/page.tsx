import type {Metadata} from "next";
import Link from "next/link";
import {SiteNav} from "@/components/portfolio/SiteNav";
import {Footer} from "@/components/portfolio/Footer";
import {LabMount} from "@/components/labs/LabMount";
export const metadata:Metadata={title:"Beyond Perception | Interactive laboratories",description:"Reproducible robotics and perception demonstrations."};
export default function Labs(){return <main className="folio clean-portfolio"><SiteNav/><div className="clean-wrap pg-lab-page"><header className="pg-lab-header"><p className="clean-label">BEYOND PERCEPTION / RESEARCH SANDBOX</p><h1>Explore how machines <em>perceive.</em></h1><p>Interactive experiments in motion forecasting, autonomous navigation, state estimation and learned visual perception. Synthetic demonstrations and third-party models are identified explicitly.</p><div className="clean-actions"><a className="clean-primary" href="#scientific-labs">Start experimenting ↓</a><Link className="clean-link" href="/research">Research overview ↗</Link></div></header><nav className="pg-lab-jump" aria-label="Experiments"><a href="#scientific-labs">01 / Motion & navigation</a><a href="#slam-research">02 / State estimation</a><a href="#neural-vision">03 / Learned perception</a></nav><LabMount kind="sandbox"/><LabMount kind="slam"/><LabMount kind="vision"/></div><Footer/></main>}
