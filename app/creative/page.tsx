import type { Metadata } from "next";
import { SiteNav } from "@/components/portfolio/SiteNav";
import { Footer } from "@/components/portfolio/Footer";
import { CreativeWork } from "@/components/portfolio/CreativeWork";
export const metadata: Metadata = { title: "Beyond research", description: "EYLO AI, writing, books and DJing — the creative work of Panagiota Grosdouli." };
export default function CreativePage() { return <main className="folio clean-portfolio"><SiteNav /><div className="clean-wrap clean-projects-body"><header className="clean-projects-head"><p className="clean-label">Entrepreneurship · Literature · Music</p><h1 className="clean-page-title">Beyond research</h1></header><CreativeWork full /></div><Footer /></main>; }
