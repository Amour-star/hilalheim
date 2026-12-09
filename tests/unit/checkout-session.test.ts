import { describe, expect, it } from "vitest";
import { buildCheckoutSessionParams, personalizationSummary, stripeLocale } from "@/lib/checkout/session-params";
import { eidiItem, namePosterItem } from "../fixtures/checkout";

const rate = {
  id: "rate-1",
  name: { de: "DHL Standard", ar: "DHL عادي" },
  price_cents: 490,
  free_from_cents: 4900,
  countries: ["DE"],
  min_days: 2,
  max_days: 4,
};

const base = {
  snapshotId: "snap-1",
  items: [namePosterItem],
  locale: "de" as const,
  currency: "EUR",
  vatMode: "regular" as const,
  vatRate: 19,
  taxRateId: "txr_19",
  shippingRates: [rate],
  urls: {
    success: "https://hilalheim.de/checkout/erfolg?session_id={CHECKOUT_SESSION_ID}",
    cancel: "https://hilalheim.de/checkout/abgebrochen",
    terms: "https://hilalheim.de/agb",
  },
  texts: {
    termsAcceptance: "Ich akzeptiere die [AGB](https://hilalheim.de/agb).",
    invoiceFooter: null,
    personalization: "Personalisierung",
  },
  now: new Date("2026-12-09T10:00:00Z"),
};

describe("buildCheckoutSessionParams", () => {
  it("uses server prices as inclusive line items with the VAT tax rate", () => {
    const params = buildCheckoutSessionParams(base);
    const line = params.line_items![0];
    expect(line.quantity).toBe(1);
    expect(line.price_data).toMatchObject({ currency: "eur", unit_amount: 2990, tax_behavior: "inclusive" });
    expect(line.price_data?.product_data?.name).toBe("Dein Name in zwei Schriften – Poster 30×40 cm");
    expect(line.tax_rates).toEqual(["txr_19"]);
  });

  it("puts the personalisation summary into the line description", () => {
    const params = buildCheckoutSessionParams(base);
    expect(params.line_items![0].price_data?.product_data?.description).toBe(
      "Personalisierung: Name in lateinischer Schrift: Amira · Name in arabischer Schrift: أميرة",
    );
    expect(params.line_items![0].price_data?.product_data).not.toHaveProperty("description", undefined);
  });

  it("charges shipping below the free-shipping threshold", () => {
    const params = buildCheckoutSessionParams(base);
    expect(params.shipping_options![0].shipping_rate_data?.fixed_amount).toEqual({ amount: 490, currency: "eur" });
    expect(params.shipping_address_collection?.allowed_countries).toEqual(["DE"]);
  });

  it("ships for free from the threshold on", () => {
    const params = buildCheckoutSessionParams({ ...base, items: [{ ...eidiItem, quantity: 4 }] }); // 4 × 12,90 = 51,60 €
    expect(params.shipping_options![0].shipping_rate_data?.fixed_amount?.amount).toBe(0);
  });

  it("requires terms, creates an invoice and allows promotion codes", () => {
    const params = buildCheckoutSessionParams(base);
    expect(params.consent_collection).toEqual({ terms_of_service: "required" });
    expect(params.invoice_creation?.enabled).toBe(true);
    expect(params.allow_promotion_codes).toBe(true);
    expect(params.mode).toBe("payment");
    expect(params).not.toHaveProperty("payment_method_types");
    expect(params.metadata).toEqual({ snapshot_id: "snap-1", locale: "de", vat_mode: "regular", vat_rate: "19" });
    expect(params.expires_at).toBe(Date.parse("2026-12-09T11:00:00Z") / 1000);
  });

  it("Kleinunternehmer: no tax rates, § 19 note in the invoice footer", () => {
    const note = "Gemäß § 19 UStG wird keine Umsatzsteuer berechnet.";
    const params = buildCheckoutSessionParams({
      ...base,
      vatMode: "kleinunternehmer",
      taxRateId: null,
      texts: { ...base.texts, invoiceFooter: note },
    });
    expect(params.line_items![0]).not.toHaveProperty("tax_rates");
    expect(params.invoice_creation?.invoice_data?.footer).toBe(note);
    expect(params.metadata?.vat_mode).toBe("kleinunternehmer");
  });

  it("refuses regular VAT mode without a tax rate", () => {
    expect(() => buildCheckoutSessionParams({ ...base, taxRateId: null })).toThrow();
  });

  it("refuses to build a session without shipping rates", () => {
    expect(() => buildCheckoutSessionParams({ ...base, shippingRates: [] })).toThrow();
  });
});

describe("helpers", () => {
  it("maps shop locales to Stripe Checkout locales", () => {
    expect(stripeLocale("de")).toBe("de");
    expect(stripeLocale("ar")).toBe("auto"); // Stripe Checkout has no Arabic UI
  });

  it("summarises personalisation in the customer's language", () => {
    expect(personalizationSummary(namePosterItem, "ar")).toBe(
      "الاسم بالحروف اللاتينية: Amira · الاسم بالحروف العربية: أميرة",
    );
    expect(personalizationSummary(eidiItem, "de")).toBe("");
  });
});
