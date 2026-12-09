import { z } from "zod";

/**
 * One cart line as validated and priced on the server when the Checkout Session is created.
 * Stored in `checkout_snapshots.items`; the webhook builds order items from it.
 */
export const snapshotItemSchema = z.object({
  lineId: z.string(),
  productId: z.uuid(),
  variantId: z.uuid(),
  productSlug: z.string(),
  sku: z.string(),
  title: z.record(z.string(), z.string()),
  variantName: z.record(z.string(), z.string()),
  deliveryTimeText: z.record(z.string(), z.string()),
  unitPriceCents: z.number().int().nonnegative(),
  quantity: z.number().int().positive(),
  fulfillmentProvider: z.enum(["self", "gelato"]),
  providerProductUid: z.string().nullable(),
  personalization: z.record(z.string(), z.string()).nullable(),
  /** Field labels at order time, for emails and packing lists. */
  personalizationLabels: z.record(z.string(), z.record(z.string(), z.string())).nullable(),
});

export type SnapshotItem = z.infer<typeof snapshotItemSchema>;
export const snapshotItemsSchema = z.array(snapshotItemSchema).min(1);

/** Translated jsonb text as a plain string map (drops anything that is not a string). */
export function toTextMap(value: unknown): Record<string, string> {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  return Object.fromEntries(Object.entries(value).filter((e): e is [string, string] => typeof e[1] === "string"));
}
