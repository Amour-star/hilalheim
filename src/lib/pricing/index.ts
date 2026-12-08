import { vatFromGross } from "@/lib/money";
import type { VatMode } from "@/lib/validation/settings";

/** All amounts are integer cents, gross (incl. VAT). Pure functions – unit tested. */

export type ShippingRateInput = {
  id: string;
  price_cents: number;
  free_from_cents: number | null;
  countries: string[];
  sort_order: number;
};

/** First active rate (by sort order) that ships to `country`. */
export function pickShippingRate<T extends ShippingRateInput>(rates: T[], country = "DE"): T | undefined {
  return [...rates].sort((a, b) => a.sort_order - b.sort_order).find((r) => r.countries.includes(country));
}

/** Shipping cost for a subtotal, applying the free-shipping threshold. */
export function shippingCostCents(
  subtotalCents: number,
  rate: Pick<ShippingRateInput, "price_cents" | "free_from_cents">,
) {
  if (rate.free_from_cents !== null && subtotalCents >= rate.free_from_cents) return 0;
  return rate.price_cents;
}

/** How much more the customer needs to add for free shipping (0 if already free / no threshold). */
export function freeShippingRemainingCents(
  subtotalCents: number,
  rate: Pick<ShippingRateInput, "free_from_cents"> | undefined,
): number {
  if (!rate || rate.free_from_cents === null) return 0;
  return Math.max(0, rate.free_from_cents - subtotalCents);
}

export type CartTotalsInput = {
  lines: { unitPriceCents: number; quantity: number }[];
  shippingRate: Pick<ShippingRateInput, "price_cents" | "free_from_cents"> | undefined;
  vatMode: VatMode;
  vatRate: number;
};

export type CartTotals = {
  subtotalCents: number;
  shippingCents: number;
  totalCents: number;
  /** VAT contained in the total. Always 0 for Kleinunternehmer. */
  vatCents: number;
};

export function calculateCartTotals({ lines, shippingRate, vatMode, vatRate }: CartTotalsInput): CartTotals {
  const subtotalCents = lines.reduce((sum, l) => sum + l.unitPriceCents * l.quantity, 0);
  const shippingCents = subtotalCents > 0 && shippingRate ? shippingCostCents(subtotalCents, shippingRate) : 0;
  const totalCents = subtotalCents + shippingCents;
  const vatCents = vatMode === "regular" ? vatFromGross(totalCents, vatRate) : 0;
  return { subtotalCents, shippingCents, totalCents, vatCents };
}

/** Lowest active variant price, used for "ab 29,90 €" on product cards. */
export function lowestPrice<T extends { price_cents: number }>(variants: T[]): T | undefined {
  return variants.reduce<T | undefined>((min, v) => (!min || v.price_cents < min.price_cents ? v : min), undefined);
}
