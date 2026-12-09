"use server";

import { getTranslations } from "next-intl/server";
import { z } from "zod";
import { isLocale, type Locale } from "@/i18n/config";
import { cartInputSchema } from "@/lib/cart/schema";
import { validateCart, type ValidatedCartLine } from "@/lib/cart/validate";
import { buildCheckoutSessionParams } from "@/lib/checkout/session-params";
import { toTextMap, type SnapshotItem } from "@/lib/checkout/snapshot";
import { getPublicSettings } from "@/lib/data/settings";
import { getShippingRates } from "@/lib/data/shipping";
import { pickShippingRate } from "@/lib/pricing";
import { getClientIp, rateLimit } from "@/lib/rate-limit";
import { absoluteUrl } from "@/lib/seo";
import { getInclusiveVatTaxRateId, getStripe } from "@/lib/stripe/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import type { Json } from "@/lib/supabase/types";

export type CheckoutResult =
  | { ok: true; url: string }
  | { ok: false; error: "invalid" | "empty" | "cartChanged" | "waiverRequired" | "rateLimited" | "unavailable" };

const inputSchema = z.object({
  cart: cartInputSchema,
  locale: z.string().refine(isLocale),
  withdrawalWaiverAccepted: z.boolean(),
});

function toSnapshotItem(line: ValidatedCartLine): SnapshotItem {
  const hasPersonalization = line.isPersonalized && Object.keys(line.personalization).length > 0;
  return {
    lineId: line.lineId,
    productId: line.productId,
    variantId: line.variantId,
    productSlug: line.productSlug,
    sku: line.sku,
    title: toTextMap(line.title),
    variantName: toTextMap(line.variantName),
    deliveryTimeText: toTextMap(line.deliveryTimeText),
    unitPriceCents: line.unitPriceCents,
    quantity: line.quantity,
    fulfillmentProvider: line.fulfillmentProvider,
    providerProductUid: line.providerProductUid,
    personalization: hasPersonalization ? line.personalization : null,
    personalizationLabels: hasPersonalization
      ? Object.fromEntries(line.personalizationFields.map((f) => [f.key, toTextMap(f.label)]))
      : null,
  };
}

/**
 * Creates a hosted Stripe Checkout Session for the browser cart. Everything that costs money –
 * prices, stock, shipping, VAT – is loaded and calculated here; the client only sends ids,
 * quantities and personalisation values.
 */
export async function createCheckoutSession(input: unknown): Promise<CheckoutResult> {
  const parsed = inputSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "invalid" };
  const { cart, withdrawalWaiverAccepted } = parsed.data;
  const locale = parsed.data.locale as Locale;

  const ip = await getClientIp();
  if (!(await rateLimit(`checkout:${ip}`, 10, 10 * 60))) return { ok: false, error: "rateLimited" };

  // Reject (instead of silently fixing) anything that changed since the cart page was shown.
  const { lines, issues } = await validateCart(cart);
  if (issues.length > 0) return { ok: false, error: "cartChanged" };
  if (lines.length === 0) return { ok: false, error: "empty" };

  const hasPersonalized = lines.some((l) => l.isPersonalized);
  if (hasPersonalized && !withdrawalWaiverAccepted) return { ok: false, error: "waiverRequired" };

  try {
    const [settings, shippingRates, t] = await Promise.all([
      getPublicSettings(),
      getShippingRates(),
      getTranslations({ locale, namespace: "Checkout" }),
    ]);
    const defaultRate = pickShippingRate(shippingRates, "DE");
    if (!defaultRate) return { ok: false, error: "unavailable" };

    const items = lines.map(toSnapshotItem);
    const subtotalCents = items.reduce((sum, i) => sum + i.unitPriceCents * i.quantity, 0);
    const currency = lines[0].currency;

    const supabase = createSupabaseAdminClient();
    const { data: snapshot, error: snapshotError } = await supabase
      .from("checkout_snapshots")
      .insert({
        items: items as unknown as NonNullable<Json>,
        locale,
        subtotal_cents: subtotalCents,
        shipping_rate_id: defaultRate.id,
        withdrawal_waiver_accepted_at: hasPersonalized ? new Date().toISOString() : null,
      })
      .select("id")
      .single();
    if (snapshotError) throw new Error(`Snapshot: ${snapshotError.message}`);

    const taxRateId = settings.vat_mode === "regular" ? await getInclusiveVatTaxRateId(settings.vat_rate) : null;
    const termsUrl = absoluteUrl("/agb", locale);

    const params = buildCheckoutSessionParams({
      snapshotId: snapshot.id,
      items,
      locale,
      currency,
      vatMode: settings.vat_mode,
      vatRate: settings.vat_rate,
      taxRateId,
      shippingRates: shippingRates.map((r) => ({ ...r, countries: r.countries ?? ["DE"] })),
      urls: {
        // {CHECKOUT_SESSION_ID} is filled in by Stripe and must stay unencoded.
        success: `${absoluteUrl("/checkout/erfolg", locale)}?session_id={CHECKOUT_SESSION_ID}`,
        cancel: absoluteUrl("/checkout/abgebrochen", locale),
        terms: termsUrl,
      },
      texts: {
        termsAcceptance: t("termsAcceptance", { url: termsUrl }),
        invoiceFooter: settings.vat_mode === "kleinunternehmer" ? t("kleinunternehmer") : null,
        personalization: t("personalization"),
      },
    });

    const session = await getStripe().checkout.sessions.create(params, { idempotencyKey: `checkout-${snapshot.id}` });
    if (!session.url) throw new Error("Stripe returned no checkout URL");

    await supabase.from("checkout_snapshots").update({ stripe_checkout_session_id: session.id }).eq("id", snapshot.id);

    return { ok: true, url: session.url };
  } catch (error) {
    console.error("createCheckoutSession failed", error instanceof Error ? error.message : error);
    return { ok: false, error: "unavailable" };
  }
}
