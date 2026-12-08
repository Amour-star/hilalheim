"use client";

import { ShoppingBag } from "lucide-react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { useCartCount } from "@/stores/cart";

export function CartLink() {
  const t = useTranslations("Header");
  const count = useCartCount();

  return (
    <Link
      href="/warenkorb"
      className="relative inline-flex size-11 items-center justify-center rounded-lg text-night hover:bg-sand"
      aria-label={t("cartWithCount", { count })}
    >
      <ShoppingBag aria-hidden className="size-6" />
      {count > 0 && (
        <span
          aria-hidden
          className="absolute end-1 top-1 inline-flex min-w-5 items-center justify-center rounded-full bg-night px-1 text-[0.7rem] font-semibold leading-5 text-linen"
        >
          {count > 99 ? "99+" : count}
        </span>
      )}
    </Link>
  );
}
