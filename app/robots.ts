import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const baseUrl =
    process.env.NEXT_PUBLIC_SITE_URL || "https://mahidentalcare.in";

  return {
    rules: {
      userAgent: "*",
      allow: ["/", "/treatments", "/about"],
      disallow: ["/api/", "/admin", "/staff", "/reset-password"],
    },
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
