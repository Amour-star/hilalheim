import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { Markdown } from "@/components/markdown";
import { getPublicSettings } from "@/lib/data/settings";
import { hasTranslation, tr } from "@/lib/i18n-text";
import { pageAlternates } from "@/lib/seo";

export const legalPages = {
  impressum: { field: "impressum", titleKey: "impressum", path: "/impressum" },
  datenschutz: { field: "privacy_policy", titleKey: "privacy", path: "/datenschutz" },
  agb: { field: "terms", titleKey: "terms", path: "/agb" },
  widerruf: { field: "withdrawal_policy", titleKey: "withdrawal", path: "/widerruf" },
  "versand-und-zahlung": { field: "shipping_info", titleKey: "shipping", path: "/versand-und-zahlung" },
} as const;

export type LegalPageKey = keyof typeof legalPages;

export async function legalPageMetadata(key: LegalPageKey): Promise<Metadata> {
  const t = await getTranslations("Legal");
  const page = legalPages[key];
  return { title: t(page.titleKey), alternates: await pageAlternates(page.path) };
}

/** Legal text from settings (markdown per language). German is used when a translation is missing. */
export async function LegalPage({ pageKey }: { pageKey: LegalPageKey }) {
  const [settings, locale, t] = await Promise.all([getPublicSettings(), getLocale(), getTranslations("Legal")]);
  const page = legalPages[pageKey];
  const value = settings[page.field];
  const text = tr(value, locale);
  const fallback = !hasTranslation(value, locale);

  return (
    <article className="mx-auto max-w-3xl px-4 py-12 md:px-6 md:py-16">
      {fallback && (
        <p className="mb-6 rounded-lg bg-linen p-4 text-sm text-night/80" role="note">
          {t("germanOnly")}
        </p>
      )}
      {/* Legal texts start with their own "# Title"; add one only if it is missing. */}
      {!text.trimStart().startsWith("# ") && <h1 className="mb-6 text-3xl md:text-4xl">{t(page.titleKey)}</h1>}
      <div lang={fallback ? "de" : undefined} dir={fallback ? "ltr" : undefined}>
        <Markdown>{text}</Markdown>
      </div>
    </article>
  );
}
