import { expect, test, type Page } from "@playwright/test";
import Stripe from "stripe";
import { e2eStripe } from "../../playwright.config";

/**
 * Checkout against the local fake Stripe API (tests/e2e/fake-stripe.mjs). The fake hosted
 * checkout sends a correctly signed `checkout.session.completed` webhook, like Stripe would.
 * A run against real Stripe test mode needs a test key (see README).
 */

async function prepare(page: Page) {
  await page.addInitScript(() => {
    localStorage.setItem(
      "hh-consent",
      JSON.stringify({ necessary: true, analytics: false, decidedAt: new Date().toISOString(), version: 1 }),
    );
  });
  // A unique client IP per test keeps the checkout rate limiter out of the way.
  await page.setExtraHTTPHeaders({
    "x-forwarded-for": `10.${Math.floor(Math.random() * 255)}.${Math.floor(Math.random() * 255)}.${Math.floor(Math.random() * 254) + 1}`,
  });
}

test.describe("checkout", () => {
  test.beforeEach(async ({ page }) => prepare(page));

  test("personalised item: waiver → Stripe Checkout → webhook creates the order", async ({ page, request }) => {
    await page.goto("/produkt/dein-name-in-zwei-schriften");
    await page.getByLabel(/Name in lateinischer Schrift/).fill("Amira");
    await page.getByLabel(/Name in arabischer Schrift/).fill("أميرة");
    await page.getByRole("button", { name: "In den Warenkorb" }).click();
    await expect(page.getByText("Zum Warenkorb hinzugefügt")).toBeVisible();

    await page.goto("/warenkorb");
    const main = page.getByRole("main");
    await expect(main.getByRole("link", { name: "AGB" })).toBeVisible();
    await expect(main.getByRole("link", { name: "Widerrufsbelehrung" })).toBeVisible();
    await expect(main.getByRole("link", { name: "Datenschutzerklärung" })).toBeVisible();

    const submit = page.getByRole("button", { name: "Zahlungspflichtig bestellen" });
    const waiver = page.getByRole("checkbox", {
      name: "Mir ist bekannt, dass personalisierte Artikel vom Widerrufsrecht ausgeschlossen sind (§ 312g Abs. 2 Nr. 1 BGB).",
    });

    // Without the acknowledgement there is no checkout.
    await submit.click();
    await expect(page.getByText("Bitte bestätige den Hinweis zu personalisierten Artikeln.")).toBeVisible();
    await expect(waiver).toBeFocused();
    await expect(page).toHaveURL(/\/warenkorb$/);

    await waiver.check();
    await submit.click();
    await page.waitForURL(/127\.0\.0\.1:12111\/pay\/cs_test_/);
    await expect(page.getByRole("heading", { name: "Fake Stripe Checkout" })).toBeVisible();

    // What the shop sent to Stripe: server prices, inclusive VAT, personalisation, legal settings.
    const sessionId = page.url().split("/").pop()!;
    const { params } = await (await request.get(`${e2eStripe.apiUrl}/__sessions/${sessionId}`)).json();
    expect(params.mode).toBe("payment");
    expect(params.locale).toBe("de");
    expect(params.allow_promotion_codes).toBe("true");
    expect(params.consent_collection.terms_of_service).toBe("required");
    expect(params.invoice_creation.enabled).toBe("true");
    expect(params.line_items).toHaveLength(1);
    expect(params.line_items[0].price_data).toMatchObject({ unit_amount: "2990", tax_behavior: "inclusive" });
    expect(params.line_items[0].price_data.product_data.description).toContain("أميرة");
    expect(params.line_items[0].tax_rates[0]).toMatch(/^txr_test_/);
    expect(params.shipping_options[0].shipping_rate_data.fixed_amount.amount).toBe("490");
    expect(params.metadata.snapshot_id).toMatch(/^[0-9a-f-]{36}$/);

    // "Pay": the fake sends the signed webhook, then returns to the success page.
    await page.getByRole("button", { name: "Testzahlung abschließen" }).click();
    await page.waitForURL(/\/checkout\/erfolg\?session_id=cs_test_/);
    await expect(page.getByTestId("order-confirmation")).toContainText(/HH-\d{4}-\d{5}/);
    await expect(page.getByRole("link", { name: /^Warenkorb,/ })).toHaveAccessibleName("Warenkorb, leer");
  });

  test("the cancel page links back to the cart", async ({ page }) => {
    await page.goto("/checkout/abgebrochen");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await page.getByRole("link", { name: "Zurück zum Warenkorb" }).click();
    await expect(page).toHaveURL(/\/warenkorb$/);
  });
});

test.describe("Stripe webhook", () => {
  const event = JSON.stringify({ id: "evt_test_e2e", object: "event", type: "customer.created", data: { object: {} } });

  test("rejects requests without a valid signature", async ({ request }) => {
    expect((await request.post("/api/stripe/webhook", { data: event })).status()).toBe(400);
    const forged = new Stripe("sk_test_fake").webhooks.generateTestHeaderString({
      payload: event,
      secret: "whsec_wrong",
    });
    const response = await request.post("/api/stripe/webhook", {
      data: event,
      headers: { "stripe-signature": forged, "content-type": "application/json" },
    });
    expect(response.status()).toBe(400);
  });

  test("accepts signed events and ignores unrelated ones", async ({ request }) => {
    const signature = new Stripe("sk_test_fake").webhooks.generateTestHeaderString({
      payload: event,
      secret: e2eStripe.webhookSecret,
    });
    const response = await request.post("/api/stripe/webhook", {
      data: event,
      headers: { "stripe-signature": signature, "content-type": "application/json" },
    });
    expect(response.status()).toBe(200);
    expect(await response.json()).toEqual({ received: true, outcome: "ignored" });
  });
});

test.describe("name preview", () => {
  test.beforeEach(async ({ page }) => prepare(page));

  test("draws the poster with the entered names", async ({ page, isMobile }) => {
    test.skip(isMobile, "one visual baseline is enough");
    await page.goto("/produkt/dein-name-in-zwei-schriften");
    await page.getByLabel(/Name in lateinischer Schrift/).fill("Amina");
    await page.getByLabel(/Name in arabischer Schrift/).fill("أمينة");
    const preview = page.getByTestId("name-preview");
    await expect(preview).toHaveAttribute("aria-label", /أمينة/);
    await expect(preview).toHaveAttribute("data-ready", "true");
    await expect(preview).toHaveScreenshot("name-preview-amina.png", { maxDiffPixelRatio: 0.01 });
  });
});
