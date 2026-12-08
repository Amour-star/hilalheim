import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { Markdown } from "@/components/markdown";
import { GpsrInfo } from "@/components/shop/gpsr-info";
import { PriceNote } from "@/components/shop/price-note";
import { ProductGallery } from "@/components/shop/product-gallery";
import { ProductPurchase } from "@/components/shop/product-purchase";
import type { Locale } from "@/i18n/config";
import { Link } from "@/i18n/navigation";
import { getProductBySlug, getProductSlugs, type ProductDetail } from "@/lib/data/products";
import { getPublicSettings, type PublicSettings } from "@/lib/data/settings";
import { getDefaultShippingRate, type ShippingRate } from "@/lib/data/shipping";
import { tr } from "@/lib/i18n-text";
import { absoluteUrl, jsonLd, pageAlternates } from "@/lib/seo";
import { publicImageUrl } from "@/lib/supabase/storage";

export async function generateStaticParams() {
  const products = await getProductSlugs();
  return products.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps<"/[locale]/produkt/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const [product, locale] = await Promise.all([getProductBySlug(slug), getLocale()]);
  if (!product) return {};

  const title = tr(product.seo_title, locale) || tr(product.title, locale);
  const description = tr(product.seo_description, locale) || tr(product.subtitle, locale) || undefined;
  const image = publicImageUrl(product.images[0]?.storage_path);

  return {
    // seo_title is used as-is; the plain title gets the shop name appended by the layout template.
    title: tr(product.seo_title, locale) ? { absolute: title } : title,
    description,
    alternates: await pageAlternates(`/produkt/${slug}`),
    openGraph: {
      type: "website",
      title,
      description,
      url: absoluteUrl(`/produkt/${slug}`, locale),
      // Without a product photo, fall back to the shop's generated share image.
      images: [
        image
          ? { url: image, alt: tr(product.images[0]?.alt, locale) || title }
          : { url: absoluteUrl("/opengraph-image", locale), width: 1200, height: 630, alt: title },
      ],
    },
  };
}

function productJsonLd(
  product: ProductDetail,
  locale: Locale,
  settings: PublicSettings,
  shipping: ShippingRate | undefined,
) {
  const url = absoluteUrl(`/produkt/${product.slug}`, locale);
  const images = product.images.map((i) => publicImageUrl(i.storage_path)).filter(Boolean);
  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: tr(product.title, locale),
    description: tr(product.seo_description, locale) || tr(product.subtitle, locale) || undefined,
    ...(images.length ? { image: images } : {}),
    sku: product.variants[0]?.sku,
    url,
    brand: { "@type": "Brand", name: settings.shop_name },
    offers: product.variants.map((v) => ({
      "@type": "Offer",
      sku: v.sku,
      name: tr(v.name, locale),
      url,
      price: (v.price_cents / 100).toFixed(2),
      priceCurrency: v.currency,
      itemCondition: "https://schema.org/NewCondition",
      availability: v.stock !== null && v.stock <= 0 ? "https://schema.org/OutOfStock" : "https://schema.org/InStock",
      ...(shipping
        ? {
            shippingDetails: {
              "@type": "OfferShippingDetails",
              shippingRate: {
                "@type": "MonetaryAmount",
                value: (
                  (shipping.free_from_cents !== null && v.price_cents >= shipping.free_from_cents
                    ? 0
                    : shipping.price_cents) / 100
                ).toFixed(2),
                currency: v.currency,
              },
              shippingDestination: { "@type": "DefinedRegion", addressCountry: shipping.countries },
            },
          }
        : {}),
    })),
  };
}

export default async function ProductPage({ params }: PageProps<"/[locale]/produkt/[slug]">) {
  const { slug } = await params;
  const [product, locale, settings, shipping, t, tCommon] = await Promise.all([
    getProductBySlug(slug),
    getLocale(),
    getPublicSettings(),
    getDefaultShippingRate(),
    getTranslations("Product"),
    getTranslations("Common"),
  ]);
  if (!product) notFound();

  const title = tr(product.title, locale);
  const subtitle = tr(product.subtitle, locale);
  const description = tr(product.description, locale);

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 md:px-6 md:py-12">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLd(productJsonLd(product, locale, settings, shipping)) }}
      />

      <nav aria-label={t("breadcrumb")} className="mb-6 text-sm text-night/70">
        <ol className="flex flex-wrap items-center gap-2">
          <li>
            <Link href="/" className="rounded hover:underline">
              {tCommon("home")}
            </Link>
          </li>
          {product.category && (
            <li className="flex items-center gap-2">
              <span aria-hidden>/</span>
              <Link href={`/kategorie/${product.category.slug}`} className="rounded hover:underline">
                {tr(product.category.name, locale)}
              </Link>
            </li>
          )}
          <li className="flex items-center gap-2">
            <span aria-hidden>/</span>
            <span aria-current="page">{title}</span>
          </li>
        </ol>
      </nav>

      <div className="grid gap-10 md:grid-cols-2 md:gap-14">
        <ProductGallery
          images={product.images.map((image) => ({
            url: publicImageUrl(image.storage_path)!,
            alt: tr(image.alt, locale) || title,
          }))}
          placeholderText={tr(product.title, "ar")}
        />

        <div className="flex flex-col gap-8">
          <header>
            <h1 className="text-3xl leading-tight md:text-5xl">{title}</h1>
            {subtitle && <p className="mt-3 text-lg text-night/75">{subtitle}</p>}
          </header>

          <ProductPurchase
            variants={product.variants.map((v) => ({
              id: v.id,
              name: tr(v.name, locale),
              priceCents: v.price_cents,
              compareAtPriceCents: v.compare_at_price_cents,
              currency: v.currency,
              stock: v.stock,
            }))}
            fields={product.personalizationFields}
            deliveryTime={tr(product.delivery_time_text, locale)}
            shipping={shipping ? { priceCents: shipping.price_cents, freeFromCents: shipping.free_from_cents } : null}
            priceNote={<PriceNote vatMode={settings.vat_mode} vatRate={settings.vat_rate} className="mt-1" />}
          />

          {description && (
            <section aria-labelledby="product-description">
              <h2 id="product-description" className="sr-only">
                {t("description")}
              </h2>
              <Markdown>{description}</Markdown>
            </section>
          )}

          <GpsrInfo
            manufacturer={product.gpsr_manufacturer}
            responsiblePerson={product.gpsr_responsible_person}
            safetyInfo={product.gpsr_safety_info}
          />
        </div>
      </div>
    </div>
  );
}
