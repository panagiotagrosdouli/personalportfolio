import { publicProfile } from "../../data/publicProfile";
import Link from "next/link";
import {JourneyContinuation} from "./PortfolioJourney";
import type {JourneyPage} from "@/data/portfolioJourney";
export function Footer({journey}:{journey?:JourneyPage}={}) {
  return <footer className="folio-footer">{journey?<JourneyContinuation page={journey}/>:<div className="pg-footer-invitation"><div><p className="clean-label">CONNECT / COLLABORATE</p><p className="pg-footer-title">From questions to possibilities.</p></div><Link prefetch={false} href="/contact" className="clean-primary">Get in touch ↗</Link></div>}<div className="folio-footer-bottom" ><div className="pg-footer-identity"><span>© {new Date().getFullYear()} {publicProfile.name} · {publicProfile.role}</span></div><div className="pg-footer-links"><Link prefetch={false} href="/research">Research</Link><Link prefetch={false} href="/cv">CV</Link><Link prefetch={false} href="/contact">Contact</Link><a href={publicProfile.contact.github} target="_blank" rel="noreferrer">GitHub</a><a href={publicProfile.contact.linkedin} target="_blank" rel="noreferrer">LinkedIn</a></div></div></footer>;
}
