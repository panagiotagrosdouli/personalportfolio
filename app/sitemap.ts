import { portfolioSiteUrl as siteUrl } from "@/lib/siteMetadata";
import type { MetadataRoute } from "next";
import { publicRoutes } from "@/data/publicRoutes";
export const dynamic = "force-static";
export default function sitemap(): MetadataRoute.Sitemap {
  return publicRoutes.map(route => ({url: siteUrl + route + "/"}));
}
