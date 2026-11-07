import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async redirects() {
    return [
      "/rewards",
      "/concept-sandbox",
      "/species-demo",
      "/image-analysis-demo",
      "/review/response-sandbox",
    ].map((source) => ({
      source,
      destination: "/dashboard",
      permanent: false,
    }));
  },
  experimental: {
    agentUpgrade: "security",
  },
};

export default nextConfig;
