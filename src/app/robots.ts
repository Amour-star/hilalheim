import type { MetadataRoute } from "next";
import { publicEnv } from "@/lib/env";

export default function robots(): MetadataRoute.Robots {
  const site = publicEnv().NEXT_PUBLIC_SITE_URL.replace(/\/$/, "");
  const isProduction = process.env.VERCEL_ENV ? process.env.VERCEL_ENV === "production" : true;
  return {
    // Preview deployments must never be indexed.
    rules: isProduction
      ? {
          userAgent: "*",
          allow: "/",
          disallow: ["/admin", "/api/", "/warenkorb", "/ar/warenkorb", "/checkout", "/ar/checkout"],
        }
      : { userAgent: "*", disallow: "/" },
    sitemap: `${site}/sitemap.xml`,
  };
}
