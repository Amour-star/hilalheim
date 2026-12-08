import { ImageResponse } from "next/og";
import { getPublicSettings } from "@/lib/data/settings";
import { tr } from "@/lib/i18n-text";

// The built-in OG font has no Arabic glyphs, so the share image uses German text in every locale.
export const alt = "Hilal & Heim";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function OpenGraphImage() {
  const settings = await getPublicSettings();
  const tagline = tr(settings.tagline, "de");
  const night = settings.theme?.night ?? "#1F2A44";
  const gold = settings.theme?.gold ?? "#C9A45C";
  const sand = settings.theme?.sand ?? "#EFE6D8";

  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        padding: 96,
        background: night,
        color: sand,
      }}
    >
      <div
        style={{
          display: "flex",
          width: 120,
          height: 120,
          borderRadius: 9999,
          boxShadow: `inset -28px 0 0 0 ${gold}`,
          marginBottom: 48,
        }}
      />
      <div style={{ fontSize: 96, fontWeight: 700, letterSpacing: -2 }}>{settings.shop_name}</div>
      {tagline && <div style={{ fontSize: 40, marginTop: 24, color: gold }}>{tagline}</div>}
    </div>,
    size,
  );
}
