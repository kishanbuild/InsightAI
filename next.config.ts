import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
   images: {
    domains: ['upload.wikimedia.org'],
  },
  webpack: (config) => {
    config.module.rules.push({
      test: /pdf\.worker\.min\.js$/,
      type: "asset/resource",
    });
    return config;
  },
};

export default nextConfig;
