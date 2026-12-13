import type { Metadata } from "next";
import { canonical } from "@/lib/siteMetadata";
import { SiteNav } from "@/components/portfolio/SiteNav";
import { Footer } from "@/components/portfolio/Footer";
import { CreativeWork } from "@/components/portfolio/CreativeWork";
export const metadata: Metadata = { alternates:{canonical:canonical("creative")}, title: "Creative", description: "EYLO AI, writing, books and DJing — the creative work of Panagiota Grosdouli." };
export default function CreativePage() { return <main className="folio clean-portfolio pg-inner pg-creative"><SiteNav /><div id="main-content" tabIndex={-1} className="clean-wrap clean-projects-body"><header className="clean-projects-head"><p className="clean-label">PERSONAL INTERESTS</p><h1 className="clean-page-title">Creative</h1><p className="pg-editorial-deck">Curiosity beyond engineering.</p><p>Engineering is one part of my life. I also express my curiosity through EYLO AI, writing, books and music. These personal initiatives are a different kind of exploration, distinct from my academic research and professional experience.</p></header><CreativeWork /></div><Footer journey="creative" /></main>; }
