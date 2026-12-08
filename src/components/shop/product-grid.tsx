import type { ProductCardData } from "@/lib/data/products";
import type { VatMode } from "@/lib/validation/settings";
import { ProductCard } from "./product-card";

export function ProductGrid({
  products,
  vatMode,
  vatRate,
  headingLevel = 3,
  priorityCount = 0,
}: {
  products: ProductCardData[];
  vatMode: VatMode;
  vatRate: number;
  headingLevel?: 2 | 3;
  priorityCount?: number;
}) {
  return (
    <ul className="grid grid-cols-2 gap-x-4 gap-y-10 sm:grid-cols-3 lg:grid-cols-4 lg:gap-x-6">
      {products.map((product, i) => (
        <li key={product.id} className="flex">
          <ProductCard
            product={product}
            vatMode={vatMode}
            vatRate={vatRate}
            headingLevel={headingLevel}
            priority={i < priorityCount}
          />
        </li>
      ))}
    </ul>
  );
}
