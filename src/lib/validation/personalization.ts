import { z } from "zod";

/**
 * Personalisation fields are configured per product (products.personalization_config).
 * The same validation runs in the browser (instant feedback), when the cart is re-validated,
 * and when the Stripe Checkout Session is created.
 */

export const personalizationScripts = ["arabic", "latin", "both"] as const;
export type PersonalizationScript = (typeof personalizationScripts)[number];

export const personalizationFieldSchema = z.object({
  key: z.string().regex(/^[a-z][a-z0-9_]{0,39}$/, "Schlüssel: Kleinbuchstaben, Ziffern, _"),
  label: z.record(z.string(), z.string()).refine((v) => Boolean(v.de?.trim()), "Deutsches Label erforderlich"),
  maxLength: z.number().int().min(1).max(100),
  required: z.boolean(),
  script: z.enum(personalizationScripts),
});

export type PersonalizationField = z.infer<typeof personalizationFieldSchema>;

export const personalizationConfigSchema = z
  .array(personalizationFieldSchema)
  .max(10)
  .refine((fields) => new Set(fields.map((f) => f.key)).size === fields.length, "Schlüssel müssen eindeutig sein");

/** Parse a stored config; invalid configs are treated as "no personalisation fields". */
export function parsePersonalizationConfig(value: unknown): PersonalizationField[] {
  const parsed = personalizationConfigSchema.safeParse(value);
  return parsed.success ? parsed.data : [];
}

const isLetterOrMark = (ch: string) => /[\p{L}\p{M}]/u.test(ch);

/** Arabic letters (incl. diacritics) and spaces only – no digits or punctuation. */
export function isArabicName(value: string): boolean {
  return [...value].every((ch) => ch === " " || (/\p{Script_Extensions=Arabic}/u.test(ch) && isLetterOrMark(ch)));
}

/** Latin letters (incl. umlauts, accents), spaces, hyphens, apostrophes and dots. */
export function isLatinName(value: string): boolean {
  return [...value].every(
    (ch) => " -'’.".includes(ch) || (/[\p{Script=Latin}\p{Script=Inherited}]/u.test(ch) && isLetterOrMark(ch)),
  );
}

/** NFC-normalise, trim and collapse whitespace. */
export function normalizePersonalizationValue(value: string): string {
  return value.normalize("NFC").replace(/\s+/g, " ").trim();
}

/** Error codes, translated in the UI under `Personalization.errors.*`. */
export type PersonalizationError = "required" | "tooLong" | "arabicOnly" | "latinOnly" | "invalidScript";

function fieldValueSchema(field: PersonalizationField) {
  return z
    .string()
    .optional()
    .transform((v) => normalizePersonalizationValue(v ?? ""))
    .superRefine((value, ctx) => {
      const issue = (message: PersonalizationError) => ctx.addIssue({ code: "custom", message });
      if (!value) {
        if (field.required) issue("required");
        return;
      }
      if ([...value].length > field.maxLength) return issue("tooLong");
      if (!/\p{L}/u.test(value)) return issue("invalidScript");
      if (field.script === "arabic" && !isArabicName(value)) return issue("arabicOnly");
      if (field.script === "latin" && !isLatinName(value)) return issue("latinOnly");
      if (field.script === "both" && !isArabicName(value) && !isLatinName(value)) return issue("invalidScript");
    });
}

export type PersonalizationValues = Record<string, string>;

/** Schema for the values a customer entered. Unknown keys are dropped, empty optional values omitted. */
export function personalizationValuesSchema(fields: PersonalizationField[]) {
  const shape = Object.fromEntries(fields.map((f) => [f.key, fieldValueSchema(f)]));
  return z
    .object(shape)
    .strip()
    .transform((values) => {
      const out: PersonalizationValues = {};
      for (const [k, v] of Object.entries(values)) if (typeof v === "string" && v) out[k] = v;
      return out;
    });
}

/** Validate values against a config. Returns cleaned values or errors per field key. */
export function validatePersonalization(
  fields: PersonalizationField[],
  values: unknown,
): { ok: true; values: PersonalizationValues } | { ok: false; errors: Record<string, PersonalizationError> } {
  const input = values && typeof values === "object" ? values : {};
  const parsed = personalizationValuesSchema(fields).safeParse(input);
  if (parsed.success) return { ok: true, values: parsed.data };

  const errors: Record<string, PersonalizationError> = {};
  for (const issue of parsed.error.issues) {
    const key = String(issue.path[0] ?? "");
    if (key && !errors[key]) errors[key] = issue.message as PersonalizationError;
  }
  return { ok: false, errors };
}
