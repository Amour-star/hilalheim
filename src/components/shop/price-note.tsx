import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import type { VatMode } from "@/lib/validation/settings";
import { cn } from "@/lib/utils";

/**
 * Legal price information required next to every price (PAngV):
 * VAT included (or Kleinunternehmer note) and "plus shipping" with a link to the shipping page.
 * Use `link={false}` inside other links (product cards).
 */
export function PriceNote({
  vatMode,
  vatRate,
  link = true,
  className,
}: {
  vatMode: VatMode;
  vatRate: number;
  link?: boolean;
  className?: string;
}) {
  const t = useTranslations("Product");
  const locale = useLocale();
  const rate = vatRate.toLocaleString(locale === "ar" ? "ar-u-nu-latn" : "de-DE");

  return (
    <p className={cn("text-xs text-night/70", className)}>
      {vatMode === "kleinunternehmer" ? t("kleinunternehmer") : t("vatIncluded", { rate })},{" "}
      {t.rich("plusShipping", {
        link: (chunks) =>
          link ? (
            <Link href="/versand-und-zahlung" className="underline underline-offset-2 hover:decoration-gold">
              {chunks}
            </Link>
          ) : (
            chunks
          ),
      })}
    </p>
  );
}
