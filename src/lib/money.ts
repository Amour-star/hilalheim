import { intlLocale, isLocale } from "@/i18n/config";

/** Format integer cents as a localized currency string, e.g. 2990 → "29,90 €". */
export function formatPrice(cents: number, locale: string, currency = "EUR"): string {
  const tag = isLocale(locale) ? intlLocale[locale] : "de-DE";
  return new Intl.NumberFormat(tag, {
    style: "currency",
    currency,
    // Arabic UI keeps Latin digits for prices (common in German–Arabic retail, avoids confusion).
    numberingSystem: "latn",
  }).format(cents / 100);
}

/** VAT contained in a gross amount (prices are gross, incl. VAT). Rounded to whole cents. */
export function vatFromGross(grossCents: number, vatRatePercent: number): number {
  if (vatRatePercent <= 0) return 0;
  return Math.round((grossCents * vatRatePercent) / (100 + vatRatePercent));
}
