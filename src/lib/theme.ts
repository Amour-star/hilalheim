import type { CSSProperties } from "react";
import { brandColorKeys, type ThemeOverrides } from "@/lib/validation/settings";

/** Turn validated theme overrides into CSS custom properties for the <html> element. */
export function themeStyle(theme: ThemeOverrides): CSSProperties {
  const style: Record<string, string> = {};
  for (const key of brandColorKeys) {
    const value = theme[key];
    if (value) style[`--color-${key}`] = value;
  }
  return style as CSSProperties;
}
