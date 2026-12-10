import { publicProfile, professionalTitle } from "@/data/publicProfile";
import type { Metadata } from "next";
import "./globals.css";


const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://panagiotagrosdouli.github.io/personalportfolio").replace(/\/$/,"");

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl + "/"),
  title: { default: professionalTitle, template: `%s | ${publicProfile.name}` },
  description: "Electrical and Computer Engineer. Diploma thesis on human-motion forecasting, robotics and computer vision industry experience.",
  icons: { icon: (process.env.GITHUB_ACTIONS === "true" ? "/personalportfolio" : "") + "/pg-mark.svg" },
  applicationName: professionalTitle,
  authors: [{ name: publicProfile.name }],
  creator: publicProfile.name,
  keywords: ["Panagiota Grosdouli", "robotics", "SLAM", "visual-inertial odometry", "sensor fusion", "risk-aware robotics", "UAV autonomy", "computer vision", "AI for robotics", "autonomous systems"],
  openGraph: { title: professionalTitle, description: "Portfolio in machine learning, computer vision, robotic perception, trajectory prediction and autonomous systems.", siteName: publicProfile.name, images: [{ url: siteUrl + "/media/portfolio-social.png", width: 1200, height: 630, alt: professionalTitle }], type: "website" },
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
  knowsAbout: ["Robotics", "SLAM", "Visual-Inertial Odometry", "Sensor Fusion", "Risk-Aware Navigation", "Computer Vision", "AI for Robotics"],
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
