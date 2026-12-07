import type { Metadata } from "next";
import { SiteNav } from "@/components/portfolio/SiteNav";
import { Footer } from "@/components/portfolio/Footer";
import { CreativeWork } from "@/components/portfolio/CreativeWork";
export const metadata: Metadata = { title: "Creative", description: "EYLO AI, writing, books and DJing — the creative work of Panagiota Grosdouli." };
export default function CreativePage() { return <main className="folio clean-portfolio"><SiteNav /><div className="clean-wrap clean-projects-body"><header className="clean-projects-head"><p className="clean-label">04 / CREATIVE PRACTICE · ENTREPRENEURSHIP · LITERATURE · MUSIC</p><h1 className="clean-page-title">Creative</h1></header><CreativeWork /></div><Footer /></main>; }
