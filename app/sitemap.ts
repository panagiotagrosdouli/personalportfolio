import type { MetadataRoute } from "next";
import { selectedProjectSlugs } from "@/data/selectedResearch";
export const dynamic = "force-static";
const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://panagiotagrosdouli.github.io/personalportfolio").replace(/\/$/, "");
export default function sitemap(): MetadataRoute.Sitemap {
  return ["", "/about", "/creative", "/research", "/projects", ...selectedProjectSlugs.map(slug => "/projects/" + slug), "/cv", "/contact"].map(route => ({url: siteUrl + route + "/"}));
}
