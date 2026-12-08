import { describe, expect, it } from "vitest";
import { getDirection, isLocale } from "@/i18n/config";
import { themeStyle } from "@/lib/theme";
import { parseAnnouncementBar, parseThemeOverrides } from "@/lib/validation/settings";

describe("parseThemeOverrides()", () => {
  it("keeps valid hex colours for known keys", () => {
    expect(parseThemeOverrides({ gold: "#C9A45C", night: "#123" })).toEqual({ gold: "#C9A45C", night: "#123" });
  });

  it("drops unknown keys and anything that is not a hex colour (no CSS injection)", () => {
    expect(parseThemeOverrides({ gold: "red; background:url(x)", evil: "#000000", sand: "#zzzzzz" })).toEqual({});
    expect(parseThemeOverrides(null)).toEqual({});
  });

  it("becomes CSS custom properties", () => {
    expect(themeStyle({ gold: "#000000" })).toEqual({ "--color-gold": "#000000" });
  });
});

describe("parseAnnouncementBar()", () => {
  it("returns an inactive bar for invalid data", () => {
    expect(parseAnnouncementBar("nope")).toEqual({ text: {}, is_active: false });
  });

  it("parses valid data", () => {
    expect(parseAnnouncementBar({ text: { de: "Hallo" }, is_active: true })).toEqual({
      text: { de: "Hallo" },
      is_active: true,
    });
  });
});

describe("locale config", () => {
  it("knows which locales are RTL", () => {
    expect(getDirection("ar")).toBe("rtl");
    expect(getDirection("de")).toBe("ltr");
  });

  it("validates locales", () => {
    expect(isLocale("de")).toBe(true);
    expect(isLocale("ar")).toBe(true);
    expect(isLocale("fr")).toBe(false);
  });
});
