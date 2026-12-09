import { describe, expect, it } from "vitest";
import { buildOrderFromCheckout } from "@/lib/orders/from-checkout";
import { completedSession, snapshot } from "../fixtures/checkout";

describe("buildOrderFromCheckout", () => {
  it("takes amounts from Stripe and VAT from the gross total", () => {
    const { order } = buildOrderFromCheckout(completedSession(), snapshot);
    expect(order).toMatchObject({
      stripe_checkout_session_id: "cs_test_a1b2c3d4e5f6g7h8i9",
      stripe_payment_intent_id: "pi_test_123",
      stripe_invoice_id: "in_test_123",
      subtotal_cents: 5570,
      shipping_cents: 490,
      discount_cents: 0,
      total_cents: 6060,
      tax_cents: 968, // 6060 × 19 / 119
      currency: "EUR",
      vat_mode: "regular",
      vat_rate: 19,
      locale: "de",
    });
  });

  it("stores addresses, contact and legal acceptance", () => {
    const { order } = buildOrderFromCheckout(completedSession(), snapshot);
    expect(order.email).toBe("kundin@example.com");
    expect(order.customer_name).toBe("Amira Beispiel");
    expect(order.shipping_address).toMatchObject({
      line1: "Lieferstraße 2",
      line2: "Hinterhaus",
      city: "Köln",
      country: "DE",
    });
    expect(order.billing_address).toMatchObject({ line1: "Rechnungsweg 1", city: "Berlin" });
    expect(order.terms_accepted_at).toBe(new Date(1_796_810_400 * 1000).toISOString());
    expect(order.withdrawal_waiver_accepted_at).toBe(snapshot.withdrawal_waiver_accepted_at);
  });

  it("Kleinunternehmer orders carry no VAT", () => {
    const session = completedSession({
      metadata: { snapshot_id: snapshot.id, locale: "ar", vat_mode: "kleinunternehmer", vat_rate: "19" },
    });
    const { order } = buildOrderFromCheckout(session, snapshot);
    expect(order.tax_cents).toBe(0);
    expect(order.vat_mode).toBe("kleinunternehmer");
    expect(order.locale).toBe("ar");
  });

  it("records discounts from promotion codes", () => {
    const session = completedSession({
      amount_total: 5455,
      total_details: { amount_discount: 605, amount_shipping: 490, amount_tax: 871 },
    });
    const { order } = buildOrderFromCheckout(session, snapshot);
    expect(order.discount_cents).toBe(605);
    expect(order.tax_cents).toBe(871);
  });

  it("builds items from the server-side snapshot, including personalisation", () => {
    const { items } = buildOrderFromCheckout(completedSession(), snapshot);
    expect(items).toHaveLength(2);
    expect(items[0]).toMatchObject({
      unit_price_cents: 2990,
      quantity: 1,
      fulfillment_provider: "gelato",
      personalization: { name_latin: "Amira", name_arabic: "أميرة" },
      variant_snapshot: { sku: "HH-NAME-P3040" },
    });
    expect(items[1]).toMatchObject({ fulfillment_provider: "self", personalization: null, quantity: 2 });
  });

  it("refuses sessions without an email address", () => {
    const session = completedSession({ customer_details: null, customer_email: null });
    expect(() => buildOrderFromCheckout(session, snapshot)).toThrow();
  });
});
