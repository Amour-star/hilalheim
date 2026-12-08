import "server-only";
import type { Json } from "@/lib/supabase/types";
import { createPublicClient } from "@/lib/supabase/public";
import { publicImageUrl } from "@/lib/supabase/storage";
import {
  parsePersonalizationConfig,
  validatePersonalization,
  type PersonalizationField,
  type PersonalizationValues,
} from "@/lib/validation/personalization";
import { MAX_QUANTITY_PER_LINE, cartInputSchema, type CartLineInput } from "./schema";

export type ValidatedCartLine = {
  lineId: string;
  variantId: string;
  productId: string;
  productSlug: string;
  title: Json;
  variantName: Json;
  sku: string;
  imageUrl: string | null;
  imageAlt: Json | null;
  deliveryTimeText: Json;
  unitPriceCents: number;
  compareAtPriceCents: number | null;
  currency: string;
  quantity: number;
  maxQuantity: number;
  stock: number | null;
  fulfillmentProvider: "self" | "gelato";
  providerProductUid: string | null;
  isPersonalized: boolean;
  personalizationFields: PersonalizationField[];
  personalization: PersonalizationValues;
};

export type CartIssue =
  | { lineId: string; type: "unavailable" }
  | { lineId: string; type: "outOfStock" }
  | { lineId: string; type: "quantityReduced"; quantity: number }
  | { lineId: string; type: "personalizationInvalid" };

export type CartValidationResult = { lines: ValidatedCartLine[]; issues: CartIssue[] };

type VariantRow = {
  id: string;
  sku: string;
  name: Json;
  price_cents: number;
  compare_at_price_cents: number | null;
  currency: string;
  stock: number | null;
  is_active: boolean;
  fulfillment_provider: "self" | "gelato";
  provider_product_uid: string | null;
  product: {
    id: string;
    slug: string;
    title: Json;
    delivery_time_text: Json;
    is_personalized: boolean;
    personalization_config: Json;
    images: { storage_path: string; alt: Json; sort_order: number }[];
  } | null;
};

/**
 * Re-validate a cart against the database. Prices, stock and availability always come from
 * here – never from the client. Variants of hidden/inactive products are invisible through
 * RLS and therefore reported as unavailable.
 */
export async function validateCart(input: unknown): Promise<CartValidationResult> {
  const parsed = cartInputSchema.safeParse(input);
  if (!parsed.success) return { lines: [], issues: [] };
  const cart: CartLineInput[] = parsed.data;
  if (cart.length === 0) return { lines: [], issues: [] };

  const variantIds = [...new Set(cart.map((l) => l.variantId))];
  const { data, error } = await createPublicClient()
    .from("product_variants")
    .select(
      `id, sku, name, price_cents, compare_at_price_cents, currency, stock, is_active,
       fulfillment_provider, provider_product_uid,
       product:products ( id, slug, title, delivery_time_text, is_personalized, personalization_config,
         images:product_images ( storage_path, alt, sort_order ) )`,
    )
    .in("id", variantIds)
    .returns<VariantRow[]>();

  if (error) throw new Error(`Warenkorb konnte nicht geprüft werden: ${error.message}`);
  const variants = new Map(data.map((v) => [v.id, v]));

  const lines: ValidatedCartLine[] = [];
  const issues: CartIssue[] = [];
  // Stock is shared by all lines of the same variant (e.g. two differently personalised kits).
  const remainingStock = new Map<string, number | null>(data.map((v) => [v.id, v.stock]));

  for (const line of cart) {
    const variant = variants.get(line.variantId);
    if (!variant || !variant.is_active || !variant.product) {
      issues.push({ lineId: line.lineId, type: "unavailable" });
      continue;
    }
    const product = variant.product;

    const fields = product.is_personalized ? parsePersonalizationConfig(product.personalization_config) : [];
    const personalization = validatePersonalization(fields, line.personalization ?? {});
    if (!personalization.ok) {
      issues.push({ lineId: line.lineId, type: "personalizationInvalid" });
      continue;
    }

    const stockLeft = remainingStock.get(variant.id) ?? null;
    if (stockLeft !== null && stockLeft <= 0) {
      issues.push({ lineId: line.lineId, type: "outOfStock" });
      continue;
    }
    const maxQuantity = Math.min(MAX_QUANTITY_PER_LINE, stockLeft ?? MAX_QUANTITY_PER_LINE);
    const quantity = Math.min(line.quantity, maxQuantity);
    if (quantity < line.quantity) issues.push({ lineId: line.lineId, type: "quantityReduced", quantity });
    if (stockLeft !== null) remainingStock.set(variant.id, stockLeft - quantity);

    const image = [...product.images].sort((a, b) => a.sort_order - b.sort_order)[0];
    lines.push({
      lineId: line.lineId,
      variantId: variant.id,
      productId: product.id,
      productSlug: product.slug,
      title: product.title,
      variantName: variant.name,
      sku: variant.sku,
      imageUrl: publicImageUrl(image?.storage_path),
      imageAlt: image?.alt ?? null,
      deliveryTimeText: product.delivery_time_text,
      unitPriceCents: variant.price_cents,
      compareAtPriceCents: variant.compare_at_price_cents,
      currency: variant.currency,
      quantity,
      maxQuantity,
      stock: variant.stock,
      fulfillmentProvider: variant.fulfillment_provider,
      providerProductUid: variant.provider_product_uid,
      isPersonalized: product.is_personalized,
      personalizationFields: fields,
      personalization: personalization.values,
    });
  }

  return { lines, issues };
}
