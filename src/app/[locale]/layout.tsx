import type { Metadata, Viewport } from "next";
import { NextIntlClientProvider } from "next-intl";
import { getLocale, getTranslations } from "next-intl/server";
import { fontVariables } from "@/app/fonts";
import { ConsentBanner } from "@/components/consent/consent-banner";
import { AnnouncementBar } from "@/components/layout/announcement-bar";
import { Footer } from "@/components/layout/footer";
import { Header } from "@/components/layout/header";
import { Toaster } from "@/components/ui/sonner";
import { getDirection, locales } from "@/i18n/config";
import { getActiveCategories } from "@/lib/data/categories";
import { getPublicSettings } from "@/lib/data/settings";
import { publicEnv } from "@/lib/env";
import { tr } from "@/lib/i18n-text";
import { publicImageUrl } from "@/lib/supabase/storage";
import { themeStyle } from "@/lib/theme";
import "../globals.css";

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

export const viewport: Viewport = {
  themeColor: "#1F2A44",
};

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  const settings = await getPublicSettings();
  const tagline = tr(settings.tagline, locale);
  const favicon = publicImageUrl(settings.favicon_path);

  return {
    metadataBase: new URL(publicEnv().NEXT_PUBLIC_SITE_URL),
    title: { default: settings.shop_name, template: `%s | ${settings.shop_name}` },
    description: tagline || undefined,
    icons: favicon ? { icon: favicon } : undefined,
    openGraph: { siteName: settings.shop_name, locale: locale === "ar" ? "ar" : "de_DE", type: "website" },
  };
}

export default async function LocaleLayout({ children }: LayoutProps<"/[locale]">) {
  const locale = await getLocale();
  const [settings, categories, t] = await Promise.all([
    getPublicSettings(),
    getActiveCategories(),
    getTranslations("Common"),
  ]);

  return (
    <html lang={locale} dir={getDirection(locale)} className={fontVariables} style={themeStyle(settings.theme)}>
      <body className="flex min-h-dvh flex-col">
        <NextIntlClientProvider>
          <a
            href="#main"
            className="sr-only z-50 rounded-lg bg-night px-4 py-2 text-linen focus:not-sr-only focus:absolute focus:start-4 focus:top-4"
          >
            {t("skipToContent")}
          </a>
          <AnnouncementBar data={settings.announcement_bar} locale={locale} />
          <Header settings={settings} categories={categories} />
          <main id="main" tabIndex={-1} className="flex-1 outline-none">
            {children}
          </main>
          <Footer settings={settings} />
          <ConsentBanner />
          <Toaster position="bottom-center" />
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
