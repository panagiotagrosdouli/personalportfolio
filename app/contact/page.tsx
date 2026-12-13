import { publicProfile, emailHref } from "@/data/publicProfile";
import type { Metadata } from "next";
import Link from "next/link";
import { canonical } from "@/lib/siteMetadata";
import { SiteNav } from "@/components/portfolio/SiteNav";
import { Footer } from "@/components/portfolio/Footer";
export const metadata: Metadata = { alternates:{canonical:canonical("contact")}, title:"Contact", description:"Contact Panagiota Grosdouli about robotics research, AI engineering and collaboration." };
const channels = [
  {title:"Email",label:publicProfile.contact.email,href:emailHref},
  {title:"LinkedIn",label:"Professional profile",href:publicProfile.contact.linkedin},
  {title:"GitHub",label:"Open-source work",href:publicProfile.contact.github},
];
export default function ContactPage(){
 return <main className="folio clean-portfolio clean-document pg-inner pg-contact"><SiteNav/>
 <div id="main-content" tabIndex={-1} className="clean-wrap pg-contact-sheet">
  
  <p className="clean-label pg-edition">GET IN TOUCH</p><h1 className="clean-page-title">Contact</h1><p className="pg-editorial-deck">An open conversation about intelligent systems.</p>
  <p className="mt-6 max-w-xl text-base leading-8 text-[var(--clean-muted)]">I welcome conversations about robotics, computer vision, machine learning and research collaboration. If our interests intersect, I would be glad to hear from you.</p>
  <div className="mt-12 divide-y divide-[var(--world-border)] border-y border-[var(--world-border)]">
   {channels.map(ch=><a href={ch.href} key={ch.title} target={ch.title==="Email"?undefined:"_blank"} rel={ch.title==="Email"?undefined:"noopener noreferrer"} className="pg-contact-channel"><h2 className="font-serif text-2xl font-semibold">{ch.title}</h2><div><p className="text-sm font-semibold text-[var(--teal)]">{ch.label} ↗</p></div></a>)}
  </div>
  <div className="pg-contact-next"><p className="clean-label">BEFORE WE CONNECT</p><p>Review my engineering background and completed research.</p><div className="clean-actions"><Link prefetch={false} href="/cv" className="clean-primary">View CV ↗</Link><Link prefetch={false} href="/projects/diploma-thesis" className="clean-link">Diploma thesis ↗</Link></div></div>
 </div><Footer journey="contact"/></main>;
}
