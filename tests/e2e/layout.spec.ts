import { expect, test } from "@playwright/test";

test.describe("layout & i18n", () => {
  test("German is the default locale without URL prefix", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("html")).toHaveAttribute("lang", "de");
    await expect(page.locator("html")).toHaveAttribute("dir", "ltr");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.getByRole("contentinfo")).toContainText("Impressum");
  });

  test("/de redirects to the unprefixed URL", async ({ page }) => {
    await page.goto("/de");
    await expect(page).toHaveURL(/\/$/);
  });

  test("Arabic renders right-to-left", async ({ page }) => {
    await page.goto("/ar");
    await expect(page.locator("html")).toHaveAttribute("lang", "ar");
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
    await expect(page.getByRole("contentinfo")).toContainText("بيانات الناشر");
  });

  test("announcement bar and footer texts come from settings", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByText("Kostenloser Versand ab 49 €")).toBeVisible();
    await expect(page.getByRole("contentinfo")).toContainText("inkl. 19 % MwSt.");
  });

  test("skip link moves focus to the main content", async ({ page, isMobile }) => {
    test.skip(isMobile, "keyboard test runs on desktop");
    await page.goto("/");
    await page.keyboard.press("Tab");
    const skip = page.getByRole("link", { name: "Zum Inhalt springen" });
    await expect(skip).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/#main$/);
  });

  test("unknown pages show the localized 404", async ({ page }) => {
    const response = await page.goto("/ar/gibt-es-nicht");
    expect(response?.status()).toBe(404);
    await expect(page.getByRole("heading", { name: "الصفحة غير موجودة" })).toBeVisible();
  });
});

test.describe("mobile navigation", () => {
  test("menu opens, shows categories and closes with Escape", async ({ page, isMobile }) => {
    test.skip(!isMobile, "mobile only");
    await page.goto("/");
    const toggle = page.getByRole("button", { name: "Menü öffnen" });
    const panel = page.locator(`[id="${await toggle.getAttribute("aria-controls")}"]`);
    await toggle.click();
    await expect(panel.getByRole("link", { name: "Wandkunst" })).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(panel).toBeHidden();
    await expect(page.getByRole("button", { name: "Menü öffnen" })).toBeFocused();
  });

  test("language switch keeps the page", async ({ page, isMobile }) => {
    test.skip(!isMobile, "mobile only");
    await page.goto("/");
    const toggle = page.getByRole("button", { name: "Menü öffnen" });
    const panel = page.locator(`[id="${await toggle.getAttribute("aria-controls")}"]`);
    await toggle.click();
    await panel.getByRole("link", { name: "العربية" }).click();
    await expect(page).toHaveURL(/\/ar$/);
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  });
});
