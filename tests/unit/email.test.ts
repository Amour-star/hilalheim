import { createElement } from "react";
import { render } from "react-email";
import { describe, expect, it } from "vitest";
import { OrderConfirmationEmail, orderConfirmationSubject } from "@/emails/order-confirmation";
import { trackingUrl } from "@/emails/shipping-confirmation";
import type { OrderEmailData } from "@/emails/types";
import { planDelivery } from "@/lib/email/send";

const data: OrderEmailData = {
  locale: "de",
  orderNumber: "HH-2026-00001",
  email: "kundin@example.com",
  customerName: "Amira",
  phone: null,
  currency: "EUR",
  items: [
    {
      title: "Dein Name in zwei Schriften",
      variant: "Poster 30×40 cm",
      sku: "HH-NAME-P3040",
      quantity: 1,
      unitPriceCents: 2990,
      totalCents: 2990,
      deliveryTime: "5–8 Werktage",
      personalization: [{ label: "Name in arabischer Schrift", value: "أميرة" }],
      fulfillmentProvider: "gelato",
    },
  ],
  subtotalCents: 2990,
  shippingCents: 490,
  discountCents: 0,
  totalCents: 3480,
  vatMode: "regular",
  vatRate: 19,
  vatCents: 556,
  shippingAddress: {
    name: "Amira",
    line1: "Lieferstraße 2",
    line2: null,
    postalCode: "50667",
    city: "Köln",
    country: "DE",
  },
  hasStockConflict: false,
  shop: {
    name: "Hilal & Heim",
    siteUrl: "https://hilalheim.de",
    contactEmail: "hallo@hilalheim.de",
    impressumUrl: "https://hilalheim.de/impressum",
    privacyUrl: "https://hilalheim.de/datenschutz",
    withdrawalUrl: "https://hilalheim.de/widerruf",
  },
  adminOrderUrl: "https://hilalheim.de/admin/bestellungen/1",
};

const html = (d: OrderEmailData) => render(createElement(OrderConfirmationEmail, { data: d }));

describe("order confirmation email", () => {
  it("shows items, personalisation, delivery time and VAT", async () => {
    const out = await html(data);
    expect(out).toContain("HH-2026-00001");
    expect(out).toContain("أميرة");
    expect(out).toContain("Lieferzeit: 5–8 Werktage");
    expect(out).toContain("Enthaltene MwSt. (19 %)");
    expect(out).toContain("5,56");
    expect(out).toContain("vom Widerrufsrecht ausgeschlossen");
    expect(orderConfirmationSubject(data)).toBe("Deine Bestellung HH-2026-00001 bei Hilal & Heim");
  });

  it("Kleinunternehmer: § 19 note instead of VAT", async () => {
    const out = await html({ ...data, vatMode: "kleinunternehmer", vatCents: 0 });
    expect(out).toContain("Gemäß § 19 UStG wird keine Umsatzsteuer berechnet.");
    expect(out).not.toContain("MwSt.");
  });

  it("Arabic emails are right-to-left", async () => {
    const out = await html({ ...data, locale: "ar" });
    expect(out).toMatch(/<html[^>]*dir="rtl"/);
    expect(out).toContain("شكرًا لطلبك!");
  });
});

describe("email delivery safety", () => {
  const message = { to: "kundin@example.com" };

  it("only logs by default", () => {
    expect(planDelivery(message, {}).mode).toBe("log");
    expect(planDelivery(message, { EMAIL_MODE: "send" }).mode).toBe("log"); // no API key
  });

  it("never emails customers outside production", () => {
    expect(planDelivery(message, { EMAIL_MODE: "send", RESEND_API_KEY: "re_x", VERCEL_ENV: "preview" }).mode).toBe(
      "log",
    );
    expect(
      planDelivery(message, { EMAIL_MODE: "send", RESEND_API_KEY: "re_x", EMAIL_TEST_RECIPIENT: "dev@example.com" }),
    ).toEqual({ mode: "send", to: ["dev@example.com"], bcc: [], redirected: true });
  });

  it("sends to the customer in production", () => {
    expect(planDelivery(message, { EMAIL_MODE: "send", RESEND_API_KEY: "re_x", VERCEL_ENV: "production" })).toEqual({
      mode: "send",
      to: ["kundin@example.com"],
      bcc: [],
      redirected: false,
    });
  });
});

describe("tracking links", () => {
  it("builds carrier tracking URLs", () => {
    expect(trackingUrl("DHL", "00340434161094042557")).toContain("piececode=00340434161094042557");
    expect(trackingUrl("unbekannt", "123")).toBeNull();
  });
});
