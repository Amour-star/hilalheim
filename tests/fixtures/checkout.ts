import type Stripe from "stripe";
import type { SnapshotItem } from "@/lib/checkout/snapshot";
import type { CheckoutSnapshot } from "@/lib/orders/from-checkout";

export const namePosterItem: SnapshotItem = {
  lineId: "line-1",
  productId: "20000000-0000-4000-8000-000000000001",
  variantId: "30000000-0000-4000-8000-000000000001",
  productSlug: "dein-name-in-zwei-schriften",
  sku: "HH-NAME-P3040",
  title: { de: "Dein Name in zwei Schriften", ar: "اسمك بخطّين" },
  variantName: { de: "Poster 30×40 cm", ar: "ملصق 30×40 سم" },
  deliveryTimeText: { de: "5–8 Werktage", ar: "٥–٨ أيام عمل" },
  unitPriceCents: 2990,
  quantity: 1,
  fulfillmentProvider: "gelato",
  providerProductUid: null,
  personalization: { name_latin: "Amira", name_arabic: "أميرة" },
  personalizationLabels: {
    name_latin: { de: "Name in lateinischer Schrift", ar: "الاسم بالحروف اللاتينية" },
    name_arabic: { de: "Name in arabischer Schrift", ar: "الاسم بالحروف العربية" },
  },
};

export const eidiItem: SnapshotItem = {
  lineId: "line-2",
  productId: "20000000-0000-4000-8000-000000000003",
  variantId: "30000000-0000-4000-8000-000000000003",
  productSlug: "eidi-umschlaege-set",
  sku: "HH-EIDI-6",
  title: { de: "Eidi-Umschläge Set" },
  variantName: { de: "6 Umschläge + 6 Karten" },
  deliveryTimeText: { de: "2–5 Werktage" },
  unitPriceCents: 1290,
  quantity: 2,
  fulfillmentProvider: "self",
  providerProductUid: null,
  personalization: null,
  personalizationLabels: null,
};

export const snapshot: CheckoutSnapshot = {
  id: "50000000-0000-4000-8000-000000000001",
  items: [namePosterItem, eidiItem],
  locale: "de",
  withdrawal_waiver_accepted_at: "2026-12-09T10:00:00.000Z",
};

/** A completed Checkout Session as Stripe sends it in `checkout.session.completed`. */
export function completedSession(overrides: Partial<Stripe.Checkout.Session> = {}): Stripe.Checkout.Session {
  return {
    id: "cs_test_a1b2c3d4e5f6g7h8i9",
    object: "checkout.session",
    mode: "payment",
    created: 1_796_810_400,
    currency: "eur",
    amount_subtotal: 5570,
    amount_total: 6060,
    total_details: { amount_discount: 0, amount_shipping: 490, amount_tax: 968 },
    payment_status: "paid",
    status: "complete",
    payment_intent: "pi_test_123",
    invoice: "in_test_123",
    client_reference_id: snapshot.id,
    metadata: { snapshot_id: snapshot.id, locale: "de", vat_mode: "regular", vat_rate: "19" },
    consent: { promotions: null, terms_of_service: "accepted" },
    customer_email: null,
    customer_details: {
      email: "kundin@example.com",
      name: "Amira Beispiel",
      phone: null,
      address: {
        line1: "Rechnungsweg 1",
        line2: null,
        postal_code: "10115",
        city: "Berlin",
        state: null,
        country: "DE",
      },
    },
    collected_information: {
      business_name: null,
      individual_name: null,
      shipping_details: {
        name: "Amira Beispiel",
        address: {
          line1: "Lieferstraße 2",
          line2: "Hinterhaus",
          postal_code: "50667",
          city: "Köln",
          state: null,
          country: "DE",
        },
      },
    },
    ...overrides,
  } as Stripe.Checkout.Session;
}

export function stripeEvent<T extends Stripe.Event["type"]>(type: T, object: unknown, id = "evt_test_1"): Stripe.Event {
  return { id, object: "event", type, data: { object } } as unknown as Stripe.Event;
}
