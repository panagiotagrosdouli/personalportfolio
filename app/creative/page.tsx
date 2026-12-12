import type { Metadata } from "next";
import { canonical } from "@/lib/siteMetadata";
import { SiteNav } from "@/components/portfolio/SiteNav";
import { Footer } from "@/components/portfolio/Footer";
import { CreativeWork } from "@/components/portfolio/CreativeWork";
export const metadata: Metadata = { alternates:{canonical:canonical("creative")}, title: "Creative", description: "EYLO AI, writing, books and DJing — the creative work of Panagiota Grosdouli." };
export default function CreativePage() { return <main className="folio clean-portfolio pg-inner pg-creative"><SiteNav /><div id="main-content" tabIndex={-1} className="clean-wrap clean-projects-body"><header className="clean-projects-head"><p className="clean-label">PERSONAL INTERESTS</p><h1 className="clean-page-title">Creative</h1><p className="pg-editorial-deck">Curiosity beyond engineering.</p><p>I also express my curiosity through EYLO AI, writing, books and music. These personal initiatives have their own place, separate from my academic research and engineering experience.</p></header><CreativeWork /></div><Footer /></main>; }
