/**
 * Cache tags for `"use cache"` data. Admin saves call `revalidateTag(tag, "max")`
 * with these so the storefront updates without a redeploy.
 */
export const cacheTags = {
  settings: "settings",
  categories: "categories",
  products: "products",
  product: (slug: string) => `product:${slug}`,
  shipping: "shipping-rates",
} as const;
