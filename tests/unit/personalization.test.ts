import { describe, expect, it } from "vitest";
import {
  isArabicName,
  isLatinName,
  parsePersonalizationConfig,
  validatePersonalization,
  type PersonalizationField,
} from "@/lib/validation/personalization";

const posterFields: PersonalizationField[] = [
  { key: "name_latin", label: { de: "Name" }, maxLength: 20, required: true, script: "latin" },
  { key: "name_arabic", label: { de: "Name (arabisch)" }, maxLength: 20, required: true, script: "arabic" },
];

describe("script checks", () => {
  it("accepts Arabic letters, diacritics and spaces", () => {
    expect(isArabicName("أمينة")).toBe(true);
    expect(isArabicName("نُور الهُدى")).toBe(true);
  });

  it("rejects Latin, digits and punctuation in the Arabic field", () => {
    expect(isArabicName("Amina")).toBe(false);
    expect(isArabicName("أمينة1")).toBe(false);
    expect(isArabicName("أمينة٣")).toBe(false); // Arabic-Indic digit
    expect(isArabicName("أمينة؟")).toBe(false); // Arabic question mark
  });

  it("accepts Latin names with umlauts, hyphens and apostrophes", () => {
    expect(isLatinName("Jürgen-Ömer")).toBe(true);
    expect(isLatinName("O'Neil")).toBe(true);
    expect(isLatinName("Zoë")).toBe(true);
    expect(isLatinName("أمينة")).toBe(false);
    expect(isLatinName("Amina<script>")).toBe(false);
  });
});

describe("validatePersonalization()", () => {
  it("accepts valid values and normalises whitespace", () => {
    const result = validatePersonalization(posterFields, { name_latin: "  Amina   Sara ", name_arabic: "أمينة" });
    expect(result).toEqual({ ok: true, values: { name_latin: "Amina Sara", name_arabic: "أمينة" } });
  });

  it("reports the error per field", () => {
    const result = validatePersonalization(posterFields, { name_latin: "", name_arabic: "Amina" });
    expect(result).toEqual({ ok: false, errors: { name_latin: "required", name_arabic: "arabicOnly" } });
  });

  it("enforces maxLength in characters", () => {
    const result = validatePersonalization(posterFields, { name_latin: "A".repeat(21), name_arabic: "أمينة" });
    expect(result).toEqual({ ok: false, errors: { name_latin: "tooLong" } });
  });

  it("drops unknown keys", () => {
    const result = validatePersonalization(posterFields, { name_latin: "Amina", name_arabic: "أمينة", price: "0" });
    expect(result).toEqual({ ok: true, values: { name_latin: "Amina", name_arabic: "أمينة" } });
  });

  it("'both' accepts either script but not a mix", () => {
    const fields: PersonalizationField[] = [
      { key: "child_name", label: { de: "Name" }, maxLength: 16, required: true, script: "both" },
    ];
    expect(validatePersonalization(fields, { child_name: "Yusuf" }).ok).toBe(true);
    expect(validatePersonalization(fields, { child_name: "يوسف" }).ok).toBe(true);
    expect(validatePersonalization(fields, { child_name: "Yusuf يوسف" })).toEqual({
      ok: false,
      errors: { child_name: "invalidScript" },
    });
  });

  it("omits empty optional fields", () => {
    const fields: PersonalizationField[] = [
      { key: "note", label: { de: "Zusatz" }, maxLength: 10, required: false, script: "latin" },
    ];
    expect(validatePersonalization(fields, { note: "   " })).toEqual({ ok: true, values: {} });
  });
});

describe("parsePersonalizationConfig()", () => {
  it("returns [] for invalid or duplicate configs", () => {
    expect(parsePersonalizationConfig("nope")).toEqual([]);
    expect(parsePersonalizationConfig([posterFields[0], posterFields[0]])).toEqual([]);
    expect(parsePersonalizationConfig(posterFields)).toHaveLength(2);
  });
});
