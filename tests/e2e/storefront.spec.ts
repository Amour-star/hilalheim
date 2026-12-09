import { expect, test, type Page } from "@playwright/test";

/** Accept the essential-only consent up front so the banner does not cover buttons. */
async function skipConsent(page: Page) {
  await page.addInitScript(() => {
    localStorage.setItem(
      "hh-consent",
      JSON.stringify({ necessary: true, analytics: false, decidedAt: new Date().toISOString(), version: 1 }),
    );
  });
}

const cartLink = (page: Page) => page.getByRole("link", { name: /^Warenkorb,/ });

test.describe("shop & categories", () => {
  test.beforeEach(async ({ page }) => skipConsent(page));

  test("shop lists products with price, VAT and shipping notes", async ({ page }) => {
    await page.goto("/shop");
    await expect(page.getByRole("heading", { level: 1, name: "Alle Produkte" })).toBeVisible();
    const card = page.getByRole("listitem").filter({ hasText: "Eidi-Umschläge Set" });
    await expect(card).toContainText("12,90 €");
    await expect(card).toContainText("inkl. 19 % MwSt.");
    await expect(card).toContainText("zzgl. Versand");
  });

  test("sorting by price reorders the list", async ({ page }) => {
    await page.goto("/shop");
    // The select submits on change once React has hydrated it.
    await page.waitForFunction(() => {
      const select = document.querySelector('select[name="sort"]');
      return Boolean(select && Object.keys(select).some((key) => key.startsWith("__reactProps")));
    });
    await page.getByLabel("Sortieren").selectOption("price-asc");
    await expect(page).toHaveURL(/sort=price-asc/);
    const titles = page.locator("main ul > li h3");
    await expect(titles.first()).toHaveText("Eidi-Umschläge Set");
    await expect(titles.nth(1)).toHaveText(/Familienkalender/);

    await page.goto("/shop?sort=price-desc");
    await expect(titles.last()).toHaveText("Eidi-Umschläge Set");
  });

  test("category page shows its products", async ({ page }) => {
    await page.goto("/kategorie/wandkunst");
    await expect(page.getByRole("heading", { level: 1, name: "Wandkunst" })).toBeVisible();
    await expect(page.getByRole("link", { name: /Sukoon Wandkunst/ })).toBeVisible();
    await expect(page.getByRole("link", { name: /Eidi-Umschläge/ })).toHaveCount(0);
  });

  test("home shows featured and seasonal sections", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 2, name: "Ausgewählt für dich" })).toBeVisible();
    await expect(page.getByRole("heading", { level: 2, name: "Für Ramadan" })).toBeVisible();
    await expect(page.getByRole("heading", { level: 2, name: "Für Eid" })).toBeVisible();
  });
});

test.describe("product page", () => {
  test.beforeEach(async ({ page }) => skipConsent(page));

  test("shows price, delivery, shipping, GPSR block and Product JSON-LD", async ({ page }) => {
    await page.goto("/produkt/sukoon-wandkunst");
    await expect(page.getByRole("heading", { level: 1, name: "Sukoon Wandkunst" })).toBeVisible();
    const main = page.getByRole("main");
    await expect(main).toContainText("34,90 €");
    await expect(main).toContainText("inkl. 19 % MwSt.");
    await expect(main).toContainText("Versand 4,90 €, ab 49,00 € kostenlos");
    await expect(main).toContainText("Lieferzeit:");
    await expect(page.getByText("Produktsicherheit")).toBeVisible();

    // Switching the variant updates the price.
    await page.getByRole("radio", { name: /gerahmt/ }).check();
    await expect(main).toContainText("69,90 €");

    const jsonLd = await page.locator('script[type="application/ld+json"]').first().textContent();
    const data = JSON.parse(jsonLd ?? "{}");
    expect(data["@type"]).toBe("Product");
    expect(data.offers.length ?? 1).toBeGreaterThan(0);
  });

  test("Arabic product page renders right-to-left", async ({ page }) => {
    await page.goto("/ar/produkt/sukoon-wandkunst");
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
    await expect(page.getByRole("button", { name: "أضف إلى السلة" })).toBeVisible();
  });
});

