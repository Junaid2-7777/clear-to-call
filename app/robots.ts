import type { MetadataRoute } from "next";

const SITE = "https://clear2call.junaidahamed.cv";

/** Public pages are indexable; each visitor's job workspace and the API are not. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/api/", "/app/roles/"] },
    sitemap: `${SITE}/sitemap.xml`,
  };
}
