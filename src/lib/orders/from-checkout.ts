import type Stripe from "stripe";
import { isLocale, type Locale } from "@/i18n/config";
import type { SnapshotItem } from "@/lib/checkout/snapshot";
import { vatFromGross } from "@/lib/money";

export type StoredAddress = {
  name: string | null;
  line1: string | null;
  line2: string | null;
  postal_code: string | null;
  city: string | null;
  state: string | null;
  country: string | null;
};

export type NewOrder = {
  stripe_checkout_session_id: string;
  stripe_payment_intent_id: string | null;
  stripe_invoice_id: string | null;
  checkout_snapshot_id: string;
  email: string;
  customer_name: string | null;
  phone: string | null;
  shipping_address: StoredAddress | null;
  billing_address: StoredAddress | null;
  subtotal_cents: number;
  shipping_cents: number;
  discount_cents: number;
  tax_cents: number;
  total_cents: number;
  currency: string;
  locale: Locale;
  vat_mode: "regular" | "kleinunternehmer";
  vat_rate: number;
  terms_accepted_at: string | null;
  withdrawal_waiver_accepted_at: string | null;
};

export type NewOrderItem = {
  product_id: string;
  variant_id: string;
  title_snapshot: Record<string, string>;
  variant_snapshot: {
    sku: string;
    name: Record<string, string>;
    product_slug: string;
    delivery_time_text: Record<string, string>;
    provider_product_uid: string | null;
    personalization_labels: Record<string, Record<string, string>> | null;
  };
  unit_price_cents: number;
  quantity: number;
  personalization: Record<string, string> | null;
  fulfillment_provider: "self" | "gelato";
};

export type CheckoutSnapshot = {
  id: string;
  items: SnapshotItem[];
  locale: string;
  withdrawal_waiver_accepted_at: string | null;
};

const idOf = (value: string | { id: string } | null | undefined) =>
  typeof value === "string" ? value : (value?.id ?? null);

function toAddress(name: string | null | undefined, address: Stripe.Address | null | undefined): StoredAddress | null {
  if (!address) return null;
  return {
    name: name ?? null,
    line1: address.line1 ?? null,
    line2: address.line2 ?? null,
    postal_code: address.postal_code ?? null,
    city: address.city ?? null,
    state: address.state ?? null,
    country: address.country ?? null,
  };
}

/**
 * Builds the order row and its items from the (signed) Checkout Session and the server-side
 * cart snapshot. Pure function: amounts come from Stripe (what was actually charged), item
 * details from our snapshot (what was actually validated).
 */
export function buildOrderFromCheckout(
  session: Stripe.Checkout.Session,
  snapshot: CheckoutSnapshot,
): { order: NewOrder; items: NewOrderItem[] } {
  const email = session.customer_details?.email ?? session.customer_email;
  if (!email) throw new Error(`Checkout session ${session.id} has no customer email`);

  const metadata = session.metadata ?? {};
  const vatMode = metadata.vat_mode === "kleinunternehmer" ? "kleinunternehmer" : "regular";
  const vatRate = Number.parseFloat(metadata.vat_rate ?? "19");
  const locale = isLocale(metadata.locale ?? "")
    ? (metadata.locale as Locale)
    : isLocale(snapshot.locale)
      ? (snapshot.locale as Locale)
      : "de";

  const shipping = session.collected_information?.shipping_details ?? null;
  const totalCents = session.amount_total ?? 0;

  const order: NewOrder = {
    stripe_checkout_session_id: session.id,
    stripe_payment_intent_id: idOf(session.payment_intent),
    stripe_invoice_id: idOf(session.invoice),
    checkout_snapshot_id: snapshot.id,
    email,
    customer_name: shipping?.name ?? session.customer_details?.name ?? null,
    phone: session.customer_details?.phone ?? null,
    shipping_address: toAddress(shipping?.name, shipping?.address),
    billing_address: toAddress(session.customer_details?.name, session.customer_details?.address),
    subtotal_cents: session.amount_subtotal ?? 0,
    shipping_cents: session.total_details?.amount_shipping ?? 0,
    discount_cents: session.total_details?.amount_discount ?? 0,
    // One VAT rate for goods and shipping, prices are gross: the VAT is contained in the total.
    tax_cents: vatMode === "regular" ? vatFromGross(totalCents, Number.isFinite(vatRate) ? vatRate : 19) : 0,
    total_cents: totalCents,
    currency: (session.currency ?? "eur").toUpperCase(),
    locale,
    vat_mode: vatMode,
    vat_rate: Number.isFinite(vatRate) ? vatRate : 19,
    terms_accepted_at:
      session.consent?.terms_of_service === "accepted" ? new Date(session.created * 1000).toISOString() : null,
    withdrawal_waiver_accepted_at: snapshot.withdrawal_waiver_accepted_at,
  };

  const items: NewOrderItem[] = snapshot.items.map((item) => ({
    product_id: item.productId,
    variant_id: item.variantId,
    title_snapshot: item.title,
    variant_snapshot: {
      sku: item.sku,
      name: item.variantName,
      product_slug: item.productSlug,
      delivery_time_text: item.deliveryTimeText,
      provider_product_uid: item.providerProductUid,
      personalization_labels: item.personalizationLabels,
    },
    unit_price_cents: item.unitPriceCents,
    quantity: item.quantity,
    personalization: item.personalization,
    fulfillment_provider: item.fulfillmentProvider,
  }));

  return { order, items };
}
