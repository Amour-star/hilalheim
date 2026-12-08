import { describe, expect, it } from "vitest";
import { parseSort, sortProducts } from "@/lib/sort-products";

const p = (slug: string, priceCents: number, createdAt: string, isFeatured = false, inStock = true) => ({
  slug,
  priceCents,
  createdAt,
  isFeatured,
  inStock,
});

const products = [
  p("a", 2990, "2026-01-01", false),
  p("b", 1290, "2026-03-01", true),
  p("c", 6990, "2026-02-01", false),
  p("d", 500, "2026-04-01", true, false),
];

describe("sortProducts()", () => {
  it("recommended: in stock, then featured, then newest", () => {
    expect(sortProducts(products, "recommended").map((x) => x.slug)).toEqual(["b", "c", "a", "d"]);
  });

  it("sorts by price", () => {
    expect(sortProducts(products, "price-asc").map((x) => x.slug)).toEqual(["d", "b", "a", "c"]);
    expect(sortProducts(products, "price-desc").map((x) => x.slug)).toEqual(["c", "a", "b", "d"]);
  });

  it("sorts by newest", () => {
    expect(sortProducts(products, "newest").map((x) => x.slug)).toEqual(["d", "b", "c", "a"]);
  });

  it("does not mutate the input", () => {
    const copy = [...products];
    sortProducts(products, "price-asc");
    expect(products).toEqual(copy);
  });
});

describe("parseSort()", () => {
  it("falls back to recommended", () => {
    expect(parseSort("price-asc")).toBe("price-asc");
    expect(parseSort("drop table")).toBe("recommended");
    expect(parseSort(undefined)).toBe("recommended");
    expect(parseSort(["newest"])).toBe("recommended");
  });
});
