"use client";

import Image from "next/image";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { cn } from "@/lib/utils";
import { ProductPlaceholder } from "./product-placeholder";

export type GalleryImage = { url: string; alt: string };

export function ProductGallery({ images, placeholderText }: { images: GalleryImage[]; placeholderText: string }) {
  const t = useTranslations("Product");
  const [active, setActive] = useState(0);
  const current = images[active];

  return (
    <section aria-label={t("gallery")} className="flex flex-col gap-3">
      <div className="relative aspect-[4/5] overflow-hidden rounded-lg bg-linen">
        {current ? (
          <Image
            key={current.url}
            src={current.url}
            alt={current.alt}
            fill
            priority
            sizes="(min-width: 768px) 50vw, 100vw"
            className="object-cover"
          />
        ) : (
          <ProductPlaceholder arabicText={placeholderText} />
        )}
      </div>
      {images.length > 1 && (
        <ul className="grid grid-cols-5 gap-2">
          {images.map((image, index) => (
            <li key={image.url}>
              <button
                type="button"
                onClick={() => setActive(index)}
                aria-current={index === active ? "true" : undefined}
                aria-label={t("showImage", { index: index + 1 })}
                className={cn(
                  "relative block aspect-square w-full overflow-hidden rounded-md bg-linen ring-offset-2 ring-offset-sand",
                  index === active ? "ring-2 ring-night" : "opacity-80 hover:opacity-100",
                )}
              >
                <Image src={image.url} alt="" fill sizes="96px" className="object-cover" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
