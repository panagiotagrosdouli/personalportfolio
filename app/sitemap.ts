import type { MetadataRoute } from "next";
import { projects } from "@/data/projects";

export const dynamic = "force-static";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "https://panagiota-research-portfolio.vercel.app";

export default function sitemap(): MetadataRoute.Sitemap {
  const staticRoutes = ["", "/about", "/research", "/projects", "/publications", "/blog", "/timeline", "/demos", "/cv", "/contact", "/research-agenda", "/research-map", "/research-log", "/experiments", "/mission-logs", "/open-source", "/phd-fit", "/reading-notes", "/system-architecture", "/writing", "/projects/diploma-thesis", "/projects/aegis-vio"];
  return Array.from(new Set([
    ...staticRoutes.map((route) => `${siteUrl}${route}`),
    ...projects.map((project) => `${siteUrl}/projects/${project.slug}`),
  ])).map((url) => ({ url }));
}
