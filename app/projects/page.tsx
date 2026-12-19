import type { Metadata } from "next";
import { canonical } from "@/lib/siteMetadata";
import { SiteNav } from "@/components/portfolio/SiteNav";
import { Footer } from "@/components/portfolio/Footer";


export const metadata: Metadata = { alternates:{canonical:canonical("projects")}, title: "Projects", description: "Future engineering projects." };

export default function ProjectsPage() {
  return (
    <main className="folio clean-portfolio pg-inner">
      <SiteNav />
      <div id="main-content" tabIndex={-1} className="clean-wrap clean-projects-body">
        <header className="clean-projects-head">
          
          <h1 className="clean-page-title">Projects</h1></header><section className="clean-section"><p className="pg-reading-copy">Coming soon.</p></section>
      </div>
      <Footer compact />
    </main>
  );
}
