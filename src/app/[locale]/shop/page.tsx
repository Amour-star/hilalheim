import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { ProductListing } from "@/components/shop/product-listing";
import { getProductCards } from "@/lib/data/products";
import { getPublicSettings } from "@/lib/data/settings";
import { pageAlternates } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Shop");
  return { title: t("title"), description: t("description"), alternates: await pageAlternates("/shop") };
}

export default async function ShopPage({ searchParams }: PageProps<"/[locale]/shop">) {
  const t = await getTranslations("Shop");
  const [products, settings] = await Promise.all([getProductCards(), getPublicSettings()]);

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 md:px-6 md:py-16">
      <header className="mb-10 max-w-2xl">
        <h1 className="text-4xl md:text-5xl">{t("title")}</h1>
        <p className="mt-3 text-night/75">{t("description")}</p>
      </header>
      <ProductListing
        products={products}
        vatMode={settings.vat_mode}
        vatRate={settings.vat_rate}
        searchParams={searchParams}
      />
    </div>
  );
}
