import type { MetadataRoute } from "next";

const siteUrl = "https://england-pet-boarding-directory.vercel.app";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/for-businesses"],
        disallow: ["/admin", "/dashboard", "/auth", "/search"]
      }
    ],
    sitemap: `${siteUrl}/sitemap.xml`,
    host: siteUrl
  };
}