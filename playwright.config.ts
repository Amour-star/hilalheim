import { defineConfig, devices } from "@playwright/test";

const port = Number(process.env.PORT ?? 3000);
const baseURL = process.env.E2E_BASE_URL ?? `http://localhost:${port}`;
const fakeStripePort = 12111;

/** Checkout runs against a local fake Stripe API (tests/e2e/fake-stripe.mjs): no Stripe key needed. */
export const e2eStripe = {
  apiUrl: `http://127.0.0.1:${fakeStripePort}`,
  webhookSecret: "whsec_test_e2e",
};

/**
 * E2E tests run against a production build with local Supabase (`pnpm db:start`).
 * Start manually with `pnpm build && pnpm start`, or let Playwright start it.
 */
export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? "github" : "list",
  use: {
    baseURL,
    trace: "off",
    // Optional: use a pre-installed Chromium instead of `pnpm exec playwright install`.
    launchOptions: process.env.PLAYWRIGHT_CHROMIUM_PATH
      ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM_PATH }
      : undefined,
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    { name: "mobile", use: { ...devices["Pixel 7"] } },
  ],
  webServer: process.env.E2E_BASE_URL
    ? undefined
    : [
        {
          command: "node tests/e2e/fake-stripe.mjs",
          url: `${e2eStripe.apiUrl}/__health`,
          reuseExistingServer: true,
          env: {
            FAKE_STRIPE_PORT: String(fakeStripePort),
            FAKE_STRIPE_WEBHOOK_URL: `${baseURL}/api/stripe/webhook`,
            STRIPE_WEBHOOK_SECRET: e2eStripe.webhookSecret,
          },
        },
        {
          command: `pnpm start -p ${port}`,
          url: baseURL,
          reuseExistingServer: true,
          timeout: 60_000,
          env: {
            STRIPE_SECRET_KEY: "sk_test_fake",
            STRIPE_WEBHOOK_SECRET: e2eStripe.webhookSecret,
            STRIPE_API_URL: e2eStripe.apiUrl,
            EMAIL_MODE: "log",
          },
        },
      ],
});
