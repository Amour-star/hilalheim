import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getLocale } from "next-intl/server";
import { ProductListing } from "@/components/shop/product-listing";
import { getActiveCategories } from "@/lib/data/categories";
import { getProductCards } from "@/lib/data/products";
import { getPublicSettings } from "@/lib/data/settings";
import { tr } from "@/lib/i18n-text";
import { pageAlternates } from "@/lib/seo";

export async function generateStaticParams() {
  const categories = await getActiveCategories();
  return categories.map((c) => ({ slug: c.slug }));
}

async function findCategory(slug: string) {
  const categories = await getActiveCategories();
  return categories.find((c) => c.slug === slug);
}

export async function generateMetadata({ params }: PageProps<"/[locale]/kategorie/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const [category, locale] = await Promise.all([findCategory(slug), getLocale()]);
  if (!category) return {};
  return {
    title: tr(category.name, locale),
    description: tr(category.description, locale) || undefined,
    alternates: await pageAlternates(`/kategorie/${slug}`),
  };
}

export default async function CategoryPage({ params, searchParams }: PageProps<"/[locale]/kategorie/[slug]">) {
  const { slug } = await params;
  const [category, locale, products, settings] = await Promise.all([
    findCategory(slug),
    getLocale(),
    getProductCards(),
    getPublicSettings(),
  ]);
  if (!category) notFound();

  const description = tr(category.description, locale);

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 md:px-6 md:py-16">
      <header className="mb-10 max-w-2xl">
        <h1 className="text-4xl md:text-5xl">{tr(category.name, locale)}</h1>
        {description && <p className="mt-3 text-night/75">{description}</p>}
      </header>
      <ProductListing
        products={products.filter((p) => p.categorySlug === category.slug)}
        vatMode={settings.vat_mode}
        vatRate={settings.vat_rate}
        searchParams={searchParams}
      />
    </div>
  );
}
