import type { Metadata } from "next";
import { canonical } from "@/lib/siteMetadata";
import Link from "next/link";
import { SiteNav } from "@/components/portfolio/SiteNav";
import { Footer } from "@/components/portfolio/Footer";

export const metadata: Metadata = {
  alternates: { canonical: canonical("research") },
  title: "Research",
  description: "Overview of the completed diploma thesis.",
};

export default function ResearchPage() {
  return (
    <main className="folio clean-portfolio">
      <SiteNav />
      <article id="main-content" tabIndex={-1} className="clean-wrap clean-projects-body">
        <header className="clean-projects-head">
          <h1 className="clean-page-title">Research</h1>
          <div className="clean-actions mt-5" id="directions-heading">
            <Link prefetch={false} href="/projects/diploma-thesis" className="clean-primary">View diploma thesis ↗</Link>
          </div>
        </header>
        
      </article>
      <Footer compact />
    </main>
  );
}
