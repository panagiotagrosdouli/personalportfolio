import type { MetadataRoute } from "next";
export const dynamic = "force-static";
import { canonicalUrl } from "@/lib/site";
export default function sitemap(): MetadataRoute.Sitemap {
  return ["/", "/about/", "/creative/", "/research/", "/projects/", "/projects/safecrossai/", "/projects/dynnav/", "/cv/", "/contact/"].map(route => ({url: canonicalUrl(route)}));
}
