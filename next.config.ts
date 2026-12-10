import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "export",
  basePath: "/smvec-ai",
  poweredByHeader: false,
  images: {
    unoptimized: true,
  },
};

export default nextConfig;