import { Suspense } from "react";
import { useTranslations } from "next-intl";
import type { ProductCardData } from "@/lib/data/products";
import { parseSort, sortProducts, type SortOption } from "@/lib/sort-products";
import type { VatMode } from "@/lib/validation/settings";
import { ProductGrid } from "./product-grid";
import { SortSelect } from "./sort-select";

type ListingProps = { products: ProductCardData[]; vatMode: VatMode; vatRate: number };

function Listing({ products, vatMode, vatRate, sort }: ListingProps & { sort: SortOption }) {
  const t = useTranslations("Shop");
  if (products.length === 0) return <p className="py-16 text-center text-night/75">{t("empty")}</p>;

  return (
    <>
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <p className="text-sm text-night/75" aria-live="polite">
          {t("count", { count: products.length })}
        </p>
        <SortSelect value={sort} />
      </div>
      <ProductGrid products={sortProducts(products, sort)} vatMode={vatMode} vatRate={vatRate} priorityCount={4} />
    </>
  );
}

async function SortedListing({ searchParams, ...props }: ListingProps & { searchParams: Promise<{ sort?: unknown }> }) {
  const { sort } = await searchParams;
  return <Listing {...props} sort={parseSort(sort)} />;
}

/**
 * Product list with sorting. The default order is part of the static shell; the sorted
 * version streams in when `?sort=` is present (search params are request data).
 */
export function ProductListing(props: ListingProps & { searchParams: Promise<{ sort?: unknown }> }) {
  return (
    <Suspense fallback={<Listing {...props} sort="recommended" />}>
      <SortedListing {...props} />
    </Suspense>
  );
}
