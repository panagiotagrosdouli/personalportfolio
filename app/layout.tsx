import type { Metadata } from "next";
import "./globals.css";
import { canonicalUrl, siteUrl } from "@/lib/site";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl + "/"),
  alternates: { canonical: canonicalUrl("/") },
  title: { default: "Panagiota Grosdouli | Electrical & Computer Engineer", template: "%s | Panagiota Grosdouli" },
  description: "Panagiota Grosdouli is an Electrical and Computer Engineer interested in artificial intelligence, machine learning, computer vision, robotics and autonomous systems.",
  icons: { icon: (process.env.GITHUB_ACTIONS === "true" ? "/personalportfolio" : "") + "/pg-mark.svg" },
  applicationName: "Panagiota Grosdouli | Electrical & Computer Engineer",
  authors: [{ name: "Panagiota Grosdouli" }],
  creator: "Panagiota Grosdouli",
  keywords: ["Panagiota Grosdouli", "Electrical and Computer Engineer", "artificial intelligence", "machine learning", "computer vision", "robotics", "autonomous systems", "trajectory prediction", "recoverability-aware navigation"],
  openGraph: { title: "Panagiota Grosdouli | Electrical & Computer Engineer", description: "Academic and engineering portfolio in AI, machine learning, computer vision, robotics and autonomous systems.", siteName: "Panagiota Grosdouli", images: [{ url: siteUrl + "/opengraph-image", width: 1200, height: 630, alt: "Panagiota Grosdouli | Electrical & Computer Engineer" }], type: "website" },
  twitter: { card: "summary_large_image", title: "Panagiota Grosdouli | Electrical & Computer Engineer", description: "AI, machine learning, computer vision, robotics and autonomous systems.", images: [siteUrl + "/opengraph-image"] },
  robots: { index: true, follow: true },
};

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "Person",
  name: "Panagiota Grosdouli",
  email: "mailto:p.g2a15@gmail.com",
  url: siteUrl,
  sameAs: ["https://github.com/panagiotagrosdouli"],
  jobTitle: "Electrical and Computer Engineer",
  knowsAbout: ["Artificial intelligence", "Machine learning", "Computer vision", "Robotics", "Autonomous systems", "Human motion forecasting", "Risk-aware navigation"],
  alumniOf: { "@type": "CollegeOrUniversity", name: "Democritus University of Thrace" },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className="h-full scroll-smooth antialiased" suppressHydrationWarning>
      <body className="min-h-full flex flex-col">
        <script dangerouslySetInnerHTML={{ __html: `(function(){try{var t=localStorage.getItem("portfolio-theme");document.documentElement.dataset.theme=t==="dark"||t==="light"?t:(matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light");}catch(e){document.documentElement.dataset.theme="light";}})();` }} />
        <script type="application/ld+json" suppressHydrationWarning dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
        {children}
      </body>
    </html>
  );
}