test.describe("personalisation & cart", () => {
  test.beforeEach(async ({ page }) => skipConsent(page));

  test("validates the Arabic name and adds the personalised item", async ({ page }) => {
    await page.goto("/produkt/dein-name-in-zwei-schriften");
    const latin = page.getByLabel(/Name in lateinischer Schrift/);
    const arabic = page.getByLabel(/Name in arabischer Schrift/);
    const add = page.getByRole("button", { name: "In den Warenkorb" });

    await add.click();
    await expect(page.getByText("Bitte ausfüllen.")).toHaveCount(2);
    await expect(latin).toBeFocused();

    await latin.fill("Amira");
    await arabic.fill("Amira");
    await add.click();
    await expect(page.getByText("Bitte nur arabische Buchstaben verwenden.")).toBeVisible();
    await expect(arabic).toHaveAttribute("aria-invalid", "true");

    await arabic.fill("أَمِيرة");
    await add.click();
    await expect(page.getByText("Zum Warenkorb hinzugefügt")).toBeVisible();
    await expect(cartLink(page)).toHaveAccessibleName("Warenkorb, 1 Artikel");

    await page.goto("/warenkorb");
    const main = page.getByRole("main");
    await expect(main).toContainText("Dein Name in zwei Schriften");
    await expect(main).toContainText("Amira");
    await expect(main).toContainText("أَمِيرة");
    await expect(main).toContainText("29,90 €"); // subtotal
    await expect(main).toContainText("4,90 €"); // shipping
    await expect(main).toContainText("34,80 €"); // total
    await expect(main).toContainText("Noch 19,10 € bis zum kostenlosen Versand.");
  });

  test("the cart is re-validated against the server", async ({ page }) => {
    await page.goto("/produkt/eidi-umschlaege-set");
    await page.getByRole("button", { name: "In den Warenkorb" }).click();
    await expect(cartLink(page)).toHaveAccessibleName("Warenkorb, 1 Artikel");

    // Tamper with the stored cart: absurd quantity and an unknown variant.
    await page.evaluate(() => {
      const stored = JSON.parse(localStorage.getItem("hh-cart") ?? "{}");
      stored.state.lines[0].quantity = 50;
      stored.state.lines.push({ lineId: "fake", variantId: "00000000-0000-4000-8000-000000000000", quantity: 1 });
      localStorage.setItem("hh-cart", JSON.stringify(stored));
    });

    await page.goto("/warenkorb");
    await expect(page.getByText("nicht mehr verfügbar und wurde entfernt")).toBeVisible();
    await expect(page.getByText("an den verfügbaren Bestand angepasst (20)")).toBeVisible();
    await expect(cartLink(page)).toHaveAccessibleName("Warenkorb, 20 Artikel");
    await expect(page.getByRole("main")).toContainText("258,00 €"); // 20 × 12,90 €, free shipping
    await expect(page.getByRole("main")).toContainText("Dein Versand ist kostenlos.");
  });

  test("quantity can be changed and the line removed", async ({ page }) => {
    await page.goto("/produkt/eidi-umschlaege-set");
    await page.getByRole("button", { name: "In den Warenkorb" }).click();
    await page.goto("/warenkorb");
    await page.getByRole("button", { name: "Anzahl erhöhen" }).click();
    await expect(cartLink(page)).toHaveAccessibleName("Warenkorb, 2 Artikel");
    await expect(page.getByRole("main")).toContainText("25,80 €");
    await page.getByRole("button", { name: /entfernen$/ }).click();
    await expect(page.getByText("Dein Warenkorb ist leer.")).toBeVisible();
  });
});

test.describe("legal, consent & newsletter", () => {
  for (const [path, heading] of [
    ["/impressum", "Impressum"],
    ["/datenschutz", "Datenschutzerklärung"],
    ["/agb", "Allgemeine Geschäftsbedingungen"],
    ["/widerruf", "Widerrufsbelehrung"],
    ["/versand-und-zahlung", "Versand und Zahlung"],
  ] as const) {
    test(`legal page ${path} renders the placeholder text`, async ({ page }) => {
      await skipConsent(page);
      await page.goto(path);
      await expect(page.getByRole("heading", { level: 1, name: heading })).toBeVisible();
      await expect(page.getByRole("main")).toContainText("TODO");
    });
  }

  test("consent banner: nothing decided by default, choice persists and can be reopened", async ({ page }) => {
    await page.goto("/");
    const banner = page.getByRole("region", { name: "Datenschutz-Einstellungen" });
    await expect(banner).toBeVisible();
    await banner.getByRole("button", { name: "Nur notwendige" }).click();
    await expect(banner).toBeHidden();
    const stored = await page.evaluate(() => JSON.parse(localStorage.getItem("hh-consent") ?? "null"));
    expect(stored).toMatchObject({ necessary: true, analytics: false });

    await page.reload();
    await expect(banner).toBeHidden();
    await page.getByRole("button", { name: "Cookie-Einstellungen" }).click();
    await expect(banner).toBeVisible();
  });

  test("no cookies are set on a first visit", async ({ page, context }) => {
    await page.goto("/");
    await page.goto("/produkt/sukoon-wandkunst");
    expect(await context.cookies()).toEqual([]);
  });

  test("newsletter sign-up validates and confirms without revealing existing addresses", async ({ page }) => {
    await skipConsent(page);
    // A unique client IP per run keeps the rate limiter out of the way locally.
    await page.setExtraHTTPHeaders({
      "x-forwarded-for": `10.${Date.now() % 255}.${Math.floor(Math.random() * 255)}.1`,
    });
    await page.goto("/");
    const email = page.getByLabel("E-Mail-Adresse");
    await email.fill("keine-adresse");
    await page.getByRole("button", { name: "Anmelden" }).click();
    await expect(page.getByText("Bitte gib eine gültige E-Mail-Adresse ein.")).toBeVisible();

    await email.fill(`e2e+${Date.now()}@example.com`);
    await page.getByRole("button", { name: "Anmelden" }).click();
    await expect(page.getByRole("status").filter({ hasText: "Fast geschafft!" })).toBeVisible();
  });
});

test.describe("SEO files", () => {
  test("robots.txt blocks admin and cart and links the sitemap", async ({ request }) => {
    const body = await (await request.get("/robots.txt")).text();
    expect(body).toContain("Disallow: /admin");
    expect(body).toContain("Disallow: /warenkorb");
    expect(body).toMatch(/Sitemap: .*\/sitemap\.xml/);
  });

  test("sitemap lists products in both languages with hreflang", async ({ request }) => {
    const response = await request.get("/sitemap.xml");
    expect(response.ok()).toBe(true);
    const body = await response.text();
    expect(body).toContain("/produkt/sukoon-wandkunst</loc>");
    expect(body).toContain("/ar/produkt/sukoon-wandkunst</loc>");
    expect(body).toContain('hreflang="x-default"');
    expect(body).not.toContain("/warenkorb");
  });

  test("share image is generated", async ({ request }) => {
    const response = await request.get("/opengraph-image");
    expect(response.headers()["content-type"]).toBe("image/png");
  });
});
