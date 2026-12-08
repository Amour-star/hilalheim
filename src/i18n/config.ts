/**
 * Locale configuration shared by server, client and proxy code.
 * To add English later: add 'en' to `locales`, create messages/en.json – nothing else is required.
 */
export const locales = ["de", "ar"] as const;
export type Locale = (typeof locales)[number];

export const defaultLocale: Locale = "de";

/** Locales written right-to-left. */
const rtlLocales: ReadonlySet<string> = new Set(["ar"]);

export function isLocale(value: unknown): value is Locale {
  return typeof value === "string" && (locales as readonly string[]).includes(value);
}

export function getDirection(locale: string): "rtl" | "ltr" {
  return rtlLocales.has(locale) ? "rtl" : "ltr";
}

/** BCP 47 tags used for number / date / currency formatting. */
export const intlLocale: Record<Locale, string> = {
  de: "de-DE",
  ar: "ar",
};
