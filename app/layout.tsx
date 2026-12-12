import { publicProfile, professionalTitle } from "@/data/publicProfile";
import type { Metadata } from "next";
import "./globals.css";
import "./portfolio-editorial.css";


import { portfolioSiteUrl as siteUrl } from "@/lib/siteMetadata";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl + "/"),
  title: { default: professionalTitle, template: `%s | ${publicProfile.name}` },
  description: "Electrical and Computer Engineer. Diploma thesis on human-motion forecasting, robotics and computer vision industry experience.",
  icons: { icon: (process.env.GITHUB_ACTIONS === "true" ? "/personalportfolio" : "") + "/pg-mark.svg" },
  applicationName: professionalTitle,
  authors: [{ name: publicProfile.name }],
  creator: publicProfile.name,
  keywords: [publicProfile.name, "electrical and computer engineering", "trajectory prediction", "vulnerable road users", "semantic segmentation", "computer vision", "robotics", "machine learning", "autonomous systems"],
  openGraph: { title: professionalTitle, description: "Portfolio in machine learning, computer vision, robotic perception, trajectory prediction and autonomous systems.", siteName: publicProfile.name, locale: "en_US", images: [{ url: siteUrl + "/media/portfolio-social.png", width: 1200, height: 630, alt: professionalTitle }], type: "website" },
  twitter: { card: "summary_large_image", title: professionalTitle, description: "Machine learning, computer vision, YOLO semantic segmentation, trajectory forecasting, robotics and autonomous systems.", images: [siteUrl + "/media/portfolio-social.png"] },
  robots: { index: true, follow: true },
};

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "Person",
  name: publicProfile.name,
  email: publicProfile.contact.email,
  url: siteUrl,
  sameAs: [publicProfile.contact.github,publicProfile.contact.linkedin],
  jobTitle: publicProfile.role,
  knowsAbout: ["Electrical and Computer Engineering", "Trajectory Prediction", "Computer Vision", "Semantic Segmentation", "Machine Learning"],
  alumniOf: { "@type": "CollegeOrUniversity", name: publicProfile.university },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className="h-full scroll-smooth antialiased" suppressHydrationWarning>
      <body className="min-h-full flex flex-col">
        <script dangerouslySetInnerHTML={{ __html: `(function(){try{var t=localStorage.getItem("portfolio-theme");document.documentElement.dataset.theme=t==="dark"||t==="light"?t:(matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light");}catch(e){document.documentElement.dataset.theme="light";}})();` }} />
        <script type="application/ld+json" suppressHydrationWarning dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
        <a className="pg-skip-link" href="#main-content">Skip to main content</a>
        <div>{children}</div>
      </body>
    </html>
  );
}
