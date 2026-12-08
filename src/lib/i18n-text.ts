import { z } from "zod";
import { defaultLocale, locales, type Locale } from "@/i18n/config";

/**
 * Translated text stored in jsonb columns: { de: "...", ar: "...", en: "..." }.
 * German is required; other languages fall back to German when missing.
 */
export type LocalizedText = Partial<Record<Locale | "en", string>> & { de?: string };

/** Pick the text for `locale`, falling back to German, then to any available value. */
export function tr(value: unknown, locale: string): string {
  if (!value || typeof value !== "object" || Array.isArray(value)) return "";
  const record = value as Record<string, unknown>;
  const pick = (key: string) => {
    const v = record[key];
    return typeof v === "string" && v.trim().length > 0 ? v : undefined;
  };
  return (
    pick(locale) ??
    pick(defaultLocale) ??
    Object.values(record).find((v): v is string => typeof v === "string" && v.trim().length > 0) ??
    ""
  );
}

/** True when the text exists in the requested locale itself (no fallback used). */
export function hasTranslation(value: unknown, locale: string): boolean {
  if (!value || typeof value !== "object") return false;
  const v = (value as Record<string, unknown>)[locale];
  return typeof v === "string" && v.trim().length > 0;
}

const textLocales = [...locales, "en"] as const;

/** Zod schema for a translated field. `required` makes the German value mandatory. */
export function localizedTextSchema({ required = true, max = 20000 }: { required?: boolean; max?: number } = {}) {
  const field = z
    .string()
    .trim()
    .max(max)
    .optional()
    .transform((v) => (v ? v : undefined));

  const base = z.object(
    Object.fromEntries(textLocales.map((l) => [l, field])) as Record<(typeof textLocales)[number], typeof field>,
  );

  return required
    ? base.refine((v) => Boolean(v.de), { message: "Deutscher Text ist erforderlich", path: ["de"] })
    : base;
}
