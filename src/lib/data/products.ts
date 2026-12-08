import { cacheLife, cacheTag } from "next/cache";
import { createPublicClient } from "@/lib/supabase/public";
import type { Json, Tables } from "@/lib/supabase/types";
import { lowestPrice } from "@/lib/pricing";
import { parsePersonalizationConfig, type PersonalizationField } from "@/lib/validation/personalization";
import { cacheTags } from "./cache-tags";

/**
 * Storefront product reads. RLS already limits results to active products inside their
 * visibility window and to active variants. Cached per tag; `cacheLife("hours")` makes
 * visibility windows (visible_from / visible_until) take effect without an admin save.
 */

export type ProductImage = { storage_path: string; alt: Json; sort_order: number };

export type ProductCardData = {
  id: string;
  slug: string;
  title: Json;
  subtitle: Json;
  isFeatured: boolean;
  seasonTag: string | null;
  createdAt: string;
  /** Created within the last 30 days ("Neu" badge). */
  isNew: boolean;
  categorySlug: string | null;
  deliveryTimeText: Json;
  isPersonalized: boolean;
  image: ProductImage | null;
  priceCents: number;
  compareAtPriceCents: number | null;
  currency: string;
  hasPriceRange: boolean;
  inStock: boolean;
};

const cardSelect = `
  id, slug, title, subtitle, is_featured, season_tag, created_at, delivery_time_text, is_personalized,
  category:categories ( slug ),
  images:product_images ( storage_path, alt, sort_order ),
  variants:product_variants ( price_cents, compare_at_price_cents, currency, stock )
` as const;

type CardRow = {
  id: string;
  slug: string;
  title: Json;
  subtitle: Json;
  is_featured: boolean;
  season_tag: string | null;
  created_at: string;
  delivery_time_text: Json;
  is_personalized: boolean;
  category: { slug: string } | null;
  images: ProductImage[];
  variants: { price_cents: number; compare_at_price_cents: number | null; currency: string; stock: number | null }[];
};

const NEW_FOR_MS = 30 * 24 * 60 * 60 * 1000;

function toCard(row: CardRow, now: number): ProductCardData | null {
  const cheapest = lowestPrice(row.variants);
  if (!cheapest) return null; // a product without purchasable variants is not shown
  const image = [...row.images].sort((a, b) => a.sort_order - b.sort_order)[0] ?? null;
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    subtitle: row.subtitle,
    isFeatured: row.is_featured,
    seasonTag: row.season_tag,
    createdAt: row.created_at,
    isNew: now - new Date(row.created_at).getTime() < NEW_FOR_MS,
    categorySlug: row.category?.slug ?? null,
    deliveryTimeText: row.delivery_time_text,
    isPersonalized: row.is_personalized,
    image,
    priceCents: cheapest.price_cents,
    compareAtPriceCents:
      cheapest.compare_at_price_cents && cheapest.compare_at_price_cents > cheapest.price_cents
        ? cheapest.compare_at_price_cents
        : null,
    currency: cheapest.currency,
    hasPriceRange: new Set(row.variants.map((v) => v.price_cents)).size > 1,
    inStock: row.variants.some((v) => v.stock === null || v.stock > 0),
  };
}

/** All visible products as card data, newest first. */
export async function getProductCards(): Promise<ProductCardData[]> {
  "use cache";
  cacheTag(cacheTags.products);
  cacheLife("hours");

  const { data, error } = await createPublicClient()
    .from("products")
    .select(cardSelect)
    .eq("status", "active")
    .order("created_at", { ascending: false })
    .returns<CardRow[]>();

  if (error) throw new Error(`Produkte konnten nicht geladen werden: ${error.message}`);
  const now = Date.now(); // inside "use cache": evaluated when the cache entry is created
  return data.map((row) => toCard(row, now)).filter((p): p is ProductCardData => p !== null);
}

export type ProductVariant = Pick<
  Tables<"product_variants">,
  "id" | "sku" | "name" | "price_cents" | "compare_at_price_cents" | "currency" | "stock" | "sort_order"
>;

export type ProductDetail = Pick<
  Tables<"products">,
  | "id"
  | "slug"
  | "title"
  | "subtitle"
  | "description"
  | "season_tag"
  | "is_featured"
  | "delivery_time_text"
  | "is_personalized"
  | "gpsr_manufacturer"
  | "gpsr_responsible_person"
  | "gpsr_safety_info"
  | "seo_title"
  | "seo_description"
  | "created_at"
  | "updated_at"
> & {
  category: { slug: string; name: Json } | null;
  images: ProductImage[];
  variants: ProductVariant[];
  personalizationFields: PersonalizationField[];
};

/** One visible product with images and active variants, or null. */
export async function getProductBySlug(slug: string): Promise<ProductDetail | null> {
  "use cache";
  cacheTag(cacheTags.products, cacheTags.product(slug));
  cacheLife("hours");

  const { data, error } = await createPublicClient()
    .from("products")
    .select(
      `id, slug, title, subtitle, description, season_tag, is_featured, delivery_time_text, is_personalized,
       personalization_config, gpsr_manufacturer, gpsr_responsible_person, gpsr_safety_info,
       seo_title, seo_description, created_at, updated_at,
       category:categories ( slug, name ),
       images:product_images ( storage_path, alt, sort_order ),
       variants:product_variants ( id, sku, name, price_cents, compare_at_price_cents, currency, stock, sort_order )`,
    )
    .eq("slug", slug)
    .eq("status", "active")
    .maybeSingle();

  if (error) throw new Error(`Produkt konnte nicht geladen werden: ${error.message}`);
  if (!data || data.variants.length === 0) return null;

  const { personalization_config, ...rest } = data;
  return {
    ...rest,
    images: [...data.images].sort((a, b) => a.sort_order - b.sort_order),
    variants: [...data.variants].sort((a, b) => a.sort_order - b.sort_order),
    personalizationFields: data.is_personalized ? parsePersonalizationConfig(personalization_config) : [],
  };
}

/** Slugs of all visible products (static generation and sitemap). */
export async function getProductSlugs(): Promise<{ slug: string; updatedAt: string }[]> {
  "use cache";
  cacheTag(cacheTags.products);
  cacheLife("hours");

  const { data, error } = await createPublicClient().from("products").select("slug, updated_at").eq("status", "active");
  if (error) throw new Error(`Produkte konnten nicht geladen werden: ${error.message}`);
  return data.map((p) => ({ slug: p.slug, updatedAt: p.updated_at }));
}
