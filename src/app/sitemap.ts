import type { MetadataRoute } from "next";
import { cacheLife } from "next/cache";
import { defaultLocale, locales } from "@/i18n/config";
import { getActiveCategories } from "@/lib/data/categories";
import { getProductSlugs } from "@/lib/data/products";
import { absoluteUrl, languageAlternates } from "@/lib/seo";
import { legalPages } from "@/components/legal-page";

/** One entry per path and locale, each listing all language versions (hreflang). */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  "use cache";
  cacheLife("hours");

  const [categories, products] = await Promise.all([getActiveCategories(), getProductSlugs()]);

  const pages: { path: string; lastModified?: string; priority: number }[] = [
    { path: "/", priority: 1 },
    { path: "/shop", priority: 0.9 },
    ...categories.map((c) => ({ path: `/kategorie/${c.slug}`, priority: 0.8 })),
    ...products.map((p) => ({ path: `/produkt/${p.slug}`, lastModified: p.updatedAt, priority: 0.7 })),
    ...Object.values(legalPages).map(({ path }) => ({ path, priority: 0.2 })),
  ];

  return pages.flatMap(({ path, lastModified, priority }) =>
    locales.map((locale) => ({
      url: absoluteUrl(path, locale),
      lastModified,
      priority: locale === defaultLocale ? priority : priority * 0.9,
      alternates: { languages: languageAlternates(path) },
    })),
  );
}
