import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // pdf parsing libraries are loaded on the server only
  serverExternalPackages: ["mongoose", "unpdf", "mammoth"],
  // Workspaces moved under /app; keep older links (and saved bookmarks) working.
  async redirects() {
    return [{ source: "/roles/:id", destination: "/app/roles/:id", permanent: true }];
  },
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
