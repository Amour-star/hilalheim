import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import { Badge } from "@/components/ui/badge";
import { Link } from "@/i18n/navigation";
import type { ProductCardData } from "@/lib/data/products";
import { tr } from "@/lib/i18n-text";
import { publicImageUrl } from "@/lib/supabase/storage";
import type { VatMode } from "@/lib/validation/settings";
import { Price } from "./price";
import { PriceNote } from "./price-note";
import { ProductPlaceholder } from "./product-placeholder";

export function ProductCard({
  product,
  vatMode,
  vatRate,
  priority = false,
  headingLevel = 3,
}: {
  product: ProductCardData;
  vatMode: VatMode;
  vatRate: number;
  priority?: boolean;
  headingLevel?: 2 | 3;
}) {
  const t = useTranslations("Product");
  const locale = useLocale();
  const title = tr(product.title, locale);
  const subtitle = tr(product.subtitle, locale);
  const delivery = tr(product.deliveryTimeText, locale);
  const imageUrl = publicImageUrl(product.image?.storage_path);
  const Heading = `h${headingLevel}` as const;

  return (
    <article className="group relative flex flex-col">
      <div className="relative aspect-[4/5] overflow-hidden rounded-lg bg-linen">
        {imageUrl ? (
          <Image
            src={imageUrl}
            alt={tr(product.image?.alt, locale) || title}
            fill
            priority={priority}
            sizes="(min-width: 1024px) 25vw, (min-width: 640px) 33vw, 50vw"
            className="object-cover transition-transform duration-500 group-hover:scale-[1.02]"
          />
        ) : (
          <ProductPlaceholder arabicText={tr(product.title, "ar")} />
        )}
        <div className="absolute start-3 top-3 flex flex-wrap gap-1.5">
          {product.compareAtPriceCents && <Badge variant="sale">{t("sale")}</Badge>}
          {product.isNew && <Badge variant="new">{t("new")}</Badge>}
          {product.isPersonalized && <Badge variant="muted">{t("personalized")}</Badge>}
        </div>
      </div>

      <div className="mt-4 flex flex-1 flex-col gap-1">
        <Heading className="font-heading text-lg leading-snug">
          {/* The stretched link makes the whole card clickable while keeping one accessible link. */}
          <Link href={`/produkt/${product.slug}`} className="rounded after:absolute after:inset-0 after:content-['']">
            {title}
          </Link>
        </Heading>
        {subtitle && <p className="line-clamp-2 text-sm text-night/75">{subtitle}</p>}
        <div className="mt-auto pt-2">
          {product.inStock ? (
            <Price
              cents={product.priceCents}
              compareAtCents={product.compareAtPriceCents}
              from={product.hasPriceRange}
            />
          ) : (
            <p className="text-lg font-medium text-night/60">{t("soldOut")}</p>
          )}
          <PriceNote vatMode={vatMode} vatRate={vatRate} link={false} />
          {delivery && <p className="text-xs text-night/70">{t("deliveryTime", { time: delivery })}</p>}
        </div>
      </div>
    </article>
  );
}
