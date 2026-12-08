import { cacheLife, cacheTag } from "next/cache";
import { createPublicClient } from "@/lib/supabase/public";
import type { Views } from "@/lib/supabase/types";
import {
  parseAnnouncementBar,
  parseThemeOverrides,
  vatModeSchema,
  type AnnouncementBar,
  type ThemeOverrides,
  type VatMode,
} from "@/lib/validation/settings";
import { cacheTags } from "./cache-tags";

type PublicSettingsRow = Views<"public_settings">;

export type PublicSettings = Omit<PublicSettingsRow, "theme" | "announcement_bar" | "vat_mode" | "vat_rate"> & {
  theme: ThemeOverrides;
  announcement_bar: AnnouncementBar;
  vat_mode: VatMode;
  vat_rate: number;
};

/** Public shop settings (brand texts, legal texts, tax mode …). Cached until an admin saves. */
export async function getPublicSettings(): Promise<PublicSettings> {
  "use cache";
  cacheTag(cacheTags.settings);
  cacheLife("max");

  const { data, error } = await createPublicClient().from("public_settings").select("*").single();
  if (error || !data) {
    throw new Error(`Einstellungen konnten nicht geladen werden: ${error?.message ?? "keine Daten"}`);
  }

  return {
    ...data,
    theme: parseThemeOverrides(data.theme),
    announcement_bar: parseAnnouncementBar(data.announcement_bar),
    vat_mode: vatModeSchema.catch("regular").parse(data.vat_mode),
    vat_rate: Number(data.vat_rate),
  };
}
