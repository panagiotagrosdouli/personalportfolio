import type { MetadataRoute } from "next";
export const dynamic = "force-static";
const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://panagiotagrosdouli.github.io/personalportfolio").replace(/\/$/, "");
export default function sitemap(): MetadataRoute.Sitemap {
  return ["", "/about", "/creative", "/research", "/projects", "/projects/safecrossai", "/projects/dynnav", "/cv", "/contact"].map(route => ({url: siteUrl + route + "/"}));
}
