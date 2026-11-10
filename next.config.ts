import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async redirects() {
    // Pages that no longer exist go to the signed-in home, which routes by role.
    const removed = [
      "/catches",
      "/observations",
      "/rewards",
      "/concept-sandbox",
      "/species-demo",
      "/image-analysis-demo",
      "/demo",
      "/review/response-sandbox",
    ].map((source) => ({
      source,
      destination: "/dashboard",
      permanent: false,
    }));
    // The reviewer pages became HQ.
    const hq = [
      "/review",
      "/review/hotspots",
      "/reviewer",
      "/reviewer/hotspots",
    ].map((source) => ({ source, destination: "/hq", permanent: false }));
    return [...removed, ...hq];
  },
  experimental: {
    agentUpgrade: "security",
  },
};

export default nextConfig;
