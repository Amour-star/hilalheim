import type Stripe from "stripe";
import type { Locale } from "@/i18n/config";
import { tr } from "@/lib/i18n-text";
import { shippingCostCents } from "@/lib/pricing";
import type { VatMode } from "@/lib/validation/settings";
import type { SnapshotItem } from "./snapshot";

export type CheckoutShippingRate = {
  id: string;
  name: unknown;
  price_cents: number;
  free_from_cents: number | null;
  countries: string[];
  min_days: number;
  max_days: number;
};

export type CheckoutSessionInput = {
  snapshotId: string;
  items: SnapshotItem[];
  locale: Locale;
  currency: string;
  vatMode: VatMode;
  vatRate: number;
  /** Stripe TaxRate id (inclusive VAT). Required in `regular` mode, ignored otherwise. */
  taxRateId: string | null;
  shippingRates: CheckoutShippingRate[];
  urls: { success: string; cancel: string; terms: string };
  texts: {
    /** Shown above the terms checkbox, may contain a markdown link. */
    termsAcceptance: string;
    /** Invoice footer, e.g. the § 19 UStG note for Kleinunternehmer. */
    invoiceFooter: string | null;
    /** Product description prefix for personalised lines, e.g. "Personalisierung". */
    personalization: string;
  };
  /** Session lifetime in seconds (Stripe allows 30 min – 24 h). */
  expiresInSeconds?: number;
  now?: Date;
};

/** Stripe has no Arabic Checkout UI: Arabic visitors get the browser language. */
export function stripeLocale(locale: Locale): Stripe.Checkout.SessionCreateParams.Locale {
  return locale === "de" ? "de" : "auto";
}

/** "Name in lateinischer Schrift: Amira · Name in arabischer Schrift: أميرة" */
export function personalizationSummary(item: SnapshotItem, locale: Locale): string {
  if (!item.personalization) return "";
  return Object.entries(item.personalization)
    .map(([key, value]) => {
      const label = tr(item.personalizationLabels?.[key], locale) || key;
      return `${label}: ${value}`;
    })
    .join(" · ");
}

export function lineItemName(item: SnapshotItem, locale: Locale): string {
  const title = tr(item.title, locale);
  const variant = tr(item.variantName, locale);
  return variant ? `${title} – ${variant}` : title;
}

/**
 * All parameters of the hosted Checkout Session, computed from server-validated data only.
 * Pure function: unit tested, no network access.
 */
export function buildCheckoutSessionParams(input: CheckoutSessionInput): Stripe.Checkout.SessionCreateParams {
  const { items, locale, vatMode, taxRateId } = input;
  const currency = input.currency.toLowerCase();
  if (vatMode === "regular" && !taxRateId) throw new Error("Tax rate required in regular VAT mode");
  if (input.shippingRates.length === 0) throw new Error("No active shipping rate");

  const subtotalCents = items.reduce((sum, i) => sum + i.unitPriceCents * i.quantity, 0);
  // VAT mode and rate at checkout time travel with the session, so the order (created later by the
  // webhook) is taxed exactly as the customer saw it, even if settings change in between.
  const metadata = {
    snapshot_id: input.snapshotId,
    locale,
    vat_mode: vatMode,
    vat_rate: String(input.vatRate),
  };
  const now = input.now ?? new Date();

  const lineItems: Stripe.Checkout.SessionCreateParams.LineItem[] = items.map((item) => {
    const summary = personalizationSummary(item, locale);
    return {
      quantity: item.quantity,
      price_data: {
        currency,
        unit_amount: item.unitPriceCents,
        tax_behavior: "inclusive",
        product_data: {
          name: lineItemName(item, locale),
          ...(summary ? { description: `${input.texts.personalization}: ${summary}`.slice(0, 500) } : {}),
          metadata: { variant_id: item.variantId, sku: item.sku },
        },
      },
      ...(vatMode === "regular" && taxRateId ? { tax_rates: [taxRateId] } : {}),
    };
  });

  const countries = [...new Set(input.shippingRates.flatMap((r) => r.countries))].sort();

  return {
    mode: "payment",
    locale: stripeLocale(locale),
    line_items: lineItems,
    // No payment_method_types: Stripe shows every method enabled in the dashboard
    // (cards, PayPal, Klarna, Apple Pay, Google Pay, …).
    submit_type: "pay",
    billing_address_collection: "required",
    shipping_address_collection: {
      allowed_countries: countries as Stripe.Checkout.SessionCreateParams.ShippingAddressCollection.AllowedCountry[],
    },
    shipping_options: input.shippingRates.slice(0, 5).map((rate) => ({
      shipping_rate_data: {
        type: "fixed_amount",
        display_name: tr(rate.name, locale) || "Versand",
        fixed_amount: { amount: shippingCostCents(subtotalCents, rate), currency },
        tax_behavior: "inclusive",
        delivery_estimate: {
          minimum: { unit: "business_day", value: rate.min_days },
          maximum: { unit: "business_day", value: rate.max_days },
        },
        metadata: { shipping_rate_id: rate.id },
      },
    })),
    allow_promotion_codes: true,
    phone_number_collection: { enabled: false },
    consent_collection: { terms_of_service: "required" },
    custom_text: { terms_of_service_acceptance: { message: input.texts.termsAcceptance } },
    invoice_creation: {
      enabled: true,
      invoice_data: {
        metadata,
        ...(input.texts.invoiceFooter ? { footer: input.texts.invoiceFooter } : {}),
      },
    },
    payment_intent_data: { metadata },
    metadata,
    client_reference_id: input.snapshotId,
    success_url: input.urls.success,
    cancel_url: input.urls.cancel,
    expires_at: Math.floor(now.getTime() / 1000) + (input.expiresInSeconds ?? 60 * 60),
  };
}
