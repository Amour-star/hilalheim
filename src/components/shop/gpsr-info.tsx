import { useLocale, useTranslations } from "next-intl";
import type { Json } from "@/lib/supabase/types";
import { tr } from "@/lib/i18n-text";

/** Product safety information required by the EU General Product Safety Regulation (GPSR). */
export function GpsrInfo({
  manufacturer,
  responsiblePerson,
  safetyInfo,
}: {
  manufacturer: string;
  responsiblePerson: string | null;
  safetyInfo: Json;
}) {
  const t = useTranslations("Product");
  const locale = useLocale();
  const safety = tr(safetyInfo, locale);
  if (!manufacturer && !responsiblePerson && !safety) return null;

  return (
    <details className="group rounded-lg border border-border bg-linen">
      <summary className="cursor-pointer list-none rounded-lg px-5 py-4 font-medium marker:hidden after:float-end after:content-['+'] group-open:after:content-['–']">
        {t("safety")}
      </summary>
      <dl className="space-y-4 px-5 pb-5 text-sm">
        {manufacturer && (
          <div>
            <dt className="font-semibold">{t("manufacturer")}</dt>
            <dd className="mt-1 whitespace-pre-line text-night/80">{manufacturer}</dd>
          </div>
        )}
        {responsiblePerson && (
          <div>
            <dt className="font-semibold">{t("responsiblePerson")}</dt>
            <dd className="mt-1 whitespace-pre-line text-night/80">{responsiblePerson}</dd>
          </div>
        )}
        {safety && (
          <div>
            <dt className="font-semibold">{t("safetyInfo")}</dt>
            <dd className="mt-1 whitespace-pre-line text-night/80">{safety}</dd>
          </div>
        )}
      </dl>
    </details>
  );
}
