import { z } from "zod";

export const brandColorKeys = ["night", "gold", "sand", "linen", "sage", "terracotta"] as const;
export type BrandColorKey = (typeof brandColorKeys)[number];

const hexColor = z.string().regex(/^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/, "Ungültige Farbe (z. B. #C9A45C)");

/** Theme overrides. Only known keys and hex colours pass, so values are safe to inline as CSS. */
export const themeOverridesSchema = z
  .object(
    Object.fromEntries(brandColorKeys.map((k) => [k, hexColor.optional()])) as Record<
      BrandColorKey,
      z.ZodOptional<typeof hexColor>
    >,
  )
  .partial();

export type ThemeOverrides = z.infer<typeof themeOverridesSchema>;

export const announcementBarSchema = z.object({
  text: z.record(z.string(), z.string()).default({}),
  is_active: z.boolean().default(false),
});

export type AnnouncementBar = z.infer<typeof announcementBarSchema>;

export const vatModeSchema = z.enum(["regular", "kleinunternehmer"]);
export type VatMode = z.infer<typeof vatModeSchema>;

/** Parse stored theme overrides, dropping anything invalid instead of failing the page. */
export function parseThemeOverrides(value: unknown): ThemeOverrides {
  if (!value || typeof value !== "object") return {};
  const out: ThemeOverrides = {};
  for (const key of brandColorKeys) {
    const parsed = hexColor.safeParse((value as Record<string, unknown>)[key]);
    if (parsed.success) out[key] = parsed.data;
  }
  return out;
}

export function parseAnnouncementBar(value: unknown): AnnouncementBar {
  const parsed = announcementBarSchema.safeParse(value);
  return parsed.success ? parsed.data : { text: {}, is_active: false };
}
