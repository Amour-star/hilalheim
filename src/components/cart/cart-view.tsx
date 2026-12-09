"use client";

import { Trash2 } from "lucide-react";
import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { toast } from "sonner";
import { CheckoutButton } from "@/components/cart/checkout-button";
import { ProductPlaceholder } from "@/components/shop/product-placeholder";
import { QuantityStepper } from "@/components/shop/quantity-stepper";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { getCartSummary, type CartSummary } from "@/lib/actions/cart";
import type { CartLineInput } from "@/lib/cart/schema";
import { tr } from "@/lib/i18n-text";
import { formatPrice } from "@/lib/money";
import { useCartHydrated, useCartStore } from "@/stores/cart";

function linesKey(lines: CartLineInput[]) {
  return JSON.stringify(lines.map((l) => [l.lineId, l.variantId, l.quantity, l.personalization ?? null]));
}

export function CartView() {
  const t = useTranslations("Cart");
  const tProduct = useTranslations("Product");
  const locale = useLocale();
  const hydrated = useCartHydrated();
  const lines = useCartStore((s) => s.lines);
  const replaceLines = useCartStore((s) => s.replaceLines);
  const setQuantity = useCartStore((s) => s.setQuantity);
  const removeLine = useCartStore((s) => s.removeLine);

  const [summary, setSummary] = useState<CartSummary | null>(null);
  const [failed, setFailed] = useState(false);
  const [refreshToken, setRefreshToken] = useState(0);
  const [isPending, startTransition] = useTransition();
  const requestId = useRef(0);
  const key = useMemo(() => linesKey(lines), [lines]);

  // Re-validate on the server whenever the cart changes. Prices are never taken from the browser.
  useEffect(() => {
    if (!hydrated) return;
    const current = ++requestId.current;
    const snapshot = useCartStore.getState().lines;
    startTransition(async () => {
      try {
        const result = await getCartSummary(snapshot);
        if (current !== requestId.current) return; // a newer request is on its way
        setFailed(false);
        setSummary(result);

        for (const issue of result.issues) {
          toast.warning(
            issue.type === "quantityReduced"
              ? t("issues.quantityReduced", { quantity: issue.quantity })
              : t(`issues.${issue.type}`),
          );
        }

        // Apply removals / reduced quantities / normalised personalisation to the stored cart.
        const validated = result.lines.map((l) => ({
          lineId: l.lineId,
          variantId: l.variantId,
          quantity: l.quantity,
          personalization: Object.keys(l.personalization).length ? l.personalization : undefined,
        }));
        if (linesKey(validated) !== linesKey(snapshot)) replaceLines(validated);
      } catch {
        if (current === requestId.current) setFailed(true);
      }
    });
  }, [key, hydrated, refreshToken, replaceLines, t]);

  if (!hydrated || (lines.length > 0 && !summary && !failed)) {
    return (
      <p role="status" className="py-16 text-center text-night/75">
        {t("loading")}
      </p>
    );
  }

  if (lines.length === 0) {
    return (
      <div className="py-16 text-center">
        <p className="text-lg text-night/80">{t("empty")}</p>
        <Button asChild className="mt-6">
          <Link href="/shop">{t("continueShopping")}</Link>
        </Button>
      </div>
    );
  }

  if (failed || !summary) {
    return (
      <p role="alert" className="py-16 text-center text-destructive">
        {t("error")}
      </p>
    );
  }

  const { totals } = summary;
  const rate = summary.vatRate.toLocaleString(locale === "ar" ? "ar-u-nu-latn" : "de-DE");

  return (
    <div className="grid gap-10 lg:grid-cols-[1fr_22rem]" aria-busy={isPending}>
      <ul className="divide-y divide-border border-y border-border">
        {summary.lines.map((line) => {
          const title = tr(line.title, locale);
          const delivery = tr(line.deliveryTimeText, locale);
          return (
            <li key={line.lineId} className="flex gap-4 py-6">
              <Link
                href={`/produkt/${line.productSlug}`}
                className="relative aspect-[4/5] w-24 shrink-0 overflow-hidden rounded-lg bg-linen md:w-28"
                tabIndex={-1}
                aria-hidden
              >
                {line.imageUrl ? (
                  <Image src={line.imageUrl} alt="" fill sizes="112px" className="object-cover" />
                ) : (
                  <ProductPlaceholder arabicText={tr(line.title, "ar")} className="p-2 [&>span]:text-lg" />
                )}
              </Link>

              <div className="flex min-w-0 flex-1 flex-col gap-1">
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <h2 className="font-heading text-lg leading-snug">
                      <Link href={`/produkt/${line.productSlug}`} className="rounded hover:underline">
                        {title}
                      </Link>
                    </h2>
                    <p className="text-sm text-night/75">{tr(line.variantName, locale)}</p>
                  </div>
                  <p className="shrink-0 font-medium tabular-nums">
                    {formatPrice(line.unitPriceCents * line.quantity, locale, line.currency)}
                  </p>
                </div>

                {line.personalizationFields.length > 0 && (
                  <dl className="mt-1 space-y-0.5 text-sm">
                    {line.personalizationFields
                      .filter((f) => line.personalization[f.key])
                      .map((f) => (
                        <div key={f.key} className="flex flex-wrap gap-1">
                          <dt className="text-night/70">{tr(f.label, locale)}:</dt>
                          <dd>
                            <bdi className={f.script === "arabic" ? "font-arabic" : undefined}>
                              {line.personalization[f.key]}
                            </bdi>
                          </dd>
                        </div>
                      ))}
                  </dl>
                )}

                <p className="text-xs text-night/70">
                  {t("unitPrice")}: {formatPrice(line.unitPriceCents, locale, line.currency)}
                  {delivery && <> · {tProduct("deliveryTime", { time: delivery })}</>}
                </p>

                <div className="mt-3 flex items-center justify-between gap-4">
                  <QuantityStepper
                    value={line.quantity}
                    max={line.maxQuantity}
                    onChange={(q) => setQuantity(line.lineId, q)}
                    label={`${tProduct("quantity")}: ${title}`}
                  />
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => removeLine(line.lineId)}
                    aria-label={t("removeItem", { title })}
                  >
                    <Trash2 aria-hidden />
                    <span className="hidden sm:inline">{t("remove")}</span>
                  </Button>
                </div>
              </div>
            </li>
          );
        })}
      </ul>

      <aside className="h-fit rounded-lg bg-linen p-6 lg:sticky lg:top-6" aria-labelledby="cart-summary">
        <h2 id="cart-summary" className="sr-only">
          {t("total")}
        </h2>
        <dl className="space-y-3 text-sm">
          <div className="flex justify-between gap-4">
            <dt>{t("subtotal")}</dt>
            <dd className="tabular-nums">{formatPrice(totals.subtotalCents, locale)}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt>
              {t("shipping")}
              {summary.shippingRate && (
                <span className="text-night/70"> ({tr(summary.shippingRate.name, locale)})</span>
              )}
            </dt>
            <dd className="tabular-nums">
              {totals.shippingCents === 0 ? t("shippingFree") : formatPrice(totals.shippingCents, locale)}
            </dd>
          </div>
          <div className="flex justify-between gap-4 border-t border-border pt-3 text-base font-semibold">
            <dt>{t("total")}</dt>
            <dd className="tabular-nums">{formatPrice(totals.totalCents, locale)}</dd>
          </div>
        </dl>
        <p className="mt-2 text-xs text-night/70">
          {summary.vatMode === "kleinunternehmer"
            ? t("kleinunternehmer")
            : t("vatIncluded", { rate, amount: formatPrice(totals.vatCents, locale) })}
        </p>
        <p className="mt-4 text-sm text-night/80" aria-live="polite">
          {summary.freeShippingRemainingCents > 0
            ? t("freeShippingRemaining", { amount: formatPrice(summary.freeShippingRemainingCents, locale) })
            : summary.shippingRate?.free_from_cents !== null && summary.shippingRate
              ? t("freeShippingReached")
              : null}
        </p>

        <p className="mt-6 text-xs text-night/75">
          {t.rich("legalNotice", {
            terms: (c) => (
              <Link href="/agb" className="underline">
                {c}
              </Link>
            ),
            withdrawal: (c) => (
              <Link href="/widerruf" className="underline">
                {c}
              </Link>
            ),
            privacy: (c) => (
              <Link href="/datenschutz" className="underline">
                {c}
              </Link>
            ),
          })}
        </p>
        <CheckoutButton
          hasPersonalized={summary.lines.some((l) => l.isPersonalized)}
          disabled={isPending}
          onCartChanged={() => setRefreshToken((n) => n + 1)}
        />
      </aside>
    </div>
  );
}
