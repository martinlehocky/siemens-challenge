import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async rewrites() {
    return [
      {
        source: "/api/question",
        destination: "http://localhost:3020/question",
      },
    ];
  },
};

export default nextConfig;
