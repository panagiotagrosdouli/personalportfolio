"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

const links = [
  { label: "Home", href: "/" },
  { label: "Projects", href: "/projects" },
  { label: "Research", href: "/research" },
  { label: "About", href: "/about" },
  { label: "CV", href: "/cv" },
  { label: "Contact", href: "/contact" },
];

export function SiteNav({theme}:{theme?:"light"|"dark"}) {
  void theme;
  const [open,setOpen] = useState(false);
  const pathname = usePathname();
  return <header className="sticky top-0 z-50 border-b border-[#e0eaf0] bg-[#fbfcfe]/95 backdrop-blur-md">
    <nav aria-label="Main navigation" className="mx-auto flex max-w-7xl items-center justify-between gap-6 px-6 py-4 md:px-10">
      <Link href="/" aria-label="Panagiota Grosdouli — Home" className="flex items-center gap-3"><span className="font-serif text-4xl font-semibold leading-none tracking-[-.07em] text-[#132546]">PG<span className="text-[#0cb2c9]">.</span></span><span className="hidden border-l border-[#d6e2eb] pl-3 sm:block"><span className="block text-xs font-semibold text-[#294764]">Panagiota Grosdouli</span><span className="mt-1 block text-[9px] uppercase tracking-[.15em] text-[#647b90]">AI · Robotics · Research</span></span></Link>
      <div className="hidden items-center gap-6 lg:flex">
        {links.map(link=><Link key={link.href} href={link.href} aria-current={pathname===link.href?"page":undefined} className={"text-xs font-semibold transition hover:text-[#078da8] "+(pathname===link.href?"text-[#078da8]":"text-[#294764]")}>{link.label}</Link>)}
      </div>
      <button type="button" aria-expanded={open} aria-controls="mobile-nav" onClick={()=>setOpen(!open)} className="rounded-md border border-[#d6e2eb] px-4 py-2 text-sm font-semibold text-[#294764] lg:hidden">{open?"Close":"Menu"}</button>
    </nav>
    {open?<nav aria-label="Mobile navigation" id="mobile-nav" className="grid gap-1 border-t border-[#e0eaf0] bg-white px-6 py-4 lg:hidden">{links.map(link=><Link key={link.href} href={link.href} aria-current={pathname===link.href?"page":undefined} onClick={()=>setOpen(false)} className="rounded-md px-2 py-3 text-sm font-semibold text-[#294764] hover:bg-[#edf6fa]">{link.label}</Link>)}</nav>:null}
  </header>;
}
