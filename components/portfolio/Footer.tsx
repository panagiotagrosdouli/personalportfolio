import { publicProfile } from "../../data/publicProfile";
import Link from "next/link";
import type {JourneyPage} from "@/data/portfolioJourney";
export function Footer({journey,compact=false}:{journey?:JourneyPage;compact?:boolean}={}) {
  void journey; void compact;
  return <footer className="folio-footer"><div className="folio-footer-bottom"><div className="pg-footer-identity"><span>© {new Date().getFullYear()} {publicProfile.name} · {publicProfile.role}</span></div><div className="pg-footer-links"><Link prefetch={false} href="/cv">CV</Link><Link prefetch={false} href="/contact">Contact</Link><a href={publicProfile.contact.github} target="_blank" rel="noreferrer">GitHub</a><a href={publicProfile.contact.linkedin} target="_blank" rel="noreferrer">LinkedIn</a></div></div></footer>;
}
