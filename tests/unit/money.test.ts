import { describe, expect, it } from "vitest";
import { formatPrice, vatFromGross } from "@/lib/money";

const normalize = (s: string) => s.replace(/\s/g, " ");

describe("formatPrice()", () => {
  it("formats euros for German", () => {
    expect(normalize(formatPrice(2990, "de"))).toBe("29,90 €");
    expect(normalize(formatPrice(6490, "de"))).toBe("64,90 €");
  });

  it("uses Latin digits for Arabic", () => {
    expect(formatPrice(2990, "ar")).toMatch(/29[.,٫]90/);
    expect(formatPrice(2990, "ar")).not.toMatch(/[٠-٩]/);
  });

  it("falls back to German formatting for unknown locales", () => {
    expect(normalize(formatPrice(100, "xx"))).toBe("1,00 €");
  });
});

describe("vatFromGross()", () => {
  it("extracts 19 % VAT from a gross price", () => {
    expect(vatFromGross(2990, 19)).toBe(477); // 29.90 € gross → 4.77 € VAT
    expect(vatFromGross(11900, 19)).toBe(1900);
  });

  it("returns 0 for a zero rate (Kleinunternehmer)", () => {
    expect(vatFromGross(2990, 0)).toBe(0);
  });
});
