import { cacheLife, cacheTag } from "next/cache";
import { createPublicClient } from "@/lib/supabase/public";
import type { Tables } from "@/lib/supabase/types";
import { pickShippingRate } from "@/lib/pricing";
import { cacheTags } from "./cache-tags";

export type ShippingRate = Pick<
  Tables<"shipping_rates">,
  "id" | "name" | "price_cents" | "free_from_cents" | "countries" | "min_days" | "max_days" | "sort_order"
>;

/** Active shipping rates in display order. */
export async function getShippingRates(): Promise<ShippingRate[]> {
  "use cache";
  cacheTag(cacheTags.shipping);
  cacheLife("max");

  const { data, error } = await createPublicClient()
    .from("shipping_rates")
    .select("id, name, price_cents, free_from_cents, countries, min_days, max_days, sort_order")
    .eq("is_active", true)
    .order("sort_order");

  if (error) throw new Error(`Versandarten konnten nicht geladen werden: ${error.message}`);
  return data;
}

/** The rate shown on product and cart pages (shipping within Germany). */
export async function getDefaultShippingRate(): Promise<ShippingRate | undefined> {
  return pickShippingRate(await getShippingRates(), "DE");
}
