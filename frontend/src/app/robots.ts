import type { MetadataRoute } from "next";

/** Marketing pages may be crawled; searches, reports, verification pages and the API may not. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/search/", "/reports/", "/verify/", "/api/"],
    },
  };
}
