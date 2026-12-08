import { describe, expect, it } from "vitest";
import { hasTranslation, localizedTextSchema, tr } from "@/lib/i18n-text";

describe("tr()", () => {
  it("returns the requested locale", () => {
    expect(tr({ de: "Hallo", ar: "مرحبا" }, "ar")).toBe("مرحبا");
  });

  it("falls back to German when the locale is missing or empty", () => {
    expect(tr({ de: "Hallo" }, "ar")).toBe("Hallo");
    expect(tr({ de: "Hallo", ar: "  " }, "ar")).toBe("Hallo");
  });

  it("falls back to any value when German is missing", () => {
    expect(tr({ en: "Hello" }, "ar")).toBe("Hello");
  });

  it("returns an empty string for non-objects", () => {
    expect(tr(null, "de")).toBe("");
    expect(tr("text", "de")).toBe("");
    expect(tr(["a"], "de")).toBe("");
  });

  it("hasTranslation() ignores fallbacks", () => {
    expect(hasTranslation({ de: "x" }, "ar")).toBe(false);
    expect(hasTranslation({ de: "x", ar: "س" }, "ar")).toBe(true);
  });
});

describe("localizedTextSchema()", () => {
  it("requires German by default", () => {
    expect(localizedTextSchema().safeParse({ ar: "س" }).success).toBe(false);
    expect(localizedTextSchema().safeParse({ de: "   " }).success).toBe(false);
  });

  it("trims values, drops empty ones and unknown keys", () => {
    const parsed = localizedTextSchema().parse({ de: " Hallo ", ar: "", fr: "Bonjour" });
    expect(parsed).toEqual({ de: "Hallo" });
  });

  it("allows an empty object when not required", () => {
    expect(localizedTextSchema({ required: false }).parse({})).toEqual({});
  });

  it("enforces max length", () => {
    expect(localizedTextSchema({ max: 5 }).safeParse({ de: "zu lang" }).success).toBe(false);
  });
});
