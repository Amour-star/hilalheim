import type { Metadata } from "next";
import { getLocale } from "next-intl/server";
import { defaultLocale, locales, type Locale } from "@/i18n/config";
import { getPathname } from "@/i18n/navigation";
import { publicEnv } from "@/lib/env";

/** Absolute URL of a storefront path in a locale (German without prefix, Arabic under /ar). */
export function absoluteUrl(path: string, locale: Locale): string {
  const site = publicEnv().NEXT_PUBLIC_SITE_URL.replace(/\/$/, "");
  const pathname = getPathname({ href: path, locale });
  return `${site}${pathname === "/" ? "" : pathname}` || site;
}

/** hreflang alternates for a path in every locale, plus x-default (German). */
export function languageAlternates(path: string): Record<string, string> {
  const languages: Record<string, string> = Object.fromEntries(locales.map((l) => [l, absoluteUrl(path, l)]));
  languages["x-default"] = absoluteUrl(path, defaultLocale);
  return languages;
}

/** Canonical + hreflang metadata for the current locale. */
export async function pageAlternates(path: string): Promise<Metadata["alternates"]> {
  const locale = await getLocale();
  return { canonical: absoluteUrl(path, locale), languages: languageAlternates(path) };
}

/** Serialise JSON-LD safely for a <script> tag (no "</script>" breakouts). */
export function jsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
