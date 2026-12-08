"use server";

import { createHash, randomBytes } from "node:crypto";
import { z } from "zod";
import { isLocale } from "@/i18n/config";
import { getClientIp, rateLimit } from "@/lib/rate-limit";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

export type NewsletterState = { status: "idle" | "success" | "invalid" | "rateLimited" | "error" };

const inputSchema = z.object({
  email: z
    .email()
    .max(254)
    .transform((v) => v.trim().toLowerCase()),
  locale: z.string().refine(isLocale).catch("de"),
  source: z.string().max(40).catch("website"),
  // Honeypot: real visitors leave this empty.
  website: z.string().max(0).optional().or(z.literal("")),
});

/** Newsletter sign-up with double opt-in. The response never reveals whether an address exists. */
export async function subscribeNewsletter(_prev: NewsletterState, formData: FormData): Promise<NewsletterState> {
  const parsed = inputSchema.safeParse({
    email: formData.get("email"),
    locale: formData.get("locale"),
    source: formData.get("source"),
    website: formData.get("website") ?? "",
  });
  if (!parsed.success) {
    // A filled honeypot looks like success to bots.
    return parsed.error.issues.some((i) => i.path[0] === "website") ? { status: "success" } : { status: "invalid" };
  }

  const ip = await getClientIp();
  if (!(await rateLimit(`newsletter:${ip}`, 5, 60 * 60))) return { status: "rateLimited" };

  const { email, locale, source } = parsed.data;
  const token = randomBytes(32).toString("base64url");
  const tokenHash = createHash("sha256").update(token).digest("hex");
  const supabase = createSupabaseAdminClient();

  const { data: existing, error: readError } = await supabase
    .from("newsletter_subscribers")
    .select("id, confirmed_at, unsubscribed_at")
    .ilike("email", email)
    .maybeSingle();
  if (readError) return { status: "error" };

  if (existing?.confirmed_at && !existing.unsubscribed_at) return { status: "success" };

  const { error } = existing
    ? await supabase
        .from("newsletter_subscribers")
        .update({ locale, source, confirm_token_hash: tokenHash, confirmed_at: null, unsubscribed_at: null })
        .eq("id", existing.id)
    : await supabase.from("newsletter_subscribers").insert({ email, locale, source, confirm_token_hash: tokenHash });
  if (error) return { status: "error" };

  // Milestone 3 sends the double opt-in email (React Email + Resend). Until then the
  // confirmation token is only logged in development.
  if (process.env.NODE_ENV !== "production") {
    console.info(`[newsletter] confirmation token for ${email}: ${token}`);
  }

  return { status: "success" };
}
