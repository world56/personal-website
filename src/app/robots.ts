import { getSiteHost, getSiteOrigin } from "@/lib/origin";

import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const origin = getSiteOrigin();
  return {
    rules: {
      userAgent: "*",
      allow: ["/", "/favicon.ico"],
      disallow: ["/console/", "/signin/", "/api/"],
    },
    sitemap: `${origin}/sitemap.xml`,
    host: getSiteHost(),
  };
}
