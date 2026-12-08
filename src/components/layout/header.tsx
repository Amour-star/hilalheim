import { ShoppingBag } from "lucide-react";
import Image from "next/image";
import { getLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import type { Category } from "@/lib/data/categories";
import type { PublicSettings } from "@/lib/data/settings";
import { tr } from "@/lib/i18n-text";
import { publicImageUrl } from "@/lib/supabase/storage";
import { LocaleSwitcher } from "./locale-switcher";
import { MobileNav, type NavItem } from "./mobile-nav";

export async function Header({ settings, categories }: { settings: PublicSettings; categories: Category[] }) {
  const locale = await getLocale();
  const t = await getTranslations("Header");
  const tCommon = await getTranslations("Common");
  const logoUrl = publicImageUrl(settings.logo_path);

  const items: NavItem[] = [
    { href: "/shop", label: t("shop") },
    ...categories.map((c) => ({ href: `/kategorie/${c.slug}`, label: tr(c.name, locale) })),
  ];

  return (
    <header className="relative border-b border-border bg-linen">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-4 px-4 md:h-20 md:px-6">
        <MobileNav items={items} />

        <Link
          href="/"
          className="flex shrink-0 items-center rounded-lg"
          aria-label={`${settings.shop_name} – ${tCommon("home")}`}
        >
          {logoUrl ? (
            <Image src={logoUrl} alt="" width={160} height={48} className="h-10 w-auto md:h-12" priority />
          ) : (
            <span className="font-heading text-2xl font-medium tracking-tight text-night md:text-3xl" translate="no">
              {settings.shop_name}
            </span>
          )}
        </Link>

        <nav aria-label={tCommon("mainNavigation")} className="ms-8 hidden md:block">
          <ul className="flex items-center gap-6">
            {items.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className="rounded-md py-1 text-[0.95rem] text-night/85 underline-offset-8 transition-colors hover:text-night hover:underline hover:decoration-gold"
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="ms-auto flex items-center gap-2">
          <LocaleSwitcher className="hidden md:flex" />
          <Link
            href="/warenkorb"
            className="inline-flex size-11 items-center justify-center rounded-lg text-night hover:bg-sand"
          >
            <ShoppingBag aria-hidden className="size-6" />
            <span className="sr-only">{t("cart")}</span>
          </Link>
        </div>
      </div>
    </header>
  );
}
