import { getLocale, getTranslations } from "next-intl/server";
import { ConsentSettingsButton } from "@/components/consent/consent-banner";
import { Link } from "@/i18n/navigation";
import type { PublicSettings } from "@/lib/data/settings";
import { getCurrentYear } from "@/lib/data/time";
import { tr } from "@/lib/i18n-text";

const legalLinks = [
  { href: "/impressum", key: "impressum" },
  { href: "/datenschutz", key: "privacy" },
  { href: "/agb", key: "terms" },
  { href: "/widerruf", key: "withdrawal" },
  { href: "/versand-und-zahlung", key: "shipping" },
] as const;

export async function Footer({ settings }: { settings: PublicSettings }) {
  const locale = await getLocale();
  const t = await getTranslations("Footer");
  const year = await getCurrentYear();

  const tagline = tr(settings.tagline, locale);
  const footerText = tr(settings.footer_text, locale);
  const socials = [
    { href: settings.instagram_url, label: "Instagram" },
    { href: settings.tiktok_url, label: "TikTok" },
    { href: settings.pinterest_url, label: "Pinterest" },
  ].filter((s): s is { href: string; label: string } => Boolean(s.href));

  return (
    <footer className="border-t border-border bg-linen text-night">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-14 md:grid-cols-4 md:px-6">
        <div className="md:col-span-2">
          <p className="font-heading text-2xl" translate="no">
            {settings.shop_name}
          </p>
          {tagline && <p className="mt-2 max-w-sm text-night/80">{tagline}</p>}
          {footerText && <p className="mt-4 max-w-sm text-sm text-night/70">{footerText}</p>}
        </div>

        <div>
          <h2 className="font-sans text-sm font-semibold uppercase tracking-wider text-night/70">{t("legal")}</h2>
          <ul className="mt-4 space-y-2 text-sm">
            {legalLinks.map((link) => (
              <li key={link.href}>
                <Link href={link.href} className="rounded hover:underline hover:decoration-gold">
                  {t(link.key)}
                </Link>
              </li>
            ))}
            <li>
              <ConsentSettingsButton label={t("cookieSettings")} />
            </li>
          </ul>
        </div>

        <div className="space-y-6 text-sm">
          {(settings.contact_email || settings.contact_phone) && (
            <div>
              <h2 className="font-sans text-sm font-semibold uppercase tracking-wider text-night/70">{t("contact")}</h2>
              <ul className="mt-4 space-y-2">
                {settings.contact_email && (
                  <li>
                    <a href={`mailto:${settings.contact_email}`} className="rounded hover:underline" dir="ltr">
                      {settings.contact_email}
                    </a>
                  </li>
                )}
                {settings.contact_phone && (
                  <li>
                    <a
                      href={`tel:${settings.contact_phone.replace(/\s+/g, "")}`}
                      className="rounded hover:underline"
                      dir="ltr"
                    >
                      {settings.contact_phone}
                    </a>
                  </li>
                )}
              </ul>
            </div>
          )}
          {socials.length > 0 && (
            <div>
              <h2 className="font-sans text-sm font-semibold uppercase tracking-wider text-night/70">{t("follow")}</h2>
              <ul className="mt-4 space-y-2">
                {socials.map((s) => (
                  <li key={s.label}>
                    <a href={s.href} className="rounded hover:underline" rel="noopener noreferrer" target="_blank">
                      {s.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>

      <div className="border-t border-border">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-6 text-xs text-night/70 md:flex-row md:justify-between md:px-6">
          <p>
            {settings.vat_mode === "kleinunternehmer"
              ? t("kleinunternehmer")
              : t("vatIncluded", {
                  rate: settings.vat_rate.toLocaleString(locale === "ar" ? "ar-u-nu-latn" : "de-DE"),
                })}
          </p>
          <p>{t("copyright", { year: String(year), shopName: settings.shop_name })}</p>
        </div>
      </div>
    </footer>
  );
}
