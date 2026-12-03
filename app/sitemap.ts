import type { MetadataRoute } from "next";
import { projects } from "@/data/projects";

export const dynamic = "force-static";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "https://panagiotagrosdouli.github.io/personalportfolio";

export default function sitemap(): MetadataRoute.Sitemap {
  const staticRoutes = ["", "/about", "/research", "/projects", "/search", "/publications", "/blog", "/timeline", "/demos", "/cv", "/contact", "/research-agenda", "/research-map", "/research-log", "/experiments", "/mission-logs", "/open-source", "/reading-notes", "/system-architecture", "/writing", "/projects/diploma-thesis", "/projects/aegis-vio", "/projects/predictive-ros2-delivery-robot", "/projects/ros2-risk-aware-navigation", "/projects/eylo-ai"];
  return Array.from(new Set([
    ...staticRoutes.map((route) => `${siteUrl}${route}`),
    ...projects.map((project) => `${siteUrl}/projects/${project.slug}`),
  ])).map((url) => ({ url: url.endsWith("/") ? url : url + "/" }));
}
