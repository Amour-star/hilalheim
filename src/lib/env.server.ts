import "server-only";
import { z } from "zod";

const booleanFlag = z
  .enum(["true", "false", "1", "0", ""])
  .optional()
  .transform((v) => v === "true" || v === "1");

const serverSchema = z.object({
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(1),
  STRIPE_SECRET_KEY: z.string().optional(),
  STRIPE_WEBHOOK_SECRET: z.string().optional(),
  RESEND_API_KEY: z.string().optional(),
  EMAIL_FROM: z.string().optional(),
  /** "log" renders emails and logs them instead of sending (default outside production). */
  EMAIL_MODE: z.enum(["log", "send"]).optional(),
  /** Outside production, EMAIL_MODE=send delivers every email to this address instead of the customer. */
  EMAIL_TEST_RECIPIENT: z
    .email()
    .optional()
    .or(z.literal("").transform(() => undefined)),
  GELATO_ENABLED: booleanFlag,
  GELATO_API_KEY: z.string().optional(),
});

export type ServerEnv = z.infer<typeof serverSchema>;

let cached: ServerEnv | undefined;

/** Server-only secrets. Throws a readable error when a required value is missing. */
export function serverEnv(): ServerEnv {
  cached ??= serverSchema.parse(process.env);
  return cached;
}
