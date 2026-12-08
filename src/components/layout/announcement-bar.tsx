import { tr } from "@/lib/i18n-text";
import type { AnnouncementBar as AnnouncementBarData } from "@/lib/validation/settings";

export function AnnouncementBar({ data, locale }: { data: AnnouncementBarData; locale: string }) {
  const text = tr(data.text, locale);
  if (!data.is_active || !text) return null;

  return (
    <div className="bg-night px-4 py-2 text-center text-sm text-linen" role="region" aria-label={text}>
      <p className="mx-auto max-w-6xl">{text}</p>
    </div>
  );
}
