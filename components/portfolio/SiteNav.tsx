"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, useSyncExternalStore } from "react";

const themeEvent = "portfolio-theme-change";
function subscribeTheme(callback: () => void) {
  window.addEventListener(themeEvent, callback);
  function syncStorage(event: StorageEvent) { if (event.key === "portfolio-theme" && (event.newValue === "light" || event.newValue === "dark")) { document.documentElement.dataset.theme = event.newValue; callback(); } }
  window.addEventListener("storage", syncStorage);
  return () => { window.removeEventListener(themeEvent, callback); window.removeEventListener("storage", syncStorage); };
}
function readTheme() { return document.documentElement.dataset.theme === "dark" ? "dark" : "light"; }
function ThemeToggle() {
  const mode = useSyncExternalStore(subscribeTheme, readTheme, () => "light");
  function toggle() {
    const next = readTheme() === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    try { localStorage.setItem("portfolio-theme", next); } catch { /* Storage may be disabled. */ }
    window.dispatchEvent(new Event(themeEvent));
  }
  return <button type="button" className="theme-toggle" onClick={toggle} aria-label="Dark mode" aria-pressed={mode === "dark"} title={mode === "dark" ? "Switch to light mode" : "Switch to dark mode"}>
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42"/></svg>
    <span className="theme-toggle-track"><span/></span>
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M20.9 13.35A9 9 0 0 1 10.65 3.1a9 9 0 1 0 10.25 10.25Z"/></svg>
  </button>;
}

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
      <Link href="/" aria-label="Panagiota Grosdouli — Home" className="folio-brand"><span>PG<span className="folio-brand-dot">.</span></span><span className="folio-brand-name">PANAGIOTA GROSDOULI</span></Link>
      <div className="folio-nav-links">{links.map(link => <Link key={link.href} href={link.href} aria-current={pathname === link.href ? "page" : undefined} className={pathname === link.href ? "active" : ""}>{link.label}</Link>)}</div>
      <Link className="folio-nav-contact" href="/contact">Contact <span aria-hidden="true">↗</span></Link>
      <ThemeToggle />
      <button type="button" className="folio-nav-menu" aria-expanded={open} aria-controls="mobile-nav" onClick={() => setOpen(!open)}>{open ? "Close" : "Menu"}</button>
    </nav>
    {open ? <nav aria-label="Mobile navigation" id="mobile-nav" className="folio-mobile-nav">{links.map(link => <Link key={link.href} href={link.href} aria-current={pathname === link.href ? "page" : undefined} onClick={() => setOpen(false)}>{link.label}<span aria-hidden="true">↗</span></Link>)}<Link href="/contact" onClick={() => setOpen(false)}>Contact<span aria-hidden="true">↗</span></Link></nav> : null}
  </header>;
}
