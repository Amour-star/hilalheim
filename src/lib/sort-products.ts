export const sortOptions = ["recommended", "newest", "price-asc", "price-desc"] as const;
export type SortOption = (typeof sortOptions)[number];

export function parseSort(value: unknown): SortOption {
  return typeof value === "string" && (sortOptions as readonly string[]).includes(value)
    ? (value as SortOption)
    : "recommended";
}

type Sortable = { isFeatured: boolean; createdAt: string; priceCents: number; inStock: boolean; slug: string };

/** Sort product cards. "recommended": in stock first, then featured, then newest. */
export function sortProducts<T extends Sortable>(products: T[], sort: SortOption): T[] {
  const byNewest = (a: T, b: T) => b.createdAt.localeCompare(a.createdAt) || a.slug.localeCompare(b.slug);
  const sorted = [...products];
  switch (sort) {
    case "newest":
      return sorted.sort(byNewest);
    case "price-asc":
      return sorted.sort((a, b) => a.priceCents - b.priceCents || byNewest(a, b));
    case "price-desc":
      return sorted.sort((a, b) => b.priceCents - a.priceCents || byNewest(a, b));
    default:
      return sorted.sort(
        (a, b) =>
          Number(b.inStock) - Number(a.inStock) || Number(b.isFeatured) - Number(a.isFeatured) || byNewest(a, b),
      );
  }
}
