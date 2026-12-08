import type { NextConfig } from "next";

const isGithubPages = process.env.GITHUB_ACTIONS === "true";

const nextConfig: NextConfig = {
  output: "export",
  // Inline the public deployment prefix in client bundles as well as server output.
  env: { NEXT_PUBLIC_PORTFOLIO_BASE_PATH: isGithubPages ? "/personalportfolio" : "" },
  trailingSlash: true,
  images: {
    unoptimized: true,
  },
  ...(isGithubPages
    ? {
        basePath: "/personalportfolio",
        assetPrefix: "/personalportfolio/",
      }
    : {}),
};

export default nextConfig;
