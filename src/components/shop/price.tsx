import { useLocale, useTranslations } from "next-intl";
import { formatPrice } from "@/lib/money";
import { cn } from "@/lib/utils";

type PriceProps = {
  cents: number;
  compareAtCents?: number | null;
  currency?: string;
  from?: boolean;
  className?: string;
  size?: "sm" | "md" | "lg";
};

/** Gross price with optional crossed-out compare-at price. Works in server and client components. */
export function Price({ cents, compareAtCents, currency = "EUR", from = false, className, size = "md" }: PriceProps) {
  const t = useTranslations("Product");
  const locale = useLocale();
  const price = formatPrice(cents, locale, currency);
  const onSale = Boolean(compareAtCents && compareAtCents > cents);
  const sizeClass = { sm: "text-base", md: "text-lg", lg: "text-2xl md:text-3xl" }[size];

  return (
    <p className={cn("flex flex-wrap items-baseline gap-x-2 font-medium text-night", sizeClass, className)}>
      {onSale && compareAtCents ? (
        <>
          <span className="sr-only">{t("salePrice")}:</span>
          <span className="text-terracotta-deep">{from ? t("from", { price }) : price}</span>
          <span className="sr-only">{t("regularPrice")}:</span>
          <s className="text-[0.8em] font-normal text-night/60">{formatPrice(compareAtCents, locale, currency)}</s>
        </>
      ) : (
        <span>{from ? t("from", { price }) : price}</span>
      )}
    </p>
  );
}
