import "server-only";
import Stripe from "stripe";
import { serverEnv } from "@/lib/env.server";

let client: Stripe | undefined;

function isProductionDeployment() {
  return process.env.VERCEL_ENV === "production";
}

/**
 * Server-side Stripe client. Outside the production deployment only test keys are accepted,
 * so development and preview deployments can never charge real money.
 */
export function getStripe(): Stripe {
  if (client) return client;
  const { STRIPE_SECRET_KEY } = serverEnv();
  if (!STRIPE_SECRET_KEY) throw new Error("STRIPE_SECRET_KEY fehlt.");
  if (STRIPE_SECRET_KEY.startsWith("sk_live_") && !isProductionDeployment()) {
    throw new Error("Live-Schlüssel von Stripe sind nur in der Produktionsumgebung erlaubt.");
  }

  // Tests point the SDK at a local fake Stripe API. Ignored in production.
  const apiUrl = !isProductionDeployment() && process.env.STRIPE_API_URL ? new URL(process.env.STRIPE_API_URL) : null;

  client = new Stripe(STRIPE_SECRET_KEY, {
    appInfo: { name: "Hilal & Heim" },
    maxNetworkRetries: 2,
    ...(apiUrl
      ? { host: apiUrl.hostname, port: apiUrl.port, protocol: apiUrl.protocol.replace(":", "") as "http" | "https" }
      : {}),
  });
  return client;
}

const TAX_RATE_KEY = "hh-vat-inclusive";
const taxRateIds = new Map<number, string>();

/**
 * The manual, inclusive VAT tax rate used on line items (no Stripe Tax). Looked up by metadata
 * and created once if it does not exist yet; cached per process.
 */
export async function getInclusiveVatTaxRateId(percentage: number): Promise<string> {
  const cached = taxRateIds.get(percentage);
  if (cached) return cached;

  const stripe = getStripe();
  for await (const rate of stripe.taxRates.list({ active: true, inclusive: true, limit: 100 })) {
    if (rate.metadata?.key === TAX_RATE_KEY && rate.percentage === percentage && rate.country === "DE") {
      taxRateIds.set(percentage, rate.id);
      return rate.id;
    }
  }

  const created = await stripe.taxRates.create(
    {
      display_name: "MwSt.",
      description: `Umsatzsteuer ${percentage} % (inkl.)`,
      percentage,
      inclusive: true,
      country: "DE",
      jurisdiction: "DE",
      tax_type: "vat",
      metadata: { key: TAX_RATE_KEY },
    },
    { idempotencyKey: `${TAX_RATE_KEY}-${percentage}` },
  );
  taxRateIds.set(percentage, created.id);
  return created.id;
}
