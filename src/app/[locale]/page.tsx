import Image from "next/image";
import { getLocale, getTranslations } from "next-intl/server";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { getPublicSettings } from "@/lib/data/settings";
import { tr } from "@/lib/i18n-text";
import { publicImageUrl } from "@/lib/supabase/storage";

// Milestone 1: hero + brand story from settings. Featured/seasonal sections follow in milestone 2.
export default async function HomePage() {
  const locale = await getLocale();
  const [settings, t] = await Promise.all([getPublicSettings(), getTranslations("Home")]);
  const heroImage = publicImageUrl(settings.hero_image_path);
  const heroTitle = tr(settings.hero_title, locale) || settings.shop_name;
  const heroSubtitle = tr(settings.hero_subtitle, locale);
  const storyTitle = tr(settings.brand_story_title, locale);
  const storyBody = tr(settings.brand_story_body, locale);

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

      {(storyTitle || storyBody) && (
        <section className="bg-linen">
          <div className="mx-auto max-w-3xl px-4 py-20 text-center md:px-6">
            {storyTitle && <h2 className="text-3xl md:text-4xl">{storyTitle}</h2>}
            {storyBody && <p className="mt-6 text-lg leading-relaxed text-night/80">{storyBody}</p>}
          </div>
        </section>
      )}
    </>
  );
}
