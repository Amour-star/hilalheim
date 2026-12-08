"use server";

import { validateCart, type CartValidationResult } from "@/lib/cart/validate";
import { calculateCartTotals, freeShippingRemainingCents, type CartTotals } from "@/lib/pricing";
import { getDefaultShippingRate, type ShippingRate } from "@/lib/data/shipping";
import { getPublicSettings } from "@/lib/data/settings";

export type ClientCartLine = Omit<
  CartValidationResult["lines"][number],
  "fulfillmentProvider" | "providerProductUid" | "productId" | "stock"
>;

export type CartSummary = {
  lines: ClientCartLine[];
  issues: CartValidationResult["issues"];
  totals: CartTotals;
  shippingRate: Pick<ShippingRate, "name" | "price_cents" | "free_from_cents" | "min_days" | "max_days"> | null;
  freeShippingRemainingCents: number;
  vatMode: "regular" | "kleinunternehmer";
  vatRate: number;
};

/** Re-validates the browser cart and returns current prices, stock and totals. */
export async function getCartSummary(cart: unknown): Promise<CartSummary> {
  const [{ lines, issues }, rate, settings] = await Promise.all([
    validateCart(cart),
    getDefaultShippingRate(),
    getPublicSettings(),
  ]);

  const totals = calculateCartTotals({
    lines,
    shippingRate: rate,
    vatMode: settings.vat_mode,
    vatRate: settings.vat_rate,
  });

  return {
    // Internal fulfilment details stay on the server.
    lines: lines.map(({ fulfillmentProvider: _f, providerProductUid: _p, productId: _id, stock: _s, ...line }) => line),
    issues,
    totals,
    shippingRate: rate
      ? {
          name: rate.name,
          price_cents: rate.price_cents,
          free_from_cents: rate.free_from_cents,
          min_days: rate.min_days,
          max_days: rate.max_days,
        }
      : null,
    freeShippingRemainingCents: freeShippingRemainingCents(totals.subtotalCents, rate),
    vatMode: settings.vat_mode,
    vatRate: settings.vat_rate,
  };
}
