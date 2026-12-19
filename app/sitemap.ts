import type { MetadataRoute } from "next";

const SITE = "https://clear2call.junaidahamed.cv";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: SITE, changeFrequency: "weekly", priority: 1 },
    { url: `${SITE}/app`, changeFrequency: "weekly", priority: 0.8 },
    { url: `${SITE}/guide`, changeFrequency: "monthly", priority: 0.6 },
  ];
}
