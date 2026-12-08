"use client";

import { useLocale, useTranslations } from "next-intl";
import { locales } from "@/i18n/config";
import { Link, usePathname } from "@/i18n/navigation";
import { cn } from "@/lib/utils";

/** Links to the same page in every language. Shop slugs are the same in all locales. */
export function LocaleSwitcher({ className }: { className?: string }) {
  const t = useTranslations("LocaleSwitcher");
  const current = useLocale();
  const pathname = usePathname();

  return (
    <nav aria-label={t("label")} className={cn("flex items-center gap-1 text-sm", className)}>
      {locales.map((locale) => {
        const active = locale === current;
        return (
          <Link
            key={locale}
            // pathname is the current path without locale prefix
            href={pathname}
            locale={locale}
            lang={locale}
            hrefLang={locale}
            aria-current={active ? "true" : undefined}
            className={cn(
              "rounded-md px-2 py-1 transition-colors hover:bg-sand",
              active
                ? "font-semibold text-night underline decoration-gold decoration-2 underline-offset-4"
                : "text-night/75",
            )}
          >
            {t(locale)}
          </Link>
        );
      })}
    </nav>
  );
}
