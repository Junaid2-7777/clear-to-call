import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // pdf parsing libraries are loaded on the server only
  serverExternalPackages: ["mongoose", "unpdf", "mammoth"],
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
