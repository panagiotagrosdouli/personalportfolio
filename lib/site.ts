export const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://panagiota-research-portfolio-1bxo92ih8.vercel.app").replace(/\/$/, "");

export function canonicalUrl(path: string) {
  return siteUrl + (path.startsWith("/") ? path : `/${path}`);
}
