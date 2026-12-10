import { portfolioSiteUrl as siteUrl } from "@/lib/siteMetadata";
import type { MetadataRoute } from "next";

export const dynamic = "force-static";


export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/" },
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
