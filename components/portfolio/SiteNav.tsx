"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

const links = [
  { label: "Projects", href: "/projects" },
  { label: "Research", href: "/research" },
  { label: "About", href: "/about" },
  { label: "CV", href: "/cv" },
];

export function SiteNav({ theme }: { theme?: "light" | "dark" }) {
  void theme;
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  return <header className="folio-nav-wrap">
    <nav aria-label="Main navigation" className="folio-nav">
      <Link href="/" aria-label="Panagiota Grosdouli — Home" className="folio-brand"><span>PG<span className="folio-brand-dot">.</span></span><span className="folio-brand-name">PANAGIOTA GROSDOULI<small>ROBOTICS · AI · RESEARCH</small></span></Link>
      <div className="folio-nav-links">{links.map(link => <Link key={link.href} href={link.href} aria-current={pathname === link.href ? "page" : undefined} className={pathname === link.href ? "active" : ""}>{link.label}</Link>)}</div>
      <Link className="folio-nav-contact" href="/contact">Let’s talk <span aria-hidden="true">↗</span></Link>
      <button type="button" className="folio-nav-menu" aria-expanded={open} aria-controls="mobile-nav" onClick={() => setOpen(!open)}>{open ? "Close" : "Menu"}</button>
    </nav>
    {open ? <nav aria-label="Mobile navigation" id="mobile-nav" className="folio-mobile-nav">{links.map(link => <Link key={link.href} href={link.href} aria-current={pathname === link.href ? "page" : undefined} onClick={() => setOpen(false)}>{link.label}<span aria-hidden="true">↗</span></Link>)}<Link href="/contact" onClick={() => setOpen(false)}>Contact<span aria-hidden="true">↗</span></Link></nav> : null}
  </header>;
}
