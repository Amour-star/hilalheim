import type { Metadata } from "next";
import Image from "next/image";
import { getLocale, getTranslations } from "next-intl/server";
import { NewsletterForm } from "@/components/home/newsletter-form";
import { ProductGrid } from "@/components/shop/product-grid";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { getProductCards, type ProductCardData } from "@/lib/data/products";
import { getPublicSettings } from "@/lib/data/settings";
import { tr } from "@/lib/i18n-text";
import { pageAlternates } from "@/lib/seo";
import { publicImageUrl } from "@/lib/supabase/storage";

const FEATURED_LIMIT = 8;
const SEASON_LIMIT = 4;
const KNOWN_SEASONS = ["ramadan", "eid"] as const;

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  const [settings, t] = await Promise.all([getPublicSettings(), getTranslations("Seo")]);
  return {
    title: { absolute: `${settings.shop_name} – ${t("home")}` },
    description: tr(settings.tagline, locale) || undefined,
    alternates: await pageAlternates("/"),
  };
}

/** Seasonal products (season_tag set and not "evergreen"), grouped by tag, Ramadan and Eid first. */
function groupBySeason(products: ProductCardData[]) {
  const groups = new Map<string, ProductCardData[]>();
  for (const p of products) {
    if (!p.seasonTag || p.seasonTag === "evergreen") continue;
    groups.set(p.seasonTag, [...(groups.get(p.seasonTag) ?? []), p]);
  }
  const rank = (tag: string) => {
    const i = KNOWN_SEASONS.indexOf(tag as (typeof KNOWN_SEASONS)[number]);
    return i === -1 ? KNOWN_SEASONS.length : i;
  };
  return [...groups.entries()].sort(([a], [b]) => rank(a) - rank(b) || a.localeCompare(b));
}

export default async function HomePage() {
  const locale = await getLocale();
  const [settings, products, t] = await Promise.all([getPublicSettings(), getProductCards(), getTranslations("Home")]);
  const heroImage = publicImageUrl(settings.hero_image_path);
  const heroTitle = tr(settings.hero_title, locale) || settings.shop_name;
  const heroSubtitle = tr(settings.hero_subtitle, locale);
  const storyTitle = tr(settings.brand_story_title, locale);
  const storyBody = tr(settings.brand_story_body, locale);

  const featured = products.filter((p) => p.isFeatured).slice(0, FEATURED_LIMIT);
  const seasons = groupBySeason(products);
  const seasonTitle = (tag: string) =>
    tag === "ramadan" ? t("season.ramadan") : tag === "eid" ? t("season.eid") : t("season.other");

  return (
    <>
      <section className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-16 md:grid-cols-2 md:px-6 md:py-24">
        <div>
          <h1 className="text-4xl leading-tight md:text-6xl">{heroTitle}</h1>
          {heroSubtitle && <p className="mt-6 max-w-prose text-lg text-night/80">{heroSubtitle}</p>}
          <Button asChild size="lg" className="mt-8 h-12 rounded-lg px-8 text-base">
            <Link href="/shop">{t("shopNow")}</Link>
          </Button>
        </div>
        <div className="relative aspect-[4/5] overflow-hidden rounded-lg bg-linen">
          {heroImage ? (
            <Image
              src={heroImage}
              alt=""
              fill
              priority
              sizes="(min-width: 768px) 50vw, 100vw"
              className="object-cover"
            />
          ) : (
            <div aria-hidden className="flex h-full items-center justify-center">
              <span className="font-ruqaa text-8xl text-gold" lang="ar" dir="rtl">
                هلال
              </span>
            </div>
          )}
        </div>
      </section>

      {featured.length > 0 && (
        <section aria-labelledby="featured-title" className="mx-auto max-w-6xl px-4 pb-20 md:px-6">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <h2 id="featured-title" className="text-3xl">
              {t("featured")}
            </h2>
            <Link href="/shop" className="rounded text-sm font-medium underline decoration-gold underline-offset-4">
              {t("featuredAll")}
            </Link>
          </div>
          <ProductGrid products={featured} vatMode={settings.vat_mode} vatRate={settings.vat_rate} />
        </section>
      )}

      {seasons.map(([tag, items]) => (
        <section key={tag} aria-labelledby={`season-${tag}`} className="border-t border-border">
          <div className="mx-auto max-w-6xl px-4 py-16 md:px-6">
            <h2 id={`season-${tag}`} className="mb-8 text-3xl">
              {seasonTitle(tag)}
            </h2>
            <ProductGrid
              products={items.slice(0, SEASON_LIMIT)}
              vatMode={settings.vat_mode}
              vatRate={settings.vat_rate}
            />
          </div>
        </section>
      ))}

      {(storyTitle || storyBody) && (
        <section className="bg-linen">
          <div className="mx-auto max-w-3xl px-4 py-20 text-center md:px-6">
            {storyTitle && <h2 className="text-3xl md:text-4xl">{storyTitle}</h2>}
            {storyBody && <p className="mt-6 text-lg leading-relaxed text-night/80">{storyBody}</p>}
          </div>
        </section>
      )}

      <section aria-labelledby="newsletter-title" className="mx-auto max-w-xl px-4 py-20 md:px-6">
        <h2 id="newsletter-title" className="text-3xl">
          {t("newsletter.title")}
        </h2>
        <p className="mt-3 mb-6 text-night/80">{t("newsletter.text")}</p>
        <NewsletterForm source="home" />
      </section>
    </>
  );
}
